"""Aggregate every rAF interval. Avoid averaging window percentiles."""
from pathlib import Path
import json,math,hashlib,sys
root=Path(__file__).resolve().parents[1]
directory=root/'evidence/banks'
label=sys.argv[1] if len(sys.argv)>1 else 'final'
src=directory/('soak-1200-'+label+'.json')
data=json.loads(src.read_bytes())
assert data['sha256']==hashlib.sha256((root/'dist/river.html').read_bytes()).hexdigest()
assert not data['errors']
def stats(rows):
    a=sorted(f for r in rows for f in r['frames'])
    return dict(windows=len(rows),n=len(a),ms=round(sum(a),2),p50=a[(len(a)-1)//2],
                p95=a[math.ceil(.95*len(a))-1],p99=a[math.ceil(.99*len(a))-1],
                worst=a[-1],slow=sum(x>20 for x in a))
rows=data['rows']
result={'source':src.name,'sha256':data['sha256'],'environment':data['environment'],
        'complete':data['complete'],'overall':stats(rows),
        'scenes':{name:stats([r for r in rows if r['name']==name]) for name in sorted({r['name'] for r in rows})},
        'activeContacts':sum(bool(r['last'][7]) for r in rows if r['name']=='contact'),
        'objectsAfterWarmup':{k:sorted({r['last'][i] for r in rows[18:]}) for i,k in [(5,'geometries'),(6,'textures')]}}
print(json.dumps(result,ensure_ascii=False,indent=1))
if data['complete']:
    assert data['elapsedMs']>=1200000 and abs(result['overall']['ms']-data['elapsedMs'])<100
    (directory/('performance-'+label+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')
