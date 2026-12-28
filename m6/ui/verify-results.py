"""Additional postconditions for recorded suites. Invoke from source archive root."""
from pathlib import Path as P
import hashlib,json,sys
def sha(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
def read(p): return json.loads(P(p).read_text(encoding='utf8'))
def page(k):return sha('dist/Anim-War-M6-'+k+'.html')
for k in 'AB':
 assert page(k)==sha(k+'/dist/shuangxi.html')
 for mode in ['routes','careful']:
  f=read('evidence/'+k+'/game/'+mode+'-D.json')
  assert not f['errors'] and f['sha']==page(k)
  assert [v['name'] for v in f['trials']]==['orchard','west','coat','window','ditch']
  for t in f['trials']:
   assert t['hp']==52 and t['ammo']==4 and not t['trouble'] and not [x for x in t['history'] if x[1]=='confirm'],t['name']
   assert t['page']==('' if t['name']=='ditch' else 'end')
   if t['name']=='ditch':assert t['at']=='18:14'
   assert t['bag']['coat']==(t['name']=='coat')
   assert t['bag']['road']==t['bag']['gauze']==(t['name']=='window')
  print(k,mode,[(t['name'],t['at']) for t in f['trials']])
 d=read('evidence/'+k+'/suite.json')
 assert len(d['exit'])==12 and d['sha']==page(k) and not any(d['exit'].values())
first,second=[read('evidence/'+k+'/game/qa/sx/duty.json') for k in 'AB']
assert first['senses']==second['senses'] and len(first['senses'])==16
for x,y in zip(first['scenarios'],second['scenarios']):
 assert all(x[k]==y[k] for k in ['id','hammer','detached','safe','departure','gone']) and all(x['same']) and all(y['same'])
assert not first['failures'] and not second['failures']
for name,total,prop,ok in [('core',61,'checks','pass'),('parity',17,'results','ok'),('ui/results',30,'checks','ok')]:
 d=read('evidence/'+name+'.json')
 assert len(d[prop])==total and all(x[ok] for x in d[prop]) and not d['errors']
 assert d['sha']==({'A':page('A'),'B':page('B')} if name=='parity' else page('B' if name=='core' else 'AB'))
for path,n in [('',305),('crouch/',305),('prone/',53)]:
 d=read('evidence/motion/'+path+'motion.json')
 assert d['html']==page('B') and d['test']==sha('B/qa/sx/m6-motion.cjs') and not d['errors'] and not d['failures']
 assert sum(t['count'] for t in d['trials'])==n and len(d['trials'])==9
g=read('evidence/art/geometry.json')
assert g['count']==615 and not g['errors'] and len(read('evidence/art/audit-final.json')['ok'])==20
assert len(read('evidence/art/views/zones.json'))==5
assert len(list(P('B/art/models').glob('*.glb')))==len(list(P('B/art/models').glob('*.sculta')))==29
assert all(sha(P('A')/k)==v for k,v in read('evidence/snapshot.json').items())
print('Verified original, builds, suites, routes, duty, motion, asset and comparison results.')
