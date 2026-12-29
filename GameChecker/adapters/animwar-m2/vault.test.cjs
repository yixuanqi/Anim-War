'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {scenes,judge}=require('./vault.cjs');
const {validateInputs}=require('../../core/record.cjs');
const {monitor}=require('../../core/monitor.cjs');

test('the original four F presses map from zero-based to one-based step numbers',()=>{
  for(const s of scenes()) validateInputs(s.inputs,s.steps);
  assert.deepEqual(scenes().find(s=>s.group==='four').press.map(i=>i-1),[2,45,84,128]);
});
test('wrist threshold rejects an equivalent 0.4533 jump in a copy, not the exact boundary',()=>{
  const s={vault:0,ammo:4,shots:0,look:[0,0,0,1],eye:[0,0,0],wrist:[[0,0,0],[0,0,0]],view:0};
  const scene={steps:1,press:[]};
  for(const value of [.245,.4533]){
    const m=monitor({initial:s,scene,rules:[judge]});
    m.push({step:1,dt:1/30,state:{...s,wrist:[[value,0,0],[0,0,0]]}});
    const check=m.finish().find(c=>c.id==='wrist/snap');
    assert.equal(check.ok,value===.245);
    assert.equal(check.step,1);
  }
});
test('a successful landing alone is insufficient and contact does not require planted feet in flight',()=>{
  const scene=scenes()[0];
  const state={vault:0,ammo:4,shots:0,look:[0,0,0,1],eye:[0,0,0],wrist:[[0,0,0]],view:1.5,x:-20.76,sillX:-22};
  const run=(count,split,blocked=false)=>{
    const history=Array.from({length:28},(_,i)=>({...state,visible:true,contact:i<count,x:-23.31,vault:.04+i/30,split}));
    return judge({scene,history,step:49,state:{...state,blocked},previous:history.at(-1),inputs:[],dt:1/30})
      .filter(c=>!c.ok).map(c=>c.id);
  };
  assert.deepEqual(run(4,.17),[]);
  assert.deepEqual(run(3,.17),['vault/support']);
  assert.deepEqual(run(10,.16),['vault/support']);
  assert.deepEqual(run(8,.18,true),['vault/landing']);
});
