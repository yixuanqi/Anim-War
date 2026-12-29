'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {inspect,plans}=require('./confirm.cjs');

// Rule-only examples exercise three outcomes without saving browser evidence.
function fixture(plan,blocked,stuck){
  const {wait,enter,back,low,end}=plan;
  return Array.from({length:end+1},(_,step)=>{
    const retry=step>low,retreat=step>enter&&step<=back;
    const hit=blocked&&(stuck?step>enter&&step<low:step===enter);
    return {step,page:'',hud:true,calls:20,layer:'land',x:16,
      z:-30.95+((!stuck&&step>enter)||(stuck&&retry)?1:0),
      yaw:Math.PI,view:Math.PI,prone:step>=low?1:0,stance:step>=low?2:0,crouch:0,
      blocked:hit?'board':'',keys:step>wait&&step<=enter?['KeyW']:retreat||retry?['KeyS']:[]};
  });
}
test('真实按键复核规则区分短时重叠、直接退出与持续无法后退',()=>{
  const [a,b]=plans;
  const early=inspect(a,fixture(a,true,false)),late=inspect(b,fixture(b,true,true));
  assert.deepEqual([early.first.step,early.worst.severity,early.clear,early.immobile,early.ok],[22,1,true,false,false]);
  assert.deepEqual([late.first.step,late.worst.step,late.clear,late.immobile,late.escaped,late.ok],
    [26,b.low-1,false,true,true,false]);
  assert.equal(late.groups.length,1);
  assert.equal(late.groups[0].count,late.worst.severity);
  assert.equal(inspect(a,fixture(a,false,false)).ok,true);
});
test('复核拒绝缺失按键、错误初始位置和未渲染的 HUD',()=>{
  const p=plans[0];
  for(const change of [f=>f[0].z++,f=>f[22].keys=[],f=>f[25].hud=false,f=>f[31].calls=0,
    f=>f[52].step++,f=>f.pop()]){
    const frames=fixture(p,true,false);
    change(frames);
    assert.throws(()=>inspect(p,frames));
  }
});
