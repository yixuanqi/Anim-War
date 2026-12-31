// 双溪河 · D2.3 河谷运输队。只把任务、实体和物件去向写入存档。
// 时间是开工意图，工时按在岗秒数累积。即使镜头从未看向院内也正常工作。
const dutyActorsSX=new Map();
let dutyPropsSX=null;
function initDutySX(d){
 function unit(id,name,role,x,z,yaw){
  return {id,name,role,x,z,yaw,hp:80,speed:0,mode:'duty',job:'当班',pose:'idle',
   wait:0,post:0,sack:false,riding:false,gone:false};
 }
 d.units=[
  unit('guard','警卫','guard',9,3,1.57),
  unit('driver','石榴','driver',2.2,2.1,Math.PI),
  unit('man','小满','porter',-5,-6.25,Math.PI),
  unit('oak','大栎','porter',-4.3,.7,1.57),
  unit('clerk','记账员','clerk',15,0,-1.57),
  unit('patient','绒生','patient',-4.8,4.6,0)
 ];
 d.units[5].job='候送'; d.units[5].hp=25;
 d.door={x:-12,z:0,y:heightSX(-12,0)+1.4,yaw:0,tilt:0,phase:'shut',
  hands:['man','oak'],onBoard:false,work:0,lift:0,stop:0,needHelp:0};
 d.truck={x:0,z:0,yaw:0,phase:'parked',loaded:0,tool:true,toolTime:0,broken:false,travel:0};
 // 18 袋登记，12 袋上车，6 袋留在底层。逐袋转交，两个搬运兵不能认领同一袋。
 d.freight={left:17,loose:[]};
 d.units[3].sack=true;
}
function presentDutySX(e){return !!e&&e.hp>0&&!e.gone&&!e.riding}
function freeDutySX(e){return presentDutySX(e)&&e.mode==='duty'}
function faceDutySX(e,yaw,pose='idle'){
 e.speed=0;e.yaw=yaw;e.pose=pose;return true;
}
function goDutySX(e,x,z,dt,job,speed=1.48,tol=.19){
 e.job=job;e.pose='idle';
 return goSX(e,x,z,dt,speed,tol);
}
function shiftDutySX(e,dt,list,job,pose){
 const [x,z,yaw,seconds]=list[e.post%list.length];
 if(!goDutySX(e,x,z,dt,job))return;
 faceDutySX(e,yaw,pose);
 e.wait+=dt;
 if(e.wait>=seconds){e.wait=0;e.post=(e.post+1)%list.length}
}
function loadDutySX(d,e,dt){
 const t=d.truck,f=d.freight,man=e.id==='man';
 if(e.sack){
  const ready=goDutySX(e,-4.22,man?-.72:.72,dt,'送粮上车',1.13);
  e.pose='sack';
  if(!ready)return;
  faceDutySX(e,Math.PI/2,'stack');e.wait+=dt;
  if(e.wait>=2.7){
   e.sack=false;e.wait=0;t.loaded++;
   eventSX('grain',t.loaded);
  }
 }else if(t.loaded+d.units.filter(v=>v.sack).length<12&&f.left>6){
  if(!goDutySX(e,man?-5:-6.2,man?-6.25:-6.3,dt,'扛起粮袋'))return;
  faceDutySX(e,Math.PI,'stoop');
  e.wait+=dt;
  if(e.wait>=2.2){e.sack=true;e.wait=0;f.left--}
 }else{
  if(goDutySX(e,man?-5.9:-2.55,man?3.15:2.26,dt,man?'给绒生喂水':'捆扎车粮')){
   faceDutySX(e,man?.6:Math.PI,man?'tend':'tie');
   e.wait=0;
  }
 }
}
// 两头用同一段位移，门只追随真正抵达提手的搬运者。掉落后必须回到原地重抬。
function liftDutySX(d,pair,patient,dt){
 const b=d.door;
 if(b.phase==='bed')return;
 if(!presentDutySX(patient)||patient.transferred||!pair.every(freeDutySX)){
  if(b.phase==='carry'){
   b.phase='down';b.lift=0;b.y=heightSX(b.x,b.z)+.095;
   eventSX('doorDown',{x:b.x,z:b.z,onBoard:b.onBoard});
  }
  return;
 }
 if(b.phase==='shut'){
  const q=Math.max(0,Math.min(1,(b.work-5)/2.6));
  const ready=pair.map((e,i)=>{
   const done=goDutySX(e,-11+q*.5,(i?1:-1)*(.78+q*1.05),dt,
    i?'托住门沿':q?'卸下门板':'敲平铁钉',1.7,.21);
   if(done)faceDutySX(e,-Math.PI/2,i?'tie':'hammer');
   return done;
  });
  if(!ready.every(Boolean))return;
  if(!b.work){
   eventSX('hammer','小心钉子');
   sayDutySX(d,-12,0,'小满低声说「慢点，小心钉子。」');
  }
  b.work+=dt;
  b.tilt=q*Math.PI/2;
  b.x=-12+1.57*q;
  b.y=heightSX(b.x,b.z)+1.4-.47*q;
  if(q>=1){
   b.phase='carry';b.lift=1;
   eventSX('doorOff',b.hands.slice());
  }
  return;
 }
 const target=b.onBoard?[2.6,11.6]:[patient.x,patient.z];
 const dx=target[0]-b.x,dz=target[1]-b.z,dist=Math.hypot(dx,dz);
 const len=b.phase==='carry'&&b.lift>=1?Math.min(dist,dt*(b.onBoard?.86:1.06)):0;
 const x=b.x+(dist?dx/dist*len:0),z=b.z+(dist?dz/dist*len:0);
 let ready=true;
 for(let i=0;i<2;i++){
  const e=pair[i];
  const at=goDutySX(e,x,z+(i?1:-1)*1.83,dt,
   b.phase==='down'?'重新抬门':b.onBoard?'送绒生到棚下':'抬门接绒生',1.5,.045);
  const holding=Math.hypot(e.x-x,e.z-z-(i?1:-1)*1.83)<.125;
  if(!at&&!holding)ready=false;
  if(holding){e.yaw=i?Math.PI:0;e.pose='bear'}
 }
 if(!ready)return;
 if(b.phase==='down'){b.phase='carry';eventSX('doorUp',b.hands.slice())}
 b.x=x;b.z=z;
 b.lift=Math.min(1,b.lift+dt/.95);
 if(dist<.06){
  b.stop+=dt;
  b.lift=Math.max(0,1-b.stop/.94);
  if(b.stop>3.6){
   if(!b.onBoard){b.onBoard=true;eventSX('patientLift',patient.id)}
   else {b.phase='bed';eventSX('patientSafe',patient.id)}
   b.stop=0;
  }
 }
 b.y=heightSX(b.x,b.z)+.095+.835*b.lift;
 if(b.onBoard){
  patient.x=b.x;patient.z=b.z;patient.speed=0;
  patient.job=b.phase==='bed'?'棚下养伤':'门板担架';
 }
}
function driveDutySX(d,driver,oak,dt){
 const t=d.truck;
 if(t.phase==='gone')return;
 if(t.route24){convoyStep24(d,dt);return}
 if(t.phase==='parked'){
  if(freeDutySX(driver)){
   if(d.time>=1000&&t.tool){
    if(goDutySX(driver,-1.45,2.22,dt,'给担架腾地方')){
     faceDutySX(driver,Math.PI,'tie');
     t.toolTime+=dt;
     if(t.toolTime>=3.6){t.tool=false;eventSX('toolDown','石榴')}
    }
   }else if(d.time>=1055){
    if(goDutySX(driver,1.92,2.2,dt,'登车等大栎'))faceDutySX(driver,Math.PI,'tie');
   }else shiftDutySX(driver,dt,[[2.2,2.1,Math.PI,15],[3.95,2.25,-2.6,5],
    [.3,2.1,Math.PI,12],[-1.75,2.14,Math.PI,10]],'检修车轮','tie');
  }
  if(d.time<1060||!freeDutySX(driver)||t.broken||t.tool||t.loaded<12||
   Math.hypot(driver.x-1.92,driver.z-2.2)>.35||
   !freeDutySX(oak)||Math.hypot(oak.x+3.95,oak.z-1.9)>.35)return;
  t.phase='depart';
  driver.riding=oak.riding=true;
  driver.job='开车出院';oak.job='押车北上';
  eventSX('depart',t.loaded);
  sayDutySX(d,0,0,'石榴招手「大栎，上车！小满，你陪着他。」');
 }
 if(t.broken||driver.hp<=0||!driver.riding||driver.gone)return;
 // 东侧院门，先让车头拐入横路，过秤房再离开院区。
 t.travel+=dt;
 const x=t.x+Math.min(3.45,t.travel*1.25)*dt;
 const u=Math.min(x/9.5,1);
 const nextZ=6.2*u*u*(3-2*u);
 if(convoyYield24(d,x,nextZ,-Math.atan(6.2*6*u*(1-u)/9.5))){t.travel=0;return}
 t.meters24=(t.meters24||0)+Math.hypot(x-t.x,nextZ-t.z);
 t.x=x;t.z=nextZ;
 t.yaw=-Math.atan(6.2*6*u*(1-u)/9.5);
 convoyCrew24(d);
 if(x>34){
  t.phase='approach';t.route24=true;t.layer='land';
  eventSX('yardExit',[driver.id,oak.id]);
 }
}

