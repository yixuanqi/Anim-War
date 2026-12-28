"""Run the whole art, motion, game and WebGL pipeline in a new staging area.
Requires Python 3, Node, Chrome, playwright-core and FFmpeg. No network or deployment.
"""
import os,shutil,sys,subprocess,time,json,tempfile,argparse,zipfile,hashlib
from pathlib import Path as P
from concurrent.futures import ThreadPoolExecutor
if not __debug__:raise SystemExit('Assertions must be enabled')
root=P(__file__).resolve().parent
os.chdir(root)
parser=argparse.ArgumentParser()
parser.add_argument('--jobs',type=int,choices=range(1,5),default=3,help='CPU regression concurrency')
parser.add_argument('--repeat',action='store_true',help='also re-export the 19 station models twice using pinned local Sculta')
parser.add_argument('--tools',type=P,default=P('tools'))
args=parser.parse_args()
py=[sys.executable,'-B']
os.environ['PYTHONUTF8']='1'
for key in ('MOTION_WEB_OUTPUT','MOTION_OUTPUT'):os.environ.pop(key,None)
for env in ('PLAYWRIGHT_PATH','CHROME_PATH','FFMPEG_PATH'):
 if os.environ.get(env) and P(os.environ[env]).exists():os.environ[env]=str(P(os.environ[env]).resolve())
if not shutil.which('node'):raise SystemExit('Node required')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
folders=['A','game','motion','review','tests','station']
ignore=shutil.ignore_patterns('node_modules','__pycache__','*.pyc','preflight.cjs','solve.js','browser.js')
def source_digest(tree):
 return {f.relative_to(tree).as_posix():sha(f) for k in folders for f in (tree/k).rglob('*')
         if f.is_file() and not set(f.parts)&{'node_modules','__pycache__'} and not ignore(None,[f.name])}
def publish(tree):
 # No file from the public distribution is changed unless all required gates pass.
 for sub in ('station/dist','station/style','station/assets','game/art/dist','game/dist','reports','dist'):
  for f in sorted((tree/sub).rglob('*')):
   if not f.is_file() or sub=='game/dist' and f.name!='shuangxi.html':continue
   dst=root/f.relative_to(tree)
   dst.parent.mkdir(parents=True,exist_ok=True)
   if not dst.is_file() or sha(f)!=sha(dst):os.replace(f,dst)
 if args.repeat:os.replace(tree/'station/tests/bounds.json',root/'station/tests/bounds.json')
def main(work):
 for name in folders:shutil.copytree(name,work/name,ignore=ignore)
 for name in ['compose.py','baseline.json']:shutil.copyfile(name,work/name)
 frozen=source_digest(work)
 reports=work/'reports';reports.mkdir()
 records=[]
 def run(label,cmd,cwd='.'):
  begin=time.monotonic()
  print('Start',label,flush=True)
  log=reports/(label+'.log')
  with log.open('wb') as dst:
   env={**os.environ,'MOTION_OUTPUT':str(reports/'interaction')}
   proc=subprocess.run(cmd,cwd=work/cwd,stdout=dst,stderr=subprocess.STDOUT,env=env,timeout=650)
  t=round(time.monotonic()-begin,2)
  records.append(dict(label=label,status=proc.returncode,seconds=t))
  if proc.returncode:
   print(log.read_text(encoding='utf8',errors='replace')[-1400:],flush=True)
   raise RuntimeError('Gate failed: '+label)
  print('PASS',label,t,flush=True)
 def suite(side):
  run('yard-'+side,py+['tests/yard.py',side])
  g=reports/('yard-'+side)/'game'
  # Keep evidence and videos, not redundant temporary full games/test executables.
  for src in (g/'qa/sx').rglob('*'):
   if src.is_file() and src.suffix in {'.json','.jpg','.png','.mp4'}:
    dst=g.parent/'evidence'/src.relative_to(g/'qa/sx')
    dst.parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(src,dst)
  assert work.resolve() in g.resolve().parents
  shutil.rmtree(g)
 run('build-A',py+['compose.py','--baseline'])
 run('raw',['node','tests/run.cjs','raw'])
 run('sensitivity',py+['-c',"import sys,json;sys.path.insert(0,'tests');import gate;r=gate.validate('raw');assert r['sha256']==gate.read('baseline.json')['calibration'];print(r['failed'],r['faults']['neck.gap'])"])
 opts=['--repeat','--tools',str(args.tools.resolve())] if args.repeat else []
 run('station',py+['build.py']+opts,'station')
 run('bake',['node','bake.cjs'],'game/art')
 run('clearance',['node','clearance.cjs','dist','../../reports/geometry.json'],'game/art')
 run('assemble',py+['compose.py'])
 for version in ['AB','B']:
  run('art-'+version,['node','audit.cjs','../../dist/Anim-War-Motion-'+version+'.html','../../reports/art'+('' if version=='AB' else '-B')+'.json'],'game/art')
 run('inventory',['node','tests/inventory.cjs'])
 run('injections',['node','tests/inject.cjs'])
 def browser_game():
  suite('A')
  suite('B')
  run('zones',['node','zones.cjs','../dist/shuangxi.html','../../reports/zones'],'game/art')
  run('core',['node','game/qa/sx/m6-core.cjs','game/dist/shuangxi.html','reports/core.json'])
 def browser_motions():
  for k in range(3):
   run('interaction-'+str(k),['node','game/qa/sx/m6-motion.cjs','game/dist/shuangxi.html','--stance='+str(k),'--video'])
  run('visibility',['node','tests/visibility.cjs'])
  run('web',['node','tests/web.cjs'])
 nums=[('motion-'+x,['node','tests/run.cjs',x]) for x in ['A','crawl','hero','B']]
 nums+=[('legacy',['node','animation-test.cjs','--source'],'game'),('cuts',['node','tests/legacy.cjs'])]
 nums+=[(x,['node','tests/'+x+'.cjs']) for x in ['suites','parity','workers','live']]
 with ThreadPoolExecutor(max_workers=2) as browsers, ThreadPoolExecutor(max_workers=args.jobs) as cpu:
  tasks=[browsers.submit(fn) for fn in (browser_game,browser_motions)]
  tasks+=[cpu.submit(run,*t) for t in nums]
  for task in tasks:task.result()
 run('gate',py+['tests/gate.py'])
 (reports/'execution.json').write_text(json.dumps(records,indent=1),encoding='utf8')
 if source_digest(root)!=frozen:raise RuntimeError('Source changed during verification. Rerun without concurrent edits.')
 publish(work)
 print('PASS verified distribution',root/'dist/Anim-War-Motion-AB.html')
with tempfile.TemporaryDirectory(prefix='.check-',dir=root) as d:
 try:main(P(d))
 except BaseException:
  with zipfile.ZipFile('last-failure.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
   for f in (P(d)/'reports').rglob('*'):
    if f.is_file() and f.suffix in {'.log','.json'}:z.write(f,f.relative_to(d))
  raise
