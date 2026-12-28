// Standalone, memory-only exercise. All distances are in scene metres.
const ridge41={mode:'C',phase:0,elapsed:0,status:'menu',shots:0,trail:[],crossing:'',firstContact:null,selected:'C',attempts:[],hp:72};
const goal41={x:-34,z:-171}, home41={x:-3,z:-26}, rendezvousRadius415=4;
const variants41={A:'地形试走',B:'守岗与轮换',C:'完整火力',C0:'六人步枪对照'};
const routeLabel41={west:'西林门',road:'公路哨卡',drain:'东侧涵洞'};
function area41(){
 const {x,z}=player;
 if(ridge41.aid?.helped&&gapTo(eastFlag41)<14)return '东侧接应点';
 if(gapTo(goal41)<14)return '蓝白旗营地';
 if(z< -138)return '背坡草地';
 if(z< -111)return x<-27?'林后小道':x>42?'晒场':'北院';
 if(z> -41)return '南坡观察点';
 if(x<-28)return z>-78?'木料坡':'西林门';
 if(x>35)return inDrain35(x,z)?'东侧水沟':'东坡';
 return z>-68?'候车湾':'公路检查站'
}
function t41(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function alive41(){return front31.ai.units.filter(e=>e.present41&&e.hp>0)}
function bootRidge41(){
 const q=new URLSearchParams(typeof location==='undefined'?'':location.search);
 const preset=q.get('mode')||'C';
 ridge41.selected=['A','B','C'].includes(preset)?preset:'C';
 for(let mode of ['A','B','C'])$('#mode41'+mode).onclick=()=>select41(mode);
 ridge41.loadHP=q.get('hp')==='34'?34:72;ridge41.loadPhase=q.get('shift')==='1'?26:0;
 $('#startHP41').onclick=()=>{ridge41.loadHP=ridge41.loadHP===72?34:72;preset41()};
 $('#startTime41').onclick=()=>{ridge41.loadPhase=ridge41.loadPhase===0?26:0;preset41()};
 preset41();
 $('#enter41').onclick=()=>{startRidge41(ridge41.selected,ridge41.loadPhase,ridge41.loadHP);if(pointer351.desktop)takeMouse351()};
 $('#resume41').onclick=hideMap41;
 $('#retry41').onclick=()=>{startRidge41(ridge41.mode,ridge41.phase,ridge41.hp);if(pointer351.desktop)takeMouse351()};
 $('#choose41').onclick=()=>{startRidge41(ridge41.mode,0,72,true)};
 $('#guide').onclick=$('#check41').onclick=$('#bearing41').onclick=showMap41;
 $('#bagButton').onclick=$('#vitals41').onclick=$('#hp41').onclick=()=>{if(!locked())bagMenu(life.bleeding?'bandage':undefined)};
 $('#patch41').onclick=bandage41;
 $('#stopHelp415').onclick=()=>{if(ridge41.status==='play'&&task?.aid41)stopAid41()};
 $('#sound41').onclick=()=>{$('#sound').click();audioLabel41()};
 document.body.classList.add('ridge41');
 startRidge41(ridge41.selected,0,72,true)
}
function preset41(){
 const low=ridge41.loadHP===34,late=ridge41.loadPhase===26;
 put('#startHP41',low?'负伤 · 34 生命':'常规 · 72 生命');
 put('#startTime41',late?'交接前出发':'正常出发');
 $('#startHP41').setAttribute('aria-pressed',String(low));
 $('#startTime41').setAttribute('aria-pressed',String(late))
}
function select41(mode){
 ridge41.selected=mode;
 for(const m of ['A','B','C'])$('#mode41'+m).setAttribute('aria-pressed',String(mode===m));
 put('#detail41',({A:'四名巡逻兵，沿用原有交战距离。',B:'四人分守路口，交接时会离开原位。',C:'六名守军，观察哨与轻机枪加入警戒。'})[mode]||'六人对照')
}
function audioLabel41(){put('#sound41',params.sound?'声音开':'声音关')}
function startRidge41(mode='C',phase=0,hp=72,menu=false){
 if(!variants41[mode])mode='C';
 releasePointer351();releaseInput();endSurvey33();
 if(guideUp)closeGuide();
 panelClose();task=nearSite=routePlan=missionNow=null;rate=1;ending32=null;
 Object.assign(ridge41,{mode,selected:mode,phase,elapsed:0,status:menu?'menu':'play',shots:0,
   hp,warning:newWarning41(),trail:[[home41.x,home41.z]],crossing:'',firstContact:null,lastShift:'',pushTime:0,relay:null,loss:0});
 $('#intro41').hidden=!menu;$('#review41').hidden=true;
 for(const id of ['#message','#story35','#touch35','#notice3','#actionBar','#use','#album35','#hint','#pause351','#master33','#alert31','#impact31','#wound31','#pickup31'])$(id).hidden=true;
 document.body.classList.remove('clean','sniping','looking','glass','trial','busy','armedPlay','reading','ended32');
 document.body.classList.toggle('opening41',menu);document.body.classList.remove('reviewing41');
 $('#fade').style.opacity=0;stamp33=toastTime=saveTicker=hintAge=0;active=!menu;counter=last=clock=0;
 life=freshLife();Object.assign(life,{hp,energy:91,time:14.55,water:80,food:75});
 initWound41(hp);
 life.field31=freshField31();life.field31.bridged=true;
 body34().seed=410;kit34();skills33().compass=true;learn35('order');
 combat.range=false;combat.course.root.visible=false;combat.challenge=null;combat.lastShot=null;
 Object.assign(combat,{notice:0,panelStamp:'',cool:0,elevation:0,glass:false});
 resetGunTimers();restoreAmmo();leaveHoles();loadField31();
 Object.assign(motion,{t:0,low:0,aim:0,armed:0,move:0,run:0,advance:0,p:0});
 reset();Object.assign(player,{...home41,heading:PI,y:floorAt(home41.x,home41.z)});
 hero.position.set(player.x,player.y,player.z);hero.rotation.y=PI;hero.visible=true;combat.cutNear412=false;
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.12;rig.dist=sightDistance();rig.zoom=rig.wanted=1;
 params.carry=!menu;params.crouch=params.run=false;updateToggles();
 for(let a of front31.actors){a.actor.root.visible=false;a.label.hidden=true}
 for(const b of front31.boxes){b.root.visible=false;b.pin.hidden=true}
 initAid41();select41(mode);audioLabel41();
 if(menu)panel='intro41';
 else {active=false;awake();put('#call41','');$('#call41').hidden=true}
 updateToggles();followView(0,true);ridgeHUD41(0)
}
function ridgeTravel41(dt){
 if(ridge41.status!=='play'||panel||dt<=0)return;
 noteContact41();tickWatch414();
 const r=ridge41,pt=r.trail[r.trail.length-1];
 if(Math.hypot(player.x-pt[0],player.z-pt[1])>=1.25)r.trail.push([player.x,player.z]);
 if(!r.firstContact&&front31.ai.units.some(e=>e.hp>0&&e.hot&&e.sees))r.firstContact=r.elapsed;
 if(player.z<-93&&!r.crossing){
  r.crossing=player.x<-25?'west':player.x>36?'drain':'road';
 }
 if(player.z>-89&&r.crossing)r.crossing='';
 if(task?.aid41&&(task.aidHP-life.hp>1||Math.hypot(input.mx,input.mz)>.15))stopAid41();
 if(r.crossing&&r.aid.helped&&gapTo(eastFlag41)<=4){finishRidge41('won','通信员已联络东侧接应','east');return}
 if(r.crossing&&gapTo(goal41)<=rendezvousRadius415){finishRidge41('won','已抵达蓝白旗','west');return}
}
function finishRidge41(result,reason,exit=''){
 const r=ridge41;
 if(r.status!=='play')return;
 r.status=result;
 clearSight();releaseInput();releasePointer351();still();task=null;routePlan=null;
 let units=front31.ai.units.filter(e=>e.present41);
 r.trail.push([player.x,player.z]);
 r.attempts.unshift({mode:r.mode,result,seconds:r.elapsed,hp:Math.max(0,Math.ceil(life.hp)),m:Math.round(life.trek),
 shots:r.shots,kills:units.filter(e=>e.hp<=0).length,enemy:front31.actors.reduce((n,a)=>n+a.shots,0),crossing:r.crossing,aided:r.aid.helped,stashed:r.aid.taken,reason,exit});
 r.attempts.length=Math.min(6,r.attempts.length);
 showMap41(true)
}
// A bandage occupies the hands and feet. Orbit only, without making the
// weapon ready or turning a camera key into a movement/cancel request.
function lookBandage415(){
 return task?.kind==='bandage'&&ridge41.status==='play'&&!panel&&!guideUp&&!dressing&&!indoors()&&!isDead32()
}
function keyRidge41(e){
 const k=e.code,r=ridge41;
 if(panel==='intro41'){
  if(['KeyA','KeyB','KeyC'].includes(k))select41(k.slice(-1));
  if(k==='Enter'||k==='Space'){$('#enter41').click();e.preventDefault()}
  return true
 }
 if(panel==='review41'){
  if(k==='Escape'||k==='KeyM'||k==='Enter'||k==='Space'){
   e.preventDefault();if(r.status==='play')hideMap41();else if(k==='Escape')$('#choose41').click();else if(k!=='KeyM')$('#retry41').click()
  }return true
 }
 if(panel==='bag'&&k==='KeyB'&&getQty('bandage')){
  e.preventDefault();panelClose();bandage41();return true
 }
 if(lookBandage415()&&/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/.test(k)&&
    (params.carry||k==='ArrowLeft'||k==='ArrowRight')){
  e.preventDefault();down.add(k);return true
 }
 if(task?.aid41&&k==='KeyF'){e.preventDefault();stopAid41();return true}
 if(task?.aid41&&/^(Arrow|Key[ASDW]|Escape)/.test(k)){stopAid41();if(k==='Escape'){e.preventDefault();return true}}
 if(panel||task)return false;
 if(k==='KeyF'&&focusAid41(12)){e.preventDefault();if(focusAid41(2.8))actAid41();else say('再走近一些',1);return true}
 if(['Escape','KeyM','KeyN','Slash','KeyT','KeyQ'].includes(k)){e.preventDefault();showMap41();return true}
 if(k==='KeyB'){e.preventDefault();bandage41();return true}
 return false
}
function bandage41(){
 if(locked()||ridge41.status!=='play')return;
 if(!getQty('bandage'))return say('绷带已用完',1.5);
 if(life.hp>=hpMax()&&!life.bleeding)return say('暂时不需要包扎',1.5);
 taskStart('bandage',2.25,'使用绷带',null,'bandage',()=>{if(getQty('bandage')){eatOne('bandage');say('包扎完成',1.6)}})
}
function ridgeHUD41(dt){
 tickMaster33(dt);
 flySignals413();
 if(toastTime>0&&(toastTime-=dt)<=0)$('#message').hidden=true;
 $('#actionBar').hidden=!task;
 $('#stopHelp415').hidden=!task?.aid41||pointer351.desktop;
 if(task?.kind==='bandage'){
  const aid=task.aid41,remaining=Math.ceil(Math.max(0,task.seconds-task.t)*10)/10;
  const label=aid?'为通信员包扎':'给自己包扎';
  const cue=aid?(pointer351.desktop?'移动或再按 F 可中断':'中断后退回绷带'):
   (pointer351.desktop?'暂不能移动 · 包扎后重新按键':'包扎时暂不能移动');
  put('#doing',label+' · '+remaining.toFixed(1)+' 秒\n'+cue)
 }
 if(ridge41.status!=='play'||panel)return;
 // A fast move request never stands the player up. Report the rejected
 // input in the existing stance label without displacing incoming fire.
 const fastKey=params.crouch&&(down.has('ShiftLeft')||down.has('ShiftRight'))&&
  (down.has('KeyW')||down.has('KeyA')||down.has('KeyS')||down.has('KeyD')||down.has('ArrowUp'));
 const tryingRun=params.crouch&&!task&&!combat.aim&&!combat.glass&&!panel&&
  (fastKey||Math.hypot(input.mx,input.mz)>.865);
 const inArch=params.crouch&&underArch35(player.x,player.z);
 const stance=inArch?'低涵 · 蹲行':tryingRun?(fastKey?'按 C 站起再跑':'点蹲站起再跑'):
  pointer351.desktop?'蹲行 · C 站起':'蹲行 · 再点蹲';
 const where=$('#location41');
 where.classList.toggle('stand415',tryingRun&&!inArch);
 put('#location41',params.crouch?stance:area41());put('#time41','用时 '+t41(ridge41.elapsed));
 put('#life41',Math.max(0,Math.ceil(life.hp))+'/'+hpMax());
 $('#bar41').style.width=clamp(life.hp/hpMax()*100,0,100)+'%';
 $('#hp41').classList.toggle('bleed41',!!life.bleeding||life.hp<30);
 const info=woundInfo41();
 put('#condition41',info.label);put('#health41','健康 '+Math.round(life.health));
 $('#well41').style.width=clamp(life.health,0,100)+'%';
 put('#energy41',body34().wet>5?'湿衣 '+Math.round(body34().wet)+'%':'精力 '+Math.round(life.energy));
 put('#strain41',info.warning);$('#strain41').hidden=!info.warning;
 drawAid41();
 put('#patch41',(pointer351.desktop&&innerWidth>820?'B　':'')+'绷带 ×'+getQty('bandage'));
 $('#patch41').disabled=!!task||getQty('bandage')<1;
 compass415();
 const nearby=player.z<-44&&player.z>-117&&Math.abs(player.x-6)<43;
 // Prompt from either entrance on approach, never from behind on exit.
 const mouthZ=player.z+93;
 const lowMouth=!params.crouch&&Math.abs(player.x-59)<3.8&&Math.abs(mouthZ)<10&&
  (Math.abs(mouthZ)<3.6||Math.sign(mouthZ)*cos(rig.rot)>.28);
 const aidNote=ridge41.aid.interruptUntil>ridge41.elapsed?'救助中断 · 绷带已收回':'';
 const call=reliefCall413(false)||aidNote||radioCall414()||(lowMouth?(pointer351.desktop?'低涵洞 · 按 C 蹲下通过':'低涵洞 · 点「蹲」通过'):shelfHint413()||reliefCall413(nearby));
 // Local feedback never displaces a call or plays the radio sound.
 const key=call||(ridge41.pushTime>=.75&&!panel&&!task?'走不动了 · 试试侧移':'');
 if(key!==ridge41.lastShift){ridge41.lastShift=key;put('#call41',key);$('#call41').hidden=!key;if(call)gunSfx('in',0)}
}
function exitName415(p){
 return p.exit==='east'?'东旗':p.exit==='west'?'西旗':''
}
function ridgeRecap415(a){
 // Read only the completed attempt and the direction shown at impact.
 // A map preference is neither a destination nor proof of extraction.
 const via=routeLabel41[a.crossing]||'未过哨线';
 const outcome=a.result==='won'&&exitName415(a)?'抵达'+exitName415(a):a.reason;
 const h=ridge41.warning?.lastHurt,side=ridge41.warning?.hurtSide415;
 const wound=h&&side&&h.loss>0?'\n末次中弹 '+t41(h.t)+' · '+side+' −'+h.loss:'';
 return via+' · '+outcome+' · '+(a.aided?'已救助':'未救助')+'通信员'+wound
}
function showMap41(ended=false){
 if(task||panel&&panel!=='review41')return;
 if(ended!==true&&ridge41.status!=='play')return;
 ridge41.pushTime=0;panel='review41';releasePointer351();still();document.body.classList.add('reviewing41');
 $('#review41').hidden=false;const r=ridge41,a=r.attempts[0],play=r.status==='play';
 $('#resume41').hidden=!play;put('#retry41',play?'重新出发':'再走一次');
 put('#status41',play?'行进暂停':r.status==='won'?'穿过封锁线':r.status==='dead'?'倒在了北坡':'被巡逻队俘获');
 put('#modeName41','D1.5 演练 · '+r.mode+'　 /　'+variants41[r.mode]);
 $('#shotKey415').hidden=!play||!pointer351.desktop;
 const rangeWest=Math.ceil(gapTo(goal41))+' m',stock=getQty('bandage');
 const toMan=Math.ceil(gapTo(relayMan41))+' m';
 // Start the second leg at the operator. The dashed flag is still not an exit.
 const toEast=Math.ceil(Math.hypot(relayMan41.x-eastFlag41.x,relayMan41.z-eastFlag41.z))+' m';
 const options=stock?'距通信员 '+toMan+'（救助耗 1 卷），他距东旗 '+toEast:
  !r.aid.taken?'先去晒场取绷带，救助通信员可接通东旗。':'绷带用完，东旗未接通。';
 const plan=r.aid.helped?'东旗已接通。东路临晒场，西路绕西库。就近只比直线距离。':'西旗可接应 '+rangeWest+' · 直线距离 · 绷带 '+stock+' 卷\n'+options;
 $('#result41').dataset.review=play?'map':'end';
 put('#result41',play?plan:ridgeRecap415(a));
 const killed=front31.ai.units.filter(e=>e.present41&&e.hp<=0).length;
 const stats=[['用时',t41(r.elapsed)],['路程',Math.round(life.trek)+' m'],['生命',Math.max(0,Math.ceil(life.hp))],['开枪',r.shots],['击倒',killed],['首次暴露',r.firstContact?t41(r.firstContact):'未暴露']];
 $('#stats41').innerHTML=stats.map(([t,v])=>'<div><small>'+t+'</small><b>'+v+'</b></div>').join('');
 $('#recent41').innerHTML=r.attempts.slice(play?0:1,play?2:3).map(p=>'<div>'+[
  p.mode,routeLabel41[p.crossing]||'南坡',({won:'抵达'+exitName415(p),dead:'倒下',captured:'被俘'})[p.result],t41(p.seconds),p.shots+' 发'
 ].map(value=>'<span>'+value+'</span>').join(' ')+'</div>').join('');
 $('#map41').innerHTML=ridgeMap41();drawRoute414()
}
function hideMap41(){
 if(panel!=='review41'||ridge41.status!=='play')return;
 document.body.classList.remove('reviewing41');$('#review41').hidden=true;releaseInput();panel=null;last=0;
 if(pointer351.desktop)takeMouse351()
}
const drainExit412=[[59,-104.52],[63.4,-104.52]];
function ridgeMap41(){
 const poly=(p,c,w,extra='')=>'<polyline points="'+p.map(([x,z])=>x.toFixed(1)+','+z.toFixed(1)).join(' ')+'" fill="none" stroke="'+c+'" stroke-linejoin="round" stroke-width="'+w+'" '+extra+'/>';
 const rect=(p,c)=>p.map(([x,z,w,d])=>'<rect x="'+(x-w/2)+'" y="'+(z-d/2)+'" width="'+w+'" height="'+d+'" fill="'+c+'"/>').join('');
 let s='<svg viewBox="-96 -198 192 184" aria-label="北坡地形图"><defs><pattern id="grid41" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10V0H10" stroke="#6b8352" stroke-width=".22" opacity=".35"/></pattern></defs><rect x="-96" y="-198" width="192" height="184" fill="url(#grid41)"/>';
 s+=poly([[59,-78.6],[59,-101.4]],'#7bb8c2',3.76);
 for(const p of ridgeLinks41)s+=poly(p,'#ceb686',1.45);
 for(const [k,p] of Object.entries(ridgeRoads41)){
  // The dry shelf stops at z=-103.34. Draw its walkable gap before turning.
  if(k!=='drain'){s+=poly(p,'#d8ae71',k==='road'?5.2:3.1);continue}
  s+=poly(p.slice(0,6),'#d8ae71',3.1);
  s+=poly([[59,-101.4],...drainExit412,...p.slice(7)],'#d8ae71',2.1);
  s+=rect([[61.55,-99.76,1.1,7.17],[56,-93,2,6],[62,-93,2,6]],'#826646')
 }
 s+=rect(ridgeBlock41,'#88775c')+rect(ridgeBags41,'#aa8d5f');
 for(const [x,b] of ridgeFence41)s+=poly([[x,-93],[b,-93]],'#694938',1.2);
 for(const [x,y,t] of [[-36,-136,'西库'],[35,-132,'晒场'],[-72,-85,'林道'],[25,-83,'关卡'],[72,-77,'水沟'],[0,-18,'出发点'],[82,-181,'↑ 北']])s+='<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="6" fill="#304938" font-weight="750" style="paint-order:stroke;stroke:#fbefcf;stroke-width:1.5">'+t+'</text>';
 s+=poly(ridge41.trail,'#fdf4cc',2.6)+poly(ridge41.trail,'#a84b2d',1.4);
 if(ridge41.status==='play')s+=mapNotes414();
 s+=mapAid41()+mapFlags415();
 s+='<g transform="translate('+player.x+' '+player.z+') rotate('+(-rig.rot*180/PI)+')"><circle r="4.7" fill="#1c5046" stroke="#fff4d2" stroke-width=".85"/><path d="M-2 1L0 -3L2 1L0 0Z" fill="#fff7d2"/></g>';
 return s+'</svg>'
}
