'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,read,verify,sha}=require('../../GameChecker/core/model.cjs');
const {distribution,groupFrames}=require('../../GameChecker/core/timing.cjs');
const {parse}=require('../../GameChecker/core/play.cjs');
const policy=require('../../GameChecker/core/browser.cjs').inputPolicy;
const lines=file=>fs.readFileSync(file,'utf8').trim().split('\n').map(r=>JSON.parse(r));
const round=x=>+x.toFixed(3);
function sample(folder,raw,digest,id,seconds){
 const dir=folder(id),file=id==='view'?path.join(dir,'R5-view/raw/soak-w.json'):path.join(dir,'R5-quiet/soak.json');
 const v=read(file),rows=v.rows,frames=rows.flatMap(r=>r.frames),dist=distribution(frames);
 assert.equal(v.driver,fileSha(path.join(dir,'sample-driver.cjs')));
 assert.equal(v.sha256,digest);assert.equal(v.seconds,seconds);
 assert.ok(v.elapsedMs>=seconds*1000&&Date.parse(v.finished)-Date.parse(v.started)>=seconds*1000-1000);
 assert.ok(Math.abs(v.elapsedMs-dist.durationMs)<1);
 assert.deepEqual(v.errors,[]);assert.deepEqual(v.environment.canvas,[1920,1080]);assert.ok(v.headless);
 assert.deepEqual(lines(path.join(dir,'segments.jsonl')),rows);
 assert.ok(!fs.existsSync(path.join(dir,'events.jsonl')));
 assert.ok(rows.every(r=>!r.hidden&&r.first[0]<r.last[0]));
 if(id==='view'){
  assert.deepEqual(dist,v.total);
  const source=fs.readdirSync(dir).find(s=>s.startsWith('M5-soak-'));
  assert.ok(source);
  const manifest=read(path.join(dir,source,'manifest.json'));
  assert.equal(manifest.sha256,fileSha(path.join(dir,source,'soak.json')));
  assert.deepEqual(read(path.join(dir,source,'soak.json')).rows,rows);
  const keys=lines(path.join(dir,'keys.jsonl'));
  assert.ok(keys.length&&keys.length===rows.filter(r=>r.moving).length*2);
  assert.ok(keys.every((e,i)=>e.key==='KeyW'&&e.down===(i%2===0)));
 }else assert.equal(fileSha(file),read(path.join(dir,'R5-quiet/manifest.json')).sha256);
 const heap=rows.flatMap(r=>[r.before.heap,r.after.heap]).map(n=>round(n/1048576));
 assert.ok(heap.every(Number.isFinite));
 const span=heap.slice(36),k=Math.floor(span.length/3);
 const floors=span.length>=3?[0,1,2].map(i=>Math.min(...span.slice(i*k,i===2?undefined:(i+1)*k))):[];
 const groups=groupFrames(rows,r=>r.name);
 const markers=rows.map(r=>({clock:r.after.clock,ms:r.elapsed,heapMiB:round(r.after.heap/1048576),name:r.name,...distribution(r.frames)}));
 const walks=rows.filter(r=>r.moving).map(r=>round(Math.hypot(r.before.x-r.after.x,r.before.z-r.after.z)));
 const engagements=rows.filter(r=>r.after.hp<r.before.hp),bridges=rows.filter(r=>r.after.events.some(e=>e.type==='bridgeClosed'&&e.tick===18900));
 if(id==='view')assert.ok(walks.some(x=>x>0)&&engagements.length>0&&bridges.length>0);
 return {id,seconds,sha256:v.sha256,driver:v.driver,started:v.started,finished:v.finished,elapsedMs:v.elapsedMs,environment:v.environment,
   ...dist,mean:round(dist.durationMs/dist.n),segments:markers.length,groups,markers,
   capacity:v.memory,heap:{first:heap[0],last:heap.at(-1),delta:round(heap.at(-1)-heap[0]),low:Math.min(...heap),peak:Math.max(...heap),floors},
   walks,engagements:engagements.length,closures:bridges.length,errors:v.errors,crashes:0,
   hours:[...new Set(rows.flatMap(r=>[r.before.clock,r.after.clock]))].sort(),
   fog:[Math.min(...rows.map(r=>r.after.fog)),Math.max(...rows.map(r=>r.after.fog))]};
}
module.exports=({root,out,folder,raw,add,controlled,tree,digest,reports})=>{
 const {strictEqual:eq,deepStrictEqual:deep}=assert;
 const w=fileSha(path.join(root,'Quality/evidence/Q0-wolf/river.html'));
 const tps=fileSha(path.join(root,'D24TPS/dist/river.html'));
 eq(w,'ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf');
 const env=fs.readFileSync(path.join(folder('env'),'tests.log'),'utf8');
 assert.match(env,/pass 128\b/);for(const name of ['fail','cancelled','skipped','todo'])assert.ok(env.includes(name+' 0'));
 for(const [id,hash] of [['R',digest],['TPS',tps]]){
   const t=raw('env',id+'.json');
   eq(t.sha256,hash);eq(t.cases,32);eq(t.passed,t.cases);eq(t.nativeSystemLockTested,false);
   for(const [k,v] of Object.entries(policy))eq(t[k],v);
 }
 function receipt(id,expected=digest){
   const run=raw(id,'run.json');eq(run.tree,tree);eq(run.digest,expected);eq(run.tag,'R5-'+id);
   assert.ok(run.ended&&run.codes.length&&run.codes.every(x=>[0,1].includes(x.code)),id);
   return run;
 }
 for(const label of ['W-m1','W-motion','m3-w','m4','m4-restore','view','quiet','v2-m6','W-m8','wolf','v2-sweep','meter','proof','cards','vote-A','vote-B','vote-C','replay','phase','score'])receipt(label);
 const sizes={m1:252,m2:421,'m3-w':416,m4:355,'m4-restore':51,view:62,m8:5,score:19};
 for(const s of out.suites)if(s.job==='m6')assert.ok(s.total>=48);else eq(s.total,sizes[s.job],s.job);
 eq(out.guard.assertions,297);eq(out.guard.workers,328944);
 for(const [suite,count] of [['m1',4],['m2',8],['m8',2]])eq(out.suites.find(s=>s.job===suite).recordings,count);
 out.perf=[sample(folder,raw,digest,'view',1200),sample(folder,raw,digest,'quiet',90)];
 assert.ok(Date.parse(out.perf[1].started)>Date.parse(out.perf[0].finished));
 const sweep=raw('v2-sweep','retest.json');eq(sweep.source,fileSha(path.join(reports,'Q0-m6/raw/study-W.json')));
 eq(sweep.results.reduce((s,r)=>s+r.count,0),2756);assert.ok(sweep.trials.length>=3);
 for(const [name,n] of [['clearance',1800],['long',9490],['terrain',null]]){
   const d=raw('wolf',name+'.json');eq(d.sha256,digest);deep(d.errors,[]);deep(d.failures??d.fail,[]);
   if(n)eq(d.ticks,n);
 }
 out.baseline=[];
 for(const id of ['W-pages','W-world','W-map','W-explore']){
  receipt(id,w);
  const dir=path.join(folder(id),'R5-'+id),s=verify(dir);controlled(s);
  const rows=s.results.filter(r=>r.kind==='current'&&r.sha256===w);
  assert.ok(rows.length);for(const r of rows)deep(r.errors,[]);
  add(id,rows.flatMap(r=>r.checks),path.join(dir,'report.html'),'baseline');
 }
 receipt('W-av',w);const av=raw('W-av');eq(av.sha256,w);eq(av.checks.length,56);
 add('W-av',av.checks,path.join(folder('W-av'),'checks.json'),'baseline');
 const extra=raw('extra','audit.json');eq(extra.tree,tree);eq(extra.hash.R,digest);
 eq(extra.driver,fileSha(path.join(__dirname,'r5-extra.cjs')));
 out.additional=[];
 for(const j of extra.jobs){
   const file=path.join(root,j.output);eq(j.digest,fileSha(file));
   if(!j.total||j.version!=='R'||['box-plus','experience','paired'].includes(j.task))continue;
   const d=read(file);
   eq(d.sha256,digest);
   const checks=Array.isArray(d.checks)?d.checks:Object.entries(d.checks).map(([id,ok])=>({id,ok}));
   const t=add(j.task,checks,file,'additional');eq(t.total,j.total);eq(t.passed,j.passed);
 }
 add('wolf',out.wolf.metrics.map(c=>({id:c.name,ok:c.pass})),path.join(folder('wolf'),'wolf.json'),'additional');
 for(const id of ['title','dusk']){
   const a=raw(id);eq(a.sha256,digest);eq(a.tree,tree);deep(a.errors,[]);eq(a.driver,fileSha(path.join(__dirname,'r5-'+id+'.cjs')));
   for(const k in policy)eq(a[k],policy[k]);
   for(const r of a.rows)eq(fileSha(path.join(folder(id),r.image)),r.digest);
   if(id==='title')eq(a.rows.filter(r=>r.sha256===digest).length,3);
   add(id,a.checks,path.join(folder(id),'checks.json'),'additional');
 }
 const night=raw('night'),sun=raw('night','sun.json');
 eq(night.tree,tree);eq(night.sha256,digest);deep(night.errors,[]);
 eq(night.driver,fileSha(path.join(__dirname,'r5-night.cjs')));
 eq(sun.driver,fileSha(path.join(__dirname,'r5-sky.cjs')));
 eq(sun.source,fileSha(path.join(folder('night'),'checks.json')));
 for(const k in policy)eq(night[k],policy[k]);
 for(const c of night.cases){
   eq(c.sha256,c.version==='R'?digest:w);
   for(const r of c.rows)eq(fileSha(path.join(folder('night'),r.image)),r.digest);
   assert.ok(c.rows.at(-1).time.startsWith('00:'));
 }
 add('night',night.checks,path.join(folder('night'),'checks.json'),'additional');
 add('sun',sun.checks,path.join(folder('night'),'sun.json'),'additional');
 const axle=raw('axle');eq(axle.driver,fileSha(path.join(__dirname,'r5-axle.cjs')));
 eq(axle.tree,tree);eq(axle.sha256,digest);deep(axle.errors,[]);
 for(const k in policy)eq(axle[k],policy[k]);
 deep(axle.cases.map(c=>c.sha256),[digest,w]);
 for(const c of axle.cases){
   eq(fileSha(path.join(folder('axle'),c.file)),c.digest);eq(c.phase,'well');
   eq(c.vehicles.length,2);
   for(const v of c.vehicles){
     eq(v.samples.length,4);assert.ok(v.samples.every(x=>x.vertices>20&&Number.isFinite(x.top)));
   }
 }
 add('axle',axle.checks,path.join(folder('axle'),'checks.json'),'additional');
 out.phase=[];
 for(const id of 'ABC'){
   const label=id==='B'?'phase':'phase-'+id;
   receipt(label);
   const orig=path.join(reports,'R5-blind',id,'result.json'),r=read(orig);
   const record=read(path.join(reports,'R5-replay',id+'.json'));
   eq(record.sha256,digest);eq(record.reference,fileSha(orig));deep(record.errors,[]);
   const plan=raw(label,'M7-phase-result/plan.json'),trial=raw(label,'M7-phase-result/'+id+'.json');
   eq(plan.calibration,fileSha(path.join(folder(label),'M7-phase-scan',id+'.json')));
   eq(trial.reference,fileSha(orig));eq(trial.offset,plan.ranking[0].offset);deep(trial.training,[0,9]);
   eq(trial.sha256,digest);eq(trial.holdoutFrom,10);eq(trial.samples.length,r.rows.length);deep(trial.errors,[]);
   for(const s of trial.samples){
     eq(fileSha(path.join(folder(label),'M7-phase-result',r.rows[s.seq].file)),s.frame);
     eq(s.same,s.frame===r.rows[s.seq].digest);
   }
   const tail=trial.samples.slice(10);eq(trial.holdout.count,tail.length);
   eq(trial.holdout.exact,tail.filter(x=>x.same).length);
   out.phase.push({id,first:record.samples.find(x=>!x.same)?.seq,exact:record.samples.filter(x=>x.same).length,offset:trial.offset,holdout:trial.holdout});
 }
 const portable=raw('portable');eq(portable.tree,tree);eq(portable.candidate,digest);eq(portable.summary.negative.length,2);
 for(const [adapter,project] of Object.entries(portable.summary.projects)){
  for(const {label} of project.checks){const d=verify(path.join(folder('portable'),label));controlled(d);eq(d.status,'pass')}
  assert.ok(project.pair.matched);
 }
 out.transfer=Object.fromEntries(Object.entries(portable.summary.projects).map(([id,p])=>[id,{frames:p.pair.frames,game:p.preflight.game}]));
 out.guests=[];
 for(const id of 'ABCFG'){
   const dir=path.join(reports,('ABC'.includes(id)?'R5-blind':'R5-long'),id);
   const f=path.join(dir,'result.json'),r=read(f);eq(r.sha256,digest);eq(r.id,id);eq(r.empty,true);deep(r.errors,[]);
   assert.ok(r.stop.trim()&&!['timeout','error'].includes(r.stop));deep(r.inputPolicy,policy);
   eq(r.browserDriver,fileSha(path.join(root,'GameChecker/core/browser.cjs')));eq(r.driver,fileSha(path.join(root,'GameChecker/core/play.cjs')));
   deep(r.rows,lines(path.join(dir,'actions.jsonl')));let ms=0;
   for(const [i,x] of r.rows.entries()){
    eq(i,x.seq);eq(fileSha(path.join(dir,x.file)),x.digest);
    if(i){assert.ok(x.reason.trim());deep(parse(x.input),x.ops)}
    ms+=x.ops.reduce((s,o)=>s+o.ms,0);eq(ms,x.ms);
   }
   eq(ms,r.ms);
   out.guests.push({id,frames:r.rows.length,ms,stop:r.stop,digest:fileSha(f)});
 }
};
