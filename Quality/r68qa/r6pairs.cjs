'use strict';
// Audit recorded inputs, not just the number of cases. Preserve divergent
// timelines, including streams cut short by injury or the end of a world.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {folder,verify,bind}=require('./r6.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const [B,label]=process.argv.slice(2),A='R6-20261229-9a923517';
const refs={camera:[A+'-camera'],space:[A+'-space01'],orbit2:[A+'-orbit2'],
  cover:[A+'-direct',A+'-cover'],
  actions:['R6-20261229-151611-9a923517-actionsA1','R6-20261229-151754-9a923517-actionsA2','R6-20261229-151943-9a923517-actionsA3']};
for(const n of ['move','move2','move3','space2','space3','fire','rates','actions23'])refs[n]=[A+'-pa-'+n];
const j=path.join,dir=folder(label),seen={},rows=[],inputs={},plays={};
const load=(id,f)=>JSON.parse(fs.readFileSync(j(folder(id),f+'.json')));
const hashA=bind('D24R'),hashB=bind('D24R6');
function read(id,hash){
 if(!seen[id]){
  const p=folder(id);verify(p);
  const m=load(id,'manifest');assert.equal(m.hash,hash);
  inputs[id]=fileSha(j(p,'manifest.json'));seen[id]=load(id,'checks')
 }
 return seen[id]
}
function tape(id,name){
 const {events,frames}=load(id,name);
 const tokens=events.map(e=>JSON.stringify([e.type,e.code,e.down,e.dx,e.dy]));
 return {tokens,ts:events.map(e=>e.t-events[0].t),frames:frames.length}
}
for(const [group,old] of Object.entries(refs)){
 const byName=new Map();
 for(const id of old)for(const c of read(id,hashA))byName.set(c.id,[id,c]);
 const key=require('./r6receipt.cjs')(B,group);
 for(const c of read(key,hashB)){
  const [id,a]=byName.get(c.id),x=tape(id,c.id),y=tape(key,c.id);
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const keys=same(x.tokens,y.tokens),timed=keys&&same(x.ts,y.ts);
  const first=Array.from({length:Math.max(x.tokens.length,y.tokens.length)}).findIndex((_,i)=>x.tokens[i]!==y.tokens[i]||x.ts[i]!==y.ts[i]);
  rows.push({group,id:c.id,A:id,B:key,keys,timed,first,events:[x.tokens.length,y.tokens.length],frames:[x.frames,y.frames],alerts:[Object.keys(a.fail),Object.keys(c.fail)]})
 }
}
for(const mode of ['blind','cross']){
 const id=B+'-'+mode,m=load(id,'manifest');
 assert.deepEqual(m.failures,[]);
 const root=path.resolve(folder(id),m.raw),result={};
 for(const r of m.results){
  const f=j(root,r.id,'result.json');assert.equal(fileSha(f),r.result);
  const v=JSON.parse(fs.readFileSync(f));
  assert.equal(v.sha256,r.version==='R'?hashA:hashB);
  assert.ok(v.empty&&v.ms>0);assert.deepEqual(v.errors,[]);
  for(const x of v.rows)assert.equal(fileSha(j(root,r.id,x.file)),x.digest);
  result[r.id]=v.rows.map(x=>x.ops)
 }
 if(mode==='cross')for(const [a,b] of ['AD','BE','CF'])assert.deepEqual(result[a],result[b]);
 plays[id]=m.results.map(({id,version,groups,activeMs,wallMs})=>({id,version,groups,activeMs,wallMs}));
 inputs[id]=fileSha(j(folder(id),'manifest.json'))
}
const totals={paired:rows.length,sameKeys:rows.filter(x=>x.keys).length,sameTime:rows.filter(x=>x.timed).length};
const data={driver:fileSha(__filename),hashA,hashB,inputs,plays,rows,totals};
fs.mkdirSync(dir);fs.writeFileSync(j(dir,'checks.json'),JSON.stringify(data,null,1));console.log(totals);
