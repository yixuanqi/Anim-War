// A temporary practice line in the fields. Nothing added here changes the village's
// collision lists, its random sequence, or what the player can loot in story mode.
function createRangeProps(){
 const root=group(scene),fixed=new T.Group(),targets=[],springs=[],flags=[];
 root.name='麦田靶场';
 const wood=0xa55728,pine=0xe79748,bark=0x63351f,band=0x454345,straw=0xf0b544,blue=0x287591,red=0xe83a28,cream=0xffe8ac;
 const primitive=(p,g,x,y,z,c,w=0)=>{const m=env.mesh(p,g,c,w);m.position.set(x,y,z);return m};
 const timber=(p,x,y,z,w,h,d,c=wood,edge=.014)=>primitive(p,new T.BoxGeometry(w,h,d),x,y,z,c,edge);
 const peg=(p,x,y,z,r,h,c,edge=.006)=>primitive(p,new T.CylinderGeometry(r,r,h,10),x,y,z,c,edge);
 const bar=(p,a,b,w,d,c,edge)=>{
  const m=timber(p,0,0,0,w,a.distanceTo(b),d,c,edge);
  m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return m
 };
 // One shared solid mesh with a bevelled wood rim, inset enamel and brass rivets.
 // Local +Z is the shooting side, local z=0 is the exact scoring plane.
 const pos=[],rgb=[],idx=[];
 function vertex(x,y,z,c,k=1){
  pos.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k);return pos.length/3-1
 }
 function ring(r,z,r2,z2,color,shade=0,px=0,py=0,n=72){
  const c=new T.Color(color),begin=pos.length/3;
  for(let i=0;i<=n;i++){
   const t=(i%n)/n*TAU,x=cos(t),y=sin(t),k=1+shade*(.7*y+.3*x-.45);
   vertex(px+x*r,py+y*r,z,c,k);vertex(px+x*r2,py+y*r2,z2,c,k);
   if(i){const j=begin+i*2;idx.push(j-2,j-1,j+1,j+1,j,j-2)}
  }
 }
 ring(1.06,-.153,0,-.153,0x84451f);
 ring(1.095,-.13,1.06,-.153,0x572919);
 ring(1.095,-.016,1.095,-.13,0x874218,.52);
 ring(1.075,.006,1.095,-.016,0x522915,.38);
 ring(1.055,.012,1.075,.006,0xffc364,.4);
 ring(1.012,.012,1.055,.012,0xc86e32,.24);
 ring(1,0,1.012,.012,0x653321,.55);
 let r0=0;
 for(const [r,c] of [[.093,0xffe250],[.105,0xe69414],[.168,0xffd449],[.198,0xfff4c3],[.393,0xee3626],[.411,0xbf261f],[.588,0xfff7d8],[.781,0x22597a],[.8,0x123c59],[.946,0xfff3d6],[.995,0x3e2b24],[1,0x412311]]){
  ring(r0,0,r,0,c);r0=r
 }
 for(let j=0;j<8;j++){
  const a=(j+.5)*TAU/8,x=1.033*cos(a),y=1.033*sin(a);
  ring(0,.018,.021,.012,0x673015,0,x,y,10);
  ring(0,.025,.014,.018,0xffdb8e,.26,x,y,10)
 }
 const plate=new T.BufferGeometry();
 plate.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 plate.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 plate.setIndex(idx);plate.computeVertexNormals();
 const enamel=new T.MeshBasicMaterial({vertexColors:true});
 const sites=[[4.73,3.02,6.05,.75],[-2.88,1.70,0,.81],[.95,1.91,-8,.92],[-1.72,2.10,-18.4,.99],[8.6,2.18,-33.25,1.15]];
 for(const [x,y,z,radius] of sites){
  const center=V(x,y,z),baseY=floorAt(x,z),face=group(root,x,y,z);
  const m=new T.Mesh(plate,enamel);m.scale.setScalar(radius);m.castShadow=true;face.add(m);
  const rig=group(fixed,x,baseY,z-.26),h=y-baseY;
  const foot=radius*.69;
  for(const d of [-1,1]){
   bar(rig,V(d*foot,-.25,0),V(d*radius*.27,h+.23,0),.15,.155,wood,.016);
   bar(rig,V(d*foot,-.20,-1.17),V(d*radius*.31,h-.18,-.1),.137,.127,pine,.015);
   timber(rig,d*foot,.103,-.51,.212,.18,1.56,bark);
  }
  timber(rig,0,h,-.073,1.7*radius,.215,.168,bark);
  const brace=h-radius*1.10-.19;
  timber(rig,0,brace,.112,1.6*radius,.20,.09,pine);
  timber(rig,0,brace,.16,.55,.204,.022,red,.002);
  for(const d of [-1,1])peg(rig,.59*d*radius,brace,.166,.037,.038,band).rotation.x=PI/2;
  const state={face,age:2,size:0,centerZ:z};springs.push(state);
  targets.push({face,center,radius,hit(bull){state.age=0;state.size=bull?.157:.092}})
 }
 // Chalked timber at the firing line, with two little arrows on each side.
 const line=14.88;
 for(let i=-8;i<=8;i++){
  const x=i*.294,y=floorAt(x,line);
  const piece=timber(fixed,x,y+.002,line,.298,.095,.145,Math.abs(i)<5?cream:i%2?red:cream,.003);
  piece.rotation.z=Math.atan2(floorAt(x+.147,line)-floorAt(x-.147,line),.294)
 }
 function ammo(x,z,side){
  const g=group(fixed,x,land(x,z)-.038,z);
  g.rotation.y=side*.21;
  const olive=0x77753b,khaki=0xb9aa5e,iron=0x504136;
  timber(g,0,.414,0,1.44,.8,.905,olive);
  timber(g,0,.839,0,1.49,.127,.949,khaki);
  timber(g,0,.135,0,1.49,.164,.947,khaki);
  for(const s of [-1,1]){
   timber(g,.49*s,.48,0,.092,.864,.958,iron,.006);
   timber(g,.49*s,.712,.487,.125,.202,.064,0x998163,.007);
   timber(g,.49*s,.717,.53,.073,.072,.032,0xe8bf6c,.004);
   timber(g,s*.74,.514,0,.107,.078,.37,iron,.01);
  }
  // A stripe with three vertical cartridge stencils.
  for(let i=-1;i<=1;i++){
   timber(g,i*.13,.46,.46,.062,.163,.015,cream,0);
   peg(g,i*.13,.553,.46,.03,.039,cream,0)
  }
  if(side<0){
   const top=group(g,.06,.905,0);top.rotation.y=.18;
   timber(top,0,.245,0,.86,.49,.54,pine);
   timber(top,0,.481,0,.90,.095,.58,wood);
   for(const s of [-1,1])timber(top,s*.28,.26,0,.057,.549,.594,iron,.008);
   timber(top,0,.34,.291,.12,.16,.052,0xf1c063,.007);
  }else{
   timber(g,-.05,.93,0,.67,.083,.42,0x594538,.008);
   for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const u=-.265+i*.143,v=j*.16-.077;
    peg(g,u,1.079,v,.049,.241,0xf7b04c);
    peg(g,u,1.177,v,.05,.042,0xffdd7b,.003);
    primitive(g,new T.CylinderGeometry(.019,.034,.101,8),u,1.249,v,0xb96231,.006);
   }
  }
 }
 ammo(-3.08,13.74,-1);ammo(3.27,13.84,1);
 // Cotton wind pennants have individual flutter and retain thickness on the edge.
 function pennant(x,z,side){
  const y=floorAt(x,z),pole=group(fixed,x,y,z),h=3.14;
  peg(pole,0,(h-.3)/2,0,.051,h+.3,pine,.01);
  peg(pole,0,.519,0,.079,1.13,wood,.006);
  for(const v of [1.07,2.52,3.08])peg(pole,0,v,0,.077,.084,band);
  peg(pole,0,h+.024,0,.082,.078,0xffc751,.01);
  const pt=[],ix=[],cs=[];
  for(let i=0;i<=10;i++){
   const a=i/10;
   for(const sign of [1,-1]){
    pt.push(side*(.047+a*1.02),sign*.263*(1-.95*a)-a*.069,0);
    const c=new T.Color(i===0||i===3?cream:side>0?red:blue);
    cs.push(c.r,c.g,c.b)
   }
   if(i){const j=i*2;ix.push(j-2,j-1,j,j,j-1,j+1)}
  }
  const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pt,3);
  g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ix);
  const banner=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));banner.position.set(x,y+2.8,z);
  root.add(banner);flags.push({p,pt,side})
 }
 pennant(-3.51,11.35,-1);pennant(4.63,11.17,1);
 // Burlap rests on the margins of the lane. Leave the central sightlines clear.
 function bales(x,z,side){
  const pile=group(fixed,x,land(x,z)-.12,z);pile.rotation.y=-side*.151;if(side<0)pile.scale.x=.72;
  for(const [u,v,a] of [[-.69,.427,0],[.694,.427,0],[-.11,1.121,.167]]){
   const b=group(pile,u,v,0);b.rotation.y=a*side;
   timber(b,0,0,0,1.36,.671,.853,straw,.019);
   timber(b,.011,.247,.43,1.285,.061,.036,0xffd973,0);
   for(const d of [-1,1])timber(b,d*.378,.004,0,.046,.71,.895,bark,.005)
  }
 }
 bales(5.85,4.73,1);bales(-4.02,-1.17,-1);
 // One draw for all static fittings and another for their cocoa outlines.
 const shell=group(root);batch(fixed,shell,true);fixed.clear();
 let time=0;
 function frame(dt){
  if(!root.visible)return;
  time+=dt;
  for(const a of springs)if(a.age<1){
   a.age+=dt;
   a.face.rotation.x=a.age>=1?0:-a.size*sin(a.age*29)*Math.exp(-7*a.age);
   a.face.position.z=a.face.rotation.x*.22+a.centerZ
  }
  for(const {p,pt,side} of flags){
   for(let i=0;i<p.count;i++){
    const f=Math.floor(i/2)/10,phase=side*2+f*6-time*5;
    p.setY(i,pt[i*3+1]+f*.047*sin(phase+.35));
    p.setZ(i,f*(.12*cos(phase)+.091*sin(.6*phase)))
   }
   p.needsUpdate=true
  }
  const daylight=typeof hourOfDay==='function'?sm(5,8,hourOfDay())*(1-sm(17,20,hourOfDay())):1;
  enamel.color.setRGB(.655+.345*daylight,.736+.264*daylight,.847+.153*daylight)
 }
 return {root,targets,frame}
}
