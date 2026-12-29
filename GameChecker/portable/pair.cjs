'use strict';
// v1 verify checks each manifest. This additional gate knows the required
// scene inventory and re-evaluates every rule from the two recorded tapes.
const path=require('node:path'),assert=require('node:assert/strict');
const {home,frozen}=require('./check.cjs');
const {slug,fileSha,verify,read,evidencePath}=require('../core/model.cjs');
const {driverDigest}=require('../core/run.cjs');
const {compareTape,validateInputs}=require('../core/record.cjs');
function pair(adapter,first,second) {
  const tree=frozen();
  const entry=path.join(home,'adapters',slug(adapter),'index.cjs'), plugin=require(entry);
  const driver=driverDigest(entry,plugin);
  const specs=plugin.scenes(path.dirname(home)), prior=new Map(), hashes={}, triggers={};
  assert.ok(specs.some(s=>s.kind==='history') && specs.some(s=>s.kind==='current'));
  for (const [i,label] of [first,second].entries()) {
    const dir=path.join(home,'reports',slug(label)), data=verify(dir), controls=new Map();
    assert.equal(data.label,label);
    assert.equal(data.adapter,adapter);
    assert.equal(data.driverSha256,driver);
    assert.equal(data.status,'pass');
    assert.equal(data.mode,i?'replay':'run');
    if (i) assert.equal(data.source,first);
    assert.equal(data.recordings.length,specs.length);
    assert.equal(data.results.length,specs.length);
    for (const spec of specs) {
      const id=spec.group+'-'+spec.version;
      const row=data.results.find(r=>r.id==='capture-'+id);
      assert.equal(row?.kind,spec.kind,id);
      const file=evidencePath(dir,row.evidence),tape=read(file);
      const {fps,steps,viewport,seed,fixture}=spec;
      const header={schema:1,id,sha256:fileSha(spec.file),driverSha256:driver,fps,steps,viewport,seed,fixture};
      validateInputs(tape.inputs,steps);
      assert.deepEqual(tape.inputs,spec.inputs);
      assert.deepEqual(row.checks,JSON.parse(JSON.stringify(spec.assess(tape.samples))));
      assert.deepEqual(tape.issues.map(x=>x.id),spec.kind==='history'?spec.expected:[]);
      compareTape({...tape,...header},tape);
      if (controls.has(spec.group)) assert.deepEqual(tape.inputs,controls.get(spec.group));
      controls.set(spec.group,tape.inputs);
      if (!i) {
        prior.set(id,tape);
        hashes[id]=fileSha(file);
        triggers[id]=tape.issues.map(x=>[x.id,x.step]);
      } else {
        compareTape(prior.get(id),tape);
        assert.equal(fileSha(file),hashes[id]);
      }
    }
  }
  assert.equal(prior.size,specs.length);
  const rows=[...prior.values()];
  return {adapter,tree,driver,hashes,triggers,frames:rows.reduce((n,t)=>n+t.steps,0),
    inputs:rows.reduce((n,t)=>n+t.inputs.length,0),matched:true};
}
if (require.main===module) {
  try { console.log(JSON.stringify(pair(...process.argv.slice(2)),null,2)); }
  catch(e) { console.error(e.message);process.exitCode=2; }
}
module.exports={pair};
