// Use the game's live marksman, meshes, input and saves. No scripted hits.
'use strict';
const {code,context}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied&&!combat.range);
 const c=combat,guards=front31.ai.units,[e,other,third]=guards;
 const dt=1/fps,book=skills33();
 function pump(seconds,patrol=false){
  for(let n=0;n<Math.ceil(seconds*fps);n++){
   clock+=dt;
   updateGuns(dt);
   const steps=Math.ceil(dt*36);
   for(let j=0;j<steps;j++)playerFrame(dt/steps);
   if(patrol)tickField31(dt);
   followView(dt,true);renderSight(dt);renderField31(dt);tickScope33(dt);
   scene.updateMatrixWorld(true)
  }
 }
 function pointAt(g){
  const x=g.x-player.x,z=g.z-player.z;
  rig.rot=rig.targetRot=Math.atan2(-x,-z);
  rig.pitch=rig.targetPitch=Math.atan2(player.y+sightHeight-g.y-1.55,Math.hypot(x,z))
 }
 function place(g,x,z){Object.assign(g,{x,z,y:floorAt(x,z)})}
 function fire(g){
  pointAt(g);pump(.3);requestShot();
  assert(c.queued?.field.result.enemy===g,'target not in actual sight');
  pump(.18);
  assert.equal(c.lastShot?.enemy,g.id);
  assert.equal(c.lastShot.damage,80);assert.equal(g.hp,0)
 }
 // A 15 m observation must never pass the 20 m threshold.
 place(player,0,16);awake();selectGun(2);pump(1);assert.equal(c.weapon,2);
 setAim(true);
 place(e,0,1);pointAt(e);pump(2.3);
 assert.equal(book.sniper,0,'too close');
 const farm=farmSites[0];
 place(player,farm.x,farm.z+13);place(e,farm.x,farm.z-13);
 pointAt(e);pump(2.3);
 assert.equal(book.sniper,0,'tracked through farmhouse');
 // Begin outside the new long-range observation band so the sentry keeps moving.
 place(player,0,22);place(e,0,-9);pointAt(e);pump(.72);
 assert(reticle33.seconds>.25&&reticle33.seconds<1.5);
 setAim(false);pump(.55);assert.equal(reticle33.seconds,0);
 setAim(true);pointAt(e);
 const ammo=c.rounds[2][0];
 pump(2.2,true);
 assert.equal(book.sniper,1,'tracking a real moving patrol should teach observation');
 assert.equal(c.rounds[2][0],ammo);
 const spot=book.map.points.find(p=>p.id==='post0');
 assert(spot&&spot.kind==='post');
 const z=spot.z;
 assert.equal(scopeDistrict33(e),scopeDistrict33({x:0,z:-6,id:other.id}),'the same location counts once');
 pump(.32,true);
 assert(spot.z===z&&Math.abs(e.z-z)>.1,'the map must not follow a moving guard');
 console.log('PASS real patrol tracking without firing, range, wall and lost sight checks');
 fire(e);
 assert(book.aim.pending);
 assert.deepEqual(book.aim.posts,[0]);
 other.mode='chase';pump(3.5);assert.equal(book.sniper,1,'pursuit is not safe');
 const saved=JSON.stringify(book);
 switchWorld(true);pump(4);
 assert.equal(scopeRank33(),0);
 switchWorld(false);assert.equal(JSON.stringify(skills33()),saved);
 for(const g of guards)if(g.hp>0)Object.assign(g,{mode:'patrol',hot:false,sees:false});
 pump(3.2);assert.equal(book.sniper,2);
 assert(!book.aim.relocated);
 console.log('PASS scoped hit, active pursuit, practice isolation and safe withdrawal');
 place(third,-23,-17);
 setAim(true);pointAt(third);pump(.65);fire(third);
 pump(3.2);
 assert.equal(book.sniper,2,'two shots without moving should not grant mastery');
 setAim(false);down.add('KeyS');down.add('ShiftLeft');pump(3.5);down.clear();pump(3.3);
 assert(life.trek>=6);
 assert.equal(book.sniper,3);
 assert.deepEqual(book.aim.posts,[0,2]);
 assert.equal(JSON.parse(localStorage.getItem(SAVE)).life.skills33.sniper,3);
 place(other,0,-6);pointAt(other);setAim(true);pump(.8);
 assert(!$('#scopeEstimate33').hidden,'missing sight estimate');
 c.breath=.2;updateGuns(.1);assert(Math.abs(c.breath-.2322)<.0001);
 assert.equal(book.log.filter(v=>v.key==='sniper').length,3);
 const healthy=c.wobble;
 life.water=6;life.energy=8;gunCamera(dt,true);
 assert(c.wobble>healthy,'mastery must not cancel fatigue and thirst');
 console.log('PASS two districts, actual reposition, estimate, recovery and survival penalties');
 assert(restore());assert.equal(skills33().sniper,3);
 capture31('演练被俘');assert.equal(skills33().sniper,3);
 life.hp=0;die32('演练死亡');
 assert(!JSON.parse(localStorage.getItem(SAVE)).life);
 newRun32();
 assert.equal(skills33().sniper,0);assert.deepEqual(skills33().aim,{});
 console.log('PASS reload and capture retain skills, death resets the next journey');
 // Prove the opening opportunity through the full game loop, using only keys.
 let elapsed=0;
 const key=code=>{window.onkeydown({code,preventDefault(){}});window.onkeyup({code})};
 const advance=seconds=>{for(let n=0;n<Math.ceil(seconds*fps);n++)queue.shift()(elapsed+=1000/fps)};
 key('Digit3');advance(1);key('KeyX');advance(2.1);
 assert.equal(skills33().sniper,1);assert.equal(combat.rounds[2][0],5);
 key('Space');advance(.45);assert.equal(combat.lastShot.enemy,0);
 assert(skills33().aim.pending);
 console.log('PASS fresh journey, 3 and X track then Space hits from spawn')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
