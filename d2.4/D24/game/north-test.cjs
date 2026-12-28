// node north-test.cjs --source | --release --file=dist/index.html
'use strict';
const {code,context}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 const test=(list,duck=false)=>{
  for(let i=1;i<list.length;i++){
   const [a,b]=list[i-1],[c,d]=list[i];
   const n=Math.ceil(Math.hypot(a-c,b-d)/.18);
   for(let j=0;j<=n;j++){
    const x=mix(a,c,j/n),z=mix(b,d,j/n);
    const [u,v]=displace(x,z,blocks,duck);
    assert(Math.hypot(u-x,v-z)<.001,'blocked at '+[x,z])
   }
  }
 };
 test(westTrail35.slice(0,-1));test(mainTrail35.slice(0,-1));
 test([[37,-120],[37,-169],[22,-174]],true);
 test([[-38,-136],[-38,-149],[-41,-158]]);
 test([[1,-147],[1,-137],[10,-137]]);
 test([[-14,-132],[12,-132]]);
 test([[31,-160],[38,-160],[26,-160]]);
 test([[-32,-117],[-40,-121.5],[-47,-124]]);
 console.log('PASS walking lanes, hunter supplies and four patrol corridors');
 for(const duck of [false,true]){
  const places=[];
  let inside=false;
  for(let step=-1240;step<=1240;step++){
   const x=step/20,[u,v]=displace(x,-150,blocks,duck);
   const open=Math.abs(u-x)+Math.abs(v+150)<.001;
   if(open&&!inside)places.push(routeNorth35(x));
   inside=open
  }
  assert.deepEqual(places,duck?['west','road','drain']:['west','road'])
 }
 assert.equal(displace(-95,-150)[0],-62);
 assert.equal(displace(0,-250)[1],-225);
 assert.equal(displace(0,-148)[1],-148);
 assert(inDrain35(37,-150)&&!inDrain35(39,-150));
 console.log('PASS exactly three gaps across the physical cordon, two at standing height');
 const ray=new T.Raycaster(),soil=scene.children.find(o=>o.isMesh&&o.material.map?.image===linen);
 assert(soil);
 for(const [x,z] of [[1,-141],[-38,-150],[37,-148],[37,-160],[37,-164],[23,-102],[-8,-158],[29,-225]]){
  ray.set(V(x,30,z),V(0,-1,0));
  const pt=ray.intersectObject(soil)[0];assert(pt&&Math.abs(floorAt(x,z)-pt.point.y)<.04,'bad floor at '+[x,z])
 }
 for(const x of [-38,0,37])for(const z of [-143,-148,-150,-152,-155]){
  Object.assign(player,{x,z,y:floorAt(x,z),heading:PI});
  rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.171;params.carry=true;
  followView(0,true);
  const end=V(x,player.y+.88,z),dst=camera.position.distanceTo(end);
  ray.set(camera.position,end.clone().sub(camera.position).normalize());
  assert((ray.intersectObject(soil)[0]?.distance??999)>dst,'terrain between hero and camera')
 }
 console.log('PASS northern terrain, water bed and camera clearance');
 let on=0;
 for(let i=0;i<100;i++){
  life.time=21+i/100;
  if(litNorth35(0,-135))on++
 }
 assert(on>3&&on<60,'watchlight does not sweep across the road');
 life.time=12;assert(!litNorth35(0,-135));
 params.carry=false;down.add('KeyW');
 for(const direction of [-1,1]){
  const x=37,z=-150-6*direction;
  rig.rot=rig.targetRot=direction<0?0:PI;
  Object.assign(player,{x,z,y:floorAt(x,z),heading:direction<0?PI:0});
  params.crouch=false;
  for(let i=0;i<150;i++)playerFrame(1/60);
  assert(!underArch35(x,player.z)&&Math.abs(player.z+150)<4,'standing entry into culvert');
  params.crouch=true;
  for(let i=0;direction*(player.z+150)<5;i++){
   assert(i<1200,'stuck inside culvert');
   if(underArch35(x,player.z))params.crouch=false;
   playerFrame(1/60);
   assert(params.crouch,'stood up inside low roof')
  }
 }
 console.log('PASS moving searchlight and crouched culvert crossing in both directions')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
