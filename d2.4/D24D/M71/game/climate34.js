// One forecast shared by sky, campfires, wet cloth, sight lines and travel.
// Weather is evaluated in game hours. Pausing or loading cannot re-roll it.
const trial34=typeof location!=='undefined'&&!drill32&&new URLSearchParams(location.search).get('weather')==='1';
const skyNames34={sun:'晴朗',cloud:'多云',overcast:'阴天',rain:'小雨',storm:'大雨',mist:'晨雾'};
const skyValues34={
 sun:[0,.15,.05,0,0],cloud:[0,.36,.43,0,-2],overcast:[0,.66,.84,.05,-4.2],
 rain:[.41,.64,.90,.11,-6.4],storm:[1,1,1,.25,-9.6],mist:[0,.08,.48,1,-2.4]
};
const opening34=[[0,'sun'],[4.7,'mist'],[7.8,'cloud'],[10,'sun'],[15.72,'cloud'],[16.22,'overcast'],
 [16.7,'rain'],[17.28,'storm'],[17.94,'rain'],[18.42,'cloud'],[18.91,'sun']];
const days34=[
 [[9,'sun'],[13,'cloud'],[14,'overcast'],[14.8,'rain'],[16.5,'cloud'],[17.8,'sun']],
 [[9,'cloud'],[11,'sun'],[15,'cloud'],[18,'overcast'],[18.7,'rain'],[19.7,'storm'],[20.7,'rain'],[21.6,'cloud'],[22.6,'sun']],
 [[8.5,'sun'],[11.5,'cloud'],[13,'sun'],[17.4,'cloud'],[19,'sun']],
 [[9,'overcast'],[10,'rain'],[11,'storm'],[12,'rain'],[13.2,'cloud'],[15,'sun'],[18,'cloud'],[19,'sun']]
];
function body34(){
 return life.climate34??={temp:36.8,wet:0,heat:0,shelter:false,blanket:false,seed:Math.floor(Math.random()*65536),
  cooking:{},rack:null,warmUntil:0,visits:{},fuel:{},sleepDebt:0}
}
let calendar34,season34;
function weatherAt34(time,forced){
 const b=body34(),day=Math.floor(time/24),h=time-day*24;
 const token=day*65536+b.seed;
 if(token!==season34){
  season34=token;
  const i=(Math.imul(day,41)+b.seed)>>>0;
  calendar34=day===0?opening34:[[0,'sun'],[4.65,i%3===0?'cloud':'mist'],[7.4,'cloud'],...days34[i%days34.length]]
 }
 let i=0;while(i+1<calendar34.length&&calendar34[i+1][0]<=h)i++;
 const [start,k]=calendar34[i],a=skyValues34[calendar34[Math.max(0,i-1)][1]],v=skyValues34[k];
 const alt=skyValues34[forced],f=sm(0,.38,h-start);
 const [rain,wind,cloud,mist,offset]=alt||v.map((x,j)=>mix(a[j],x,f));
 const kind=alt?forced:f<.42&&i>0?calendar34[i-1][1]:k;
 // Ground remains dark after a shower. Derive wetness from the forecast
 // so waiting and reloading give identical puddles.
 let ground=rain;
 if(!alt)for(let j=0;j<=i;j++){
  const [t,key]=calendar34[j],r=skyValues34[key][0];
  if(r>0)ground=Math.max(ground,r*sm(0,.42,h-t)*(1-sm(.1,2.22,h-(calendar34[j+1]?.[0]??24))))
 }
 const temp=clamp(16.1+9.2*cos((h-14.35)*PI/12)+offset+(day?(b.seed%7-3)*.56:0),3,29);
 return {kind,rain,wind,cloud,mist,ground,temp}
}
let instant34;
function weather34(){
 const force=combat.range?'sun':trial34?body34().force:null;
 if(instant34?.life===life&&instant34.time===life.time&&instant34.force===force)return instant34.w;
 const w=weatherAt34(life.time,force);
 instant34={life,time:life.time,force,w};return w
}
function rating34(look=wearing){
 const i=look.coat,hat=look.hat,neck=look.scarf!==3;
 return {warm:Math.min(5,[1.6,4.25,1.55,.45][i]+(neck?.62:0)+(hat===1?.46:hat===0?.14:0)),
  rain:Math.min(5,[.84,1.62,4.78,.19][i]+(hat===0?.22:0)),air:Math.max(.5,[5,1.35,2.4,5][i]-(neck?.27:0)-(hat===0?.26:0))}
}
function comfort34(t){
 return t>=40?'严重过热':t>=38.5?'过热':t>=37.5?'偏热':t<33?'严重失温':t<35?'寒冷':t<36?'偏冷':'舒适'
}
function strain34(){
 const t=combat.range?36.8:body34().temp;
 return {cold:sm(36,33,t),hot:sm(37.5,40,t)}
}
function protected34(){
 if(underArch35(player.x,player.z)||Math.abs(player.x+49)<4.2&&Math.abs(player.z+129)<3.83)return true;
 if(indoors()||inBarn32()||Math.abs(player.x+59)<4.45&&Math.abs(player.z+22.5)<4.99)return true;
 // Only the strip under the awning counts. No rainfall protection through walls.
 for(const f of farmSites){
  const x=player.x-f.x,z=player.z-f.z;
  if(Math.abs(x)>11||Math.abs(z)>11)continue;
  if(Math.abs(x*cos(f.a)-z*sin(f.a))<5.78*f.s&&Math.abs(x*sin(f.a)+z*cos(f.a))<4.98*f.s)return true
 }
 return false
}
function nearbyHeat34(){
 if(combat.range||inBarn32())return 0;
 let heat=0;
 for(const s of activeFires){
  if(s.indoor!==indoors()||burnLeft(s.pos)<=0)continue;
  const d=Math.hypot(player.x-s.pos.fx,player.z-s.pos.fz);
  heat=Math.max(heat,indoors()?mix(1,.5,sm(1.8,8,d)):1-sm(2.4,5,d))
 }
 return heat
}
function drying34(i){
 const rack=body34().rack;
 return !!rack&&rack.coat===i
}
function damp34(){
 return Math.max(body34().wet,kit34().wet[wearing.coat])
}
function campRain34(w,dh){
 const b=body34();
 for(const f of activeFires){
  if(f.indoor)continue;
  const s=f.pos;
  if(!burnLeft(s)){delete b.fuel[s.id];continue}
  if(w.rain>.01)life.burn[s.id]-=dh*w.rain*.83;
  b.fuel[s.id]=Math.max(0,(b.fuel[s.id]||0)+dh*(w.rain>.73?1:-2));
  if(b.fuel[s.id]>.47){
   delete life.burn[s.id];delete b.fuel[s.id];
   if(!indoors()&&gapTo(s)<6)say('大雨浇灭了营火，先去农舍避雨。')
  }
 }
}
function thermalStep34(dh,mode){
 const b=body34(),k=kit34(),w=weather34(),r=rating34();
 const trip=march35();
 if(w.rain>.21&&!trip.seenRain){trip.showers++;trip.seenRain=true}
 if(w.rain<.04)trip.seenRain=false;
 const sleep=mode==='sleep',run=mode==='run',walking=mode==='walk',escort=mode==='escort',barn=inBarn32()||escort;
 const shelter=b.shelter=protected34()||escort;
 campRain34(w,dh);
 const fire=b.heat=escort?0:nearbyHeat34();
 const seated=task?.kind==='warm34'&&fire>.2;
 const air=indoors()?Math.max(15,w.temp*.55+8)+fire*5:barn?Math.max(w.temp,13):w.temp;
 const rain=shelter?0:w.rain,wind=shelter?0:w.wind;
 const wet=k.wet,coat=wearing.coat;
 const rainLoad=rain*107*(1-.174*r.rain);
 const dry=(shelter?15:9+wind*8)+Math.max(0,air-15)*1.25+fire*(seated?138:55);
 // Each coat carries its own water. A closed pack slows natural drying.
 for(let i=0;i<4;i++){
  if(drying34(i)){
   const rack=b.rack;
   if(life.burn[rack.id]>life.time)wet[i]=Math.max(0,wet[i]-dh*138);
   if(wet[i]<=0||!(life.burn[rack.id]>life.time+dh)){
    b.rack=null;
    if(indoors()&&rack.room===life.room)say(wet[i]<=0?'外套已烘干，收回行囊。':'壁炉熄灭了，外套还没全干。')
   }
  }else if(coat===i){
   wet[i]=clamp(wet[i]+dh*(rainLoad-(1-sm(.03,.32,rain))*dry*[1,.48,1.36,1.2][i]+(run&&b.temp>=38.5?7:0)),0,100)
  }else wet[i]=Math.max(0,wet[i]-dh*2)
 }
 // Wade through the culvert. A shell protects the torso, not the boots.
 if(!indoors()&&!escort&&inDrain35(player.x,player.z)){
  wet[coat]=Math.min(100,wet[coat]+dh*(coat===2?23:69));
  b.wet=Math.min(100,b.wet+dh*48)
 }
 const soak=wet[coat]/100;
 b.wet=clamp(b.wet+dh*(rainLoad*(.26+soak*.62)+soak*10-(1-sm(.1,.45,rain))*dry*.9+(run&&b.temp>=38.5?9:0)),0,100);
 const warm=r.warm*(1-.52*soak)+(b.blanket?1.35:0);
 const motionHeat=run?7+2*(5-r.air):walking?3:0;
 const chill=wind*3+soak*6+b.wet*.052;
 const env=air+warm*3.35+motionHeat-chill+(sleep?4:0)+(b.warmUntil>life.time?3:0)+fire*(seated?18:11);
 // Neutral zone supports ordinary play without outfit micromanagement.
 const cold=Math.max(0,19-env),hot=Math.max(0,env-35);
 let goal=36.8-cold*.29+hot*.23;
 if(fire>.08||indoors()||sleep)goal=clamp(goal,31.3,37.25);
 if(barn)goal=clamp(goal,35.55,37.25);
 const rate=seated?4.1:fire>.4?1.7:indoors()?1.28:run?1.03:.81;
 b.temp=clamp(mix(b.temp,clamp(goal,31.45,41.5),1-Math.exp(-rate*dh)),31.4,41.6);
 if(barn||life.field31?.captive&&life.field31.disarmed)b.temp=clamp(b.temp,34.3,38.8);
 const stress=strain34();
 const danger=b.temp<33||b.temp>=40;
 return {health:stress.cold*3.5+stress.hot*3.1,hp:danger?11:0,water:stress.hot*8,energy:stress.cold*4.8+(run?[0,-.8,-1.65][wearing.bag]:0),
  cause:b.temp<33?'严重失温':'严重过热'}
}
function holdSeconds34(){
 return (2.25+life.energy*.027)*(1-.37*strain34().hot)
}
function watchDistance34(){
 const w=weather34();
 return clamp(1-.26*w.rain-.47*w.mist,.4,1)
}
function mealChange34(id,n){
 const b=body34();if(!cookbook[id])return;
 const batch=b.cooking[id]??=[];
 if(n<0)batch.splice(0,-n);
 else for(let i=0;i<n;i++)batch.push(0)
}
function hotFood34(id){
 return (body34().cooking[id]?.[0]||0)>life.time
}
function heatMeal34(id){
 const a=body34().cooking[id]=body34().cooking[id]||[];
 while(a.length<getQty(id))a.push(0);
 a[a.length-1]=life.time+1.75;a.sort((a,b)=>b-a)
}
function swallow34(id){
 const b=body34();
 if(hotFood34(id)){
  const n={roast:.32,tea:.85,soup:1.02,stew:.58}[id]||0;
  if(b.temp<37)b.temp=Math.min(37,b.temp+n);
  b.warmUntil=life.time+(id==='soup'?1.45:id==='stew'?1:.48)
 }else if(b.temp>37&&['water','apple','berry'].includes(id))b.temp=Math.max(37,b.temp-(id==='water'?.68:.25))
}
