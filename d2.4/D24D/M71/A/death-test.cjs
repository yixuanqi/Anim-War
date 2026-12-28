// node death-test.cjs --source [--mobile] [--fps=60]
// Run the real journey in independent pages backed by the same storage.
'use strict';
const {context,code}=require('./p3test.cjs');
const assert=require('node:assert/strict');
async function fixture(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2));
  const status=$('#loading span').textContent;
  if(status?.includes('加载未完成'))throw Error(status)
 }
 assert(readied,'game boot failed');
 const save=()=>JSON.parse(localStorage.getItem(SAVE));
 return {
  save,remember,newRun32,
  stale:()=>!!ending32?.stale,
  setup(){
   params.sound=false;life.field31.captive={};
   $('#fold').click();assert(!dressing,'wardrobe opened in captivity');
   life.field31.captive=null;
   setLook32({hat:1,coat:2,scarf:2,bag:1});
   life.bleeding=true;life.hp=50;
   assert(tickLife(1));assert(Math.abs(life.hp-44.5)<1e-6);
   assert(eatOne('bandage'));assert(!life.bleeding);
   assert(!eatOne('bandage'));
   life.field31.captures=2;life.field31.escapes=1;
   life.field31.cache={x:1,z:13};life.field31.drops=[{x:2,z:11}];
   front31.ai.units[0].hp=0;
   life.bag.herb=4;life.burn.fire=100;life.stores.opened={date:0,items:{}};
   life.visits[3]=1;life.flags.inside=true;life.trek=214.45;life.time=53.5;
   combat.rounds=[[0,0],[0,0],[0,0]];combat.weapon=combat.primary=2;
   player.z=11;traceTravel32();player.z=8;traceTravel32();
   remember();
   assert.equal(save().look.coat,2)
  },
  kill(){
   life.bleeding=true;life.hp=.001;active=true;
   for(let i=0;i<4&&queue.length;i++)queue.shift()((i+1)*1000/fps);
   assert(isDead32());assert(paused32);assert.equal(queue.length,0,'loop still advancing');
   assert.equal(ending32.reason,'重伤失血');assert.equal(ending32.captures,2);assert.equal(ending32.escapes,1);
   assert.equal(ending32.steps,214);assert(ending32.trail.length>=3);
   assert.deepEqual(life.bag,{});assert.deepEqual(wearing,defaults);
   assert(combat.rounds.flat().every(n=>!n));assert.equal(life.hp,0);
   assert(!save().life&&!save().look&&!save().p,'dead save leaked live state');
   assert.equal(save().sound,false);
   $('#fold').click();assert(!dressing)
  },
  restart(){
   assert(isDead32()&&paused32&&!$('#ending32').hidden);
   assert.equal($('#endCause32').textContent,'重伤失血');
   assert.equal($('#endCaught32').textContent,'2 次');
   assert.equal($('#endEscaped32').textContent,'1 次');
   $('#newRun32').click();
   assert(!isDead32()&&!paused32&&$('#ending32').hidden&&!panel&&!task);
   assert.equal(queue.length,1);assert.equal(params.sound,false);
   assert.deepEqual(wearing,defaults);
   const fresh=freshLife();
   for(const key of ['hp','time','bag','visits','flags','stores','burn','trek','bleeding'])assert.deepEqual(life[key],fresh[key],key);
   assert.deepEqual(combat.rounds,[[8,16],[10,20],[5,5]]);
   assert.equal(combat.weapon,1);assert.equal(combat.primary,1);
   assert(!life.field31.cache&&!life.field31.captive&&!life.field31.drops.length);
   assert.equal(life.field31.captures,0);
   assert(front31.ai.units.every(e=>e.hp===80&&e.mode==='patrol'));
   assert.equal(rig.rot,0);assert.equal(player.x,0);assert.equal(player.z,27);
   assert.equal(save().lastJourney.reason,'重伤失血');assert(!save().lastJourney.trail);
   assert(!save().ending);queue.shift()(3000);assert.equal(queue.length,1)
  },
  survival(){
   for(const [key,cause] of [['energy','体力耗尽'],['food','饥饿'],['health','身体衰竭'],['water','脱水']]){
    life[key]=0;life.hp=.05;
    assert(!tickLife(.25));assert.equal(save().ending.reason,cause);
    assert(!tickLife(.25));assert.equal(life.hp,0);
    newRun32()
   }
   life.energy=0;life.hp=1;assert(tickLife(.25,'sleep'));assert(life.hp>1);
   life.hp=.1;life.water=0;
   taskStart('sleep',1,'测试睡眠',null,null,()=>assert.fail('completed after death'),{hours:6});
   stepTask(1);assert.equal(save().ending.reason,'脱水');assert(!task);
   newRun32();
   life.hp=.05;life.food=0;life.bag.potato=1;life.burn.camp=life.time+2;
   assert(!prepareMeal({id:'camp'},'roast'));assert.equal(save().ending.reason,'饥饿');
   assert(!life.bag.roast);newRun32();
   life.hp=.1;life.water=0;capture31('押送中');
   assert.equal(save().ending.reason,'脱水');assert(!life.field31.captive&&!life.field31.cache);
   newRun32();
   const write=localStorage.setItem;
   localStorage.setItem=(k,v)=>{if(JSON.parse(v)?.ending?.trail?.length>1)throw Error('quota');write(k,v)};
   life.hp=0;tickLife(.1);localStorage.setItem=write;
   assert.equal(save().ending.trail.length,1,'quota fallback did not save death');
   newRun32();assert(!isDead32());
   localStorage.setItem=()=>{throw Error('read only')};
   die32('重伤失血');assert(isDead32()&&!canSave);
   newRun32();assert(!isDead32());localStorage.setItem=write;remember();assert(canSave)
  },
  rehearsal(){
   assert(drill32&&inBarn32());die32('体力耗尽');
   assert.equal($('#newRun32').textContent,'重新演练');
   $('#newRun32').click();
   assert(inBarn32()&&!isDead32()&&life.hp>0)
  }
 }
}
async function openPage(rehearsal=false){
 const api=context();
 if(rehearsal){
  const data=new Map();
  api.location={search:'?escape=1'};
  api.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
 }
 return Function(...Object.keys(api),code+'\nreturn ('+fixture.toString()+')()')(...Object.values(api))
}
async function test(){
 const oldTab=await openPage();oldTab.remember();
 const live=await openPage();
 live.setup();live.kill();
 const record=live.save();
 live.remember();oldTab.remember();
 assert.deepEqual(oldTab.save(),record);assert(oldTab.stale());
 const reload=await openPage();
 reload.restart();
 const second=reload.save();assert.notEqual(second.run,record.run);
 live.newRun32();assert(live.stale());assert.deepEqual(live.save(),second);
 reload.survival();
 const drill=await openPage(true);drill.rehearsal();
 console.log('PASS P3.2 injury, bandage, survival, terminal saves, cold restart, stale tabs and quota fallback')
}
test().catch(e=>{console.error(e);process.exitCode=1})
