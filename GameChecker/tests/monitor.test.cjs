'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {monitor,parity}=require('../core/monitor.cjs');
const {supportSpeed,facingError}=require('../core/character.cjs');

test('first, peak and recurrent failures keep distinct frames through idle steps',()=>{
  const counter=monitor({initial:{v:0},scene:{steps:5},historyLimit:2,rules:[
    ({state,history})=>{
      assert.ok(history.length<=2);
      return [{id:'x',ok:state.v<2,score:state.v,message:'too high',detail:state.v}];
    }
  ]});
  const events=[1,2,0,6,1].map((v,i)=>counter.push({step:i+1,state:{v},dt:1/30}));
  assert.equal(events.flat().length,1);
  const [row]=counter.finish(['x']);
  assert.equal(row.step,2);
  assert.equal(row.detail.异常次数,2);
  assert.equal(row.detail.峰值.step,4);
  assert.equal(row.detail.末次异常步,4);
});
test('incomplete, missing, duplicate, out-of-order and non-finite observations abort',()=>{
  const item={id:'foo',ok:true};
  const run=rules=>monitor({initial:{},scene:{steps:1},rules});
  const m=run([()=>[item]]);
  const frame={state:{},step:1,dt:1/30};
  assert.throws(()=>m.finish());
  assert.throws(()=>m.push({...frame,step:2}));
  assert.throws(()=>m.push({...frame,dt:0}));
  assert.throws(()=>run([()=>[item,item]]).push(frame));
  assert.throws(()=>run([()=>[{...item,score:NaN}]]).push(frame));
  m.push(frame);
  assert.throws(()=>m.finish(['other']));
});
test('independent controls reject divergence at the first affected step',()=>{
  const data={hp:10,ammo:4,events:[1,2],collision:false};
  parity(data,structuredClone(data),4);
  for(const change of [{hp:9},{ammo:3},{events:[2,1]},{collision:'wall'}])
    assert.throws(()=>parity(data,{...data,...change},5),/step 5/);
});
test('foot speed ignores swing, air time, alternating feet and aim strafing',()=>{
  const a={x:0,z:0,feet:[{id:-1,support:true,x:0,z:0}]};
  const b={x:1,z:0,feet:[{id:-1,support:true,x:0,z:0.1}],yaw:0,view:0};
  assert.equal(supportSpeed(a,b,.1),1);
  assert.equal(supportSpeed(a,{...b,airborne:true},.1),null);
  assert.equal(supportSpeed(a,{...b,feet:[{id:1,support:true}]},.1),null);
  assert.equal(supportSpeed(a,{...b,feet:[{id:-1,support:false}]},.1),null);
  assert.equal(facingError(a,b),90);
  assert.equal(facingError(a,{...b,aiming:true}),0);
  assert.equal(facingError(a,{...b,airborne:true}),null);
});
