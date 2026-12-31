// Anticipate a rising bank or a nearby low obstruction before the original
// swept-sphere solver has to shorten the arm. Only the viewing orbit changes.
// A shot still follows the displayed axis. Never write back to player input.
function orbitLift83(r,a,yaw,pitch,p,dt){
 const free=1-sm(0,.92,Math.max(r.sight,r.focus));
 const arm=r.arm,dx=-sin(yaw),dz=-cos(yaw);
 let target=0;
 if(free>0){
  // Look slightly to either side of the boom so a crest enters gradually.
  for(const angle of [-.52,0,.52]){
   const ux=-sin(yaw+angle),uz=-cos(yaw+angle);
   for(let i=2;i<=10;i++){
    const d=arm*i/10;
    const y=heightSX(a.x+d*ux,a.z+d*uz)+.48;
    target=Math.max(target,Math.atan2(y-a.y,d)-Math.abs(angle)*.33)
   }
  }
  // Reserve a view below the shoulder pivot, particularly for a low pose.
  // Tall walls and overhead objects are handled by the normal retraction.
  for(const list of [solidsSX,transientSX])for(const b of list){
   if(b.t<a.y-1||b.b>a.y||b.t>a.y+.76)continue;
   const gap=Math.hypot(Math.max(0,b.l-a.x,a.x-b.r),Math.max(0,b.f-a.z,a.z-b.k));
   if(gap<.15||gap>arm+.5)continue;
   const x=(b.l+b.r)*.5-a.x,z=(b.f+b.k)*.5-a.z,d=Math.hypot(x,z);
   const half=.5*Math.hypot(b.r-b.l,b.k-b.f);
   const angle=Math.acos(clamp((dx*x+dz*z)/d,-1,1));
   const edge=Math.max(0,angle-Math.atan2(.68*half,d));
   const elevation=Math.atan2(b.t+.35+1.34*p.prone-a.y,gap);
   const weight=sm(.93,0,edge)*sm(arm+.5,arm-1,gap)*sm(.76,.35,b.t-a.y);
   target=Math.max(target,Math.min(.89,elevation)*weight)
  }
 }
 // Ease out of the assist for a deliberate skyward look. Leave some of
 // every vertical input available even while the obstacle is centred.
 const wanted=clamp(target-.8*Math.max(0,pitch)-.02,0,.79)*free*sm(-.65,0,pitch);
 const last=r.lift83??wanted;
 const rate=free<.99?24:wanted>last?12:14;
 const delta=(wanted-last)*(1-Math.exp(-rate*dt));
 // Shoulder translation already uses much of the speed budget at the start
 // of an aim transition. Return the elevation progressively as it settles.
 const speed=2.35*sm(.65,1,free)+2.45*(1-free);
 // A fast mouse drag can reach the lower pitch stop before the spring has
 // released. Never let the resulting boom cross vertical and flip yaw.
 const room=.9*Math.max(0,1-pitch);
 r.lift83=Math.min(room,last+clamp(delta,-dt*speed,dt*1.7*free));
 return r.lift83
}

// Let the lens look a little farther ahead when a raised boom has room.
// On a shortened boom, favour the feet instead. Never change sighted framing.
function reframe83(r,eye,anchor,fov,yaw,pitch,dir,p){
 const length=eye.distanceTo(anchor),room=sm(4.36,5.16,length)*sm(46,54,fov);
 const free=1-sm(.1,.8,Math.max(r.sight,r.focus));
 const horizon=.14*sm(.14,.64,r.lift83)*room*r.lift83;
 const feet=.06*sm(1,.8,length/r.arm)*p.prone*sm(.52,.2,r.lift83);
 const angle=pitch+r.lift83+free*(feet-horizon);
 dir.set(sin(yaw)*cos(angle),-sin(angle),cos(yaw)*cos(angle))
}
