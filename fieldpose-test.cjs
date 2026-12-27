// Inspect the live rig in torso and world space, without a screenshot fixture.
// node fieldpose-test.cjs --source   |   --release --file=dist/index.html
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<160;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 const p=fieldPose33,dt=1/fps;
 const [writer,support]=arms;
 const step=()=>({lift:0,slope:0,roll:0});
 let low=0;
 function frame(kind,u=0,carry=false,gestureKind=null){
  pose(dt,{move:0,run:0,low,aim:0,armed:0,carry,kit:true,turn:0,step});
  gesture(gestureKind,.5,null,clock);
  frameFieldPose33(dt,kind,u);
  hero.updateWorldMatrix(true,true);
  if(p.root)p.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),'invalid prop transform'));
  assert.equal(gun.visible,carry,'field pose stole or drew a weapon');
  for(const a of arms){
   if(carry||gestureKind)continue;
   assert(Math.abs(a.shoulder.distanceTo(a.elbow)-.255)<.001,'upper arm changed length');
   assert(Math.abs(a.elbow.distanceTo(a.paw.position)-.266)<.001,'forearm changed length');
   const anchor=V(a.side*.309*1.086,.658*.817,.006);
   assert(a.shoulder.distanceTo(anchor)<.115,'shoulder pulled out of socket');
   assert(a.elbow.x*a.side>.20,'elbow inside torso')
  }
  assert(writer.paw.position.distanceTo(support.paw.position)>.27,'paws overlap')
 }
 function settle(){
  for(let i=0;i<Math.ceil(.38*fps);i++)frame(null);
  assert(!p.root?.visible&&!p.kind,'item still visible after putting it away')
 }
 function show(kind){
  for(let i=0;i<Math.ceil(.75*fps);i++)frame(kind,.4)
 }
 for(const outfit of [0,1,2]){
  setLook32({hat:outfit,coat:outfit,bag:outfit,scarf:outfit===2?3:outfit});
  low=outfit%2;
  show('observe');
  assert.equal(steelCap.visible,outfit===0);
  assert.equal(beret.visible,outfit===1);
  for(let i=0;i<2*fps;i++){
   rig.pitch=.24*sin(i*TAU/fps);frame('observe');
   const brim=writer.paw.getWorldPosition(V());
   head.worldToLocal(brim);
   // Check actual surface contact. A head-local rectangular target allowed
   // long rubber arms and made a temple salute look like a distant wave.
   const skinGap=Math.hypot(brim.x/.528,brim.y/.413,brim.z/.476);
   assert(skinGap>1.17&&skinGap<1.32&&brim.z>eyes[0].position.z-.054&&brim.y>eyes[0].position.y&&brim.x<-.39,'paw failed to shade eyes');
   if(!outfit){
    const verts=helmet.geometry.attributes.position,point=writer.paw.getWorldPosition(V());
    let gap=Infinity;
    for(let j=0;j<verts.count;j++){
     const vertex=V().fromBufferAttribute(verts,j);
     if(vertex.y<.08)gap=Math.min(gap,helmet.localToWorld(vertex).distanceTo(point))
    }
    assert(gap>.106&&gap<.165,'brim to paw clearance '+gap)
   }
   assert(writer.elbow.y<writer.paw.position.y-.14,'raised elbow obscures hand');
   assert(!p.root?.visible)
  }
  show('compass');
  for(let i=0;i<18;i++){
   hero.rotation.y=TAU*i/18;
   frame('compass');
   assert(p.root.visible&&p.dial.visible&&p.cap.rotation.x>2);
   const north=V(0,0,1).applyQuaternion(p.needle.getWorldQuaternion(new T.Quaternion()));
   assert(north.z<-.79&&Math.abs(north.x)<.018,'red needle lost world north')
  }
  show('map');
  assert(p.root.visible&&p.book.visible&&!p.pen.visible&&!p.dial.visible);
  for(const a of arms){
   const grip=p.book.worldToLocal(a.paw.getWorldPosition(V()));
   assert(grip.distanceTo(V(.261*a.side,-.14,-.123))<.015,'palm missed the notebook')
  }
  settle();
  show('letter');assert(p.root.visible&&p.letter.visible&&!p.book.visible);
  for(const a of arms){
   const grip=p.letter.worldToLocal(a.paw.getWorldPosition(V()));
   assert(grip.distanceTo(V(.311*a.side,-.081,-.085))<.012,'letter slipped out of hand')
  }
  settle()
 }
 console.log('PASS changing outfits, shading eyes, holding map and true north during turns');
 setLook32(defaults);low=0;
 show('observe');
 let ink=0,contact=0,previous=null;
 const ray=new T.Raycaster();
 for(let i=0;i<=3*fps;i++){
  const u=i/(3*fps);
  frame('plot',u);
  if(u>=.23&&u<=.76){
   assert(p.book.visible&&p.pen.visible,'missing field kit');
   assert(torso.position.y<.39&&legs[0].foot.position.z<-.19,'rabbit did not kneel');
   const progress=sm(.218,.765,u);
   const tip=p.pen.getWorldPosition(V());
   const local=p.book.worldToLocal(tip.clone());
   assert(local.distanceTo(p.curve.getPointAt(progress))<.001,'tip detached from stroke');
   const counts=p.stroke.geometry.drawRange.count;
   assert(counts>=ink&&Math.abs(counts/p.stroke.geometry.index.count-progress)<.012,'ink did not follow tip');
   ink=counts;
   const grip=p.pen.worldToLocal(writer.paw.getWorldPosition(V()));
   assert(Math.hypot(grip.x,grip.z)<.001&&grip.y>.16&&grip.y<.21,'writer lost pencil');
   ray.set(tip,Y.clone().applyQuaternion(p.pen.getWorldQuaternion(new T.Quaternion())));
   ray.far=.51;
   assert(!ray.intersectObject(face,false).length,'pencil entered cheek');
   contact++
  }
  if(previous)assert(previous.distanceTo(writer.paw.position)<6.7*dt,'abrupt paw motion');
  previous=writer.paw.position.clone()
 }
 assert(contact>fps&&ink>.85*p.stroke.geometry.index.count);
 settle();
 console.log('PASS kneeling, continuous wrist motion, pencil grip, tip and ink contact');
 show('plot');frame('plot',.5,true);assert(!p.root.visible&&gun.visible);
 show('compass');frame(null,0,false,'bandage');assert(!p.root.visible&&handScenes.active);
 show('plot');settle();
 console.log('PASS interruption by a weapon, bandage or cancellation');
 // Exercise the same callbacks and frame loop used by the live map.
 for(const e of front31.ai.units){e.mode='down';e.hp=0}
 const tick=seconds=>{for(let i=0;i<seconds*fps;i++)game(last+1000*dt)};
 params.carry=true;awake();tick(.35);
 toggleSurvey33();tick(.56);assert(p.kind==='observe'&&!gun.visible);
 // A pose can be valid in local space yet read as a floating sleeve
 // from behind. Sample the actual mesh in the gameplay camera.
 const pawMesh=writer.paw.geometry.attributes.position;
 for(const pitch of [-.14,.08,.25]){
  rig.pitch=rig.targetPitch=pitch;tick(.42);
  hero.updateWorldMatrix(true,true);
  let visible=0,total=0,earY=1;
  for(const ear of ears)ear.traverse(m=>{
   if(!m.isMesh)return;
   const pos=m.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){
    const y=m.localToWorld(V().fromBufferAttribute(pos,i)).project(camera).y;
    earY=Math.min(earY,(1-y)/2)
   }
  });
  assert(earY*innerHeight>innerHeight/2+20,'ears entering observation reticle '+earY);
  for(let i=0;i<pawMesh.count;i+=3){
   const at=writer.paw.localToWorld(V().fromBufferAttribute(pawMesh,i));
   ray.set(camera.position,at.clone().sub(camera.position).normalize());
   ray.far=at.distanceTo(camera.position);
   if(!ray.intersectObjects([face,...steelCap.children],false).length)visible++;
   total++
  }
  assert(visible/total>.22,'head obscured the paw ('+visible+'/'+total+')')
 }
 console.log('PASS gameplay camera keeps the raised paw legible and ears below the observation bracket');
 skills33().compass=true;survey33.needle=true;tick(.8);
 assert(p.root.visible&&p.dial.visible&&!gun.visible);
 let done=false;
 startSketch33('地图',()=>done=true);tick(1.5);
 assert(p.root.visible&&p.book.visible&&p.pen.visible&&!gun.visible);
 tick(1.95);assert(done&&!p.root.visible&&gun.visible);
 openChart33();tick(.52);assert(p.root.visible&&p.book.visible&&!p.pen.visible);
 closeGuide();tick(.45);assert(!p.root.visible&&gun.visible);
 toggleSurvey33();tick(.52);startDrill32();tick(.28);assert(!p.root.visible&&!p.kind);
 console.log('PASS live survey, compass, sketch, map, weapon restoration and capture')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
