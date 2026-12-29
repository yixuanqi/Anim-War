'use strict';
// Independent, offline R6.8 assessment. No browser, no certificate and no
// substitution into the old ledger. A missing or unbound input is an error.
// Usage: node Quality/qa/r68compat.cjs <suiteReview ID> <river.html> [new ID]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {isDeepStrictEqual:same}=require('node:util');
const {fileSha,read,put,slug}=require('../../GameChecker/core/model.cjs');
const validSha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const paths=require('../../GameChecker/adapters/animwar-m3/paths.cjs');
const j=path.join,root=path.dirname(home),e=j(root,'Quality/evidence');
const refs={
 review:'R6-20261229092037-1d203ee1-suiteReview',
 ledger:'R6-20261229094014-1d203ee1-suiteLedger',
 guard:'R6-20261229092547-1d203ee1-suiteGuardReview',
 replay:'R6-20261229070837-9a923517-suiteA1partial/Quality/evidence',
 tree:'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8',
 A:'9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe',
 B:'1d203ee1c013127ad042b0d89ab8ef0834b9924bd2f3e6f17e788ac653d106d8'
};
const ids=['truck','window','sandbag','slope','step','ditch'].flatMap(k=>['healthy','wound'].map(h=>k+'/'+h));
const injections={'false-block':'reach/open',jam:'motion/retreat',through:'boundary/wall'};
const expectedFailures=ids.map(k=>k+' turn'),eps=1e-7;
const finite=x=>Number.isFinite(x),close=(a,b)=>Math.abs(a-b)<eps;
const angle=(x,y)=>Math.abs(Math.atan2(Math.sin(x-y),Math.cos(x-y)));
const delta=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]));
function check(ok,gate,id='',step=''){
 if(!ok)throw Error([gate,id,step].join(' ').trim());
}
function bound(base,rel,digest){
 const file=path.resolve(base,rel);
 check(file.startsWith(path.resolve(base)+path.sep)&&validSha(digest)&&fileSha(file)===digest,'binding',rel);
 return file;
}
function load(reviewID,page){
 const policy={headless:true,input:'playwright',pointerLock:'virtual-v1'};
 assert.deepEqual(inputPolicy,policy);
 assert.equal(frozen(),refs.tree);
 const review=j(e,slug(reviewID)),r=read(j(review,'checks.json')),sha=r.hash;
 check(validSha(sha)&&fileSha(path.resolve(root,page))===sha,'candidate digest');
 const id=slug(r.id),dir=j(e,id),base=j(dir,'Quality/evidence'),fingerprints={};
 const snap=(file,digest)=>{
  const key=path.relative(e,file).replaceAll('\\','/'),actual=fileSha(file);
  if(digest)check(actual===digest,'evidence',key);
  fingerprints[key]=actual;return read(file);
 };
 const manifest=(folder,capture=false)=>{
  const m=snap(j(folder,'manifest.json'));
  for(const [rel,s] of Object.entries(capture?m.rows:m))bound(folder,rel,capture?s.sha256:s);
  return m;
 };
 const progress=read(j(review,'progress.json'));
 check(progress.status==='complete'&&progress.id===id&&same(progress.jobs,r.jobs)&&progress.hash===sha&&progress.tree===refs.tree,'review/jobs');
 bound(review,'driver.cjs',r.driver);snap(j(review,'checks.json'));
 const jobs=Object.fromEntries(r.jobs.map(x=>[x.name,x]));
 const dirs={},suffixes={capture:'GuardRaw',guard:'GuardReview',pose:'Pose',paths:'Paths',tapes:'Tapes',ledger:'Ledger',audit:'Audit'};
 for(const [name,end] of Object.entries(suffixes)){
  const row=jobs[name],found=row.results.filter(s=>s.endsWith('-suite'+end));
  check(found.length===1,'review/link',name);
  const p=dirs[name]=j(e,slug(found[0]));
  bound(p,'driver.cjs',row.sha256);
  if(!['ledger','audit'].includes(name))manifest(p,name==='capture');
 }
 for(const row of r.jobs){
  bound(review,slug(row.name)+'.log',row.log);
  check(!row.error&&row.code===({guard:1,verify:2}[row.name]??0),'review/exit',row.name,row.code);
 }
 check(jobs.verify?.args?.[1]===id&&jobs.verify?.code===2,'review/refused');
 const doc=(key,n='checks')=>snap(j(dirs[key],n+'.json'));
 const ledger=doc('ledger','ledger'),audit=doc('audit','audit'),m=manifest(dir);
 const raw=read(j(dir,'checks.json')),p=read(j(dir,'progress.json'));
 const release=sha===refs.B?'r6':'r68';
 const key='animwar.shuangxi.d24.'+release+'.banks.chapter.D';
 check(raw.id===id&&raw.status==='complete'&&raw.subset==='all'&&raw.target==='D24R6'&&raw.sha256===sha&&raw.tree===refs.tree,'main/receipt');
 check(m['checks.json']&&m['progress.json']&&same(p.inputPolicy,policy)&&p.status==='complete'&&p.overlay.key===key,'main/isolation');
 check(ledger.sha256===sha&&ledger.tree===refs.tree&&same(ledger.sources,[id])&&ledger.receipts[0].manifest===fileSha(j(dir,'manifest.json')),'ledger/source');
 check(audit.id===id&&audit.hash===sha&&audit.tree===refs.tree&&same(audit.policy,policy)&&same(audit.directFailures,raw.failed),'audit/source');
 const pinned=(file,hash)=>snap(j(e,file),hash);
 const baseline=pinned(refs.ledger+'/ledger.json','32f77173d93c28085226ab886290b890cf0345de923945dbf4d98b7f53d30b61');
 const original=pinned(refs.guard+'/review.json','3ec195e2e20e1c606173e1dd7e1c48d28d9b2df846b67f65e7b24da745791b01');
 const get=n=>read(j(base,n+'.json')),capture=doc('capture','manifest'),guard=doc('guard'),diagnostic=doc('guard','review');
 check(capture.id===id&&guard.id===id&&capture.hash===sha&&guard.hash===sha&&capture.tree===refs.tree&&guard.tree===refs.tree,'guard/source');
 const motion='R5-motion/R5-motion/',meta=get(motion+'guard-evidence/'+slug(capture.label)+'/summary');
 check(guard.rawID===path.basename(dirs.capture)&&guard.raw===fileSha(j(dirs.capture,'manifest.json'))&&guard.summary===fileSha(j(base,motion,'guard-evidence',capture.label,'summary.json')),'guard/link');
 check(meta.sha256===sha&&meta.expectedKey===key&&meta.sourceUnchangedSinceStart&&meta.complete&&meta.full,'guard/build');
 const verifier='D24TPS/qa/protect_check.py';
 const source=bound(root,verifier,'dc0bf3050ea4ab611d15ec0da25c92b0de742760774f3dc310ce5a20e1179d7d');
 const copy=bound(dir,'drivers/'+verifier,guard.verifier);
 check(fs.readFileSync(copy,'utf8')===fs.readFileSync(source,'utf8').replace('animwar.shuangxi.d24.tps.banks.chapter.D',key),'guard/verifier');
 const fixture=doc('capture','game/qa/sx/pose'),posture=doc('pose');
 check(posture.legacy.rawID===guard.rawID&&posture.legacy.result===fileSha(j(dirs.capture,'game/qa/sx/pose.json'))&&fixture.sha256===sha&&fixture.errors.length===0,'pose/source');
 const pData=doc('paths'),tapes=doc('tapes');
 for(const t of [posture,pData,tapes])check(t.hash===sha&&t.tree===refs.tree&&same(t.policy||{headless:t.headless,input:t.input,pointerLock:t.pointerLock},policy),'inputs/policy');
 const poses=(version,mode)=>{
  const a=doc('pose',version+'-'+mode);
  check(a.version===version&&a.observe===(mode==='look')&&a.candidate===(version==='B'?sha:refs.A)&&same(a.errors,[]),'pose/binding');
  for(const x of a.rows)for(const s of x.screens)bound(dirs.pose,s.file,s.sha256);
  return a.rows;
 };
 const turnTrial=mode=>{
  const a=doc('paths',mode);
  check(a.sha256===sha&&same(a.errors,[]),'turn/binding');
  return a.data;
 };
 const near=get('R5-near/camera'),east=get('R5-east/east'),route=get('R5-m3-w/R5-m3-w/raw/paths');
 check(near.chapter===sha&&east.sha256===sha&&route.sha256===sha&&same(east.errors,[]),'supplement/binding');
 for(const r of near.results)for(const x of r.ops)if(x.image)bound(j(base,'R5-near'),x.image.filename,x.image.sha256);
 for(const x of east.rows.slice(-3))bound(j(base,'R5-east'),x.image.file,x.image.digest);
 const plain=turnTrial('plain'),look=turnTrial('look'),quiet=turnTrial('quiet');
 const historic=pinned('R6-20261229092501-1d203ee1-suitePaths/look.json','a9cff7fadaa34b0a2c63ab52aa7b9287e57826c064534087db1474d68d25b0e1');
 const visibility=historic.data.cases.map(c=>({id:c.id,hidden:c.frames.slice(c.turn[0],c.turn[2]+1).filter(x=>x.r6.visible===false).map(x=>x.step)}));
 for(const r of look.cases)for(const f of r.frames)if(f.r6.image)bound(dirs.paths,f.r6.image.file,f.r6.image.sha256);
 check(same(JSON.parse(JSON.stringify(paths.analyze(plain).cases)),route.cases),'turn/old-observer');
 const aNear=pinned(refs.replay+'/R5-near/camera.json','2b9035c5cf252bb63f00b1eb97b02f59fad74b14e5d8514009a27d6df8a903a5');
 const aEast=pinned(refs.replay+'/R5-east/east.json','bbb98eceee68d135850bbe61edbc809381b46a87106147d53d9b7b4d2065054a');
 const qNear=pinned('QF-near/camera.json','74be1d5c42d0d43c925b5b27bee33a0aab21980b31a0077a6a72b564766da785');
 const qEast=pinned('Q0-east/east.json','e35408785e5920a350fea3b43f318f12c3271f1694cd3e399fe2452b733ef26c');
 check(aNear.chapter===refs.A&&aEast.sha256===refs.A&&qEast.reference===east.reference&&aEast.reference===east.reference,'supplement/reference');
 check(tapes.id===id&&tapes.source===fileSha(j(base,motion,'summary.json'))&&tapes.refusal.includes('执行错误'),'tapes/refusal');
 for(const x of tapes.rows){
  bound(j(base,motion),x.tape,x.before);
  const fresh=read(bound(dirs.tapes,x.tape,x.after));
  check(fresh.sha256===x.sha256&&fresh.samples.length===x.steps&&fresh.steps===x.steps,'tapes/sample',x.tape);
 }
 return {sha,id,baseline,raw,ledger,audit,fingerprints,reviewID,dirs,jobs:p.jobs.map(v=>v.name),
  guard:{guard,meta,fixture,world:doc('capture','reports/world'),raw:doc('capture','reports/world-raw'),
    reference:doc('capture','reference'),review:diagnostic,original,key},
  pose:{pose:poses('B','look'),quiet:poses('B','control'),old:poses('A','look'),control:poses('A','control'),
    trials:posture.trials,motions:fixture.motions},
  turn:{cases:route.cases,look:look.cases,quiet:quiet.cases,observed:pData.checks,paired:audit.m3.pairs,visibility},
  near:{near:near.results,base:aNear.results,historic:qNear.results,report:audit.near.rows},
  wheel:{east:east.rows,base:aEast.rows,historic:qEast.rows,report:audit.vehicle},
  tapes:tapes.rows};
}

