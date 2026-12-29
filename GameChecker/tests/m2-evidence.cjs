'use strict';
// Independently inspect the new streams: verify on/off correspondence and
// re-evaluate a known hand discontinuity on a detached copy of a real trace.
const {read,slug,verify,evidencePath}=require('../core/model.cjs');
const {scenes,judge}=require('../adapters/animwar-m2/vault.cjs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=label=>path.resolve(__dirname,'../reports',slug(label));
const dir=root(process.argv[2]||'M2'), data=verify(dir);
assert.equal(data.adapter,'animwar-m2');
assert.equal(data.mode,'run');
const copy=process.argv[3]?root(process.argv[3]):null;
if(copy){
  const rerun=verify(copy);
  assert.equal(rerun.mode,'replay');
  assert.equal(rerun.source,data.label);
  assert.equal(rerun.recordings.length,data.recordings.length);
}
let count=0,frames=0,recorded=0;
const trace=new Map();
for (const r of data.results) {
  if (!(r.source==='capture'||r.suite.startsWith('stream-'))) continue;
  const t=read(evidencePath(dir,r.evidence));
  const list=t.observations||t.samples.map(f=>f.state);
  const expected=t.steps||t.scene.steps;
  assert.equal(r.sha256,t.sha256);
  assert.equal(expected,list.length);
  assert.equal(r.checks.find(c=>c.id==='monitor/parity').detail.开关监测一致步数,list.length);
  if (r.source==='capture') {
    recorded+=list.length;
    if(copy)assert.deepEqual(read(evidencePath(copy,r.evidence)),t);
  }
  for(const [i,f] of list.entries()){
    assert.match(f.对照摘要,/^[a-f0-9]{64}$/);
    assert.equal(f.观测摘要,f.对照摘要,t.id+' step '+(i+1));
  }
  trace.set(t.id,list);
  frames+=list.length;
  count++;
}
for(const name of ['window','windowNew','wall','wall-blind','wall-shift','clear','stride','windowEdge','windowLater']){
  for(const version of ['TPS','D1']) assert.ok(trace.has(name+'-'+version));
}
const four=trace.get('four-TPS');
const scene=scenes().find(s=>s.group==='four');
assert.equal(four.length,300);
assert.equal(count,19);
const i=135;
function wrist(sample){
  return judge({state:sample,previous:four[i-1],history:four.slice(0,i),step:i+1,scene,inputs:[],dt:1/30})
    .find(c=>c.id==='wrist/snap');
}
const changed=structuredClone(four[i]);
changed.wrist[0]=[...four[i-1].wrist[0]];
changed.wrist[0][0]+=.4533;
assert.equal(wrist(four[i]).ok,true);
assert.equal(wrist(changed).ok,false);
assert.equal(wrist(four[i]).ok,true);
console.log({count,frames,recorded,replayed:!!copy,originalWrist:wrist(four[i]).score,injected:wrist(changed).score});
