let sxDrag=null,sxLast=0,sxAcc=0,sxPadId=null;
function inputSX(code,down=true,record=true){
 if(record)sxTape.push([sx.tick,code,down]);
 if(!down){sxKeys.delete(code);return}
 if(sxKeys.has(code))return;
 sxKeys.add(code);actionSX(code)
}
function lookSX(dx,dy,record=true){
 const k=sxFocus?.00245:.0045-.002*sx.player.aim;
 if(record)sxTape.push([sx.tick,'look',dx,dy]);
 sx.player.view-=dx*k;sx.player.pitch=clamp(sx.player.pitch+dy*k,-.78,1);
}
function beginSX(d){
 resetMotionSX();
 m6Clear();d.m6??=m6Rest();
 sx=d;sxFocus=false;sxStamp=sx.sec;sxTipTime=0;sxTape.length=0;sxLog.length=0;sxAcc=0;sxLast=0;
 dynamicSX(sx);panelSX('');sxRender(.016);
 noteSX(sx.tick?'回到 '+timeSX():SX_GOODS?'布条湿透了。左手使不上劲，肚子也空着。':'水太冷了。爬上干处，先看看院里。',3.4);soundSX('metal')
}
function bindSX(){
 function bind(name,fn){window.addEventListener(name,e=>{
  if(motionReviewSX){
   if(sxPage==='review')return;
   if(e.target?.closest?.('#abPlay')&&(!name.startsWith('key')||['Enter','Space'].includes(e.code)))return
  }
  e.stopImmediatePropagation();fn(e)
 },true)}
 bind('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.code==='F5'||e.code==='F12')return;
  if(e.code==='Tab')return;
  if(motionReviewSX&&e.code==='KeyJ'){if(!e.repeat)document.querySelector('#swap')?.click();e.preventDefault();return}
  if(e.repeat){e.preventDefault();return}
  if(sxPage){
   if(sxPage==='pause'&&['KeyM','Escape','KeyH','KeyI'].includes(e.code)){e.preventDefault();panelSX('');return}
   if(e.code==='Enter'&&e.target.tagName!=='BUTTON')sxPanel.querySelector('button')?.click();
   return
  }
  e.preventDefault();inputSX(e.code,true)
 });
 bind('keyup',e=>{if(!motionReviewSX||e.code!=='KeyJ')inputSX(e.code,false)});
 bind('wheel',e=>{});bind('contextmenu',e=>e.preventDefault());
 bind('pointerdown',e=>{
  const el=e.target.closest('button');
  if(sxPage)return;
  if(el){e.preventDefault();inputSX(el.dataset.act);inputSX(el.dataset.act,false);return}
  if(e.target.closest('#sxPad')){sxPadId=e.pointerId;e.target.setPointerCapture(e.pointerId);return}
  if(e.button===2){sxHold=false;sxFocus=false;sxMouse=true;sx.player.armed=true;sxTape.push([sx.tick,'aim',true])}
  sxDrag={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),travel:0};canvas.setPointerCapture(e.pointerId)
 });
 bind('pointermove',e=>{
  if(sxPage)return;
  if(e.pointerId===sxPadId){
   let b=$('#sxPad').getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,r=Math.max(Math.hypot(x,y),43);
   sxHold=false;sxAxis=[x/r,-y/r];sxTape.push([sx.tick,'axis',...sxAxis]);
   $('#sxPad i').style.transform='translate('+x/r*38+'px,'+y/r*38+'px)';return
  }
  if(sxDrag?.id===e.pointerId){
   let x=e.clientX-sxDrag.x,y=e.clientY-sxDrag.y;
   sxDrag.x=e.clientX;sxDrag.y=e.clientY;sxDrag.travel+=Math.hypot(x,y);lookSX(x,y)
  }
 });
 function up(e){
  if(sxPadId===e.pointerId){sxPadId=null;sxAxis=[0,0];sxTape.push([sx.tick,'axis',0,0]);$('#sxPad i').style.transform='';return}
  if(e.button===2){sxMouse=false;sxTape.push([sx.tick,'aim',false])}
  if(sxDrag?.id===e.pointerId){
   if(!sxPage&&sxDrag.travel<6&&e.button===0&&e.pointerType==='mouse'&&sx.player.aim>.6&&e.type==='pointerup'){inputSX('Space');inputSX('Space',false)}
   sxDrag=null
  }
 }
 bind('pointerup',up);bind('pointercancel',up);
 sxPanel.addEventListener('click',e=>{
  let a=e.target.closest('button')?.dataset.page;if(!a)return;
  audioStartSX();
  if(a==='new')beginSX(freshSX());
  else if(a==='load')beginSX(readSX()?.d||freshSX());
  else if(a==='share'){panelSX('');giveRollSX()}
  else if(a==='mute'){sxMute=!sxMute;panelSX('pause')}
  else{panelSX('');if(a!=='back')actionSX(({drink:'KeyY',press:'KeyR',eat:'KeyG'})[a])}
 });
 bind('blur',e=>{if(e.target!==window)return;if(!sxPage)panelSX('pause');sxDrag=null});
 window.addEventListener('pagehide',()=>{m6Clear();if(!sxPage)saveSX()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!sxPage)panelSX('pause');sxLast=0});
 window.addEventListener('resize',()=>{if(sxPage!=='review'){fit();sxRender(0)}})
}
function frameSX(t){
 let dt=sxLast?clamp((t-sxLast)*.001,0,.2):0;sxLast=t;
 if(!sxPage&&!document.hidden&&!sxHold){
  sxAcc+=dt;
  while(sxAcc>=SX_STEP&&!sxPage&&!sxHold){
   let times=sxWait?25:1;
   for(let j=0;j<times;j++){stepSX();if(!sxWait||sxPage)break}
   sxAcc-=SX_STEP
  }
  if(sxHold)sxAcc=0;
  sxRender(dt);
 }
 requestAnimationFrame(frameSX)
}
/* MOTION REVIEW */
function launchSX(){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;scene.add(sun.target);
 sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-29,right:29,bottom:-29,top:29,near:1,far:110});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00038;sun.shadow.normalBias=.047;hero.traverse(o=>{if(o.isMesh&&o.material!==outline)o.castShadow=true});
 initWardrobe();initGestures();initArmory();combat.weapon=0;quality=1;fit();heavens();buildLandSX();m6SetupArt();m6Cord();batch(stage,world);stage.clear();
 if(!SX_LOOK)$('#sxFocus').remove();sx=freshSX();setupDutySX(sx);dynamicSX(sx);bindSX();panelSX('start');sxRender(.016);
 $('#loading').hidden=true;
 /* SX QA SEAM */
 /* MOTION ENTRY */
 requestAnimationFrame(frameSX)
}
launchSX()
