'use strict';
// Additional R5 observation, independent of the 9 R0 supplementary checks.
// Compare against the first deterministic C9 replay. An alternate branch
// holds still for exactly 45 ticks before playing the same exit.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {fileSha,read,slug}=require('../../GameChecker/core/model.cjs');
const folder=path.resolve(__dirname,'../evidence'),dir=path.join(folder,slug(process.argv[2]));
const base=read(path.join(folder,'QF-near/camera.json')),data=read(path.join(dir,'camera.json'));
const checks=[];
assert.equal(data.driver,fileSha(path.join(__dirname,'near.cjs')));
for(const [i,r] of data.results.entries()){
 const before=base.results[i];
 assert.equal(r.reference,before.reference);assert.deepEqual(r.errors,[]);
 assert.deepEqual(r.ops.map(x=>[x.seq,x.j,x.keys,x.ms,x.state.x,x.state.z,x.state.hp,x.state.camera,x.state.tick,x.state.view,x.state.pitch]),
  before.ops.map(x=>[x.seq,x.j,x.keys,x.ms,x.state.x,x.state.z,x.state.hp,x.state.camera,x.state.tick,x.state.view,x.state.pitch]));
 const last=n=>r.ops.filter(x=>x.seq===n).at(-1).state;
 const at=last(9),hold=r.ops.find(o=>o.seq===10&&o.j===0).frames;
 assert.equal(at.arm.id,'hay');assert.ok(at.distance>1.58&&at.distance<1.60);
 const seen=hold.filter(f=>f.visible).length;
 const overlap=r.ops.flatMap(o=>o.frames).filter(f=>f.overlap).length;
 const ok=at.visible&&last(10).visible&&overlap===0&&(!i||seen===45&&hold.length===45);
 checks.push({id:i?'hay/hold':'hay/exit',ok,at:at.visible,exit:last(10).visible,distance:at.distance,seen,total:hold.length,overlap});
}
console.log(checks);
fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify({sha256:data.chapter,driver:fileSha(__filename),checks},null,2),{flag:'wx'});
if(checks.some(c=>!c.ok))process.exitCode=1;
