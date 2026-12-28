// node bridge-test.cjs --source | --release --file=dist/index.html
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied&&!combat.range,'journey did not start');
 const planks=world.children.find(m=>m.material===plankMat);
 const soil=scene.children.find(m=>m.isMesh&&m.material.map?.image===linen);
 const ray=new T.Raycaster();
 for(const b of bridges){
  // Compare the rendered, batched geometry to the actual movement surface.
  // The old western bridge could be buried by over 2.7 m near its south end.
  for(const dx of [-b.w,-b.w+.72,0,b.w-.72,b.w]){
   for(const d of [-9.53,-8.5,-7.6,-7,-6.2,-5.4,-3,0,3,5.4,6.2,7,7.6,8.5,9.53]){
    const x=b.x+dx,z=b.z+d;
    ray.set(V(x,10,z),V(0,-1,0));
    const deck=ray.intersectObject(planks)[0],ground=ray.intersectObject(soil)[0];
    assert(deck&&ground,'missing geometry at '+[x,z]);
    assert(Math.abs(deck.point.y-floorAt(x,z))<.001,'walk surface off the deck at '+[x,z]);
    assert(ground.point.y<=deck.point.y+.001,'bank above bridge at '+[x,z]);
    if(Math.abs(d)>9.5)assert(deck.point.y-ground.point.y<.03,'step at bridge end')
   }
  }
  for(const s of [-1,1])for(const d of [-7,0,7]){
   const z=b.z+d,y=floorAt(b.x,z);
   const [x]=displace(b.x+s*(b.w-.1),z);
   assert(Math.abs(x-b.x)<=b.w-.65,'rabbit intersects a rail');
   const crosses=h=>segmentObstruction(V(b.x,y+h,z),V(b.x+s*(b.w+.4),y+h,z));
   assert(crosses(1)<1&&crosses(1.8)===1,'rail obstruction detached from deck')
  }
 }
 console.log('PASS geometry, banks, walking surface and side rails on both bridges');
 params.carry=false;down.add('KeyW');down.add('ShiftLeft');
 for(const b of bridges)for(const s of [-1,1]){
  const x=b.x,z=b.z-11*s;
  rig.rot=rig.targetRot=s>0?PI:0;
  Object.assign(player,{x,z,y:floorAt(x,z),heading:s>0?0:PI});
  for(let i=0;s*(player.z-b.z)<11;i++){
   assert(i<600,'could not cross bridge');
   playerFrame(1/60);
   assert(Math.abs(player.y-floorAt(player.x,player.z))<.04,'height jump on approach')
  }
 }
 down.clear();
 Object.assign(player,{x:-29,z:-39.3,heading:0,y:floorAt(-29,-39.3)});
 rig.rot=rig.targetRot=-1.16;rig.pitch=rig.targetPitch=.36;
 for(const carry of [false,true]){
  params.carry=carry;followView(0,true);
  for(const h of [.15,1.15,2.5]){
   const to=V(player.x,player.y+h,player.z).sub(camera.position);
   ray.far=to.length()-.02;
   ray.set(camera.position,to.normalize());
   assert(!ray.intersectObject(soil).length,'terrain obscures the rabbit from the west')
  }
 }
 const well=blocks.find(p=>p.x===12.1&&p.z===-63.4);
 const eye=V(well.x,well.hi-.3,well.z+22),target=V(well.x,well.hi-.3,well.z-2);
 assert(segmentObstruction(eye,target)<1,'far end of sightline ignored');
 console.log('PASS both crossing directions, western camera view and distant cover')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
