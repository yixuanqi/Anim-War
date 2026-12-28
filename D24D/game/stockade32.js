// Camp coordinates are metres from the centre of the old farmyard.
function buildStockade32(){
 const {x:X,y:Y,z:Z}=YARD32;
 const yard=group(stage,X,Y,Z),shell=group(world,X,Y,Z),props=group(scene,X,Y,Z);
 const oak=0x92542f,beam=0x704128,honey=0xc9884c,cream=0xffe7af,slate=0x475263,
       sage=0x568170,teal=0x327474,red=0xc94f37,brass=0xe9b15d;
 function place(g,geo,c,x,y,z,ink){
  const m=env.mesh(g,geo,c,ink);
  m.position.set(x,y,z);return m
 }
 const box=(g,x,y,z,w,h,d,c,ink=.012)=>place(g,new T.BoxGeometry(w,h,d),c,x,y,z,ink);
 const drum=(g,x,y,z,r,h,c,rt=r,n=12)=>place(g,new T.CylinderGeometry(rt,r,h,n),c,x,y,z,.011);
 const hoop=(g,x,y,z,r,d,c)=>place(g,new T.TorusGeometry(r,d,5,14),c,x,y,z,.007);
 // Reuse one radial mask for lantern halos and the warm falloff on timber.
 const mask=document.createElement('canvas');mask.width=mask.height=64;
 const ctx=mask.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [r,a] of [[0,1],[.23,.53],[.57,.13],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const warm={map:new T.CanvasTexture(mask),color:0xff9d40,transparent:true,depthWrite:false,blending:T.AdditiveBlending};
 const halo=new T.SpriteMaterial(warm),spill=new T.MeshBasicMaterial(warm);
 const flame=new T.MeshBasicMaterial({color:0xffe496}),wick=new T.CylinderGeometry(.18,.18,.38,8);
 const block=(x,z,w,d,h,cam=true)=>barrier(X+x,Z+z,w,d,0,Y-.25,Y+h,0,cam);
 // Only permanent solid walls go into the world's bullet raycast. Loose
 // planks, collected items and cutaway roofs must leave no phantom hits.
 function baked(g,parent=props){
  const piece=group(parent);batch(g,piece);
  for(const lamp of g.userData.lights||[])piece.add(lamp);
  return piece
 }
 function lantern(g,x,y,z){
  const f=group(g,x,y,z);
  // Batched solids darken with the sky. Keep the lamp's glass bright.
  const light=new T.Group(),aura=new T.Sprite(halo);
  light.add(new T.Mesh(wick,flame));light.add(aura);aura.scale.set(2,2,1);
  f.getWorldPosition(light.position);
  let root=g;while(root.parent&&root!==yard)root=root.parent;
  if(root===yard){light.position.sub(yard.position);props.add(light)}
  else (root.userData.lights??=[]).push(light);
  for(const s of [-1,1]){
   drum(f,0,s*.22,0,.23,.08,slate,s>0?.15:.23,8);
   box(f,s*.16,0,.04,.03,.37,.035,beam,.003)
  }
  hoop(f,0,.33,0,.09,.025,slate)
 }
 // Worn patrol paths, straw and wheel ruts, painted directly into the
 // terrain atlas without advancing the random stream used by the village.
 pen.save();pen.translate(X,Z);pen.lineCap='round';pen.lineJoin='round';
 const trails=[
  [[-12,-3],[0,-3],[4,-2],[9,0],[12,2],[12,8],[15,9.5],[22,9.5]],
  [[-2,7.5],[2,7.5],[3,12],[9,12],[13,10]],
  [[3,12],[2,-4],[6,-11],[11,-11],[15,-13]],
  [[-12,-3],[-12,-10],[-10,-15],[1,-16],[7,-14]]
 ];
 for(const path of trails){
  pen.beginPath();for(const [x,z] of path)pen.lineTo(x,z);
  for(const [w,c] of [[4.9,'#d5b24c60'],[3.6,'#eabc6baf'],[2.7,'#eab069c2']]){
   pen.strokeStyle=c;pen.lineWidth=w;pen.stroke()
  }
 }
 for(let i=0;i<380;i++){
  const x=16.6*sin(i*79.3),z=21.8*cos(i*53.4);
  spot(x,z,.04+.13*sq(sin(i)),.04,i%3?'#81402724':'#fff2af50',i)
 }
 for(const a of [[-8,9,8,8],[10.8,-10.4,5.2,6],[14,4,2,2],[-3,-2,.56,.55]])contact(...a);
 pen.restore();

 // Timber palisade. East: one proper gate and a broken, grass-lined gap.
 function fence(x,z,len,yaw=0){
  const g=group(yard,x,0,z);g.rotation.y=yaw;
  block(x,z,yaw?.38:len,yaw?len:.38,3.15);
  const n=Math.ceil(len/.62),step=len/n;
  for(let i=0;i<n;i++){
   const h=3.3+.1*sin(9*i)+.06*cos(i);
   box(g,-len/2+step*(i+.5),h*.5-.08,0,step-.014,h+.16,.26,
    [0xab7041,0xbb8351,0xb67c46,0xa46941,0xcb9159][i%5],.008)
  }
  for(const y of [.64,2.63])box(g,0,y,0,len,.22,.39,oak);
  const count=Math.ceil(len/4.3);
  for(let i=0;i<=count;i++){
   const at=(len-.48)*(i/count-.5);
   box(g,at,1.74,0,.46,3.68,.53,oak);
   box(g,at,3.54,0,.52,.16,.59,honey);
   box(g,at,3.19,0,.48,.12,.55,slate,.006)
  }
 }
 fence(0,-22.5,35);fence(0,22.5,35);fence(-17.5,0,45,PI/2);
 for(const [a,b] of [[-22.5,-20],[-16,7],[12,22.5]])fence(17.5,(a+b)/2,b-a,PI/2);
 for(const s of [-1,1]){
  box(yard,17.5,.66,-18+s*1.74,.24,1.7,.47,honey).rotation.x=-s*.36;
  box(yard,17.5,1.21,-18+s*1.64,.28,.13,.49,cream).rotation.x=-s*.36;
  const g=group(yard,17.5,0,9.5+2.79*s);
  box(g,0,2.25,0,.56,4.53,.56,beam);
  for(let i=0;i<6;i++)box(g,0,1.32+i*.36,0,.58,.35,.58,i%2?cream:red,.005);
  box(g,0,4.49,0,.77,.17,.77,honey);
  lantern(g,0,4.84,0)
 }
 function flag(x,z){
  drum(yard,x,3.2,z,.078,6.4,slate);
  drum(yard,x,6.46,z,.13,.2,brass,.04);
  for(let i=0;i<5;i++){
   const v=.12*sin(i*1.55);
   box(yard,x-.18-i*.36,5.53+i*.039,z+v,.37,1.12,.056,teal,.007).rotation.y=.43*cos(i*1.55);
   box(yard,x-.18-i*.36,5.53+i*.039,z+v,.375,.23,.068,cream,0).rotation.y=.43*cos(i*1.55)
  }
 }
 flag(17.5,6.72);flag(-17.5,-22.5);
 // Separate gables and roof sheets keep the camera clear when indoors.
 function roof(cx,cz,w,d,y,rise,canvas){
  const g=new T.Group(),half=d/2,angle=Math.atan2(rise,half),run=Math.hypot(half,rise);
  const tile=[0xc75639,0xda6a44,0xce5436,0xd8603a,0xc95131];
  const count=canvas?6:14,rows=canvas?1:7;
  for(const s of [-1,1]){
   const slope=group(g,cx,y+rise/2,cz+s*d/4);slope.rotation.x=s*angle;
   box(slope,0,-.12,0,w,.23,run,canvas?sage:beam,.024);
   for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
    const col=canvas?(i%2?0x87a77a:0x9ab987):tile[(i+3*j)%5];
    box(slope,w*((i+.5)/count-.5),.035,run*((j+.5)/rows-.5),w/count-.008,.108,run/rows-.01,col,.006)
   }
   box(g,cx,y-.14,cz+s*half,w+.08,.34,.2,canvas?cream:oak);
   if(!canvas){
    const face=new T.Shape();
    face.moveTo(-half,0);face.lineTo(0,rise);face.lineTo(half,0);face.closePath();
    const end=place(g,new T.ExtrudeGeometry(face,{depth:.14,bevelEnabled:false}),cream,cx+s*(w/2-.8),y,cz,.01);
    end.rotation.y=PI/2;
    for(const v of [-1,1])box(slope,s*(w/2-.57),-.18,0,.22,.4,run,oak)
   }
  }
  box(g,cx,y+rise,cz,w+.15,.24,.4,canvas?teal:0xe8754b,.02);
  return baked(g)
 }
 const barnTop=roof(-8,9,13.6,13.65,5.44,2.82,false);
 const wallsStart=blocks.length;
 block(-8,3,12.4,.4,5.64);block(-8,15,12.4,.4,5.64);
 block(-14,9,.4,12,5.64);block(-2,9,.4,12,5.64);
 for(const wall of blocks.slice(wallsStart))wall.barn32=true;
 for(let i=0;i<24;i++){
  box(yard,-13.75+.5*i,-.05,9,.493,.13,12,[0xc18a57,0xcc925d,0xba8050,0xd19a63][i%4],.005);
  if(i%3===0)for(const z of [4,14])drum(yard,-13.74+.5*i,.019,z,.035,.008,oak)
 }
 function wall(x,z,angle,kind){
  const root=new T.Group(),g=group(root,x,0,z);g.rotation.y=angle;
  function board(u,y,w,h,col){
   box(g,u,y,0,w,h,.31,col,.01)
  }
  for(let i=0;i<24;i++){
   const u=-5.75+.5*i,c=[0xb26d40,0xbd7649,0xc47c4d,0xb87140][i%4];
   if(kind==='window'&&Math.abs(u+1)<2)board(u,.51,.49,1.02,c);
   else if(kind!=='boards'||Math.abs(u+1.5)>1.5)board(u,2.34,.49,4.68,c)
  }
  box(g,0,5.18,0,12,1.03,.32,cream);
  for(const h of [.22,4.66,5.56])box(g,0,h,0,12.04,.3,.47,beam,.016);
  const posts=kind==='window'?[-5.9,-3,1,5.9]:kind==='boards'?[-5.9,-3,0,5.9]:[-5.9,0,5.9];
  for(const u of posts){
   box(g,u,2.81,0,.32,5.62,.52,oak);
   for(const h of [.65,4.16])box(g,u,h,0,.34,.17,.55,slate,.006)
  }
  if(kind==='window'){
   box(g,-1,1,0,4.48,.21,.83,honey,.018);
   box(g,-1,4.61,0,4.56,.31,.66,honey);
   for(const s of [-1,1]){
    const a=-1+s*3.12;
    for(let i=-1;i<=1;i++)box(g,a+i*.55,2.78,.23,.536,3.32,.12,i===0?0x42887d:teal);
    for(const h of [1.46,4.03]){
     box(g,a,h,.34,1.72,.21,.12,sage);
     box(g,a-.65*s,h,.43,.64,.16,.07,slate);
     drum(g,a-.44*s,h,.48,.046,.04,brass).rotation.x=PI/2
    }
   }
   box(g,3.78,3.66,.24,.14,1.28,.17,beam);
   box(g,3.78,4.12,.54,.16,.14,.84,beam);
   lantern(g,3.78,3.7,.79);
   hoop(g,4.59,2.83,.4,.42,.085,0xe2ae66);
   hoop(g,4.63,2.78,.49,.35,.078,0xf4c980);
   box(g,4.52,3.25,.34,.12,.1,.5,slate)
  }else{
   const a=kind==='boards'?3:0;
   for(const s of [-1,1]){
    if(kind==='boards'&&s<0)continue;
    box(g,a+s*(kind==='boards'?0:2.96),2.48,.204,6.7,.26,.12,honey).rotation.z=s*.58
   }
   if(kind!=='boards'){
    box(g,0,2.58,.46,1.2,.17,.66,beam);
    lantern(g,0,2.91,.51)
   }
  }
  return baked(root,shell)
 }
 const north=wall(-8,3,0,'window'),east=wall(-2,9,-PI/2,'boards'),
       south=wall(-8,15,PI,''),west=wall(-14,9,PI/2,'');
 const latch=new T.Group(),boards=new T.Group();
 box(latch,-9,1.74,3.24,4.58,.26,.17,honey);
 for(const x of [-10.97,-7.03])box(latch,x,1.73,3.33,.28,.42,.15,slate);
 hoop(latch,-7.04,1.57,3.4,.17,.047,slate);
 box(latch,-7.04,1.37,3.43,.37,.34,.16,brass);
 box(latch,-7.04,1.38,3.53,.055,.15,.03,beam,0);
 const bolt=baked(latch);
 for(let i=0;i<5;i++){
  box(boards,-2-.036*sin(i*2),2.47,6.4+i*.549,.17,4.33,.51,i%2?0xe0a264:0xd89754).rotation.x=.016*sin(i*3.55)
 }
 for(const s of [-1,1]){
  box(boards,-2.18,2.25+s*.83,7.5,.13,.2,3.24,oak).rotation.x=s*.25;
  box(boards,-2.28,2.25+s*.83,7.5,.08,.216,.54,cream).rotation.x=s*.25
 }
 const loose=baked(boards);
 // Light through the barred window, with the crossbar's shadow removed
 // when the latch has been opened. These decals are never projectile targets.
 function patch(x,z,w,d,mat){
  const p=new T.Mesh(new T.PlaneGeometry(w,d),mat);
  p.position.set(x,.029,z);p.rotation.x=-PI/2;props.add(p);return p
 }
 const sunlit=new T.MeshBasicMaterial({color:0xffde88,depthWrite:false,blending:T.AdditiveBlending,transparent:true});
 const band=patch(-8.56,5.32,3.63,.3,sunlit);
 for(const [x,z,d] of [[-8.76,4.58,1.18],[-8.09,7.11,3.28]]){
  patch(x,z,3.63,d,sunlit).rotation.z=.25
 }
 band.rotation.z=.25;
 for(const [x,z] of [[-4.25,4.35],[-13.1,9],[-8,14.18]])patch(x,z,6.38,6.38,spill);
 // Straw bedding and old tools.
 for(const [x,z] of [[-13.04,5.1],[-6.9,14.23],[-3.25,4.07]]){
  box(yard,x,.2,z,1.42,.36,1.05,0xe4ae4c);
  box(yard,x,.43,z,1.2,.15,.91,sage);
  box(yard,x-.43,.57,z,.35,.15,.8,cream);
  block(x,z,1.42,1.05,.55,false);
  for(let i=0;i<15;i++)box(yard,x+sin(i*2.6),.028,z+.82*cos(i*1.65),.3,.012,.037,0xf4d074,0).rotation.y=i
 }
 function crate(x,y,z,w,h,d,color){
  box(yard,x,y+h/2,z,w,h,d,color);
  for(const a of [-1,1]){
   box(yard,x+a*w*.35,y+h*.5,z,.13,h+.06,d+.08,beam);
   box(yard,x,y+h*(.5+a*.44),z,w+.08,.105,d+.04,honey)
  }
  for(let i=-1;i<=1;i++)box(yard,x+i*.145,y+h*.5,z,.078,h*.28,d+.03,cream,0)
 }
 for(const x of [-4,-12]){
  crate(x,0,12,1.55,.81,1.22,oak);
  block(x,12,1.58,1.28,.82,false)
 }
 const iron=new T.Group(),bread=new T.Group();
 box(iron,-4,.92,12,.92,.09,.19,slate).rotation.y=.61;
 box(iron,-4,.968,12,.84,.035,.112,0xbfc7be).rotation.y=.61;
 hoop(iron,-4.45,.953,11.77,.172,.069,0x819094).rotation.x=PI/2;
 for(const x of [-4.4,-3.85])drum(iron,x,.97,12.3,.052,.285,slate).rotation.x=1.71;
 drum(bread,-12.36,1.17,12.07,.215,.65,teal,.23);
 drum(bread,-12.36,1.52,12.07,.23,.1,cream,.112);
 drum(bread,-12.36,1.625,12.07,.095,.12,oak);
 for(const y of [.94,1.43])drum(bread,-12.36,y,12.07,.239,.052,brass);
 place(bread,new T.SphereGeometry(.3,12,8),0xf0a042,-11.74,1,12,.014).scale.set(.79,.69,1.27);
 for(let i=-1;i<=1;i++)box(bread,-11.74,1.201-.025*Math.abs(i),12+.16*i,.21,.018,.048,cream,0).rotation.y=.42;
 const scrap=baked(iron),ration=baked(bread);

 // A low stave barrel with three loose tin cans.
 drum(yard,-3,.45,-2,.38,.9,oak,.411);
 for(const y of [.14,.73,.89])drum(yard,-3,y,-2,.421,.064,slate);
 for(const [x,z,c] of [[-.18,-.13,teal],[.16,-.09,red],[0,.17,brass]]){
  drum(yard,-3+x,1.08,-2+z,.126,.33,0xb9c7c6);
  drum(yard,-3+x,1.077,-2+z,.132,.17,c);
  drum(yard,-3+x,1.25,-2+z,.104,.012,slate)
 }
 barrier(X-3,Z-2,0,0,0,Y-.2,Y+1.26,.41);
 // Tall hiding places leave a continuous patrol lane around the crates.
 for(const [x,z,w,d] of [[-7,-7,3.8,2.6],[0,-11,3.4,3],[11,-17,4,2]]){
  contact(x+X,z+Z,w*.7,d*.74);
  block(x,z,w,d,2.5);
  for(let i=0;i<2;i++)for(const side of [-1,1]){
   const g=group(yard,x+side*(w*.25-i*.08),.63+i*1.25,z);
   const width=w*.5-.03-i*.15,depth=d-i*.19;
   box(g,0,0,0,width,1.24,depth,side===1?0xf7be49:0xedaf42,.017);
   for(const s of [-1,1]){
    box(g,s*width*.32,0,0,.067,1.29,depth+.045,0xb37b36,.006);
    for(let k=0;k<6;k++)box(g,.14*sin(4*k),.06+.155*k-.55,s*(.012+depth*.5),.56,.036,.017,0xf9d76e,0).rotation.z=.11*cos(k)
   }
  }
  for(let i=0;i<24;i++)box(yard,x+sin(i*3.86)*(w*.51+.13),.02,z+cos(i*2.13)*(d*.6+.34),.38,.023,.062,0xf9d76e,0).rotation.y=i
 }
 for(const z of [4.25,5.75])for(const x of [5.25,6.75]){
  crate(x,0,z,1.42,1.1,1.4,x<6?0xb37a42:0x8e8b4c);
  crate(x,1.16,z,1.42,1.06,1.4,z<5?0x8e8b4c:0xb37a42)
 }
 // Timber packing boards close the narrow sight tunnels between crates
 // and support the top tier. They stay inside the original walk footprint.
 box(yard,6,1.11,5,.10,2.22,2.99,beam,.006);
 box(yard,6,1.11,5,2.99,2.22,.12,beam,.006);
 box(yard,6,1.13,5,2.94,.066,2.94,oak,.005);
 block(6,5,3,3,2.25);contact(X+6,Z+5,2.1,2.1);
 // Requisitioned farm shelter and striped checkpoint.
 const canopy=roof(11,-10.5,8.74,9.78,4.18,1.28,true);
 for(const x of [7,15])for(const z of [-15,-6]){
  box(yard,x,2.14,z,.29,4.4,.29,oak);
  box(yard,x,.36,z,.34,.72,.34,beam);
  box(yard,x,3.93,z,.34,.17,.34,slate);
  block(x,z,.32,.32,4.35)
 }
 for(const z of [-6,-15])box(yard,11,4.08,z,8.42,.28,.3,oak);
 box(yard,15,1.88,-10.5,.16,3.76,9,sage);
 box(yard,14.88,2.79,-10.5,.14,.49,9,cream);
 block(15,-10.5,.24,9,3.76);
 lantern(yard,7.37,3.39,-6);
 const booth=group(yard,14,0,4);
 block(14,4,2.6,3,3.95);
 box(booth,0,.84,0,2.6,1.7,3,sage);
 box(booth,0,1.62,0,2.71,.2,3.09,cream);
 box(booth,1.2,2.53,0,.18,1.9,3,sage);
 for(const s of [-1,1]){
  for(const t of [-1,1])box(booth,1.18*s,2.5,1.38*t,.19,1.91,.19,oak);
  box(booth,0,1.16,s*1.512,2.53,.3,.038,cream,.003);
  box(booth,0,3.94,s*.94,3.29,.18,2.22,teal,.025).rotation.x=.45*s;
  box(booth,0,3.38,s*1.92,3.34,.25,.16,cream)
 }
 lantern(booth,-1.57,2.99,.92);
 drum(booth,-1.36,.93,0,.47,.1,cream).rotation.z=PI/2;
 drum(booth,-1.43,.93,0,.4,.065,red).rotation.z=PI/2;
 box(booth,-1.48,.93,0,.044,.15,.57,cream,.002);
 // Keep the wall opposite the camera intact while the player is in
 // custody, even if the camera passes through the back of the building.
 moving.push((t,dt,eye=camera)=>{
  const s=life.field31?.captive,x=player.x-X,z=player.z-Z;
  const cx=eye.position.x-X,cz=eye.position.z-Z;
  const inside=eye===camera&&(s?.phase==='barn'||(x>-14&&x< -2&&z>3&&z<15));
  const daylight=sm(-.15,.32,sin((hourOfDay()-6)*PI/12));
  halo.opacity=(.57-.44*daylight)*(1+.07*sin(t*6.2));
  spill.opacity=.04+.27*(1-daylight);sunlit.opacity=.18*daylight;
  // The follow camera may back into the barn just after crossing a wall.
  // Remove only intervening panels. Bullet and guard checks still use the walls.
  const through=eye===camera&&cutBarn32()&&cx>-15&&cx< -1&&cz>2&&cz<16;
  const opening=work32&&work32.t>=work32.s.seconds-.73?work32.s.id:s?.exit;
  band.visible=opening==='window';
  barnTop.visible=!(inside||through);
  north.visible=inside?cz>3.47:!through||z>3;
  south.visible=inside?cz<14.53:!through||z<15;
  east.visible=inside?cx< -2.46:!through||x< -2;
  west.visible=inside?cx> -13.54:!through||x> -14;
  bolt.visible=north.visible&&opening!=='window';
  loose.visible=east.visible&&opening!=='boards';
  scrap.visible=!s?.scrap;ration.visible=!s?.ration;
  canopy.visible=eye!==camera||x<6.25||x>15.74||z< -15.75||z> -5.25
 })
}
