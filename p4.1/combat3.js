function note3(text,duration=1.85){
 const e=$('#notice3');e.textContent=text;e.hidden=false;combat.notice=duration
}
function rangePointerStart(e){
 const c=combat;
 c.taps.set(e.pointerId,{button:e.button,distance:0});
 if(c.taps.size>1)for(const info of c.taps.values())info.distance=100;
}
function endTriggerPointer(e){
 const c=combat,t=c.taps?.get(e.pointerId);
 if(!t)return;
 c.taps.delete(e.pointerId);
 if(e.type==='pointerup'&&t.button===0&&t.distance<6&&gunReady()){
  if(Math.hypot(e.clientX-innerWidth/2,e.clientY-innerHeight/2)<26)requestShot();
  else{
   // A tap re-centres the view on the world point, never scores a hit by itself.
   const p=V(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(camera).sub(camera.position).normalize();
   const at=sightTrace3(p,100).p;
   if(tapInDrain412(at,c))return;
   const pivot=shoulder412(sightHeight,rig.rot);
   const dx=at.x-pivot.x,dz=at.z-pivot.z;
   const depth=Math.hypot(dx,dz);
   if(depth>.2){
    rig.targetRot=Math.atan2(-dx,-dz);
    rig.targetPitch=sightPitch(Math.atan2(pivot.y-at.y,depth));
    c.focusDepth=clamp(Math.hypot(depth,pivot.y-at.y),3,70)
   }else{
    rig.targetRot=Math.atan2(-p.x,-p.z);
    rig.targetPitch=sightPitch(-Math.asin(p.y))
   }
  }
 }
}
function panSight(e,dx,dy){
 const c=combat;
 const tap=c.taps.get(e.pointerId);
 if(tap)tap.distance+=Math.hypot(dx,dy);
 const sens=(e.type==='mousemove'||e.pointerType==='mouse'?1.47:1.82)/Math.max(400,Math.min(920,innerHeight))/opticPower()*(c.aim?.72:1);
 rig.targetRot-=dx*sens;rig.targetPitch=sightPitch(rig.targetPitch+dy*sens)
}
function equipOrPack(){
 if(!canArm32())return;
 if(indoors()||locked()||combat.range)return;
 routePlan=null;clearSight();params.carry=!params.carry;awake();updateToggles();remember();
 if(params.carry)rig.targetPitch=sightPitch(rig.targetPitch)
}
function playKey(k){
 const c=combat;
 if(k==='KeyY'&&canYield32()){$('#giveup31').click();return true}
 if(k==='KeyE'&&!combat.range){handleAction();return true}
 if(life.field31?.captive&&['KeyT','KeyG','KeyH','KeyB'].includes(k))return true;
 if(k==='KeyG'){showMap41();return true}
 if(k==='Slash'){howTo3();return true}
 if(c.range&&['KeyI','Tab','KeyE','KeyT','KeyM','KeyV'].includes(k)){
  if(k==='KeyT')cycleLight();
  else if(k!=='KeyE')note3('按 G 返回旅程，继续探索');
  return true
 }
 if(indoors())return false;
 if(k==='KeyV'){equipOrPack();return true}
 if(/^Digit[123]$/.test(k)){selectGun(+k[5]-1);return true}
 if(!gunReady())return false;
 if(k==='KeyR')loadGun();
 else if(k==='KeyX')setAim(!c.aim);
 else if(k==='Space')requestShot();
 else if(k==='Escape'&&c.aim)setAim(false);
 else if(k==='Enter'&&c.range)challenge3();
 else if(k==='KeyF'&&c.range)resetLine(false);
 else if(k==='KeyE'&&!c.range){equipOrPack();handleAction()}
 else return false;
 return true
}
function cycleLight(){
 const h=hourOfDay();
 life.time=h<17?18.15:h<20?21.45:h>20?6.5:14.68;
 if(h<9)life.time=14.68;
 note3(dayPart(life.time)+'　'+timeStr(life.time))
}
function registerRound(id,ring,correct){
 const c=combat,s=c.stats;
 s.count++;
 if(ring){
  s.hits++;s.sum+=ring;if(ring===10)s.ten++;
  s.targets|=1<<id
 }
 if(c.challenge){
  const a=c.challenge;
  a.seq.push(correct?ring:0);a.sum+=correct?ring:0;
  if(a.seq.length>=10){
   a.done=true;a.rest=1.12;
   a.record=a.sum>c.best;c.best=Math.max(c.best,a.sum);
   try{localStorage.setItem(practiceKey,JSON.stringify({best:c.best}))}catch{c.bestSaved=false}
  }
 }
}
function newChallenge(){
 const c=combat;
 if(panel)panelClose();
 resetLine(true);
 c.challenge={order:[2,0,1,3,4,0,2,4,1,3],seq:[],sum:0,done:false};
 gunSfx('start',c.weapon);note3('瞄准金色标记的靶子，每次开枪计一发',2.6)
}
function freeRange(){
 if(panel)panelClose();combat.challenge=null;resetLine(true);
}
function challenge3(){
 if(!combat.range)return;
 clearSight();
 if(combat.challenge){
  sheet('pause3','十发挑战','clock','已射击 '+combat.challenge.seq.length+' 发　·　共 '+combat.challenge.sum+' 环',
  '<p class="advice">可继续本轮，或重新领取练习弹开始下一轮。</p><footer><button id="free3">自由练习</button><button id="new3">重新开始</button><button id="resume3" class="primary">继续</button></footer>',()=>{
   $('#new3').onclick=newChallenge;$('#free3').onclick=freeRange;$('#resume3').onclick=panelClose
  })
 }else newChallenge()
}
function showResult(){
 const c=combat,a=c.challenge;
 if(!a)return;
 c.challenge=null;clearSight();gunSfx('finish',c.weapon);
 const n=a.seq.filter(Boolean).length;
 sheet('results3',a.record?'新的靶场纪录':'十发成绩单','chest','本机最佳 '+c.best+' 环'+(c.bestSaved?'':'　·　仅本次有效'),
 '<div class="rangetotal"><strong>'+a.sum+'</strong> / 100 环</div><div class="marks3">'+a.seq.map((v,i)=>'<div class="'+(v===10?'perfect':v?'':'miss')+'"><small>'+rangeDistance(a.order[i])+' m</small><b>'+v+'</b></div>').join('')+'</div><p class="advice">命中指定靶 '+n+' 次，打出 '+a.seq.filter(x=>x===10).length+' 个十环。'+(n<10?'脱靶和打错靶均为 0 环。':'')+'</p><footer><button id="free3">自由练习</button><button class="primary" id="next3">再来一轮</button></footer>',()=>{
  $('#free3').onclick=freeRange;$('#next3').onclick=newChallenge
 })
}
function rangeDistance(i){const p=combat.course.targets[i].center;return Math.round(Math.hypot(p.x,p.z-16))}
function syncRangeHud(){
 const c=combat,pins=$('#scorePins');
 // Detach the practice labels when leaving, including a paused challenge.
 pins.hidden=!c.range;
 pins.replaceChildren(...(c.range?c.pins:[]));
 $('#chase3').hidden=true;
 $('#roundText').hidden=!c.range;
 $('#roundText').textContent='';
 $('#pulseHit').style.opacity=0;
 c.shotTime=0
}
function rangeInfo(){
 const c=combat,s=c.stats;
 sheet('record3','麦田靶场','clock','十发挑战最佳 '+c.best+' 环',
 '<div class="rangetotal"><strong>'+(s.count?Math.round(100*s.hits/s.count):0)+'%</strong> 命中率</div><p class="advice">射击 '+s.count+' 发　·　命中 '+s.hits+' 发　·　十环 '+s.ten+' 发<br>命中过 '+(s.targets.toString(2).split('1').length-1)+' 种距离的靶子</p><h3>练习时间</h3><p>选择光线，不会影响旅程进度。</p><div class="periods">'+['清晨','午后','晚霞','星夜'].map((l,i)=>'<button id="light'+i+'">'+l+'</button>').join('')+'</div><footer><button id="clear3">重置练习</button><button class="primary" id="go3">继续</button></footer>',()=>{
  [6.5,14.68,18.15,21.45].forEach((h,i)=>$('#light'+i).onclick=()=>{life.time=h;panelClose()});
  $('#clear3').onclick=freeRange;$('#go3').onclick=panelClose;
 })
}
function howTo3(){
 const m=!pointer351.desktop;
 sheet('how3','射击手记','bag','敌后乡村　·　P3.5.3',
 '<p class="advice">'+(m?'拖动画面转动镜头，轻点远处调整视线。把准星移到靶心，点右下角红色按钮射击。':'点击场景接管鼠标，首次点击不会射击。直接移动鼠标转镜，左键射击，按住右键瞄准。滚轮调镜头距离，瞄准时调倍率。按住 Alt 操作界面，Esc 暂停。窗口不支持锁定时按住右键拖动转镜，方向键也可微调。R 换弹，1 / 2 / 3 换枪。')+'</p><p>'+(m?'瞄准时按住「屏息」稳定准星，松开恢复。左手摇杆移动，点「蹲」降低身位。':'WASD 移动，方向键微调准星。C 蹲伏，瞄准时按住 Shift 屏息，F 归位。')+'</p><h3>穿过巡逻线</h3><p>从麦田向北走，穿过风车岭或村道，去双溪桥北岸。灰狼头上的问号代表警觉，红色叹号代表发现了你。蹲进麦田、利用夜色和墙角避开视线。侧面靠近也可能被看见。脚步和枪声会让哨兵转身搜查，蹲行更安静。</p><p>瞄准时，琥珀色叉号标出挡住枪线的位置。横移到叉号消失再射击。敌人举枪时横移，受伤后在背包里用绷带。点击步枪收枪后可以搜寻农舍。</p><h3>囚徒与生死</h3><p>生命低于 30 时，发现你的敌兵会靠近。按 Y 或点「放下武器」投降。开枪或抵抗满 6 秒，敌兵将继续射击。近身停留过久会被俘。重伤失血要及时包扎。生命归零会清空本局存档。</p><p>被俘后，点谷仓里的物品，或靠近按 E。翻窗快但有声，铁片可以安静拆板。出仓后可投石引开看守。沿东门或篱笆缺口离营，摆脱追击 8 秒。装备可日后循地图找回。</p><h3>三种武器</h3>'+gunBook.map((w,i)=>'<div class="gunrow">'+gunImage(i)+'<div><b>'+w.name+'</b>　'+w.tag+'<small>'+w.mag+'×　·　容量 '+w.cap+' 发　·　换弹 '+w.reload+' 秒</small></div></div>').join('')+
 '<h3>风雨行军</h3><p>点时间查看天色，点爱心看体温。按 B 换装，进农舍可搜衣柜、寄存衣物。湿外套先换下，到壁炉边挂起烘干。夜冷穿大衣，雨天穿风衣，跑热了摘下围巾。</p><h3>战地手记 · N</h3><p>按 Q 或点观察，转动镜头。靠近地物停稳后按 E 速写，按 R 辨北。按 M 展开地图，选择图章后在图上落笔。狙击步枪开镜跟踪 20 米外的巡逻兵可以学习狙击。</p><h3>十发挑战</h3><p>依次击中带金色标记的目标，越接近靶心分数越高。每发最高 10 环，打错靶计 0 环。点左上靶标切换时间。</p><h3>旅程</h3><p>靶场与旅程物资独立。旅程中点步枪图标或按 V 收放武器，收枪后可搜寻物品。弹药在农舍储物箱和野外木箱，需在背包里拆盒。</p><footer><button class="primary" id="howClose">知道了</button></footer>',()=>$('#howClose').onclick=panelClose)
}
function gunImage(i){
 return '<svg class="gun3" viewBox="0 0 99 37" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><g stroke="#472e23" stroke-width="2.3">'+(i===0?
 '<path d="M26 7h48v9H56l-4 5H40l-4 13H22l6-19z" fill="#5c5c57"/><path d="M31 17h10l-6 15H24Z" fill="#b56a38"/><path d="M28 10h43" stroke="#b1b4a1"/><path d="M34 6v4m4-4v4m32-7v4M41 16v6h10l2-6"/>':
 '<path d="M30 13h63v5H41l-4 9h-5v-7H19Z" fill="#6b6861"/><path d="M5 19 26 15h9l4 2h31l-5 5-23 1H25L7 31Z" fill="'+(i===2?'#9c5c30':'#c37a41')+'"/><path d="M36 13h20v7H36zm10 8 1 7h7l-1-7M85 13v-3" fill="#797668"/><path d="M10 22l13-3" stroke="#ffd189"/>'+(i===2?'<path d="M39 3h8v2h14V3h8v8h-8V9H47v2h-8Z" fill="#494a42"/><path d="M49 9v5m8-5v5"/><path d="M66 5v4" stroke="#66c9c4"/>':''))
 +'</g></svg>'
}
function initCombat(){
 const c=combat;
 c.course=createRangeProps();c.course.root.visible=false;c.taps=new Map();
 c.pins=[];c.slots=[];c.stats=freshStats();
 try{c.best=clamp(Number(JSON.parse(localStorage.getItem(practiceKey))?.best)||0,0,100)}catch{}
 for(let i=0;i<3;i++){
  const w=gunBook[i],button=document.createElement('button');
  button.innerHTML='<kbd>'+(i+1)+'</kbd>'+gunImage(i)+'<span>'+w.name+'</span><b></b><div></div>';
  button.title=w.name+' · '+(i+1);button.setAttribute('aria-label',w.name);
  button.onclick=()=>selectGun(i);$('#weapons3').append(button);
  c.slots.push({button,rounds:button.querySelector('b'),bar:button.querySelector('div')});
  fieldIllustrations[boxIds[i]]='<path d="M5 14h38v24H5Z" fill="#839147"/><path d="M8 11h32v8H8Z" fill="#b3b660"/><path fill="#ffdb7a" d="M15 22h18v12H15z"/><path d="M19 25v6m5-6v6m5-6v6"/>'
 }
 c.course.targets.forEach((t,i)=>{
  const b=document.createElement('div');b.textContent=rangeDistance(i)+' m';
  c.pins.push(b)
 });
 syncRangeHud();
 $('#tools').prepend($('#how3'));$('#tools').prepend($('#toField'));
 $('#toField').onclick=()=>switchWorld(!c.range);$('#challenge').onclick=challenge3;$('#how3').onclick=howTo3;
 $('#scorecard').onclick=rangeInfo;
 $('#reset3').onclick=()=>resetLine(false);
 $('#supply3').onclick=()=>{if(!gunReady()||c.reloadU>=0)return;for(let i=0;i<3;i++)c.rounds[i][1]=4*gunBook[i].cap;note3('已领取三种练习弹');gunSfx('in',c.weapon)};
 $('#equip').onclick=equipOrPack;
 $('#fire3').onclick=requestShot;
 $('#aim3').onclick=()=>setAim(!c.aim);
 $('#reload3').onclick=loadGun;
 const steady=$('#breath3');steady.onpointerdown=e=>{e.preventDefault();steady.setPointerCapture(e.pointerId);c.steady=true};
 steady.onpointerup=steady.onpointercancel=steady.onlostpointercapture=()=>c.steady=false;
 // Per-save migration. A previously emptied container stays empty.
 if(!life.loadout){
  const places=Object.entries(life.stores);
  for(const [id,b] of places){
   if(!loadOf(b.items))continue;
   if(id.endsWith('-chest'))b.items[boxIds[(+id.match(/\d+/)[0]+1)%3]]=1;
   else if(outsideStops.some(s=>s.id===id&&s.kind==='crate'))Object.assign(b.items,{pistolBox:1,rifleBox:1,scopeBox:1})
  }
 }
 restoreAmmo();initSignals413();prepBarrel();
 $('#toField').classList.add('fieldEntry');$('#toField').setAttribute('aria-label','进入靶场');
 $('#toField span').textContent='去靶场';
}
function renderSight(dt){
 const c=combat,playing=gunReady()&&!routePlan;
 c.course.frame(dt);
 stepShotFx(dt,indoors());
 const glass=!!(c.glass&&playing);
 document.body.classList.toggle('armedPlay',playing);
 document.body.classList.toggle('glass',glass);
 document.body.classList.toggle('trial',!!c.challenge);
 if(!playing){if(!c.range)$('#combatHUD').hidden=true;return}
 $('#combatHUD').hidden=false;
 if(c.queued?.delay<=0&&c.wait<=0)releaseShot();
 if(c.notice>0&&(c.notice-=dt)<=0)$('#notice3').hidden=true;
 const w=gunData(),box=c.rounds[c.weapon],a=c.challenge,s=c.stats;
 const stamp=[c.weapon,...c.rounds.flat(),c.aim,c.hold,c.winded,c.reloadU>=0,s.count,s.hits,s.ten,c.range,a?.seq.length].join(';');
 if(c.panelStamp!==stamp){
  c.panelStamp=stamp;
  $('#aim3').setAttribute('aria-pressed',String(c.aim));
  $('#breath3').hidden=!c.aim;$('#windBar').hidden=!c.aim;
  $('#breath3').setAttribute('aria-pressed',String(c.hold));$('#breath3').textContent=c.winded?'换气':'屏息';
  $('#reload3').classList.toggle('urgent',!box[0]&&c.reloadU<0);
  for(const [i,item] of c.slots.entries()){
   const [n,reserve]=c.rounds[i];
   item.button.setAttribute('aria-pressed',String(i===c.weapon));
   item.rounds.innerHTML=n+'<small> / '+reserve+'</small>';
   item.bar.style.width=100*n/gunBook[i].cap+'%';
  }
  if(c.range){
   put('#trainingTitle',a?'十发挑战':'麦田靶场');
   put('#trainingScore',a?('第 '+Math.min(a.seq.length+1,10)+' 发　·　'+a.sum+' 环'):'命中 '+s.hits+' / '+s.count+'　十环 '+s.ten);
   put('#challenge span',a?'暂停挑战':'十发挑战');
   $('#chase3').hidden=!a;
   if(a&&!a.done){
    $('#chase3 div').innerHTML=Array.from({length:10},(_,i)=>'<i class="'+(i===a.seq.length?'next':i<a.seq.length?a.seq[i]?'yes':'no':'')+'"></i>').join('')
   }
  }
 }
 if(a?.done){if((a.rest-=dt)<=0){showResult();return}}
 const H=innerHeight,W=innerWidth;
 if(c.range){
  const selected=[];
  const aimId=a?.order[a.seq.length]??-1;
  if(aimId>=0){
   const goal=c.course.targets[aimId].center.clone().applyMatrix4(camera.matrixWorldInverse);
   const offscreen=goal.z>=0;
   const v=goal.clone().applyMatrix4(camera.projectionMatrix);
   const turn=offscreen||Math.abs(v.x)>.9||Math.abs(v.y)>.81||
    glass&&Math.hypot(v.x*W,v.y*H)>Math.min(.80*H,.84*W);
   const arrow=turn?(offscreen||Math.abs(goal.x)>Math.abs(goal.y)?(goal.x<0?'  ←':'  →'):(goal.y<0?'  ↓':'  ↑')):'';
   put('#chase3 b','目标　'+rangeDistance(aimId)+' m'+arrow)
  }
  const list=[0,1,2,3,4].sort((l,r)=>l===aimId?-1:r===aimId?1:l-r);
  for(const i of list){
   const t=c.course.targets[i],b=c.pins[i],focus=i===aimId;
   const p=t.center.clone();p.y+=t.radius*1.12;p.project(camera);
   const x=(1+p.x)*W/2,y=(1-p.y)*H/2-6;
   b.hidden=p.z<0||p.z>=1||x<20||x>W-20||y<36||y>H-80||Math.hypot(x-W/2,y-H/2)<(focus?12:26)||glass&&!focus||selected.some(q=>Math.abs(x-q.x)<46&&Math.abs(y-q.y)<22);
   if(b.hidden)continue;
   selected.push({x,y});b.style.left=x.toFixed(1)+'px';b.style.top=y.toFixed(1)+'px';
   b.classList.toggle('goal3',focus)
  }
 }
 if(c.aim)$('#windBar i').style.width=Math.round(100*c.breath)+'%';
 const reload=c.reloadU>=0,draw=c.drawU>=0,bolt=c.boltU>=0;
 const busy=reload||draw||bolt||!box[0];
 $('#loadTimer').hidden=!busy;
 if(busy){
  put('#loadTimer b',reload?'换弹  '+((1-c.reloadU)*w.reload).toFixed(1)+' s':draw?'切换武器':bolt?'拉栓':!box[1]?c.range?'无备弹 · 点补给':'无备弹 · 搜寻物资':'弹匣已空 · 换弹');
  $('#loadTimer i').style.width=(reload?c.reloadU:draw?c.drawU:bolt?c.boltU:0)*100+'%'
 }
 $('#reticle').style.setProperty('--gap',Math.round(5+Math.min(10,540*c.wobble)+10*c.kick-1.5*c.zoom)+'px');
 const shot=c.lastShot,e=$('#roundText'),flash=$('#pulseHit');
 if(shot&&c.shotTime>0){
  c.shotTime=Math.max(0,c.shotTime-dt);
  const text=!shot.ring?'脱靶':!shot.correct?'非指定靶　+0':shot.ring+' 环　·　'+rangeDistance(shot.index)+' m';
  if(c.range){put('#roundText',text);e.classList.toggle('bull',shot.ring===10&&shot.correct);e.style.opacity=Math.min(1,c.shotTime*4);e.style.transform='translate(-50%,'+(-9+9*c.shotTime)+'px)'}
  flash.style.opacity=shot.ring||shot.enemy!=null?clamp((c.shotTime-.97)*4,0,1):0
 }else{e.style.opacity=flash.style.opacity=0}
}
