// Real camera matrices, triangle intersections and projected body landmarks.
// No renderer or GPU required. Run with --source or --release --file=dist/index.html.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let j=0;j<200&&!readied;j++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 // Accelerate repeated rays in a large batched r128 mesh by testing boxes
 // around consecutive triangle groups before visiting their actual faces.
 const ranges=new WeakMap(),caster=new T.Raycaster(),inverse=new T.Matrix4(),ray=new T.Ray();
 const a=V(),b=V(),c=V(),hit=V(),vp=new T.Matrix4(),frustum=new T.Frustum();
 let rays=0,shots=0,missing=0;
 function chunks(g){
  if(ranges.has(g))return ranges.get(g);
  const p=g.getAttribute('position'),idx=g.index?.array,count=idx?.length||p.count;
  const boxes=[];
  for(let start=0;start<count;start+=576){
   const end=Math.min(count,start+576),box=new T.Box3();
   for(let i=start;i<end;i++)box.expandByPoint(a.fromBufferAttribute(p,idx?idx[i]:i));
   boxes.push({box,start,end})
  }
  ranges.set(g,boxes);return boxes
 }
 function discarded(m,p){
  if(!cutawayEnabled.value||m!==landscapeMat&&m!==contourMat)return false;
  // CPU interior of the outdoor cutaway. Partial dither can't hide the
  // rabbit completely, so only require the opaque part to stay clear.
  const vec=p.clone().sub(camera.position),body=cutaway.value.clone().sub(camera.position);
  const depth=vec.dot(chaseForward.value),t=vec.dot(body)/body.lengthSq();
  if(depth<=0||depth>=body.dot(chaseForward.value)-.15||t<0||t>=.96||
    (vec.x-body.x)*body.x+(vec.z-body.z)*body.z>0)return false;
  if(depth<1.1)return true;
  let edge=mix(1.45,.86,sm(.56,.95,t))+2.8*(1-sm(1,3.6,depth));
  if(m===contourMat)edge+=3.2*(1-sm(3.2,6.2,depth));
  return p.y>cutaway.value.y-1.4&&vec.addScaledVector(body,-t).length()<edge+.21
 }
 function solid(objects,max){
  rays++;
  for(const o of objects){
   const m=o.material,g=o.geometry,p=g.attributes.position,idx=g.index?.array;
   ray.copy(caster.ray).applyMatrix4(inverse.copy(o.matrixWorld).invert());
   for(const {box,start,end} of chunks(g)){
    if(!ray.intersectsBox(box))continue;
    for(let k=start;k<end;k+=3){
     a.fromBufferAttribute(p,idx?idx[k]:k);
     b.fromBufferAttribute(p,idx?idx[k+1]:k+1);
     c.fromBufferAttribute(p,idx?idx[k+2]:k+2);
     if(!(m.side===T.BackSide?ray.intersectTriangle(c,b,a,true,hit):
       ray.intersectTriangle(a,b,c,m.side!==T.DoubleSide,hit)))continue;
     hit.applyMatrix4(o.matrixWorld);
     const d=camera.position.distanceTo(hit);
     if(d>camera.near&&d<max&&!discarded(m,hit))return d
    }
   }
  }
  return 0
 }
 function checkView(label,aspect,x,z,yaw,pitch,zoom=1,kind='',step=0){
  camera.aspect=aspect;portrait=aspect<.91;
  const home=indoors(),y=home?0:floorAt(x,z),s=insideStops.find(s=>s.kind===kind||s.id===kind);
  Object.assign(player,{x,y,z,heading:s?Math.atan2(s.fx-x,s.fz-z):PI});
  hero.position.set(x,y,z);hero.rotation.y=player.heading;
  rig.rot=rig.targetRot=yaw;rig.pitch=rig.targetPitch=pitch;rig.zoom=rig.wanted=zoom;
  const verbs={letter:'read35',hearth:'cook',bed:'sleep',rack:'pick',chest:'search',pantry:'search'};
  task=kind?{kind:verbs[kind]||kind,u:.56,stop:s}:null;
  playerFrame(0);animateCharacter();followView(step,!step);
  if(!home)for(const fn of moving)fn(clock,0,camera);
  scene.updateMatrixWorld(true);camera.updateMatrixWorld();updateCutaway();
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const objects=[];
  for(const child of scene.children)if(child!==hero)child.traverseVisible(o=>{
   if(o.isMesh&&o.material.visible&&!o.material.transparent&&frustum.intersectsObject(o))objects.push(o)
  });
  const mark=label+' '+[aspect.toFixed(2),x,z,yaw,pitch,zoom,kind,step];
  shots++;
  for(const [name,pt] of [['face',head.getWorldPosition(V())],['body',torso.localToWorld(V(0,.37,0))],
    ...ears.map((e,i)=>['ear'+i,e.localToWorld(V(0,.78,0))]),['boots',hero.localToWorld(V(0,.09,0))]]){
   const proj=pt.clone().project(camera);
   assert(Math.abs(proj.x)<1&&Math.abs(proj.y)<1&&Math.abs(proj.z)<1,mark+' offscreen '+name+' '+proj.toArray());
   if(name==='boots')continue;
   caster.set(camera.position,pt.clone().sub(camera.position).normalize());
   const d=solid(objects,camera.position.distanceTo(pt)-(name==='face'?.41:name==='body'?.21:.09));
   assert(!d,mark+' blocked '+name+' '+hit.toArray());
  }
  if(home&&label!=='edge'){
   // Detect exposed background through the real main camera, not just the
   // texture rendered by the second camera through the farmhouse windows.
   for(const u of [-1,-.75,-.5,-.25,0,.25,.5,.75,1])for(const v of [-1,-.5,0,.5,1]){
    caster.setFromCamera({x:u,y:v},camera);
    if(!solid(objects,camera.far)){missing++;assert.fail(mark+' hole '+[u,v])}
   }
  }
 }
 life.room=0;life.home=farmSites[0];params.carry=false;refreshScene();
 const aspects=[1423/807,390/844,21/9];
 for(const aspect of aspects){
  for(const [x,z,yaw,pitch,zoom] of [
   [0,0,0,.49,1],[0,4.9,0,.49,1],[0,4.9,.5,.91,1],[0,4.9,-.5,.91,1],
   [.9,5.5,-.5,.91,1],[-1.5,5.5,.5,.81,1],[0,4.9,.4,.64,1.4],
   [-6.1,5.58,.54,.91,.72],[7,5.56,-.54,.3,1.4],[-6.91,-3.18,-.54,.26,.72],
   [6.8,-.7,.54,.91,.72],[3.67,-3.69,.48,.24,1.4]
  ])checkView('farm',aspect,x,z,yaw,pitch,zoom);
  // Probe the constrained corners behind the desk, chest and bed.
  for(const [u,v] of [[-7.05,0],[-7.05,3.71],[-3.88,-4.95],[2.1,-4.95],[7.02,-.8],[6,.9],[6,3.16]]){
   const [x,z]=room.collide(u,v);
   assert.deepEqual(room.collide(x,z),[x,z], 'oscillating contact '+[x,z]);
   for(const yaw of [-.54,.54])for(const pitch of [.26,.91])checkView('edge',aspect,x,z,yaw,pitch,.72)
  }
  for(const [u,v] of [[0,4.9],[-5.02,0],[6.65,.67],[0,-3.25]]){
   const [x,z]=room.collide(u,v);
   checkView('self',aspect,x,z,0,.5,1,'bandage')
  }
  for(const s of insideStops.filter(s=>s.kind!=='exit')){
   checkView('walk',aspect,s.x,s.z,0,.5);
   for(const dt of [.035,.09,0])checkView('interact',aspect,s.x,s.z,0,.5,1,s.id==='letter'?'letter':s.kind,dt)
  }
 }
 task=null;life.room=-1;refreshScene();reset();
 console.log('PASS farmhouse corners, threshold, props and close-ups',shots,'views',rays,'rays',missing,'uncovered');
 params.carry=true;combat.weapon=0;
 for(const aspect of aspects)for(const [x,z,yaw,pitch] of [
  [0,16,0,.08],[6.2,16.9,0,.22],[5.5,17.25,0,.2],[7.5,17,-.18,.15],[0,-130,.4,.2],[7,-46,0,.24]
 ])checkView('field',aspect,x,z,yaw,pitch);
 startDrill32();
 for(const aspect of aspects)for(let i=0;i<8;i++)checkView('barn',aspect,-80,-1,TAU*i/8,.18);
 console.log('PASS unified camera check including gun, bridge, canopy, north post and barn',shots,'views',rays,'rays')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