function legacy({baseline,ledger,raw,jobs,audit}){
 check(baseline.sha256===refs.B&&ledger.rows.length===baseline.rows.length,'ledger/shape');
 check(jobs.length===28&&new Set(jobs).size===28,'ledger/launches');
 check(same(raw.invalid,ledger.receipts[0].invalid)&&same(raw.invalid,baseline.receipts[0].invalid),'ledger/invalid');
 const labels=groups=>groups.map(g=>[g.id,g.total]).sort(([a],[b])=>a.localeCompare(b));
 const expected=[...baseline.rows.flatMap(r=>r.groups),...baseline.auxiliary];
 check(same(labels(raw.groups),labels(expected))&&
   raw.passed===raw.groups.reduce((n,g)=>n+g.passed,0)&&raw.total===raw.groups.reduce((n,g)=>n+g.total,0)&&
   same(raw.failed,raw.groups.filter(g=>g.failed.length).map(g=>[g.id,g.failed])),'ledger/groups');
 const rows=ledger.rows.map((row,i)=>{
  const old=baseline.rows[i];
  check(row.name===old.name&&row.planned===old.planned&&same(labels(row.groups),labels(old.groups)),'ledger/budget',row.name);
  for(const {source,...g} of row.groups){
   const current=raw.groups.filter(s=>s.id===g.id);
   check(source===raw.id&&current.length===1&&same(current[0],g)&&g.total===g.passed+g.failed.length,'ledger/row',g.id);
  }
  const sum=k=>row.groups.reduce((n,g)=>n+g[k],0);
  check(row.executed===sum('total')&&row.passed===sum('passed')&&row.failed===row.executed-row.passed&&row.unresolved===row.planned-row.executed,'ledger/count',row.name);
  const {groups,...counts}=row;
  return counts;
 });
 const totals=Object.fromEntries(['planned','executed','passed','failed','unresolved'].map(k=>[k,rows.reduce((n,x)=>n+x[k],0)]));
 check(same(totals,ledger.totals)&&totals.planned===1696,'ledger/totals');
 const turnFailures=raw.groups.find(g=>g.id==='R5-m3-w/paths').failed;
 const outOfScope=raw.failed.filter(([key])=>key!=='R5-m3-w/paths');
 return {certificate:false,countsSource:'R5 common denominator',totals,rows,turnFailures,
  history:{candidate:refs.B,totals:baseline.totals,turnFailures:baseline.rows.find(r=>r.name==='M3').groups.find(g=>g.id==='R5-m3-w/paths').failed},
  outOfScope,missing:audit.missing,raw:{passed:raw.passed,total:raw.total,invalid:raw.invalid}};
}
function guard({guard,meta,fixture,world,raw,reference,review,original,key}){
 const m=review.metrics,old=original.metrics;
 check(guard.status===1&&guard.diagnostic===1&&!guard.verified&&review.diagnosticOnly&&m.sha256===guard.hash&&m.atVerificationMatchesDist,'guard/refused');
 check(same(meta.failures,['suites','pose'])&&same(meta.failures,Object.keys(m.executions).filter(k=>m.executions[k]!==0))&&
   same(m.executions,old.executions)&&same(guard.executions,m.executions),'guard/jobs');
 const trace=d=>d.checks.map(x=>[x.line,x.source,x.ok]);
 const expected=trace(original).map(([line,source,ok])=>[line,source.replace('animwar.shuangxi.d24.r6.banks.chapter.D',key),ok]);
 check(expected.some(([,s])=>s.includes(key))&&same(trace(review),expected)&&same(review.checks.filter(x=>!x.ok),review.failed)&&
       same(guard.failed,review.failed)&&same(review.failed,original.failed),'guard/failed');
 check(same(world.pose.bad,expectedFailures)&&same(raw.pose.bad,expectedFailures)&&same(fixture.failures,expectedFailures),'guard/pose');
 check(same(Object.keys(world).sort(),Object.keys(reference).sort())&&same(m.nodeChecks,old.nodeChecks),'guard/reference');
 for(const [name,v] of Object.entries(world)){
  check(v.n===reference[name].n&&v.n===raw[name].n&&v.n===m.nodeChecks[name]&&v.n>0,'guard/world',name);
  if(name!=='pose')check(!v.bad.length,'guard/unrelated',name);
 }
 check(m.workers.failed===0&&m.workers.frames>=old.workers.frames&&m.workers.switches===old.workers.switches,'guard/workers');
 check(same(m.detectedFaults,old.detectedFaults)&&same(m.live.hz,old.live.hz)&&m.motionAsserts===old.motionAsserts&&
  m.failures===0&&m.matrixFrames>=old.matrixFrames&&same(m.groups,old.groups),'guard/matrix');
 const parity=m.withinCandidateParity;
 check(parity.matchedSamples===old.withinCandidateParity.matchedSamples&&
   same(Object.keys(parity.versions),Object.keys(old.withinCandidateParity.versions))&&
   Object.values(parity.versions).every(x=>x.namespace===key&&x.traceSha256===parity.versions.raw.traceSha256),'guard/parity');
 return {diagnosticOnly:true,originalSigned:false,diagnostics:review.checks.length,failed:review.failed,
  originalExits:m.executions,faults:m.detectedFaults,workers:m.workers,matrixFrames:m.matrixFrames,matchedSamples:parity.matchedSamples};
}
function pose({pose,quiet,old,control,trials,motions}){
 for(const rows of [pose,quiet,old,control,motions])check(same(rows.map(x=>x.id),ids),'pose/roster');
 return pose.map(({id,frames:f},i)=>{
  const still=quiet[i].frames,start=f[27],fw=f[47],back=f[67];
  check([f,still,old[i].frames,control[i].frames].every(x=>x.length===111&&x.every((r,k)=>r.tick===k+1)),'pose/frames',id);
  check(same(f.slice(0,68),still.slice(0,68))&&f.every(r=>!r.blocked),'pose/hold',id);
  const forward=Math.hypot(fw.x-start.x,fw.z-start.z),reverse=(back.x-fw.x)*Math.sin(back.view)+(back.z-fw.z)*Math.cos(back.view);
  check(forward>.55&&reverse<-.55&&Math.hypot(start.x-back.x,start.z-back.z)<.08,'pose/reverse',id);
  for(const r of f){
   const t=r.tick,key=t<=28||t>81?[]:t<=48?['KeyW']:t<=68?['KeyS']:['ArrowRight'];
   check(same(r.keys,key)&&same(still[t-1].keys,t<=68?key:[]),'pose/keys',id,t);
   if(t>=28)check(r.prone===1&&r.stance===2&&angle(r.yaw,start.yaw)<eps,'pose/hold',id,t);
   if(t<=68)continue;
   const c=still[t-1];
   check(r.visible===true&&angle(r.pitch,back.pitch)<eps,'pose/visible',id,t);
   check(Math.hypot(r.x-back.x,r.z-back.z)<eps&&angle(r.yaw,back.yaw)<eps,'pose/hold',id,t);
   check(r.nodes>0&&r.nodes===back.nodes&&validSha(r.poseSHA)&&r.poseSHA===c.poseSHA&&
     delta(r.model,back.model)<eps&&delta(r.rotation,back.rotation)<eps,'pose/model',id,t);
   if(t>81)check(angle(r.view,f[80].view)<eps&&angle(r.optical,f[80].optical)<eps,'pose/stable',id,t);
   check(close(r.view,back.view-Math.min(13,t-68)*1.94/30)&&angle(r.optical,r.view)<eps&&
    angle(r.opticalPitch,r.pitch)<eps&&close(r.fov,54)&&angle(c.view,back.view)<eps,'pose/input',id,t);
  }
  const legacy=motions[i].points.slice(1,5);
  check(legacy.length===4&&legacy.every(p=>{
   const s=f[p[1]-1];return same([s.x,s.z,s.yaw,s.hp],[p[2],p[3],p[8],p[9]]);
  }),'pose/same-start',id);
  const a=old[i].frames,ctrl=control[i].frames,oldYaw=angle(a[80].yaw,a[67].yaw);
  check(oldYaw>.55&&angle(ctrl[80].yaw,ctrl[67].yaw)<eps,'pose/old-coupling',id);
  const trial=trials.find(x=>x.version==='B'&&x.id===id);
  check(Object.values(trial.checks).every(Boolean),'pose/receipt',id);
  return {id,frames:f.length,forward,reverse,oldYaw,body:angle(f[80].yaw,back.yaw),turn:f[80].view-back.view};
 });
}
function turn({cases,look,quiet,observed,paired,visibility}){
 const group=new Set(cases.map(x=>x.id));
 check(group.size===20&&[cases,look,quiet,observed,paired].every(v=>v.length===20),'turn/roster');
 return cases.map((c,i)=>{
  const {id,kind,turn:[a,b,end]}=c,expected=injections[id],l=look[i],idle=quiet[i];
  const failed=c.checks.filter(x=>!x.ok);
  check((expected?'injected':'current')===kind&&same(c.expected,expected?[expected]:[])&&
    same(failed.map(x=>x.id).sort(),[...c.expected,'motion/turn'].sort())&&
    failed.find(x=>x.id==='motion/turn').step===b,'turn/control',id);
  check(same(l.frames.map(({r6,...v})=>v),c.frames)&&same(l.inputs,c.inputs)&&l.id===id&&idle.id===id,'turn/world',id);
  check(b-a===24&&end-b===24&&same(l.turn,c.turn)&&l.frames.length===idle.frames.length&&
   same(l.frames.filter(v=>v.r6.image).map(v=>v.step),[a+1,b,end]),'turn/steps',id);
  const z=l.frames[a],eye=z.r6,hidden=[];
  check(visibility[i].id===id,'turn/history',id);
  for(let t=a;t<=end;t++){
   const r=l.frames[t],u=r.r6,q=idle.frames[t].r6,[x,y,v,w]=u.roll;
   check(r.step===t&&(t===a||r.input===(t<=b?'ArrowRight':'ArrowLeft')),'turn/keys',id,t);
   check(close(u.view,eye.view-1.94*Math.min(t-a,end-t)/30)&&
      angle(u.optical,u.view)<eps&&angle(u.inclination,u.pitch)<eps&&angle(u.pitch,eye.pitch)<eps,'turn/optical',id,t);
   // The wall and its injected jam control had two close-occlusion frames.
   // Retain their indices and reject any additional loss of visibility.
   if(u.visible!==true){
    check(u.visible===false&&visibility[i].hidden.includes(t),'turn/visible',id,t);
    hidden.push(t);
   }
   check(angle(u.yaw,eye.yaw)<eps&&Math.hypot(r.x-z.x,r.z-z.z)<eps,'turn/body',id,t);
   check(delta(u.root,q.root)<eps&&delta(u.orientation,q.orientation)<eps&&angle(q.view,eye.view)<eps,'turn/model',id,t);
   check(Math.abs(2*(x*y+w*v))<eps&&close(u.fov,54)&&angle(l.frames[end].r6.optical,eye.optical)<eps,'turn/horizon',id,t);
  }
  check(observed[i].metrics.id===id&&observed[i].ok&&paired[i].id===id&&paired[i].decoupled,'turn/receipt',id);
  return {id,kind,midpoint:b,turn:l.frames[b].r6.view-eye.view,body:observed[i].metrics.body,frames:49,hidden,
    control:expected?{expected,step:failed.find(x=>x.id===expected).step}:null};
 });
}

