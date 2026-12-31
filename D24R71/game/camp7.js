// The post owns a single shift. All work clocks advance on simulation steps,
// including fast travel and waits. No UI, renderer or combat RNG owns a schedule.
const roster7=[
 ['cook7','老姜','cook',-12.15,11.36,0,'炊事兵'],
 ['medic7','白芷','medic',-3.52,4.6,-PI/2,'卫生兵'],
 ['relief7','青松','guard',-4.53,12.5,-PI/2,'列兵'],...reserve71
];
function initCamp7(d){
 d.units[0].name='松针';
 for(const [id,name,role,x,z,yaw,rank7] of roster7)
  d.units.push({id,name,role,x,z,yaw,rank7,mode:'duty',job:'到岗',pose:'idle',hp:80,layer:'land',
   speed:0,post:0,wait:0,sack:false,gone:false,riding:false});
 assignService71(d);
 d.camp7={watch:'guard',phase:'back',shifts:0,elapsed:0,pass:0,
  cooked:0,meals:0,served:0,stove:0,games:0,visits:0,care:0,supply:0,
  patient:'',front:'',march:0}
}
function validCamp7(d){
 const c=d.camp7;
 return c&&(!c.setDown||Number.isSafeInteger(c.setDown)&&c.setDown>0&&c.setDown<=d.tick)&&
 (c.clearGate===undefined||[0,9,8.25].includes(c.clearGate))&&d.units.length===12+roster7.length&&validColumn71(d)&&roster7.every(([id,name,role],i)=>{
  const e=d.units[i+12];return e?.id===id&&e.role===role&&Number.isFinite(e.yaw)&&
   Number.isInteger(e.hp)&&e.hp>=0&&e.hp<=80&&e.layer==='land'&&!e.riding&&!e.sack
 })&&['guard','relief7'].includes(c.watch)&&['','guard','relief7'].includes(c.front)&&
 ['back','meal','eat','rest','dice'].includes(c.phase)&&
 ['shifts','elapsed','pass','cooked','meals','served','stove','games','visits','care','supply','march']
 .every(k=>Number.isSafeInteger(c[k])&&c[k]>=0)&&c.cooked===c.meals+c.served&&c.meals<=2&&
 c.march<=reinforce7.length&&(!c.front||c.watch!==c.front&&d.river.fightAt>=0)&&
 ['','patient','shelter'].includes(c.patient)
}
function campPose7(e){return ['stir7','eat7','rest7','dice7','dress7','serve7','pack7'].includes(e.pose)}
// Support staff report the last contact, not an omniscient player position.
// They finish the alarm gesture then withdraw along a short unobstructed path.
// Use one destination per fact so lateral choices do not alternate every tick.
function supportAlert7(e,f,dt,v,r){
 e.job=e.mode==='notice'?'停下辨认':e.mode==='contact'?'呼叫警卫':'警戒避让';
 if(e.mode==='notice')return;
 if(e.mode==='contact'&&v&&r<1.7&&sx.sec-e.contactStart>1.25&&e.cool<=0&&
    Math.abs(vAngle(Math.atan2(f.x-e.x,f.z-e.z)-e.yaw))<=.16){hurtSX(12,e);e.cool=1.5}
 if(e.delay>0){e.delay-=dt;return}
 if(e.mode==='contact'&&sx.sec-e.contactStart<1.12)return;
 if(e.watch24||e.z< -31||e.riding||e.relayBag)return;
 if(!e.escape7){
  const heading=Math.atan2(e.x-f.x,e.z-f.z);
  let best=0;
  e.escape7={done:true};
  for(const side of [0,.61,-.61,1.17,-1.17])for(const len of [4,2.55,1.35]){
   const x=e.x+sin(heading+side)*len,z=e.z+cos(heading+side)*len;
   if(z>42||z< -31||x>86||x< -82||blockSX(x,z,2,.42)||!clearWalkSX(e,x,z)||
      sx.units.some(u=>u!==e&&presentDutySX(u)&&gapSX(u,{x,z})<1.25))continue;
   const covered=traceSX(V(f.x,heightSX(f.x,f.z)+1.55,f.z),V(x,heightSX(x,z)+1.3,z)).id;
   const score=len*cos(side)+(covered?4:0);
   if(score>best){best=score;e.escape7={x,z}}
  }
 }
 const dest=e.escape7;
 if(dest.done)return;
 if(!clearWalkSX(e,dest.x,dest.z)||gapSX(e,dest)<.22||
    gapSX(dest,f)<gapSX(e,f)){dest.done=true;return}
 goSX(e,dest.x,dest.z,dt,2.35,.18);
 e.job='退往掩体'
}
const postLoop7=[[8.25,3,1.57,10],[8,-6,-2.35,8],[2,-11,-1.5,3],[-11,-11,-1.72,8],
 [2,-11,1.49,3],[8,-6,2.41,8],[8.25,3,1.57,12]];
