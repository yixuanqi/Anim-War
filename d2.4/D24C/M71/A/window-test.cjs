// node window-test.cjs --source | --release --file=dist/index.html
// Verify the geometry used by the two views, not a copy of the village.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,'startup failed');
 const {eye,panes}=room.windows;
 const normal=renderer.render.bind(renderer);
 let passes=0;
 renderer.render=(s,c)=>{
  if(c===eye){
   passes++;
   assert.equal(s,scene);
   assert.equal(renderer.getRenderTarget().texture,panes[0].material.map);
   assert(!hero.visible&&!houseRoot.visible&&world.visible,'recursive window, avatar or missing landscape');
   assert(s.fog&&front31.actors.some(a=>a.actor.root.visible),'missing outdoor fog or patrols')
  }else{
   assert.equal(renderer.getRenderTarget(),null);
   if(indoors())assert(hero.visible&&houseRoot.visible&&!world.visible&&!s.fog,'outside pass leaked into the room')
  }
  normal(s,c)
 };
 let ms=0;
 function step(){queue.shift()(ms+=100)}
 const farms=outsideStops.filter(s=>s.kind==='door');
 assert.equal(farms.length,13);
 const hp=life.hp,start=front31.ai.units[0].z;
 params.carry=false;
 for(const d of farms){
  const f=farmSites[d.index],a=f.a;
  const front=land(f.x,f.z)+2.975*f.sy-floorAt(d.x,d.z);
  assert(front>3.24,'door below rabbit ears at '+d.label);
  const [x,z]=displace(d.x,d.z);
  assert(Math.hypot(x-d.x,z-d.z)<.01,'door is obstructed at '+d.label);
  life.home={x,z,heading:a};life.room=d.index;
  Object.assign(player,{x:0,z:2,y:0,heading:PI});
  hero.position.set(0,0,2);
  rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.38;
  refreshScene();followView(0,true);
  const before=passes;
  step();
  assert.equal(passes,before+1,'no exterior render at '+d.label);
  for(const [i,pane] of panes.entries()){
   // Both rear window centres must map to their actual glazing, even
   // though one virtual camera spans the full width of the wall.
   const u=(i?1:-1)*2.37*f.s,v=-4.095*f.s;
   const centre=V(f.x+u*cos(a)+v*sin(a),land(f.x,f.z)+1.916*f.sy,f.z+v*cos(a)-u*sin(a));
   const projected=centre.project(eye);
   const uv=pane.geometry.attributes.uv;
   assert(Math.abs(projected.x-(uv.getX(0)+uv.getX(1)-1))<1e-5);
   assert(Math.abs(projected.y)<1e-5&&Math.abs(projected.z+1)<1e-5,'wrong facade or view direction')
  }
  const sign=eye.projectionMatrix.elements[8],pos=eye.position.clone();
  player.x=-4;player.z=-1;followView(0,true);step();
  assert(eye.position.distanceTo(pos)>1&&Math.abs(eye.projectionMatrix.elements[8]-sign)>.1,'no parallax');
  assert(!cutawayEnabled.value&&renderer.shadowMap.enabled);
  assert(front31.ai.units.every(e=>!e.sees&&e.mode!=='aim'),'indoor position was targeted')
 }
 assert.equal(hp,life.hp);
 assert(Math.abs(front31.ai.units[0].z-start)>1,'outdoor patrols froze');
 life.room=-1;refreshScene();reset();const n=passes;step();
 assert(passes===n&&world.visible&&!houseRoot.visible&&cutawayEnabled.value,'window pass active outdoors');
 console.log('PASS 13 farm entrances, paired rear-window projections, parallax, outdoor patrols and scene restoration')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
