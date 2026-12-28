"""Local preview build only. Run build.py for the complete release checks."""
import sys,os,subprocess,hashlib,shutil,json
from pathlib import Path as P
os.chdir(P(__file__).resolve().parent)
def sha(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
def verify():
 m=json.loads(P('baseline.json').read_text('utf8'))
 files={p.relative_to('A').as_posix():sha(p) for p in P('A').rglob('*') if p.is_file() and '__pycache__' not in p.parts}
 if files!=m['files']:raise ValueError('Frozen baseline drift: '+str(set(files.items())^set(m['files'].items()))[:250])
 return files['dist/shuangxi.html']
if __name__=='__main__':
 old=verify()
 def build(name,*opts):subprocess.run([sys.executable,'-B',name+'/buildsx.py',*opts],check=True)
 a='dist/Anim-War-Motion-A.html'
 build('A','--out',a)
 if sha(a)!=old:raise ValueError('A did not reproduce')
 if '--baseline' in sys.argv:sys.exit(0)
 build('game')
 shutil.copyfile('game/dist/shuangxi.html','dist/Anim-War-Motion-B.html')
 build('game','--review','--out','dist/Anim-War-Motion-AB.html')
