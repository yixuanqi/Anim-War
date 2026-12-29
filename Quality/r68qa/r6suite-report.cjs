'use strict';
// Recreate the direct assertions from each preserved report. Counters for
// replay, legacy calibration, other browsers, agents and long runs stay separate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,read,put,verify}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const j=path.join;
function files(base){
 const result={};
 function walk(dir){
  for(const name of fs.readdirSync(dir).sort()){
   const full=j(dir,name),stat=fs.lstatSync(full);
   assert.ok(!stat.isSymbolicLink());
   const rel=path.relative(base,full).replaceAll('\\','/');
   if(stat.isDirectory())walk(full);
   else if(rel!=='manifest.json')result[rel]=fileSha(full);
  }
 }
 walk(base);return result;
}
function controls(reports,hash){
 const proof=read(j(reports,'R5-proof/proof.json')),meter=read(j(reports,'R5-meter/meter.json'));
 assert.equal(proof.sha256,hash);assert.equal(meter.sha256,hash);
 const images={},videos={},uri=(id,name,type)=>'data:'+type+';base64,'+fs.readFileSync(j(reports,'R5-'+id,name),'base64');
 for(const f of Object.keys(proof.shots))images[f]=uri('proof',f,'image/jpeg');
 for(const m of proof.media)videos[m.name]=uri('proof',m.video,'video/mp4');
 for(const t of meter.tests)for(const s of [t.before,t.after])if(s.image)images[s.image]=uri('meter',s.image,'image/jpeg');
 const {builds}=require('../../GameChecker/adapters/animwar-m3/probe.cjs'),original=builds.W;
 builds.W=['D24W',hash];
 try{return require('../../GameChecker/adapters/animwar-m7/verify.cjs').controls({proof,meter,images,videos})}
 finally{builds.W=original}
}
function near(doc,base){
 const checks=[];
 for(const [i,r] of doc.results.entries()){
  const id='hay/'+(i?'hold':'exit'),ref=base.results[i];
  const cmp=ops=>ops.map(o=>[o.seq,o.j,o.keys,o.ms,o.state.x,o.state.z,o.state.hp,o.state.tick,o.state.view,o.state.pitch]);
  const world=JSON.stringify(cmp(r.ops))===JSON.stringify(cmp(ref.ops));
  const at=r.ops.filter(o=>o.seq===9).at(-1).state,last=r.ops.at(-1).state;
  const hold=r.ops.find(o=>o.seq===10&&o.j===0).frames;
  const overlaps=r.ops.flatMap(o=>o.frames).filter(f=>f.overlap).length;
  const vis=hold.filter(f=>f.visible).length;
  const frame=at.subject??null;
  const safe=at.arm?.clear===true&&!!frame&&frame.every(x=>Number.isFinite(x)&&Math.abs(x)<=1);
  checks.push({id,world,vis,overlaps,frame,distance:at.distance,arm:at.arm,ok:!!(world&&at.visible&&last.visible&&safe&&!overlaps&&(!i||vis===45&&hold.length===45))});
 }
 return checks;
}
function compile(out,meta){
 const ev=j(out,'Quality/evidence'),reports=j(out,'GameChecker/reports'),hash=meta.hash;
 assert.equal(frozen(),meta.tree);assert.equal(meta.driver,fileSha(j(out,'drivers/r6suite.cjs')));
 const groups=[],invalid=[],ancillary=[],replays=[];
 const add=(id,checks,origin,scope='current')=>{
   const list=Array.isArray(checks)?checks:Object.entries(checks).map(([id,ok])=>({id,ok}));
   const mapped=list.map(c=>Array.isArray(c)?{id:c[0],ok:c[1]}:{id:c.id??c.name,ok:c.ok??c.pass,step:c.step});
   assert.ok(mapped.length>0&&mapped.every(c=>typeof c.ok==='boolean'&&c.id!=null),id+' malformed check');
   const failed=mapped.filter(v=>!v.ok);
   const row={id,total:list.length,passed:list.length-failed.length,failed,origin:path.relative(out,origin).replaceAll('\\','/')};
   (scope==='current'?groups:scope==='replay'?replays:ancillary).push(row);
 };
 const rows=meta.jobs;
 for(const job of rows){
  assert.equal(job.log,fileSha(j(out,job.name+'.log')));if(job.code>=2)invalid.push({job:job.name,reason:'exit '+job.code});
  const dir=j(ev,'R5-'+job.name);
  if(fs.existsSync(j(dir,'run.json'))){
   const r=read(j(dir,'run.json'));assert.equal(r.tree,meta.tree);assert.equal(r.digest,hash);
   if(!r.ended||r.codes.some(c=>c.code>=2))invalid.push({job:job.name,reason:'run incomplete'});
  }
 }
 if(rows.some(r=>r.name==='pointer'&&r.code===0)){
   const ptr=read(j(out,'pointer.log'));
   assert.equal(ptr.version,meta.target);assert.equal(ptr.sha256,hash);assert.equal(ptr.cases,32);assert.equal(ptr.passed,32);
   assert.ok(ptr.headless&&ptr.pointerLock==='virtual-v1'&&!ptr.nativeSystemLockTested);
   ancillary.push({id:'pointer',total:ptr.cases,passed:ptr.passed,failed:[],origin:'pointer.log'});
 }
 if(fs.existsSync(ev))for(const name of fs.readdirSync(ev).filter(n=>n.startsWith('R5-'))){
   const dir=j(ev,name);
   for(const sub of fs.readdirSync(dir).filter(n=>n===name||n===name+'-replay')){
     const sd=j(dir,sub),summary=j(sd,'summary.json');if(!fs.existsSync(summary))continue;
     const data=verify(sd);assert.ok(data.environment.headless&&data.environment.pointerLock==='virtual-v1');
     if(data.status==='error'||data.stats.invalid)invalid.push({job:sub,reason:'checker',errors:data.errors,invalid:data.stats.invalid});
     for(const r of data.results){
       if(r.sha256!==hash||r.kind!=='current')continue;
       if(r.errors?.length){invalid.push({job:sub,reason:r.errors});continue}
       if(r.checks?.length)add(sub+'/'+r.suite,r.checks,summary,sub.endsWith('-replay')?'replay':'current');
     }
   }
 }
 const consume=(id,relative,cb)=>{
   const full=j(ev,relative);if(!fs.existsSync(full))return;
   const d=read(full);if(d.errors?.length)invalid.push({job:id,reason:d.errors});
   if(!cb)assert.equal(d.sha256,hash,id);else if(d.sha256)assert.equal(d.sha256,hash,id);
   const list=cb?cb(d):d.checks;add(id,list,full);
 };
 for(const name of ['title','night','dusk','axle','perf','av'])consume(name,'R5-'+name+'/checks.json');
 consume('night-sun','R5-night/sun.json');
 consume('sweep','R5-sweep/retest.json',d=>{
   assert.equal(d.target,hash);return d.results.map(g=>({id:g.kind,ok:g.initial===g.count&&!g.issues.length}))
    .concat(d.trials.map(t=>({id:t.index+'-'+t.round,ok:!t.trial.hits.length})));
 });
 consume('wolf','R5-wolf/wolf.json');
 consume('wolf-terrain','R5-wolf/terrain.json',d=>[{id:'terrain',ok:!d.fail.length}]);
 for(const k of ['clearance','long'])consume('wolf-'+k,'R5-wolf/'+k+'.json',d=>[{id:k,ok:!d.failures.length}]);
 consume('launch','R5-wolf/extra/banks/launch.json');
 consume('crew','R5-wolf/extra/haul/crew.json',d=>[{id:'crew',ok:!d.summary.failed&&d.summary.frames>0}]);
 consume('steps','R5-wolf/extra/bridge/steps.json',d=>[{id:'steps',ok:!d.failures.length}]);
 const preview=j(ev,'R5-wolf/extra/bridge/preview/report.json');
 if(fs.existsSync(preview)){
   const doc=read(preview);assert.equal(doc.errors.length,0);add('preview',doc.checks,preview,'supplement');
 }
 const extra=j(ev,'R5-extra');
 if(fs.existsSync(extra))for(const n of fs.readdirSync(extra).filter(n=>/^R5-(?!W-).+\.json$/.test(n))){
   const rec=read(j(extra,n));assert.equal(rec.sha256,hash);assert.equal(rec.tree,meta.tree);
   const file=j(out,rec.output);assert.equal(fileSha(file),rec.digest);
   const result=read(file);
   if(rec.total>0){add(n.slice(0,-5),result.checks,file);assert.equal(groups.at(-1).passed,rec.passed)}
 }
 if(fs.existsSync(j(reports,'R5-proof/proof.json'))&&fs.existsSync(j(reports,'R5-meter/meter.json'))){
   add('M7-controls',controls(reports,hash),j(reports,'R5-proof/proof.json'));
 }
 const portable=j(ev,'R5-portable/checks.json');
 if(fs.existsSync(portable)){
   const d=read(portable);assert.equal(d.candidate,hash);assert.equal(d.tree,meta.tree);
   assert.ok(Object.values(d.summary.projects).every(p=>p.pair.matched));
   ancillary.push({id:'M8-transfer',total:3,passed:3,failed:[],origin:'Quality/evidence/R5-portable/checks.json'});
 }
 const nearDoc=j(ev,'R5-near/camera.json');
 let nearChecks=[];
 if(meta.target==='D24R6'&&fs.existsSync(nearDoc)){
   nearChecks=near(read(nearDoc),read(j(__dirname,'../evidence/QF-near/camera.json')));
   add('R6-near',nearChecks,nearDoc);
 }
 const sum=field=>groups.reduce((n,g)=>n+g[field],0);
 return {id:meta.id,target:meta.target,sha256:hash,subset:meta.subset,tree:meta.tree,status:meta.status,groups,replays,ancillary,
   passed:sum('passed'),total:sum('total'),failed:groups.filter(g=>g.failed.length).map(g=>[g.id,g.failed]),invalid,nearChecks};
}
module.exports=(out,readonly)=>{
 const meta=read(j(out,'config.json'));assert.equal(path.basename(out),meta.id);
 if(readonly)assert.deepEqual(files(out),read(j(out,'manifest.json')));
 const summary=JSON.parse(JSON.stringify(compile(out,meta)));
 if(readonly)assert.deepEqual(summary,read(j(out,'checks.json')));
 else{
   fs.copyFileSync(__filename,j(out,'drivers/r6suite-report.cjs'),fs.constants.COPYFILE_EXCL);
   put(j(out,'checks.json'),summary);put(j(out,'manifest.json'),files(out));
 }
 console.log(summary.id,summary.passed+'/'+summary.total,JSON.stringify(summary.failed),JSON.stringify(summary.invalid));
 if(summary.invalid.length||summary.status!=='complete')process.exitCode=2;
 else if(summary.failed.length)process.exitCode=1;
};

