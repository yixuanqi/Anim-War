'use strict';
// Keep the world-space, projection and semantic observations separate.
// A fully executed review with some residual overlap can never claim 'clear'.
const assert=require('node:assert/strict'),path=require('node:path');
const {parseArgs}=require('node:util'),{spawnSync}=require('node:child_process');
const {root,candidate,fileSha,put,batch}=require('../campaign/input.cjs');
const {environment}=require('../core/run.cjs');
const original='52727a153dce223566571fec5105c4737ae73cc227b66c6ee56353f2761a89c5';
function sealed(){
  const manifest=require('./frozen.json');
  for(const [f,digest] of Object.entries(manifest))
    assert.equal(fileSha(path.resolve(__dirname,f)),digest,'changed measurement or holdout '+f);
  require('../v23/scan.cjs').verify();
}
function main(){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{
    control:{type:'boolean'},report:{type:'boolean'},strict:{type:'boolean'}
  }});
  assert.equal(positionals.length,1);
  const arg=positionals[0],file=candidate(arg),sha=fileSha(file);
  const out=values.report?batch('checkscene'):null;
  const report={version:'2.4',sha,control:!!values.control,driver:fileSha(__filename),out,
    runs:{},status:'incomplete',exitCode:2};
  try{
    sealed();
    const {env}=environment();
    if(values.control)assert.equal(sha,original,'expected R8.2 control');
    function run(key,script,options=[]){
      const cmd=[path.resolve(__dirname,script),arg,...options];
      if(out)cmd.push('--report');
      const p=spawnSync(process.execPath,cmd,{env,cwd:root,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});
      if(p.error)throw p.error;
      if(p.status!==0&&p.status!==1)throw Error(key+' failed: '+(p.stderr||p.stdout).slice(-1000));
      const r=JSON.parse(p.stdout.trim().split(/\r?\n/).at(-1));
      assert.equal(r.sha,sha);assert.equal(fileSha(file),sha);
      if(r.exitCode!==undefined)assert.equal(r.exitCode,p.status);
      report.runs[key]={exit:p.status,out:r.out??null,source:fileSha(cmd[0])};
      if(out)put(out,key+'.json',JSON.stringify(r,null,2));
      return r;
    }
    const fabric=run('fabric','fabric-scan.cjs');
    const scene=run('scene','scene-scan.cjs',values.control?['--control']:[]);
    const previous=run('previous','../v23/scan.cjs');
    const slope=run('slope','../../Quality/qa/r82-slope.cjs');
    const motion=run('motion','motion-scan.cjs');
    report.cover={status:fabric.status,frames:fabric.frames};
    report.scene={frames:scene.frames,summary:scene.summary,first:scene.firstFailure,reverse:scene.reverse};
    report.body={samples:previous.mesh.frames,gait:previous.gait.map(g=>g.issues),sight:previous.sight.risks};
    report.slope=slope.summary;
    report.motion={difference:motion.difference,lateral:motion.lateral,stride:motion.stride};
    assert.equal(slope.frames,114);assert.equal(slope.summary.pairs,6156);
    assert.equal(scene.frames,114);assert.equal(scene.reverse.length,2);
    assert.equal(fabric.frames,19);assert.equal(previous.mesh.frames,316);
    if(values.control){
      assert(previous.pass&&fabric.pass);
      assert.equal(slope.risks,31);
      assert(scene.risks>0,'control missed');
    }
    sealed();
    const failed=Object.values(report.runs).some(r=>r.exit!==0);
    report.status=(failed||scene.risks)?'risk':slope.projection==='review'?'review':'clear';
    report.exitCode=failed||(!values.control&&report.status==='risk')||values.strict&&report.status!=='clear'?1:0;
  }catch(e){report.error=String(e.stack||e).slice(0,1100)}
  if(out)put(out,'result.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));process.exitCode=report.exitCode;
}
if(require.main===module)main();
module.exports={original,sealed};
