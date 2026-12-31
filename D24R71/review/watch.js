// This lens is never the player's camera. All visible actions come from the
// normal chapter, including position, facing, animation and ambient movement.
const campLens7=new T.PerspectiveCamera(44,1,.075,350);
const reserveIds71=reserve71.map(row=>row[0]);
const campViews7={
 brief:{eye:[-17.5,5.38,14.5],at:[-17.6,1.21,8.14],fov:43,ids:reserveIds71},
 road:{eye:[-38.4,5.72,-6.8],at:[-33.1,1.34,-12.83],fov:51,ids:reserveIds71},
 front:{eye:[-38,6.2,-38.1],at:[-41.5,1.51,-27.4],fov:50,ids:reserveIds71},
 wide: {eye:[-10.2,9.5,21.25],at:[-7.56,1.16,9.95],fov:46,ids:['cook7','medic7','relief7']},
 cook: {eye:[-14.37,2.94,15.21],at:[-12.11,1.21,11.98],fov:48,ids:['cook7']},
 table:{eye:[-5.63,3.08,16.72],at:[-5.71,1.13,12.45],fov:48,ids:['cook7','guard','relief7']},
 medic:{eye:[-6.8,2.98,7.62],at:[-4.16,1.05,4.6],fov:48,ids:['medic7','patient']},
 gate: {eye:[9.94,3.36,8.38],at:[8.45,1.26,3.3],fov:40,ids:['guard','relief7']},
 shed: {eye:[6,3.2,6.55],at:[1.25,1.44,10.25],fov:52,ids:['medic7','patient','man']}
};
const campView7={id:'wide',speed:1,paused:false,last:0,roster:''};
function paintCamp7(){
 const {eye,at,fov}=campViews7[campView7.id],aspect=camera.aspect;
 // Keep the horizontal subject span on a narrow screen. No animated pans
 // or target-following adjustment when a soldier enters or leaves the view.
 campLens7.aspect=aspect;
 campLens7.fov=Math.min(103,Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,1.28/aspect))*360/Math.PI);
 campLens7.position.set(...eye);
 campLens7.lookAt(...at);
 campLens7.updateProjectionMatrix();
 // Centre the shadow frustum on the observed yard, not the distant spawn.
 sun.position.x=at[0]-23;sun.position.z=at[2]+18;sun.target.position.set(at[0],0,at[2]);
 renderer.render(scene,campLens7)
}
function campStatus7(){
 const pad=n=>String(Math.floor(n)).padStart(2,'0');
 const el=$('#campElapsed'),stamp=pad(sx.sec/60)+':'+pad(sx.sec%60);
 if(el.textContent!==stamp)el.textContent=stamp;
 const world=$('#campWorldTime'),clock7=timeSX();
 if(world.textContent!==clock7)world.textContent=clock7;
 const rows=campViews7[campView7.id].ids.map(id=>sx.units.find(e=>e.id===id)).filter(Boolean)
  .map(e=>[e.rank7+' · '+e.name,e.gone?'已离开':e.hp<=0?'倒地':e.mode==='duty'?e.job:({notice:'辨认动静',search:'搜索',contact:'警戒'})[e.mode]||'警戒']);
 const key=JSON.stringify(rows);
 if(campView7.roster!==key){
  const list=$('#campRoster');
  list.replaceChildren();
  for(const [name,job] of rows){
   const title=document.createElement('strong'),desc=document.createElement('span');
   title.textContent=name;desc.textContent=job;
   list.append(title,desc)
  }
  campView7.roster=key
 }
}
function campState7(){
 // Snapshot, never provide live references to the running simulation.
 return JSON.parse(JSON.stringify({
  tick:sx.tick,seconds:sx.sec,clock:timeSX(),camera:campView7.id,
  paused:campView7.paused,speed:campView7.speed,stage:sxPage,player:sx.player,
  camp7:sx.camp7,column:sx.column71,units:sx.units,door:sx.door,truck:sx.truck
 }))
}
function campPause7(hold=true){
 campView7.paused=!!hold;campView7.last=0;
 const button=$('#campToggle');
 button.title=hold?'继续':'暂停';button.setAttribute('aria-label',button.title)
}
function campSpeed7(rate){
 if(rate!==1&&rate!==4)throw RangeError('Choose 1× or 4×');
 campView7.speed=rate;campView7.last=0;$('#campSpeed').textContent=rate+'×'
}
function campCamera7(id,draw=true){
 if(!Object.hasOwn(campViews7,id))throw RangeError('Unknown camp view');
 campView7.id=id;
 for(const button of document.querySelectorAll('#campViews button')){
  button.setAttribute('aria-pressed',button.dataset.eye===id?'true':'false')
 }
 if(draw){paintCamp7();campStatus7()}
}
function campSeek7(seconds){
 if(!Number.isFinite(seconds)||seconds<0||seconds>1800)throw RangeError('Choose 0–1800 seconds');
 const end=Math.round(seconds/SX_STEP);
 campPause7();
 beginSX(freshSX());
 for(let tick=0;tick<end&&!sxPage&&!sxHold;tick++)stepSX();
 if(end)sxRender(0);
 campStatus7();
 return campState7()
}
// Long jumps replay the same fixed steps in short chunks. The observer has
// private in-memory saves, no game bindings and no access to the chapter slots.
async function jumpCamp71(button){
 const overlay=$('#campLoad'),end=Math.round(Number(button.dataset.at)/SX_STEP);
 const controls=document.querySelectorAll('#campWatch button');
 for(const el of controls)el.disabled=true;
 campPause7();overlay.hidden=false;
 try{
  beginSX(freshSX());
  while(sx.tick<end&&!sxHold&&!sxPage){
   const until=Math.min(sx.tick+750,end);
   while(sx.tick<until&&!sxHold&&!sxPage)stepSX();
   if(sx.tick<end){
    overlay.textContent='正在推演驻地动向　'+Math.floor(100*sx.tick/end)+'%';
    await new Promise(resolve=>requestAnimationFrame(resolve))
   }
  }
  campCamera7(button.dataset.jump,false);
  sxRender(0);campStatus7();campPause7(false)
 }finally{
  overlay.hidden=true;
  for(const el of controls)el.disabled=false
 }
}
function campFrame7(now){
 const state=campView7;
 if(!document.hidden&&!state.paused){
  const dt=state.last?Math.min(.2,(now-state.last)*.001)*state.speed:0;
  state.last=now;sxAcc+=dt;
  while(sxAcc>=SX_STEP&&!sxPage&&!sxHold){
   stepSX();sxAcc-=SX_STEP
  }
  if(sxPage||sxHold)campPause7();
  sxRender(dt);campStatus7()
 }
 requestAnimationFrame(campFrame7)
}
function mountCamp7(){
 // Only the observatory buttons are active. Do not install the gameplay
 // keyboard, wheel, pointer or touch controls. The game stays at spawn.
 window.onkeydown=window.onkeyup=window.onblur=null;
 sxMute=true;
 $('#field').setAttribute('aria-label','双溪河驻地实景');
 $('#campToggle').onclick=()=>campPause7(!campView7.paused);
 $('#campSpeed').onclick=()=>campSpeed7(campView7.speed===1?4:1);
 $('#campReset').onclick=()=>{campCamera7('wide',false);campSpeed7(1);campSeek7(0);campPause7(false)};
 for(const button of document.querySelectorAll('#campViews button'))button.onclick=()=>campCamera7(button.dataset.eye);
 for(const button of document.querySelectorAll('#campScenes button')){
  button.title='从开局模拟到第 '+button.dataset.at+' 秒';
  button.onclick=()=>jumpCamp71(button)
 }
 document.addEventListener('visibilitychange',()=>{campView7.last=0});
 window.addEventListener('resize',()=>{fit();paintCamp7()});
 beginSX(sx);campStatus7();
 window.watch7=Object.freeze({
  camera:id=>campCamera7(id),pause:campPause7,speed:campSpeed7,seek:campSeek7,state:campState7
 });
 requestAnimationFrame(campFrame7)
}
