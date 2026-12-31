'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),z=require('node:zlib');
const {home,out,old,file,get,put,iso,locked,checkPredictions}=require('./archive.cjs');
const {check,walk,tree,digest,save,read}=require('../../v2/core/integrity.cjs');
const {session,fileFor,open}=require('../../v2/core/harness.cjs');
const {run:legacy}=require('../../v2/core/run.cjs');
const {judge}=require('./judge.cjs');
const readData=(dir,k)=>JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,k,'samples.json.gz'))));
const tally=a=>a.reduce((m,k)=>(m[k]=(m[k]||0)+1,m),{});
const ruleKey=x=>typeof x==='string'?x:x.rule;
function evaluateField(k,data){
 const all=data.samples||[];
 const list=all.map(s=>judge(s));
 assert.equal(new Set(list.map(x=>x.id)).size,all.length);
 const eligible=list.filter((r,i)=>k!=='route'||!all[i].overlap);
 return {count:all.length,eligible:eligible.length,unscored:eligible.filter(v=>v.flag===null).length,
  positives:eligible.filter(x=>x.flag).length,counts:tally(eligible.flatMap(x=>x.rules.map(ruleKey))),
  rows:list.filter(x=>x.flag!==false)}
}
async function enhance(b,target,dir,raw,mods){
 const reports={};
 for(const k of mods){
  const sub=path.join(dir,k);fs.mkdirSync(sub);
  const lib=require(path.join(home,k,k==='support'?'field.cjs':'index.cjs'));
  const input=readData(raw,k==='tempo'?'kinetics':'spatial');
  console.log(target,k,iso());
  const {data,environment}=await session(b,fileFor(target),lib.probe,page=>lib.collect(page,input,sub));
  assert.equal(environment.pointerLock,'virtual-v1');assert.ok(environment.headless);
  assert.deepEqual(environment.errors,[]);assert.equal(environment.blockedExternal.length,0);
  const review=evaluateField(k,data);
  const zip=path.join(sub,'samples.json.gz');
  fs.writeFileSync(zip,z.gzipSync(Buffer.from(JSON.stringify(data))),{flag:'wx'});
  save(path.join(sub,'review.json'),review);
  const {rows,...counts}=review;
  reports[k]={...counts,coverage:data.coverage,missing:data.missing,environment,observations:digest(zip)};
  console.log(JSON.stringify(counts))
 }
 save(path.join(dir,'run.json'),{target,modules:reports});return reports
}
const historical=which=>path.join(old,'results/field',which);
const known={calibration:'D24R69',regression:'D24R71',north:'D24C',south:'D24D'};
async function dev(which,tag,mods){
 assert.ok(Object.hasOwn(known,which));assert.match(tag,/^[a-zA-Z0-9_-]+$/);
 const dir=path.resolve(home,'../../.m9-work/gc21-'+tag);
 fs.mkdirSync(dir);const b=await open();
 try{await enhance(b,known[which],dir,historical(which),mods)}finally{await b.close()}
 console.log(dir)
}
async function batch(){
 checkPredictions();const m=locked(),base=path.join(out,'field');fs.mkdirSync(base);
 const b=await open();
 try{
  for(const [which,target] of Object.entries(known)){
   const dir=path.join(base,which);fs.mkdirSync(dir);
   await enhance(b,target,dir,historical(which),['calibration','regression'].includes(which)?['route','support','tempo']:['route'])
  }
  for(const target of m.samples){
   const dir=path.join(base,target);fs.mkdirSync(dir);
   const raw=path.join(dir,'original');
   const s=await legacy(b,target,raw,['spatial','kinetics','explore','video']);
   const mods=[];
   if(s.modules.spatial)mods.push('route','support');
   if(s.modules.kinetics)mods.push('tempo');
   await enhance(b,target,dir,raw,mods)
  }
 }finally{await b.close()}
 assert.equal(check(),m.gameTree);locked();
 const seal={at:iso(),receipt:digest(file('receipt')),...tree(walk(base))};
 put('field-seal',seal);console.log(seal.tree)
}
module.exports={readData,tally,ruleKey,historical,known,evaluateField,dev,batch};
