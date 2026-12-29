'use strict';
// Fresh game and ordinary input entry point. Do not require board contact:
// updated physics may prevent entry or delay standing until the player is clear.
function run(){
  sxMute=true;
  const cases=[];
  for(const [id,mode,title] of [
    ['sign-rise','both','渡口标牌 · 起身同时前进'],
    ['sign-low','move','渡口标牌 · 保持趴姿前进'],
    ['sign-still','stand','渡口标牌 · 原地起身']
  ]){
    const d=freshSX(),p=d.player;
    Object.assign(p,{x:16,z:-30.95,yaw:Math.PI,view:Math.PI,layer:'land',stance:0,prone:0,crouch:0});
    beginSX(d);
    if(bodyBlockedSX(p,p.x,p.z)||riverLane24(p.x,p.z,p.layer,d.river)!==p.layer)throw Error('标牌起点无效');
    const frames=[];
    for(let step=1;step<=(mode==='both'?140:82);step++){
      const tap=()=>{inputSX('KeyZ');inputSX('KeyZ',false)};
      let input='';
      if(step===1){tap();input='Z'}
      if(step===27&&mode!=='move'){tap();input='Z'}
      if(step===27&&mode!=='stand')inputSX('KeyW');
      if(step===53){if(mode!=='stand')inputSX('KeyW',false);inputSX('KeyS')}
      if(step===83){
        inputSX('KeyS',false);
        if(mode!=='move'){tap();input='Z'}
      }
      if(step===109)inputSX('KeyS');
      if(step>=27&&step<53&&mode!=='stand')input+=(input?' + ':'')+'W';
      if(step>=53&&step<83||step>=109)input='S';
      stepSX();
      if(d.tick!==step)throw Error('标牌试验中断 '+step);
      const stage=step<27?'趴下':step<53?title.split(' · ')[1]:step<83?'直接后退':step<109?'保持低姿':'低姿后退';
      frames.push({step,x:p.x,z:p.z,layer:p.layer,stage,phase:d.river.phase,input,yaw:p.yaw,view:p.view,
        height:floorAtSX(p),wet:riverWet24(p),prone:p.prone,stance:p.stance,
        top:floorAtSX(p)+2.45-.23*p.crouch-1.05*p.prone,blocked:bodyBlockedSX(p,p.x,p.z)?.id||'',
        behind:bodyBlockedSX(p,p.x,p.z+.04)?.id||''});
    }
    inputSX('KeyS',false);
    const first=frames.find(f=>f.blocked),a=frames[51],b=frames[81],end=frames.at(-1);
    const checks=[
      {id:'clearance',ok:!first,step:first?.step||52,message:'姿态切换时身体不得嵌入障碍',
       detail:{最早碰撞:first?.blocked||'',重叠步数:frames.filter(f=>f.blocked).length}},
      {id:'retreat',ok:b.z-a.z>.6&&!b.blocked,step:82,message:'直接后退 30 步应脱离标牌',
       detail:{起点:a.z,终点:b.z,后退距离:b.z-a.z,障碍:b.blocked}},
    ];
    // The low retreat is a recovery test only after being trapped. When the
    // first retreat already succeeded, the crate behind the player is solid.
    if(mode==='both'){
      const dz=end.z-frames[107].z,stuck=b.z-a.z<=.6||!!b.blocked;
      const atCrate=!stuck&&end.behind==='crate'&&end.z>-30.21&&end.z< -30.15;
      checks.push({id:'recovery',ok:(dz>.6||atCrate)&&!end.blocked&&end.prone===1,step:140,
        message:'卡住后可趴下退出，已脱离则应遵守背后货箱边界',
        detail:{需脱困:stuck,后退距离:dz,障碍:end.blocked,后方:end.behind,到达货箱:atCrate}});
    }
    cases.push({id,title,kind:'current',scenario:'sign',phase:'open',policy:'pass',expected:[],frames,checks});
  }
  return {cases};
}
module.exports={run};
