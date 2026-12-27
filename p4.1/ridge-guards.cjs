// node ridge-guards.cjs --source --fps=15
// node ridge-guards.cjs --release --file=dist/index.html --fps=30
// Controlled fixtures complement the end-to-end, input-only route matrix.
// All shots use the production poses, terrain, AI and damage calculation.
'use strict';
const {context,code}=require('./p3test.cjs');
async function checkGuards(){
 for(let n=0;!readied&&n<160;n++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,$('#loading span').textContent);
 const f=front31,mg=f.ai.units[7],actor=f.actors[7],events=[];
 const fire=playShotFx;
 playShotFx=(i,muzzle,from,p,material,bull)=>{
  events.push([ridge41.elapsed,material]);
  return fire(i,muzzle,from,p,material,bull)
 };
 let frame,aim;
 function position(o,x,z){
  Object.assign(o,{x,z,y:floorAt(x,z)});
  if(o===player)hero.position.set(x,o.y,z)
 }
 function start(hp=72,x=2,z=-63){
  startRidge41('C',0,hp);params.sound=false;
  position(player,x,z);frame=0;aim=null;events.length=0
 }
 function tick(seconds){
  for(let i=0;i<Math.round(seconds*fps);i++){
   queue.shift()(++frame*1000/fps);
   if(mg.mode==='aim'&&aim===null)aim=ridge41.elapsed
  }
 }
 for(const [mode,count,gun] of [['C',6,'belt'],['A',4,null],['B',4,'rifle'],['C0',6,'rifle']]){
  startRidge41(mode,0,72);
  assert.equal(alive41().length,count);
  assert.equal(mg.duty41,gun?weapon41[gun]:null);
 }
 start();tick(2.66);
 assert.equal(mg.mode,'aim');assert.equal(actor.shots,0);
 const snapshot=()=>[mg.windup,mg.cooldown,life.hp,ridge41.elapsed,mg.yaw,actor.shots];
 const before=snapshot();showMap41();tick(2);
 assert.deepStrictEqual(snapshot(),before,'map must freeze the encounter');
 hideMap41();tick(1.7);
 assert.equal(actor.shots,5);
 assert(mg.cooldown>3);
 assert(events[0][1]==='dirt'&&events[1][1]==='dirt','warning impacts must reach terrain');
 assert(events[2][0]-aim>=2.2-1/fps-.001,'first damaging round too early');
 assert.equal(life.hp,56,'one five-shot group allows at most two eight-point hits');
 tick(5.2);
 assert(events[5][0]-events[4][0]>=3.8-.0005,'cooldown begins after final round');
 assert.equal(actor.shots,10);
 assert(ridge41.relay?.sent,'a sustained contact must ring in a sector');
 const responder=f.ai.units[8];
 assert(Math.hypot(responder.x-18,responder.z+117)>1,'response must leave the yard');
 tick(5.1);assert.equal(actor.shots,15);
 assert(mg.cooldown>3.8&&mg.belts41===0,'long reload after three groups');
 const reload=mg.cooldown;
 const timing={fps,reload,aimSec:+aim.toFixed(3),firstBurst:events.slice(0,5).map(([t,m])=>[+t.toFixed(3),m])};
 start();tick(3.2);
 const shots=actor.shots;assert(shots>0&&shots<=2);
 position(player,10,-75);tick(2);
 assert.equal(actor.shots,shots,'no following a target through cover');
 assert(!mg.sees&&!mg.windup&&!mg.burst41);assert.equal(life.hp,72);
 position(player,2,-63);tick(.6);
 assert.equal(actor.shots,shots,'reappearing cannot resume an old burst');
 start();tick(2.7);
 const peer=f.ai.units[10];
 position(peer,8,-76.5);
 Object.assign(peer,{mode:'search',memory:3,look:0,hot:false});
 tick(.90);assert.equal(actor.shots,0,'friendly in lane');
 start(10);tick(5);assert.equal(ridge41.status,'dead');assert(life.hp<=0);
 start(15,13,-89);tick(4);assert.equal(ridge41.status,'captured');
 start();tick(2);assert(mg.hot);mg.hp=0;tick(5);
 assert.equal(actor.shots,0);assert.equal(mg.mode,'down');
 assert(!ridge41.relay?.sent,'downed reporter cannot complete alarm');
 start(72,59,-96.4);params.crouch=true;
 tick(10);assert.equal($('#tip31').textContent,'脚步声渐渐远去');
 tick(31);assert.equal($('#tip31').textContent,'脚步声正在靠近');
 assert.equal(life.hp,72);assert.equal(events.length,0);
 startRidge41('C',0,72);frame=0;events.length=0;tick(83);
 assert.equal(life.hp,72);assert.equal(events.length,0);assert.equal(ridge41.firstContact,null);
 start(72,59,-88.5);tick(4.5);
 assert($('#call41').textContent.includes('低涵洞'),'persistent culvert hint');
 const reversals=[];
 for(const x of [-53,10,59]){
  start(72,x,-85.5);if(x===59)$('#duck').click();
  const stepKey=(key,seconds)=>{down.add(key);tick(seconds);down.delete(key)};
  down.add('ShiftLeft');let t=0;
  while(player.z> -98.5&&t<23&&ridge41.status==='play'){stepKey('KeyW',1/fps);t+=1/fps}
  const crossing=player.z;assert(crossing< -98,'north crossing '+x+' at '+player.z+' health '+life.hp+' low '+params.crouch);
  while(player.z< -87&&t<46&&ridge41.status==='play'){stepKey('KeyS',1/fps);t+=1/fps}
  down.clear();
  assert(player.z>=-87&&ridge41.status==='play'&&!ridge41.crossing,'return crossing '+x+' at '+player.z+' health '+life.hp);
  reversals.push([x,Math.round(life.hp)])
 }
 timing.returns=reversals;
 start(34,-3,-26);tick(.6);
 const dir=camera.getWorldDirection(V());bandage41();tick(1.5);
 assert(dir.dot(camera.getWorldDirection(V()))>.98,'bandage camera must keep heading');tick(1.1);
 assert(life.hp>34);
 stamp33=4;$('#master33').hidden=false;tick(4.5);assert($('#master33').hidden);
 console.log('PASS guard variants, pause, cadence, cover, ally, death, capture, culvert',JSON.stringify(timing))
}
const api={...context(),location:{search:''}};
Function(...Object.keys(api),code+'\nreturn ('+checkGuards.toString()+')()')(...Object.values(api))
 .catch(err=>{console.error(err);process.exitCode=1});
