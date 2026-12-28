// A sentry can see over a wall that its carbine cannot clear. Planning uses
// the levelled rifle, not the idle animation which points across the body.
function readyMuzzle353(x,y,z,target){
 const dx=target.x-x,dz=target.z-z,d=Math.max(.01,Math.hypot(dx,dz));
 const h=clamp((target.y-y-1.35)/d,-.53,.53);
 return V(x+(1.33*dx-.315*dz)/d,y+1.338+h*.836,z+(1.33*dz+.315*dx)/d)
}

// Use a little clearance for moving allies when choosing a lane. The final
// shot also tests the posed meshes, including arms, packs and helmets.
function allyInLane353(e,units,a,b,exact=false){
 const dx=b.x-a.x,dz=b.z-a.z,dd=dx*dx+dz*dz;
 for(const peer of units){
  if(peer===e||peer.hp<=0)continue;
  const t=clamp(((peer.x-a.x)*dx+(peer.z-a.z)*dz)/(dd||1),0,1);
  const y=mix(a.y,b.y,t)-peer.y;
  if(y<-.1||y>2.9)continue;
  const dist2=sq(a.x+t*dx-peer.x)+sq(a.z+t*dz-peer.z);
  if(dist2<sq(.69))return true;
  if(!exact||dist2>sq(1.35))continue;
  const peerActor=front31.actors[peer.id].actor;
  peerActor.root.updateWorldMatrix(true,true);
  const ray=soldierCast31;
  ray.set(a,b.clone().sub(a).normalize());ray.near=.001;ray.far=a.distanceTo(b);
  if(ray.intersectObjects(peerActor.hitMeshes,false).length)return true
 }
 return false
}

function openLane353(e,units,x,y,z,target){
 const start=V(x,y+1.38,z),barrel=readyMuzzle353(x,y,z,target);
 return !allyInLane353(e,units,start,barrel)&&!allyInLane353(e,units,barrel,target)&&
   segmentClear353(start,barrel)&&segmentClear353(barrel,target)
}

function fireLane353(e,units){
 if(!openLane353(e,units,e.x,e.y,e.z,playerPoint31()))return false;
 if(e.cover353){
  e.cover353=null;e.subtask='';e.route=null
 }
 return true
}

// Short lateral moves only. The same walking disk, bridges and terrain as
// the patrol apply, but the torso keeps sight of the last visible target.
function blockedMove353(e,dt,open,clear,turn,units){
 const c=e.cover353??={wait:.5,point:null},target=playerPoint31();
 const dx=target.x-e.x,dz=target.z-e.z,d=Math.max(.01,Math.hypot(dx,dz));
 e.mode='chase';e.windup=e.speed=0;e.route=null;
 turn(e,Math.atan2(dx,dz),dt,5.5);
 if(!c.point&&(c.wait-=dt)<=0){
  c.wait=.8;
  const first=e.id%2?1:-1;
  for(const step of [1.25,2.1,2.95]){
   for(const side of [first,-first]){
    const x=e.x+side*step*dz/d,z=e.z-side*step*dx/d;
    if(!open(x,z)||!clear(e,{x,z})||units.some(peer=>peer!==e&&peer.hp>0&&
      Math.hypot(peer.x-x,peer.z-z)<1.12))continue;
    const y=floorAt(x,z);
    if(!openLane353(e,units,x,y,z,target)||!vision353(V(x,y+1.89,z),target))continue;
    c.point={x,z};break
   }
   if(c.point)break
  }
 }
 e.subtask=c.point?'angle':'hold';
 if(!c.point)return;
 const u=c.point.x-e.x,v=c.point.z-e.z,r=Math.hypot(u,v);
 if(r<.08){c.point=null;return}
 const k=Math.min(1,dt*1.76/r);
 const [x,z]=displace(e.x+u*k,e.z+v*k);
 if(units.some(peer=>peer!==e&&peer.hp>0&&Math.hypot(peer.x-x,peer.z-z)<1.02)||
    Math.hypot(x-e.x,z-e.z)<k*r*.4){
  c.point=null;c.wait=.4;return
 }
 e.speed=Math.hypot(x-e.x,z-e.z)/dt;e.x=x;e.z=z
}
