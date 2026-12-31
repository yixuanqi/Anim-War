'use strict';
// Game Checker 2.0. Records are append-only. The original benchmark and releases
// are never overwritten. "audit" reruns scoring only; "scan" runs a fresh game.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {home,root,read,save,tree,walk,digest,rules,check}=require('./core/integrity.cjs');
const {lock,blind,verifyVotes,unblind,checkLock}=require('./core/blind.cjs');
const {open}=require('./core/harness.cjs'),{run,modules,outpath}=require('./core/run.cjs');
const {transfer}=require('./experiments/transfer.cjs');
const result=path.join(home,'results');
function validateDir(dir){
 const s=read(path.join(dir,'run.json'));assert.equal(s.errors.length,0,JSON.stringify(s.errors));
 for(const [key,m] of Object.entries(s.modules)){
  const report=read(path.join(dir,key,'review.json')),e=m.environment;
  assert.equal(e.source,s.hash);assert.equal(e.errors.length,0);assert.ok(e.headless&&e.pointerLock==='virtual-v1');
  assert.equal(digest(path.join(dir,key,'samples.json.gz')),m.data.observations);
  assert.equal(report.entries,m.data.entries)
 }
}
async function batch(){
 const frozen=checkLock();verifyVotes();const base=path.join(result,'field');
 fs.mkdirSync(base);
 const b=await open();
 try{
  // Each page is isolated, adapters receive a page, not a path or a version.
  const targets=[frozen.known,...frozen.holdouts,frozen.regression];
  const dirs={};
  for(const [i,target] of targets.entries()){
   const dir=['calibration','north','south','regression'][i];
   dirs[dir]=target;
   await run(b,target,path.join(base,dir),Object.keys(modules));
  }
  try{console.log(await transfer(b,path.join(base,'flight')))}
  catch(e){save(path.join(base,'transfer-error.json'),{message:e.stack});process.exitCode=1}
  save(path.join(base,'targets.json'),dirs)
 }finally{await b.close()}
 checkLock();assert.equal(check(),frozen.gameTree);
 save(path.join(result,'field-seal.json'),{...tree(walk(base)),time:new Date().toISOString(),rules:frozen.tree});
}
function checkField(){
 const m=read(path.join(result,'field-seal.json'));assert.equal(m.rules,checkLock().tree);
 const dir=path.join(result,'field');assert.equal(tree(walk(dir)).tree,m.tree);
 return read(path.join(dir,'targets.json'))
}
async function main(){
 const [cmd,tag,target,...parts]=process.argv.slice(2);
 switch(cmd){
 case 'lock':return lock();
 case 'predict':return blind();
 case 'batch':return batch();
 case 'unblind':checkField();return unblind();
 case 'audit':{
  const targets=checkField();unblind(true);assert.equal(check(),checkLock().gameTree);
  for(const [name,value] of Object.entries(targets)){
   const dir=path.join(result,'field',name);
   assert.equal(read(path.join(dir,'run.json')).hash,read(path.join(result,'baseline.json')).files[value+'/dist/river.html']);
   validateDir(dir)
  }
  console.log('Rule lock, sources, scores, observations and all field checksums verified');break
 }
 case 'scan':{
  const names=parts.length?parts:Object.keys(modules);
  for(const k of names)assert.ok(Object.hasOwn(modules,k),'Unknown module '+k);
  assert.ok(tag&&target);
  const out=outpath('dev-'+tag);const b=await open();
  try{if(target==='astra')console.log(await transfer(b,out));else await run(b,target,out,names)}finally{await b.close()}
  console.log(out);break
 }
 case 'classify':{
  const {predict}=require('./core/score.cjs');
  const samples=read(path.resolve(tag));console.log(JSON.stringify(predict(samples),null,2));break
 }
 default:throw Error('node GameChecker/v2/cli.cjs audit | scan <new-label> <D24...|astra> [spatial kinetics video explore] | classify <measurements.json>')
 }
}
if(require.main===module)main().catch(e=>{console.error(e.stack);process.exitCode=2});
module.exports={validateDir,checkField};

