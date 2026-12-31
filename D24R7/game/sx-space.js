// Single world, metres. All query clients take explicit endpoints.
const solidsSX=[], transientSX=[];
function floorAtSX(p){return D24BANK&&p.layer?riverFoot24(p):heightSX(p.x,p.z)}
function solidSX(x,y,z,w,h,d,id){return {x,y,z,id,l:x-w/2,r:x+w/2,b:y-h/2,t:y+h/2,f:z-d/2,k:z+d/2}}
function sxBox(...args){const b=solidSX(...args); solidsSX.push(b);return b}
function dynamicSX(d){
 transientSX.length=0;
 m6Boxes(d);if(d.camp7)campSolids7();if(D24BANK)bridgeSolids24(d);
 for(let b of grainPileSX(d.freight))transientSX.push(solidSX(b.x,b.y,b.z,1.22,.5,.8,'grain'));
 const a=d.door,c=d.truck;
 if(a.phase==='shut'&&!(a.tilt>.48)) transientSX.push(solidSX(a.x,a.y,a.z,.15,2.8,2.36,'door'));
 if(D24BANK){
  convoyBoxes24(c);
  convoyBoxes24(d.haul?.relay,'relay-')
 }else if(c.phase!=='gone'){
  let x=c.x,z=c.z;
  const yaw=c.yaw||0,cs=cos(yaw),sn=sin(yaw);
  function section(u,y,v,w,h,k,id){
   let cx=x+cs*u+sn*v,cz=z-sn*u+cs*v;
   if(!yaw){transientSX.push(solidSX(cx,y,cz,w,h,k,id));return}
   let obj=solidSX(cx,y,cz,Math.abs(cs*w)+Math.abs(sn*k),h,Math.abs(cs*k)+Math.abs(sn*w),id);
   obj.local=solidSX(0,y,0,w,h,k,id);obj.cs=cs;obj.sn=sn;transientSX.push(obj)
  }
  section(0,1.62,0,6.8,.28,2.56,'truck');section(-1.38,2.275,0,3.98,1.03,2.56,'truck');
  section(1.33,2.615,0,1.54,1.71,2.41,'cab');section(2.73,2.11,0,1.33,.7,1.93,'cab');
  for(let s of [-1,1])for(let t of [-1,1])section(s*2.1,.75,t*1.13,1.5,1.5,.4,'wheel');
 }
}
function localSX(b,a){
 if(b.axes24)return convoyLocal24(b,a);
 return {x:(a.x-b.x)*b.cs-(a.z-b.z)*b.sn,z:(a.x-b.x)*b.sn+(a.z-b.z)*b.cs,y:a.y}
}
function overlapSX(b,x,z,r){
 if(b.axes24)return convoyBlock24(b,x,z,b.b,b.t,r);
 if(b.local){let p=localSX(b,{x,z});return overlapSX(b.local,p.x,p.z,r)}
 return x>b.l-r&&x<b.r+r&&z>b.f-r&&z<b.k+r
}
function blockSX(x,z,h,r=.42,extra=0,layer='land'){
 let y=D24BANK?support24(x,z,layer):heightSX(x,z);
 for(let a of [transientSX,solidsSX])for(let b of a)
  if(b.axes24?convoyBlock24(b,x,z,y+.21+extra,y+h,r):overlapSX(b,x,z,r)&&b.t>y+.21+extra&&b.b<y+h)return b;
 return null;
}
function acrossSX(a,q,b,pad=0){
 if(b.local)return acrossSX(localSX(b,a),localSX(b,q),b.local,pad);
 let l=0,h=1;
 const dx=q.x-a.x,dz=q.z-a.z,dy=q.y-a.y;
 for(let i=0;i<3;i++){
  let v=i===0?dx:i===1?dz:dy,o=i===0?a.x:i===1?a.z:a.y;
  let min=(i===0?b.l:i===1?b.f:b.b)-pad,max=(i===0?b.r:i===1?b.k:b.t)+pad;
  if(Math.abs(v)<1e-8){if(o<min||o>max)return 2;continue}
  let u=(min-o)/v,w=(max-o)/v;
  l=Math.max(l,Math.min(u,w));h=Math.min(h,Math.max(u,w));
  if(l>h)return 2;
 }
 return l;
}
function traceSX(a,q,pad=0,sets=null,ground=true){
 let f=1,id='',b0=null;
 let x=Math.min(a.x,q.x)-pad,X=Math.max(a.x,q.x)+pad,z=Math.min(a.z,q.z)-pad,Z=Math.max(a.z,q.z)+pad;
 for(const set of sets||[transientSX,solidsSX])for(const b of set){
  if(b.l>X||b.r<x||b.f>Z||b.k<z)continue;
  let t=acrossSX(a,q,b,pad);if(t<f){f=t;id=b.id;b0=b}
 }
 if(ground){
  let n=Math.ceil(Math.hypot(a.x-q.x,a.z-q.z)/.44);
  for(let i=1;i<n*f;i++){const u=i/n;
   if(mix(a.y,q.y,u)<heightSX(mix(a.x,q.x,u),mix(a.z,q.z,u))+pad){id='bank';f=u;b0=null;break}
  }
 }
 return {id,f,point:a.clone().lerp(q,f),box:b0}
}
function gapSX(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function clearWalkSX(a,x,z){
 const q={x,y:1,z},o={x:a.x,y:1,z:a.z};
 for(let set of [transientSX,solidsSX])for(let b of set)if(b.t>.21&&b.b<2&&acrossSX(o,q,b,.33)<1)return false;
 return true
}
// Grid paths are a fallback for interrupted work. Preserve waypoints in snapshots.
function routeSX(a,x,z){
 const N=161,idx=(x,z)=>Math.round(x*2)+80+(Math.round(z*2)+40)*N;
 let start=idx(a.x,a.z),mind=Infinity;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  let u=Math.round(a.x*2)*.5+i*.5,v=Math.round(a.z*2)*.5+j*.5,d=Math.hypot(a.x-u,a.z-v);
  if(d<mind&&!blockSX(u,v,2,.35)&&clearWalkSX(a,u,v)){start=idx(u,v);mind=d}
 }
 let queue=[start],prev=new Map([[start,-1]]),best=start,score=Infinity;
 for(let j=0;j<queue.length&&j<11000;j++){
  const i=queue[j],u=(i%N-80)/2,v=(Math.floor(i/N)-40)/2,dist=Math.hypot(x-u,z-v);
  if(dist<score){best=i;score=dist}if(dist<.38)break;
  for(let step of [1,-1,N,-N]){
   let k=i+step;if(prev.has(k))continue;
   let xx=(k%N-80)/2,zz=(Math.floor(k/N)-40)/2;
   if(Math.abs(xx)>39||zz< -19||zz>43||blockSX(xx,zz,2,.35))continue;
   prev.set(k,i);queue.push(k)
  }
 }
 let path=[];
 for(let i=best;i!==start;i=prev.get(i))path.push([(i%N-80)/2,(Math.floor(i/N)-40)/2]);
 path.push([(start%N-80)/2,(Math.floor(start/N)-40)/2]);return path
}
function goSX(e,x,z,dt,speed=1.5,tol=.23){
 if(D24BANK&&e.yieldLane24&&convoyAside24(e,dt))return false;
 if(D24BANK&&e.id==='oak'&&e.z< -60&&!e.riding){
  if(Math.hypot(x-e.x,z-e.z)<=tol){e.speed=0;return true}
  return northWalk24(e,x,Math.min(-60.45,z),dt,e.job,speed)
 }
 if(D24BANK&&e.watch24)return watchStep24(e,x,z,dt,speed,tol);
 if(D24BANK&&e.layer!=='ford'&&band24(z))z=e.z>=-32?-31.95:-60.05;
 let dist=Math.hypot(e.x-x,e.z-z);
 if(dist<=tol){e.speed=0;e.nav=null;return true}
 let n=e.nav;
 if(!n||Math.hypot(n.x-x,n.z-z)>.55||n.next<=sx.sec){
  const path=clearWalkSX(e,x,z)?[]:routeSX(e,x,z);e.nav=n={x,z,path,next:sx.sec+(path.length?2.4:.8)}
 }
 let p=n.path;
 while(p.length&&Math.hypot(p.at(-1)[0]-e.x,p.at(-1)[1]-e.z)<.105)p.pop();
 if(p.length>1)while(p.length>1&&clearWalkSX(e,...p.at(-2)))p.pop();
 const [tx,tz]=p.length?p.at(-1):[x,z];
 let yaw=Math.atan2(tx-e.x,tz-e.z),len=Math.min(speed*dt,Math.hypot(tx-e.x,tz-e.z));
 let px=e.x+sin(yaw)*len,pz=e.z+cos(yaw)*len;
 e.yaw=yaw;
 if(!blockSX(px,pz,1.98,.325)){
  e.speed=speed;e.x=px;e.z=pz
 }else {e.speed=0;e.nav=null;
  if(!blockSX(px,e.z,1.98,.325))e.x=px;
  else if(!blockSX(e.x,pz,1.98,.325))e.z=pz;
 }
 return Math.hypot(e.x-x,e.z-z)<=tol
}
function bodyHeightSX(p){return 2.16-.41*p.crouch-.79*p.prone}
function bodyBlockedSX(p,x,z,pr=p.prone,cr=p.crouch,yaw=p.yaw,layer=p.layer){
 // Keep both ends of a crawling body on the surviving boards, including turns.
 if(layer==='timber'&&sx.river.phase==='broken'&&pr>.52&&
    (Math.abs(z+46+cos(yaw)*.46)<3.68||Math.abs(z+46-cos(yaw)*.84)<3.38))return true;
 let h=2.45-.23*cr-1.05*pr;
 return blockSX(x,z,h,.5,0,layer)||pr>.52&&(blockSX(x+sin(yaw)*.46,z+cos(yaw)*.46,1.4,.68,0,layer)||blockSX(x-sin(yaw)*.84,z-cos(yaw)*.84,.71,.38,0,layer));
}
function moveSX(p,dx,dz){
 if(D24BANK)return riverMove24(p,dx,dz);
 let x=clamp(p.x+dx,-37,38),z=clamp(p.z+dz,-19,44);
 if(!bodyBlockedSX(p,x,p.z))p.x=x;
 if(!bodyBlockedSX(p,p.x,z))p.z=z
}
