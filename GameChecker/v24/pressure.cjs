'use strict';
// Reproduce the supplemental post-freeze experiment without altering any
// question, relative module import or score. All outputs share a new batch.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{parseArgs}=require('node:util');
const {batch,fileSha,put}=require('../campaign/input.cjs');
const {values}=parseArgs({options:{strict:{type:'boolean'}}});
const out=batch('pressure'),dir=path.join(out,'isolated','runs','cases');
const report={out,steps:[],exitCode:2};
function copy(source,target){
  fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);
  assert.equal(fileSha(target),fileSha(source));
}
function run(name,...args){
  const cmd=name+'.mjs';
  copy(path.join(__dirname,'pressure',cmd+'.in'),path.join(dir,cmd));
  const p=spawnSync(process.execPath,[cmd,...args],{cwd:dir,env:process.env,windowsHide:true,encoding:'utf8'});
  report.steps.push({cmd,sha:fileSha(path.join(dir,cmd)),exit:p.status});
  if(p.error)throw p.error;
  assert.equal(p.status,0,(p.stderr||p.stdout).slice(-700));
}
try{
  fs.mkdirSync(dir,{recursive:true});
  run('build','locked');
  const target=path.join(out,'GameChecker','v24');
  fs.mkdirSync(target,{recursive:true});
  for(const m of ['visibility.mjs','fabric.mjs'])copy(path.join(__dirname,m),path.join(target,m));
  run('score','locked','result01');
  run('precision','locked','precision01');
  const score=path.join(dir,'result01','report.json'),audit=path.join(dir,'precision01','audit.json');
  const {vision,fabric,firstFailure,errors,fabricErrors}=JSON.parse(fs.readFileSync(score,'utf8'));
  assert.equal(vision.n,144);assert.equal(fabric.n,32);
  Object.assign(report,{vision,fabric,firstFailure,score:fileSha(score),sensitivity:fileSha(audit)});
  report.exitCode=values.strict&&(errors.length||fabricErrors.length)?1:0;
}catch(e){report.error=String(e.stack||e).slice(0,900)}
put(out,'result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report));process.exitCode=report.exitCode;
