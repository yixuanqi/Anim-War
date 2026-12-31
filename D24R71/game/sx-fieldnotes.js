// Only the witness knows. Work is scheduled in sx-duty, never by these checks.
function startYawSX(){return SX_LOOK?PI+.15:PI-.165}
function encodeYardSX(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function witnessYardSX(e,h=1.57,self=''){
 const p=sx.player,r=gapSX(p,e);
 if(r>35||Math.abs(vAngle(p.view-Math.atan2(e.x-p.x,e.z-p.z)))>(sxFocus?.28:.48))return false;
 const a=V(p.x,floorAtSX(p)+1.84-.25*p.crouch-.26*p.prone,p.z);
 const b=V(e.x,floorAtSX(e)+h,e.z);
 if(Math.abs(p.pitch-Math.atan2(a.y-b.y,r))>(sxFocus?.21:.34))return false;
 const clear=hit=>!hit.id||!!self&&(hit.id.startsWith(self)||self==='truck'&&hit.id==='cab');
 return clear(traceSX(a,b))&&clear(traceSX(witnessLensSX(p),b))
}
function audibleYardSX(e,r){
 if(!presentDutySX(e)||!freeDutySX(e)||gapSX(sx.player,e)>r)return false;
 return gapSX(sx.player,e)<=r*.64||!traceSX(eyeSX(e),targetSX(sx.player)).id
}
function listenHudSX(p){
 const poised=!p.move&&!p.bleed&&p.stance!==0&&!p.armed&&!sx.units.some(e=>idleAbleSX(e)&&gapSX(e,p)<6);
 const focus=identify71(p)||(sxFocus?(sxTouch?'细看 · 再点收回':'细看 · E 收回')+(poised?(sxTouch?'　等 · 快进':'　T 等候快进'):''):'');
 const el=$('#sxListen'),knock=yardClatterSX();
 let clank=knock&&gapSX(knock,p)<22&&(!p.bleed&&!dangerSX());
 const nearRail=p.z>24&&p.z<31&&Math.abs(p.x-3)<5&&Math.abs(vAngle(p.view-PI))<.8;
 const cue=nearRail&&!p.armed&&!p.aim&&sx.tick>100&&sx.tick<740?
  '断栏下能望见棚里 · '+(sxTouch?'点「细看」':'E 细看'):'';
 el.textContent=sxHold||sxWait||p.wrap||p.press||dangerSX()?'':clank?'铛、铛……　敲轮轴能掩盖脚步':sxFocus&&traceSX(camera.position,camera.position.clone().addScaledVector(camera.getWorldDirection(V()),1.56),.05).id?'近处挡住视线 · 横移或收回细看':focus||cue;
}
function watchYardSX(){
 const p=sx.player,[g,driver,man,oak,clerk,patient]=sx.units;
 const wheel=yardClatterSX(),heard=wheel&&gapSX(p,wheel)<32;
 if(heard&&sx.tick%24===0&&!sxWait)soundSX('metal');
 const phase=yardOfficeSX();
 const leaving=sx.truck.phase==='depart',car=sx.truck;
 if(leaving&&!sx.observedTruck&&witnessYardSX(car,2.8,'truck')){
  // An engine sound, motion, and the actual east turn are separate facts.
  // The ledger records a plan. None of these means the truck has arrived.
  if(car.x>=18&&car.z>4.6){
   sx.observedTruck=true;rememberSX('粮车从过秤房前拐上了横路。沿车辙能辨方向。');eventSX('witness','truck');sxWait=0
  }else if(!sx.observedDeparture&&car.x>.32){
   sx.observedDeparture=true;rememberSX('粮车开动了。');eventSX('witness','departure');sxWait=0
  }
 }
 if(dangerSX()||p.bleed||p.wrap||p.press||p.vault||p.dive||p.hp<=0)return;
 const seen=sx.seenWork??={};
 const glimpse=(key,subject,txt,duration=4,info='',height=1.56)=>{
  if(seen[key]||!presentDutySX(subject)||!witnessYardSX(subject,height))return false;
  seen[key]=sx.tick;if(info)rememberSX(info);
  eventSX('witness',key);
  if(sxWait)sxWait=0;
  sx.nextLine=sx.tick+Math.ceil((duration+1.3)*30);noteSX(txt,duration);return true
 };
 function say(e,key,msg,r=21,info=''){
  if(seen[key]||!audibleYardSX(e,r))return false;
  seen[key]=sx.tick;eventSX('overheard',{who:e.id,tag:key});if(info)rememberSX(info);
  sxWait=0;sx.nextLine=sx.tick+192;noteSX(msg,4.5);return true
 }
 // A worker can call across the yard. A bedside whisper is audible only close by.
 // The repeat lock follows simulation time (identical for waits and restored games).
 if(sx.tick<108||sx.tick<(sx.nextLine||0)||sx.tick<(sx.busyUntil||0))return;
 if(sx.door.phase==='carry'&&freeDutySX(man)&&freeDutySX(oak)){
  if(sx.door.onBoard&&glimpse('litter',man,'他们用蓝门抬着伤员，往修车棚去了。',4,'他们用门板把伤员抬向了棚子。'))return;
  if(!sx.door.onBoard&&glimpse('hinge',oak,'两人抬着蓝门。柴房朝院里敞开了。',4,'柴房朝院里敞开了，过门时要留意过秤房的窗。'))return
 }
 if(man.pose==='tend'&&presentDutySX(patient)&&gapSX(man,patient)<2.5){
  if(say(man,'sip','「绒生，慢点喝。车先送粮，我留下陪你。」',17,'狼军的伤员叫绒生，有人留下陪他。'))return;
  if(glimpse('drink',man,'那个狼兵跪了下来，给地上的同伴喂水。',4,'他跪在伤兵身边，扶着水壶，等他慢慢咽下去。'))return
 }
 if(phase==='return'&&say(clerk,'back','「这趟的账，我得回屋再核一遍。」',22))return;
 if(phase==='outbound'&&clerk.z>3&&say(clerk,'weigh','「我去复秤。路单压在砝码底下，别让风吹了！」',27,'过秤的人去院里时，路单放在屋里的砝码下。'))return;
 if((phase==='outbound'||phase==='away')&&clerk.x<13&&glimpse('clerk',clerk,'拿账本的离开了过秤房，正往粮堆走。',4,'记账员会离开柜台，去院里过秤。'))return;
 if(man.sack&&say(man,'bread',SX_GOODS&&!sx.bag.food&&!sx.bag.foodGone?'「秤边那半块饼给大栎留着，他还没吃呢。」':'「先把粮送到井台，河边还等着呢！」',23))return;
 if(oak.sack&&say(oak,'blue','「担架没来。小满，装完粮咱就拆那扇蓝门。」',23,'蓝门要用来抬伤员。听见敲钉子，柴房就要来人了。'))return;
 if(freeDutySX(g)&&g.z<.5&&g.z> -8&&g.x>6&&g.yaw>2&&glimpse('gate',g,'持枪的哨兵转过了墙角。'))return;
 if(driver.pose==='tie'&&say(driver,'schedule','「车走东口。大栎跟我押车，天黑前得过河。」',22,'听司机说，他们打算走东口，天黑前过河。'))return;
 if(freeDutySX(man)&&man.sack&&glimpse('bag',man,'搬粮的人一趟趟往返，扛起袋子时只顾看脚下。',3.9))return;
 if(clerk.pose==='stamp'&&say(clerk,'ledger','「井台又来催了。把那张路单找出来。」',18))return;
 if(sx.door.phase==='bed'&&presentDutySX(patient)&&gapSX(man,patient)<3&&say(man,'stay','「不急，绒生。我等他们回来。」',13))return;
 if(car.phase==='gone'&&say(g,'road','「再去横路看看，过了那儿就是河岸。」',18))return
}

function waitReasonSX(p){
 if(D24BANK&&sx.river.phase==='warning'&&nearBreach24(p))return warningLine24(p);
 if(p.wrap||p.press)return '先把伤口处理完';
 if(p.bleed)return '还在渗血 · 包扎或按住伤口';
 if(pursuedSX())return '有人还盯着这边 · 先离开视线';
 if(dangerSX())return '他们还在找人 · 此时不能久等';
 if(sx.units.some(e=>idleAbleSX(e)&&gapSX(e,p)<6))return '附近有脚步声 · 离得太近';
 if(p.dive||p.stance===0)return '蹲下或趴稳后再等';
 return ''
}
function edgeHintSX(p){
 const {x,z}=p;
 if(z>14.6&&z<17.85&&x>-2.84&&x<5.25)return '修车棚只能隔窗观察 · 西边柴房的后窗可以翻越';
 if(z>4&&z<7.25&&x>19.65&&x<24.1)return '窗台太高 · 门在绷带木牌旁';
 if(z>5&&z<7.25&&x< -18.55&&x> -22.5)return '这面窗太窄 · 绕墙角有扇矮窗';
 if(Math.abs(z)<2.98&&x< -22&&x> -25.4)return '对准窗洞正中，再靠近一点';
 if(x>14&&x<24&&z> -4&&z<4&&!sx.bag.road&&x>18&&z>0)return '砝码下压着一张纸';
 return ''
}
