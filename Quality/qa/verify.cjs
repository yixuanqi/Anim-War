'use strict';
// Filter by measured page digest, not by the compatibility slot in the adapter.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {verify,fileSha,read}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),qa=path.join(root,'Quality'),reports=path.join(root,'GameChecker/reports');
const q=process.argv[2],r=['R5','QZ','QY','QX','QF'].includes(q);assert.ok(r||q==='Q0');
const digest=fileSha(path.join(root,['R5','QZ'].includes(q)?'D24R/dist/river.html':r?'Quality/evidence/'+q+'-build/dist/river.html':'Quality/evidence/Q0-wolf/river.html'));
const folder=id=>path.join(qa,'evidence',q+'-'+id);
const raw=(id,f='checks.json')=>read(path.join(folder(id),f));
const {frozen,archivedTree}=require('../../GameChecker/portable/check.cjs');
const tree=raw('W-m1','run.json').tree;
assert.ok([frozen(),archivedTree()].includes(tree),'未知的检测器版本');
if(q==='R5'){
 assert.equal(tree,frozen());assert.equal(tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
 assert.equal(digest,'9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe');
}
function controlled(s){
 if(q!=='R5')return;
 assert.equal(s.environment.headless,true);assert.equal(s.environment.pointerLock,'virtual-v1');
 assert.equal(s.environment.input,'playwright');assert.equal(s.stats.invalid,0);assert.deepEqual(s.errors,[]);
}
const out={q,digest,tree,suites:[],extras:[],controls:[]};
function add(job,checks,report,group='suites'){
 const fail=checks.filter(c=>!c.ok).map(({id,step,message})=>({id,step,message}));
 const x={job,total:checks.length,passed:checks.length-fail.length,failed:fail.length,fail,
  report:path.relative(root,report).replaceAll('\\','/'),hash:fileSha(report)};
 assert.ok(x.total);out[group].push(x);console.log(job,x.passed+'/'+x.total);return x;
}
function batch(job,label,external=true){
 const tag=q+'-'+label,dir=external?path.join(folder(label),tag):path.join(reports,tag);
 const s=verify(dir);
 controlled(s);
 assert.equal(s.label,tag);assert.equal(s.stats.invalid,0,tag);assert.deepEqual(s.errors,[]);
 if(external){
  const meta=raw(label,'run.json');assert.equal(meta.tree,out.tree);assert.equal(meta.digest,digest);assert.ok(meta.ended);
 }
 const current=s.results.filter(t=>t.kind==='current');
 for(const t of current)assert.deepEqual(t.errors||[],[]);
 const results=current.filter(t=>t.sha256===digest).flatMap(t=>t.checks);
 const row=add(job,results,path.join(dir,'report.html'));
 const other=current.filter(t=>t.sha256!==digest);
 if(other.length){
  assert.ok(other.every(t=>t.sha256===fileSha(path.join(root,'D24TPS/dist/river.html'))));
  const a=other.flatMap(t=>t.checks);out.controls.push({tag,version:'TPS',total:a.length,passed:a.filter(c=>c.ok).length});
 }
 if(['m1','m2','m8'].includes(job)){
  const replay=verify(dir+'-replay');
  controlled(replay);
  assert.equal(replay.status,'pass');assert.ok(replay.recordings.length&&replay.recordings.length===s.recordings.length);
  assert.ok(replay.results.filter(t=>t.kind==='current').every(t=>t.sha256===digest));
  row.recordings=replay.recordings.length;
 }
 if(job==='m2'){
  const b=read(path.join(dir,'raw/protection.json'));
  assert.ok(b.meta.full&&b.meta.complete&&!b.meta.failures.length&&b.meta.sha256===digest);
  assert.equal(b.cert.matrixFrames,273885);assert.equal(b.cert.failures,0);assert.equal(b.cert.workers.failed,0);
  out.guard={matrix:b.cert.matrixFrames,workers:b.cert.workers.frames,rays:b.cert.geometryRays,
   commands:Object.keys(b.cert.executions).length,assertions:Object.values(b.cert.nodeChecks).reduce((a,b)=>a+b,0)};
  assert.equal(out.guard.commands,28);
 }
}
batch('m1','W-m1');batch('m2','W-motion');
// The host restarted 706 seconds into the first QZ run. The replacement
// has its own label and must pass the same identity and evidence checks.
for(const id of ['m3-w','m4','m4-restore','view','m6']){
 const retry=q==='QZ'&&id==='view'||q==='R5'&&id==='m6';
 batch(id,retry?'v2-'+id:id,r);
}
batch('m8','W-m8');
for(const id of ['score','paired','experience']){
 if(id==='score')assert.equal(raw(id,'run.json').tree,tree);
 const a=raw(id);assert.equal(a.sha256,digest);
 add(id,a.checks,path.join(folder(id),'checks.json'),id==='score'?'suites':'extras');
}
const wolf=raw('wolf','wolf.json'),other=raw('wolf','run.json');
assert.equal(other.tree,tree);
assert.equal(wolf.sha256,digest);assert.deepEqual(wolf.errors,[]);
assert.ok(wolf.checks.length===27&&wolf.checks.every(c=>c.pass));assert.equal(other.digest,digest);
assert.ok(other.codes.filter(c=>!c.name.startsWith('tps-')).every(c=>c.code===0));
out.wolf={events:wolf.events,metrics:wolf.checks,commands:other.codes};
const sweepLabel=q==='R5'?'v2-sweep':'sweep';
const sweep=raw(sweepLabel,'retest.json');assert.equal(sweep.target,digest);
assert.equal(raw(sweepLabel,'run.json').tree,tree);
assert.ok(sweep.results.every(e=>e.initial===e.count));
out.sweep=sweep.results.map(({kind,count,red,initial,exact,changed,issues})=>({kind,count,red,initial,exact,changed,failed:issues.length}));
out.minimal=sweep.trials.map(t=>t.trial.hits.length);
if(!r)for(const id of ['m1','m2','m3','m4-tps']){
 const a=verify(path.join(reports,'Q0-'+id));assert.equal(a.stats.invalid,0);
 out.controls.push({tag:a.label,version:'TPS',...a.stats.current});
}
if(q==='R5')require('./r5-audit.cjs')({root,out,folder,raw,add,controlled,tree,digest,reports});
for(const table of ['suites','extras',...(q==='R5'?['additional']:[])])out[table+'Totals']=out[table].reduce((s,row)=>({passed:s.passed+row.passed,total:s.total+row.total,failed:s.failed+row.failed}),{passed:0,total:0,failed:0});
if(q==='R5'){
 const a=out.suitesTotals,b=out.extrasTotals,c=out.additionalTotals;
 out.total={passed:a.passed+b.passed+c.passed,total:a.total+b.total+c.total,failed:a.failed+b.failed+c.failed};
 console.log(out.additionalTotals,out.total);
 if(out.total.failed)process.exitCode=1;
}
console.log(out.suitesTotals,out.extrasTotals);
if(!process.argv.includes('--read-only'))fs.writeFileSync(path.join(qa,q+'.json'),JSON.stringify(out,null,2),{flag:q==='R5'?'wx':'w'});
if(r&&(!sweep.ok||out.suitesTotals.failed||out.extrasTotals.failed))process.exitCode=1;
