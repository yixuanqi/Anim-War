// One persistent journey. All durations are in game hours throughout.
const SAVE='homebound.p3.1',departure32=15.25;
let capacity=26;
const supplies={
 pistolBox:['手枪弹盒','拆开后装入腰间弹袋，补充 8 发。'],
 rifleBox:['步枪弹盒','拆开后装入腰间弹袋，补充 10 发。'],
 scopeBox:['狙击枪弹盒','拆开后装入腰间弹袋，补充 5 发。'],
 apple:['苹果','清甜多汁。',{food:13,water:10},'eat'],
 bread:['黑麦面包','随身干粮。',{food:29},'eat'],
 berry:['野莓','小小一把，也能煮成果茶。',{food:8,water:6},'eat'],
 water:['清水','井边可以装满水壶。',{water:38},'drink'],
 potato:['土豆','在火上烤熟，或切块炖汤。'],
 carrot:['胡萝卜','可以直接吃，也能留着煮汤。',{food:12,water:4},'eat'],
 tin:['豆子罐头','直接吃或用火加热。',{food:26},'eat'],
 wood:['干柴','生火要两捆，添一捆能再烧三个小时。'],
 bandage:['绷带','包扎伤处，止血并恢复生命值。',{hp:22},'bandage'],
 herb:['薄荷叶','清新的香气，能让人舒服些。',{health:6,energy:5},'eat'],
 roast:['烤土豆','焦黄酥脆的热土豆。',{food:36,health:5,hp:4},'eat'],
 soup:['田园浓汤','热乎乎的一碗，驱散一路疲惫。',{food:53,water:27,energy:12,health:13,hp:10},'eat'],
 stew:['焖豆子','热腾腾的红烩豆子。',{food:48,health:8,hp:6},'eat'],
 tea:['野莓果茶','一杯温热的果茶。',{water:48,energy:19,health:6},'drink']
};
const cookbook={roast:[{potato:1},.33],soup:[{potato:1,carrot:1,water:1},.65],stew:[{tin:1,carrot:1},.5],tea:[{berry:1,water:1},.25]};
const statNames={hp:'生命',health:'健康',food:'饱腹',water:'水分',energy:'精力'};
const houseNames=['红瓦农舍','花窗小屋','果园小屋','井边人家','白桦小屋','钟楼东舍','村东老宅','教堂侧屋','风铃小院','山坡农舍','松林小屋','麦田西舍','谷仓小屋'];
function freshLife(){return {time:departure32,hp:72,health:80,food:48,energy:54,water:58,bag:{bread:1,water:1,bandage:1},stores:{},burn:{},flags:{},room:-1,home:null,days:0,meals:0,visits:{},trek:0,bleeding:false,trail32:[]}}
let life=freshLife(),canSave=true;
const indoors=()=>life.room>=0, hourOfDay=()=>life.time%24, dayNumber=()=>1+Math.floor(life.time/24), hpMax=()=>Math.round(40+life.health*.6);
const two=n=>String(n).padStart(2,'0'), timeStr=t=>two(Math.floor((t*60+1e-5)/60)%24)+':'+two(Math.floor(t*60+1e-5)%60);
const dayPart=h=>h<5?'深夜':h<7?'破晓':h<11?'清晨':h<15?'正午':h<17?'午后':h<19.5?'黄昏':h<22?'夜晚':'深夜';
const until=h=>(h-hourOfDay()+24)%24||24;
function units(id){return id==='wood'?2:1}
function loadOf(obj=life.bag){return (obj===life.bag?spareLoad34():0)+Object.entries(obj).reduce((a,[k,n])=>a+units(k)*n,0)}
function getQty(id){return life.bag[id]||0}
function changeQty(id,n){mealChange34(id,n);const q=getQty(id)+n;if(q>0)life.bag[id]=q;else delete life.bag[id]}
function gains(delta){
 for(const k of ['food','water','energy','health','hp'])life[k]=clamp(life[k]+(delta[k]||0),0,k==='hp'?hpMax():100);
}
function eatOne(id){
 const v=supplies[id]?.[2];
 if(!v||!getQty(id))return false;
 swallow34(id);changeQty(id,-1);gains(v);
 if(id==='bandage')life.bleeding=false;
 if(id in cookbook){life.flags.meal=true;life.meals++}
 return true
}
function tickLife(hours,mode='idle'){
 if(isDead32())return false;
 if(life.hp<=0){die32(life.bleeding?'重伤失血':'伤重不治');return false}
 const sleep=mode==='sleep',run=mode==='run',walking=mode==='walk';
 while(hours>1e-7){
  const dh=Math.min(hours,.05),climate=thermalStep34(dh,mode),extra=run?1.55:walking?1.16:1;
  const hungry=life.food<17,thirst=life.water<17,tired=life.energy<14&&!sleep;
  const harm=climate.health+(hungry?1.5:0)+(thirst?2:0)+(tired?1.35:0);
  const exhausted=life.energy<1&&!sleep;
  const severe=climate.hp+(life.food<1?2.4:0)+(life.water<1?3.2:0)+(life.health<10?3:0)+(exhausted?1.8:0)+(life.bleeding?5.5:0);
  const cause=climate.hp?climate.cause:life.bleeding?'重伤失血':life.water<1?'脱水':life.food<1?'饥饿':exhausted?'体力耗尽':'身体衰竭';
  const safe=life.food>25&&life.water>25;
  gains({food:-dh*(sleep?1.35:3.45*extra),water:-dh*((sleep?1.55:3.95*extra)+climate.water),energy:dh*((sleep?12:run?-8:walking?-5:-3.55)-climate.energy),
    health:dh*(harm?-harm:sleep&&safe?1.33:0),hp:dh*(severe?-severe:sleep&&safe?3.5:0)});
  life.time+=dh;hours-=dh;
  if(life.hp<=0){die32(cause);return false}
  if(rate>1&&!task&&(body34().temp<35||body34().temp>=38.5)){
   rate=1;say(comfort34(body34().temp)+' · 已恢复正常时间。'+advice34(),4)
  }
  if(task?.kind==='wait'||task?.kind==='sleep'){
   const b=body34(),cold=b.temp<34.65,hot=b.temp>39;
   if(cold||hot||sleep&&task.stop?.kind==='camp'&&!burnLeft(task.stop)){
    task.interrupt=cold?'太冷了，先找火源取暖。':hot?'太热了，先换件薄衣服。':'营火熄灭，兔兵醒来了。';
    return false
   }
  }
 }
 return true
}
function burnLeft(s){const h=s?(life.burn[s.id]||0)-life.time:0;return h>1e-7?h:0}
function stoke(s){
 const left=burnLeft(s),n=left?1:2;
 if(getQty('wood')<n||left>=12)return false;
 changeQty('wood',-n);if(!left)march35().fires++;body34().fuel[s.id]=0;(body34().ignited??={})[s.id]=life.time;life.burn[s.id]=life.time+Math.min(12,left+(left?3:6));life.flags.fire=true;return true
}
function possible(s,id){
 const [cost,h]=cookbook[id];return burnLeft(s)>=h&&Object.entries(cost).every(([k,n])=>getQty(k)>=n)
}
function prepareMeal(s,id){
 if(!possible(s,id))return false;
 const [cost,h]=cookbook[id];for(const [k,n] of Object.entries(cost))changeQty(k,-n);
 if(!tickLife(h))return false;
 if(!burnLeft(s)&&s.kind==='camp'&&!(s.id in life.burn)){
  for(const [k,n] of Object.entries(cost))changeQty(k,n);
  say('火被雨浇灭了，食材已收回。');return false
 }
 changeQty(id,1);heatMeal34(id);life.flags.cooked=true;return true
}
function contents(s){
 const old=life.stores[s.id],daily=s.daily?dayNumber():0;
 if(!old||old.date!==daily)life.stores[s.id]={date:daily,items:{...s.loot}};
 return life.stores[s.id].items;
}
function collect(s,only){
 const src=contents(s),got=[];
 for(const [k,n] of Object.entries(src)){
  if(only&&k!==only)continue;
  const take=Math.min(n,Math.floor((capacity-loadOf())/units(k)));
  if(take<=0)continue;
  changeQty(k,take);src[k]-=take;
  if(!src[k])delete src[k];got.push(supplies[k][0]+' ×'+take);
 }
 if(got.length&&indoors())life.flags.search=true;
 return got
}
function remember(newRun=false){
 if(combat.range||isDead32()||(newRun!==true&&!ownsRun32()))return;
 if(life.hp<=0){die32(life.bleeding?'重伤失血':'伤重不治');return}
 storeAmmo();saveField31();
 try{
  const p={x:player.x,z:player.z,heading:vAngle(player.heading),rot:vAngle(rig.targetRot),pitch:rig.targetPitch,carry:survey33?.carry??params.carry,sound:params.sound};
  writeRun32({life,p,look:confirmedLook34(),lastJourney:lastJourney32},newRun===true);
 }catch{canSave=false}
}
function restore(){
 try{
  const r=JSON.parse(localStorage.getItem(SAVE)||localStorage.getItem('homebound.p3.0')||localStorage.getItem('homebound.p2.1'));
  run32=r?.run||'';
  if(r?.ending){
   ending32=r.ending;params.sound=r.sound!==false;updateToggles();return true
  }
  if(r?.version!==2||!r.life?.bag||!Number.isFinite(r.life.time)||!Number.isFinite(r.p?.x)||!Number.isFinite(r.p.z))return false;
  life={...freshLife(),...r.life};
  delete life.fainted;
  lastJourney32=r.lastJourney;
  if(r.look)setLook32(r.look);
  const p=r.p;Object.assign(player,{x:p.x,z:p.z,y:indoors()?0:floorAt(p.x,p.z),heading:p.heading});
  rig.rot=rig.targetRot=p.rot;rig.pitch=rig.targetPitch=p.pitch;
  params.carry=!!r.life.loadout&&p.carry;params.sound=p.sound;updateToggles();return true;
 }catch{return false}
}
