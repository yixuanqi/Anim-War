// D2.4-C. Coordinates in metres. Local +X points at the radiator, +Z at
// the passenger side. The chassis and its eight query boxes use one frame.
const convoyFrames24=new WeakMap();
function convoyFrame24(t){
 const {x,z,yaw}=t;
 let f=convoyFrames24.get(t);
 if(f&&f.x===x&&f.z===z&&f.yaw===yaw&&f.steer===t.steer24)return f;
 const cs=cos(yaw),sn=sin(yaw);
 function road(u,v){
  const a=x+cs*u+sn*v,b=z-sn*u+cs*v;
  return band24(b)&&Math.abs(a-67)<4.86?0:heightSX(a,b)
 }
 const fl=road(2.1,-1.13),fr=road(2.1,1.13),bl=road(-2.1,-1.13),br=road(-2.1,1.13);
 const pitch=Math.atan2(fl+fr-bl-br,8.4),cp=cos(pitch),sp=sin(pitch);
 const roll=Math.atan2((fl+bl-fr-br)*cp,4.52),cr=cos(roll),sr=sin(roll);
 const y=(fl+fr+bl+br)/4+.75*(1-cp*cr);
 // Matrix columns for YZX, also used transposed by the ray test.
 const i=V(cs*cp,sp,-sn*cp),j=V(sn*sr-cs*sp*cr,cp*cr,cs*sr+sn*sp*cr),
       k=V(sn*cr+cs*sp*sr,-cp*sr,cs*cr-sn*sp*sr);
 f={x,y,z,yaw,pitch,roll,i,j,k,cs,sn,steer:t.steer24};
 convoyFrames24.set(t,f);
 // Independent suspension. Fit the lower tyre arc to the road profile at each
 // axle, even where only the leading wheels are supported by the bridge deck.
 f.hubs=[];
 // The relay travels across the hillside. Its upright, 40 cm wide tyres
 // need both shoulders supported even when the chassis rolls with the slope.
 const hillside=t.id==='pass24';
 let rise=0;
 for(const v of [-1.13,1.13])for(const u of [-2.1,2.1]){
  const p=convoyPoint24(t,u,.75,v),a=yaw+(u>0?t.steer24||0:0),c=cos(a),s=sin(a);
  let centre=-Infinity;
  p.y=-Infinity;
  for(let n=-4;n<=4;n++){
   const q=n*.125,xx=p.x+c*q,zz=p.z-s*q;
   const h=band24(zz)&&Math.abs(xx-67)<4.86?0:heightSX(xx,zz);
   const radius=Math.sqrt(.5625-q*q);
   centre=Math.max(centre,h+radius);
   const high=hillside?Math.max(h,heightSX(xx-.2*s,zz-.2*c),heightSX(xx+.2*s,zz+.2*c)):h;
   p.y=Math.max(p.y,high+radius)
  }
  rise+=(p.y-centre)*.25;
  const rel=p.clone().sub(V(x,y,z));
  f.hubs.push({p,a,local:V(rel.dot(i),rel.dot(j),rel.dot(k)),i:V(c,0,-s),j:V(0,1,0),k:V(s,0,c)})
 }
 if(rise>0){
  // Raise the load and all chassis query boxes together. Keep independent
  // world-space wheel contacts by projecting the height change into local axes.
  f.y+=rise;
  for(const hub of f.hubs)hub.local.sub(V(i.y*rise,j.y*rise,k.y*rise))
 }
 return f
}
function convoyPoint24(t,u,y,v){
 const f=convoyFrame24(t);
 return V(f.x,f.y,f.z).addScaledVector(f.i,u).addScaledVector(f.j,y).addScaledVector(f.k,v)
}
function convoyPose24(node,t){
 const f=convoyFrame24(t);
 node.position.set(f.x,f.y,f.z);
 node.rotation.set(f.roll,f.yaw,f.pitch,'YZX');
 for(const axle of node.children)if(axle.userData.axle24){
  const hub=f.hubs[axle.userData.axle24-1];
  axle.position.copy(hub.local);
  axle.quaternion.copy(node.quaternion).invert().multiply(new T.Quaternion().setFromAxisAngle(Y,hub.a));
  axle.children[0].rotation.z=-(t.meters24??0)/.75
 }
}
function convoyBoxes24(t,prefix=''){
 if(!t||t.phase==='gone')return;
 const f=convoyFrame24(t);
 if(!f.boxes){
  f.boxes=[];
  function part(u,y,v,w,h,k,id,frame=f){
   const p=frame===f?convoyPoint24(t,u,y,v):frame.p;
   const span=a=>Math.abs(frame.i[a])*w+Math.abs(frame.j[a])*h+Math.abs(frame.k[a])*k;
   const b=solidSX(p.x,p.y,p.z,span('x'),span('y'),span('z'),prefix+id);
   b.axes24={i:frame.i,j:frame.j,k:frame.k};
   b.local=solidSX(0,0,0,w,h,k,b.id);
   f.boxes.push(b)
  }
  part(0,1.62,0,6.8,.28,2.56,'truck');
  part(-1.38,2.275,0,3.98,1.03,2.56,'truck');
  part(1.33,2.615,0,1.54,1.71,2.41,'cab');
  part(2.73,2.11,0,1.33,.7,1.93,'cab');
  for(const hub of f.hubs)part(0,0,0,1.5,1.5,.4,'wheel',hub)
 }
 transientSX.push(...f.boxes)
}
function convoyLocal24(b,p){
 const x=p.x-b.x,y=p.y-b.y,z=p.z-b.z;
 const dot=a=>a.x*x+a.y*y+a.z*z;
 return {x:dot(b.axes24.i),y:dot(b.axes24.j),z:dot(b.axes24.k)}
}
function convoyBlock24(b,x,z,lo,hi,r){
 if(x<=b.l-r||x>=b.r+r||z<=b.f-r||z>=b.k+r||b.t<=lo||b.b>=hi)return false;
 // A vertical body segment against a padded local box. Padding is horizontal
 // in world space, so the crawl gap under the bed stays open on level roads.
 const p=convoyLocal24(b,{x,z,y:lo}),q=convoyLocal24(b,{x,z,y:hi});
 const {i,j,k}=b.axes24;
 const ex=b.local.r+r*Math.hypot(i.x,i.z),ey=b.local.t+r*Math.hypot(j.x,j.z),ez=b.local.k+r*Math.hypot(k.x,k.z);
 return acrossSX(p,q,{l:-ex,r:ex,b:-ey,t:ey,f:-ez,k:ez})<1
}

