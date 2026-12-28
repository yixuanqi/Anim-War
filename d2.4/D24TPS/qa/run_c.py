"""Browser regressions in an isolated D24C copy. Keeps stdout even on regression."""
import sys, subprocess, json, hashlib, time
from pathlib import Path
tests=[
 'yard24 dist/yard.html yard','yard24 dist/river.html banks','launch','role dist/river.html','layers',
 'continuity','retreat24','haul-red','haul-trace dist/river.html final','convoy dist/river.html LABEL',
 'issues','walk','compare','compare goal','compare cold','compare dry','views','frames','frames --full',
 'posts dist/river.html LABEL --capture --coat']
if __name__=='__main__':
 label=sys.argv[1]
 assert label.isalnum()
 dest=Path("evidence/runs")/label
 dest.mkdir(exist_ok=False,parents=True)
 sha=lambda:hashlib.sha256(Path("dist/river.html").read_bytes()).hexdigest()
 result={'sha256':sha(),'checks':[]}
 for idx,test in enumerate(tests):
  script,*args=test.replace('LABEL',label).split()
  cmd=['node',f'qa/{script}.cjs',*args]
  start=time.monotonic()
  with (dest/f'{idx:02}-{script}.log').open('wb') as out:
   code=subprocess.run(cmd,stdout=out,stderr=subprocess.STDOUT).returncode
  print(test,code,flush=True)
  assert result['sha256']==sha()
  result['checks'].append({'command':cmd,'exit':code,'seconds':round(time.monotonic()-start,2)})
  (dest/'results.json').write_text(json.dumps(result,indent=2),encoding='utf8')
 sys.exit(any(row['exit'] for row in result['checks']))
