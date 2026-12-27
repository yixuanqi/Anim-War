"""P4.1 isolated validation. Requires Python 3.9+ and Node 20+. No packages."""
from pathlib import Path
import json, subprocess, hashlib, os
os.chdir(Path(__file__).resolve().parent)
out=Path('qa/41')
out.mkdir(exist_ok=True, parents=True)
def run(*args):
    p=subprocess.run(['node', *args], check=True, capture_output=True, encoding='utf8')
    return p.stdout.strip()
def read(name):
    return json.loads((out/f'ridge-{name}.json').read_text('utf8'))
def check():
    sha=hashlib.sha256(Path('dist/index.html').read_bytes()).hexdigest()
    print(run('p3-release.cjs','dist/index.html'),flush=True)
    flags=['--release','--file=dist/index.html']
    run('ridge-geometry.cjs',*flags)
    run('ridge-overlook.cjs',*flags)
    geo,spot=read('geometry'),read('overlook')
    assert not geo['errors'] and spot['htmlSha256']==sha and geo['gameSourceSha256']==spot['gameSourceSha256']
    results=[]
    for fps in (8,15,30,60):
        line=run('ridge-guards.cjs',*flags,f'--fps={fps}')
        print(line,flush=True)
        results.append(json.loads(line[line.index('{'):]))
    (out/'ridge-guards.json').write_text(json.dumps(dict(sha256=sha,results=results),indent=2),'utf8')
    jobs=[
        ('matrix',216,[]),
        ('six-rifles',72,['--modes=C0','--out=qa/41/ridge-six-rifles.json']),
        ('matrix-detour',72,['--modes=C','--plan=detour']),
        ('matrix-shelf',14,['--modes=C','--phases=0','--hp=34','--shelf=0,4,8,12,16,20,24']),
        ('dress',12,['--modes=C','--routes=road','--hp=34','--dress','--out=qa/41/ridge-dress.json']),
        ('matrix-left',24,['--modes=C','--plan=left'])
    ]
    for name,count,args in jobs:
        run('ridge-matrix.cjs',*flags,'--workers='+os.environ.get('RIDGE_WORKERS','8'),*args)
        a=read(name)
        assert a['sha256']==sha and a['gameSourceSha256']==geo['gameSourceSha256']
        assert len(a['results'])==count and len(set(r['index'] for r in a['results']))==count
        print(name,count,a['summary']['outcomes'],'FPS differences',a['summary']['divergentOutcomes'],flush=True)
    print('Verified',sha, sum(n for _,n,_ in jobs),'route trials',flush=True)
if __name__=='__main__':
    try:
        check()
    except subprocess.CalledProcessError as ex:
        print(ex.stdout,ex.stderr)
        raise
