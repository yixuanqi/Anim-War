// Integration of old saves, actual note interactions, captivity, sentry and report.
// The movement and combat for each pass are exercised separately in crossing-test.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 const data=()=>JSON.parse(localStorage.getItem(SAVE));
 const pump=s=>{for(let i=0;i<Math.ceil(s*fps);i++)game(last+1000/fps)};
 const walk=(x,z)=>{still();Object.assign(player,{x,z,y:indoors()?0:floorAt(x,z)});hero.position.set(x,player.y,z)};
 const go=s=>{const pos=walkable(s.x,s.z);walk(...pos);assert(gapTo(s)<s.reach||gapTo(s)<.5,'out of reach '+s.id)};
 const read=s=>{
  go(s);assert.equal(contact35(),s);handleAction();assert.equal(task?.kind,'read35');pump(.75);
  assert.equal(fieldPose33.kind,'letter');
  assert(fieldPose33.letter.visible&&fieldPose33.root.visible&&!gun.visible&&!handScenes.active);
  pump(1.45);assert(!fieldPose33.root.visible);
  assert.equal(panel,'mail35');assert(known35(s.id));$('#pack35').click();assert(!locked())
 };
 remember();const old=data();
 delete old.life.intel35;delete old.life.march35;
 old.life.bag.apple=2;localStorage.setItem(SAVE,JSON.stringify(old));
 assert(restore());refreshScene();loadField31();assert.equal(life.bag.apple,2);
 assert.equal(intelCount35(),0);meet35();assert(!isDead32());
 for(const e of front31.ai.units){e.hp=0;e.mode='down'}
 const door=outsideStops.find(s=>s.kind==='door');
 go(door);changeRoom(door);pump(1.2);assert(indoors());
 read(insideStops.find(s=>s.id==='letter'));
 changeRoom(insideStops.find(s=>s.kind==='exit'));pump(1.2);assert(!indoors());
 for(const id of ['order','chapel'])read(signs35.find(s=>s.id===id));
 remember();assert(restore());loadField31();refreshScene();
 assert(known35('order')&&known35('letter')&&known35('chapel'));
 console.log('PASS migrated life, contact points, farm letter and both outdoor notes');
 capture31('失去抵抗');assert(inBarn32()&&life.field31.disarmed);
 const mark=spots32.find(s=>s.id==='barn');walk(mark.x,mark.z);act32(mark);
 pump(mark.seconds+.3);assert(known35('barn')&&known35('order'));
 const win=spots32.find(s=>s.id==='window');walk(win.x,win.z);act32(win);
 pump(win.seconds+.5);assert.equal(life.field31.captive.phase,'yard');
 walk(-45,0);pump(8.6);
 assert(!life.field31.captive&&life.field31.disarmed);
 assert(!skills33().map);assert(!canArm32());
 walk(37,-140);pump(.3);params.crouch=true;walk(37,-151);pump(.4);walk(37,-159);pump(.3);
 assert.equal(march35().path,'drain');
 console.log('PASS mark in barn, unarmed escape without chart, actual path recorded');
 walk(0,-179);pump(.4);assert(atHome35);meet35();assert(!ending32);
 walk(0,-188);pump(.4);assert(!$('#touch35').hidden);
 const oldRun=run32,t=life.time;
 $('#touch35').click();assert(ending32?.won&&arrival35&&ending32.empty);
 assert(data().ending.won&&run32!==oldRun&&!data().life);
 assert.equal(ending32.escapes,1);assert.equal(ending32.path,'drain');
 assert(!$('#scene35').hidden&&$('#album35').hidden);
 let stamp=last;
 const film=s=>{for(let i=0;i<Math.ceil(fps*s);i++)game(stamp+=1000/fps)};
 film(3);assert($('#line35').textContent.includes('归队'));
 film(7);assert(!steelCap.visible);assert.equal(life.time,t);
 film(9);assert(!$('#title35').hidden);film(5);
 assert(paused32&&!$('#album35').hidden&&!arrival35);
 assert($('#path35').innerHTML.includes('<svg'));assert($('#letter35').textContent.includes('谷仓'));
 assert($('#where35').textContent.includes('东侧排水沟'));
 $('#repeat35').click();assert(arrival35&&!paused32);film(1);
 $('#skip35').click();film(.2);assert(paused32&&!arrival35);
 const saved=data();remember();assert.deepEqual(saved,data());
 stopHome35();ending32=null;assert(restore());showEnding32();
 assert(!$('#album35').hidden&&!$('#repeat35').hidden&&ending32.won);
 $('#repeat35').click();film(.4);assert(friendly35()&&arrival35);
 $('#skip35').click();film(.2);
 console.log('PASS sentry, film, survival paused, atomic save, replay, skip, reload');
 $('#again35').click();assert(!ending32&&!paused32);pump(.2);
 assert(!atHome35&&intelCount35()===0&&!data().ending&&life.field31.escapes===0);
 assert(!life.march35.path&&life.hp===72&&gunReady());
 clockMenu();$('#archive35').click();assert(!$('#album35').hidden);
 $('#again35').click();assert($('#album35').hidden&&!locked()&&!ending32);
 die32('回归检查');assert(!data().ending.won);assert(JSON.parse(localStorage.getItem(SAVE+'.win35')).won);
 console.log('PASS clean restart, read-only keepsake, later death still resets the new slot')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
