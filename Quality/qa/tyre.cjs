'use strict';
// AW12. Mirror convoy.cjs' 12 mm absolute support limit on the second vehicle,
// here over all drawn tyre vertices, in the three independent camera samples.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {slug,read,fileSha}=require('../../GameChecker/core/model.cjs');
const dir=path.join(__dirname,'../evidence',slug(process.argv[2]));
const east=read(path.join(dir,'east.json')),ref=read(path.join(__dirname,'../evidence/Q0-east/east.json'));
assert.equal(east.driver,fileSha(path.join(__dirname,'east-depth.cjs')));
assert.equal(east.reference,ref.reference);assert.deepEqual(east.errors,[]);
assert.deepEqual(east.rows.map(s=>[s.seq,s.tick,s.x,s.z,s.input]),ref.rows.map(s=>[s.seq,s.tick,s.x,s.z,s.input]));
const checks=[];
for(const [i,r] of east.rows.slice(-3).entries()){
 assert.equal(r.relay.id,'pass24');assert.equal(r.relay.wheels.length,4);
 assert.deepEqual(r.patient,ref.rows.at(i-3).patient);
 assert.equal(r.image.digest,fileSha(path.join(dir,r.image.file)));
 for(const [n,w] of r.relay.wheels.entries()){
  assert.ok(w.vertices>20);
  checks.push({id:'B'+r.seq+'/wheel'+(n+1),gap:w.gap,logical:w.simulationGap,ok:Math.abs(w.gap)<.012&&Math.abs(w.simulationGap)<.012});
 }
}
assert.equal(checks.length,12);
fs.writeFileSync(path.join(dir,'tyre.json'),JSON.stringify({sha256:east.sha256,driver:fileSha(__filename),checks},null,1),{flag:'wx'});
console.log(checks.filter(t=>t.ok).length,checks.length,checks.slice(0,4));
if(checks.some(c=>!c.ok))process.exitCode=1;
