"""Evidence must be from this exact build. Missing or partial suites are red."""
import hashlib,json,pathlib
P=pathlib.Path
def sha(file):return hashlib.sha256(P(file).read_bytes()).hexdigest()
def read(key):return json.loads(P('reports',key+'.json').read_text(encoding='utf8'))
def finish(report):
 old,ab=report['old'],report['build']
 new=sha('game/dist/shuangxi.html')
 assert sha('dist/Anim-War-Motion-A.html')==old and sha('dist/Anim-War-Motion-B.html')==new
 manifest=read('inventory')
 assert manifest['raw']==manifest['B'] and len(manifest['B']['hits'])==4
 assert read('art-B')['page']['sha256']==new and len(read('art-B')['ok'])==20
 g=read('geometry')
 assert g['count']>0 and not g['errors']
 assert report['yard']==29 and report['station']==19
 stages={k:read(k) for k in ['A','crawl','hero','B']}
 for k,v in stages.items():
  assert v['frames']==report['framesPerVersion'] and v['sha256']==ab
  assert v['matrix']==stages['A']['matrix'] and v['world']==stages['A']['world']
  assert v['checks']==stages['A']['checks'] and v['inputs']==stages['A']['inputs']
  if k!='A':assert v['groups']['terrain']['failed']==0 and 'neck.gap' not in v['faults']
  if k in ('hero','B'):assert all('hero' not in r['byActor'] for r in v['faults'].values())
 p=read('parity')
 assert p['ok'] and not p['firstDifference'] and len(p['versions'])==5 and len(p['switches'])>=70
 for k,h in [('AB',ab),('B',new),('raw',old)]:assert p['builds'][k]['sha256']==h
 assert len(set(v['traceSha256'] for v in p['versions'].values()))==1
 for v in p['versions'].values():
  assert v['hud']['samples']>=3600 and v['hud']['warnings']>0
  assert v['gun']['shots']==v['gun']['visible']>=6 and v['scenes']>=55
 w=read('workers')
 assert w['sha256']==ab and not w['failed'] and w['frames']>=177408 and w['switches']>=12
 assert len(w['rapid'])>=2 and all(t['peak']<=.245 for t in w['rapid'])
 assert set(w['perHz'])=={'20','30','60'} and len(w['liveShots'])>=3 and all(t['rifle'] for t in w['liveShots'])
 l=read('live')
 assert l['sha']==ab and not l['B']['stats']['failed'] and len(l['B']['results'])==4 and len(l['B']['clips'])==13
 c=read('core')
 assert c['sha']==new and len(c['checks'])>=61 and not c['failures'] and not c['errors']
 z=read('zones/zones')
 assert len(z)==5 and all(row['sha']==new and not row['errors'] and row['views'] for row in z)
 for side,h in [('A',old),('B',new)]:
  y=read('yard-'+side+'/suite')
  assert y['sha']==h and len(y['exit'])==13 and not any(y['exit'].values())
  body=read('yard-'+side+'/evidence/body/key')
  assert body['candidate']==h and sum(r['frames'] for r in body['clips'])==612
  for r in body['clips']:
   assert sha('reports/yard-'+side+'/evidence/body/'+r['key']+'.mp4')==r['sha256']
 for i,sub in enumerate(['','crouch/','prone/']):
  j=read('interaction/'+sub+'motion')
  assert j['html']==new and j['stance']==i and j['video'] and not j['errors'] and not j['failures']
  assert len(j['trials'])==9 and all(t['checks'] and all(t['checks'].values()) for t in j['trials'])
  assert sum(bool(t.get('blocked')) for t in j['trials'])==(8 if i==2 else 0)
  assert P('reports/interaction',sub,'motions.mp4').stat().st_size>5000
 vis=read('visibility')
 assert vis['sha']==ab and not vis['errors'] and len(vis['samples'])==78
 assert all(v['ideal']>1000 and v['ratio']>=.85 and v['clipLoss']<.003 for v in vis['samples'])
 web=read('web/result')
 assert web['ok'] and web['html']==ab and web['checks'] and not web['errors'] and len(web['clips'])>=47
 assert web['screenshots'] and all(P('reports/web',f).is_file() for f in web['screenshots'])
 for path,key in [('legacy','10804 frames'),('cuts','4356')]:
  assert key in P('reports/'+path+'.log').read_text(encoding='utf8')
 report.update(standalone=new,workerFrames=w['frames'],motionSteps={k:v['failed'] for k,v in stages.items()},
               geometry=g['count'],renderedTerrainClips=l['B']['clips'],samples=p['matchedSamples'],
               sameWorldSwitches=len(p['switches']),web=web['browser'],browserClips=len(web['clips']))
