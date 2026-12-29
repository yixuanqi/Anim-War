const sxPanel=$('#sxPage'),sxHud=$('#sxHud'),sxTouch=matchMedia('(pointer:coarse)').matches;
let sxAudio=null,sxEffects=[],sxFlash=0;
const sxVersion='D2.4-R',sxPlaying=new Map();
function muteSoundsSX(){
 for(const [source,gain] of sxPlaying){
  const now=gain.context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(0,now);
  try{source.stop(now)}catch{}
 }
 sxPlaying.clear()
}
function audioStartSX(){
 try{sxAudio??=new AudioContext();sxAudio.resume().catch(()=>{})}catch{}
}
function soundSX(kind){
 const a=sxAudio;if(sxMute||!a||sxPage||sxWait&&kind==='step')return;
 function pulse(hz,end,dur,vol,lag=0,n=false){
  let t=a.currentTime+lag,g=a.createGain(),u;
  if(n){
   u=a.createBufferSource();let b=a.createBuffer(1,Math.ceil(a.sampleRate*dur),a.sampleRate),v=b.getChannelData(0);
   for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
   u.buffer=b;let f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=hz;u.connect(f);f.connect(g)
  }else{u=a.createOscillator();u.frequency.setValueAtTime(hz,t);u.frequency.exponentialRampToValueAtTime(end,t+dur);u.connect(g)}
  u.onended=()=>{sxPlaying.delete(u);u.disconnect();g.disconnect()};
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(a.destination);u.start(t);u.stop(t+dur+.01);
  sxPlaying.set(u,g)
 }
 if(kind==='shot'){pulse(4600,1,.32,.46,0,true);pulse(164,49,.49,.32);pulse(800,1,.53,.17,.11,true)}
 else if(kind==='warn'||kind==='alarm'){pulse(95,52,.37,.19);pulse(81,50,.28,.14,.26)}
 else if(kind==='metal'){pulse(1230,1110,.52,.035);pulse(2330,2310,.25,.02,.16)}
 else if(kind==='far'){pulse(240,1,2,.25,0,true);pulse(75,30,1.35,.08);pulse(320,1,1.1,.12,.39,true)}
 else if(kind==='skirmish'){
  for(const lag of [0,.14,.52,1.35,1.55]){pulse(1150,1,.29,.09,lag,true);pulse(105,46,.38,.045,lag)}
 }
 else if(kind==='strain'){
  for(const lag of [0,.42,1.8,3.65,4.13]){pulse(1780,1,.2,.16,lag,true);pulse(230,88,.43,.046,lag)}
 }
 else if(kind==='splash'){pulse(680,1,.38,.4,0,true);pulse(1890,1,1.45,.27,.42,true);pulse(375,1,1.87,.24,.56,true)}
 else if(kind==='motor')pulse(271,1,3.4,.35,0,true);
 else if(kind==='hammer')for(let i=0;i<3;i++)pulse(460,165,.19,.13,i*.36);
 else pulse(kind==='click'?2200:kind==='rustle'?1800:690,1,.24,kind==='boot'?.25:.078,0,true)
}
function streakSX(a,b,hit,guard=null){
 let l=new T.Line(new T.BufferGeometry().setFromPoints([a,b]),new T.LineBasicMaterial({color:0xffc65b,transparent:true,opacity:.85}));
 scene.add(l);sxEffects.push({l,life:.11,guard,world:sx})
}
function panelSX(which){
 if(which&&which!=='pause')m6Clear();
 sxPage=which;sxFocus=false;sxWait=0;sxHold=false;sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;
 tpsPanelInput(which);
 sxHud.hidden=!!which;sxPanel.hidden=!which;
 if(!which)return;
 let p=sx.player,b=sx.bag,start=which==='start',pause=which==='pause',death=which==='dead';
 const prev=death?historySX():null,rec=readSX(start?undefined:sx.run24);
 if(pause){cancelAidSX();saveSX()}
 sxPanel.className=start?'':'sxPause';
 const title=start?'双溪河的第一夜':pause?'没写完的家书':death?(D24BANK&&p.z< -12?'枪声停在了双溪河':'枪声停在了晒谷院'):which==='end'?'隔着芦苇，听见了河水':'天快黑了';
 const sub=start?(D24BANK?'第 一 章　 /　双 溪 河 两 岸':'第 一 章　 /　晒 谷 院'):pause?'阿穗　 /　随身物品':death?'失 联　 /　'+timeSX():'院 落 试 玩 结 束　 /　'+timeSX();
 const btn=(name,label)=>'<button data-page="'+name+'">'+label+'</button>';
 let txt=start?'翻车后，你在一条断渠里醒了。左臂的布条已经湿透。<br>你记得最后一道口令。<br>「过河，到白石教堂。」':
 pause?'「妈，麦子熟的时候，我想喝你做的胡萝卜汤……」<br>字迹到这里断了。背面是林墨画的教堂。<br>最后的口令　「过河，到白石教堂。」<br>'+sx.story.map(encodeYardSX).join('<br>'):
 death?(D24BANK&&p.z< -12?'水声盖过了脚步。下次过河前，先找好能退回去的地方。':'没能走出敌后的第一座院子。<br>留意是谁先停下了手里的活，再想想下一步往哪走。'):
 (which==='end'?'沿横路走下去，就是双溪河。':'你在谷底熬到了黄昏。')+'<br>河对岸的教堂还很远。这一段到院区为止。<br>手枪还剩 '+p.ammo+' 发　·　'+(b.road?'带着抄下的路单':sx.observedTruck?'记得粮车驶去的方向':'靠自己的记忆认路')+'　·　'+(b.roll?'绷带还在':'用掉了绷带');
 if(pause&&SX_GOODS)txt+='<br><span class="sxInk">'+encodeYardSX(goodsTextSX())+'</span>';
 if((which==='end'||which==='dusk')&&SX_GOODS)txt+='<br>'+encodeYardSX(goodsTextSX());
 const controls=sxTouch?'左摇杆走动，右侧划动转头，点按动作键。<br>等候时再点「等」可停下。':'<b>WASD</b> 移动　<b>鼠标 / 方向键</b> 转头　<b>Shift</b> 跑<br><b>Z</b> 伏下或起身　<b>Q</b> 急卧　<b>C</b> 蹲　<b>F</b> 互动 / 翻窗<br><b>右键 / X</b> 瞄准　<b>左键 / 空格</b> 射击　<b>T</b> 等候快进　<b>M</b> 手记';
 let menu=start?(rec?btn('load','继续 · '+timeSX(rec.d.time)):'')+btn('new',rec?'重新开始':'从断渠醒来　→'):pause?btn('back','继续行动')+btn('mute',sxMute?'打开声音':'静音')+btn('new','重新开始')+(canSpareSX()?btn('share','给绒生留一卷纱布'):''):(which==='end'?btn('back','回去看看'):'')+(rec?btn('load','本局 · 回到 '+timeSX(rec.d.time)):death&&sxOrigin24?btn('load','本局 · 回到起点'):'')+btn('new','从断渠重来')+(prev?btn('history','历史存档 · '+timeSX(prev.time)):'');
 sxPanel.innerHTML='<section><div class="sxOver">'+sub+'</div>'+(start?'<h1>归途</h1>':'')+'<h2>'+title+'</h2><p>'+txt+'</p>'+
 (pause?'<small>生命 '+Math.ceil(p.hp)+' / 76　健康 '+p.health+'　精力 '+Math.ceil(p.energy)+'　'+(p.bleed?'左臂出血':p.bound?'已经包扎':'旧伤暂稳')+'<br>手枪 '+p.ammo+' 发　绷带 '+b.roll+'　水 '+b.water+'　'+(b.coat?'旧外套':'')+(b.food&&!b.ate?'　冷饼':'')+'</small>':'')+
 '<footer>'+menu+'</footer>'+(pause?(sxTouch?'<footer>'+btn('press','压住伤口')+btn('drink','喝水')+btn('eat','吃饼')+'</footer>':'<small><b>B</b> 包扎　<b>R</b> 压住伤口　<b>Y</b> 喝水　<b>G</b> 吃饼　<b>V</b> 收枪</small>'):'')+
 (start||pause?'<small>'+controls+(SX_LOOK?(sxTouch?'　细看 · 再点退出':'<br><b>E</b> 细看 / 收回　 ·　Esc 暂停 · V 拔枪 / 收枪'):'')+'</small>':'')+
 '<aside>'+(sxLoadError||(D24BANK?sxVersion+'　·　西桥暮色':'D2.4-A　·　晒谷院')+'　 /　'+(pause?'安全时自动记录':D24BANK?'过河后仍可自由折返':'本段到院外横路为止'))+'</aside></section>';
 if(D24BANK)riverPanel24(which)
}
function bearing24(dir){
 const angle=Math.abs(dir);
 return angle<.65?'前方':angle>2.68?'身后':(dir>0?'右':'左')+(angle>1.92?'后方':'侧')
}
function hudSX(dt,hintMuzzle){
 const p=sx.player;
 const place=p.z>26?'断渠':p.x< -12&&p.x> -22&&p.z> -4&&p.z<5?'柴房':p.x>14&&p.x<24&&Math.abs(p.z)<4?'过秤房':p.z< -10?'院外横路':p.x> -3&&p.x<9&&p.z>9&&p.z<16?'修车棚':'晒谷院';
 $('#sxTime').innerHTML='<b>'+timeSX()+'</b>'+place;
 $('#sxState b').textContent=['站立','蹲行',p.move>.1?'匍匐':'静伏'][p.stance]+'　'+(p.bleed?'左臂出血':p.bound?'已包扎':'左臂负伤');
 $('#sxState em').style.width=100*p.hp/76+'%';
 $('#sxState small').textContent=p.bleed?(!sx.bag.roll?(sxTouch?'家书 · 压住伤口':'R 压住伤口 · 无绷带'):sxTouch?'包扎 · 家书内可按压':'B 包扎　R 压住伤口'):p.energy<18?'脱力 · 停一停':SX_GOODS&&goodsHudSX()?goodsHudSX():p.cold>.64?'湿冷 · 找干处':sxTouch?'轻触家书查看状态':SX_LOOK?'Z 伏 / 起　E 细看　T 等':'Z 伏 / 起　 Q 急卧　 C 蹲';
 $('#sxAmmo').textContent='手枪　'+p.ammo+' / 0';
 sxTipTime-=dt;
 $('#sxTip').textContent=sxHold?(pursuedSX()?'已被注意 · 移动脱身':dangerSX()?'有人正在搜查 · 移动或按等候恢复':'脚步近了 · 移动或按等候恢复'):sxWait?'等候 25× · '+(sxTouch?'再点等':'T')+' 中断 · 余 '+Math.ceil((sxWait-sx.tick)/90)+' 分':p.wrap?'包扎 '+Math.round(p.wrap*100)+'%　移动取消':p.press?'按压 '+Math.round(p.press*100)+'%':sxTipTime>0?sxTip:'';
 if(SX_LOOK)listenHudSX(p);
 $('#sxListen').classList.toggle('atAim',p.aim>.6);
 // A recoil frame does not predict the next shot. When a new shot
 // becomes available, show only the current obstruction on the sight.
 let blocked=false;
 if(p.aim>.6&&p.armed&&p.ammo&&!p.vault&&!p.cool){
  const ray=firePathSX(camera.position.clone(),camera.getWorldDirection(V()),hintMuzzle||muzzleSX());
  if(ray.near){
   blocked=true;
   if(['一人倒下了','对方负伤了','击中掩体','打空了'].includes($('#sxTip').textContent))$('#sxTip').textContent='';
   $('#sxListen').textContent=sxTipTime>0&&sxTip.includes('枪口受阻')?'':blockedMuzzleSX(ray.hit.id)
  }
 }
 let a=nearActionSX();
 $('#sxCmd').textContent=canSpareSX()?'家书里可以给绒生留一卷纱布':a?(a[0]==='out'&&pursuedSX()?'':(sxTouch?'查看':'F')+'　')+a[1]:p.x< -36.3||p.x>37.3||p.z>43.3?'院区边界 · 沿栅栏找缺口，去院外横路':SX_LOOK?edgeHintSX(p):'';
 let seen=sx.units.filter(localThreatSX).sort((a,b)=>((b.mode==='contact')-(a.mode==='contact'))||(b.heat||0)-(a.heat||0))[0];
 $('#sxSense').textContent=!seen||!(seen.heat>=.14)?'':seen.mode==='contact'?'已暴露　·　切断视线':seen.heat>.55?'正在辨认　!':'有人停了下来';
 if(SX_LOOK&&seen){
  const status=$('#sxSense');
  if(seen.mode==='contact'||seen.mode==='notice'){
   const incoming=vAngle(p.view-Math.atan2(seen.x-p.x,seen.z-p.z));
   const dir=bearing24(incoming);
   status.textContent=dir+(seen.mode==='contact'?'有人看见你 · 切断视线':seen.heat>.55?'有人正在辨认你':'有人起疑');
  }else if(dangerSX()&&!status.textContent){
   status.textContent=sx.units.some(e=>localThreatSX(e)&&e.mode==='search')?'有人在搜索 · 先别久留':'对方仍有疑心';
  }
 }
 if($('#sxSense').textContent&&!p.aim)$('#sxListen').textContent='';
 if(place==='过秤房'&&!p.aim&&p.z<3.2&&!p.wrap&&!p.press){
  const dir=vAngle(p.view-Math.atan2(17.4-p.x,4.5-p.z));
  const toward=bearing24(dir);
  $('#sxListen').textContent=(p.x>19.6?'绕过桌沿 · ':'')+'移门在'+toward+' · '+(m6Job&&!m6Job.npc?'移动可停手':'出门贴墙走')
 }
 if(p.damage>.16&&Number.isFinite(p.struck)){
  const a=vAngle(p.view-p.struck);
  $('#sxSense').textContent=bearing24(a)+'来袭　·　寻找掩护'
 }
 $('#sxRet').hidden=p.aim<.1||!!p.vault||!!p.wrap||!!p.press;$('#sxRet').className=p.aim>.5?'aim':'';
 $('#sxRet').classList.toggle('blocked',blocked);
 $('#sxV').style.boxShadow='inset 0 0 110px rgba('+(p.damage>.01?'174,30,11,'+p.damage:'32,75,93,'+(.09+p.cold*.32))+')';
 if(D24BANK)riverHud24(p);
 if(!m6Job&&a?.[0]==='ledger'&&m6Access('ledger')==='转身朝向桌面'){
  $('#sxCmd').textContent=sxAccessHint&&sxTipTime>0&&sxTip==='转身朝向桌面'?'':'转身朝向桌面'
 }
 // Do not reveal a body intersecting the near plane or steer a sighted shot.
 if(!hero.visible&&!p.aim&&!sxFocus&&!p.vault&&!m6Job&&!sxPage&&
    !$('#sxSense').textContent&&!$('#sxListen').textContent){
  $('#sxListen').textContent='背后有遮挡 · 转动视角或横移'
 }
 // The contextual window prompt can ask players to move closer while
 // the muzzle is already against the wall. Restore it when the sights clear.
 if(p.vault||blocked||(p.aim>.5&&p.cool))$('#sxCmd').textContent=''
}
// Loose provisions do not block a shoulder ray. If the near plane touches
// one, omit just that prop for this draw, preserving aim and interaction.
let sxLensProps;
function renderGoodsSX(){
 if(!sxLensProps){
  sxLensProps=[goodsMeshesSX.rolls.parent,goodsMeshesSX.bottle,coatSX,breadSX].map(node=>({
   node,bounds:new T.Box3().setFromObject(node).expandByScalar(.15),restore:false
  }))
 }
 for(const item of sxLensProps){
  item.restore=item.node.visible&&item.bounds.containsPoint(camera.position);
  if(item.restore)item.node.visible=false
 }
 try{renderer.render(scene,camera)}
 finally{for(const item of sxLensProps)if(item.restore)item.node.visible=true}
}
function sxRender(dt){
 if(useMotionFix)prepareMotionSX(dt);
 const p=sx.player,a=sx.door,c=sx.truck;clock=sx.sec;
 truckSX.visible=c.phase!=='gone';
 if(D24BANK){convoyPose24(truckSX,c);convoyLight24(sx)}
 else{truckSX.position.set(c.x,0,c.z);truckSX.rotation.y=c.yaw||0}
 doorSX.visible=!(a.phase==='aboard'&&c.phase==='gone');
 doorSX.rotation.set(0,(a.tilt||0)+(a.yaw||0),-(a.tilt||0),'YXZ');
 doorSX.position.set(a.x,a.y,a.z).sub(V(0,1.4,0).applyQuaternion(doorSX.quaternion));
 coatSX.visible=!sx.bag.coat;breadSX.visible=!sx.bag.food;
 player.x=p.x;player.z=p.z;player.heading=p.yaw;
 const y=D24BANK?riverFoot24(p):heightSX(p.x,p.z);
 hero.position.set(p.x,y+p.lift,p.z);hero.rotation.y=p.yaw;
 tpsInterpolate(p,dt);
 const gait=tpsLocomotion(p,dt);
 tpsVaultFacing(p,dt);
 const hintMuzzle=poseSX(dt,{...p,...gait,urgency:p.dive/.68,pitch:-p.pitch,carry:p.armed||p.aim>.05,fatigue:1-sm(2,46,p.energy),floor:D24BANK?riverFloor24(p):heightSX});
 tpsFeet(p,dt);
 m6ArtView(sx,m6Job);m6Pose(p,m6Job);
 if(useMotionFix)finishHeroSX(p,m6Job,dt);
 tpsVaultPose(p,dt);
 drawDutySX(sx,dt);if(SX_GOODS)drawGoodsSX();
 for(const e of sxEffects){
  e.life=e.world===sx?e.life-dt:0;
  if(e.life<=0){scene.remove(e.l);e.l.material.dispose();e.l.geometry.dispose();continue}
  // Collision and damage have already resolved from muzzleGuardSX. Only
  // connect the near end of this brief line to the animated barrel.
  if(!e.guard)continue;
  const actor=dutyActorsSX.get(e.guard.id);
  if(!actor?.root.visible||!actor.rifle.visible)continue;
  const m=actor.muzzle(),g=e.l.geometry;
  g.attributes.position.setXYZ(0,m.x,m.y,m.z);
  g.attributes.position.needsUpdate=true;g.computeBoundingSphere()
 }
 sxEffects=sxEffects.filter(e=>e.life>0);
 let dusk=sm(1000,1150,sx.time);
 sun.intensity=.74-.31*dusk;sky.intensity=.56-.14*dusk;sun.color.setRGB(1,.91-dusk*.27,.75-dusk*.28);
 sun.target.position.set(p.x,0,p.z);sun.position.set(p.x-23,36-20*dusk,p.z+18);
 scene.fog.density=.0072+dusk*.005;
 const cover=sxPage==='start';const intro=cover?1:0;
 let yaw=mix(p.view,PI+1.01,intro),pitch=mix(p.pitch-p.recoil*.06+p.dive*.13,-.08,intro);
 const aim=p.aim,pr=p.prone,side=V(-cos(yaw),0,sin(yaw)),dir=V(sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch));
 let anchor=V(hero.position.x,hero.position.y+1.89-.38*p.crouch-.96*pr-.4*p.lift,hero.position.z);
 const lens=tpsLens(p,dt,intro);
 const {dist,h,end}=shoulderArmSX(anchor,dir,side,p,intro,camera.position,lens);
 hero.visible=h.f*dist>mix(2.34,1.67,aim);
 if(SX_LOOK&&!cover&&!aim&&!sxFocus&&h.id==='trunk'&&h.f<.77)avoidTrunkSX(anchor,end,side,dir);
 camera.fov=(portrait?67:48)-lens.sight*13+lens.wide;camera.far=350;camera.updateProjectionMatrix();
 camera.lookAt(camera.position.clone().add(dir));
 if(SX_LOOK){
  lookCameraSX(p,anchor,dir,side,intro,dt);
  if(!cover){
   const retreat=dangerSX()&&Math.abs(p.z)<5&&((p.x>14&&p.x<24)||(p.x< -12&&p.x> -22));
   if(!retreat)m6Camera(p,m6Job,anchor,side,dir);
   else if(!aim&&!sxFocus){
    // Release the interaction close-up, including a search in progress.
    // Never rotate the player's view or alter a sighted shot.
    camera.fov+=8;camera.updateProjectionMatrix()
   }
   pullFromLeavesSX(anchor,dir)
  }
 }
 if(D24BANK&&!cover)bankCamera24(p,anchor,dir,side);
 tpsRecoverCamera(p,dt,anchor,intro);
 // A lifted shoulder can clear the prone body after the first ray was shortened.
 // Judge its depth along the final optical axis, without moving the camera.
 if(!hero.visible&&!cover&&!aim&&!sxFocus&&!m6Job&&!p.vault&&!p.dive&&
    p.layer==='land'&&p.stance===2&&pr>.96){
  const offset=anchor.clone().sub(camera.position);
  const depth=offset.dot(dir),distance=offset.length();
  if(distance>=1.48&&depth>1.10){
   hero.visible=true;
   // Keep the helmet below the sightline when the camera is pressed forward.
   if(distance<2.2){
    camera.fov+=sm(2.2,1.48,distance)*(portrait?6:10);
    camera.updateProjectionMatrix()
   }
  }
 }
 tpsVaultCamera(p,dt,anchor,dir,side);
 for(let fn of moving)fn(clock,dt);
 if(D24BANK)breachView24(sx);
 if(motionObserverSX){
  hero.updateWorldMatrix(true,true);
  for(const a of dutyActorsSX.values())a.root.updateWorldMatrix(true,true);
  motionObserverSX(dt)
 }
 if(SX_GOODS)renderGoodsSX();else renderer.render(scene,camera);
 hudSX(dt,hintMuzzle)
}
