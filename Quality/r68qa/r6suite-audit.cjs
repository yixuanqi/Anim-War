'use strict';
// Read-only review of the legacy R5 branch, immutable receipts, replay certificates
// and camera-dependent preconditions. Never fills in a missing legacy receipt.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {isDeepStrictEqual:same}=require('node:util');
const {read,fileSha,put,sha}=require('../../GameChecker/core/model.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const [id,mode,m3]=process.argv.slice(2),j=path.join;
assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suiteB[A-Za-z0-9_-]+$/);
const root=path.dirname(home),e=j(root,'Quality/evidence'),output=j(e,id);
const progress=read(j(output,'progress.json')),early=mode==='progress';
const base=early?progress.base:output,ev=j(base,'Quality/evidence');
const hash=progress.hash,tree=frozen();assert.equal(progress.tree,tree);assert.deepEqual(progress.inputPolicy,inputPolicy);
assert.equal(progress.id,id);assert.equal(progress.target,'D24R6');
if(!early){
 assert.equal(progress.status,'complete');
 const manifest=read(j(output,'manifest.json'));
 for(const [key,sum] of Object.entries(manifest)){
   const file=path.resolve(base,key);assert.ok(file.startsWith(base+path.sep));assert.equal(fileSha(file),sum,key);
 }
}
const history=j(e,'R5-extra/audit.json'),legacy=j(root,'Quality/qa/near-check.cjs');
assert.equal(fileSha(history),'53f875f8835efedc08348837bac84fe7db3176e84d7ae82f89d86a094bdbb970');
assert.equal(fileSha(legacy),'ce1e3451928ba7a109951a6a6d7d81d7f3bb24fa522534b8996d7114d20fb963');
const ref=read(history),report={id,hash,tree,driver:fileSha(__filename),policy:inputPolicy,reference:fileSha(history),jobs:[],missing:[],pairs:[]};
const doc=(run,task)=>read(j(base,report.jobs.find(x=>x.version===run&&x.task===task).output));
const held=(run,task)=>report.jobs.some(x=>x.version===run&&x.task===task);
for(const row of ref.jobs){
 const file=j(ev,'R5-extra',row.id+'.json');
 if(!fs.existsSync(file)){
  const log=j(ev,'R5-extra',row.id+'.log');
  report.missing.push({id:row.id,count:row.total,log:fs.existsSync(log)?fileSha(log):null});
  continue;
 }
 const r=read(file),w=row.version==='W';
 assert.equal(r.id,row.id);assert.equal(r.tree,tree);assert.deepEqual(r.policy,inputPolicy);assert.equal(r.total,row.total);
 assert.equal(r.sha256,w?ref.hash.W:hash);
 assert.equal(r.digest,fileSha(j(base,r.output)));assert.equal(r.logSha,fileSha(j(base,r.log)));
 assert.equal(r.driver,fileSha(j(output,'drivers/Quality/qa/r5-extra.cjs')));
 const script=[j(output,'drivers',r.script),j(base,r.script),j(root,r.script)].find(n=>fs.existsSync(n)&&fileSha(n)===r.scriptSha);
 assert.ok(script,r.script);
 const d=read(j(base,r.output));
 const checks=Array.isArray(d.checks)?d.checks:Object.entries(d.checks||{}).map(([id,ok])=>({id,ok}));
 if(row.total){
   assert.equal(checks.length,row.total);
   assert.deepEqual(checks.filter(c=>!c.ok).map(c=>c.id),r.failed);
   assert.equal(r.passed,checks.filter(c=>c.ok).length);
 }
 if(w)assert.deepEqual(r.failed,row.failed);
 report.jobs.push({id:r.id,version:row.version,task:row.task,output:r.output,sha256:r.sha256,total:r.total,passed:r.passed,failed:r.failed,receipt:fileSha(file)});
}
for(const [task,extract] of [
 ['bag-film',d=>d.frames.map(r=>[r.seq,r.time,r.status])],
 ['ledger-fix',d=>d.log.map(r=>[r.x,r.z,r.tick,r.road,r.hp,r.yaw,r.pitch])],
 ['east-depth',d=>d.rows.map(r=>[r.tick,r.x,r.z,r.input,r.patient])],
 ['near',d=>d.results.map(r=>r.ops.map(o=>[o.keys,o.ms,o.state.camera,o.state.tick]))],
 ['wheel',d=>d.rows.map(r=>[r.i,r.x])]
]){
 if(!held('W',task)||!held('R',task))continue;
 const a=extract(doc('W',task)),b=extract(doc('R',task));
 report.pairs.push({task,same:same(a,b),W:sha(JSON.stringify(a)),B:sha(JSON.stringify(b))});
}
if(held('R','near')){
 const near=doc('R','near'),file=j(e,'QF-near/camera.json');
 assert.equal(near.chapter,hash);assert.equal(fileSha(file),'74be1d5c42d0d43c925b5b27bee33a0aab21980b31a0077a6a72b564766da785');
 const qf=read(file);assert.equal(near.results.length,2);
 const original=j(e,'R6-20261229070837-9a923517-suiteA1partial/Quality/evidence/R5-near/camera.json');
 const frozenA=read(original);
 assert.equal(frozenA.chapter,ref.hash.R);
 const sample=o=>[o.seq,o.j,o.keys,o.ms,o.state.x,o.state.z,o.state.hp,o.state.camera,o.state.tick,o.state.view,o.state.pitch];
 const active=o=>[o.seq,o.j,o.keys,o.ms,o.state.x,o.state.z,o.state.hp,o.state.tick,o.state.view,o.state.pitch];
 const world=r=>r.ops.flatMap(o=>o.frames.map(f=>[f.tick,f.x,f.z,f.hp,f.overlap]));
 report.near={source:fileSha(legacy),replay:fileSha(original),baseline:fileSha(file),rows:[]};
 for(const [i,r] of near.results.entries()){
  const old=qf.results[i],a=frozenA.results[i];
  assert.equal(old.reference,r.reference);assert.equal(a.reference,r.reference);assert.deepEqual(r.errors,[]);
  const first=r.ops.findIndex((o,k)=>!same(sample(o),sample(old.ops[k])));
  const at=t=>t.ops.findLast(o=>o.seq===9).state,now=at(r);
  const hold=r.ops.find(o=>o.seq===10&&o.j===0).frames,frames=r.ops.flatMap(o=>o.frames);
  const visible=hold.filter(f=>f.visible).length,overlaps=frames.filter(f=>f.overlap).length;
  const recorded={fixedCoordinates:first<0,hitHay:now.arm.id==='hay',fixedDistance:now.distance>1.58&&now.distance<1.60,
    oldVisibility:now.visible&&r.ops.at(-1).state.visible&&!overlaps&&(!i||visible===45&&hold.length===45)};
  const checks={sameWorldSamples:same(r.ops.map(active),old.ops.map(active)),sameReplayFrames:same(world(r),world(a)),
    clear:now.arm.clear,torsoInFrame:now.subject.every(x=>Number.isFinite(x)&&Math.abs(x)<=1),visible:recorded.oldVisibility};
  report.near.rows.push({id:i?'hay/hold':'hay/exit',recorded,checks,first:first<0?null:{op:first,baseline:sample(old.ops[first]),actual:sample(r.ops[first])},
   oldArm:at(a).arm,oldDistance:at(a).distance,arm:now.arm,distance:now.distance,subject:now.subject,frames:frames.length,
   clearFrames:frames.filter(f=>f.arm?.clear).length,visible,hold:hold.length,overlaps,images:r.ops.filter(o=>o.image).map(o=>o.image.filename)});
 }
}
if(held('R','east-depth')){
 const east=doc('R','east-depth');
 const prior=j(e,'Q0-east/east.json'),replay=j(e,'R6-20261229070837-9a923517-suiteA1partial/Quality/evidence/R5-east/east.json');
 const a=read(replay),old=read(prior);
 assert.equal(a.sha256,ref.hash.R);assert.equal(east.sha256,hash);assert.deepEqual(east.errors,[]);
 assert.equal(east.reference,old.reference);assert.equal(east.reference,a.reference);
 const plan=d=>d.rows.map(r=>[r.seq,r.tick,r.input]);
 assert.deepEqual(plan(east),plan(old));assert.deepEqual(plan(east),plan(a));
 const changes=east.rows.flatMap((r,i)=>{
   const p=old.rows[i],gap=Math.hypot(r.x-p.x,r.z-p.z);
   return gap?[{seq:r.seq,tick:r.tick,input:r.input,old:[p.x,p.z],now:[r.x,r.z],gap}]:[];
 });
 const vehicle={reference:fileSha(prior),baseline:fileSha(replay),driver:fileSha(j(root,'Quality/qa/tyre.cjs')),
   inputSteps:east.rows.length,changes,world:[],support:[]};
 const world=o=>JSON.parse(JSON.stringify(o,(k,v)=>['pixel','depth'].includes(k)?undefined:v));
 for(const [i,r] of east.rows.slice(-3).entries()){
  const before=a.rows.at(i-3),refRow=old.rows.at(i-3);
  assert.equal(r.image.digest,fileSha(j(ev,'R5-east',r.image.file)));
  assert.equal(r.relay.id,'pass24');assert.equal(r.relay.wheels.length,4);
  vehicle.world.push({seq:r.seq,legacyPatient:same(r.patient,refRow.patient),
    projection:[before.patient.root.pixel,r.patient.root.pixel],
    legacyPatientWorld:same(world(r.patient),world(refRow.patient)),
    matchedPatientWorld:same(world(r.patient),world(before.patient)),
    matchedVehicleWorld:same(world(r.relay),world(before.relay))});
  for(const [n,w] of r.relay.wheels.entries()){
   assert.ok(w.vertices>20);
   vehicle.support.push({id:'B'+r.seq+'/wheel'+(n+1),vertices:w.vertices,gap:w.gap,logical:w.simulationGap,
     ok:Math.abs(w.gap)<.012&&Math.abs(w.simulationGap)<.012});
  }
 }
 assert.equal(vehicle.support.length,12);report.vehicle=vehicle;
}
if(m3){
 assert.match(m3,/^R6-\d{14}-[a-f0-9]{8}-suiteB[A-Za-z0-9_-]+$/);
 const file=j(e,m3,'Quality/evidence/R5-m3-w/R5-m3-w/raw/paths.json');
 const raw=read(file);assert.equal(raw.sha256,hash);
 const baseline=j(e,'R6-20261229071400-9a923517-suiteA2/Quality/evidence/R5-m3-w/R5-m3-w/raw/paths.json');
 const a=read(baseline);assert.equal(a.sha256,ref.hash.R);assert.equal(raw.cases.length,20);
 const pairs=raw.cases.map((c,i)=>{
  const prev=a.cases[i];assert.equal(c.id,prev.id);
  const [start,mid,end]=c.turn;assert.equal(mid-start,24);assert.equal(end-mid,24);
  const frames=c.frames.slice(start,end+1),first=frames[0],last=frames.at(-1),turn=frames[24];
  const max=f=>Math.max(...frames.map((r,k)=>Math.abs(f(r,k))));
  const error=max((r,k)=>r.view-first.view+Math.min(k,48-k)*1.94/30);
  const body=max(r=>r.yaw-first.yaw),travel=max(r=>Math.hypot(r.x-first.x,r.z-first.z));
  const keys=frames.slice(1).every((r,k)=>r.input===(k<24?'ArrowRight':'ArrowLeft'));
  return {id:c.id,kind:c.kind,start,mid,end,body,travel,error,keys,turn:turn.view-first.view,
    return:last.view-first.view,baselineTurn:prev.frames[prev.turn[1]].yaw-prev.frames[prev.turn[0]].yaw,
    expected:c.expected,failed:c.checks.filter(r=>!r.ok).map(r=>r.id),
    allInjectedDetected:c.kind==='injected'?c.expected.every(id=>c.checks.some(r=>!r.ok&&r.id===id)):null,
    decoupled:keys&&error<=.00001&&body===0&&travel===0&&first.view===last.view};
 });
 report.m3={id:m3,sha256:fileSha(file),baseline:fileSha(baseline),pairs,calibration:raw.calibrationErrors};
}
const guard=j(ev,'R5-motion/R5-motion/raw/protection.json');
if(fs.existsSync(guard)){
 const d=read(guard),c=d.cert;
 assert.equal(c.sha256,hash);assert.equal(d.meta.sha256,hash);
 assert.equal(d.meta.expectedKey,'animwar.shuangxi.d24.r68.banks.chapter.D');
 assert.ok(d.meta.full&&d.meta.complete&&c.atVerificationMatchesDist&&d.meta.sourceUnchangedSinceStart);
 assert.deepEqual(d.meta.failures,[]);assert.equal(Object.keys(c.executions).length,28);
 assert.ok(Object.values(c.executions).every(x=>x===0));
 const diff=j(ev,'R5-motion/R5-motion/guard-evidence',d.meta.label,'fixtures.diff');
 assert.equal(fileSha(diff),d.rawDigests.fixture);
 const raw=fs.readFileSync(diff,'utf8').replace(/\r\n/g,'\n');
 assert.equal(sha(raw),d.boundFixtureSha256);assert.ok(raw.includes(d.meta.expectedKey));
 assert.equal(sha(raw.replaceAll('d24.r68.','d24.tps.').replaceAll('d24\\.r68\\.','d24\\.tps\\.')),d.fixtureSha256);
 const a=read(j(e,'R6-20261229071400-9a923517-suiteA2/Quality/evidence/R5-motion/R5-motion/raw/protection.json'));
 assert.equal(a.fixtureSha256,d.fixtureSha256);assert.deepEqual(a.cert.executions,c.executions);
 assert.deepEqual(c.nodeChecks,a.cert.nodeChecks);assert.deepEqual(c.live.hz,a.cert.live.hz);assert.deepEqual(c.detectedFaults,a.cert.detectedFaults);
 report.guard={receipt:fileSha(guard),namespace:d.meta.expectedKey,groups:Object.keys(c.executions).length,nodeChecks:Object.values(c.nodeChecks).reduce((s,n)=>s+n,0),
   matrix:c.matrixFrames,workers:c.workers,matched:c.withinCandidateParity.matchedSamples,geometryRays:c.geometryRays,thresholds:c.motionAsserts,
   detected:c.detectedFaults,rawDiagnostics:['raw-world','raw-art'].map(k=>[k,d.meta.results[k].exit]),fixture:d.boundFixtureSha256,normalized:d.fixtureSha256};
}
if(!early){
 const ptr=read(j(base,'pointer.log'));assert.equal(ptr.sha256,hash);assert.equal(ptr.passed,32);assert.equal(ptr.cases,32);
 assert.ok(ptr.headless&&!ptr.nativeSystemLockTested&&ptr.pointerLock==='virtual-v1');
 report.pointer={passed:ptr.passed,cases:ptr.cases,systemLockTested:ptr.nativeSystemLockTested};
 const check=read(j(output,'checks.json'));assert.equal(check.sha256,hash);
 report.replay=check.replays;report.ancillary=check.ancillary;report.invalid=check.invalid;
 report.directFailures=check.failed;
}
console.log(JSON.stringify({receipts:report.jobs.length,missing:report.missing,pairs:report.pairs.map(x=>[x.task,x.same]),
 near:report.near?.rows,m3:report.m3?.pairs,vehicle:report.vehicle,guard:report.guard,failed:report.directFailures,invalid:report.invalid}));
if(mode==='save'){
 const dest=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteAudit');
 fs.mkdirSync(dest);put(j(dest,'audit.json'),report);fs.copyFileSync(__filename,j(dest,'driver.cjs'));console.log(dest);
}

