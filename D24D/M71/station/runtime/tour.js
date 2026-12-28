const medAngles=[
 ['帐前',[-28.74,5.05,26.29],[-24.132,2.412,13.73],44],
 ['院落',[-10.91,12.06,24.64],[-19.63,2.11,10.2],51],
 ['帐内',[-21.91,2.32,15.05],[-22.21,1.37,10.32],69],
 ['器械',[-21.84,2.41,14.42],[-19.15,1.477,11.81],55],
 ['担架',[-21.96,2.356,14.666],[-24.877,1.11,12.28],57]
];
function medShot(){
 let [name,pos,aim,fov]=medAngles[medCam];
 if(portrait&&medCam===0){pos=[-28.45,5.29,29.91];aim=[-22.116,1.33,15.05];fov=49}
 if(portrait&&medCam===1){pos=[-9.25,15.7,27.63];aim=[-21.86,1.056,11.77];fov=54}
 camera.position.set(...pos);camera.lookAt(...aim);hero.visible=false;camera.fov=portrait?Math.min(96,fov*1.47):fov;camera.updateProjectionMatrix();
 sun.target.position.set(medX,0,medZ);sun.position.set(medX-23,36,medZ+18);
 if($('#medFrame'))$('#medFrame').textContent='0'+(medCam+1)+' / 05　'+name
}
function medFront(){
 sxPanel.className='apHome';
 sxPanel.innerHTML='<div class="apIntro"><div class="apTop"><b>双溪</b> 归途　/　晒谷院 01b</div><h1>野战救护站</h1><p>麦田边多了一顶帐篷。<br>药箱还没上锁，担架上缝着一个名字。</p>'+
 '<div class="apRow"><button data-page="bare">A　原场景</button><button data-page="tent">B　救护站</button></div>'+
 '<div class="apActions"><button data-page="visit">进院走访　→</button><button data-page="new">敌后潜入</button></div>'+
 '<div class="apHint">走访从帐前开始，敌军照常工作，不会攻击。<br>潜入从断渠出发，脚步与翻找声会引起注意。</div>'+
 (readSX()?'<button class="apResume" data-page="load">继续上次潜入</button>':'')+
 '</div><div class="apFilm"><button data-page="prev" aria-label="上一机位">‹</button><span id="medFrame"></span><button aria-label="下一机位" data-page="next">›</button></div>';
 medBtns()
}
function medBtns(){
 for(let b of sxPanel.querySelectorAll('.apRow button'))b.setAttribute('aria-pressed',String((b.dataset.page==='tent')===sx.med.on));
 $('#apSwap').textContent=sx.med.on?'B 救护站　⇄':'A 原场景　⇄';
 $('#apJumps').hidden=!sx.med.visit
}
function medSwitch(on=!sx.med.on){
 if(medJob||sx.player.vault){noteSX('动作结束后可切换');return}
 if(on===sx.med.on)return;
 sx.med.on=on;dynamicSX(sx);
 if(!sxPage&&on&&[sx.player,...sx.units.filter(presentDutySX)].some(p=>transientSX.some(t=>t.id.startsWith('aid_')&&t.b<2.46&&overlapSX(t,p.x,p.z,p.prone>.5?1.18:.505)))){
  sx.med.on=false;dynamicSX(sx);noteSX('会碰到新增物件，请移到空地再切换。');return
 }
 for(let e of sx.units)e.nav=null;
 medBtns();sxRender(.016);if(!sxPage)noteSX(on?'B　救护站已加入':'A　原版晒谷院',1.36)
}
function medJump(d,i){
 const [x,z,deg,pt]=[[0,5.253,180,.064],[-.911,.026,180,.244],[-1.127,.65,-97,.291],[2.021,2.43,154,.226],[6.17,1.938,-107,.023]][i];
 Object.assign(d.player,{x:medX+x,z:medZ+z,yaw:deg*PI/180,view:deg*PI/180,pitch:pt,move:0,prone:0,crouch:0,run:0,dive:0,lift:0,stance:0,wrap:0,press:0,aim:0,armed:false,vault:0,tuck:null});
 sxAxis=[0,0];sxKeys.clear();sxAim=sxFocus=sxMouse=sxHold=false;sxWait=0;sxAct.yaw=d.player.yaw;sxTipTime=0
}
function medGo(i){
 if(sxPage||medJob||!sx.med.visit)return;
 medJump(sx,i);sxRender(.016)
}
function medNew(tour){
 medLast.length=0;medStop();const d=freshSX();d.med=medState(sx.med.on);d.med.visit=tour;
 if(tour)medJump(d,0);
 beginSX(d);medBtns();
 if(tour)noteSX(sx.med.on?(sxTouch?'点「查看」拉开门帘':'按 F 拉开帐帘，进帐检查药箱。'):'原场景 · 切换查看同一地点',2.9)
}
function medHome(){
 let on=sx.med.on;medStop();sxDrag=null;medCam=0;sx=freshSX();sx.med=medState(on);sx.med.flap=1;dynamicSX(sx);panelSX('start');sxRender(.016)
}
function medMenu(a){
 if(a==='bare'||a==='tent')medSwitch(a==='tent');
 else if(a==='prev'||a==='next'){medCam=(medCam+(a==='next'?1:4))%5;sxRender(.014)}
 else if(a==='visit'||a==='new')medNew(a==='visit');
 else if(a==='home')medHome();
 else if(a==='load'){const d=readSX()?.d;if(d){medStop();beginSX(d);medBtns()}}
 else return false;
 return true
}
function medKey(key){
 if(key==='KeyJ'&&(!sxPage||sxPage==='start'))medSwitch();
 else if(sxPage==='start'&&['ArrowLeft','ArrowRight'].includes(key))medMenu(key==='ArrowLeft'?'prev':'next');
 else if(sxPage==='start'&&key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){audioStartSX();medNew(true)}
 else if(!sxPage&&sx.med.visit&&/^Digit[1-5]$/.test(key))medGo(+key.slice(-1)-1);
 else return false;
 return true
}
function medBind(){
 $('#apSwap').onclick=()=>medSwitch();
 $('#apMenu').onclick=()=>sx.med.visit?medHome():panelSX('pause');
 for(let j of document.querySelectorAll('[data-stop]'))j.onclick=()=>medGo(+j.dataset.stop)
}
function medHUD(){
 if(sxPage)return;
 let p=sx.player,m=sx.med,x=p.x-medX,z=p.z-medZ;
 if(m.on&&Math.abs(x)<4.09&&Math.abs(z)<3.21)$('#sxTime').innerHTML='<b>'+timeSX()+'</b>救护站';
 let d=Math.hypot(x,z-3.46),a=vAngle(Math.atan2(-x,3.46-z)-p.view);
 $('#apDir').textContent=m.on?(Math.abs(x)<4.11&&z<3.31&&z>-3.17?(m.visit?'担架　·　药箱　·　煤油灯':'野战救护站'):['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(a/(PI/4))+8)%8]+'　帐门　'+Math.round(d)+' m'):'未放置救护站';
 if(m.visit){
  $('#sxAmmo').textContent='走访　·　不交战';
  $('#sxState small').textContent=sxTouch?'左摇杆移动　右侧转头':'WASD 移动　拖动转头　F 互动　J 对照'
 }
 $('#apProgress').hidden=!medJob;
 if(medJob)$('#apProgress i').style.width=(100*medJob.t/medJob.tl.duration())+'%';
 let stamp=performance.now();medLast.push(stamp);if(medLast.length>45)medLast.shift();
 if(stamp-medPrev>480){
  medPrev=stamp;
  $('#apMeter').textContent=(medLast.length>2?Math.round(1000*(medLast.length-1)/(stamp-medLast[0]))+' fps　':'')+renderer.info.render.calls+' 次绘制'
 }
}
