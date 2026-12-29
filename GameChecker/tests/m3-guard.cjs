'use strict';
// No game execution. Verify an archive, or collect the independent verifier's
// certificate and TPS animation checks from an already tested Rise build.
// node GameChecker/tests/m3-guard.cjs [--from M3-guard]
// node GameChecker/tests/m3-guard.cjs <isolated-D24TPS> <new-label> [protect-tag] [animation-tag]
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {sha,fileSha,read,put,slug,summarize,snapshot,verify}=require('../core/model.cjs');
const {render}=require('../core/report.cjs');
const {inspect:inspectAnimation}=require('../adapters/animwar/suites.cjs');
const {inspect:inspectBase}=require('../adapters/animwar-m2/protect.cjs');
const {builds}=require('../adapters/animwar-m3/probe.cjs');
const root=path.resolve(__dirname,'../..'),reports=path.resolve(__dirname,'../reports');
const candidate=builds.Rise[1];
const guardFile='raw/protection.json',animFile='raw/animation.json';
const baselineDir=path.join(reports,'M2/raw');
const baseline=read(path.join(baselineDir,'protection.json'));
const animation=read(path.join(baselineDir,'animation-tps.json'));
assert.equal(fileSha(path.join(baselineDir,'protection.json')),'12a18ecab98b0dee632c0c4d2cb0e6cb52b4ac55c7675b58319a7f15ba5a6457');
assert.equal(fileSha(path.join(baselineDir,'animation-tps.json')),'605cfb8a327c497ad9df5917dc6cfb30c3a59199b2022ee646ae62674c2feda2');
inspectBase(baseline);
const tools={...baseline.dependencies,
  'motion/check-tps.js':animation.checker,
  'qa/tps-check.cjs':'91918ee2a9ff3f8825167c6b388d56156ccaf14699d7a5f026c3bd964b8a82ca'};
