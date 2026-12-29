'use strict';
const {settledMotion}=require('../../core/character.cjs');
function scenes(){
  return [{group:'stride',variant:'control',title:'后跑 · 支撑相与身体朝向',steps:36,warmup:12,
    fixture:{x:-8,z:12,yaw:Math.PI,view:Math.PI,pitch:.1,stance:0,prone:0,crouch:0},
    inputs:[{step:1,code:'ShiftLeft',action:'down'},{step:1,code:'KeyS',action:'down'},
      {step:31,code:'KeyS',action:'up'},{step:31,code:'ShiftLeft',action:'up'}],
    label:i=>i<=30?'朝镜头冲刺':'松开按键',expected:['locomotion/facing','locomotion/support'],
    required:['locomotion/facing','locomotion/support','locomotion/distance']}];
}
function read(){
  const p=sx.player;
  const feet=legs.map(l=>{
    const pt=l.foot.getWorldPosition(V());
    const height=riverFloor24(p)(pt.x,pt.z);
    const clearance=pt.y-height-soleHeight352(l.foot.rotation.x)*hero.scale.y;
    return {id:l.side,x:pt.x,z:pt.z,clearance,support:Math.abs(clearance)<.025};
  });
  return {x:hero.position.x,z:hero.position.z,yaw:hero.rotation.y,view:p.view,airborne:!!p.vault,aiming:p.aim>.1,feet};
}
const stability=settledMotion({supportLimit:.45,minStable:.2,window:[13,30],angleLimit:8});
function judge(e) {
  const checks=stability(e);
  if(e.step===30){
    const d=Math.hypot(e.state.x-e.scene.fixture.x,e.state.z-e.scene.fixture.z);
    checks.push({id:'locomotion/distance',ok:d>4.8,detail:d,message:'冲刺距离不足'});
  }
  return checks;
}
module.exports={read,scenes,judge};
