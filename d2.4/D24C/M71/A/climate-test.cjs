// Exercise the same clock, garments, actions and persistence as the journey.
// node climate-test.cjs --source | --release --file=dist/index.html
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 const save=()=>JSON.parse(localStorage.getItem(SAVE));
 const pump=s=>{for(let i=0;i<Math.ceil(fps*s);i++)game(last+1000/fps)};
 const setup=(hour,coat=0)=>{
  newRun32();assert(!isDead32());
  life.time=hour;body34().seed=42;
  for(const e of front31.ai.units){e.hp=0;e.mode='down'}
  supplyTrial34();setLook32({...defaults,coat});
  return body34()
 };
 const reload=()=>{remember();assert(restore());loadField31();refreshScene()};
 function sample(hour,coat,dt,mode){
  const b=setup(hour,coat);
  assert(!protected34());assert(tickLife(dt,mode));
  return {wet:kit34().wet[coat],skin:b.wet,t:b.temp,w:life.water,hold:holdSeconds34(),stress:strain34()}
 }
 const shirt=sample(13,3,1.8,'run'),wool=sample(13,1,1.8,'run');
 assert(wool.t>38.5&&wool.t>shirt.t+1&&wool.w<shirt.w&&wool.hold<shirt.hold);
 assert(wool.stress.hot>shirt.stress.hot);
 const jacket=sample(17.2,0,.8,'walk'),shell=sample(17.2,2,.8,'walk');
 assert(jacket.wet>shell.wet*2&&jacket.skin>shell.skin&&shell.t>jacket.t);
 const thin=sample(1,3,2,'idle'),thick=sample(1,1,2,'idle');
 assert(thin.t<35.5&&thick.t>thin.t+1&&thin.stress.cold>thick.stress.cold);
 console.log('PASS insulation, overheating, water, breath, separate body and coat wetness');
 setup(14);
 const sunView=watchDistance34();
 life.time=17.8;const stormView=watchDistance34();
 assert.equal(weather34().kind,'storm');assert(stormView<sunView);
 life.time=6;assert.equal(weather34().kind,'mist');assert(watchDistance34()<stormView);
 const day=weatherAt34(14),night=weatherAt34(2),after=weatherAt34(19.5);
 assert(day.temp>night.temp+10&&after.ground>0&&after.rain===0);
 life.time=23.85;assert(tickLife(.35));assert.equal(dayNumber(),2);
 const snapshots=()=>[weather34(),weatherAt34(41),weatherAt34(61),weatherAt34(85),body34().seed,body34().temp,kit34().wet.slice()];
 const before=snapshots();reload();assert.deepEqual(snapshots(),before);
 console.log('PASS weather succession, perception, wet ground and multi-day forecast after loading');
 setup(17.2,2);
 const camp=outsideStops.find(o=>o.kind==='camp');
 Object.assign(player,{x:camp.x,z:camp.z,y:floorAt(camp.x,camp.z)});
 changeQty('wood',2);assert(stoke(camp)&&burnLeft(camp)>5.9);
 bedMenu(camp);$('[data-rest="0"]').click();assert.equal(task?.kind,'sleep');
 const nap=task;pump(4.2);
 assert(!task&&!burnLeft(camp)&&life.time<19&&nap.interrupt?.includes('营火'));
 assert(!life.flags.rested&&!isDead32()&&rate===1);
 console.log('PASS storm extinguishes an exposed campfire and cuts the nap short');
 setup(17.7,2);
 const door=outsideStops.find(s=>s.kind==='door'&&s.index===0);
 changeRoom(door);pump(1.15);assert(indoors()&&protected34());
 Object.assign(player,{x:roomFire.x,z:roomFire.z,y:0});
 changeQty('wood',2);assert(stoke(roomFire));
 kit34().wet[0]=84;body34().wet=48;body34().temp=34.2;
 cookMenu(roomFire);$('[data-dry="0"]').click();assert.equal(task?.kind,'dry34');
 pump(2.35);assert(drying34(0)&&dryingProp34.visible);
 const chilled=body34().temp,wet=kit34().wet[0];
 reload();assert(drying34(0)&&kit34().wet[0]===wet);
 cookMenu(roomFire);$('#warm34').click();assert.equal(task?.kind,'warm34');
 pump(4.7);
 assert(!task&&body34().temp>chilled+.55&&body34().wet<48&&kit34().wet[0]<wet-35);
 assert(tickLife(.45)&&!drying34(0)&&kit34().wet[0]===0);
 changeQty('potato',2);changeQty('carrot',2);changeQty('water',2);
 assert(prepareMeal(roomFire,'soup')&&hotFood34('soup'));
 assert(prepareMeal(roomFire,'soup')&&getQty('soup')===2);
 const [later,earlier]=body34().cooking.soup;
 assert(later>earlier&&earlier>life.time,'cooking a second portion discarded the first batch');
 body34().temp=34;assert(eatOne('soup')&&body34().temp>34.9&&body34().warmUntil>life.time);
 assert(hotFood34('soup')&&getQty('soup')===1,'second portion cooled on eating the first');
 assert(tickLife(1.8)&&!hotFood34('soup'));
 cookMenu(roomFire);$('[data-reheat="soup"]').click();pump(3.1);assert(hotFood34('soup'));
 body34().temp=39;assert(eatOne('water')&&body34().temp<38.5);
 console.log('PASS indoor shelter, rack persistence, fireplace warming, cooling soup, reheating and drinking');
 setup(17.1);body34().wet=80;body34().temp=34.5;
 capture31('climate test');assert(inBarn32()&&protected34());
 $('#wrap34').click();pump(2.1);assert(body34().blanket&&bodyFx34.cloak.visible);
 reload();assert(body34().blanket&&tickLife(.65)&&body34().temp>=34.3);
 const cache=life.field31.cache;
 Object.assign(player,{x:cache.x,z:cache.z,y:floorAt(cache.x,cache.z)});
 life.field31.captive=null;syncCustody32();assert(recover31()&&!body34().blanket);
 console.log('PASS shelter, blanket, capture save and equipment recovery');
 for(const hot of [false,true]){
  const b=setup(hot?13:2,hot?1:3);
  b.temp=hot?40.25:32.55;b.wet=hot?0:95;
  kit34().wet[wearing.coat]=hot?0:90;life.hp=.65;
  assert(!tickLife(.17,hot?'run':'idle')&&isDead32());
  const data=save();
  assert.equal(data.ending.reason,hot?'严重过热':'严重失温');assert(!data.life);
  newRun32();
  assert(!isDead32()&&body34().temp===36.8&&body34().wet===0&&!body34().blanket);
  assert(kit34().wet.every(n=>!n)&&!body34().rack&&!body34().warmUntil)
 }
 console.log('PASS both thermal deaths, save replacement and clean restart')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
