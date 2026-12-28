// Real level triangles + r128 shader hooks. Check pixels separately in WebGL.
'use strict';
const {context,code}=require('./p3test.cjs');

async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 const uniforms=[landscapeMat,contourMat].map(m=>{
  const basic=T.ShaderLib.basic;
  const s={uniforms:{},vertexShader:basic.vertexShader,fragmentShader:basic.fragmentShader};
  m.onBeforeCompile(s);
  assert(s.vertexShader.includes('cutPoint='));
  assert(s.fragmentShader.includes('cutPoint-chaseEye'));
  assert(!s.fragmentShader.includes('cameraPosition'));
  return s.uniforms
 });
 const ray=new T.Raycaster();
 function pose(x,z,yaw,pitch,aspect){
  portrait=aspect<.91;
  camera.aspect=aspect;
  const y=floorAt(x,z);
  Object.assign(player,{x,y,z});
  hero.position.set(x,y,z);
  rig.rot=rig.targetRot=yaw;rig.pitch=rig.targetPitch=pitch;
  if(inBarn32())useCamera(0,true);
  else{params.carry=true;combat.weapon=0;gunCamera(0,true)}
  for(const fn of moving)fn(0,0,camera);
  scene.updateMatrixWorld(true);camera.updateMatrixWorld();
  updateCutaway();
  for(const u of uniforms){
   assert(u.chaseEye.value.equals(camera.position));
   assert(u.chaseForward.value.distanceTo(camera.getWorldDirection(V()))<1e-6);
   assert(u.bunnyFocus.value.distanceTo(hero.position)<1.7);
   assert.equal(u.cutawayEnabled.value,!inBarn32())
  }
  const meshes=[];
  world.traverseVisible(o=>{
   if(o.material===landscapeMat||o.material===contourMat)meshes.push(o)
  });
  return meshes
 }
 const aspect=innerWidth/innerHeight;
 pose(3,13,1.2,.35,aspect);
 // Trace the old, erroneous origin-to-player cut and find the actual
 // wall surface it intersected. The correct camera sees it beyond the hero.
 function wall(x,z,yaw,pitch,tx,tz){
  const meshes=pose(x,z,yaw,pitch,1920/879);
  const {bunnyFocus,chaseEye,chaseForward}=uniforms[0];
  const focus=bunnyFocus.value,eye=chaseEye.value;
  ray.set(V(),focus.clone().normalize());ray.far=focus.length()*.93;
  const hit=ray.intersectObjects(meshes,false).find(({point:p})=>
   Math.abs(p.x-tx)<1.1&&Math.abs(p.z-tz)<2&&p.y>focus.y-1.36);
  assert(hit,'fixture must hit an actual surface in the old cut');
  assert(hit.point.clone().sub(focus).dot(chaseForward.value)>0);
  assert(hit.point.clone().sub(eye).dot(focus.clone().sub(eye))>focus.distanceToSquared(eye));
  const p=hit.point.clone().project(camera);
  assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1,'surface must be in frame')
 }
 wall(9,26,0,.18,4.25,14);
 console.log('PASS intact foreground-facing side of the wheat field wall');
 // A camera embedded in the canopy used to see the reverse ink shell
 // even at all four corners. Check every layer along nine screen rays.
 for(const [x,z,yaw,pitch] of [[6.2,16.9,0,.22],[5.5,17.25,0,.2],[7.5,17,-.18,.15]]){
  const meshes=pose(x,z,yaw,pitch,1920/879);
  const eye=chaseEye.value,body=cutaway.value.clone().sub(eye),view=chaseForward.value;
  for(const u of [-1,0,1])for(const v of [-1,0,1]){
   ray.setFromCamera(new T.Vector2(u,v),camera);ray.far=6;
   const hits=ray.intersectObjects(meshes,false);
   assert(hits.some(h=>h.object.material===contourMat),'missing crown on test ray');
   for(const {point,object} of hits){
    const delta=point.clone().sub(eye),d=delta.dot(view),t=delta.dot(body)/body.lengthSq();
    assert(d>0&&d<body.dot(view)-.15&&t>=0&&t<.96);
    assert((delta.x-body.x)*body.x+(delta.z-body.z)*body.z<=0);
    if(d<1.1)continue;
    const radius=delta.addScaledVector(body,-t).length();
    const ink=object.material===contourMat?3.2*(1-sm(3.2,6.2,d)):0;
    const edge=mix(1.45,.86,sm(.56,.95,t))+2.8*(1-sm(1,3.6,d))+ink;
    assert(point.y>cutaway.value.y-1.4&&radius<edge,'opaque layer on a canopy ray')
   }
  }
 }
 console.log('PASS camera inside and beside canopy, 27 sight lines');
 startDrill32();
 assert(inBarn32());
 wall(-80,-1,-PI/2,.16,-72,-1);
 for(let i=0;i<8;i++)pose(-80,-1,TAU*i/8,.18,aspect);
 console.log('PASS barn walls and orbit, aspect',aspect.toFixed(2))
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
