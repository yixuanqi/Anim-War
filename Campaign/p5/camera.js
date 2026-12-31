// P5. Keep the player's input axis intact. Lift the boom only for clearance.
// Values are radians. The original swept collision solver always has final say.
function orbitLift83(r,a,yaw,pitch,p,dt){
 const free=1-sm(0,.92,Math.max(r.sight,r.focus)), arm=r.arm;
 const dx=-sin(yaw),dz=-cos(yaw);
 let terrain=0,barrier=0;
 if(free>0){
  for(const angle of [-.47,0,.47]){
   const ux=-sin(yaw+angle),uz=-cos(yaw+angle);
   for(let i=2;i<=10;i++){
    const d=arm*i/10, y=heightSX(a.x+d*ux,a.z+d*uz)+.43;
    terrain=Math.max(terrain,Math.atan2(y-a.y,d)-Math.abs(angle)*.38);
   }
  }
  for(const list of [solidsSX,transientSX])for(const b of list){
   if(b.t<a.y-1||b.b>a.y||b.t>a.y+.76)continue;
   const gap=Math.hypot(Math.max(0,b.l-a.x,a.x-b.r),Math.max(0,b.f-a.z,a.z-b.k));
   if(gap<.15||gap>arm+.5)continue;
   const x=(b.l+b.r)*.5-a.x,z=(b.f+b.k)*.5-a.z,d=Math.hypot(x,z);
   const half=.5*Math.hypot(b.r-b.l,b.k-b.f);
   const angle=Math.acos(clamp((dx*x+dz*z)/d,-1,1));
   const edge=Math.max(0,angle-Math.atan2(.68*half,d));
   // The prone shoulder no longer reserves the full height of a standing actor.
   const height=Math.atan2(b.t+.34+1.17*p.prone-a.y,gap);
   const weight=sm(1.31,.22,edge)*sm(arm+.5,arm-1,gap)*sm(.76,.35,b.t-a.y);
   barrier=Math.max(barrier,Math.min(.92,height)*weight)
  }
 }
 // Lateral orbits need more clearance than a view along the crawl axis.
 // The assist looks ahead by at most one short swing. This never changes the player's yaw.
 const turn=yaw-(r.assistYaw??yaw);
 r.assistYaw=yaw;
 const omega=dt>0?clamp(Math.atan2(sin(turn),cos(turn))/dt,-3,3):0;
 r.assistRate=mix(r.assistRate??0,omega,1-Math.exp(-26*dt));
 const projected=yaw+.062*r.assistRate;
 const sideOn=sm(.035,.52,Math.abs(sin(projected-p.yaw)))*p.prone;
 const desired=clamp(Math.max(barrier*(.27+.73*sideOn+.73*(1-p.prone)),terrain)-.8*Math.max(0,pitch)-.02,0,.692)*free*sm(-.65,0,pitch);
 const last=r.lift83??desired;
 const delta=(desired-last)*(1-Math.exp(-(free<.99?17:desired>last?24:21)*dt));
 const speed=2.24*sm(.65,1,free)+2.0*(1-free);
 r.lift83=clamp(last+clamp(delta,-dt*speed,dt*1.86*free),0,.9*Math.max(0,1-pitch));
 return r.lift83
}
// Allocate a small vertical composition margin to the horizon, never to aiming.
function reframe83(r,eye,anchor,fov,yaw,pitch,dir,p){
 const length=eye.distanceTo(anchor), room=sm(4.36,5.16,length)*sm(46,54,fov);
 const free=1-sm(.1,.8,Math.max(r.sight,r.focus));
 const lateral=sm(.45,.93,Math.abs(sin(yaw-p.yaw)))*p.prone;
 const horizon=(.137+.037*lateral)*sm(.14,.64,r.lift83)*room*r.lift83;
 const feet=.06*sm(1,.8,length/r.arm)*p.prone*sm(.52,.2,r.lift83);
 const angle=pitch+r.lift83+free*(feet-horizon);
 dir.set(sin(yaw)*cos(angle),-sin(angle),cos(yaw)*cos(angle))
}
