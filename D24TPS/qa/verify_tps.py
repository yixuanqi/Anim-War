"""Read-only consistency audit of the TPS local candidate and its archived runs."""
import base64,gzip,hashlib,json,re,sys,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions must be enabled')
root=Path(__file__).resolve().parents[1]
d1=root.parent/'D24D'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def require(file,digest):
    doc=read(root/'evidence'/(file+'.json'))
    assert doc['sha256']==digest,file
    for field in ['failures','errors','pageErrors','external']:assert not doc.get(field),(file,field,doc.get(field))
    return doc
subprocess.run([sys.executable,'-I','-B','-X','utf8','qa/verify_d1.py'],cwd=d1,check=True)
main=sha(root/'dist/river.html')
bridge=sha(root/'dist/bridge.html')
comparison=sha(root/'dist/compare.html')
viewer=sha(root/'dist/checker.html')
base=sha(d1/'dist/river.html')
assert main=='35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a'
# Compare every game module and frozen file, not just a list of expected copies.
def catalog(path):
    return {p.relative_to(path).as_posix():sha(p) for p in path.rglob('*') if p.is_file() and '__pycache__' not in p.parts}
for name in ['game','motion','tests','M71','design']:
    before,after=catalog(d1/name),catalog(root/name)
    changed={k for k in before.keys()|after.keys() if before.get(k)!=after.get(k)}
    expected={'game':set('buildsx.py pose3.js sx-fieldnotes.js sx-input.js sx-look.js sx-play.js sx-pose.js sx-view.js sx.css tps-camera.js tps-loco.js tps-input.js tps-vault.js'.split()),'motion':{'check-tps.js'}}.get(name,set())
    assert changed==expected,(name,changed^expected)
red=read(root/'evidence/tps/D1-red.json')
green=require('tps/TPS-05',main)
assert red['sha256']==base and not red['errors'] and len(red['failures'])==36
assert red['checker']==green['checker']==sha(root/'motion/check-tps.js')
assert len(green['checks'])==69 and [c['id'] for c in red['checks']]==[c['id'] for c in green['checks']]
assert all(c['ok'] for c in green['checks'])
for name,n in [('tps/inputs',32),('tps/feedback-final',9),('banks/launch',30),('posts/post05/posts',33),('haul/transport',41)]:
    assert len(require(name,main)['checks'])==n,name
layers=require('banks/layers',main)['summary']
assert layers['animationFrames']==1560 and not layers['animationFailed']
assert sum(v['pass'] for v in layers.values() if isinstance(v,dict))==120
assert len(require('banks/continuity',main)['summary'])==14
assert require('c0/tuck-TPS05',main)['summary']['count']==45
assert len(require('c0/retreat-TPS05',main)['summary'])==27
assert len(require('bridge/preview/report',bridge)['checks'])==18
assert len(require('tps/offline/report',comparison)['checks'])==37
assert require('tps/offline/checker',viewer)['pairs']==21
guard=require('bridge/guard',main)
assert len(guard['tests'])==51 and all(t['pass'] for t in guard['tests'])
assert any(t['name']=='old sentinels' and t['detail']==40 for t in guard['tests'])
assert require('bridge/d-repeat',main)['summary']['normal']['closed']==18900
routes=require('routes/release05/routes',main)
original=read(d1/'evidence/routes/d08/routes.json')
assert original['sha256']==base and len(routes['routes'])==6
assert routes['prefix']==original['prefix'] and routes['routes']==original['routes']
cert=require('protection/tps05-river/verified',main)
assert cert['atVerificationMatchesDist'] and len(cert['executions'])==28 and not any(cert['executions'].values())
assert sum(cert['nodeChecks'].values())==297 and cert['matrixFrames']==273885
assert cert['workers']['frames']==328944 and not cert['workers']['failed']
# Rebuild both production entries in memory. Never overwrite a delivered single page.
sys.path.insert(0,str(root/'game'))
import buildsx
slots=require('bridge/steps',main)['slots']
for s in slots.values():s.pop('run24',None)
samples={k:slots['wide' if k=='view' else k] for k in ('view','on','fight')}
for key,label,preview in [('river','双溪河两岸',None),('bridge','西桥暮色',samples)]:
    data=buildsx.candidate(bank=True,preview=preview).replace('双溪河的第一夜 · 晒谷院','归途 · '+label+' | D2.4-TPS')
    assert data.encode()==(root/'dist'/(key+'.html')).read_bytes()
packed=read(root/'evidence/tps/packed.json')
assert packed['compare']==comparison
doc=(root/'dist/compare.html').read_text('utf8')
pages=json.loads(doc.split('pages=',1)[1].split(';',1)[0])
assert len(pages)==6
for key,blob in pages.items():
    data=gzip.decompress(base64.b64decode(blob))
    assert hashlib.sha256(data).hexdigest()==packed[key]
    side,scene=key.split('-')
    if scene=='practice':
        assert b'.trial.' in data and b'startTrial24' in data
    else:
        assert data==((d1 if side=='d1' else root)/'dist'/(scene+'.html')).read_bytes()
manifest=root/'SHA256SUMS'
seen=set()
for line in manifest.read_text(encoding='utf8').splitlines():
    digest,name=line.split('  ',1)
    p=(root/name).resolve()
    assert p.is_relative_to(root) and name not in seen and sha(p)==digest,name
    seen.add(name)
assert {'qa/verify_tps.py','dist/compare.html','dist/checker.html','dist/river.html','dist/bridge.html','motion/check-tps.js','evidence/tps/D1-red.json','QA.md'}<=seen
print('TPS snapshot OK',len(seen),'files, 6 exact D1 routes, 6 offline payloads, 28 protection commands.')
