'use strict';
// Observe the transient M2 stage without changing the run. Its normal cleanup
// removes the nested working copy after checker exits, including failed cases.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {environment}=require('../../GameChecker/core/run.cjs');
environment();
const [id]=process.argv.slice(2);assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suiteB[A-Za-z0-9_-]+$/);
const j=path.join,root=path.dirname(home),e=j(root,'Quality/evidence'),progress=j(e,id,'progress.json');
const {base,hash,tree}=read(progress);
assert.equal(path.dirname(base),j(root,'.m9-work'));assert.match(path.basename(base),/^s6[0-9a-f]{8}$/);assert.equal(frozen(),tree);
assert.equal(fileSha(j(base,'D24R/dist/river.html')),hash);
const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteGuardRaw');
fs.mkdirSync(out);console.log(out);
const started=Date.now(),rows={};
const driver=fileSha(__filename);
const dirs=(p,pattern)=>fs.existsSync(p)?fs.readdirSync(p,{withFileTypes:true}).filter(x=>x.isDirectory()&&!x.isSymbolicLink()&&pattern.test(x.name)).map(x=>j(p,x.name)):[];
function find(){
 for(const p of dirs(j(base,'.m9-work'),/^gc-/))
  for(const q of dirs(j(p,'.m9-work'),/^gc-/))
   for(const guard of dirs(q,/^guard-/))
    for(const stage of dirs(j(guard,'D24-track'),/^m2[a-f0-9]{8}-river$/))
     if(fs.existsSync(j(stage,'game/dist/shuangxi.html'))&&fileSha(j(stage,'game/dist/shuangxi.html'))===hash)return stage;
}
function record(stage,n){
 const f=j(stage,n),to=j(out,n);if(rows[n]||!fs.existsSync(f))return;
 const stat=fs.lstatSync(f);if(!stat.isFile()||Date.now()-stat.mtimeMs<1200)return;
 if(n.endsWith('.json')){
  const data=read(f);
  if(/(?:careful|routes)-D\.json$/.test(n)&&data.sha!==hash)return;
 }
 fs.mkdirSync(path.dirname(to),{recursive:true});
 if(!fs.existsSync(to))fs.copyFileSync(f,to,fs.constants.COPYFILE_EXCL);
 const digest=fileSha(to);assert.equal(digest,fileSha(f));
 rows[n]={sha256:digest,bytes:stat.size};
}
function scan(stage,name){
 const dir=j(stage,name);if(!fs.existsSync(dir))return;
 for(const item of fs.readdirSync(dir,{withFileTypes:true})){
  if(item.isSymbolicLink())continue;
  if(item.isDirectory())scan(stage,j(name,item.name));
  if(item.isFile()&&(/\.json$/.test(item.name)||item.name.endsWith('.mp4')))record(stage,j(name,item.name));
 }
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let stage;
 for(;;){
  if(Date.now()-started>20*60e3)throw Error('capture timeout');
  if(stage&&!fs.existsSync(stage))break;
  try{
   stage??=find();
   if(stage){
    for(const n of ['reference.json','game/routes-D.json','game/careful-D.json','game/qa/sx/pose.cjs'])record(stage,n);
    for(const n of ['game/qa/sx','reports','supply','perch','gaps'])scan(stage,n);
    if(fs.existsSync(j(stage,'reports/interaction/prone/motion.json'))&&rows[j('reports/interaction/prone/motion.json')]&&rows[j('reports/interaction/prone/motions.mp4')])break;
   }else if(read(progress).jobs.find(x=>x.name==='motion')?.ended)break;
  }catch(e){if(e.code!=='ENOENT'&&!(e instanceof SyntaxError))throw e}
  await sleep(2300);
 }
 assert.ok(stage);
 const review={id,hash,tree,driver,label:path.basename(stage),rows};
 assert.equal(fileSha(__filename),driver);
 put(j(out,'manifest.json'),review);fs.copyFileSync(__filename,j(out,'driver.cjs'));
 console.log(review.label,Object.keys(rows).length);
})().catch(e=>{console.error(e.stack);process.exitCode=2});

