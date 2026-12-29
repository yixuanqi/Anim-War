'use strict';
// Run every automated group even when an earlier group fails. Human trials,
// independent play and the real-time soak are explicitly separate sessions.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {env,root,sourceDir}=require('../../GameChecker/adapters/animwar-r68/driver.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {folder,verify,bind}=require('./r6.cjs');
const write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,1),{flag:'wx'});
const get=f=>JSON.parse(fs.readFileSync(f));
function run(dir,hash,reps){
 const id=path.basename(dir),target='D24R6',page=path.join(sourceDir(target),'dist/river.html');
 assert.equal(bind(target),hash);assert.ok(!env.R6_BUILD,'full requires the local candidate');
 const jobs=[],idx={hash,driver:fileSha(__filename),jobs};
 function job(script,tag,args){
  const f=path.resolve(__dirname,script),log=path.join(dir,tag+'.log'),fd=fs.openSync(log,'wx');
  const n=id+'-'+tag,cmd=args.map(k=>k==='@'?n:k);
  let p;
  try{p=spawnSync(process.execPath,[f,...cmd],{cwd:root,env,windowsHide:true,stdio:['ignore',fd,fd]})}finally{fs.closeSync(fd)}
  const row={tag,script,cmd,code:p.status,driver:fileSha(f),log:fileSha(log),error:p.error?.message};
  if(tag==='legacy')row.external=fs.readFileSync(log,'utf8').split(/\s/)[0];
  else if(fs.existsSync(folder(n)))row.external=n;
  jobs.push(row);console.log(tag,p.status,row.external||row.error);
  if(p.status!==0)process.exitCode=1
 }
 for(let i=1;i<=reps;i++){
  const suffix=i===1?'':i;
  job('r6move.cjs','move'+suffix,[target,hash,'@']);
  job('r6space.cjs','space'+suffix,[target,hash,'@']);
 }
 for(const n of ['fire','rates'])job('r6'+n+'.cjs',n,[target,hash,'@',page,String(reps)]);
 job('r6orbit.cjs','orbit2',[target,hash,'@']);
 job('r6space.cjs','orchard',[target,hash,'@','orchard']);
 job('r6actions.cjs','actions',[target,'@',hash,'.',String(reps)]);
 job('r6chest.cjs','cover',[target,'@',hash,'C14-(direct|cover)']);
 job('r6settings.cjs','settings',[target,hash,'full',page]);
 job('r6contact.cjs','contact',['@',hash]);job('r6params.cjs','params',[hash,'@']);
 job('../../D24R68/review/test.cjs','ab',['@',hash]);
 job('r6film.cjs','pair',['@','pair']);job('r6film.cjs','film',['@','film']);
 job('r6actions-film.cjs','actfilm',['@',hash]);
 job('r6parity.cjs','ssim',[id+'-pair','@']);
 job('r6suite.cjs','legacy',['run',target,hash,'Bauto']);
 for(const j of jobs){
  if(!j.external)continue;
  const m=path.join(folder(j.external),'manifest.json');
  if(fs.existsSync(m))j.receipt=fileSha(m)
 }
 write(path.join(dir,'children.json'),idx)
}
function review(dir,manifest){
 const idx=get(path.join(dir,'children.json'));assert.equal(idx.hash,manifest.hash);
 for(const r of idx.jobs){
  assert.equal(fileSha(path.join(dir,r.tag+'.log')),r.log);
  if(r.receipt){
   const d=folder(r.external),m=path.join(d,'manifest.json');assert.equal(fileSha(m),r.receipt);
   if(get(m).complete&&get(m).driver&&get(m).tree)verify(d)
  }
  console.log(r.tag,r.code===0?'executed':'failed or invalid',r.code)
 }
}
module.exports={run,review};
