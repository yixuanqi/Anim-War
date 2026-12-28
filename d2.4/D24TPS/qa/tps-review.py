"""Offline frame viewer, generated only from archived Chrome captures and checker output."""
from pathlib import Path
import base64,hashlib,json
root=Path(__file__).resolve().parents[1]
src=root/'evidence/tps'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
data=[]
for name,file,folder,report in [('D1',root.parent/'D24D/dist/river.html','shots-d1','D1-red'),('TPS',root/'dist/river.html','shots-release','TPS-05')]:
    log=json.loads((src/(report+'.json')).read_bytes())
    assert not log['errors'] and log['checker']==sha(root/'motion/check-tps.js')
    assert log['sha256']==sha(file)==(src/folder/'build.txt').read_text().strip()
    images={p.stem:base64.b64encode(p.read_bytes()).decode() for p in sorted((src/folder).glob('*.jpg')) if p.stem not in ('field','sheet')}
    data.append(dict(name=name,sha=log['sha256'],failed=len(log['failures']),total=len(log['checks']),images=images,metrics={c['id']:c['value'] for c in log['checks']}))
assert data[0]['images'].keys()==data[1]['images'].keys()
html=(root/'review/tps-frames.html').read_text('utf8').replace('/*DATA*/',json.dumps(data,separators=(',',':')))
dest=root/'dist/checker.html'
dest.write_bytes(html.encode())
print('checker',len(data[0]['images']),'pairs',sha(dest))