function sayDutySX(d,x,z,text){
 if(d.player&&Math.hypot(d.player.x-x,d.player.z-z)<17)noteSX(text);
}
function tickDutySX(d,dt){
 const at=id=>d.units.find(e=>e.id===id);
 const b=d.door,t=d.truck,f=d.freight;
 const guard=at('guard'),man=at('man'),oak=at('oak'),clerk=at('clerk'),driver=at('driver'),patient=at('patient');
 for(const e of d.units){
  if(!freeDutySX(e)){
   if(e.sack){
    f.loose.push({x:e.x,z:e.z});e.sack=false;e.wait=0;
    eventSX('grainDown',e.id);
   }
   e.pose='idle';
  }
 }
 // 遇警掉落的袋子归原地，恢复当班后先捡起，再去领新粮。
 for(const e of [man,oak]){
  if(!freeDutySX(e)||e.sack)continue;
  const i=f.loose.findIndex(p=>Math.hypot(e.x-p.x,e.z-p.z)<.55);
  if(i>=0){f.loose.splice(i,1);e.sack=true}
 }
 const needs=!t.route24&&d.time>=1000&&presentDutySX(patient)&&!patient.transferred&&b.phase!=='bed';
 let pair=b.hands.map(at);
 if(needs&&pair.filter(presentDutySX).length===1&&freeDutySX(guard)&&!pair.includes(guard)){
  b.needHelp+=dt;
  if(b.needHelp>14){
   b.hands=b.hands.map(id=>presentDutySX(at(id))?id:guard.id);
   pair=b.hands.map(at);eventSX('relief',guard.id);
  }
 }
 const hauling=needs&&pair.every(presentDutySX);
 if(!d.camp7&&freeDutySX(guard)&&!(hauling&&pair.includes(guard))){
  shiftDutySX(guard,dt,t.phase==='parked'?
   [[9,3,1.57,SX_LOOK?9:12],[8,-6,-2.35,10],[2,-11,-1.5,3],[-11,-11,-1.72,9],
    [2,-11,1.49,3],[8,-6,2.41,11],[10.5,6,.26,6],[7.42,13,.06,4],[10.4,6,-1.4,5]]:
   [[10,8,1.65,16],[9,3,-1.82,14],[8,-6,3,18]],'守院门','watch');
 }
 if(freeDutySX(clerk)){
  // Finish the route around the grain platform instead of cutting diagonally
  // across its blocked footprint when the departure ledger is requested.
  if(d.time>=1048&&(!clerk.post||clerk.post>=14||clerk.returning)){
   if(!clerk.returning){clerk.returning=true;clerk.post=0;clerk.wait=0;eventSX('ledger','回秤房')}
   shiftDutySX(clerk,dt,[[15,0,-Math.PI/2,64],[20.1,2.4,Math.PI/2,14],
    [18,5.3,-1.41,9]],'回来复核账本','stamp');
  }else shiftDutySX(clerk,dt,[[15,0,-Math.PI/2,SX_LOOK?3.5:13],[20.1,2.4,Math.PI/2,SX_LOOK?3.5:14],
   [18,5.45,0,0],[10.8,5.42,0,0],[6,-4,0,0],[-1,-5,0,0],[-9.66,-5,0,0],[-9.66,-8.6,0,0],
   [-8,-8.5,0,21],[-9.66,-8.6,0,0],[-9.66,-5,0,0],[-1,-5,0,0],[6,-4,0,0],[10.8,5.42,0,0],[18,5.45,0,0]],'过秤盖章','stamp');
  if(SX_LOOK&&clerk.speed>0){
   clerk.pose='ledger';
   clerk.job=clerk.returning||yardOfficeSX(d)==='return'?'回房对账':'去秤台复核'
  }
 }
 if(hauling&&pair.some(e=>e.sack)){
  for(const e of pair)if(freeDutySX(e)){
   if(e.sack)loadDutySX(d,e,dt);
   else faceDutySX(e,-Math.PI/2);
  }
 }else if(!t.route24&&d.time>=1000)liftDutySX(d,pair,patient,dt);
 for(const e of [man,oak]){
  if(!freeDutySX(e)||hauling&&pair.includes(e))continue;
  if(t.route24&&(e===oak||['yard','south','gone'].includes(t.phase)))continue;
  if(SX_LOOK&&e===man&&yardSipSX(d,e,patient,dt))continue;
  if(t.phase==='parked'&&(t.loaded<12||e.sack)){
   if(!e.sack&&f.loose.length){
    const p=f.loose[0];
    if(goDutySX(e,p.x,p.z,dt,'捡回掉落的粮袋')){f.loose.shift();e.sack=true}
   }else loadDutySX(d,e,dt);
  }else if(e===oak&&d.time>=1055){
   if(goDutySX(e,-3.95,1.9,dt,'等车长'))faceDutySX(e,1.57,'tie');
  }else if(e===man&&presentDutySX(patient)&&!patient.transferred){
   if(goDutySX(e,patient.x-1.65,patient.z,dt,'照看绒生'))faceDutySX(e,1.57,'tend');
  }else if(t.phase==='parked'){
   if(goDutySX(e,-2.55,2.26,dt,'捆扎车粮'))faceDutySX(e,Math.PI,'tie');
  }
 }
 if(d.camp7)tickCamp7(d,dt,hauling&&pair.includes(guard));
 driveDutySX(d,driver,oak,dt);
 if(D24BANK){riverDuty24(d,dt);stepHaul24(d,dt)}
 if(SX_LOOK&&freeDutySX(driver))yardWheelSX(d,driver);
}

