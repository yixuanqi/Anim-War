"""Build the standalone demo only from saves of this exact production build."""
from pathlib import Path
import sys,hashlib,json
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'game'))
import buildsx
doc=json.loads((root/'evidence/bridge/steps.json').read_bytes())
assert not doc['errors'] and not doc['failures']
def render(samples=None):
    name='西桥暮色' if samples else '双溪河两岸'
    return buildsx.candidate(bank=True,preview=samples).replace('双溪河的第一夜 · 晒谷院','归途 · '+name+' | D2.4-TPS').encode('utf8')
main=render()
assert (root/'dist/river.html').read_bytes()==main
assert hashlib.sha256(main).hexdigest()==doc['sha256']
# Run identifiers include wall time and are never shared with the sampler.
for slot in doc['slots'].values():
    slot.pop('run24',None)
data=render({key:doc['slots']['wide' if key=='view' else key] for key in ('view','on','fight')})
(root/'dist/bridge.html').write_bytes(data)
print('bridge',len(data),hashlib.sha256(data).hexdigest())
