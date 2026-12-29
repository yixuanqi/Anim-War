'use strict';

function scenes(){
  const key=(step,code,action)=>({step,code,action});
  const tap=(step,code)=>[key(step,code,'down'),key(step,code,'up')];
  function chain(group,title,angle,z,lead,gap,variant,expected,extra={}) {
    const f=lead+3, g=f+gap, exit=g+30;
    return {
      group,title,variant,steps:exit+13,expected,press:[f,g],lead,exit,
      warmup:12,fixture:{x:-25.25,z,yaw:Math.PI/2+angle,view:Math.PI/2+angle,pitch:.1,stance:0,prone:0,crouch:0},
      inputs:[key(1,'KeyW','down'),key(lead+1,'KeyW','up'),...tap(f,'KeyF'),
        ...tap(f+10,'KeyF'),...tap(f+14,'Space'),...tap(g,'KeyF'),
        key(exit,'KeyA','down'),key(exit+11,'KeyA','up')],
      label:i=>i<f?'按 W 接近后窗':i===f?'按 F 翻入':i===f+10?'腾空中再按 F':i===f+14?'腾空中按空格':
        i<g?'翻入 · 等待落地':i===g?'按 F 折返':i<exit?'翻出 · 回到院内':'按 A 侧移并松开',
      ...extra
    };
  }
  const negative=['vault/camera','vault/view','vault/support'];
  const all=[
    chain('window','接近、往返翻窗与脱离',0,0,18,36,'primary',negative),
    chain('windowEdge','偏角与提前折返',.075,.28,17,33,'neighbor',negative),
    chain('windowLater','反向偏角与延后折返',-.085,-.18,19,39,'neighbor',negative),
    // Frozen simultaneous distance, angle, timing and rendering-rate variation.
    chain('windowNew','留出 · 斜向接近',.047,-.21,20,38,'holdout',negative,{substeps:2}),
    // extra.js uses zero-based indices and the default starting posture.
    {group:'four',title:'历史矩阵 · 连续四次 F',variant:'control',fixture:{x:-23.4,z:.1},warmup:0,
      steps:300,press:[3,46,85,129],inputs:[3,46,85,129].flatMap(i=>tap(i,'KeyF')),
      label:i=>'原矩阵第 '+(i-1)+' 帧',expected:[],currentOnly:true}
  ];
  return all.map(c=>({...c,required:['wrist/snap','vault/camera','vault/view','vault/start','vault/count',
     ...(c.lead?['move/approach','move/leave','move/exit','vault/prompt','vault/reentry']:[])]}));
}

