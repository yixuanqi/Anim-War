// The farm is a cutaway set. The door opens onto a small yard; only the
// glazed windows render the live village. All scenery is batched once with
// the room, independent of the procedural outdoor random stream.
function cottageYard351(B,O){
 const turf=new T.MeshLambertMaterial({vertexColors:true});
 const horizon=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide});
 const slab=(x,y,z,w,h,d,c,t=0)=>B(x,y,z,w,h,d,c,0,[0,t,0],turf);
 const bush=(x,y,z,w,h,d,c)=>O(x,y,z,w,h,d,c,0,null,turf);
 // A large painted sky, distant tree break and ground plane close the set
 // even above the short cutaway walls on a tablet in portrait orientation.
 O(0,0,0,78,65,78,0xa7dcf1,0,null,horizon);
 slab(0,-.65,0,150,.18,150,0x9eb75d);
 for(let i=0;i<38;i++){
  const t=TAU*i/38,x=sin(t)*29,z=cos(t)*29;
  bush(x,-1,z,8,5.4+2*sin(i*4.61),8,0x9ac49b);
  bush(x*.71,-1.1,z*.71,3.85,3.66+.82*sin(i*7.3),3.85,0x729751)
 }
 // Stone footing, shade under the open front and two steps to the path.
 slab(0,-.527,0,17.8,.085,13.7,0x758943);
 slab(0,-.426,0,16.73,.29,12.73,0x9c8065);
 for(const side of [-1,1]){
  for(let i=0;i<5;i++)slab(side*(2.45+1.27*i),-.31,6.39,1.21,.33,.34,i%2?0xbc9e77:0xcbb38c);
  for(let i=0;i<9;i++)slab(side*8.4,-.31,i*1.37-5.45,.33,.34,1.31,i%2?0xb1936e:0xc9b08a)
 }
 slab(0,-.49,18,2.87,.13,22,0xd8b675);
 for(let i=0;i<2;i++){
  const z=6.45+i*.54;
  slab(0,-.36-i*.093,z,3.44+i*.27,.38-i*.17,.6,0x9b7b56);
  for(let j=-1;j<=1;j++)slab(j*(1.11+i*.1),-.14-i*.19,z,1.085+i*.1,.112,.59,j?0xe4c995:0xeed4a8)
 }
 for(let i=0;i<10;i++)slab(.16*sin(i*2),-.415,7.6+.73*i,1.45+.36*sin(i*1.2),.043,.62,0xe8cf99,.12*sin(i*1.8));
 for(const s of [-1,1]){
  for(let i=0;i<9;i++){
   const x=s*(2.36+i*.746),z=6.87+.32*sin(i*4);
   bush(x,-.38,z,.74,.41+.14*cos(i*5),.55,i%2?0x709837:0x8fac42);
   bush(s*9.08,-.26,i*1.67-6.4,.72,.69,.95,i%2?0x88ae48:0x6b952e);
   for(let j=0;j<3;j++){
    const h=.18+.15*cos(i*2+j);
    slab(x+.19*j,h*.5-.214,z+.29,.032,h+.41,.032,0x607935);
    bush(x+.19*j,h,z+.29,.089,.093,.079,(i+j)%3?0xffeac0:0xf5734c)
   }
  }
  for(let i=-4;i<=5;i++){
   slab(s*11.92,.06,i*2.2,.19,1.19,.19,0x976232);
   for(const y of [-.15,.36])slab(s*11.94,y,i*2.2+1.1,.12,.16,2.2,0xbc884a)
  }
 }
 const day=new T.Color(0xfff5e0),dusk=new T.Color(0xffbc81),night=new T.Color(0x506397);
 const twilight=new T.Color(0xfcb36e),clear=new T.Color(0xfffdfa),dark=new T.Color(0x233973);
 return (light,edge)=>{
  const cloud=outdoor34().cloud;
  turf.color.copy(night).lerp(day,light).lerp(dusk,edge*.34).multiplyScalar(1-.29*cloud);
  horizon.color.copy(dark).lerp(clear,light).lerp(twilight,edge*.44).multiplyScalar(1-.43*cloud)
 }
}

// Keep the doorway low in the frame without forcing the rabbit's feet off
// screen. On the sides, pivot inward and preserve the orbit radius rather
// than letting a clamped X value push the camera through the furniture.
function behindProp351(x,z){
 // Clear the trunk and desk when the rabbit is in the space behind
 // them. Ease up over the prop instead of jumping to a different angle.
 const ahead=x<0?.22:.7;
 return sm(x<0?4.16:3.47,x<0?5.03:4.24,Math.abs(x))*
  sm(ahead-3.9,ahead-.92,z)*(1-sm(ahead,ahead+1.5,z));
}
function frameRoom351(eye,at,x,z){
 const edge=sm(2,5.6,z),side=sm(3.1,7.1,Math.abs(x)),furniture=behindProp351(x,z);
 const pitch=clamp(rig.pitch,.29+.54*furniture,.91);
 const wide=sm(1.45,2.45,camera.aspect);
 const dist=(portrait?8.55:9.05)*mix(rig.zoom,Math.min(1.14,rig.zoom),Math.max(edge,side,wide));
 camera.fov=portrait?56:50-5*wide;
 // Aim toward the room along the optical axis. Offsetting only the
 // world Z coordinate sends the ears out of frame on narrow devices.
 const h=dist*cos(pitch),pull=.59+1.19*edge;
 const reach=h-pull;
 const dx=clamp(mix(sin(rig.rot),-.54*Math.sign(x),furniture*.84)*reach,-6.66-x,6.66-x);
 const sx=clamp(dx/reach,-1,1),sz=Math.sqrt(1-sx*sx);
 at.set(x-sx*pull,1.31,z-sz*pull);
 eye.set(x+dx,at.y+dist*sin(pitch),z+sz*reach)
}

// Restrict reverse close-ups to open angles. A wall, a wardrobe or the
// chimney must never sit between the camera and the rabbit's hands.
function roomDetail351(eye,at,dist,theta,self){
 const x=player.x,z=player.z;
 const yaw=task?.stop?.kind==='rack'?-.76:clamp(vAngle(theta),-1.04,1.04);
 const dx=clamp(sin(yaw)*dist,-6.8-at.x,6.8-at.x);
 eye.set(at.x+dx,at.y+(self?1.3:2.39),at.z+Math.sqrt(Math.max(0,dist*dist-dx*dx)));
 if(Math.abs(x)>4&&z<1&&Math.abs(eye.x)>4.4){
  eye.x=Math.sign(x)*3.72;eye.y+=.45;
  eye.z=at.z+Math.sqrt(Math.max(3,dist*dist-sq(eye.x-at.x)))
 }
 if(self){
  const lift=behindProp351(x,z);
  const yaw=mix(Math.atan2(eye.x-at.x,eye.z-at.z),-1.16*Math.sign(x),lift);
  const radius=dist*(1-.29*lift);
  eye.set(at.x+radius*sin(yaw),at.y+1.3+lift*2.32,at.z+radius*cos(yaw))
 }
}