function near({near,base,historic,report}){
 check([near,base,historic,report].every(v=>v.length===2),'near/count');
 const world=x=>x.ops.flatMap(o=>o.frames.map(f=>[f.tick,f.x,f.z,f.hp,f.overlap]));
 const sample=x=>x.ops.map(o=>[o.seq,o.j,o.keys,o.ms,o.state.x,o.state.z,o.state.hp,o.state.tick,o.state.view,o.state.pitch]);
 return near.map((x,i)=>{
  const id=i?'hay/hold':'hay/exit',frames=x.ops.flatMap(v=>v.frames),last=k=>x.ops.findLast(v=>v.seq===k).state;
  check(!x.errors.length&&x.reference===base[i].reference&&x.reference===historic[i].reference&&
   same(sample(x),sample(historic[i]))&&same(world(x),world(base[i])),'near/world',id);
  const hold=x.ops.find(v=>v.seq===10&&v.j===0).frames;
  check(!i||hold.length===45,'near/hold',id);
  for(const f of frames){
   check(f.arm.clear===true&&!f.overlap&&finite(f.lift)&&f.lift>0&&f.lift===f.arm.ray,'near/clear',id,f.tick);
   check(f.visible===true,'near/visible',id,f.tick);
  }
  if(i)for(const f of hold)check(f.lift===last(9).distance,'near/idle',id,f.tick);
  for(const {state:s} of x.ops){
   check(s.arm.clear&&s.visible&&!s.overlap&&s.distance>0&&finite(s.distance)&&s.distance===s.arm.ray,'near/exit',id,s.tick);
   check(s.subject.length===3&&s.subject.every(x=>finite(x)&&Math.abs(x)<=1),'near/subject',id,s.tick);
  }
  check(report[i].id===id&&Object.values(report[i].checks).every(Boolean)&&report[i].clearFrames===frames.length,'near/receipt',id);
  return {id,frames:frames.length,hold:hold.length,distance:last(9).distance,visible:hold.length,legacy:report[i].recorded};
 });
}
function wheel({east,base,historic,report}){
 const world=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='pixel'||k==='depth'?undefined:v));
 const plan=x=>x.map(r=>[r.seq,r.tick,r.input]);
 check(same(plan(east),plan(base))&&same(plan(east),plan(historic))&&same(east.slice(-3).map(r=>r.seq),[52,53,54]),'wheel/plan');
 return east.slice(-3).flatMap((r,i)=>{
  const before=base.at(i-3),subject=world(r.patient),original=historic.at(i-3);
  check(same(subject,world(before.patient))&&same(subject,world(original.patient)),'wheel/subject',r.seq);
  check(r.relay.id==='pass24'&&r.relay.wheels.length===4,'wheel/count',r.seq);
  const rows=r.relay.wheels.map((w,k)=>{
   const id='B'+r.seq+'/wheel'+(k+1),s=report.support[i*4+k];
   check(w.vertices>20,'wheel/vertices',id);
   check(finite(w.gap)&&finite(w.simulationGap)&&Math.abs(w.gap)<.012&&Math.abs(w.simulationGap)<.012,'wheel/ground',id);
   check(s.id===id&&s.vertices===w.vertices&&s.gap===w.gap&&s.logical===w.simulationGap&&s.ok,'wheel/receipt',id);
   return {id,gap:w.gap,logical:w.simulationGap,vertices:w.vertices};
  });
  check(same(world(r.relay),world(before.relay)),'wheel/vehicle',r.seq);
  return rows;
 });
}
const score={guard,pose,turn,near,wheel};
function inspect(d){
 const old=legacy(d),m2=guard(d.guard),poses=pose(d.pose),turns=turn(d.turn),close=near(d.near),support=wheel(d.wheel);
 const ordinary=turns.filter(x=>!x.control),injected=turns.filter(x=>x.control);
 const ids=ordinary.map(x=>({id:x.id+'/motion/turn',ok:false,step:x.midpoint}));
 check(same(ids,old.turnFailures),'turn/legacy');
 check(d.tapes.length===8&&new Set(d.tapes.map(x=>x.tape)).size===8&&d.tapes.every(x=>x.matched&&x.before===x.after&&
  (x.version==='TPS'?x.sha256===d.sha:x.version==='D1')),'tapes/matched');
 const rows={poses,turns:ordinary,near:close,wheel:support};
 const executed=Object.values(rows).flat().length;
 // This is deliberately not a replacement 1696-count score. The old M2
 // verifier was not rerun to issue a green certificate. AW16 remains separate.
 const current={totals:{executed,passed:executed,failed:0},rows};
 const controls={counts:{injected:injected.length,oldPoseRejected:poses.filter(p=>p.oldYaw>.55).length,tapes:d.tapes.length},
  injected,tapes:d.tapes};
 const unrelated=old.outOfScope.flatMap(([key,arr])=>arr.filter(x=>key!=='axle'||x.id!=='axle/body-reaches-hubs'));
 const ok=unrelated.length===0&&old.rows.every(row=>row.unresolved===({M2:28,'R5-additional':14}[row.name]??0))&&
    same(old.missing.map(x=>[x.id,x.count]),[['R5-near-check',2],['R5-tyre',12]]);
 return {schema:'r68-camera-compat-1',scope:'observer, pose, close view and tyre support only',ok,originalCertificate:false,
   review:d.reviewID,main:d.id,candidate:d.sha,tree:refs.tree,driver:fileSha(__filename),
   evidence:d.fingerprints,legacy:old,current,controls,guard:m2,unexpectedFailures:unrelated,
   firstVehicleReplayDifference:d.audit.vehicle.changes[0]??null};
}
function cli(){
 const [id,page,destination]=process.argv.slice(2);
 const output=destination?j(e,slug(destination)):null;
 const result=inspect(load(id,page));
 if(output){
  fs.mkdirSync(output);
  fs.copyFileSync(__filename,j(output,'driver.cjs'),fs.constants.COPYFILE_EXCL);
  put(j(output,'checks.json'),result);
  put(j(output,'manifest.json'),{'driver.cjs':result.driver,'checks.json':fileSha(j(output,'checks.json'))});
 }
 console.log(JSON.stringify({id,main:result.main,sha256:result.candidate,legacy:result.legacy.totals,certificate:false,
   compat:result.current.totals,controls:result.controls.counts,ok:result.ok,output}));
 if(!result.ok)process.exitCode=1;
}
module.exports={inspect,load,score,legacy,refs};
if(require.main===module){
 try{cli()}catch(err){console.error(err.stack);process.exitCode=2}
}
