'use strict';
// Independent accounting. Preserve the source verdicts, the exact endpoints
// of a reload and every hit from the camera probe, including cross-save chords.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,put,read}=require('../../GameChecker/core/model.cjs');
const {folder,verify}=require('../r68qa/r6.cjs');
const [t,id]=process.argv.slice(2),dir=folder(id),j=path.join;
const prev='R6-20261229-1d203ee1',sha=fileSha(path.resolve(__dirname,'../../D24R68/dist/river.html'));
const metrics=k=>read(j(folder(k+'-metrics'),'checks.json'));
const count=()=>({intervals:0,frames:0,flips:0,peak:0});
function summarize(k){
 const x=metrics(k),types={},cases={},result=count();
 const add=(v,w)=>{v.intervals++;v.frames+=w.end-w.start+1;v.flips+=w.flips;v.peak=Math.max(v.peak,w.peak)};
 for(const z of x.warnings){
  add(result,z);
  const c=z.case.replace(/-[1-3]$/,'');add(cases[c]??=count(),z);
  for(const key of z.keys)add(types[key]??=count(),z)
 }
 return {sha:x.sha,types,cases,result}
}
const input=read(j(folder(t+'-players'),'checks.json'));
const rows=[];
for(const [name,data] of Object.entries(input.sources)){
 const source=folder(t+'-'+name);verify(source);
 assert.equal(read(j(source,'manifest.json')).hash,sha);
 const f=j(source,data.id+'.json'),steps=read(j(source,'steps.json'));
 assert.equal(fileSha(f),data.sha);
 const {frames}=read(f),findings=[],transfers=[],viols=[];
 for(const [i,cur] of frames.entries()){
  const prior=frames[i-1],reset=prior&&prior.tick>cur.tick;
  if(reset){
   const group=steps.find(s=>s.seq>=cur.i).k;
   const replay=read(j(source,'config.json'));
   const player=read(path.resolve(__dirname,'../../GameChecker/reports',t+'-blind',name.at(-1),'result.json'));
   const action=player.rows[group];
   assert.ok(name.startsWith('last')&&action.input.startsWith('click ')&&cur.hp>prior.hp);
   assert.ok(input.restarts.find(x=>x.suffix===name&&x.from.i===prior.i&&x.to.i===cur.i));
   transfers.push({group,input:action.input,from:prior.tick,to:cur.tick,i:cur.i,source:prior.pos,destination:cur.pos,originalChord:cur.path,clear:cur.clear});
  }
  if(cur.inside||cur.clip||cur.wall||cur.clear<.04||cur.path){
   const item={i:cur.i,tick:cur.tick,inside:cur.inside,clip:cur.clip,wall:cur.wall,clear:cur.clear,path:cur.path,reset};
   findings.push(item);
   if(cur.inside||cur.clip||cur.wall||cur.clear<.04||!reset)viols.push(item)
  }
 }
 rows.push({name,file:data.sha,frames:frames.length,original:data.original,findings,transfers,sameWorldHits:viols,hidden:frames.filter(x=>!x.visible).length})
}
fs.mkdirSync(dir);
const result={driver:fileSha(__filename),sha,old:summarize(prev),latest:summarize(t),rows};
assert.equal(result.latest.sha,sha);put(j(dir,'checks.json'),result);
console.log(rows.map(r=>[r.name,r.frames,r.findings.length,r.transfers.length,r.sameWorldHits.length,r.hidden]));
if(rows.some(r=>r.sameWorldHits.length))process.exitCode=1;
