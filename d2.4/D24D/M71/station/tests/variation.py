"""Try one valid variant and three bad inputs in a copy. Never publish a fixture."""
from pathlib import Path
import tempfile,json,sys,hashlib,subprocess,shutil
root=Path(__file__).resolve().parents[1]
tools=Path(sys.argv[1] if len(sys.argv)>1 else 'tools').resolve()
with tempfile.TemporaryDirectory(prefix='animwar-test-') as work:
 t=Path(work)
 for d in ('pipeline','recipes','runtime','tests','reference','style','assets','vendor'):
  shutil.copytree(root/d,t/d,ignore=shutil.ignore_patterns('__pycache__'))
 shutil.copy(root/'build.py',t)
 def run(ok,reason='',bake=True):
  a=[sys.executable,'build.py','--recompile','--tools',str(tools)] if bake else [sys.executable,'build.py']
  r=subprocess.run(a,cwd=t,capture_output=True)
  if (r.returncode==0)!=ok or reason.encode() not in r.stdout+r.stderr:raise RuntimeError(r.stderr[-780:])
  print('PASS',reason or 'replacement color and roof panel count')
 def setconfig(**kwargs):
  (t/'recipes/station.json').write_text(json.dumps(dict(original,**kwargs)),encoding='utf8')
 def fingerprint():
  return {f.name:hashlib.sha256(f.read_bytes()).hexdigest() for d in ('assets','dist') for f in (t/d).glob('*')}
 original=json.loads((root/'recipes/station.json').read_bytes())
 setconfig(caseColor='iron',body='canvas',roofPanels=7)
 run(False,'Recompile recipes first',False)
 run(True)
 current=fingerprint()
 for key in ['flysheet','medical_case']:
  assert current[key+'.glb']!=hashlib.sha256((root/'assets'/(key+'.glb')).read_bytes()).hexdigest()
 setconfig(caseColor='neon_pink')
 run(False,'Missing style token')
 assert current==fingerprint()
 setconfig(triangleBudget=100)
 run(False,'tris<=def.triangleBudget')
 assert current==fingerprint()
 print('PASS last good package preserved')