const reinforce7=[[6,-6],[3,-13.4],[-11,-13.4],[-27,-13.4],[-37,-17],[-41,-24],[-44,-29]];
function station7(e,dt,x,z,yaw,pose,job,speed=1.68){
 if(!goDutySX(e,x,z,dt,job,speed,.095))return false;
 return faceDutySX(e,yaw,pose)
}
function change7(c,phase){c.phase=phase;c.elapsed=0}
function report7(d,e,what,line){
 eventSX('camp7',{who:e.id,what});
 if(freeDutySX(e)&&audibleYardSX(e,17)&&!dangerSX()&&!sxWait&&!d.player.bleed&&!d.player.wrap&&sxTipTime<=0)
  sayDutySX(d,e.x,e.z,line)
}
function kitchen7(d,dt,c,cook,off){
 if(!freeDutySX(cook))return;
 const dining=freeDutySX(off)&&off.id!==c.front&&Math.hypot(off.x+4.53,off.z-12.5)<.25;
 if(dining&&(c.phase==='dice'||c.phase==='rest'&&c.shifts%3!==0&&c.elapsed>235)){
  station7(cook,dt,-6.86,12.5,PI/2,'dice7','和哨兵掷骰');return
 }
 if(dining&&c.meals>0&&(c.phase==='meal'||c.phase==='eat'&&c.elapsed<60)){
  station7(cook,dt,-6.86,12.5,PI/2,'serve7','分一碗热汤');return
 }
 if(c.meals<2){
  if(station7(cook,dt,-12.15,11.36,0,'stir7','搅煮锅里的浓汤')&&++c.stove>=360){
   c.cooked++;c.meals++;c.stove=0;
   if(c.cooked===1)report7(d,cook,'soup','「汤开了，换完岗来吃。」')
  }
 }else if(c.front&&Math.floor(d.sec/28)%2===0){
  station7(cook,dt,-12.15,11.36,0,'stir7','给夜班热汤')
 }else if(c.front||c.phase==='back'&&c.shifts>0){
  station7(cook,dt,-11.98,10.15,-2.8,'pack7','包好路上的干粮')
 }else station7(cook,dt,-12.15,11.36,0,'rest7','靠着灶台歇脚')
}
function nurse7(d,dt,c,med,patient){
 if(!freeDutySX(med))return;
 const b=d.door;
 // Stage supplies on the same side of the cot as the medic. Allow the bearers
 // to put down the litter and exit the aisle before following them under cover.
 if(b.phase==='bed'&&!c.setDown)c.setDown=d.tick;
 if(b.phase==='bed'&&d.tick<c.setDown+295){
  station7(med,dt,-7.92,7.55,-PI/2,'pack7','拆开急救包');return
 }
 if(!b.onBoard&&b.phase!=='shut'&&b.phase!=='bed'&&med.x>-4&&med.z<6.7){
  goDutySX(med,-3.32,6.84,dt,'给担架让路',1.7,.08);return
 }
 const available=presentDutySX(patient)&&!patient.transferred&&!b.onBoard&&b.phase==='shut'||
  presentDutySX(patient)&&!patient.transferred&&b.phase==='bed';
 if(!available||c.supply>0){
  const shed=b.phase==='bed'&&!patient.transferred;
  if(d.haul.bed==='aboard'||d.haul.bed==='missed'){
   station7(med,dt,-5.36,3.36,.18,'pack7','收起剩下的药品');return
  }
  if(station7(med,dt,shed?5.1:available?-3.32:-7.92,shed?9.85:available?6.84:7.55,-PI/2,'pack7',available?'整理纱布':'备好急救包')&&c.supply>0)c.supply--;
  return
 }
 const shelter=b.phase==='bed',key=shelter?'shelter':'patient';
 if(c.patient!==key){c.patient=key;c.care=0}
 if(shelter&&med.x<3.75&&med.z<9.6){
  if(!goDutySX(med,4.15,8.1,dt,'从棚前绕到担架右边',1.64,.15))return
 }
 if(station7(med,dt,patient.x+1.28,patient.z,-PI/2,'dress7','俯身照料绒生')&&++c.care>=300){
  c.care=0;c.visits++;c.supply=730;
  if(!patient.dressed7||shelter&&patient.dressed7!=='shelter'){
   patient.dressed7=key;
   report7(d,med,'dressing',shelter?'「到了棚里，伤口再看一眼。」':'「绷带扎好了，别自己站起来。」')
  }
 }
}
function tickCamp7(d,dt,hauling){
 const c=d.camp7,[cook,med,relief]=d.units.slice(12),chief=d.units[0];
 const on=c.watch==='guard'?chief:relief,off=on===chief?relief:chief;
 const available=e=>freeDutySX(e)&&!(hauling&&e===chief);
 tickColumn71(d,dt);
 nurse7(d,dt,c,med,d.units[5]);
 // No relief from an absent soldier. A survivor takes over if the other falls.
 if(!presentDutySX(on)&&presentDutySX(off)){
  c.watch=off.id;c.front='';c.pass=0;c.march=0;change7(c,'back');return
 }
 if(d.river.fightAt!==-1&&!c.front&&available(off)&&available(on)){
  c.front=off.id;c.pass=0;change7(c,'back');
  report7(d,off,'reinforce','「西桥交火了！你留守，我去南岸。」')
 }
 kitchen7(d,dt,c,cook,off);
 if(c.front&&available(off)){
  const dest=reinforce7[c.march];
  if(dest){
   if(goDutySX(off,...dest,dt,'向西桥增援',2.85,.24))c.march++
  }else station7(off,dt,-44,-29,PI,'watch','警戒西桥南岸')
 }
 const gate=c.shifts?8.25:9;
 const returning=c.phase==='back'&&!c.front&&presentDutySX(off);
 if(available(on)){
  if(returning||!c.shifts){
   // Return along the patrol road, leaving the weighing clerk's aisle clear.
   if(on.z< -7&&on.x<7.6)goDutySX(on,8,-10.9,dt,'沿北路回岗',1.78,.1);
   else station7(on,dt,gate,3,1.57,'watch','守院门等换班')
  }else shiftDutySX(on,dt,postLoop7,'巡查院门与北路','watch')
 }
 if(c.front||!available(off)||!presentDutySX(on)){c.pass=0;return}
 if(returning){
  if((d.door.phase==='carry'&&d.door.onBoard||d.door.phase==='bed'&&d.tick-c.setDown<175)&&off.z>10){
   station7(off,dt,-4.53,12.5,-1.57,'rest7','让担架先过');c.pass=0;return
  }
  const arrived=station7(off,dt,gate-1.65,3,PI/2,'watch','到院门接岗');
  if(!arrived||!available(on)||Math.hypot(on.x-gate,on.z-3)>.2){c.pass=0;return}
  faceDutySX(on,-PI/2,'watch');on.job='交代北路动静';
  if(++c.pass<105)return;
  c.pass=0;c.shifts++;c.clearGate=gate;c.watch=off.id;off.wait=0;off.post=0;off.nav=null;
  const meal=c.served<2;
  change7(c,meal?'meal':'rest');
  report7(d,off,'change',meal?'「我接岗。锅边还给你留着一碗。」':'「去歇一会儿。北路我来巡。」');return
 }
 if(c.clearGate){
  if(!goDutySX(off,c.clearGate,5.3,dt,'让出哨位',1.68,.12))return;
  c.clearGate=0
 }
 const dining=c.phase==='meal',eating=c.phase==='eat',play=c.phase==='dice';
 const activity=dining?'去领饭':eating?'喝汤吃饭':play?'和老姜掷骰':'歇脚松肩';
 if(!station7(off,dt,-4.53,12.5,-PI/2,dining?'idle':eating?'eat7':play?'dice7':'rest7',activity))return;
 if(dining){
  const ready=c.meals>0&&freeDutySX(cook)&&cook.pose==='serve7';
  if(ready){
   c.meals--;c.served++;change7(c,'eat');report7(d,off,'eat','「先把汤喝了，再来一把。」')
  }else if(++c.elapsed>210)change7(c,'rest')
 }else if(eating){
  if(++c.elapsed>=375)change7(c,'rest')
 }else if(play){
  if(freeDutySX(cook)&&cook.pose==='dice7'){
   if(++c.elapsed===270){
    c.games++;report7(d,off,'dice',c.games%2?'「又是六点！今晚你洗锅。」':'「算我输，明早再来。」')
   }
   if(c.elapsed>=460)change7(c,'back')
  }else change7(c,'back')
 }else if(++c.elapsed>=345)change7(c,freeDutySX(cook)&&cook.pose==='dice7'&&c.shifts%3!==0?'dice':'back')
}
