'use strict';
// Only start the other lanes after both independent performance runs completed.
// Exclusive log creation makes a launch idempotent with respect to old evidence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read}=require('../../GameChecker/core/model.cjs');
const {env}=environment(),tree=frozen();
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'Quality'),hash=fileSha(path.join(root,'D24R/dist/river.html'));
const trace=path.join(dir,'logs/R5-dispatch.jsonl');
const dispatch=[
 ['motion'],
 ['world'],
 ['study','title','dusk','portable','baseline'],
 ['extra box'],
 ['extra rest']
];
const pause=ms=>new Promise(res=>setTimeout(res,ms));
const log=row=>{fs.appendFileSync(trace,JSON.stringify({...row,time:new Date().toISOString()})+'\n');console.log(row)};
async function checkPerformance(){
 for(const [label,n] of [['view',1200],['quiet',90]]){
  const folder=path.join(dir,'evidence','R5-'+label);
  for(let i=0;;i++){
   assert.ok(i<500,'performance not complete');
   const receipt=path.join(folder,'run.json');
   if(fs.existsSync(receipt)){
    let r;
    try{r=read(receipt)}catch{}
    if(r?.ended){
      assert.equal(r.digest,hash);assert.equal(r.tree,tree);assert.ok(r.codes[0].code<=1);
      const d=read(path.join(folder,label==='view'?'R5-view/raw/soak-w.json':'R5-quiet/soak.json'));
      assert.equal(d.sha256,hash);assert.ok(d.elapsedMs>=n*1000);assert.deepEqual(d.errors,[]);
      log({label,elapsedMs:d.elapsedMs});break;
    }
   }
   await pause(4000);
  }
 }
}
async function lane(sequence){
 for(const task of sequence){
  const [key,sub]=task.split(' '),scripts=['extra','dusk','title','portable'];
  const args=scripts.includes(key)?['Quality/qa/r5-'+key+'.cjs',...(sub?[sub]:[])]:['Quality/qa/r5.cjs',key];
  const name=path.join(dir,'logs','R5-lane-'+task.replace(' ','-')+'.log');
  const fd=fs.openSync(name,'wx');log({task,args});
  try{
   const code=await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,args,{env,cwd:root,windowsHide:true,stdio:['ignore',fd,fd]});
    child.on('error',reject);child.on('close',c=>resolve(c??2));
   });
   log({task,code});
   if(code>=2)process.exitCode=code;
   if(code===3)break;
  }finally{fs.closeSync(fd)}
 }
}
(async()=>{
 fs.writeFileSync(trace,'',{flag:'wx'});
 await checkPerformance();
 await Promise.all(dispatch.map(lane));
})().catch(e=>{console.error(e);process.exitCode=2});
