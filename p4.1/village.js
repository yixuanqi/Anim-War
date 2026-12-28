const flora=createFlora(env),buildings=createBuilders(env),props=createMillProps(env);
const timber=0xb86b34,stones=[0xf3d8ae,0xeccda8,0xffdfb9,0xd2b491,0xe6c297];
function fieldBox(x,y,z,w,h,d,color,ink=.025,yaw=0){
 const m=env.mesh(stage,new T.BoxGeometry(w,h,d),color,ink);
 m.position.set(x,y,z);m.rotation.y=yaw;return m
}
function pebble(x,y,z,s,c){
 const g=new T.IcosahedronGeometry(1,0);g.scale(s,s*.51,s*.79);
 const m=env.mesh(stage,g,c,s>.22?.018:0);m.position.set(x,y,z);m.rotation.y=rr(0,PI);return m
}
function stoneBlock(x,y,z,w,h,d,yaw){
 const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal;
 const r=Math.min(.145,h*.28),hi=V(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate();
 for(let i=0;i<p.count;i++){
  const u=V().fromBufferAttribute(p,i),a=u.clone().clamp(lo,hi),norm=u.sub(a).normalize();
  a.addScaledVector(norm,r);p.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i,norm.x,norm.y,norm.z)
 }
 const m=env.mesh(stage,g,one(stones),.031);m.position.set(x,y,z);m.rotation.y=yaw;return m
}
function wall(ax,az,bx,bz,layers=3){
 const len=Math.hypot(bx-ax,bz-az),yaw=-Math.atan2(bz-az,bx-ax);
 for(let j=0;j<layers;j++){
  for(let u=0;u<len-.025;){
   let w=Math.min(len-u,(u===0&&j%2?.72:rr(1.23,1.89)));
   if(len-u-w<.63)w=len-u;
   const t=(u+w*.5)/len,x=mix(ax,bx,t),z=mix(az,bz,t);
   stoneBlock(x,land(x,z)+j*.52+.24,z,w,.55+(j===0?.14:0),.86+rr(-.036,.037),yaw);
   if(!j)contact(x,z,.69,.69);u+=w
  }
 }
 solid((ax+bx)/2,(az+bz)/2,len,.88,yaw,layers*.57);
}
function fence(ax,az,bx,bz,broken=-1){
 const len=Math.hypot(bx-ax,bz-az),n=Math.round(len/3.24),d=len/n, yaw=-Math.atan2(bz-az,bx-ax);
 for(let j=0;j<=n;j++){
  const t=j/n,x=mix(ax,bx,t),z=mix(az,bz,t),y=land(x,z);
  const post=fieldBox(x,y+.75,z,.262,1.82,.262,timber,.027,yaw);post.rotation.z=rr(-.027,.027);
  fieldBox(x,y+1.66,z,.242,.07,.242,0xe29a54,.01,yaw);contact(x,z,.27,.24);
  disc(x,z,.18,1.68);
  if(j===n)continue;
  const dx=(bx-ax)/n,dz=(bz-az)/n,dy=land(x+dx,z+dz)-y;
  if(j!==broken)solid(x+dx*.5,z+dz*.5,d,.145,yaw,1.38);
  for(let k=0;k<2;k++){
   const part=j===broken?(k?.30:.34):1;
   const off=j===broken&&k?1-part*.5:part*.5;
   const r=fieldBox(x+dx*off,y+dy*off+.54+k*.73-(j===broken?.16:0),z+dz*off,d*part,.192,.133,k?0xcb7839:timber,.018,yaw);
   r.rotation.order='YXZ';r.rotation.z=dy/d+(j===broken?(k?.55:-.55):0)
  }
 }
}
function addTree(x,z,s,kind='oak'){
 flora.tree(x,z,s,kind);if(kind==='apple')orchardSites.push({x,z});
 const r={apple:.36,oak:.48,poplar:.28,pine:.35}[kind]*s;
 disc(x,z,r+.07,8*s);contact(x,z,r*2.5,r*2.3);
 if(s>.7)flora.flowers(x+.56,z+.25,.84,rand()<.6?0:1)
}
function house(x,z,a,s,v){
 // Lots vary in width, but a helmet and ears have to fit every doorway.
 // Keep the street, collision footprint and saved door coordinates unchanged.
 const sy=1.24+.24*(s-.84),paneScale=Math.min(1.12,1.21*s);
 const farm={x,z,a,s,v,sy,paneScale};
 farmSites.push(farm);buildings.house(farm);
 solid(x,z,10.2*s,7.6*s,a,6.1*sy+2.2*s);
 for(const k of [-4.38,4.38]){const px=x+k*s*cos(a)+4.13*s*sin(a),pz=z+4.13*s*cos(a)-k*s*sin(a);
  flora.bush(px,pz,.64*s);flora.flowers(px+.4,pz+.61,s,v%3)}
}
function construct(){
 // Two bridges cross the same flowing brook. Side rails stop the character.
 for(const b of bridges){
  const {x,z,w,level,grade}=b;
  // Shear the planks and longitudinal beams by the same slope. Posts
  // remain vertical and reach the river bed even under the higher bridge.
  const incline=m=>{
   const p=m.geometry.attributes.position;
   for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+grade*p.getZ(j));
   m.geometry.computeVertexNormals();
   return m
  };
  for(let i=-19;i<=19;i++){
   const tz=z+i*plankDepth;
   const plank=fieldBox(x,deckAt(b,tz)-.145,tz,2*w+.085,.29,plankDepth,one([0xc67d43,0xcd894c,0xdb9758]),.009);
   incline(plank).userData.plank=true
  }
  for(const s of [-1,1]){
   const px=x+w*s;
   incline(fieldBox(px,level-.608,z,.36,.8,16.4,0x855031));
   for(let j=-3;j<=3;j++){
    const tz=z+j*2.56,top=deckAt(b,tz)+1.177;
    fieldBox(px,(top-1.85)*.5,tz,.36,top+1.85,.34,0x995d30);
    fieldBox(px,top+.013,tz,.409,.094,.395,0xe3ac67);
   }
   incline(fieldBox(px,level+1.005,z,.223,.224,15.55,timber));
   incline(fieldBox(px,level+.415,z,.15,.15,15.55,timber));
   barrier(px,z,.41,15.76,0,-3,level+1.24,0,true,grade)
  }
 }
 props.mill(-23,-29,.43,.796);disc(-23,-29,3.02,11.8);
 buildings.church(10,-88,.04,1);solid(10,-88,9.18,15.45,.04,19);
 for(const cfg of [[15,-5,-.91,.87,0],[25.8,-4.9,-.11,.69,1],[37.2,-4,-2.78,.71,2],[1,-72,.49,.82,1],[-10,-74,.4,.83,0],[20,-66,-.73,.88,2],[30,-71,-.32,.83,0],[29,-87,-.58,1.04,1],[-5,-91,.53,.9,2],[-22,-90,-.45,.83,0],[-37,-65,1.55,.88,1],[-40,20,1.89,.84,0],[39,27,-1.58,.92,2]])house(...cfg);
 for(const [x,z,s] of [[12.1,-63.4,.96],[16,8.5,.68],[-17,-77,.7]]){
   props.well(x,z,.19,s);disc(x,z,1.64*s,4.63*s);
 }
 for(const [x,z,a,s] of [[-15.4,-19,-.88,.76],[21,8,-.95,.84],[-1,-60,.53,.68],[-32,27,.77,.93]]){
  props.cart(x,z,a,s);solid(x,z,3.42*s,4.76*s,a,3.6*s)
 }
 wall(4.65,11.5,4.78,7.5,3);wall(4.91,3.66,4.95,2.6,3);wall(4.25,15.35,4.32,12.69,2);wall(4.95,2.6,6.3,-.1,2);
 wall(8.65,11.47,18,11.47,2);wall(4.17,19.8,4.39,28.2,2);
 wall(-6,-84,1,-84,2);wall(19,-76.6,24.6,-76.6,2);
 fence(-4.03,24,-4.03,-8,3);fence(-4.03,-8,-33,-8);fence(-24,24,-4.03,24);
 fence(-36,-9,-36,8,1);fence(10,11.1,9.9,33.1,3);fence(26.5,-11,26.5,-8);
 fence(-4,-62,-17,-68);fence(-38,-57,-48,-57);
 for(const a of [[-6.6,-18.3,1.05,'poplar'],[-3.6,-20,.86,'poplar'],[10.8,8.5,1.22],[21.55,-10.1,1.05],[26,6,.72],[-39,-24,1.08],[0,-37,.81],[17,-37,.84],[-14,-54,1.1],[-6,-55,.87,'poplar'],[35,-69,1.28],[3,-88,1.04,'poplar'],[21,-83.3,.96,'poplar'],[-13,31,1.14],[-7,29,.9,'apple'],[7.7,25.8,1.06],[33,9,1.13],[-46,-42,.89],[36,-39,.86],[-33,-29,.85,'apple']])addTree(...a);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=22.5+i*5.35,z=-12.59-j*5.27;
  if(pathDist(x,z)>.86)addTree(x,z,rr(.79,1.07),'apple')
 }
 for(let i=0;i<105;i++){
  const x=rr(-62,62),z=rr(-103,44);
  if(atStockade32(x,z,3)|| (x>-34&&x<26&&z>-75&&z<25)||inPlot(x,z)||pathDist(x,z)<2||Math.abs(z-river(x))<6||x>19&&x<43&&z>-32&&z<-7)continue;
  if(blocks.some(b=>Math.hypot(b.x-x,b.z-z)<b.w+b.d+b.r+2))continue;
  addTree(x,z,rr(.69,1.21),one(['oak','oak','poplar','pine']));
 }
 for(let i=0;i<120;i++){
  const x=rr(-60,60),z=rr(-100,42);
  if(atStockade32(x,z,2)||inPlot(x,z)||pathDist(x,z)<1||Math.abs(z-river(x))<6||(x<9&&x>-4&&z>-18&&z<24))continue;
  flora.bush(x,z,rr(.51,1.31));
 }
 for(const a of [[-22,-21,.85],[-21,-22,1.2],[-32,-22,1.45],[7.3,12.2,.92],[8.9,12.5,1.15],[5.8,1.55,.9],[4.83,10.75,.79],[11.5,6,.69],[-4.9,-16,.98],[-8,27,1.1]])flora.bush(...a);
 for(let i=0;i<132;i++){
  const a=TAU*i/132,x=68*Math.cos(a),z=-30+79*Math.sin(a);
  if(Math.abs(z-river(x))>6&&!atStockade32(x,z,4)){
    const s=rr(.8,1.38),h=land(x,z),r=rr(1.8,3.6);
    const height=rr(3.4,5.2)*s,color=one([0x5f9936,0x71a345,0x829e29,0x608a3b]);
    // Continue the formerly closed northern tree ring along the new flanks.
    if(z< -74&&Math.abs(x)<64)continue;
    fieldBox(x,h+1.7,z,.65,5,.65,0x965b30,0);
    const g=new T.SphereGeometry(1,7,5).scale(r,height,r);
    env.mesh(stage,g,color,0).position.set(x,h+5.64*s,z)
   }
 }
 for(const {width,pts} of paths){
  for(let i=0;i<pts.length;i+=4){
   const p=pts[i],dx=p.x-pts[i+1]?.x||0,dz=p.z-pts[i+1]?.z||0;
   if(Math.abs(p.z-river(p.x))<8)continue;
   let a=Math.atan2(dz,dx)+PI/2;
   for(const k of [-1,1]){
    const d=(width*.5+rr(.15,1.95))*k,x=p.x+d*cos(a),z=p.z+d*sin(a);
    if(rand()<.39&&!inPlot(x,z)&&pathDist(x,z)>.29)flora.flowers(x,z,rr(.65,1.17),one([0,0,1,2]));
    if(rand()<.68){
     const l=k*rr(.27,.57)*width,px=p.x+cos(a)*l,pz=p.z+sin(a)*l,s=rr(.056,.209);
     pebble(px,land(px,pz),pz,s,one(stones));contact(px,pz,s,s*.82)
    }
   }
  }
 }
 for(let i=0;i<190;i++){
  const x=rr(-71,71),z=river(x)+one([-1,1])*rr(3.1,5.42);
  if(!ford(x))pebble(x,land(x,z),z,rr(.2,.96),one(stones))
 }
 for(let i=0;i<140;i++){
  const x=rr(-71,71),z=river(x)+one([-1,1])*rr(5.24,7.71);
  if(!ford(x)&&i%2)flora.flowers(x,z,rr(.73,1.2),i%3)
 }
 buildStockade32();
}