// The same moving cone drives visibility and the headlamps. Never grant a
// sentry sight through a crate, the vehicle, a bridge parapet or the slope.
let convoyLamp24;
function convoyBeam24(d){
 const t=d.truck;
 if(!t.route24||t.broken||t.phase==='well'||t.phase==='yard'||t.phase==='gone')return null;
 const f=convoyFrame24(t);
 if(!f.beam){
  const origin=convoyPoint24(t,3.53,2.046,0),axis=convoyPoint24(t,13.8,.61,0).sub(origin).normalize();
  f.beam={origin,axis,angle:.268,reach:16}
 }
 return f.beam
}
function convoyLit24(d,p){
 const b=convoyBeam24(d);
 if(!b)return false;
 const target=targetSX(p),delta=target.clone().sub(b.origin);
 return delta.length()<=b.reach&&delta.normalize().dot(b.axis)>cos(b.angle)&&!traceSX(b.origin,target).id
}
function convoyLight24(d){
 const beam=convoyBeam24(d);
 if(!convoyLamp24){
  const lamp=convoyLamp24=new T.SpotLight(0xffce82,0,16,.268,.52,1.35);
  scene.add(lamp,lamp.target)
 }
 const light=convoyLamp24;
 if(!beam){light.intensity=0;return}
 const {origin,axis,reach}=beam;
 const end=origin.clone().addScaledVector(axis,reach);
 const first=traceSX(origin,end);
 light.position.copy(origin);light.target.position.copy(end);
 // The renderer uses legacy (non-physical) falloff. Preserve the colours of
 // actors caught close to the grille while still lighting the road ahead.
 light.intensity=2.45;
 light.distance=first.id&&first.id!=='bank'?Math.min(reach,first.f*reach+1.2):reach
}