function grainPileSX(f){
 const a=[];
 for(let i=0;i<f.left-6;i++){
  a.push({x:-6.23+i%3*1.223,y:.743+Math.floor(i/6)*.474,z:-8.43+(Math.floor(i/3)%2)*.805});
 }
 return a;
}
// Props use the same ink, vertex colour batch and joint solver as the patrol.
const dutyPartsSX=new Map();
function pieceDutySX(parent,key,draw){
 let part=dutyPartsSX.get(key);
 if(!part){
  part=new T.Group();draw(part);fieldKit.rigid(part);dutyPartsSX.set(key,part);
 }
 const node=part.clone();node.name=key;parent.add(node);return node;
}
function bagDutySX(p){
 box(p,0xdba565,0,0,0,.91,.46,.67,.19,.011);
 for(const s of [-1,1]){
  box(p,0xf4ce8d,s*.235,0,0,.075,.468,.691,.034,.005);
  box(p,0xbd7543,s*.205,0,0,.022,.474,.695,.01,0);
  oval(p,0xeac17a,s*.44,.09,.032,.102,.086,.167,.006);
 }
 box(p,0xfae3a5,0,.231,0,.236,.022,.275,.01,.003);
 for(let i=-1;i<2;i++)box(p,0x995234,i*.045,.244,.01,.024,.012,.109,.004,0);
}
function caseDutySX(p,ammo=false){
 box(p,ammo?0x586448:0x894739,0,0,0,.93,.44,.49,.055);
 box(p,ammo?0xa4ae69:0xb85b3b,0,.187,0,.962,.115,.51,.034);
 if(ammo){
  box(p,0xf6c151,0,.102,0,.948,.068,.506,.012,.004);
  box(p,0xffdd8a,0,.025,.259,.18,.15,.037,.012,.004)
 }
 for(const s of [-1,1]){
  box(p,0x523439,s*.31,0,0,.071,.49,.526,.016,.005);
  box(p,0xe4a950,s*.31,.073,.27,.105,.122,.027,.01);
  box(p,0x583c38,s*.129,.292,0,.045,.113,.079);
 }
 box(p,0x674233,0,.351,0,.32,.052,.074);
}
// Both the regular crew and a relief worker take the same batched prop.
function hammerDutySX(root){
 return pieceDutySX(root,'小锤',p=>{
  box(p,0xb6784f,0,.079,0,.059,.412,.069,.022);
  box(p,0x4c4956,0,.254,0,.12,.13,.282,.028);
  box(p,0x9c9389,0,.254,.126,.123,.132,.061,.015);
 });
}
function dressDutySX(a,e){
 const root=a.root;
 a.arms=[-1,1].map((s,i)=>({
  s,upper:root.children.filter(o=>o.name==='sleeve')[i],fore:root.children.filter(o=>o.name==='cuff')[i],
  // Bind by side in the factory's neutral stance, before a fall can cross the legs.
  bootSX:root.children.find(o=>o.name==='boot'&&o.position.x*s>0),
  thighSX:root.children.find(o=>o.name==='thigh'&&o.position.x*s>0),
  paw:pieceDutySX(root,'棕皮手套',p=>oval(p,0x542e25,0,0,0,.115,.113,.133,.009))
 }));
 if(e.role==='porter')a.bag=pieceDutySX(root,'麻袋',bagDutySX);
 if(SX_LOOK&&e.id==='man')a.cup=pieceDutySX(root,'搪瓷杯',p=>{
  box(p,0xefe4c7,0,.066,0,.145,.162,.155,.046);
  box(p,0x355670,0,.149,0,.154,.025,.164,.012);
 });
 if(e.role==='porter'||SX_LOOK&&e.role==='driver')a.hammer=hammerDutySX(root);
 if(e.id==='driver')pieceDutySX(a.head,'石榴的护目镜',p=>{
  for(const s of [-1,1]){
   oval(p,0x714337,s*.243,.298,.509,.221,.14,.095);
   oval(p,0x8db9bc,s*.243,.307,.551,.173,.102,.071);
   oval(p,0xe4f7f1,s*.243-.048,.338,.616,.049,.021,.011,0);
  }
  box(p,0x603f36,0,.302,.564,.164,.053,.055);
 });
 if(e.role==='clerk'){
  a.book=pieceDutySX(root,'路单',p=>{
   box(p,0x793b2d,0,0,0,.533,.063,.414,.023);
   box(p,0xffe6ad,0,.045,0,.461,.032,.351,.014,.003);
   for(let i=0;i<4;i++)box(p,0xb68d61,-.039,.063,.107-i*.068,.293,.009,.02,.002,0);
   box(p,0xb24d38,.179,.065,.093,.07,.01,.077,.004,0);
  });
  a.stamp=pieceDutySX(root,'铜印',p=>{
   box(p,0x733626,0,-.027,0,.084,.215,.079,.023);
   box(p,0xf3bd5b,0,-.128,0,.141,.067,.14,.018);
  });
 }
 if(e.id==='north24'){
  pieceDutySX(a.head,'北坡伤兵的头巾',p=>{
   const wrap=group(p,0,.21,0);wrap.rotation.z=-.14;
   oval(wrap,0xdce1c6,0,0,0,.722,.117,.678,.008);
   oval(wrap,0x9c513d,-.366,.001,.565,.108,.057,.054,.004)
  })
 }
 if(e.id==='patient'){
  pieceDutySX(a.head,'绒生的绷带',p=>{
   for(const s of [-1,1]){
    const eye=group(p,.228*s,.002,.462);eye.rotation.y=s*.342;
    oval(eye,0x939db0,0,0,.01,.088,.095,.042,0);
    oval(eye,0x402c29,0,-.017,.049,.067,.013,.009,0).rotation.z=.12*s;
   }
   const wrap=group(p,0,.137,0);wrap.rotation.z=.129;
   oval(wrap,0xffeec9,0,0,0,.719,.102,.676,.007);
   oval(wrap,0xaf6654,.385,-.012,.555,.096,.045,.044,0);
  });
  pieceDutySX(a.body,'棉毯',p=>{
   box(p,0xc37746,0,-.085,.136,1.06,1.036,.523,.196);
   for(const y of [-.438,.251,.301])box(p,0xf7ce84,0,y,.137,1.064,.043,.542,.021,.002);
  });
 }
}
function setupDutySX(d){
 for(const actor of dutyActorsSX.values())scene.remove(actor.root);
 dutyActorsSX.clear();
 if(dutyPropsSX)scene.remove(dutyPropsSX);
 dutyPropsSX=group(scene);
 const p=dutyPropsSX;
 p.box=pieceDutySX(p,'工具箱',caseDutySX);
 p.cargo=group(p);
 p.sacks=Array.from({length:12},()=>pieceDutySX(p.cargo,'麻袋',bagDutySX));
 p.stack=Array.from({length:12},()=>pieceDutySX(p,'麻袋',bagDutySX));
 p.drops=[pieceDutySX(p,'麻袋',bagDutySX),pieceDutySX(p,'麻袋',bagDutySX)];
 p.pad=pieceDutySX(p,'铺盖',g=>{
  box(g,0x937350,0,0,0,1.24,.095,2.44,.045);
  box(g,0xe2b579,0,.093,-.62,1.06,.18,.56,.083);
 });
 setupHaul24(p);
 if(d.camp7)campScene7(p);
 for(const [index,e] of d.units.entries()){
  const actor=makeSentry31(index);
  actor.root.name=e.name;actor.body=actor.root.getObjectByName('tunic');
  actor.rifle=actor.root.getObjectByName('rifle');
  actor.x=e.x;actor.z=e.z;actor.yaw=e.yaw;actor.down=0;actor.beat=0;actor.offset=index*2.67;
  actor.tail=actor.body.getObjectByName('tail');
  dressDutySX(actor,e);
  if(d.camp7)uniform7(actor,e);
  dutyActorsSX.set(e.id,actor);
 }
}
function freightDutySX(d){
 const p=dutyPropsSX,t=d.truck;
 p.cargo.visible=t.phase!=='gone';convoyPose24(p.cargo,t);
 drawHaul24(d,p);
 if(d.camp7)drawCamp7(d,p);
 p.sacks.forEach((bag,i)=>{
  bag.visible=i<t.loaded;
  bag.position.set(-1.93+i%2*1.07,2.095+Math.floor(i/6)*.478,((i>>1)%3-1)*.72);
  bag.rotation.y=.045*Math.sin(i*4);
 });
 p.drops.forEach((bag,i)=>{
  const q=d.freight.loose[i];bag.visible=!!q;
  if(q)bag.position.set(q.x,heightSX(q.x,q.z)+.236,q.z);
 });
 const stack=grainPileSX(d.freight);
 p.stack.forEach((bag,i)=>{
  const q=stack[i];bag.visible=!!q;
  if(q){bag.position.set(q.x,q.y,q.z);bag.scale.set(1.12,1,1.09)}
 });
 p.pad.position.set(-4.8,heightSX(-4.8,4.6)+.055,4.6);
 const f=t.tool?clamp((t.toolTime-1.7)/1.82,0,1):1;
 p.box.rotation.z=.1*Math.sin(2*Math.PI*f);
 p.box.position.set(-.22-f*.44,heightSX(0,0)+2.09+.991*Math.sin(Math.PI*f)-1.848*f,.59+2.54*f);
}
function workPoseSX(d,e,a,dt,frame){
 const patient=e.id==='patient',pose=e.pose,clock=d.sec;
 const armed=e.role==='guard'&&(e.mode!=='duty'||!['tie','hammer','bear','eat7','rest7','dice7'].includes(pose));
 a.rifle.visible=armed;
 const working=!armed&&(e.hp>0||patient);
 if(a.bag)a.bag.visible=working&&!!(e.sack||e.relayBag);
 if(a.hammer)a.hammer.visible=working&&pose==='hammer';
 if(a.book){
  a.book.visible=working&&(pose==='stamp'||pose==='ledger');
  a.stamp.visible=working&&pose==='stamp'
 }
 if(a.cup)a.cup.visible=working&&pose==='tend';
 for(const arm of a.arms)arm.paw.visible=working;
 if(!working)return;
 const stack=pose==='stack'?sm(.2,2.57,e.wait):0,pound=(Math.sin(clock*9.5)+1)*.5;
 const nod=pose==='tend'||pose==='stoop',bendDown=pose==='bear'?1-d.door.lift:0;
 const tilt=(nod?.41+.1*Math.sin(clock*3):pose==='tie'?.19:.016)+bendDown*.5;
 if(patient){
  a.body.rotation.z=.048;a.head.rotation.z=-.21;a.head.rotation.y=-.26;
  if(D24BANK&&useMotionFix&&motionPassSX.worker){
   // On the cot local +Z points up. Fold the tail alongside the blanket,
   // put the heels down and rest the head clear of the stretcher.
   a.body.rotation.x=.118;a.body.position.z=-.093+(e.hp>0?.005*sin(clock*1.9):0);
   a.tail.position.set(.13,-.04,-.145);a.tail.rotation.set(0,-1.5,0);
   for(const arm of a.arms){
    arm.bootSX.position.z=-.358+arm.s*.035;
    arm.bootSX.rotation.set(-.16,arm.s*.2,0)
   }
  }else a.body.position.z+=Math.sin(clock*2.45)*.025;
 }else{
  a.body.rotation.x+=tilt;a.head.rotation.x+=pose==='stamp'?.18:tilt*.21;
  a.body.position.y-=tilt*.45;
 }
 if(campPose7(e))campBody7(e,a,clock);
 if(a.bag&&a.bag.visible){
  a.bag.position.set(0,1+stack*.75,.598+.19*stack);
  a.bag.rotation.x=.12-stack*.52;
 }
 if(a.book&&a.book.visible){
  a.book.position.set(.04,.979,.549);a.book.rotation.x=-.17;
 }
 if(e.riding){
  a.body.rotation.x=.24;a.body.position.y-=.162;
  a.head.rotation.y=.24*Math.sin(clock*2);
 }
 if(!frame)a.beat+=e.speed*dt*4.76;
 for(const {s,upper,fore,paw} of a.arms){
  const swing=frame?frame.pump:Math.sin(a.beat)*Math.min(.2,e.speed*.157);
  const w=paw.position.set(s*.469,.736+(frame?.rise||0),.053+s*swing);
  if(patient)w.set(s*.252,1.016,.409);
  else if(campPose7(e))campHands7(e,a,w,s,clock);
  else if(e.riding)w.set(s*.341,.93,.442);
  else if(frame&&(e.mode==='contact'||e.mode==='notice'||e.mode==='search')){
   const reach=frame.ready;
   // Stop the work swing, pull one hand in and signal with the other.
   const signal=s>0?frame.signal:0;
   w.lerp(V(s*(.42+.08*signal),.98+.14*reach+.36*signal,.36+(s>0?.18:-.06)*reach),frame.focus);
  }else if(e.mode==='contact'){
   if(s>0)w.set(.32,1.27+.05*pound,.78);else w.set(-.46,1.29,.34);
  }else if(e.mode==='notice')w.set(s*.47,.98+.045*pound,.23);
  else if(e.sack||e.relayBag)w.set(s*.45,1+stack*.69,.544+.15*stack);
  else if(pose==='bear')w.set(s*.302,.895-bendDown*.59,.481);
  else if(pose==='tie')w.set(s*.253,.968+s*.145*pound,.642);
  else if(pose==='tend'&&a.cup&&s>0){
   const tilt=.5+.5*Math.sin(clock*1.75);
   w.set(.17,.63+.095*tilt,.951);
   a.cup.position.copy(w);a.cup.rotation.x=.19+.48*tilt
  }
  else if(nod)w.set(s*.36,.562+.096*Math.sin(clock*3),.754);
  else if(pose==='hammer'){
   w.set(s*.229,s>0?1.119+pound*.271:1.064,.573);
   if(s>0&&a.hammer){
    a.hammer.position.copy(w);a.hammer.rotation.x=1.31-pound*1.48;
   }
  }else if(pose==='ledger')w.set(s*.29,1.02,.478);
  else if(pose==='stamp'){
   w.set(s<0?-.249:.171,s<0?.972:1.184+.204*pound,.545);
   if(s>0)a.stamp.position.copy(w);
  }
  const shoulder=V(s*.346,.565,0).applyQuaternion(a.body.quaternion).add(a.body.position);
  const elbow=bend(shoulder,w,V(s*.66,-1,-.36),.325);
  const link=(node,u,v,r)=>{
   const axis=v.clone().sub(u);
   node.position.lerpVectors(u,v,.5);node.scale.y=(axis.length()*.5+.085)/r;
   node.quaternion.setFromUnitVectors(Y,axis.normalize());
  };
  link(upper,shoulder,elbow,.253);link(fore,elbow,w,.218);
 }
}
// The save owns the kill and pickup. The one-second fall runs on the simulation
// clock, including waits, pauses and restores. Older saves lack a kill timestamp.
function fallenDutySX(d,e){
 return e.hp===0&&(e.fallenAt===undefined||d.tick-e.fallenAt>=30)
}
function ammoCaseSX(d,e){
 return fallenDutySX(d,e)&&!e.looted&&!e.gone&&!e.riding&&e.id!=='patient'&&e.role!=='patient'
}
function drawDutySX(d,dt){
 if(!dutyPropsSX)return;
 freightDutySX(d);
 const fix=typeof useMotionFix!=='undefined'&&useMotionFix&&motionPassSX.worker;
 for(const e of d.units){
  const a=dutyActorsSX.get(e.id);
  if(!a)continue;
  const patient=e.id==='patient';
  const root=a.root;
  root.visible=!e.gone&&!(e.riding&&e.role==='driver')&&!fallenDutySX(d,e);
  if(ammoCaseSX(d,e)){
   const chest=a.caseSX??=pieceDutySX(dutyPropsSX,'弹药箱',g=>caseDutySX(g,true));
   chest.visible=true;chest.rotation.y=e.yaw;
   chest.position.set(e.x,floorAtSX(e)+.245,e.z)
  }else if(a.caseSX)a.caseSX.visible=false;
  if(typeof workerToolSX==='function')workerToolSX(a,e);
  if(!root.visible)continue;
  if(fix&&sameWorkerFrameSX(d,e,a,dt))continue;
  a.down=e.hp===0?Math.min(1,(d.tick-e.fallenAt)*SX_STEP*2.1):0;
  const frame=fix&&D24BANK?wolfFrameSX(d,e,a,dt):null;
  const yaw=frame?.yaw??e.yaw,x=frame?frame.x+.65*frame.asideX:e.x,z=frame?frame.z+.65*frame.asideZ:e.z;
  a.step(dt,{mode:e.mode==='contact'?'aim':e.mode==='notice'?'suspect':e.mode,
   dx:frame?.dx??(patient||e.riding?0:e.x-a.x),dz:frame?.dz??(patient||e.riding?0:e.z-a.z),yaw,
   turn:frame?.turn??vAngle(e.yaw-a.yaw),frame,
   hurt:e.hurt||0,fire:(e.flash||0)*6,down:patient?0:a.down,gaze:e.gaze});
  a.x=e.x;a.z=e.z;a.yaw=e.yaw;
  root.position.set(x,frame?riverFloor24(e)(x,z):e.riding&&Number.isFinite(e.seatHeight24)?e.seatHeight24:floorAtSX(e)+(e.riding?1.85:0),z);
  root.rotation.set(0,yaw,0,'YXZ');
  if(patient){
   root.scale.setScalar(.85);root.rotation.x=-Math.PI*.5;
   const angle=d.door.yaw||0;
   root.rotation.y=angle;
   root.position.set(e.x+1.08*sin(angle),(d.door.onBoard?d.door.y+.08:heightSX(e.x,e.z)+.112)+.535,e.z+1.08*cos(angle));
  }
  workPoseSX(d,e,a,dt,frame);
  if(fix)finishWorkerSX(d,e,a,dt,frame);
  if(a.kit7)carry7(e,a,d.sec);
  if(e.climb24)root.position.y+=e.climb24;
  if(e.id==='north24'&&!e.riding)a.head.rotation.z=.135
 }
}
