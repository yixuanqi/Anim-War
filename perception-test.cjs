// node perception-test.cjs --source | --release --file=dist/index.html
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,'game did not start');
 const dt=1/fps;
 const place=(x,z)=>Object.assign(player,{x,z,y:floorAt(x,z)});
 const runFor=(ai,s)=>{for(let i=0;i<Math.ceil(fps*s);i++)ai.tick(dt)};
 // First patrol starts facing south along a clear road. Turn the guard or
 // move the player along this same lane so cover is identical on each side.
 function laneGuard(distance,yaw=0,movement='idle',hour=15){
  const ai=makePatrol31(),e=ai.units[0];
  e.yaw=yaw;life.time=hour;
  place(e.x,e.z+distance);
  Object.assign(motion,{move:+(movement!=='idle'),run:+(movement==='run'),low:+(movement==='crouch')});
  ai.tick(dt);
  return {ai,e}
 }
 const front=laneGuard(8).e.alert;
 for(const side of [-1,1]){
  const {ai,e}=laneGuard(8,side*PI/2);
  assert(e.sees&&e.alert>0&&e.alert<front&&!e.hot,'peripheral detection should be slower than frontal');
  assert(Math.abs(e.yaw)<PI/2,'no turn toward movement on the flank');
  runFor(ai,2);assert(e.hot&&e.mode==='aim','side sighting did not lead to contact')
 }
 assert(!laneGuard(8,PI/2,'idle',23).e.sees,'night sight too strong');
 assert(!laneGuard(8,PI/2,'crouch').e.sees,'crouch failed to reduce visibility');
 console.log('PASS left/right peripheral sight, reaction time, night and crouch');

 const silent=laneGuard(-5);
 runFor(silent.ai,1);
 assert(silent.e.mode==='patrol'&&!silent.e.sees,'stationary player detected from behind');
 assert.equal(laneGuard(-4,0,'crouch').e.mode,'patrol','quiet rear approach not possible');
 for(const [distance,movement] of [[-2.2,'idle'],[-5,'walk'],[-12,'run']]){
  const {ai,e}=laneGuard(distance,0,movement);
  assert(!e.sees&&!e.hot&&e.mode==='search'&&e.heard>0,'rear cue did not trigger investigation');
  assert(Math.abs(e.yaw)>0,'guard did not turn to check behind them');
  runFor(ai,.8);
  assert(e.sees,'guard failed to acquire target after turning')
 }
 console.log('PASS stationary rear blind spot, silent approach, proximity, walk and sprint');

 const gun=laneGuard(-13);
 gun.ai.noise(player.x,player.z,36);
 assert(gun.e.mode==='search'&&!gun.e.hot&&!gun.e.sees,'gunfire granted immediate sight');
 const snapshot=JSON.parse(JSON.stringify(gun.ai.save()));
 const copy=makePatrol31();copy.restore(snapshot);
 const listener=copy.units[0];
 place(0,31);
 runFor(copy,.4);
 assert(listener.lastZ===snapshot[0].lastZ&&listener.lastX===snapshot[0].lastX&&Math.hypot(listener.lastX,listener.lastZ+22)<=2&&!listener.sees&&!listener.hot,'sound tracked player after they moved');
 assert(Math.abs(listener.yaw)>1.6,'listener failed to face last sound');
 const struck=laneGuard(-8);
 struck.ai.alertHit(struck.e);
 const hitEstimate=[struck.e.lastX,struck.e.lastZ];
 struck.ai.noise(player.x,player.z,19);
 struck.ai.noise(1,0,18,struck.ai.units[1]);
 assert(struck.e.hot&&struck.e.mode==='search'&&!struck.e.sees&&struck.e.lastX===hitEstimate[0]&&struck.e.lastZ===hitEstimate[1]&&Math.hypot(struck.e.lastX,struck.e.lastZ+17)<=2,'allied shot displaced the threat');
 runFor(struck.ai,.85);
 assert(struck.e.mode==='aim'&&struck.e.windup<1&&struck.e.sees,'hit guard failed to reacquire attacker');
 console.log('PASS audible shot, saved sound location, damage response and allied gunfire');

 const wall=makePatrol31(),e=wall.units[0],farm=farmSites[0];
 // This section of stone wall covers the torso but leaves the head exposed.
 Object.assign(e,{x:1,z:8,y:floorAt(1,8),yaw:PI/2});
 place(6,8);wall.tick(dt);
 assert(e.sees&&!e.hot,'head above low wall was invisible');
 motion.low=1;wall.tick(dt);
 assert(!e.sees,'crouching behind the wall did not break sight');
 motion.low=0;wall.restore();
 const side=d=>[farm.x+sin(farm.a)*d,farm.z+cos(farm.a)*d];
 const [x,z]=side(-4);
 Object.assign(e,{x,z,y:floorAt(x,z),yaw:farm.a});
 place(...side(4));motion.move=motion.run=1;
 wall.tick(dt);
 assert(!e.sees&&!e.hot&&e.mode==='patrol','footsteps carried too far through the house');
 wall.noise(player.x,player.z,36);
 runFor(wall,.55);
 assert(!e.sees&&!e.hot&&e.mode==='search'&&!e.windup,'gunshot acquired player through house');
 wall.alertHit(e);runFor(wall,.45);
 assert(!e.sees&&e.mode==='search'&&!e.windup,'damage acquired player through house');
 const fresh=makePatrol31();place(start.x,start.z);motion.move=motion.run=0;
 for(let i=0;i<35*fps;i++){
  fresh.tick(dt);
  assert(fresh.units.every(g=>!g.hot&&g.mode==='patrol'),'guard aggro at idle spawn')
 }
 console.log('PASS low cover, farmhouse occlusion, muffled steps, no lock through cover and safe spawn')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
