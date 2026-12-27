// Patrols live in the journey only. Scene objects never enter the saved game.
const front31={ai:null,actors:[],grace:0,flash:0,hit:0,close:0,banner:0,outsideTime:0,near:null};
function freshField31(){
 return {captures:0,escapes:0,disarmed:false,mercy:0,refused:false,captive:null,cache:null,drops:[],guards:null,evaded:0,bridged:false}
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
  return {actor,label,symbol,bar,before:{x:0,z:0,yaw:0},fire:0,hurt:0,down:0,shots:0,lock:null}
 });
 f.boxes=Array.from({length:f.actors.length+1},(_,i)=>supplyCase31(i===0));
 $('#pickup31').onclick=recover31;
 $('#giveup31').onclick=()=>{
  if(!canYield32()||locked())return;
  sheet('yield31','放下武器？','bag','押往西谷仓 · 装备会被收走',
   '<p>看守会为你止血，收走全部枪弹与背包。你需要亲自逃出谷仓，可在东侧棚屋找回装备。继续抵抗有死亡风险，生命归零会清空本局。</p><footer><button id="yield31">放下武器</button><button id="stay31" class="primary">继续抵抗</button></footer>',()=>{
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
  a.fire=a.hurt=a.shots=a.volley353=0;a.lock=null;a.down=f.ai.units[i].hp>0?0:1;
  a.actor.root.visible=a.down===0;
  a.actor.equip41(f.ai.units[i].duty41)
 });
 f.grace=data.guards?2.8:0;f.flash=f.hit=f.close=0;f.outsideTime=life.time;f.near=null;
 f.bootTravel41=0;f.bootTime41=0;f.bootCue41='';
 f.engaged=false;f.banner=0;f.flashText='';
 if(data.captive&&!data.captive.phase){
  // A P3.1 fall at 0 HP was a capture with a guaranteed recovery.
  // Do not reinterpret a pending rescue from that release as a death.
  if(life.hp<=0)life.hp=Math.min(24,hpMax());
  capture31(data.captive.reason,true)
 }
 if(data.captive)data.captive.free=0;
 syncCustody32()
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
  // Broad phase around the last displayed root, including ears and pack.
  // Skip all joint transforms when even the full figure misses the ray.
  const p=actor.root.position,dx=p.x-o.x,dy=p.y+1.35-o.y,dz=p.z-o.z;
  const t=clamp(dx*d.x+dy*d.y+dz*d.z,0,limit);
  if(sq(dx-t*d.x)+sq(dy-t*d.y)+sq(dz-t*d.z)>sq(2.2))continue;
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
 if(life.hp<30){life.field31.refused=true;life.field31.mercy=0}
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
  f.hit=.85;f.flashText=combat.lastShot.reason==='muzzle'?'枪口被挡':'子弹击中掩体'
 }
 f.ai.noise(player.x,player.z,[19,36,45][combat.weapon],null,result.kind==='air'?null:result.p)
}
function playerPoint31(){
 return V(player.x,player.y+1.35-.39*motion.low,player.z)
}
function enemyFire31(e,committed){
 const f=front31;
 // A separate patrol simulation must never fire the live actor's gun.
 if(f.ai?.units[e.id]!==e)return;
 const a=f.actors[e.id],lockedPoint=committed||a.lock;
 if(f.collect353){f.collect353.push([e,lockedPoint]);return}
 const cancel=()=>{e.cooldown=0;cancelGuardBurst41(e);a.lock=null};
 if(e.hp<=0||!e.sees||!e.hot||e.mode!=='aim'||f.grace>0||combat.range||indoors()||
  friendly35()||inBarn32()||life.field31.captive&&!life.field31.captive.armed||mercy32()||
  isDead32()||!active)return cancel();
 const start=V(e.x,e.y+1.38,e.z),to=playerPoint31();
 const from=a.actor.muzzle();
 const dist=start.distanceTo(to);
 const aim=(lockedPoint||to).clone(),distance=start.distanceTo(aim);
 // Confirm against the freshly posed muzzle, including somebody walking
 // into the lane *after* the shooter decided to fire.
 const units=f.ai.units;
 if(!segmentClear353(start,from)||!segmentClear353(from,aim)||
   !segmentClear353(from,to)||allyInLane353(e,units,start,from,true)||
   allyInLane353(e,units,from,aim,true))return cancel();
 if(units.some(other=>other!==e&&squad353(other)===squad353(e)&&f.actors[other.id].volley353>0)){
  // Keep the original lock and allow the other rifle's cue to finish.
  a.lock=e.duty41?null:aim;e.windup=.96;e.cooldown=0;return
 }
 const attempt=a.shots+1;
 const rifle=e.duty41,burst=rifle===weapon41.belt;
 // First two rounds bracket the player and the fifth is a trailing tracer.
 // They cannot inflict damage even when the player dodges into the tracer.
 const warning=burst&&e.burst41!==2&&e.burst41!==3;
 const miss=rifle?warning:attempt===1&&distance>7||attempt%5===0;
 const spread=(miss?1.28:.065+.009*distance)*(1+.36*motion.run);
 const dx=aim.x-start.x,dz=aim.z-start.z;
 const sign=attempt%2?1:-1;
 aim.x+=sign*spread*dz/Math.max(1,distance);aim.z-=sign*spread*dx/Math.max(1,distance);
 if(!miss)aim.y+=(burst?.045:.09)*sin(attempt*5);
 if(warning){
  // Tracers have real world endpoints. Aim for the verge by the rabbit,
  // not the infinite horizon, so the player sees dust or chips off cover.
  aim.y=floorAt(aim.x,aim.z)-.06
 }
 const dir=aim.clone().sub(from).normalize();
 const t=Math.max(.01,to.clone().sub(from).dot(dir)),closest=from.clone().addScaledVector(dir,t);
 const hits=!warning&&closest.distanceTo(to)<.55;
 const result=trace3(from,dir,hits?t:Math.min(t+19,54),false);
 if(allyInLane353(e,units,from,result.p,true))return cancel();
 const struck=hits&&result.kind==='air';
 a.shots=attempt;a.lock=null;a.fire=1;a.volley353=rifle?.9:.35;
 if(rifle)confirmRound41(e);
 playShotFx(1,from,start,result.p,struck?'air':result.kind);
 if(!burst||e.burst41===1)f.ai.noise(e.x,e.z,18,e);
 if(!struck)return;
 const helmet=wearing.hat===0&&closest.y>player.y+1.4-.39*motion.low&&canArm32();
 const loss=Math.round((rifle?rifle.loss:dist<8?21:dist<16?17:14)*(helmet?.8:1));
 const taken=Math.min(Math.ceil(life.hp),loss);
 gains({hp:-loss,health:-2,energy:-3});
 f.flash=1;f.loss=taken;rate=1;
 if(life.hp<=0){die32('交火中倒下');return}
 if(life.hp<30)life.bleeding=true;
 remember()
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
// Sound at the culvert lip. Use the actual distance covered by the boots,
// not the timetable. A wounded, idle or obstructed sentry gives no cue.
function bankSteps41(f,dt){
 const e=f.ai.units[9],previous=f.actors[9].before;
 const d=gapTo(e);
 if(!e.hp||d>22||Math.abs(player.x-59)>4||player.z< -104||player.z> -88){
  f.bootTime41=f.bootTravel41=0;return
 }
 f.bootTime41=Math.max(0,f.bootTime41-dt);
 const moved=Math.hypot(e.x-previous.x,e.z-previous.z);
 if(moved<dt*.3)return;
 f.bootTravel41+=moved;
 if(f.bootTravel41<.84)return;
 f.bootTravel41%=.84;
 f.bootCue41=d<gapTo(previous)?'脚步声正在靠近':'脚步声渐渐远去';
 f.bootTime41=1.3;
 rangeFx.audio('wood',0,0,clamp((24-d)*.046,.12,.68))
}
function withinReach31(s){
 return gapTo(s)<=2.4&&segmentObstruction(V(player.x,player.y+1.26,player.z),V(s.x,floorAt(s.x,s.z)+.83,s.z))>=1
}
function recover31(){
 if(locked()||indoors()||combat.range||inBarn32()||work32)return false;
 const s=boxes31().filter(Boolean).sort((a,b)=>gapTo(a)-gapTo(b)).find(o=>withinReach31(o));
 if(!s)return false;
 const data=life.field31,got=[];
 unpack32(s,got);
 for(const [i,n] of s.ammo.entries())if(n){
  combat.rounds[i][1]+=n;s.ammo[i]=0;got.push(gunBook[i].name+'弹 ×'+n)
 }
 for(const [k,n] of Object.entries(s.items)){
  const take=Math.min(n,Math.max(0,Math.floor((capacity-loadOf())/units(k))));
  if(take){changeQty(k,take);s.items[k]-=take;got.push(labelOf(k)+' ×'+take)}
  if(!s.items[k])delete s.items[k]
 }
 if(!loadOf(s.items)&&!s.clothes?.length){
  if(s===data.cache)data.cache=null;
  else data.drops=data.drops.filter(o=>o!==s)
 }
 if(got.length)remember();
 say(got.includes('武器与行囊')?'已取回地图和装备，按 V 拔枪。看守会开火！':got.length?'收回 '+got.join('、'):'背包已满，剩余物资留在原处');return true
}
function tickField31(dt){
 const f=front31;
 if(!f.ai||combat.range||panel||guideUp||dressing||task?.kind==='door'||dt<=0)return;
 f.outsideTime=life.time;
 f.grace=Math.max(0,f.grace-dt);
 f.hit=Math.max(0,f.hit-dt);f.flash=Math.max(0,f.flash-dt*1.75);f.banner=Math.max(0,f.banner-dt);
 const data=life.field31;
 if(life.hp>=30){data.refused=false;data.mercy=0}
 // Measure the resolved move, including sliding along cover and peer
 // separation. Sampling after resets prevents a teleport becoming a stride.
 for(const e of f.ai.units){
  const p=f.actors[e.id].before;
  p.x=e.x;p.z=e.z;p.yaw=e.yaw
 }
 // Decisions precede separation and animation. Resolve all pending rounds
 // together after posing the entire squad, retaining the original lock.
 const volley=[];
 f.collect353=volley;
 f.ai.tick(dt);
 f.collect353=null;
 bankSteps41(f,dt);
 if(isDead32())return;
 // Advance each visible skeleton on the same clock as the patrol. Neither
 // the barn HUD nor the throttled farmhouse window pass owns animation time.
 const home=indoors(),focus=home?farmSites[life.room]:player;
 for(const e of f.ai.units){
  const a=f.actors[e.id],p=a.before;
  // Belt shots already have two warning rounds and a limited traverse.
  // Use the fresh solution inside the arc instead of a whole frame of
  // extra lead/lag whose distance depends on the device's frame rate.
  if(e.mode==='aim'&&e.duty41!==weapon41.belt&&e.windup>(e.duty41?.9:.57)){if(!a.lock)a.lock=playerPoint31()}
  else a.lock=null;
  a.hurt=Math.max(0,a.hurt-dt*3.7);a.fire=Math.max(0,a.fire-dt*6.2);
  a.volley353=Math.max(0,(a.volley353||0)-dt);
  if(e.hp===0)a.down=Math.min(1,a.down+dt*1.35);
  const d=Math.hypot(e.x-focus.x,e.z-focus.z);
  if(d>=80||a.down>=1)continue;
  const pitch=home?0:Math.atan2(player.y-.39*motion.low-e.y,Math.max(1,d));
  a.actor.root.position.set(e.x,e.y,e.z);a.actor.root.rotation.y=e.yaw;
  a.actor.step(dt,{mode:e.mode,pitch,gaze:e.gaze,fire:a.fire,hurt:a.hurt,down:a.down,
   dx:e.x-p.x,dz:e.z-p.z,yaw:e.yaw,turn:vAngle(e.yaw-p.yaw)})
 }
 for(const [shooter,lock] of volley){
  enemyFire31(shooter,lock);
  if(isDead32())return
 }
 if(indoors()){
  f.close=0;
  for(const a of f.actors){a.lock=null;a.hurt=a.fire=0}
  return
 }
 if(inBarn32())return;
 if(canYield32()&&active){
  data.mercy=(data.mercy||0)+dt;
  if(data.mercy>=6)data.refused=true
 }
 const danger=fieldDanger31();
 if(danger&&routePlan&&gapTo(routePlan.stop)>2.5){routePlan=null;still();say('发现敌情，已停下。可以蹲伏绕行或拔枪。',2)}
 if(danger)rate=1;
 const seen=f.ai.units.some(e=>e.hp>0&&(e.mode==='aim'||e.mode==='chase'));
 if(seen)f.engaged=true;
 if(!danger&&f.engaged&&!data.captive){
  f.engaged=false;f.banner=3;life.field31.evaded++;remember()
 }
 const cornered=life.hp>0&&life.hp<30&&f.ai.units.some(e=>e.hp>0&&e.hot&&e.sees&&gapTo(e)<2.3&&
  segmentClear353(V(e.x,e.y+1.3,e.z),playerPoint31()));
 f.close=cornered?f.close+dt:0;
 if(f.close>=1.8&&!f.grace&&active){capture31(data.captive?'被看守抓回':'负伤后被近身制服');return}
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
 const out=!indoors()&&!combat.range,show=out&&!locked()&&!inBarn32();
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
  if(e.hp<=0)continue;
  if(!show)continue;
  const projected=screenPoint31(V(e.x,e.y+2.9,e.z));
  const seen=projected&&d<42*watchDistance34()&&vision353(playerEye,V(e.x,e.y+1.94,e.z));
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
 yieldButton.hidden=!canYield32();
 if(!yieldButton.hidden)yieldButton.textContent=(innerWidth>850?'Y　':'')+'放下武器 · '+Math.ceil(6-life.field31.mercy)+' 秒';
 const state=peak?.mode||'quiet',danger=state==='aim'||state==='chase';
 let title='',sub='',amount=0;
 const count=f.ai.units.filter(e=>e.hp>0).length;
 if(peak){
  const d=Math.round(gapTo(peak)),bearing=bearing31(peak);
  const search=peak.source==='report'?'同伴支援':peak.heard>0&&!peak.hot?'听见动静':
    peak.subtask==='observe'?'远处观察':'正在搜索';
  const chase=peak.subtask==='angle'?'敌人换位':peak.subtask==='hold'?'敌人守角':'发现了你';
  const text={patrol:'巡逻兵',suspect:'正在辨认',search,chase,aim:peak.windup>0?'敌方瞄准':'正在交火'};
  title=bearing+'  '+text[state]+(state==='search'?'':'  ·  '+d+' m');
  sub=({patrol:'蹲伏绕行，或瞄准射击',suspect:'蹲下，退到掩体后',search:'保持安静，离开原地',chase:'拉开距离，切断视线',aim:'横向移动或寻找掩体'})[state];
  if(state==='search'&&peak.subtask==='flank')sub='留意侧路，安静转移';
  if(state==='chase'&&peak.cover353)sub='蹲下藏好，留意侧方';
  amount=state==='aim'?peak.windup:peak.alert
 }
 if(state==='patrol'&&!params.carry)sub=innerWidth<851?'点步枪拔枪，或蹲伏绕行':'V 拔枪，或按 C 蹲伏绕行';
 if(peak?.present41){
  const {label,cue}=guardInfo41(peak);
  title=title.replace('巡逻兵',label);
  if(cue){title=bearing31(peak)+'  '+label;sub=cue}
  else if(peak.mode==='chase'&&peak.subtask==='hold')sub='守军留在阵位，试试绕行';
  else if(peak.duty41&&peak.mode==='aim'){
   title=bearing31(peak)+'  '+label+(peak.windup?'瞄准':'拉栓');
   sub=peak.windup?'蹲下或退回掩体':'留意下一发'
  }
 }
 if(!canArm32()&&state==='patrol')sub='蹲下绕过看守，注意脚步声';
 if(f.close>0){title='即将被俘';sub='快拉开距离';amount=f.close/1.8}
 if(!danger&&f.banner>0){title='已脱离交火';sub='可以整理背包和包扎伤口'}
 if(f.bootTime41>0&&(state==='quiet'||state==='patrol')){title='涵洞外的脚步';sub=f.bootCue41}
 if(!count&&!peak){title='北坡守军已清除';sub='向北靠近蓝白旗'}
 if(!life.field31.captive&&!danger&&(state==='quiet'||state==='patrol')&&life.field31.cache){title=bearing31(life.field31.cache)+'  遗失装备  ·  '+Math.ceil(gapTo(life.field31.cache))+' m';sub='沿金色箱子标记找回物资'}
 const alert=$('#alert31');alert.hidden=friendly35()||trial34||!title||life.field31.captive&&!danger&&state!=='search'&&state!=='suspect'||(!count&&life.field31.bridged&&!life.field31.cache);
 alert.dataset.tone=f.close||danger?'red':state==='search'||state==='suspect'?'amber':'calm';
 put('#state31',title);put('#tip31',sub);
 $('#gauge31').hidden=!amount;$('#level31').style.width=(100*clamp(amount,0,1)).toFixed(1)+'%';
 const hit=$('#impact31'),wound=$('#wound31');
 hit.hidden=f.hit<=0;wound.hidden=f.flash<=0;
 if(!hit.hidden)hit.textContent=f.flashText;
 if(!wound.hidden)wound.textContent='受伤  −'+f.loss
}
