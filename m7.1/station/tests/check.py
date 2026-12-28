"""Offline GLB & packaging checks, Python standard library. Run via build.py."""
from pathlib import Path as P
import gzip,hashlib,struct,math,json,re,collections,base64
def load(path):return json.loads(P(path).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def sub(a,b):return [u-v for u,v in zip(a,b)]
def area2(a,b,c):
 x,y,z=sub(b,a);u,v,w=sub(c,a)
 return math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)
data=load('assets/manifest.json')
tokens=load('style/tokens.json')
base=gzip.decompress(P('reference/yard01b.html.gz').read_bytes())
text=base.decode().splitlines()
for key,entry in tokens['evidence'].items():
 assert '0x'+entry['hex'] in text[entry['line']-1] and tokens['colors'][key]==entry['hex']
out=P('dist/Anim-War-Field-Station.html').read_bytes()
assert not re.search(br'<(?:script|link|img|audio|video|iframe)\b[^>]*(?:href|src)\s*=\s*["\']?(?:https?:)?//',out,re.I)
assert b'animwar.shuangxi.yard1b.' not in out and b'animwar.lab.fieldcare.01b.v1.' in out
assert b'__PACK__' not in out and b'__SCULTA_BOUNDS__' not in out
assert P('vendor/gsap.cjs').read_bytes() in out
counts={};colors=collections.Counter();parts=0;limit=data['def']['triangleBudget']
bounds=load('tests/bounds.json');pivots={}
for m in data['summary']:
 name=m['name'];b=P('assets/'+name+'.glb').read_bytes()
 assert sha(b)==m['glb'] and base64.b64encode(b) in out
 assert sha(P('assets/'+name+'.sculta').read_bytes())==m['src']
 assert name not in counts and set(m['inks'])==set(bounds[name])
 assert all(0<=u<=.03 for u in m['inks'].values())
 magic,version,size,n,tag=struct.unpack_from('<4sIII4s',b)
 assert (magic,version,size,tag)==(b'glTF',2,len(b),b'JSON')
 g=json.loads(b[20:20+n]);length,chunk=struct.unpack_from('<I4s',b,20+n)
 assert chunk==b'BIN\0' and n+28+length==len(b)
 def read(key):
  a=g['accessors'][key];v=g['bufferViews'][a['bufferView']];assert not v.get('byteStride')
  k=3 if a['type']=='VEC3' else 1
  fmt='<'+{5126:'f',5123:'H',5125:'I'}[a['componentType']]*k
  start=28+n+v.get('byteOffset',0)+a.get('byteOffset',0);end=start+struct.calcsize(fmt)*a['count']
  assert end<=len(b)
  return list(struct.iter_unpack(fmt,b[start:end]))
 tris=0;seen=collections.Counter()
 for node in g['nodes']:
  if 'mesh' not in node:
   assert node['name'] in m['joints']
   assert math.dist(node['translation'],m['joints'][node['name']])<1e-5
   pivots[node['name']]=m['joints'][node['name']]
   continue
  assert node['name'] in m['inks'] and 'matrix' not in node
  assert node['extras']['sculta']['watertight'] and not node['extras']['sculta']['non_manifold_edges']
  assert all(math.isfinite(v) and abs(v)>1e-8 for v in node.get('scale',[1,1,1]))
  assert abs(math.hypot(*node.get('rotation',[0,0,0,1]))-1)<1e-5
  parts+=1
  for prim in g['meshes'][node['mesh']]['primitives']:
   assert prim.get('mode',4)==4
   col=g['materials'][prim['material']]['name'][1:]
   seen[col]+=1;colors[col]+=1
   vert=read(prim['attributes']['POSITION']);norm=read(prim['attributes']['NORMAL'])
   idx=[t[0] for t in read(prim['indices'])]
   assert len(idx)%3==0 and len(vert)==len(norm) and max(idx)<len(vert)
   assert all(math.isfinite(v) for p in vert for v in p)
   assert all(abs(math.hypot(*t)-1)<.001 for t in norm)
   for i in range(0,len(idx),3):
    assert area2(*(vert[k] for k in idx[i:i+3]))>1e-12
   tris+=len(idx)//3
 wanted=collections.Counter()
 for key,q in m['swatches'].items():wanted[tokens['colors'][key]]+=q
 assert seen==wanted,(name,seen,wanted)
 assert tris==m['triangles'] and len(m['inks'])==m['parts']
 counts[name]=tris
assert parts==sum(len(v) for v in bounds.values())
assert set(pivots)=={'lid','flag','wick','curtain_l','curtain_r'}
assert {'supply','cot','lamp','curtain'}<=set(data['targets'])
assert math.dist(pivots['lid'],[0,1.33,-.591])<1e-6
assert set(counts)==set(x['asset'] for x in data['instances'])
for item in data['instances']:
 if any(m['name']==item['asset'] and m['joints'] for m in data['summary']):
  assert item['rot']==0 and item['scale']==1, 'rigid parent needed for a joint'
triangle_count=sum(counts[t['asset']] for t in data['instances'])
assert triangle_count==data['tris']<=limit
assert all(0<t['seconds']<=3 for t in data['def']['tracks'].values())
assert all(math.isfinite(v) for row in data['solids'] for v in row[1:])
# Conservative sweep of the moving lid envelope. Check the posts and cabinet.
lid=[-0.911,1.395,-2.537];heights=[]
for i in range(101):
 u=-i*data['def']['tracks']['lid']['openAngle']/100
 for a in [-.061,1.306]:
  for h in [-.17,.261]:
   y=lid[1]+a*math.sin(u)+h*math.cos(u);z=lid[2]+a*math.cos(u)-h*math.sin(u);heights.append(y)
   for id,x0,y0,z0,w,d,l in data['solids']:
    if id=='kit':continue
    assert not (abs(x0-lid[0])<w/2+1.018 and abs(y0-y)<d/2 and abs(z0-z)<l/2),('lid sweep',id,i)
report=dict(baseline=sha(base),output=sha(out),bytes=len(out),models=len(counts),parts=parts,instances=len(data['instances']),
 triangles=triangle_count,triangleLimit=limit,binaryGLBBytes=sum(m['bytes'] for m in data['summary']),maxLidY=round(max(heights),4),
 palette=len(set(tokens['colors'].values())),usedColors=len(colors),colorUsage=colors,solids=len(data['solids']),pivots=pivots)
P('dist/check.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print('PASS',len(counts),'assets',parts,'parts',len(colors),'colors',triangle_count,'triangles')
