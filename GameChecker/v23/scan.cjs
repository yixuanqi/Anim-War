'use strict';
// Run a single candidate against the sealed detectors. A control run succeeds
// only when the correct historic bytes reproduce both distinct problems.
const path=require('node:path'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {spawnSync}=require('node:child_process');
const {candidate,fileSha,batch,put,root}=require('../campaign/input.cjs');
const gait=require('./gait-scan.cjs'),cover=require('./drape-scan.cjs'),mesh=require('../v22/scan.cjs');
function verify(){
  const frozen=require('./frozen.json');
  for(const [name,hash] of Object.entries(frozen))
    assert.equal(fileSha(path.resolve(__dirname,name)),hash,'changed detector or blind instrument '+name);
}
async function main(){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{control:{type:'boolean'},report:{type:'boolean'}}});
  assert.equal(positionals.length,1);verify();
  const file=candidate(positionals[0]),sha=fileSha(file),out=values.report?batch('animation'):null;
  if(values.control)assert.equal(sha,gait.frozen);
  const report={version:'2.3',sha,control:!!values.control,out,pass:false,exitCode:2};
  try{
    const old=await mesh.scan(file,{photos:false});
    const cloth=await cover.scan(file);
    const balance=await gait.scan(file);
    const cmd=[path.join(__dirname,'sight-scan.cjs'),positionals[0]];
    if(values.control)cmd.push('--control');
    if(out)cmd.push('--report');
    const p=spawnSync(process.execPath,cmd,{cwd:root,env:process.env,encoding:'utf8',windowsHide:true});
    if(p.error)throw p.error;
    assert.ok(p.status===0||p.status===1,p.stderr||p.stdout);
    const vision=JSON.parse(p.stdout);
    assert.ok(!vision.failure&&vision.frames===31&&vision.exitCode===p.status);
    for(const row of [old,cloth,balance,vision])assert.equal(row.sha,sha);
    report.mesh={frames:old.frames.length,counts:old.counts,risks:old.risks,first:old.first};
    report.cover=cloth;
    report.gait=balance.walkers.map(w=>({actor:w.actor,...w.stats,issues:w.issues.length,first:w.issues[0]}));
    report.sight={frames:vision.frames,pairs:vision.pairs,risks:vision.risks,details:vision.out};
    report.pass=old.pass&&!cloth.risk&&balance.pass&&vision.pass;
    if(values.control){
      gait.catchesOriginal(balance);
      assert.ok(!vision.pass&&old.pass&&!cloth.risk);
    }
    verify();
    assert.equal(fileSha(file),sha);
    if(out)for(const [name,data] of Object.entries({mesh:old,gait:balance,sight:vision}))
      put(out,name+'.json',JSON.stringify(data)+'\n');
    report.exitCode=values.control||report.pass?0:1;
  }catch(e){report.error=String(e.stack||e).slice(0,900)}
  if(out)put(out,'result.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));process.exitCode=report.exitCode;
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
module.exports={verify};
