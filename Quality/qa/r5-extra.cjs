'use strict';
// From the repository root, run "box" and "rest", then "finish" after the
// separate R5-proof run. "verify" is read-only. Every prefix is exclusive.
// Historical guest tapes are input fixtures only. No archived verdicts count.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read,put,slug,evidencePath}=require('../../GameChecker/core/model.cjs');
const {requireSpace}=require('../../GameChecker/core/storage.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const evidence=path.join(root,'Quality/evidence'),reports=path.join(home,'reports');
const [group,prefix='R5']=process.argv.slice(2);
assert.match(slug(prefix),/^R5(?:-[a-zA-Z0-9]+)?$/);
const tree='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
const hash={R:'9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe',
 W:'ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf',
 TPS:'35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a'};
const page={R:'D24R/dist/river.html',W:'Quality/evidence/Q0-wolf/river.html',TPS:'D24TPS/dist/river.html'};
const tag=(v,key)=>slug(prefix+(v==='W'?'-W-':'-')+key);
const meta=path.join(evidence,tag('R','extra')),qa=key=>path.join(__dirname,key+'.cjs');
const rel=file=>path.relative(root,file).replaceAll('\\','/');
const m7=key=>path.join(home,'adapters/animwar-m7',key+'.cjs');
const driver=fileSha(__filename),policy={headless:true,input:'playwright',pointerLock:'virtual-v1'};
function preflight(){
 assert.equal(frozen(),tree);assert.deepEqual(inputPolicy,policy);
 for(const v in page)assert.equal(fileSha(path.join(root,page[v])),hash[v]);
}
// Keep the copies used for the route probe and the observer alongside receipts.
// The observer keeps the ordinary input handlers even in its passive camera.
function bound(v,job){
 const stem=job==='wheel'?'wheel-candidate':'watch';
 let code=fs.readFileSync(qa(stem),'utf8');
 function once(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)}
 code=code.replaceAll("require('../../GameChecker/","require('../../../GameChecker/");
 once("path.resolve(__dirname,'../..')","path.resolve(__dirname,'../../..')");
 if(job==='wheel'){
  once('assert.match(label,/^wheel-/)',"assert.equal(label,'"+tag(v,job)+"')");
  once(page.R,page[v]);once(hash.R,hash[v]);
 }else{
  once("path.resolve(__dirname,'../evidence',slug(process.argv[2]))","path.join(root,'Quality/evidence',slug(process.argv[2]))");
  once("once(src,'bindSX();panelSX','panelSX')",'src');
 }
 const copy=path.join(meta,tag(v,job)+'.cjs');
 if(!fs.existsSync(copy)&&group!=='verify')fs.writeFileSync(copy,code,{flag:'wx'});
 assert.equal(fs.readFileSync(copy,'utf8'),code);
 return copy;
}
// [name, driver, output file, arguments after label, assertion count]
const sets={
 box:[['boxaligned','box-plus','box.json',[],3]],
 camera:[['paired','paired','checks.json',[],4],['camera','camera-probe','camera.json'],
  ['sight','sight-probe','sight.json',[],5],['near','near','camera.json'],
  ['near','near-check','checks.json',[],2],['tips8','access3','checks.json',['8'],3],
  ['church','church-probe','camera.json',['0']]],
 vehicle:[['east','east-depth','east.json'],['east','tyre','tyre.json',[],12],
  ['wheel','wheel','wheel.json',[],5]],
 // R5-bag was already used by the 2ab2845e preview. Never write into it.
 media:[['pouch','ledger-fix','checks.json',['4','B'],6],['plain2','bag-release2','result.json',[],2],
  ['film','bag-film','result.json']],
 watch:[['watch','watch','clips.json']],
 control:[['proof','proof','proof.json'],['meter','meter','meter.json']],
 finish:[['experience','experience','checks.json',[],5]]
};
const groups=Object.keys(sets),rest=groups.filter(x=>!['box','finish'].includes(x));
const selected={all:groups,rest,finish:['finish'],verify:[]}[group]??[group];
assert.ok(selected.every(k=>groups.includes(k)),'box | rest | finish | verify | all | camera | vehicle | media | watch | control');
const runs=[];
for(const lane of groups)for(const v of lane==='control'?['W']:lane==='watch'?['R']:['R','W']){
 for(const [key,task,output,extra=[],n=0] of sets[lane]){
  const label=tag(v,key),dir=path.join(lane==='control'?reports:evidence,label);
  const id=tag(v,task),receipt=path.join(meta,id+'.json');
  const args=[label];
  if(lane==='finish')args.push(tag(v,'camera'),tag(v,'sight'),tag(v,'proof'));
  else if(!['near-check','tyre','wheel','watch','proof','meter'].includes(task))args.push(page[v],...extra);
  const script=()=>lane==='control'?m7(task):['wheel','watch'].includes(task)?bound(v,task):qa(task);
  runs.push({v,lane,key,task,n,label,dir,id,receipt,args,script,output:path.join(dir,output)});
 }
}
function certProof(v){
 const dir=path.join(reports,tag(v,'proof')),p=read(path.join(dir,'proof.json'));
 assert.equal(p.driver,require(m7('proof')).driver());assert.equal(p.sha256,hash[v]);
 assert.equal(p.trials.length,21);assert.equal(p.media.length,4);
 for(const [file,digest] of Object.entries(p.shots))assert.equal(fileSha(evidencePath(dir,file)),digest);
 for(const m of p.media)assert.equal(fileSha(evidencePath(dir,m.video)),m.digest);
 if(v==='R'){
  const r=read(path.join(evidence,tag(v,'proof'),'run.json'));
  assert.equal(r.tree,tree);assert.equal(r.digest,hash.R);
  assert.ok(r.ended&&r.codes.every(c=>c.code===0));
 }
 return p;
}
function validate(run,file,code){
 const {v,key,task,dir,output,n}=run,d=read(output);
 const asset=(name,sum)=>assert.equal(fileSha(evidencePath(dir,name)),sum,name);
 if(key==='watch'){
  assert.equal(d.clips.length,6);assert.equal(d.lab,fileSha(path.join(root,'D24W/review/watch.js')));
  for(const c of d.clips){
   assert.equal(c.sha256,hash[c.id]);assert.deepEqual(c.errors,[]);
   assert.equal(c.rows.length,c.clip==='alert'?158:230);
   assert.equal(d[c.clip].sameModes,c.rows.length);
   asset(c.id+'-'+c.clip+'.mp4',c.videoSha);
  }
 }else assert.equal(d.chapter??d.sha256,hash[v]);
 if(key==='proof')certProof(v);else assert.equal(d.driver,fileSha(file));
 assert.deepEqual(d.errors??[],[]);
 for(const item of [...d.results||[],...d.trials||[],...d.release||[],...(d.result?[d.result]:[])]){
  assert.deepEqual(item.errors??[],[]);
  for(const shot of item.images||item.shots||[])asset(shot.file,shot.digest);
  for(const op of item.ops||[])if(op.image)asset(op.image.filename,op.image.sha256);
  for(const r of item.log||[])if(r.image)asset(r.image,r.sha);
 }
 if(key==='boxaligned'){
  assert.equal(d.trials.length,9);assert.equal(d.release.length,2);
  assert.equal(d.reference,fileSha(path.join(reports,'M7-blind/A/result.json')));
  assert.ok(d.trials.every(x=>x.empty));assert.equal(d.offset,4);
 }
 if(task==='church-probe')assert.equal(d.phase,0);
 if(key==='tips8')assert.equal(d.aPhase,8);
 if(task==='east-depth'){
  assert.deepEqual(d.rows.slice(-3).map(t=>t.seq),[52,53,54]);
  for(const t of d.rows.slice(-3)){
   assert.ok(t.behindWell>11&&t.behindWell<13);
   if(v==='W')assert.ok(t.relay.wheels.every(w=>w.gap>-.098&&w.gap<-.087));
  }
 }
 if(key==='sight')for(const r of d.rows)if(r.image)asset(r.image.file,r.image.digest);
 if(['pouch','plain2','film'].includes(key)){
  assert.equal(d.phase,4);assert.equal(d.reference,fileSha(path.join(reports,'QY-blind/B/result.json')));
  for(const r of d.log||[])if(r.image)asset(r.image,r.sha);
  if(key==='film'){asset('bag.mp4',d.mp4);assert.equal(d.frames.length,123)}
  if(key==='plain2')for(const r of d.frames)asset(r.file,r.digest);
 }
 const checks=key==='wheel'?Object.entries(d.checks).map(([id,ok])=>({id,ok})):d.checks||[];
 assert.equal(checks.length,n);assert.ok(checks.every(c=>typeof c.ok==='boolean'));
 const failed=checks.filter(c=>!c.ok).map(c=>c.id);
 assert.equal(code,failed.length?1:0,'退出码与结果不符 '+task);
 return {output:rel(output),digest:fileSha(output),total:n,passed:n-failed.length,failed};
}
function runOne(run,env){
 const {id,key,v,task,receipt,dir,script,args}=run;
 requireSpace(home);preflight();
 if(task==='experience')certProof(v);
 if(['tyre','near-check'].includes(task)){
  const prereq=read(path.join(meta,tag(v,task==='tyre'?'east-depth':'near')+'.json'));
  assert.equal(prereq.tree,tree);assert.equal(prereq.driver,driver);
  assert.equal(prereq.digest,fileSha(path.join(root,prereq.output)));
 }else assert.ok(!fs.existsSync(dir),'已有证据，请更换批次 '+dir);
 const file=script(),started=new Date(),log=path.join(meta,id+'.log');
 const fd=fs.openSync(log,'wx');
 console.log(started.toISOString(),id);
 let p;
 try{
  p=spawnSync(process.execPath,[file,...args],{cwd:root,env,windowsHide:true,stdio:['ignore',fd,fd]});
 }finally{fs.closeSync(fd)}
 if(p.error)throw p.error;
 assert.ok([0,1].includes(p.status),id+' 执行中断，请检查 '+log);
 const summary=validate(run,file,p.status);
 put(receipt,{id,tree,driver,policy,sha256:hash[v],script:rel(file),scriptSha:fileSha(file),args,
  started,ended:new Date(),code:p.status,log:rel(log),logSha:fileSha(log),...summary});
 console.log(id,p.status,summary.passed+'/'+summary.total,summary.failed.join(','));
 if(v==='R'&&summary.failed.length)process.exitCode=1;
}
function audit(){
 const jobs=[];
 for(const run of runs){
  const r=read(run.receipt),file=run.script();
  assert.equal(r.driver,driver);assert.equal(r.id,run.id);assert.equal(r.tree,tree);
  assert.deepEqual(r.policy,policy);assert.equal(r.sha256,hash[run.v]);
  assert.equal(r.script,rel(file));assert.equal(r.scriptSha,fileSha(file));assert.deepEqual(r.args,run.args);
  assert.equal(r.logSha,fileSha(evidencePath(root,r.log)));
  const summary=validate(run,file,r.code);
  for(const [k,val] of Object.entries(summary))assert.deepEqual(r[k],val);
  jobs.push({id:r.id,version:run.v,task:run.task,...summary});
 }
 const get=(v,task)=>read(runs.find(x=>x.v===v&&x.task===task).output);
 for(const [job,extract] of [
  ['bag-film',d=>d.frames.map(r=>[r.seq,r.time,r.status])],
  ['ledger-fix',d=>d.log.map(r=>[r.x,r.z,r.tick,r.road,r.hp,r.yaw,r.pitch])],
  ['east-depth',d=>d.rows.map(r=>[r.tick,r.x,r.z,r.input,r.patient])],
  ['near',d=>d.results.map(r=>r.ops.map(o=>[o.keys,o.ms,o.state.camera,o.state.tick]))],
  ['wheel',d=>d.rows.map(r=>[r.i,r.x])]
 ])assert.deepEqual(extract(get('W',job)),extract(get('R',job)),job+' 对照输入或场景不一致');
 const proof=certProof('W'),meter=get('W','meter'),images={},videos={};
 const uri=(id,name,type)=>'data:'+type+';base64,'+fs.readFileSync(evidencePath(path.join(reports,tag('W',id)),name),'base64');
 for(const f of Object.keys(proof.shots))images[f]=uri('proof',f,'image/jpeg');
 for(const m of proof.media)videos[m.name]=uri('proof',m.video,'video/mp4');
 for(const t of meter.tests)for(const s of [t.before,t.after])if(s.image)images[s.image]=uri('meter',s.image,'image/jpeg');
 const oldControls=require(m7('verify')).controls({proof,meter,images,videos});
 assert.deepEqual(oldControls.filter(c=>!c.ok).map(c=>c.id),['version']);
 certProof('R');
 const oldFailures={
  'paired':['conflict/earlier','conflict/later','conflict/another','board/late'],
  'box-plus':['meds-original','meds-retry'],'near-check':['hay/exit','hay/hold'],
  'access3':['turn-first','retry-no-target','exit-camera'],'ledger-fix':['B17','B35'],
  'bag-release2':['release/17','release/35'],'wheel':['ground','logical'],
  'tyre':[52,53,54].flatMap(n=>[1,2,3,4].map(w=>'B'+n+'/wheel'+w)),
  'experience':['camera/desk','camera/bank','sight/explanation','water/energy']
 };
 for(const job of jobs.filter(x=>x.version==='W'))assert.deepEqual(job.failed,oldFailures[job.task]||[],job.id);
 const failed=jobs.filter(x=>x.version==='R'&&x.failed.length);
 const data={prefix,tree,driver,policy,hash,jobs,oldControls,failed};
 const file=path.join(meta,'audit.json');
 if(group==='verify')assert.deepEqual(read(file),data);else put(file,data);
 if(failed.length)process.exitCode=1;
 console.log(rel(file),'当前未通过',failed.map(r=>r.id));
}
preflight();
if(group!=='verify'){
 const {env}=environment();
 assert.equal(env.PLAYWRIGHT_PATH,require.resolve('../../GameChecker/core/browser.cjs'));
 assert.ok(env.GC_PLAYWRIGHT_MODULE&&env.CHROME_PATH&&env.FFMPEG_PATH);
 fs.mkdirSync(meta,{recursive:true});
 for(const run of runs)if(selected.includes(run.lane))runOne(run,env);
}
if(['all','finish','verify'].includes(group))audit();
preflight();