const changed='36674f1d3d67ae6e0b37a8b6611e3ccfce9426d672922a5cf9cd16b905af549a';
const normal=text=>text.replace(/\r\n/g,'\n');
function inspect(bundle,anim){
  const {meta,cert}=bundle;
  assert.equal(bundle.schema,1);
  assert.deepEqual(bundle.dependencies,tools);
  assert.equal(bundle.source,changed);
  assert.equal(bundle.dist,candidate);
  assert.equal(meta.sha256,candidate);
  assert.match(meta.label,/^[\w-]+-river$/);
  assert.equal(bundle.fixtureSha256,baseline.fixtureSha256);
  assert.equal(bundle.thresholdOutput,baseline.thresholdOutput);
  assert.equal(bundle.rawArtFailure,baseline.rawArtFailure);
  for(const name of ['summary','verified','fixture','animation'])assert.match(bundle.rawDigests[name],/^[a-f0-9]{64}$/);
  // Keep the candidate records intact. Calculate the expected fields from
  // the frozen baseline, changing only the build identity and run label.
  const expected=structuredClone(baseline.meta);
  expected.label=meta.label;
  expected.sha256=candidate;
  const threshold=expected.results.thresholds.cmd;
  threshold[3]=threshold[3].replace(baseline.meta.sha256,candidate);
  for(const [name,v] of Object.entries(expected.results)){
    const seconds=meta.results[name].seconds;
    assert.ok(Number.isFinite(seconds)&&seconds>=0);
    v.seconds=seconds;
  }
  assert.deepEqual(meta,expected);
  assert.deepEqual(cert,{...baseline.cert,sha256:candidate});
  assert.deepEqual(anim,{...animation,sha256:candidate});
  const common={kind:'current',version:'Rise',sha256:candidate,origin:'independent-certificate'};
  const guard={...common,id:'rise-protection',title:'完整保护 · 独立核验',suite:'protection',
    checkerSha256:tools['qa/protect_check.py'],evidence:guardFile,errors:[],checks:[],
    invocation:'qa/protect.py river + qa/protect_check.py · '+meta.label};
  for(const [id,exit] of Object.entries(cert.executions)){
    assert.equal(exit,0);assert.equal(meta.results[id].exit,0);
    const detail={seconds:meta.results[id].seconds};
    if(id==='suites')detail.nodeChecks=cert.nodeChecks;
    if(id==='matrix')detail.groups=cert.groups;
    if(id==='thresholds')Object.assign(detail,{frames:cert.matrixFrames,assertions:cert.motionAsserts});
    if(id==='inject')detail.detected=cert.detectedFaults;
    if(id==='workers')detail.npc=cert.workers;
    if(id==='parity')detail.samples=cert.withinCandidateParity.matchedSamples;
    guard.checks.push({id,ok:true,detail});
  }
  const motion={...common,id:'rise-animation',title:'Animation Checker · 原始阈值与输入',suite:'animation',
    checkerSha256:anim.checker,evidence:animFile,errors:[],checks:[],exitCode:0,invocation:'node qa/tps-check.cjs dist/river.html'};
  inspectAnimation(motion,anim);
  assert.deepEqual(motion.errors,[]);
  assert.equal(guard.checks.length,28);
  assert.equal(Object.values(cert.nodeChecks).reduce((a,b)=>a+b,0),297);
  assert.equal(motion.checks.length,69);
  return [guard,motion];
}
function collect(cwd,label,tag='m3rise',animationTag='m3-rise'){
  const dir=path.join(cwd,'evidence/protection',slug(tag)+'-river');
  const animPath=path.join(cwd,'evidence/tps',slug(animationTag)+'.json');
  const summary=path.join(dir,'summary.json'),verified=path.join(dir,'verified.json');
  const fixture=path.join(dir,'fixtures.diff');
  const text=file=>fs.readFileSync(file,'utf8');
  for(const [name,digest] of Object.entries(tools)){
    assert.equal(fileSha(path.join(cwd,name)),digest,name);
    assert.equal(fileSha(path.join(root,'D24TPS',name)),digest,name);
  }
  const meta=read(summary),cert=read(verified),anim=read(animPath);
  assert.equal(meta.label,tag+'-river');
  // Don't publish the local path to the Python interpreter.
  meta.results.thresholds.cmd[0]='<python>';
  const bundle={schema:1,dependencies:tools,meta,cert,
    source:fileSha(path.join(cwd,'game/river24.js')),dist:fileSha(path.join(cwd,'dist/river.html')),
    fixtureSha256:sha(normal(text(fixture))),thresholdOutput:text(path.join(dir,'thresholds.log')).trim(),
    rawArtFailure:text(path.join(dir,'raw-art.log')).match(/AssertionError \[ERR_ASSERTION\]: private storage/)?.[0],
    rawDigests:{summary:fileSha(summary),verified:fileSha(verified),fixture:fileSha(fixture),animation:fileSha(animPath)}};
  const results=inspect(bundle,anim);
  const data={schema:1,adapter:'rise-guard',mode:'verify',label,createdAt:fs.statSync(verified).mtime.toISOString(),
    environment:{node:meta.node,browser:'Chrome '+cert.browser},recordings:[],results,errors:[],...summarize(results),
    name:'起身修复候选 · 保护与动作复核',
    caption:'同一隔离构建。28 个正式命令包含 297 条 Node 断言，另有 69 条动作与输入检查。核对 M2 原始阈值、检查清单与实测值。',
    limitations:['这份归档复核本轮已完成的独立实跑。两项原样诊断按约定退出 1，未计入通过数。',
      '保护套件与动作检查有重复覆盖。此处没有重复运行游戏。']};
  const out=path.join(reports,slug(label));
  fs.mkdirSync(out);
  fs.mkdirSync(path.join(out,'raw'));
  put(path.join(out,guardFile),bundle);
  fs.copyFileSync(animPath,path.join(out,animFile),fs.constants.COPYFILE_EXCL);
  put(path.join(out,'summary.json'),data);
  fs.writeFileSync(path.join(out,'report.html'),render(data),{flag:'wx'});
  snapshot(out,[guardFile,animFile,'summary.json','report.html']);
}
function check(label){
  const out=path.join(reports,slug(label)),data=verify(out);
  assert.equal(data.adapter,'rise-guard');assert.equal(data.status,'pass');
  const bundle=read(path.join(out,guardFile)),animPath=path.join(out,animFile);
  assert.equal(fileSha(animPath),bundle.rawDigests.animation);
  assert.deepEqual(data.results,inspect(bundle,read(animPath)));
  console.log(label,'OK',candidate,'28/28 protection, 297 Node assertions, 69/69 animation',fileSha(path.join(out,'manifest.json')));
}
if(require.main===module){
  const [source,label,tag,animationTag]=process.argv.slice(2);
  if(source&&source!=='--from')collect(path.resolve(source),label,tag,animationTag);
  check(label||'M3-guard');
}
module.exports={inspect};
