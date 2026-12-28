// 晒谷院 · 物资的去向只由模拟决定。重画、暂停、读档不发放物品。
const sxSupplies={
 flask:{x:22.81,z:22.05},gauze:{x:20.08,z:3.54},bread:{x:-7.42,z:-6.44}
};
function initGoodsSX(d){
 Object.assign(d.bag,{flask:false,gauze:false,clean:false,foodGone:false,ate:false});
 d.player.cold=.43;
}
function nearGoodsSX(){
 const p=sx.player,b=sx.bag;
 if(SX_LOOK&&!b.apples&&p.z>16.45&&Math.hypot(p.x-13.13,p.z-17.84)<2.45)return ['apples','捡起落果，挑好的吃'];
 if(!b.flask&&p.x<23.18&&gapSX(p,sxSupplies.flask)<2.05)return ['flask','摘下挂在栏杆上的水壶'];
 // The pouch hangs inside, on the east jamb. The ledger stays usable on the desk.
 if(!b.gauze&&p.z<3.86&&p.x<20.8&&gapSX(p,sxSupplies.gauze)<1.92)return ['gauze','取一卷干净的纱布'];
 return null
}
function useGoodsSX(a){
 const b=sx.bag;
 if(a==='apples'&&!b.apples){
  b.apples=true;sx.player.energy=Math.min(100,sx.player.energy+16);
  noteSX('只有一颗没磕坏。缓了口气，还是没吃饱。',4)
 }else if(a==='flask'&&!b.flask){
  b.flask=true;b.water++;
  noteSX('水壶里还剩半壶 · 跑不动时可以喝',4)
 }else if(a==='gauze'&&!b.gauze){
  b.gauze=b.clean=true;b.roll++;
  noteSX('净纱还干着 · 下次包扎先用，伤口能裹得更好',4.5)
 }else if(a==='coat'&&!b.coat){
  b.coat=true;
  noteSX('披上干外套 · 肩膀暖了，伏着也能缓过劲',4)
 }else if(a==='food'&&!b.food&&!b.foodGone){
  b.food=true;
  noteSX(sxTouch?'半块冷饼 · 在家书里吃，能多跑一段':'半块冷饼 · 按 G 吃掉，能多跑一段',4)
 }else if(a==='paper'&&!b.road){
  b.road=true;
  rememberSX('路单背图　17:40 计划发车，秤房门前向东过桥，粮送井台。沿院北横路向西也能到河边。');
  noteSX('秤房门外是车道。车开走，西窗就望得到柴房。',5)
 }else return false;
 return true
}
function eatGoodsSX(){
 const b=sx.bag,p=sx.player;
 if(!b.food||b.ate)return;
 b.ate=true;p.energy=Math.min(100,p.energy+40);
 noteSX('慢慢咽下冷饼 · 胃里有底，跑起来更耐久');
 eventSX('eat','food')
}
function tickGoodsSX(p,dt,run,moved,wet){
 const b=sx.bag;
 // A wrap has to finish. A cancelled wrap or applying pressure cannot spend sterile gauze.
 if(b.clean&&b.wrapping&&p.bound&&!p.wrap&&b.roll<b.beforeRoll){
  b.clean=false;p.hp=Math.min(76,p.hp+5);
  noteSX('净纱扎紧了 · 左臂没那么疼了');eventSX('cleanWrap',p.hp)
 }
 b.wrapping=!!p.wrap;
 if(p.wrap)b.beforeRoll=b.roll;
 // Wet clothes retain some chill in the breeze, but neither exposure nor hunger
 // inflicts damage. Waiting unprovisioned is slower, never blocked.
 if(!wet&&!b.coat)p.cold=Math.max(.22,p.cold);
 if(wet&&b.coat)p.cold=Math.max(0,p.cold-.010*dt);
 let change=0;
 if(run)change=b.ate?2.5:0;
 else if(moved){
  change=b.ate?.32:-.24;
  if(p.prone>.5)change+=b.coat?.68:-.43;
 }else{
  change=(b.ate?.55:-.65)+(b.coat?.7:-.6*p.cold);
 }
 p.energy=clamp(p.energy+dt*change,0,100);
 // Only the actual porter, stooping next to the scale for a late load, can take it.
 const oak=sx.units[3];
 if(!b.food&&!b.foodGone&&sx.truck.loaded>=8&&freeDutySX(oak)&&oak.pose==='stoop'&&
    oak.wait>.82&&gapSX(oak,sxSupplies.bread)<1.52){
  b.foodGone=true;eventSX('foodGone',oak.id)
 }
}
function goodsTextSX(){
 const b=sx.bag;
 return [b.coat?'干衣挡风':sx.player.cold>.2?'衣服还潮':'',b.ate?'垫了肚子，跑得更久':'空腹，歇得慢',
  b.clean?'下次先用净纱':'',b.road?'抄了路单':''].filter(Boolean).join('　')
}
function goodsHudSX(){
 const p=sx.player,b=sx.bag;
 if(p.bleed||p.energy<18)return '';
 if(b.food&&!b.ate)return sxTouch?'家书里有半块冷饼':'G 吃饼 · 跑得更久';
 if(b.clean&&!p.bound)return sxTouch?'可用净纱包扎':'B 包扎 · 还有净纱';
 if(p.cold>.57&&!b.coat)return '衣服湿冷 · 需要干衣';
 if(p.energy<42&&!b.ate)return '空腹 · 歇得慢';
 return ''
}

