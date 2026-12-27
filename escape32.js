// Custody is part of the journey. Only completed interactions persist.
const inBarn32=()=>life.field31?.captive?.phase==='barn';
function cutBarn32(){
 // Use the barn cutaway in the narrow strip outside each exit. Farther
 // along the lane the regular collision camera takes over.
 if(life.field31?.captive?.phase!=='yard'||gunReady())return false;
 const x=player.x-YARD32.x,z=player.z-YARD32.z;
 return x>=-2&&x<7.7&&z>3&&z<15||z<=3&&z> -6.7&&x>-14&&x< -2
}
const canArm32=()=>combat.range||!life.field31?.disarmed&&!friendly35();
const mercy32=()=>life.hp>0&&life.hp<30&&!life.field31?.refused&&
 (!life.field31?.captive||life.field31.captive.armed);
const canYield32=()=>!combat.range&&!indoors()&&mercy32()&&
 front31.ai?.units.some(e=>e.hp>0&&e.hot&&e.sees&&gapTo(e)<18);
const spots32=[
 ['window',-9,4.1,-9,3,'撬窗翻出','exit',4],
 ['boards',-3.1,7.5,-2,7.5,'拆下木板','wood',10],
 ['scrap',-4,10.45,-4,12,'拿铁片','chest',.85],
 ['ration',-12,10.45,-12,12,'拿干粮和水','bread',1],
 ['lure',-3,-2,-12,-9,'投石引开看守','wood',1.25],
 ['gap',17.5,-18,17.5,-18,'篱笆缺口','exit',0],
 ['gate',17.5,9.5,17.5,9.5,'东门','exit',0],
 ['barn',-5.3,4.3,-5.3,3,'读刻字','map',1.35]
].map(([id,x,z,fx,fz,label,icon,seconds])=>({id,...yardPoint32(x,z),fx:YARD32.x+fx,fz:YARD32.z+fz,label,icon,seconds,kind:'escape32'}));
let work32=null;
function syncCustody32(){
 const c=life.field31?.captive;
 work32=null;
 document.body.classList.toggle('captive32',!!c);
 document.body.classList.toggle('drill32',drill32);
 document.body.classList.toggle('disarmed32',!canArm32());
 if(!canArm32())params.carry=false;
 if(c){rate=1;active=true;document.body.classList.remove('clean')}
 applyLook();updateToggles();missionStamp=scenePinStamp='';
}
function capture31(reason,migrating=false){
 const data=life.field31;
 if(combat.range||indoors()||isDead32()||inBarn32())return;
 if(life.hp<=0){die32('交火中倒下');return}
 if(task){task=null;document.body.classList.remove('busy');$('#fade').style.opacity=0}
 if(guideUp)closeGuide();if(panel)panelClose();
 still();resetGunTimers();routePlan=nearSite=null;params.carry=params.crouch=params.run=false;
 const repeated=data.captures>0&&!migrating;
 // The escort staunches blood loss but does not replenish life, energy or hunger.
 life.bleeding=false;
 if(!migrating){
  if(!tickLife(repeated?1.5:.5,'escort'))return;
  gains({energy:repeated?-7:-3});data.captures++
 }
 const box=data.cache||{items:{},ammo:[0,0,0]};
 takeChart33(box);params.carry=false;
 body34().rack=null;body34().cooking={};
 captureKit34(box);
 Object.assign(box,yardPoint32(11,-10));
 if(!box.kit){
  box.kit=true;box.weapon=combat.weapon;box.primary=combat.primary;
  box.loaded=combat.rounds.map(r=>r[0])
 }
 combat.rounds.forEach((r,i)=>{box.ammo[i]+=r[0]+r[1];r[0]=r[1]=0});
 for(const [id,n] of Object.entries(life.bag))box.items[id]=(box.items[id]||0)+n;
 life.bag={};data.cache=box;data.disarmed=true;data.mercy=0;data.refused=false;
 data.captive={phase:'barn',reason,armed:false,exit:'',free:0,scrap:false,ration:!!data.rationTaken,lure:false};
 const f=front31;
 Object.assign(f,{flash:0,close:0,hit:0,grace:0,banner:0,near:null,engaged:false,outsideTime:life.time});
 f.ai.resetWardens();f.actors.forEach(a=>{a.lock=null;a.fire=a.hurt=0});
 Object.assign(player,yardPoint32(-8,10.5),{heading:PI,y:YARD32.y});
 hero.position.set(player.x,player.y,player.z);hero.rotation.y=PI;
 motion.move=motion.run=motion.p=motion.low=motion.aim=motion.armed=0;
 rig.rot=rig.targetRot=rig.rise=0;rig.pitch=rig.targetPitch=.23;rig.zoom=rig.wanted=.87;rig.dist=7.6;
 refreshScene();syncCustody32();traceTravel32();remember();
 if(repeated)say('再次被俘，押送耗时 1 小时 30 分。装备仍在东侧棚屋。',4);
 else if(!drill32)say('被押到西谷仓。武器和行囊都在东侧棚屋。',4)
}
function unpack32(box,got){
 const data=life.field31;
 if(box!==data.cache)return;
 recoverKit34(box,got);
 if(!box.kit)return;
 body34().blanket=false;
 returnChart33(box,got);
 data.disarmed=false;box.kit=false;
 combat.weapon=box.weapon;combat.primary=box.primary;
 for(const [i,n] of box.loaded.entries()){
  combat.rounds[i][0]=n;box.ammo[i]-=n
 }
 if(data.captive)data.captive.armed=true;
 // Leave weapons holstered until the player opts to draw.
 got.push('武器与行囊');syncCustody32()
}
function usable32(s){
 const c=life.field31?.captive;
 if(!c||!s.seconds||s.id==='barn'&&known35('barn'))return false;
 if(s.id==='lure')return c.phase==='yard'&&!c.lure&&gapTo(s)<11&&atStockade32(player.x,player.z);
 return inBarn32()&&!c[s.id]
}
function near32(){
 return spots32.filter(s=>usable32(s)&&(s.id==='lure'||gapTo(s)<1.65)).sort((a,b)=>gapTo(a)-gapTo(b))[0]
}
function act32(s=near32()){
 if(locked()||!life.field31?.captive)return;
 if(work32?.waiting){work32.force=true;work32.waiting=false;return}
 if(work32||routePlan){
  work32=routePlan=null;still();say('已停下',1);return
 }
 if(!s||!usable32(s)){say(inBarn32()?'靠近窗户，或先到右侧找铁片。':'沿东门或篱笆缺口离开营地。');return}
 if(s.id==='boards'&&!life.field31.captive.scrap){
  say('木板钉牢了。窗边右后方的箱子上有铁片。');return
 }
 // Approach the right side of the wall before starting the timed animation.
 if(inBarn32()&&gapTo(s)>.32){toSite(s);return}
 still();awake();
 work32={s,t:0,x:player.x,z:player.z};
 player.heading=Math.atan2(s.fx-player.x,s.fz-player.z);
 if(s.id!=='lure'){rig.targetRot=player.heading-PI;rig.targetPitch=.23}
}
function tickEscape32(dt){
 const data=life.field31,c=data?.captive;
 if(!c||locked()||dt<=0)return;
 if(work32){
  const w=work32,{s}=w;
  if(motion.move>.08||gapTo(w)>.12||!usable32(s)){work32=null;say('动作中断',1);return}
  // A quiet exit can be prepared while a guard walks past. At the
  // last board listen before emerging, with E available to risk it.
  const footsteps=s.id==='boards'&&front31.ai.units.some(e=>isWarden35(e)&&e.hp>0&&gapTo(e)<10);
  if(!w.force&&footsteps&&w.t+dt>=s.seconds-.74){
   w.waiting=true;w.t=s.seconds-.74;return
  }
  w.waiting=false;w.t+=dt;
  if(w.t+1e-7>=s.seconds){
   work32=null;
   if(s.id==='barn'){learn35('barn');say(intelText35('barn'),6)}
   if(s.id==='scrap'){c.scrap=true;say('拿到铁片，可以安静地拆下木板。')}
   if(s.id==='ration'){
    c.ration=data.rationTaken=true;changeQty('bread',1);changeQty('water',1);say('拿到面包和水，打开背包即可食用。')
   }
   if(s.id==='lure'){
    c.lure=true;front31.ai.distract(s.fx,s.fz);gunSfx('stone');say('石子落在西北角。趁看守转身，蹲下绕行。')
   }
   if(s.id==='window'||s.id==='boards'){
    const loud=s.id==='window';
    c.exit=s.id;c.phase='yard';still();
    Object.assign(player,loud?yardPoint32(-9,1.5):yardPoint32(-.5,7.5));
    hero.position.set(player.x,player.y,player.z);
    params.crouch=true;updateToggles();front31.grace=1.3;
    if(loud){front31.ai.noise(player.x,player.z,16);gunSfx('case')}else gunSfx('wood')
    say(loud?'窗栓掉了！看守正在赶来。':'木板已拆下。前面是东门，左侧是装备棚。',2.4)
   }
   remember()
  }
 }
 if(c.phase!=='yard')return;
 const safe=!atStockade32(player.x,player.z,.5)&&!front31.ai.units.some(e=>e.hp>0&&e.hot&&e.sees);
 c.free=safe?c.free+dt:0;
 if(c.free>=8-1e-7){
  data.captive=null;data.escapes=(data.escapes||0)+1;
  syncCustody32();remember();say(data.disarmed?'成功脱身。装备仍在西谷仓，可循地图返回。':'成功脱身，装备已取回。',4)
 }
}
function poseEscape32(){
 pebble32.visible=false;
 if(work32&&!locked())animateWork32();
 if(!canArm32()&&life.field31?.captive)gear.pack.visible=gear.straps.visible=steelCap.visible=beret.visible=false
}
function animateWork32(){
 const {s,t}=work32,u=t/s.seconds;
 if(s.id==='lure'){
  gesture('toss32',u,null,clock);
  if(u<.49)work32.release=handScenes.stone32.getWorldPosition(work32.release||V());
  else{
   const v=(u-.49)/.51;
   const start=work32.release??=arms[0].paw.getWorldPosition(V());
   pebble32.visible=true;
   pebble32.position.set(mix(start.x,s.fx,v),mix(start.y,player.y,v)+24*v*(1-v),mix(start.z,s.fz,v))
  }
 }else if(s.seconds<=1)gesture('pick',u,s.id==='ration'?'bread':'iron32',clock);
 else{
  gesture('pry32',u,s.id,clock);
  // Animate the crossing on the render pose. A reload or interruption
  // keeps the physical controller on the safe side until completion.
  const a=sm(s.seconds-.72,s.seconds,t);
  if(s.id==='window'){hero.position.z-=2.6*a;hero.position.y+=1.26*sin(a*PI)}
  else {hero.position.x+=2.6*a;hero.position.y-=.32*sin(a*PI)}
 }
}
function startDrill32(){
 life.hp=26;capture31('脱逃演练')
}
let pebble32;
function initEscape32(){
 pebble32=mesh(scene,new T.DodecahedronGeometry(.115),0x8a7660,.012);
 pebble32.visible=false;
 for(const s of spots32){
  const pin=document.createElement('button');
  pin.innerHTML=itemIcon(s.icon)+'<span>'+s.label+'</span>';
  if(!s.seconds){pin.className='way32';pin.disabled=true}
  else pin.onclick=()=>act32(s);
  pin.hidden=true;$('#pins32').append(pin);s.pin=pin;
  if(['window','scrap','ration'].includes(s.id)){
   const b=document.createElement('button');
   b.innerHTML=itemIcon(s.icon)+'<span>'+(s.id==='window'?'翻窗':s.id==='scrap'?'找铁片':'拿口粮')+'</span>';
   b.onclick=()=>act32(s.id==='scrap'&&life.field31?.captive?.scrap?spots32[1]:s);
   s.shortcut=b;$('#path32').append(b)
  }
 }
 $('#act32').onclick=()=>act32();
 $('#wrap34').onclick=()=>{
  if(!inBarn32()||work32||locked())return;
  taskStart('wrap34',1.8,'裹紧旧毯',null,null,()=>{
   body34().blanket=true;say('披上了旧毯，取回行军背包时会放下。')
  })
 };
 $('#injury32').onclick=()=>bagMenu('bandage')
}
function renderEscape32(){
 const data=life.field31,c=data?.captive,hide=locked()||combat.range||isDead32();
 $('#trial32').hidden=hide||!drill32||!!front31.near;
 $('#injury32').hidden=hide||!(life.bleeding||life.hp<30&&!c);
 if(!$('#injury32').hidden)put('#injury32',(life.bleeding?'正在失血':'生命垂危')+(getQty('bandage')?' · 包扎':' · 归零清档'));
 const hud=$('#escape32');hud.hidden=hide||!c;
 if(hud.hidden)return;
 const barn=inBarn32(),near=near32(),wait=work32||routePlan;
 $('#wrap34').hidden=!barn||!!wait||body34().blanket;
 const safe=c.free>0;
 const exit=gapTo(spots32[5])<gapTo(spots32[6])?spots32[5]:spots32[6];
 const line=s=>bearing31(s)+' '+s.label+' '+Math.ceil(gapTo(s))+' m';
 let title=barn?'被俘 · 西谷仓':safe?'正在脱离追捕　'+Math.ceil(8-c.free)+' 秒':
  atStockade32(player.x,player.z,.5)?line(exit):'甩开追兵';
 let hint=barn?'翻窗 4 秒，有声　·　铁片拆板 10 秒，安静':
  safe?'保持隐蔽，别让看守看见你':c.armed?'装备已取回 · 离营后隐蔽 8 秒':
  data.cache?bearing31(data.cache)+' 装备棚 '+Math.ceil(gapTo(data.cache))+' m　·　也可空手离营':'离营后隐蔽 8 秒';
 if(work32?.waiting){title='板外有脚步声';hint='等看守走远再出去，移动可取消'}
 else if(work32){title=work32.s.label+'　'+Math.max(.1,work32.s.seconds-work32.t).toFixed(1)+' 秒';hint='移动或再按一次即可停止'}
 else if(routePlan){title='前往 · '+routePlan.stop.label;hint='移动即可停止'}
 else if(barn&&c.scrap)hint='已有铁片 · 拆板安静，翻窗会惊动看守';
 else if(!barn&&!safe&&front31.close>0)hint='看守就在身后，快跑！';
 put('#orderTitle32',title);put('#orderHint32',hint);
 const btn=$('#act32');
 btn.hidden=!!front31.near||!wait&&!near;
 if(!btn.hidden)put('#act32',(innerWidth>850?'E　':'')+(work32?.waiting?'冒险钻出':wait?'停止':near.label));
 $('#path32').hidden=!barn||!!wait;
 $('#meter32').hidden=!work32&&!safe;
 if(work32||safe)$('#meter32 i').style.width=100*(work32?work32.t/work32.s.seconds:c.free/8)+'%';
 for(const s of spots32){
  const pin=s.pin;pin.hidden=true;
  if(s.shortcut){
   s.shortcut.hidden=s.id==='ration'&&c.ration;
   if(s.id==='scrap'&&s.prev!==c.scrap){s.prev=c.scrap;s.shortcut.querySelector('span').textContent=c.scrap?'拆木板':'找铁片'}
  }
  if(wait||combat.aim||s===near||safe)continue;
  if(s.seconds?!usable32(s):barn)continue;
  const q=screenPoint31(V(s.id==='lure'?s.x:s.fx,YARD32.y+(s.seconds?(s.seconds>1?3.3:1.6):3.8),s.id==='lure'?s.z:s.fz),62);
  if(q&&q.y>75&&q.y<innerHeight-90)placeTag31(pin,q)
 }
}
