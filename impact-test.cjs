// node impact-test.cjs --source | --release --file=dist/index.html
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied&&!combat.range);
 const c=combat,[e,other]=front31.ai.units,actor=front31.actors[0].actor;
 const pins=$('#scorePins');
 function checkTravel(){
  assert(pins.hidden&&!pins.children.length,'practice labels in journey');
  assert($('#chase3').hidden&&$('#roundText').hidden,'challenge HUD in journey')
 }
 checkTravel();
 switchWorld(true);followView(0,true);renderSight(.05);
 assert(!pins.hidden&&pins.children.length===5&&c.pins.some(p=>!p.hidden),'range distances missing');
 newChallenge();renderSight(.05);
 assert(!$('#chase3').hidden,'missing challenge');
 switchWorld(false);checkTravel();followView(0,true);renderField31(0);
 for(let i=0;i<2;i++){equipOrPack();renderSight(.03);checkTravel()}
 console.log('PASS no practice labels on startup, after challenge, holster or draw');

 function place(v,x,z,yaw=0){
  Object.assign(v,{x,z,y:floorAt(x,z),yaw});
  if(v===player){hero.position.set(x,v.y,z);hero.rotation.y=player.heading=yaw}
 }
 // Same sight geometry as the archived silhouette samples.
 place(player,0,16,PI);gunCamera(.03,true);
 const point=(x,y)=>V(e.x+x,e.y+y,e.z);
 const sight=p=>sightTrace3(p.clone().sub(camera.position).normalize(),115);
 // Compare a real face, helmet brim, sleeve and the gap between the boots.
 for(const [x,y,headshot] of [[0,1.94,true],[.25,2.5,true],[-.5,1.2,false],[0,1.1,false]]){
  const hit=sight(point(x,y));
  assert(hit.enemy===e&&hit.head===headshot,'wrong part at '+[x,y]);
 }
 assert(!sight(point(0,.2)).enemy,'hit the empty space between the boots');
 // Independently traverse all solid body pieces, skipping the gun itself.
 const ray=new T.Raycaster(),visible=[];
 actor.root.traverse(m=>{if(m.isMesh&&m.material!==outline&&m.parent.name!=='rifle')visible.push(m)});
 let hits=0,misses=0;
 for(const angle of [0,Math.PI/2,Math.PI]){
  actor.root.rotation.y=e.yaw=angle;
  actor.step(.25,{mode:'chase',speed:3});
  actor.root.updateWorldMatrix(true,true);
  for(let i=-7;i<=7;i++)for(let j=1;j<=27;j++){
   const d=point(i*.1,j*.1).sub(camera.position).normalize();
   ray.set(camera.position,d);ray.far=39;
   const mesh=ray.intersectObjects(visible,false)[0];
   const actual=soldierRay31(camera.position,d,39);
   if(!mesh){assert.equal(actual,null);misses++;continue}
   assert(actual?.enemy===e&&Math.abs(actual.d-mesh.distance)<.0001,'moving mesh mismatch');
   assert.equal(actual.head,mesh.object.parent===actor.head);hits++
  }
 }
 assert(hits>400&&misses>200);
 console.log('PASS head, sleeve, gap between boots and moving silhouettes',hits,misses);
 function aim(p,low=false){
  const dx=p.x-player.x,dz=p.z-player.z;
  rig.rot=rig.targetRot=Math.atan2(-dx,-dz);
  rig.pitch=rig.targetPitch=Math.atan2(player.y+sightHeight-p.y,Math.hypot(dx,dz));
  params.carry=true;params.crouch=low;c.wait=0;c.recoil=c.offset=0;
  c.aim=true;c.zoom=1;c.steady=true;c.focusDepth=Math.hypot(dx,dz);
  for(let i=0;i<40;i++){updateGuns(.03);playerFrame(.03);gunCamera(.03,true)}
  renderField31(0);scene.updateMatrixWorld(true)
 }
 const onScreen=()=>{ray.setFromCamera({x:0,y:0},camera);return ray.ray.direction.clone()};
 for(const weapon of [0,1,2]){
  place(e,0,14.28);
  c.weapon=weapon;aim(point(0,1.9));
  assert(rig.pitch>.7,'near pitch was clamped');
  requestShot();
  assert(c.queued.field.result.enemy===e&&c.queued.field.result.head,'close sight missed');
  clearSight()
 }
 c.weapon=1;
 place(e,0,-9);place(other,.1,12);
 aim(point(0,1.1));requestShot();
 assert(c.queued.sight.enemy===e&&c.queued.field.result.enemy===other,'bullet crossed nearer guard');
 clearSight();place(other,24,3);
 console.log('PASS point blank with all three weapons, nearer guard interception');
 place(player,2.6,9,-PI/2);place(e,8.4,9,-PI/2);aim(point(0,1.95),true);
 requestShot();
 assert.equal(c.queued.sight.enemy?.id,e.id,'camera cannot see over wall');
 releaseShot();renderField31(0);
 assert.equal(e.hp,80,'shot through wall');
 assert(c.lastShot.blocked&&c.lastShot.damage===0&&!$('#impact31').hidden,'missing cover feedback');
 console.log('PASS a visible target behind muzzle cover is protected');
 place(player,0,16,PI);place(e,0,-9);
 aim(point(0,1.1));
 const mag=c.rounds[1][0];
 c.zoom=0;c.raisePose=0;c.aim=false;
 const center=onScreen(),expected=sightTrace3(center,115);
 requestShot();assert(c.queued.delay>0&&expected.enemy===e&&!expected.head);
 place(e,2,-9);renderField31(.1);
 c.queued.delay=0;renderSight(.01);front31.flash=.5;front31.loss=14;renderField31(0);
 assert.equal(c.rounds[1][0],mag-1);
 assert.equal(e.hp,25);
 assert.equal(c.lastShot.enemy,e.id);assert.equal(c.lastShot.damage,55);
 assert(c.lastShot.pt.distanceTo(expected.p)<.001,'reticle and impact differ');
 assert(!$('#impact31').hidden&&!$('#wound31').hidden,'crossfire hid an outgoing hit');
 front31.flash=0;
 aim(V(0,9,-9));requestShot();releaseShot();renderField31(0);
 assert.equal(c.lastShot.damage,0);
 assert.equal(e.hp,25);
 assert($('#impact31').hidden,'previous hit still displayed on a miss');
 console.log('PASS trigger-frame aim, moving guard, one damage event, simultaneous injury and miss feedback')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
