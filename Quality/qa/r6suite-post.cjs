'use strict';
// Independent supplemental checks. Keep the original suite return codes intact.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {env}=environment(),j=path.join,root=path.dirname(home),e=j(root,'Quality/evidence');
const [id]=process.argv.slice(2);assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suiteB[A-Za-z0-9_-]+$/);
const source=j(e,id),progress=j(source,'progress.json');
const {base,hash,tree}=read(progress);
assert.equal(path.dirname(base),j(root,'.m9-work'));assert.match(path.basename(base),/^s6[0-9a-f]{8}$/);assert.equal(frozen(),tree);
const page=j(base,'D24R/dist/river.html');assert.equal(fileSha(page),hash);
const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteReview');
fs.mkdirSync(out);console.log(out);
const initial=Date.now(),deadline=initial+3600000,jobs=[];
const snapshot=status=>fs.writeFileSync(j(out,'progress.json'),JSON.stringify({id,hash,tree,started:new Date(initial),updated:new Date(),status,jobs},null,2));
const waitFor=async test=>{
 while(!test()){
  if(Date.now()>deadline)throw Error('timeout waiting for main receipts');
  await new Promise(r=>setTimeout(r,6000));
 }
};
function run(name,args,suffix=name){
 const log=j(out,name+'.log'),fd=fs.openSync(log,'wx'),file=j(__dirname,'r6suite'+(suffix?'-'+suffix:'')+'.cjs');
 const row={name,started:new Date(),file:path.basename(file),sha256:fileSha(file),args};jobs.push(row);snapshot('running');console.log(name,row.started);
 let p;
 try{p=cp.spawnSync(process.execPath,[file,...args],{cwd:root,env,windowsHide:true,stdio:['ignore',fd,fd],timeout:25*60000})}
 finally{fs.closeSync(fd)}
 row.code=p.status;row.ended=new Date();row.log=fileSha(log);if(p.error)row.error=p.error.message;
 const ids=fs.readFileSync(log,'utf8').match(/R6-\d{14}-[a-f0-9]{8}-suite[A-Za-z0-9_-]+/g)||[];
 row.results=[...new Set(ids)].filter(x=>x!==id&&fs.existsSync(j(e,x)));
 console.log(name,row.code,row.results);snapshot('running');return row;
}
(async()=>{
 const capture=run('capture',[id]),raw=capture.results.find(n=>n.endsWith('suiteGuardRaw'));
 if(raw&&fs.existsSync(j(e,raw,'game/qa/sx/pose.json')))run('pose',[hash,raw,'full',page]);
 run('paths',[hash,page]);
 await waitFor(()=>fs.existsSync(j(base,'Quality/evidence/R5-motion/R5-motion/summary.json')));
 if(raw&&fs.existsSync(j(e,raw,'manifest.json')))run('guard',[id,raw]);
 run('tapes',[id]);
 await waitFor(()=>fs.existsSync(j(source,'manifest.json')));
 run('verify',['verify',id],'');
 run('ledger',[id,'save']);
 run('audit',[id,'save',id]);
 snapshot('complete');put(j(out,'checks.json'),{id,hash,driver:fileSha(__filename),jobs});
 fs.copyFileSync(__filename,j(out,'driver.cjs'));
 const bad=jobs.filter(row=>row.code!==({guard:1,verify:2}[row.name]??0));
 if(bad.length){console.log('unexpected status',bad.map(x=>[x.name,x.code]));process.exitCode=2}
})().catch(e=>{snapshot('interrupted');console.error(e.stack);process.exitCode=2});

