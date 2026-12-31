'use strict';
// Read-only audit of the recorded evidence. Unlike cli audit it does not
// require every unrelated historical checkout to exist on the reader's PC.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {home,root,read,digest,hash}=require('./core/integrity.cjs');
const {checkLock,unblind}=require('./core/blind.cjs'),{checkField,validateDir}=require('./cli.cjs');
const p=(...n)=>path.join(home,'results',...n);
const get=f=>read(p(f+'.json'));
function judge(folder){
 const index=get(folder+'/index'),cases=Array.isArray(index)?index:index.data;
 const {a,b,notes}=get(folder+'/judges');
 assert.equal(a.length,cases.length);assert.equal(b.length,cases.length);assert.equal(notes.length,cases.length);
 const totals={tp:0,tn:0,fp:0,fn:0,unresolved:0,unresolvedAlerts:0,alerts:0,agree:0,n:cases.length};
 const rows=cases.map((c,i)=>{
  const h=c.data?.photo||c.photo;
  assert.equal(h,digest(p(folder,c.id+'.jpg')));
  for(const v of [a[i],b[i]])assert.ok(['N','P','U'].includes(v));
  const flag=!!c.rule;
  if(flag)totals.alerts++;
  if(a[i]===b[i])totals.agree++;
  const decision=a[i]===b[i]?a[i]:'U';
  const verdict=decision==='U'?'unresolved':decision==='P'?flag?'tp':'fn':flag?'fp':'tn';
  totals[verdict]++;if(verdict==='unresolved'&&flag)totals.unresolvedAlerts++;
  const which=c.which||'regression';
  const report=get('field/'+which+'/spatial/review'),id=c.sample?.id||c.sample;
  assert.equal(report.flags.find(f=>(f.members||[f.id]).includes(id))?.rule||'',c.rule);
  return {id:c.id,which,sample:id,rule:c.rule,a:a[i],b:b[i],decision,verdict,note:notes[i]}
 });
 const {tp,fn,fp,tn,alerts,unresolvedAlerts}=totals;
 const rate=(n,d)=>d?n/d:null;
 return {totals:{...totals,recall:rate(tp,tp+fn),miss:rate(fn,tp+fn),fpr:rate(fp,fp+tn),
   falseDiscovery:rate(fp,tp+fp),minFalseShare:rate(fp,alerts),maxFalseShare:rate(fp+unresolvedAlerts,alerts)},rows}
}
function summary(){
 const sign=get('sealed'),lock=checkLock(),targets=checkField(),score=get('score'),base=get('baseline');
 assert.equal(hash(JSON.stringify(base.files)),lock.gameTree);
 assert.equal(base.tree,lock.gameTree);
 assert.equal(base.legacy,require('../portable/check.cjs').frozen());
 const field={};let steps=0,feedback=0;
 for(const [k,v] of Object.entries(targets)){
  const dir=p('field',k),rec=read(path.join(dir,'run.json'));
  validateDir(dir);
  const rel=v+'/dist/river.html';
  assert.equal(rec.hash,base.files[rel]);
  if(fs.existsSync(path.join(root,rel)))assert.equal(digest(path.join(root,rel)),rec.hash);
  assert.deepEqual(Object.keys(rec.modules).sort(),['explore','kinetics','spatial','video']);
  const items=Object.fromEntries(Object.entries(rec.modules).map(([key,item])=>[key,item.data]));
  field[k]={target:v,hash:rec.hash,...items};steps+=items.explore.coverage.steps;feedback+=items.explore.coverage.feedback
 }
 const replay=get('review71/replays'),causes={};
 for(const row of replay.data){
  assert.ok(fs.existsSync(p('review71',row.file)));
  if(row.rule!=='route.invisible')continue;
  const key=row.box?.box||'unknown';causes[key]=(causes[key]||0)+1;
 }
 const flight=get('field/flight/check').map(r=>({mode:r.data.mode,flags:r.data.checks.filter(x=>x.flag).map(x=>x.rule)}));
 assert.equal(flight.length,4);assert.deepEqual(flight.map(t=>t.flags),[[],[],[],['forward-responds']]);
 const historical=judge('panel'),additional=judge('spot');
 return {engine:lock.engine,gameTree:base.tree,gameFiles:Object.keys(base.files).length,legacy:base.legacy,rules:lock.tree,lockAt:lock.at,
  predictions:sign.digest,predictedAt:sign.at,fieldTree:get('field-seal').tree,fieldAt:get('field-seal').time,
  blind:{all:score.all,kinds:score.kinds,families:score.families},
  field,steps,feedback,flight,historical:historical.totals,additional:additional.totals,
  replay:{total:replay.data.length,matched:replay.data.filter(x=>x.match).length,causes}}
}
if(require.main===module){
 unblind(true);
 const s=summary();assert.deepEqual(s,get('summary'));
 const m=get('delivery');
 for(const [file,d] of Object.entries(m.files))assert.equal(digest(path.join(root,file)),d,file);
 assert.equal(hash(JSON.stringify(m.files)),m.tree);
 console.log('Verified recorded experiment, review samples and delivery:',m.tree);
 console.log('Run cli.cjs audit separately to verify every local game file.')
}
module.exports={summary,judge,get,p};