// Small removable props. Persistent meshes are toggled from the current bag on each draw,
// avoiding duplicate fittings on a restart, a previous checkpoint or an in-page retry.
let goodsMeshesSX=null;
function makeGoodsSX(){
 const {flask,gauze}=sxSupplies;
 const hook=group(scene,flask.x,heightSX(23.12,22.016),flask.z);
 const bottle=pieceDutySX(hook,'珐琅水壶',g=>{
  cord(g,0x7c492d,[[.35,1.29,.14],[-.025,1.17,.19],[-.12,.86,.12]],.032);
  cord(g,0x7c492d,[[.35,1.29,-.14],[.185,1.04,-.11],[.14,.82,-.12]],.032);
  oval(g,0x477477,0,.69,0,.24,.295,.16,.014);
  oval(g,0xa8cfb3,0,.705,0,.216,.26,.168,.007);
  box(g,0x81472f,0,.68,0,.09,.52,.344,.035,.006);
  box(g,0xf0c56d,0,.71,.176,.107,.087,.028,.012,.004);
  box(g,0x405960,0,.97,0,.15,.124,.135,.04,.01);
  box(g,0xc37c48,0,1.049,0,.19,.087,.173,.022,.008)
 });
 bottle.rotation.y=-.65;
 const bag=group(scene,gauze.x,1.48,3.735);
 bag.rotation.y=Math.PI;
 pieceDutySX(bag,'急救袋',g=>{
  box(g,0x603a2a,0,.44,0,.13,.13,.235,.02);
  cord(g,0x9a6947,[[-.25,.17,.055],[0,.45,.08],[.25,.17,.055]],.031);
  box(g,0x8e6a46,0,-.08,0,.72,.54,.23,.067);
  box(g,0xc08c52,0,-.055,.094,.68,.44,.172,.047);
  box(g,0xffdf8e,0,.046,.181,.68,.061,.024,.008,.004);
  // A stitched diamond and loose white rolls distinguish first aid from the ledger.
  box(g,0xffe6b7,0,-.086,.189,.169,.169,.024,.012,.004).rotation.z=PI*.25
 });
 const rolls=pieceDutySX(bag,'净纱',g=>{
  for(let i=-1;i<=1;i++){
   const roll=group(g,.189*i,.192,.071);
   roll.rotation.z=-i*.16;
   turned(roll,0xfff6d9,[[.037,.039],[.09,.039],[.092,.147],[.086,.158],[.027,.158],[.027,.098]],.94,.005);
   turned(roll,0xdab480,[[.093,.083],[.093,.102]],.94,.002)
  }
 });
 // Outside the doorway, a faded dressing symbol on the same stock as the pouch.
 // A player can recognise the room from the opposite side of the orchard wall.
 pieceDutySX(scene,'过秤房 · 旧救护木牌',g=>{
  box(g,0x75503b,23.47,2.17,4.165,1.28,1.19,.105,.05,.014);
  box(g,0xe8c28a,23.47,2.17,4.228,1.12,1.025,.034,.012,.008);
  const emblem=group(g,23.47,2.17,4.258);emblem.rotation.z=.64;
  box(emblem,0xfff7d6,0,0,0,1.04,.354,.04,.018,.005);
  box(emblem,0x508d8b,0,0,.029,.366,.312,.033,.01,.003);
  for(const s of [-1,1])for(const h of [-1,1])oval(emblem,0x9e7852,.344*s,.07*h,.024,.024,.023,.011,0)
 });
 pieceDutySX(scene,'路单背面的河弯',g=>{
  box(g,0xffe6a5,22.61,1.328,2.195,.45,.021,.517,.006,.004);
  cord(g,0x539ca4,[[22.45,1.347,2.39],[22.58,1.347,2.18],[22.76,1.347,1.99]],.023);
  box(g,0x94623c,22.604,1.361,2.148,.194,.014,.062,.003,.003).rotation.y=-.55
 });
 return {bottle,rolls}
}
function drawGoodsSX(){
 const b=sx.bag,g=goodsMeshesSX??=makeGoodsSX();
 if(looseApplesSX)looseApplesSX.visible=!b.apples;
 g.bottle.visible=!b.flask;g.rolls.visible=!b.gauze;
 // The road sheet stays in its owner's ledger. The player takes a copy.
 breadSX.position.x=sxSupplies.bread.x+7.93;
 breadSX.visible=!b.food&&!b.foodGone
}