// Executed inside the isolated game. Reuse check-tps measurements and the local
// paw coordinates from motion/check.js, not a world-space velocity threshold.
function read(){
  const p=sx.player;
  const sill=solidsSX.find(b=>b.id==='sill');
  if(!sill)throw Error('缺少窗台碰撞体');
  const hands=arms.map(a=>a.paw.getWorldPosition(V()));
  const feet=legs.map(a=>a.foot.getWorldPosition(V()));
  // Match the original checker’s hand-centre target (1.00), not the mesh top.
  const contact=hands.some(v=>Math.abs(v.x-sill.x)<.32 && Math.abs(v.z-sill.z)<1.1 && Math.abs(v.y-1)<.19);
  const a=bodyBlockedSX(p,p.x,p.z);
  return {
    tick:sx.tick,x:p.x,z:p.z,view:p.view,angle:hero.rotation.y,vault:p.vault,lift:p.lift,
    wrist:arms.map(a=>a.paw.position.toArray()),feet:feet.map(v=>v.toArray()),
    contact,split:Math.abs(feet[0].y-feet[1].y),ammo:p.ammo,visible:hero.visible,
    eye:camera.position.toArray(),look:camera.quaternion.toArray(),blocked:a?.id||!!a,
    prompt:document.querySelector('#sxCmd').textContent,
    shots:sxLog.filter(v=>v.type==='pistol').length,
    sillX:sill.x
  };
}
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*180/Math.PI;
function judge({step,state:s,previous:p,inputs,scene,history,dt}){
  const rows=[];
  function check(id,ok,detail,message,score){rows.push({id,ok,detail,message,score});}
  const press=scene.press.includes(step);
  const crossing=s.vault>0,landing=p.vault>0 && !crossing;
  const dot=s.look.reduce((sum,v,i)=>sum+v*p.look[i],0);
  const turn=2*Math.acos(Math.min(1,Math.abs(dot)))*180/Math.PI;
  const travel=dist(s.eye,p.eye);
  const snap=Math.max(...s.wrist.map((v,i)=>dist(v,p.wrist[i])));
  // Same 30 Hz world interval for all samples, even with additional render steps.
  check('wrist/snap',snap<=.245*30*dt,{局部位移:snap},'腕部单步跳变',snap);
  check('vault/camera',turn<16 && travel<.95,{转角:turn,位移:travel},'镜头转角或位移突变',Math.max(turn/16,travel/.95));
  check('vault/view',diff(p.view,s.view)<.1,{变化角:diff(p.view,s.view)},'未转镜时观察方向被改写',diff(p.view,s.view));
  check('vault/resource',s.ammo===p.ammo && s.shots===p.shots,{弹药:s.ammo,开枪次数:s.shots},'越窗期间意外开枪');
  if(press) {
    check('vault/start',!p.vault && crossing && s.vault<.06,{进度:s.vault,提示:p.prompt},'按 F 后未在当步开始越窗');
    if(scene.lead)check('vault/prompt',p.prompt.includes('窗'),p.prompt,'窗边缺少交互提示');
  }
  if(inputs.some(e=>e.code==='KeyF' && e.action==='down') && !press){
    check('vault/reentry',p.vault>0 && s.vault>p.vault,{前:p.vault,后:s.vault},'腾空时重复交互重置进度');
  }
  if(crossing && p.vault)check('vault/progress',s.vault>p.vault,s.vault,'越窗进度停滞');
  // Evaluate contact over the whole active interval, never test foot support while airborne.
  if(landing){
    const run=[];
    for(let i=history.length-1;i>=0 && history[i].vault;i--)run.push(history[i]);
    const n=run.length,contact=run.filter(f=>f.contact).length;
    const split=Math.max(...run.map(f=>f.split));
    check('vault/support',contact>=4 && split>.16,{接触帧:contact,双脚高度差:split},'窗台支撑或跨腿高度不足');
    check('vault/visible',run.filter(f=>f.visible).length>=.9*n,{可见:run.filter(f=>f.visible).length,有效:n},'动作被镜头隐藏');
    check('vault/landing',n>=26&&n<=30&&!s.blocked&&(s.x-s.sillX)*(run.at(-1).x-s.sillX)<0,
      {持续:n,落点:s.x,碰撞:s.blocked},'未落在另一侧的合法位置');
  }
  if(step===scene.steps){
    const frames=[...history,s];
    const done=frames.filter((v,i)=>i>0&&frames[i-1].vault>0&&!v.vault).length;
    check('vault/count',done===scene.press.length && !s.vault,{应完成:scene.press.length,实际:done},'越窗结算次数不符');
  }
  if(step===scene.exit || step===1 && scene.lead) {
    const d=Math.hypot(s.x-p.x,s.z-p.z);
    check(step===1?'move/approach':'move/leave',d>.01&&!s.vault,{位移:d},'移动输入未生效');
  }
  if(scene.exit && step===scene.exit+10) {
    const origin=history[scene.exit-2];
    const d=Math.hypot(s.x-origin.x,s.z-origin.z);
    check('move/exit',d>.35&&!s.blocked,{位移:d,碰撞:s.blocked},'落地后无法脱离窗边');
  }
  return rows;
}
module.exports={scenes,read,judge};
