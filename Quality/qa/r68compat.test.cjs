'use strict';
// No browser. Corrupt in-memory copies of measured frames, never game files.
const test=require('node:test'),assert=require('node:assert/strict');
const {inspect,load,score,legacy,refs}=require('./r68compat.cjs');
const data=load(refs.review,'D24R6/dist/river.html');
test('R6.5 keeps the legacy refusal and its original counts',()=>{
  const s=inspect(data);
  assert.deepEqual(s.legacy.totals,{planned:1696,executed:1654,passed:1636,failed:18,unresolved:42});
  assert.equal(s.legacy.certificate,false);
  assert.equal(s.legacy.turnFailures.length,17);
  assert.equal(s.legacy.turnFailures.find(r=>r.id==='ford-open/motion/turn').step,565);
  assert.deepEqual(s.current.totals,{executed:43,passed:43,failed:0});
  assert.deepEqual(s.controls.counts,{injected:3,oldPoseRejected:12,tapes:8});
  assert.equal(s.ok,true);
  assert.deepEqual(s.current.rows.turns.filter(r=>r.hidden.length).map(r=>[r.id,r.hidden]),[['wall',[36,37]]]);
});
test('wrong game digest and extra legacy failures cannot be reclassified',()=>{
  assert.throws(()=>load(refs.review,'D24R/dist/river.html'),/candidate digest/);
  const d=structuredClone(data.ledger);
  d.rows[2].groups.find(g=>g.id.endsWith('/paths')).failed[0].id='rail/boundary/wall';
  assert.throws(()=>legacy({...data,ledger:d}),/ledger/);
});
test('an extra execution error or a dropped group blocks compatibility',()=>{
  const raw=structuredClone(data.raw);
  raw.invalid.push({job:'other',reason:'exit 2'});
  assert.throws(()=>legacy({...data,raw}),/ledger\/invalid/);
  raw.invalid.pop();
  raw.groups.splice(raw.groups.findIndex(x=>x.id==='wolf-long'),1);
  assert.throws(()=>legacy({...data,raw}),/ledger\/groups/);
});
test('only the bound key changes in a synthetic R6.8 guard trace',()=>{
  const d=structuredClone(data.guard),prior=d.key;
  d.key='animwar.shuangxi.d24.r68.banks.chapter.D';
  for(const x of Object.values(d.review.metrics.withinCandidateParity.versions))x.namespace=d.key;
  assert.throws(()=>score.guard(d),/guard\/failed/);
  for(const x of d.review.checks)x.source=x.source.replace(prior,d.key);
  assert.equal(score.guard(d).originalSigned,false);
  d.review.metrics.withinCandidateParity.versions.raw.namespace=prior;
  assert.throws(()=>score.guard(d),/guard\/parity/);
});
const faults=[
  ['turn','turn/body','yaw during one frame',d=>d.look[0].frames[42].r6.yaw+=.01],
  ['turn','turn/model','rotate root',d=>d.look[0].frames[48].r6.orientation[0]+=.01],
  ['turn','turn/optical','one-frame optical drift',d=>d.look[0].frames[47].r6.optical+=.02],
  ['turn','turn/optical','unsolicited pitch',d=>{const r=d.look[0].frames[47].r6;r.pitch+=.04;r.inclination+=.04}],
  ['turn','turn/visible','hero vanishes for one frame',d=>d.look[0].frames[42].r6.visible=false],
  ['turn','turn/horizon','FOV pump',d=>d.look[0].frames[41].r6.fov-=1],
  ['turn','turn/horizon','roll',d=>d.look[0].frames[42].r6.roll[2]+=.02],
  ['turn','turn/world','raw position changed',d=>d.look[0].frames[42].z+=.03],
  ['turn','turn/control','injection is no longer detected',d=>d.cases.at(-1).checks.find(x=>x.id==='boundary/wall').ok=true],
  ['pose','pose/model','one-frame skeleton drift',d=>d.pose[0].frames[70].poseSHA='0'.repeat(64)],
  ['pose','pose/hold','blocked prone',d=>d.pose[0].frames[76].blocked=true],
  ['pose','pose/visible','hidden while prone',d=>d.pose[0].frames[72].visible=false],
  ['pose','pose/stable','post-release drift',d=>d.pose[0].frames[90].view+=.01],
  ['pose','pose/keys','right omitted',d=>d.pose[0].frames[77].keys=[]],
  ['near','near/clear','single clipped frame',d=>d.near[1].ops[20].frames[4].arm.clear=false],
  ['near','near/visible','lost hero during hold',d=>d.near[1].ops[20].frames[12].visible=false],
  ['near','near/idle','arm snaps while idle',d=>{const r=d.near[1].ops[20].frames[12];r.arm.ray=r.lift=.3}],
  ['near','near/subject','torso outside clip',d=>d.near[0].ops[19].state.subject[0]=1.01],
  ['near','near/world','changed frame health',d=>d.near[0].ops[18].frames[0].hp--],
  ['wheel','wheel/ground','12 mm actual gap',d=>d.east.at(-1).relay.wheels[1].gap=.012],
  ['wheel','wheel/ground','12 mm simulation penetration',d=>d.east.at(-1).relay.wheels[1].simulationGap=-.012],
  ['wheel','wheel/subject','patient moved',d=>d.east.at(-2).patient.root.world[1]+=.01],
  ['wheel','wheel/vertices','insufficient geometry',d=>d.east.at(-1).relay.wheels[1].vertices=20],
  ['guard','guard/failed','concealed failure',d=>d.review.checks.find(x=>!x.ok).ok=true],
  ['guard','guard/failed','unexpected failure',d=>d.review.checks.find(x=>x.ok).ok=false],
  ['guard','guard/pose','non-turn world failure',d=>d.world.pose.bad[1]='wall'],
  ['guard','guard/workers','failed worker',d=>d.review.metrics.workers.failed++]
];
for(const [name,gate,title,inject] of faults)test(title,()=>{
  const sample=structuredClone(data[name]);inject(sample);
  assert.throws(()=>score[name](sample),e=>e.message.includes(gate),'must trip '+gate);
});
