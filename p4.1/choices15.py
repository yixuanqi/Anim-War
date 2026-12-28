"""Reproducible D1.5 full controller runs, 8 per job. Resume only completed,
verified chunks with the current HTML and driver. No simulated state sharing."""
from concurrent.futures import ThreadPoolExecutor,as_completed
from itertools import product
from pathlib import Path
import sys,json,os,subprocess
from verify411 import read,digest,require
root=Path('qa/41d15')
driver='ridge-choice14.cjs'
phases=[0,13,26,39,52,65]
routes=['road','drain']
hp=[72,34]
choices=['aidEast','aidWest','directWest','waitWest']
sha=digest('dist/index.html')
script=digest(driver)
parts=root/'parts'/sha[:12]
def valid(label,a,fps,road,phase):
    require(a['sha256']==sha and a['scriptSHA256']==script and a['fps']==fps and
            a['seed']==123 and a['mode']=='C' and a['hps']==hp and
            a['routes']==[road] and a['phases']==[phase] and a['choices']==choices and
            a['complete'] and len(a['pairs'])==2 and len(a['results'])==8,'invalid '+label)
    require([(r['route'],r['phase'],r['hp'],r['choice']) for r in a['results']]==
            list(product([road],[phase],hp,choices)),label+' not a complete crossing')
    require(all(not p['problems'] for p in a['pairs']),label+' failed input checks')
def run(args):
    fps,road,phase=args
    label=f'{fps}-{road}-{phase}'
    p=parts/(label+'.json')
    if p.exists() and '--resume' in sys.argv:
        a=read(p)
        if a['scriptSHA256']==script and a['complete']:
            valid(label,a,*args)
            return args,a
    # The legacy controller only accepts a flat filename under its QA root.
    # Use a process-specific output, then move our completed run into the new archive.
    temp=Path('qa/41d14')/f'choice-tmp15-{os.getpid()}-{sha[:12]}-{label}.json'
    cmd=['node',driver,'--file=dist/index.html',f'--phase={phase}',f'--route={road}',
         '--hp=72,34',f'--fps={fps}','--out='+temp.as_posix()]
    with (parts/(label+'.log')).open('wb') as log:
        subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT,check=True)
    a=read(temp)
    valid(label,a,*args)
    temp.replace(p)
    return args,a
def write(fps,parts):
    order=[parts[fps,r,p] for r in routes for p in phases]
    a=order[0].copy()
    for b in order:
        for key in ['sha256','seed','mode','scriptSHA256','gameSourceSha256','paths','choices','fps','hps']:
            require(b[key]==a[key],'mixed '+key)
    a.update(routes=routes,phases=phases)
    for key in ['pairs','results','failures']:
        a[key]=[v for part in order for v in part[key]]
    require(len(a['pairs'])==24 and len(a['results'])==96 and digest('dist/index.html')==sha,'changing build')
    out=root/f'choice-final{fps}.json'
    out.write_text(json.dumps(a,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
    print(fps,'fps',len(a['failures']),'decisions not completed',flush=True)
if __name__=='__main__':
    require(set(sys.argv[1:])<={'--resume'},'choices15.py [--resume]')
    parts.mkdir(exist_ok=True,parents=True)
    done={}
    with ThreadPoolExecutor(max_workers=max(1,min(6,int(os.getenv('RIDGE_WORKERS','3'))))) as pool:
        for task in as_completed([pool.submit(run,x) for x in product([30,15],routes,phases)]):
            arg,a=task.result()
            done[arg]=a
            print(len(done),'/ 24  ',arg,flush=True)
            if sum(k[0]==arg[0] for k in done)==12:write(arg[0],done)
