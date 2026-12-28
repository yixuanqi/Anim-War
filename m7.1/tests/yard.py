"""Re-run existing suites on isolated build copies. No edits to the source worktrees."""
import shutil,sys,json,hashlib,os,subprocess
from pathlib import Path as P
side=sys.argv[1]
assert side in ('A','B')
root=P('A' if side=='A' else 'game')
out=P('reports',sys.argv[2] if len(sys.argv)>2 else 'yard-'+side)
game=out/'game'
game.mkdir(parents=True,exist_ok=True)
(game/'dist').mkdir(exist_ok=True)
shutil.copytree(root/'qa',game/'qa',dirs_exist_ok=True)
for name in ['dist/shuangxi.html','D.html']:shutil.copyfile(root/'dist/shuangxi.html',game/name)
orig=P('A/dist/shuangxi.html').resolve()
results={}
cases=['smoke','start','routes','routes-careful','pose','goods','details','gaps','perch','duty','lines','scene','body']
if len(sys.argv)>3:cases=sys.argv[3:]
for name in cases:
 cmd=['node',f'qa/sx/{name}.cjs']
 if name=='scene':cmd.append(str(orig))
 if name.startswith('routes'):cmd.append('D')
 r=subprocess.run(cmd,cwd=game,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=265)
 (out/(name+'.log')).write_bytes(r.stdout)
 results[name]=r.returncode
 print(side,name,r.returncode,r.stdout.decode('utf8','replace')[:190] if r.returncode else '',flush=True)
 (out/'suite.json').write_text(json.dumps({'sha':hashlib.sha256((game/'D.html').read_bytes()).hexdigest(),'exit':results},indent=1))
sys.exit(int(any(results.values())))