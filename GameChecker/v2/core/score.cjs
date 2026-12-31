'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const {home}=require('./integrity.cjs');
const fields={
 route:'intent progress visible radius restricted clearance slope',
 support:'height gaps suspended',
 motion:'height speed mode dt frames',
 encounter:'job action weapon shots confirmed distances dt escort'
};
function filter(sample){
 const {kind}=sample;
 assert.ok(Object.hasOwn(fields,kind));
 const data={kind};
 for(const field of fields[kind].split(' '))data[field]=sample[field];
 if(kind==='motion')data.frames=sample.frames.map(({lateral,roll,feet,stock})=>({lateral,roll,feet,stock}));
 return data
}
// No filesystem/require, case IDs, paths, sibling cases or answer key in this context.
function classifier(name){
 const source=fs.readFileSync(path.join(home,name),'utf8');
 const code=new vm.Script("'use strict';const module={exports:{}};\n"+source+'\nJSON.stringify(module.exports.classify(JSON.parse(input)));');
 return sample=>JSON.parse(code.runInNewContext({input:JSON.stringify(filter(sample))},{timeout:1000,contextCodeGeneration:{strings:false,wasm:false}}))
}
function predict(samples){
 const spatial=classifier('spatial/rules.cjs'),kinetics=classifier('kinetics/score.cjs');
 const ids=new Set();
 return samples.map(s=>{
  assert.ok(typeof s.id==='string'&&!ids.has(s.id));ids.add(s.id);
  const scorer=['route','support'].includes(s.kind)?spatial:kinetics;
  try{
   const v=scorer(s);assert.equal(typeof v.flag,'boolean');
   const ok=v.checked!==false&&!v.invalid;
   return {id:s.id,kind:s.kind,flag:ok?v.flag:null,reason:v.reason,rules:v.rules||[v.rule].filter(Boolean),metrics:v.metrics}
  }catch(e){return {id:s.id,kind:s.kind,flag:null,error:e.message}}
 })
}
const ratio=(a,b)=>b?a/b:null;
function metrics(rows){
 const n=rows.length,ct=k=>rows.filter(r=>r.verdict===k).length;
 const tp=ct('TP'),fp=ct('FP'),tn=ct('TN'),fn=ct('FN'),unscored=ct('NA');
 const actual=rows.filter(x=>x.positive).length;
 return {n,tp,fn,fp,tn,unscored,coverage:ratio(n-unscored,n),recall:ratio(tp,tp+fn),miss:ratio(fn,tp+fn),falsePositiveRate:ratio(fp,fp+tn),falseDiscoveryRate:ratio(fp,tp+fp),precision:ratio(tp,tp+fp),recallFloor:ratio(tp,actual)}
}
function score(predictions,truth){
 const labels=new Map(truth.map(x=>[x.id,x]));
 assert.equal(labels.size,truth.length);assert.equal(truth.length,predictions.length);
 const rows=predictions.map(p=>{
  const key=labels.get(p.id);assert.ok(key);labels.delete(p.id);
  const {positive,why,family}=key;assert.equal(typeof positive,'boolean');
  if(key.kind)assert.equal(key.kind,p.kind);
  assert.ok([true,false,null].includes(p.flag));
  const verdict=p.flag===null?'NA':p.flag?(positive?'TP':'FP'):(positive?'FN':'TN');
  return {...p,positive,why,family,verdict}
 });
 const group=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].sort().map(k=>[k,metrics(rows.filter(r=>r[key]===k))]));
 const kinds=group('kind'),macro={};
 for(const field of ['recall','miss','falsePositiveRate','precision']){
  const m=Object.values(kinds).map(v=>v[field]).filter(v=>v!==null);
  macro[field]=ratio(m.reduce((a,b)=>a+b,0),m.length)
 }
 return {all:metrics(rows),kinds,macro,families:group('family'),rows}
}
module.exports={predict,score,metrics,filter};

