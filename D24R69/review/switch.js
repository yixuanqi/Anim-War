// Mounted only in the offline comparison. Neither chapter nor test sources import this module.
const abHost=window.frameElement,abScene=abHost.dataset.scene;
let abPreparing=true,abHeld=false,abReplay=false,abRunning=false,abTimer=0;
// Only the comparison page has preset starting positions. No enemies or pickups are injected.
const abPlacements={
 board:[16,-30.95,Math.PI,.1,0],
 grove:[38,30.4,3.82,.182,0],
 guard:[7.9,8.7,Math.PI,.11,0],
 yard:[-9.4,12,2.62,.12,0],
 window:[-23.35,0,Math.PI/2,.10,0]
};
function abNew(){
 const d=freshSX(),pos=abPlacements[abScene];
 if(pos){
  const [x,z,yaw,pitch,stance]=pos;
  Object.assign(d.player,{x,z,yaw,view:yaw,pitch,stance,prone:stance===2?1:0,crouch:0})
 }
 beginSX(d);
 if(pos){
  sxTip='';sxTipTime=0;
  sxRender(0);
 }
}
function abHold(value){
 abHeld=value;
 sxLast=0;
 abHost.status(value?sx.tick:null,abReplay)
}
function abSnapshot(){
 if(sxPage==='start')return {menu:true};
 if(sxPage&&sxPage!=='pause')return {refuse:'本局已结束，请先回到游戏或重开。'};
 if(m6Job||sx.player.vault||sx.player.tuck||sxWait)
  return {refuse:'请先结束互动、翻窗或快进，再切换。'};
 if(abReplay)return {replay:sx.tick};
 // Serialize before pagehide. Transfer one live simulation, never a persistent slot.
 return {snapshot:JSON.stringify({state:sx,origin:sxOrigin24,log:sxLog,
  mute:sxMute,focus:sxFocus,lens:focusLensSX,tip:sxTip,ttl:sxTipTime,hold:sxHold,stamp:sxStamp})}
}
function abBind(){
 const wake=()=>{
  if(abHeld){abRunning=false;abReplay=false;abHold(false)}
 };
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='KeyJ'){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat)abHost.swap();
   return
  }
  if(e.repeat&&abHeld){e.preventDefault();e.stopImmediatePropagation();return}
  if(e.code!=='Tab')wake()
 },true);
 window.addEventListener('pointerdown',wake,true);
 // Parent controls call this before replacing the frame, even if the mouse is still locked.
 abHost.collect=abSnapshot;
 abHost.stop=()=>{
  abHeld=true;
  tpsPanelInput('pause');
  sxKeys.clear();sxMouse=sxAim=false;sxAxis=[0,0];
  sxPage='review'; // retiring an iframe must not autosave its last frame
  sxAudio?.close().catch(()=>{})
 }
}
function abReady(){
 const data=abHost.transfer;
 abHost.transfer=null;
 if(data?.snapshot){
  const v=JSON.parse(data.snapshot);
  sxMute=v.mute;
  beginSX(v.state);sxOrigin24=v.origin;
  sxLog.push(...v.log);sxTip=v.tip;sxTipTime=v.ttl;sxStamp=v.stamp;sxHold=v.hold;
  sxFocus=v.focus;focusLensSX=v.lens;
  // Keep the simulated pose but release every continuous input, including toggle aim.
  sxKeys.clear();sxMouse=sxAim=false;sxAxis=[0,0];
  sxRender(0);abHold(true)
 }else if(data?.replay!==undefined||data?.run){
  abNew();abReplay=true;abRunning=!!data.run;
  for(let i=0;i<(data.replay||0);i++)abStep();
  abHold(true)
 }else if(abScene!=='story'&&!data?.menu){
  abNew();abHold(true)
 }
 abPreparing=false
}
// Re-run the recorded Z, Z+W, S sequence at 15 displayed steps per second.
// The simulation stays on its production 1/30 step. No coordinates are forced after the start.
function abStep(){
 const tap=k=>{inputSX(k,true);inputSX(k,false)};
 if(sx.tick===0)tap('KeyZ');
 if(sx.tick===21){tap('KeyZ');inputSX('KeyW',true)}
 if(sx.tick===25){inputSX('KeyW',false);inputSX('KeyS',true)}
 stepSX();
 if(sx.tick===55){inputSX('KeyS',false);abRunning=false}
 sxRender(SX_STEP)
}
function abFrame(t){
 if(!abHeld){frameSX(t);return}
 if(abRunning&&!document.hidden&&t-abTimer>=1000/15){
  abTimer=t;abStep();abHost.status(sx.tick,true)
 }
 requestAnimationFrame(abFrame)
}
