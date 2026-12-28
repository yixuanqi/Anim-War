"""Read-only D1 snapshot and evidence audit. Run with python -I -B."""
from pathlib import Path
import hashlib,json,re,sys

if not __debug__:
    raise RuntimeError("Assertions are required")
root=Path(__file__).resolve().parents[1]
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
main='195f25ad2640696049e23cf2e940d991ab3c2b4a5c1d7e5e3c2395e1cd7bd73a'
demo='67648e55d118602cebfe736195bfafcbf14ef6c5199d5d4371997d22ca9e96e1'
old='410576fd34a5d905e500fb0d0745c167547b35ee81c178ac0b61580141d8bcc4'
assert digest(root/'dist/river.html')==main and digest(root/'dist/bridge.html')==demo
assert digest(root/'dist/yard.html')=='3db5ea35c2ab4b8dfbe685fda21cb38dc368a112a73b0f1f0c6cfc2d35dbc5fc'
assert digest(root.parent/'D24C/dist/river.html')==old

def report(name,sha=main):
    d=json.loads((root/'evidence'/(name+'.json')).read_bytes())
    assert d['sha256']==sha,name
    assert not any(d.get(key) for key in ['errors','failures','pageErrors','external']),name
    return d
cert=report('protection/d1cert02-river/verified')
assert len(cert['executions'])==28 and not any(cert['executions'].values())
assert sum(cert['nodeChecks'].values())==297 and len(cert['detectedFaults'])==13
assert len(report('bridge/preview/report',demo)['checks'])==18
assert len(report('bridge/guard')['tests'])==51
assert len(report('visual/visual')['shots'])==17
assert len(report('haul/transport')['matrix'])==12 and len(report('haul/transport')['checks'])==41
for name in ['banks/goal','banks/cold','banks/dry','d0/d02/shore']:
    assert len(report(name)['outcomes'])==48
for name in ['banks/launch','banks/walk-c','banks/continuity','posts/finalD1/posts','banks/layers',
             'haul/witness','haul/follow','c0/tuck-C','c0/retreat-C','d0/d02/summary','blind/seen02/summary']:
    report(name)
assert not report('bridge/d-repeat')['observations']
assert len(report('bridge/c-red',old)['observations'])==2
slots=report('bridge/steps')['slots']
assert slots['hold']['river']['closedAt']==-1 and slots['gap']['river']['closedAt']==18900
assert slots['warn']['river']['warnAt']==18720 and slots['hold']['river']['hitAt']==18900
for guest in ['GuestC','GuestD']:
    p=root/'evidence/blind'/guest
    assert (p/'build.txt').read_text().split()==[main,'chapter']
    assert all((p/(row[:3]+'.jpg')).is_file() for row in (p/'keys.txt').read_text().splitlines())
r=report('routes/d08/routes')['routes']
c=report('routes/c06/routes',old)['routes']
assert len(c)==len(r)==6 and c['replan']['journey'][0]['by']=='timber'
assert r['replan']['journey'][0]['by']=='ford'
assert r['wetEast']['end']['energy']>r['wetFord']['end']['energy']
assert r['wetEast']['secondsToChurch']>r['wetFord']['secondsToChurch']
for f in ['README.md','QA.md','PROGRESS.md','PLAYTEST.md','evidence/d0/D0.md','evidence/routes/README.md']:
    p=root/f
    for url in re.findall(r'\]\(([^)]+)\)',p.read_text(encoding='utf8')):
        assert ((p.parent/url).is_dir() if url.endswith('/') else (p.parent/url).is_file()),(f,url)
manifest=root/'SHA256SUMS'
seen=set()
for line in manifest.read_text(encoding='utf8').splitlines():
    sha,name=line.split('  ',1)
    p=(root/name).resolve()
    assert p.is_relative_to(root) and name not in seen and digest(p)==sha,name
    seen.add(name)
assert {'dist/river.html','dist/bridge.html','game/breach24.js','QA.md','qa/d-guard.cjs'}<=seen
print('D1 snapshot OK',len(seen),'files. Checks are archived results, not new runs.')
