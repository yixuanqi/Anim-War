"""Rebuild the isolated Anim-War art lab. Only --fetch-tools can use the network."""
import argparse,os,subprocess,sys,hashlib,shutil,tempfile
from pathlib import Path
from pipeline.tools import verify
root=Path(__file__).resolve().parent
os.chdir(root)
if not __debug__:raise SystemExit("Do not run with -O")
p=argparse.ArgumentParser()
p.add_argument('--tools',type=Path,default=Path('tools'),help='directory with pinned edge.mjs and sculta.wasm')
p.add_argument('--fetch-tools',action='store_true',help='download missing pinned files to --tools')
p.add_argument('--recompile',action='store_true',help='regenerate Sculta recipes and GLB files using Node.js')
p.add_argument('--repeat',action='store_true',help='two modelling passes with byte comparison')
args=p.parse_args()
tools=args.tools.resolve()
def sha(f):return hashlib.sha256(Path(f).read_bytes()).hexdigest()
if sha('vendor/gsap.cjs')!='3d1bea374ab1b703cc5c4105358eec63c4465efdc573931dc116e34a0a190c1b':raise SystemExit('GSAP integrity failure')
model=args.repeat or args.recompile
if args.fetch_tools or model:verify(tools,args.fetch_tools)
# Compile into a staging area. Broken recipes never overwrite the most recent successful files.
with tempfile.TemporaryDirectory(prefix='staging-',dir=root) as tmp:
 t=Path(tmp)
 for name in ('pipeline','runtime','reference','vendor','recipes','tests'):
  shutil.copytree(name,t/name,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
 for name in ('style','dist'):(t/name).mkdir()
 if model:(t/'assets').mkdir()
 else:shutil.copytree('assets',t/'assets')
 def run(*cmd):subprocess.run(list(map(str,cmd)),check=True,cwd=t)
 def compile_pass():
  run('node','pipeline/compile.mjs',tools)
  return {f.name:sha(f) for f in sorted((t/'assets').iterdir()) if f.is_file()}|{'bounds':sha(t/'tests/bounds.json')}
 run(sys.executable,'pipeline/style.py')
 if model:
  a=compile_pass()
  if args.repeat:
   assert a==compile_pass(),'Non-reproducible Sculta build'
   print('PASS repeat',len(a),'files',flush=True)
 run(sys.executable,'pipeline/build.py')
 run(sys.executable,'tests/check.py')
 generated=[t/'style/tokens.json',t/'dist/check.json',t/'dist/Anim-War-Field-Station.html']
 if model:generated=[*(t/'assets').iterdir(),t/'tests/bounds.json']+generated
 for f in generated:
  out=root/f.relative_to(t);out.parent.mkdir(exist_ok=True,parents=True)
  if not out.is_file() or sha(out)!=sha(f):os.replace(f,out)

