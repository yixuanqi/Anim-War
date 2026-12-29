'use strict';
// Only mounted at the existing QA hook in the diagnostic browser. Start
// every branch with a new chapter. Use in-game inputs for every transition.
function install(){
  const clean=()=>{if(sxPage||sx.player.hp<=0)throw Error('路线中断 '+sxPage+' '+sx.tick)};
  const press=code=>{inputSX(code);inputSX(code,false)};
  function step(n){
    while(n-->0){
      clean();
      if(sxHold)press('KeyT');
      const before=sx.tick,waiting=!!sxWait;
      stepSX();
      // Age the game's HUD timers even during the unrendered approach.
      hudSX(waiting?SX_STEP/25:SX_STEP);
      if(sx.tick!==before+1)throw Error('时钟中断 '+sx.tick);
    }
  }
  function face(x,z,pitch){
    const p=sx.player;
    lookSX(vAngle(p.view-Math.atan2(x-p.x,z-p.z))/.0045,pitch==null?0:(pitch-p.pitch)/.0045);
  }
  function go(x,z){
    const p=sx.player;
    face(x,z);
    inputSX('KeyW');
    let best=Infinity,stall=0;
    for(let i=0;i<3400&&gapSX(p,{x,z})>.16;i++){
      const r=gapSX(p,{x,z});
      if(r<best-.005){best=r;stall=0}
      else if(++stall>38)throw Error('停在 '+[p.x,p.z,sx.tick]+' 前往 '+[x,z]);
      if(i%6===0)face(x,z);
      step(1);
    }
    inputSX('KeyW',false);
    clean();
    if(gapSX(p,{x,z})>.18)throw Error('未到目标');
  }
  function stand(){
    const p=sx.player;
    if(p.stance!==0){press(p.stance===2?'KeyZ':'KeyC');step(25)}
  }
  function low(){if(sx.player.stance!==2){press('KeyZ');step(25)}}
  const via=points=>points.forEach(([x,z])=>go(x,z));
  const ford=[[-49,-29],[-49,-40.55],[-44,-40.55],[-44,-51.55],[-49,-51.55],[-49,-62]];
  const fork=[[-49,-65.5],[-43,-68],[-40,-72],[-30,-71.7],[-13,-69],[0,-71.6],[2,-74]];
  const round=n=>+n.toFixed(4);
  function state(){
    const p=sx.player,w=sx.river;
    const label=s=>document.querySelector(s)?.innerText||'';
    return {tick:sx.tick,time:timeSX(),x:round(p.x),z:round(p.z),layer:p.layer,side:w.side,
      wet:w.wet,inWater:riverWet24(p),cold:round(p.cold),energy:round(p.energy),hp:round(p.hp),
      stance:p.stance,phase:w.phase,finish:w.finish||0,journey:w.journey.map(c=>[c.by,c.to,c.tick]),
      page:sxPage,tip:label('#sxTip'),hint:label('#sxCmd'),status:label('#sxState'),panel:sxPage?sxPanel.innerText:'',
      events:sxLog.filter(e=>['wet24','cross24','bridgeClosed','bridgeHit','bridgeWarn','fork24','retreat24','hurt'].includes(e.type))
        .map(e=>[e.tick,e.type]),valid:validSX(sx)};
  }
  function approach(late){
    stand();via([[6.4,36.4],[-44,36.4],[-44,-17]]);
    if(late){
      low();
      while(sx.tick<19020){
        if(!sxWait)press('KeyT');
        step(Math.min(30,19020-sx.tick));
      }
      if(sxWait)press('KeyT');
      stand();
    }
    via([[-43.7,-25],[-43.67,-30.7]]);
    face(-44,-61,.07);
  }
  function prepare(name){
    if(study24!=='chapter'||window.localStorage.length)throw Error('需要空白正常章');
    sxMute=true;beginSX(freshSX());
    approach(name==='late');
    if(name==='wet'||name==='back'||name==='dry'){
      go(...ford[0]);
      if(name==='wet'){go(-49,-40.1);face(-44,-40.55,.14)}
      if(name==='dry'){face(-44,-29,.14)}
      if(name==='back'){
        via(ford.slice(1));via(fork);
        face(2,-85,-.09);
      }
    }
    step(9);sxRender(0);
    return state();
  }
  function action(tag){
    if(tag==='walk'){inputSX('KeyW');step(210);inputSX('KeyW',false)}
    else if(tag==='still')step(180);
    else if(tag==='inspect')press('KeyF');
    else if(tag==='ford'){via(ford);step(3)}
    else if(tag==='return'){
      if(sxPage==='pause')pressMenu();
      via([...fork].reverse().slice(1));go(...ford.at(-1));via(ford.slice(0,-1).reverse());step(3);
    }else throw Error('未知测试');
    sxRender(0);
    return state();
  }
  function pressMenu(){sxPanel.querySelector('[data-page=back]').click()}
  window.caseM7={prepare,state,action,tape:()=>sxTape};
}
module.exports={install};
