'use strict';
// Recreate the nominal R4 cell of tuck24.cjs including its controlled view reset.
// The old suite's final assertions remain authoritative; this supplies onset.
function run(){
  sxMute=true;
  const d=freshSX(),p=d.player;
  Object.assign(p,{x:20.86,z:1.44,layer:'land',yaw:1.675,view:1.675,prone:0,crouch:1,stance:1});
  for(const u of d.units)u.gone=true;
  beginSX(d);
  if(bodyBlockedSX(p,p.x,p.z))throw Error('桌边起点已在障碍内');
  const frames=[];
  actionSX('KeyZ');inputSX('ArrowRight');
  for(let step=1;step<=62;step++){
    if(step===19)inputSX('ArrowRight',false);
    if(step===31){p.view=0;inputSX('KeyS');}
    stepSX();
    const blocked=bodyBlockedSX(p,p.x,p.z)?.id||'';
    frames.push({step,x:p.x,z:p.z,layer:p.layer,yaw:p.yaw,view:p.view,prone:p.prone,blocked,
      input:step===1?'Z + →':step<=18?'→':step<=30?'松开':step===31?'视角归零 + S':'S',
      stage:step<=18?'趴下并右转':step<=30?'等待姿态稳定':'向后脱离'});
  }
  inputSX('KeyS',false);
  const bad=frames.find(v=>v.blocked),last=frames.at(-1),before=frames[29];
  return {frames,first:bad?.step||null,dist:Math.hypot(last.x-before.x,last.z-before.z)};
}
module.exports={run};
