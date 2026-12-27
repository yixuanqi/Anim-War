// Patrols live in the journey only. Scene objects never enter the saved game.
const front31={ai:null,actors:[],grace:0,flash:0,hit:0,close:0,banner:0,outsideTime:0,near:null};
function freshField31(){
 return {captures:0,captive:null,cache:null,drops:[],guards:null,evaded:0,bridged:false}
}
function saveField31(){
 if(!front31.ai||combat.range||!life.field31)return;
 life.field31.guards=front31.ai.save()
}
function fieldDanger31(){
 return !!front31.ai&&!indoors()&&!combat.range&&front31.ai.units.some(e=>e.hp>0&&
  (e.mode==='aim'||e.mode==='chase'||e.mode==='search'&&gapTo(e)<24))
}
function initField31(){
 const f=front31;
 f.ai=makePatrol31();
 f.actors=f.ai.units.map((e,i)=>{
  const actor=makeSentry31(i),label=document.createElement('div');
  label.className='guard31';
  const symbol=document.createElement('b'),bar=document.createElement('i');
  label.append(symbol,bar);$('#markers31').append(label);
  return {actor,label,symbol,bar,fire:0,hurt:0,down:0,shots:0,lock:null}
 });
 f.boxes=Array.from({length:f.actors.length+1},(_,i)=>supplyCase31(i===0));
 $('#pickup31').onclick=recover31;
 $('#giveup31').onclick=()=>{
  if(!fieldDanger31()||locked())return;
  sheet('yield31','放下武器？','bag','可以脱身，但得回到这里找回装备',
   '<p>巡逻队会收走大部分弹药和部分补给。你可以先撤到掩体后包扎，也可以放下武器接受扣押。</p><footer><button id="yield31">放下武器</button><button id="stay31" class="primary">继续抵抗</button></footer>',()=>{
    $('#stay31').onclick=panelClose;
    $('#yield31').onclick=()=>{panelClose();capture31('主动放下武器')}
   })
 };
 loadField31()
}
function loadField31(){
 const f=front31,data=life.field31??=freshField31();
 f.ai.restore(data.guards);
 f.actors.forEach((a,i)=>{
  a.fire=a.hurt=a.shots=0;a.lock=null;a.down=f.ai.units[i].hp>0?0:1
 });
 f.grace=data.guards?2.8:0;f.flash=f.hit=f.close=0;f.outsideTime=life.time;f.near=null;
 f.engaged=false;f.banner=0;f.flashText='';
 if(data.captive)capturedPanel31()
}
// Compare the last presented pose against the same ray used for the landscape.
// Only test on demand (aim, tap or shot), never on every frame of a patrol.
const soldierCast31=new T.Raycaster();
function soldierRay31(o,d,limit){
 if(!front31.ai||combat.range||indoors())return null;
 const ray=soldierCast31;
 ray.set(o,d);ray.near=.001;
 let best=null;
 for(const e of front31.ai.units){
  const actor=front31.actors[e.id].actor;
  if(e.hp<=0||!actor.root.visible)continue;
  // Bounding spheres on each rigid part reject most rays before triangle tests.
  actor.root.updateWorldMatrix(true,true);
  ray.far=limit;
  const hit=ray.intersectObjects(actor.hitMeshes,false)[0];
  if(!hit||hit.distance>=limit)continue;
  limit=hit.distance;
  best={d:limit,enemy:e,head:hit.object.parent===actor.head}
 }
 return best
}
function playerShot31(result,damage){
 const f=front31,e=result.enemy;
 f.grace=0;
 // A new shot supersedes the previous hit even when it misses.
 f.hit=0;f.flashText='';
 combat.lastShot.damage=0;combat.lastShot.enemy=null;
 if(e&&e.hp>0){
  const actual=Math.min(e.hp,Math.round(damage*(result.head?1.55:1)));
  e.hp-=actual;
  const a=f.actors[e.id];a.hurt=1;a.lock=null;
  if(e.hp>0)f.ai.alertHit(e);
  else{
   e.mode='down';e.sees=false;e.alert=e.windup=e.speed=0;
   life.field31.drops.push({id:e.id,x:e.x,z:e.z,items:{rifleBox:1,[['bandage','water','tin','scopeBox'][e.id%4]]:1},ammo:[0,0,0]})
  }
  f.hit=1.15;f.flashText=(e.hp<=0?'击倒':result.head?'要害命中':'命中')+'  −'+actual;
  combat.lastShot.enemy=e.id;combat.lastShot.damage=actual
 }else if(combat.lastShot.blocked){
  f.hit=.85;f.flashText='子弹被挡住了'
 }
 f.ai.noise(player.x,player.z,[19,36,45][combat.weapon])
}
function playerPoint31(){
 return V(player.x,player.y+1.35-.39*motion.low,player.z)
}
function enemyFire31(e){
 const f=front31;
 if(e.hp<=0||f.grace>0||combat.range||indoors()||life.field31.captive||!active)return;
 const a=f.actors[e.id],start=V(e.x,e.y+1.38,e.z),to=playerPoint31();
 const from=a.actor.muzzle();
 const dist=start.distanceTo(to);
 // The enemy commits just before the shot. Sidestepping afterwards works.
 const aim=(a.lock||to).clone();a.lock=null;
 const attempt=++a.shots;
 const miss=attempt===1&&dist>7||attempt%5===0;
 const spread=(miss?1.28:.065+.009*dist)*(1+.36*motion.run);
 const dx=to.x-start.x,dz=to.z-start.z;
 const sign=attempt%2?1:-1;
 aim.x+=sign*spread*dz/Math.max(1,dist);aim.z-=sign*spread*dx/Math.max(1,dist);
 if(!miss)aim.y+=.09*sin(attempt*5);
 const dir=aim.clone().sub(from).normalize();
 const obstruction=from.clone().sub(start),len=obstruction.length();
 const near=trace3(start,obstruction.normalize(),len,false);
 const t=Math.max(.01,to.clone().sub(from).dot(dir)),closest=from.clone().addScaledVector(dir,t);
 const hits=closest.distanceTo(to)<.55;
 const result=near.kind!=='air'?near:trace3(from,dir,hits?t:Math.min(t+19,54),false);
 const struck=hits&&result.kind==='air';
 a.fire=1;
 playShotFx(1,from,start,result.p,struck?'air':result.kind);
 f.ai.noise(e.x,e.z,18,e);
 if(!struck)return;
 const loss=dist<8?21:dist<16?17:14;
 const taken=Math.min(Math.ceil(life.hp),loss);
 gains({hp:-loss,health:-2,energy:-3});
 f.flash=1;f.loss=taken;rate=1;
 if(life.hp<=0)capture31('交火中负伤倒地');
 else remember()
}
function capture31(reason){
 if(combat.range||indoors()||life.field31?.captive)return;
 const data=life.field31;
 if(task){task=null;document.body.classList.remove('busy');$('#fade').style.opacity=0}
 clearSight();resetGunTimers();still();routePlan=null;rate=1;params.carry=params.crouch=params.run=false;updateToggles();
 // Retain earlier unrecovered supplies if captured twice. No free ammo on escape.
 const box=data.cache||{items:{},ammo:[0,0,0]};
 box.x=player.x;box.z=player.z;
 for(const [i,rounds] of combat.rounds.entries()){
  const sum=rounds[0]+rounds[1],keep=i===0?Math.min(4,sum):0;
  box.ammo[i]+=sum-keep;
  rounds[0]=keep;rounds[1]=0
 }
 for(const k of [...boxIds,'tin','bread']){
  const n=Math.min(getQty(k),boxIds.includes(k)?Infinity:1);
  if(n){box.items[k]=(box.items[k]||0)+n;changeQty(k,-n)}
 }
 data.cache=loadOf(box.items)||box.ammo.some(Boolean)?box:null;
 combat.weapon=0;data.captures++;data.captive={reason,where:region()};
 front31.flash=0;front31.close=0;front31.hit=0;
 capturedPanel31();remember()
}
function capturedPanel31(){
 const data=life.field31,cap=data.captive,box=data.cache;
 const inventory=box?'在'+cap.where+'留下了 '+box.ammo.reduce((a,b)=>a+b,0)+' 发弹药和 '+loadOf(box.items)+' 格物资。地图上的金色箱子标出回收地点。':'这次没有留下可回收的物资。';
 sheet('captured31','被俘了','bag',cap.reason+' · 第 '+dayNumber()+' 天 '+timeStr(life.time),
  '<p class="advice">押送队在谷仓换岗。窗栓松了，门外只剩一名哨兵。</p><p>'+inventory+'</p>'+
  '<button class="row" id="escape31">'+itemIcon('exit')+'<div><strong>趁换岗翻窗</strong><small>1 小时后 · '+timeStr(life.time+1)+'　消耗精力，至少恢复到 24 生命</small></div><b>快走</b></button>'+
  '<button class="row" id="wait31">'+itemIcon('bed')+'<div><strong>等押送队离开</strong><small>6 小时后 · '+timeStr(life.time+6)+'　多消耗食水，在谷仓休息，至少恢复到 36 生命</small></div><b>等待</b></button>',()=>{
   $('#backPaper').hidden=true;$('#escape31').onclick=()=>escape31(false);$('#wait31').onclick=()=>escape31(true)
  })
}
function escape31(rest){
 const data=life.field31;
 if(!data.captive)return;
 data.captive=null;panelClose();
 life.hp=Math.max(24,life.hp);
 tickLife(rest?6:1,rest?'sleep':'idle');
 if(!rest)gains({energy:-12});
 life.hp=Math.min(hpMax(),Math.max(life.hp,rest?36:24));
 reset();params.carry=false;combat.weapon=0;updateToggles();
 if(data.cache&&gapTo(data.cache)<6){
  const [x,z]=displace(0,26);Object.assign(player,{x,z,y:floorAt(x,z)});
  hero.position.set(x,player.y,z)
 }
 front31.ai.reset();front31.grace=6;front31.engaged=false;
 front31.actors.forEach(a=>{a.shots=0;a.lock=null;a.fire=a.hurt=0});
 resetGunTimers();refreshScene();remember();
 say(data.cache?'已脱身。沿金色箱子标记回收弹药和物资。':'已脱身。去农舍找补给。',4)
}
function supplyCase31(lost){
 const root=group(scene);
 function block(x,y,z,w,h,d,tint){
  const m=mesh(root,new T.BoxGeometry(w,h,d),tint,.012);m.position.set(x,y,z);m.castShadow=true
 }
 block(0,.26,0,.92,.48,.54,lost?0xbd7026:0x596850);
 block(0,.507,0,.99,.14,.6,lost?0xffc048:0x879767);
 for(const s of [-1,1])block(.31*s,.31,0,.068,.562,.62,0x563929);
 block(0,.404,.308,.19,.15,.056,0xffdd8a);
 const pin=document.createElement('div');pin.className='case31';pin.innerHTML=itemIcon('chest')+'<span></span>';
 $('#markers31').append(pin);return {root,pin}
}
function boxes31(){return [life.field31.cache,...life.field31.drops]}
function withinReach31(s){
 return gapTo(s)<=2.4&&segmentObstruction(V(player.x,player.y+1.26,player.z),V(s.x,floorAt(s.x,s.z)+.83,s.z))>=1
}
function recover31(){
 if(locked()||indoors()||combat.range)return false;
 const s=boxes31().filter(Boolean).sort((a,b)=>gapTo(a)-gapTo(b)).find(o=>withinReach31(o));
 if(!s)return false;
 const data=life.field31,got=[];
 for(const [i,n] of s.ammo.entries())if(n){
  combat.rounds[i][1]+=n;s.ammo[i]=0;got.push(gunBook[i].name+'弹 ×'+n)
 }
 for(const [k,n] of Object.entries(s.items)){
  const take=Math.min(n,Math.floor((capacity-loadOf())/units(k)));
  if(take){changeQty(k,take);s.items[k]-=take;got.push(labelOf(k)+' ×'+take)}
  if(!s.items[k])delete s.items[k]
 }
 if(!loadOf(s.items)){
  if(s===data.cache)data.cache=null;
  else data.drops=data.drops.filter(o=>o!==s)
 }
 if(got.length)remember();
 say(got.length?'收回 '+got.join('、'):'背包已满，剩余物资留在原处');return true
}
function tickField31(dt){
 const f=front31;
 if(!f.ai||combat.range||panel||guideUp||dressing||task?.kind==='door'||dt<=0)return;
 if(life.time-f.outsideTime>1)f.ai.reset();
 f.outsideTime=life.time;
 f.grace=Math.max(0,f.grace-dt);
 f.hit=Math.max(0,f.hit-dt);f.flash=Math.max(0,f.flash-dt*1.75);f.banner=Math.max(0,f.banner-dt);
 f.ai.tick(dt);
 if(indoors()){
  f.close=0;
  for(const a of f.actors){a.lock=null;a.hurt=a.fire=0}
  return
 }
 if(life.field31.captive)return;
 const danger=fieldDanger31();
 if(danger&&routePlan&&gapTo(routePlan.stop)>2.5){routePlan=null;still();say('发现敌情，已停下。可以蹲伏绕行或拔枪。',2)}
 if(danger)rate=1;
 const seen=f.ai.units.some(e=>e.hp>0&&(e.mode==='aim'||e.mode==='chase'));
 if(seen)f.engaged=true;
 if(!danger&&f.engaged){
  f.engaged=false;f.banner=3;life.field31.evaded++;remember()
 }
 const cornered=life.hp<=28&&f.ai.units.some(e=>e.hp>0&&e.hot&&e.sees&&gapTo(e)<2.7);
 f.close=cornered?f.close+dt:0;
 if(f.close>=1.8&&!f.grace&&active){capture31('负伤后被近身制服');return}
 for(const e of f.ai.units){
  const a=f.actors[e.id];
  if(e.mode==='aim'&&e.windup>.57){if(!a.lock)a.lock=playerPoint31()}
  else a.lock=null;
  a.hurt=Math.max(0,a.hurt-dt*3.7);a.fire=Math.max(0,a.fire-dt*6.2);
  if(e.hp===0)a.down=Math.min(1,a.down+dt*1.35)
 }
 if(!life.field31.bridged&&player.z<river(player.x)-5.2){
  life.field31.bridged=true;remember();say('穿过了巡逻线。北岸有水井和可过夜的农舍。')
 }
}
function screenPoint31(p,pad=22){
 p.project(camera);
 const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;
 return p.z>=0&&p.z<=1&&x>pad&&x<innerWidth-pad&&y>pad&&y<innerHeight-pad?{x,y}:null
}
function placeTag31(el,p){
 el.style.left=Math.round(p.x)+'px';el.style.top=Math.round(p.y)+'px';el.hidden=false
}
function bearing31(e){
 const az=vAngle(Math.atan2(player.x-e.x,player.z-e.z)-rig.rot);
 return ['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(az*4/PI)+8)%8]
}
function renderField31(dt){
 const f=front31;
 if(!f.ai)return;
 const out=!indoors()&&!combat.range,show=out&&!locked();
 $('#encounter31').hidden=!show;
 $('#hurt31').hidden=!show||!f.flash;
 if(f.flash)$('#hurt31').style.opacity=String(f.flash);
 const playerEye=V(player.x,player.y+2.1-.36*motion.low,player.z);
 let peak=null,weight=-1;
 for(const e of f.ai.units){
  const a=f.actors[e.id],o=a.actor.root,d=gapTo(e);
  o.visible=out&&d<80&&a.down<1;a.label.hidden=true;
  if(!o.visible)continue;
  o.position.set(e.x,e.y,e.z);o.rotation.y=e.yaw;
  a.actor.step(show?dt:0,{mode:e.mode,speed:e.speed,pitch:Math.atan2(playerEye.y-.75-e.y-1.35,Math.max(1,d)),fire:a.fire,hurt:a.hurt,down:a.down});
  if(e.hp<=0)continue;
  if(!show)continue;
  const projected=screenPoint31(V(e.x,e.y+2.9,e.z));
  const seen=projected&&d<42&&segmentObstruction(playerEye,V(e.x,e.y+1.94,e.z))>=1;
  if(seen){
   if(Math.hypot(projected.x-innerWidth/2,projected.y-innerHeight/2)>16){
    placeTag31(a.label,projected);
    a.symbol.textContent=({aim:'!',suspect:'?',search:'?',chase:'!'})[e.mode]||'';
    a.label.dataset.state=e.mode;
    a.bar.hidden=e.hp>=80;a.bar.style.setProperty('--hp',e.hp/80*100+'%')
   }
  }
  const level={aim:5,chase:4,suspect:3,search:2,patrol:1}[e.mode]||0;
  if(!seen&&level<2||!seen&&e.mode==='search'&&d>21)continue;
  const w=level*100+e.windup*12-d;
  if(w>weight){weight=w;peak=e}
 }
 const list=out?boxes31():[];f.near=null;
 f.boxes.forEach(({root,pin},i)=>{
  const s=list[i];root.visible=false;pin.hidden=true;if(!s)return;
  const d=gapTo(s),y=floorAt(s.x,s.z);
  root.position.set(s.x,y,s.z);root.visible=d<56;
  if(!show)return;
  if(withinReach31(s)&&(!f.near||d<gapTo(f.near)))f.near=s;
  if(d<2.4||i&&d>14||combat.aim)return;
  const p=screenPoint31(V(s.x,y+1.11,s.z));
  if(!p||i&&segmentObstruction(playerEye,V(s.x,y+.7,s.z))<1)return;
  if(Math.hypot(p.x-innerWidth/2,p.y-innerHeight/2)<35)return;
  placeTag31(pin,p);pin.querySelector('span').textContent=i?'补给':'装备 '+Math.ceil(d)+' m'
 });
 if(!show)return;
 const pickup=$('#pickup31'),yieldButton=$('#giveup31');
 pickup.hidden=!f.near;
 if(f.near)pickup.textContent=(innerWidth>850?'E　':'')+(f.near===life.field31.cache?'取回装备':'拾取补给');
 yieldButton.hidden=!!f.near||life.hp>28||!fieldDanger31();
 const state=peak?.mode||'quiet',danger=state==='aim'||state==='chase';
 let title='',sub='',amount=0;
 const count=f.ai.units.filter(e=>e.hp>0).length;
 if(peak){
  const d=Math.round(gapTo(peak)),bearing=bearing31(peak);
  const text={patrol:'巡逻兵',suspect:'正在警觉',search:peak.heard>0&&!peak.hot?'听到动静':'正在搜索',chase:'发现了你',aim:peak.windup>0?'敌方瞄准':'正在交火'};
  title=bearing+'  '+text[state]+(state==='search'?'':'  ·  '+d+' m');
  sub=({patrol:'蹲伏绕行，或瞄准射击',suspect:'蹲下，退到掩体后',search:'保持安静，离开原地',chase:'拉开距离，切断视线',aim:'横向移动或寻找掩体'})[state];
  amount=state==='aim'?peak.windup:peak.alert
 }
 if(state==='patrol'&&!params.carry)sub=innerWidth<851?'点步枪拔枪，或蹲伏绕行':'V 拔枪，或按 C 蹲伏绕行';
 if(f.close>0){title='即将被俘';sub='快拉开距离';amount=f.close/1.8}
 if(!danger&&f.banner>0){title='已脱离交火';sub='可以整理背包和包扎伤口'}
 if(!count){title='巡逻线已清除';sub='沿村道向北穿过双溪桥'}
 if(!danger&&(state==='quiet'||state==='patrol')&&life.field31.cache){title=bearing31(life.field31.cache)+'  遗失装备  ·  '+Math.ceil(gapTo(life.field31.cache))+' m';sub='沿金色箱子标记找回物资'}
 const alert=$('#alert31');alert.hidden=!title||(!count&&life.field31.bridged&&!life.field31.cache);
 alert.dataset.tone=f.close||danger?'red':state==='search'||state==='suspect'?'amber':'calm';
 put('#state31',title);put('#tip31',sub);
 $('#gauge31').hidden=!amount;$('#level31').style.width=(100*clamp(amount,0,1)).toFixed(1)+'%';
 const hit=$('#impact31'),wound=$('#wound31');
 hit.hidden=f.hit<=0;wound.hidden=f.flash<=0;
 if(!hit.hidden)hit.textContent=f.flashText;
 if(!wound.hidden)wound.textContent='受伤  −'+f.loss
}