// Sample the authored road curves once. Distances (not a curve parameter or
// a wall-clock deadline) are advanced and saved at the 30 Hz simulation step.
function convoyRoad24(x,z,segments){
 const road=[],push=(a,b,yaw,limit)=>{
  const prev=road[road.length-1];
  road.push({x:a,z:b,yaw,limit,s:prev?prev.s+Math.hypot(a-prev.x,b-prev.z):0})
 };
 for(const [a,b,c,d,e,f,limit] of segments){
  const steps=Math.max(12,Math.ceil(8*(Math.hypot(a-x,b-z)+Math.hypot(c-a,d-b)+Math.hypot(e-c,f-d))));
  for(let j=road.length?1:0;j<=steps;j++){
   const t=j/steps,r=1-t;
   const pos=(p,q,u,v)=>r*r*r*p+3*r*r*t*q+3*r*t*t*u+t*t*t*v;
   const vel=(p,q,u,v)=>r*r*(q-p)+2*r*t*(u-q)+t*t*(v-u);
   push(pos(x,a,c,e),pos(z,b,d,f),Math.atan2(-vel(z,b,d,f),vel(x,a,c,e)),limit)
  }
  x=e;z=f
 }
 return road
}
const convoyRoads24={
 approach:convoyRoad24(34,6.2,[
  [37,6.2,41,6.2,45,6.2,3.45],
  [56,6.2,67,-6,67,-16,1.65],
  [67,-17,67,-18,67,-19,1.35]
 ]),
 queue:convoyRoad24(67,-19,[[67,-21,67,-23,67,-25.2,.94]]),
 crossing:convoyRoad24(67,-25.2,[
  [67,-30,67,-46,67,-56.5,1.45],
  [67,-59,65.15,-60.5,65.15,-64.3,1.05],
  [65.15,-69.9,66.9,-73.6,72.5,-73.6,.92]
 ]),
 return:convoyRoad24(72.5,-73.6,[
  [76,-73.6,83,-73.6,83,-78.4,1.72],
  [83,-82.5,79,-83.1,75.4,-83.1,1.65],
  [65.15,-83.1,65.15,-78,65.15,-64.3,2.12],
  [65.15,-60.5,67,-59,67,-56.5,1.35],
  [67,-46,67,-30,67,-16,2.35],
  [67,-6,56,6.2,45,6.2,2.1],
  [36,6.2,33,6.38,24,6.38,3.15],
  [16,6.38,11,6.2,4,6.2,2.25]
 ]),
 south:convoyRoad24(4,6.2,[
  [2,6.2,0,6.2,-2,6.2,1.57],
  [-6.6,6.2,-9.1,8.9,-9.1,13.8,1.42],
  [-9.1,22,-9.1,39,-9.1,54,2.26]
 ])
};
function convoySample24(road,s){
 let lo=0,hi=road.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(road[mid].s<s)lo=mid;else hi=mid}
 const a=road[lo],b=road[hi],u=clamp((s-a.s)/(b.s-a.s),0,1);
 return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),yaw:a.yaw+u*vAngle(b.yaw-a.yaw),limit:b.limit}
}
function convoyCrew24(d){
 const t=d.truck;
 for(const e of d.units){
  if(!e.riding||e.gone)continue;
  const seat=e.id==='driver'?[1.9,.54]:e.id==='oak'?[-2.9,.35]:e.id==='north24'?[1.9,-.54]:e.id==='man'?[-2.9,.68]:null;
  if(!seat)continue;
  const p=convoyPoint24(t,seat[0],1.85,seat[1]);
  e.x=p.x;e.z=p.z;e.seatHeight24=p.y;e.yaw=t.yaw+(seat[0]>0?PI/2:-PI/2);
  e.speed=0;e.layer=band24(p.z)?'stone':'land'
 }
}
// Only a worker actually blocking the lane steps aside. Keep the original
// job, post and timer, and relinquish control immediately on an alarm.
function convoyAside24(e,dt){
 const q=e.yieldLane24,t=sx.truck;
 if(!freeDutySX(e)||sx.tick>=q.until||gapSX(t,e)>6.2||t.phase==='gone'){
  delete e.yieldLane24;return false
 }
 const r=Math.hypot(q.x-e.x,q.z-e.z);
 e.speed=0;e.job='靠边让车';e.pose='idle';
 if(r<.06){e.yaw=Math.atan2(t.x-e.x,t.z-e.z);return true}
 const a=Math.atan2(q.x-e.x,q.z-e.z),s=Math.min(r,dt*1.72);
 const x=e.x+sin(a)*s,z=e.z+cos(a)*s;
 if(blockSX(x,z,1.98,.325)){delete e.yieldLane24;return false}
 e.yaw=a;e.speed=1.72;e.x=x;e.z=z;return true
}
function convoyObstacle24(x,z,cs,sn){
 // Separating axes for the oriented lane footprint and local scenery. Bridge
 // slabs are support, not hazards. Cargo and people ride within this footprint.
 const C=Math.abs(cs),S=Math.abs(sn),rw=3.46*C+1.35*S,rd=3.46*S+1.35*C;
 const y=band24(z)?0:heightSX(x,z);
 for(const set of [solidsSX,transientSX])for(const b of set){
  if(b.l>=x+rw||b.r<=x-rw||b.f>=z+rd||b.k<=z-rd||b.b>y+3.52||
    b.t<=y+.12||b.id==='slab'||b.axes24&&!b.id.startsWith('relay-'))continue;
  const dx=b.x-x,dz=b.z-z,w=(b.r-b.l)/2,h=(b.k-b.f)/2;
  if(Math.abs(cs*dx-sn*dz)<3.46+C*w+S*h&&Math.abs(sn*dx+cs*dz)<1.35+S*w+C*h)return b.id
 }
 return ''
}
function convoyYield24(d,x,z,yaw){
 const t=d.truck,cs=cos(yaw),sn=sin(yaw);
 function inside(a,b,r){
  const u=a-x,v=b-z;
  return Math.abs(cs*u-sn*v)<3.48+r&&Math.abs(sn*u+cs*v)<1.46+r
 }
 const p=d.player;
 let id='';
 if(inside(p.x,p.z,.52)||p.prone>.5&&(
   inside(p.x+.46*sin(p.yaw),p.z+.46*cos(p.yaw),.69)||
   inside(p.x-.84*sin(p.yaw),p.z-.84*cos(p.yaw),.4)))id='player';
 for(const e of d.units)if(!id&&presentDutySX(e)&&inside(e.x,e.z,.36)){
  id=e.id;
  if((id==='clerk'||id==='guard')&&freeDutySX(e)&&!e.yieldLane24){
   const lateral=sn*(e.x-x)+cs*(e.z-z);
   const first=lateral<0?-1:1;
   for(const side of [first,-first]){
    const shift=side*2.36-lateral,px=e.x+sn*shift,pz=e.z+cs*shift;
    if(blockSX(px,pz,1.98,.35)||!clearWalkSX(e,px,pz))continue;
    e.yieldLane24={x:px,z:pz,until:d.tick+166};e.nav=null;break
   }
  }
 }
 if(!id&&t.route24)id=convoyObstacle24(x,z,cs,sn);
 if(id!==t.blocked24){
  if(id&&id==='player'&&gapSX(t,p)<7)noteSX('粮车刹住了 · 从侧边让开车道',3);
  t.blocked24=id
 }
 return !!id
}
function convoyMark24(d,step){
 const t=d.truck;
 eventSX('convoy24',{step,phase:t.phase,x:t.x,z:t.z,layer:t.layer})
}
function convoyStep24(d,dt){
 const t=d.truck;
 const driver=d.units.find(e=>e.id==='driver');
 if(t.phase==='gone'||t.broken||!driver?.riding||driver.hp<=0||driver.gone){t.speed24=0;return}
 if(t.phase==='queue'){
  t.queue24=(t.queue24||0)+dt;
  if(t.queue24<9||t.signal24===false)return
 }
 if(t.phase==='check'){
  if(!t.cleared24)return;
  t.phase='crossing';convoyMark24(d,'clear')
 }
 const road=convoyRoads24[t.phase];
 if(!road)return;
 if(t.leg24!==t.phase){
  t.leg24=t.phase;
  t.distance24=t.phase==='approach'?Math.max(0,t.x-34):0;
  t.speed24=t.phase==='approach'?3.45:0
 }
 const length=road[road.length-1].s,s=t.distance24;
 const current=convoySample24(road,s),ahead=convoySample24(road,s+2.2);
 const desired=Math.min(current.limit,ahead.limit,Math.sqrt(2*1.52*(length-s)));
 const speed=t.speed24+clamp(desired-t.speed24,-1.83*dt,1.14*dt);
 const next=Math.min(s+speed*dt,length),q=convoySample24(road,next);
 if(convoyYield24(d,q.x,q.z,q.yaw)){t.speed24=0;return}
 const old=t.z;
 t.meters24=(t.meters24||0)+next-s;
 t.distance24=next;t.speed24=speed;t.travel+=dt;
 t.steer24=clamp(vAngle(ahead.yaw-current.yaw)*1.9,-.6,.6);
 t.x=q.x;t.z=q.z;t.yaw=q.yaw;t.layer=band24(t.z)?'stone':'land';
 convoyCrew24(d);
 if(old>-32&&t.z<=-32)convoyMark24(d,'ontoBridge');
 if(old>-63.45&&t.z<=-63.45)convoyMark24(d,'tailClear');
 if(old<-60&&t.z>=-60)convoyMark24(d,'returnBridge');
 if(old<-28.55&&t.z>=-28.55)convoyMark24(d,'returnClear');
 if(next>=length){
  t.speed24=t.steer24=0;
  t.phase=({approach:'queue',queue:'check',crossing:'well',return:'yard',south:'gone'})[t.phase];
  convoyMark24(d,t.phase)
 }
}
