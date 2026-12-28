// Test the actual camp, both shots, cloth joints and wardrobe recovery with
// Three.js projections at each sampled frame. No WebGL context is needed.
'use strict';
const {code,context}=require('./p3test.cjs');
async function check(){
 for(let j=0;j<180&&!readied;j++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,$('#loading span').textContent);
 const c=camp35,step=1/fps;
 assert(c&&!c.gate.visible&&!c.yard.visible);
 assert.deepEqual(displace(0,-189.6),[0,-189.6]);
 player.z=-184;player.x=0;
 homeFrame35(step,null);
 assert(c.gate.visible&&c.yard.visible&&c.guard.glasses&&c.friends.length===2);
 assert(c.guard.paws[1].paw.position.y>.83);
 const arm=c.guard.paws[1].paw;
 // Cast against ink-free camp geometry. A valid projected point can still
 // be hidden behind a flagpole, tree, fire or the cook during the crane shot.
 const blockers=world.children.filter(m=>m.isMesh&&!m.userData.ink&&m.geometry.boundingSphere?.center.z< -170);
 blockers.push(...c.flames);
 for(const n of c.friends)n.base.traverse(o=>{if(o.isMesh)blockers.push(o)});
 player.z=-165;homeFrame35(step,null);
 assert(arm.position.y>.95&&c.guard.glasses.position.y>.95);
 for(const hat of [0,2,1]){
  setLook32({...defaults,hat,coat:hat,bag:hat});
  const before=JSON.stringify(confirmedLook34());
  for(let k=0;k<=21*fps;k++){
   const t=k/fps;
   clock+=step;
   pose(step,{move:0,run:0,aim:0,armed:0,low:0,carry:false,kit:hat!==2,turn:0,step:()=>({lift:0,slope:0,roll:0})});
   homeFrame35(step,{t});
   hero.updateWorldMatrix(true,true);
   assert.equal(c.soup.visible,t>=7);
   assert.equal(steelCap.visible,t<7&&hat===0);
   assert.equal(c.cap.visible,t>=7&&hat===0);
   assert.equal(c.beret.visible,t>=7&&hat===1);
   if(t>=7){
    for(const a of arms){
     const grip=V(.237*a.side,-.069,-.017).applyQuaternion(c.soup.quaternion).add(c.soup.position);
     assert(a.paw.position.distanceTo(grip)<.001)
    }
   }
   if(t>=9.85&&t<10.35){
    const rim=c.soup.localToWorld(V(0,.011,-.218)),lip=head.localToWorld(V(0,-.226,.425));
    assert(lip.distanceTo(rim)<.05,'bowl misses the mouth')
   }
   if(!hat&&k%Math.ceil(fps/3)===0){
    c.yard.updateWorldMatrix(true,true);
    const focus=head.getWorldPosition(V()).sub(camera.position);
    const ray=new T.Raycaster(camera.position,focus.clone().normalize(),.02,focus.length()-.28);
    assert.equal(ray.intersectObjects(blockers).length,0,'obstruction at '+t)
   }
   const targets=t<7?[head,c.guard.skull]:[head,c.soup];
   for(const o of targets){
    const pt=o.getWorldPosition(V()).project(camera);
    assert(Math.abs(pt.x)<.91&&Math.abs(pt.y)<.91&&Math.abs(pt.z)<1,
     'out of frame at '+t+' '+pt.toArray())
   }
   assert(camera.position.y>land(camera.position.x,camera.position.z)+.35);
   assert(camera.matrixWorld.elements.every(Number.isFinite));
   assert(!gun.visible)
  }
  resetHome35();
  assert.equal(JSON.stringify(confirmedLook34()),before);
  assert.equal(c.lamp.intensity,0);assert(!c.cinema&&!c.soup.visible&&!c.gate.visible);
  assert.equal(gear.pack.visible,hat!==2);
  assert.equal(steelCap.visible,hat===0);assert.equal(beret.visible,hat===1)
 }
 console.log('PASS camp, signal, binoculars, salute and soup cameras, hand contact, hats and gear restore',fps,innerWidth,innerHeight)
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1})
