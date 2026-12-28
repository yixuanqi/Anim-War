// The walking surface remains heightSX. The rendered triangles can protrude
// above it near the lip of the ditch. Use both solely for jaw clearance.
let terrainMeshSX=null;
function bindGroundSX(g,source){
 const {widthSegments:n,heightSegments:m}=g.parameters,b=g.attributes.position;
 const x=b.getX(0),z=b.getZ(0);
 terrainMeshSX={source,n,m,x,z,ix:n/(b.getX(n)-x),iz:m/(b.getZ(m*(n+1))-z),b}
}
function visualFloorSX(x,z,floor){
 const h=floor(x,z),g=terrainMeshSX;
 if(!g||g.source!==floor)return h;
 const u=(x-g.x)*g.ix,v=(z-g.z)*g.iz,i=Math.floor(u),j=Math.floor(v);
 if(i<0||j<0||i>=g.n||j>=g.m)return h;
 const a=u-i,b=v-j,w=g.n+1,k=j*w+i;
 const y=a+b<=1?g.b.getY(k)*(1-a-b)+g.b.getY(k+1)*a+g.b.getY(k+w)*b:
   g.b.getY(k+w+1)*(a+b-1)+g.b.getY(k+1)*(1-b)+g.b.getY(k+w)*(1-a);
 return Math.max(h,y)
}
const crawlCloudSX=[];
{
 const pos=face.geometry.attributes.position;
 for(let i=0;i<pos.count;i+=2)crawlCloudSX.push(V().fromBufferAttribute(pos,i))
}
function seatCrawlSX(p,terrain,scale,sn,cs){
 // Use the moving collar as reference. Preserve existing short offsets (including breathing).
 const offset=head.position.clone().sub(scarf.position);
 head.position.copy(scarf.position).add(offset.clampLength(0,.505));
 if(!terrain)return;
 // Clearance at the lower face comes from actual world-space heights, without
 // the limb sampler's narrow clamp. Keep the gaze stable while lifting the chest.
 const aim=torso.quaternion.clone().multiply(head.quaternion);
 const pos=V(),center=V(),turn=new T.Quaternion(),rightAxis=V(1,0,0);
 function clearance(){
  center.copy(head.position).applyQuaternion(torso.quaternion).add(torso.position);
  let gap=Infinity;
  for(let pt of crawlCloudSX){
   pos.copy(pt).multiply(head.scale).applyQuaternion(aim).add(center);
   if(pos.y>center.y+.086)continue;
   const y=(visualFloorSX(hero.position.x+scale*(pos.x*cs+pos.z*sn),hero.position.z+scale*(pos.z*cs-pos.x*sn),terrain)-hero.position.y)/scale;
   gap=Math.min(gap,pos.y-y)
  }
  return gap
 }
 const margin=.025;
 let deficit=margin-clearance();
 if(deficit<=0)return;
 let budget=.315*p;
 for(let i=0;i<3&&deficit>.001&&budget>0;i++){
  const rad=Math.min(deficit*.79,budget);
  torso.quaternion.multiply(turn.setFromAxisAngle(rightAxis,-rad));budget-=rad;
  deficit=margin-clearance()
 }
 if(deficit>0)torso.position.y+=Math.min(.085*p,deficit);
 head.quaternion.copy(torso.quaternion).invert().multiply(aim)
}

function finishHeroSX(p,j,dt){
 if(!motionPassSX.hero)return;
 const prev=heroTrailSX?.owner===sx?heroTrailSX:null;
 const k=clamp(dt*30,0,2);
 if(prev){
  chasePointSX(head.position,prev.h,.096*k);
  if(prev.job&&!j)head.quaternion.copy(prev.q.clone().rotateTowards(head.quaternion,.22*k))
 }
 let touched=false;
 for(let i=0;i<arms.length;i++){
  const a=arms[i],start=prev?.hands[i];
  if(!start||start.distanceTo(a.paw.position)<.229*k)continue;
  const target=chasePointSX(a.paw.position.clone(),start,.229*k);
  const pole=a.elbow.clone().sub(a.shoulder).normalize();
  solveArm352(a,a.shoulder,target,pole);
  if(!i&&gun.visible)gun.position.copy(a.paw.position).sub(V(-.049,-.046,0).applyQuaternion(gun.quaternion));
  touched=true
 }
 if(touched)dressWoundSX(p,p.pain);
 // Keep a tucked ankle within reach during a window vault or violent dive.
 for(const leg of legs){
  const hip=V(.169*leg.side,0,0).applyQuaternion(torso.quaternion).add(torso.position);
  const len=.255*(1-.222*body.amount),lim=2*sqrt(len*len-.0005);
  const axis=leg.foot.position.clone().sub(hip);
  if(axis.length()<=lim+.208)continue;
  leg.foot.position.copy(hip).add(axis.setLength(lim+.19));
  const root=hip.add(axis.clone().setLength(.19));
  const mid=bend(root,leg.foot.position,V(.19*leg.side,-p.prone,1-p.prone),len);
  joint(leg.thigh,root,mid,.112);joint(leg.calf,mid,leg.foot.position,.081)
 }
 heroTrailSX={owner:sx,h:head.position.clone(),q:head.quaternion.clone(),hands:arms.map(a=>a.paw.position.clone()),job:!!j}
}
