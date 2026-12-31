'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {home,out,old,put,get,locked}=require('./core/archive.cjs');
const {historical,readData}=require('./core/field.cjs');
const {evaluate,compare,judge}=require('./core/judge.cjs');
const {tree,walk,read,digest}=require('../v2/core/integrity.cjs');
function counts(rows,which){
 const x={tp:0,tn:0,fp:0,fn:0,posU:0,negU:0,unrated:0,n:rows.length};
 for(const r of rows){
  if(r.truth==='U'){x.unrated++;continue}
  const p=r.truth==='P',v=r[which];
  x[v==null?p?'posU':'negU':v?p?'tp':'fp':p?'fn':'tn']++
 }
 const div=(a,b)=>b?a/b:null,positive=x.tp+x.fn+x.posU,negative=x.tn+x.fp+x.negU;
 return {...x,positive,negative,recallFloor:div(x.tp,positive),missOnDecided:div(x.fn,x.fn+x.tp),
  missedOrUnresolved:div(x.fn+x.posU,positive),fpr:div(x.fp,x.tn+x.fp),coverage:div(x.tp+x.tn+x.fp+x.fn,positive+negative)}
}
function panel(name){
 const labels=get(name+'-judges'),idx=get(name+'/index').items;
 const traces={};for(const field of new Set(idx.map(x=>x.which))){
  const source=path.join(out,'field',field);
  const prev=read(path.join(field==='regression'?historical(field):path.join(source,'original'),'spatial/review.json'));
  traces[field]={data:new Map(readData(source,'route').samples.map(s=>[s.id,s])),keys:new Set(prev.flags.flatMap(f=>f.members||[f.id]))}
 }
 for(const key of ['a','b','notes'])assert.equal(idx.length,labels[key].length);
 const rows=idx.map((x,i)=>{
  const {a,b,notes}=labels;
  const image=path.join(out,name,x.id+'.jpg');assert.equal(digest(image),x.sha);
  const source=traces[x.which],input=source.data.get(x.sample);assert.equal(source.keys.has(x.sample),!!x.old);
  assert.equal(judge(input).flag,x.flag);assert.ok(x.match);
  const truth=a[i]===b[i]?a[i]:'U';
  return {id:x.id,which:x.which,sample:x.sample,previous:!!x.old,current:x.flag,a:a[i],b:b[i],truth,note:notes[i],rule:x.rule,progress:x.actual}
 });
 return {previous:counts(rows,'previous'),current:counts(rows,'current'),rows}
}
function regression(name){
 const pick=f=>read(path.join(old,'results',name,f+'.json'));
 const j=pick('judges'),idx=pick('index'),rows=Array.isArray(idx)?idx:idx.data;
 const cache={};
 const voted=rows.map((x,i)=>{
  const which=x.which||'regression';
  if(!cache[which])cache[which]=new Map(readData(path.join(out,'field',which),'route').samples.map(t=>[t.id,t]));
  const s=cache[which].get(x.sample?.id||x.sample);
  return {id:x.id,truth:j.a[i]===j.b[i]?j.a[i]:'U',previous:!!x.rule,current:judge(s).flag}
 });
 return {previous:counts(voted,'previous'),current:counts(voted,'current'),rows:voted}
}
function trim(x){const {rows,...scores}=x;return scores}
function summary(){
 const m=locked();
 const legacy=evaluate(compare(read(path.join(old,'holdout/public.json'))),read(path.join(old,'holdout/key.json')));
 const field={};
 for(const n of [...m.samples,'calibration','regression']){
  const reports=get('field/'+n+'/run'),dir=path.join(out,'field',n);
  const legacyRoot=m.samples.includes(n)?path.join(dir,'original'):historical(n);
  const prior=read(path.join(legacyRoot,'run.json'));assert.equal(prior.errors.length,0);
  const modules={};
  for(const [k,v] of Object.entries(reports.modules)){
   const env=v.environment;
   assert.equal(env.source,prior.hash);assert.equal(env.pointerLock,'virtual-v1');assert.ok(env.headless);
   assert.deepEqual(env.errors,[]);assert.deepEqual(env.blockedExternal,[]);
   assert.equal(digest(path.join(dir,k,'samples.json.gz')),v.observations);
   const {environment,observations,...detail}=v;modules[k]=detail
  }
  const experience=readData(legacyRoot,'explore');
  field[n]={...modules,source:prior.hash,explore:{runs:experience.runs.length,...experience.coverage,alerts:prior.modules.explore.data.flags}}
 }
 const film=read(path.join(home,'verification/film/report.json')).map(({data:d})=>{
  assert.equal(d.sha256,digest(path.join(home,'verification/film',d.video)));
  const turns=frames=>{
   const a=frames.map(x=>x.rendered),steps=a.slice(1).map((v,i)=>Math.sign(v-a[i])).filter(Boolean);
   return {frames:frames.length,reversals:steps.filter((v,i)=>i&&v!==steps[i-1]).length,span:(Math.max(...a)-Math.min(...a))*180/Math.PI}
  };
  return {id:d.id,summary:d.summary,observed:turns(d.frames.slice(73,120)),partial:turns(d.frames.slice(73,102)),control:turns(d.control.frames.slice(73,102)),error:d.maxError}
 });
 const panelHash=get('panel-seal');assert.deepEqual(tree(walk(path.join(out,'panel'))).files,panelHash.files);
 return {version:m.release,gameTree:m.gameTree,detector:m.tree,prediction:get('receipt').predictions,fieldTree:get('field-seal').tree,
  blind:trim(get('score')),island:trim(get('transfer-score')),originalCases:trim(legacy),
  panel:panel('panel'),additional:panel('additional'),oldSpot:regression('spot'),oldPanel:regression('panel'),field,film}
}
if(require.main===module){
 const s=summary();
 if(fs.existsSync(path.join(out,'summary.json')))assert.deepEqual(get('summary'),s);else put('summary',s);
 for(const k of ['oldSpot','oldPanel','panel','additional'])console.log(k,s[k].previous,s[k].current);
 console.log(s.film.map(x=>[x.id,x.observed,x.control]),s.originalCases.current.all)
}
module.exports={summary,counts};
