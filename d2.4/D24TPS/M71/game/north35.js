// The three passages share a continuous terrain and a single defence line.
// All range checks use metres and agree with the drawn openings in the fence.
const routeNorth35=x=>x< -19?'west':x>18?'drain':'road';
const inDrain35=(x,z)=>Math.abs(x-37)<1.7&&Math.abs(z+150)<12.8;
const underArch35=(x,z)=>Math.abs(x-37)<2.25&&Math.abs(z+150)<3.6;
let drainTip35=false;
function holdDrain35(){
 const {x,z}=player;
 const close=Math.abs(x-37)<2.85&&Math.abs(z+150)<8;
 if(!close){drainTip35=false;return}
 if(underArch35(x,z)){
  if(!params.crouch){params.crouch=true;updateToggles()}
 }else if(!params.crouch&&!drainTip35&&!locked()){
  drainTip35=true;say('低矮涵洞 · '+(innerWidth>850?'按 C':'点「蹲」')+' 蹲下通过。水会打湿衣服。',3.5)
 }
}
// A clock-driven beam allows observations of the sweep to remain useful after a save.
function sweepNorth35(t){
 const a=sin(t*TAU*3);
 return [5.55+16*sin(.94*a-.34),-149.5+16*cos(.94*a-.34)]
}
function litNorth35(x,z){
 if(z< -145||z> -127||Math.abs(x)>21)return false;
 const h=hourOfDay();if(h>5.7&&h<19.45)return false;
 const [u,v]=sweepNorth35(life.time);
 return sq(x-u)+sq(z-v)<sq(3.15)&&segmentObstruction(V(5.55,10.23,-149.5),V(x,floorAt(x,z)+1.2,z))>=1
}
const westTrail35=[[-15,-108],[-32,-117],[-42,-131],[-38,-141],[-38,-150],[-43,-159],[-39,-169],[-16,-177],[0,-185]];
const mainTrail35=[[23,-99],[16,-107],[3,-116],[0,-127],[0,-150],[0,-180],[0,-199]];
function buildNorth35(){
 const old=seed;seed=28353263;
 const pine=0x78412a,honey=0xcc8c50,slate=0x464b58,cream=0xffdf9c,rust=0xb74030;
 const post=fieldBox;
 // The old village consumes its own random stream before any northern decoration.
 // Existing camera, spawn, gate and orchard positions therefore remain stable.
 for(let i=0;i<3600;i++){
  const x=rr(-93,93),z=rr(-256,-104);
  spot(x,z,rr(.22,4.4),rr(.1,1.7),one(['#bcdc3777','#88b63066','#67a13f45','#dce44c48']),rr(-.42,.42))
 }
 for(let i=0;i<430;i++){
  spot(rr(-60,-18),rr(-169,-109),rr(.65,4.3),rr(.6,3),one(['#37713242','#4c8c3729','#85aa3848']))
 }
 const road=(w,list,col='#eda659')=>{
  const curve=route(w,...list),p=curve.getPoints(list.length*25);
  pen.lineCap=pen.lineJoin='round';
  for(const [width,tint] of [[w+.66,'#c1b54d'],[w,col]]){
   pen.strokeStyle=tint;pen.lineWidth=width;
   pen.beginPath();for(const v of p)pen.lineTo(v.x,v.z);pen.stroke()
  }
  for(let i=0;i<p.length-1;i++){
   const {x,z}=p[i],a=Math.atan2(p[i+1].z-z,p[i+1].x-x);
   for(let n=0;n<7;n++){
    const d=rr(-.54,.54)*w,c=cos(a),s=sin(a);
    spot(x-s*d,z+c*d,rr(.11,.61),rr(.04,.23),one(['#fff4b766','#a4693131','#ffdb965e','#fac7514b']),a+.31)
   }
   if(i%2===0){
    const d=(w/2+rr(.16,1.21))*(rand()>.5?1:-1);
    const px=x-d*sin(a),pz=z+d*cos(a);
    if(pz< -179||pz> -103)continue;
    if(i%10===0)flora.flowers(px,pz,.77,i%3);
    else pebble(px,land(px,pz)-.012,pz,rr(.078,.215),one(stones))
   }
  }
 };
 road(3.1,[[-19,-81],[-16,-91],[-14,-103],[-15,-108],[-5,-117],[0,-121]]);
 road(2.6,westTrail35,'#d89c58');
 road(1.7,[[-42,-127],[-22,-116],[0,-122],[17,-112],[28,-108],[35,-112]],'#cfab55');
 road(2.1,[[33,-114],[36,-120],[38,-126],[36.7,-133]],'#d3ac57');
 road(2.4,[[37,-165],[37,-169],[22,-174],[0,-185]],'#e0b263');
 road(5.6,mainTrail35);
 // Paired wheel tracks catch the light all the way over the crest.
 for(const side of [-1,1]){
  pen.lineWidth=.33;pen.strokeStyle='#b4774145';pen.beginPath();
  for(let z=-127;z> -197;z--)pen.lineTo(side*1.22+.13*cos(.28*z),z);
  pen.stroke()
 }
 function bar(a,b,w,c,edge=.01,d=w){
  const m=post((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,a.distanceTo(b),d,c,edge);
  m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return m
 }
 function sand(x,z,n,layers){
  const w=1.16;
  for(let l=0;l<layers;l++){
   const count=n-l%2;
   for(let j=0;j<count;j++){
    const px=x+w*(j-(count-1)/2),y=land(px,z)+l*.418+.182;
    const geo=new T.SphereGeometry(1,8,5),p=geo.attributes.position;
    const rounded=a=>Math.sign(a)*Math.pow(Math.abs(a),.53);
    for(let i=0;i<p.count;i++)p.setXYZ(i,.621*rounded(p.getX(i)),.248*rounded(p.getY(i)),.425*rounded(p.getZ(i)));
    geo.computeVertexNormals();
    const bag=env.mesh(stage,geo,one([0xc8aa72,0xd6bf8b,0xd5bb83]),.017);
    bag.position.set(px,y,z+rr(-.053,.053));bag.rotation.y=rr(-.135,.135);
   }
  }
  contact(x,z,n*.74,.92);solid(x,z,n*w,.85,0,layers*.42);
 }
 function cross(x,z){
  const y=land(x,z);
  for(const d of [-1,1]){
   const m=post(x,y+.76,z,.23,2.51,.22,0x5a5351,.016);
   m.rotation.z=.826*d;
   post(x+.42*d,y+1.1,z+.135,.29,.17,.026,0xab704c,.01).rotation.z=-.75*d
  }
  post(x,y+.8,z,.21,.23,2.12,0x595155,.02).rotation.x=.24;
  post(x,y+.76,z+.14,.33,.34,.08,0x986645,.01);
  solid(x,z,1.74,1.52,0,1.52);contact(x,z,1.22,.88)
 }
 function wire(l,r){
  const count=Math.ceil((r-l)/3.54),step=(r-l)/count;
  // Stagger planks and lacing across the hillside. Narrow gaps in the boards
  // are visible, but walking disks and guard sightlines cannot slip between them.
  for(let j=0;j<=count;j++){
   const x=l+step*j,z=-150,y=land(x,z),k=j%3;
   post(x,y+1.03,z,.23,2.56,.25,pine,.019);
   post(x,y+2.24,z,.29,.12,.29,0xe7b777,.012);
   if(j===count)break;
   const v=land(x+step,z);
   for(let i=0;i<5;i++){
    const t=(i+.5)/5,u=x+step*t,a=land(u,z);
    const h=rr(1.46,1.77);
    post(u,a+h/2-.17,z,step*.194,h+.28,.138,one([0xaa673d,0xb36b45,0xb77544]),.012).rotation.z=rr(-.04,.04)
   }
   for(const h of [.24,1.34])bar(V(x,y+h,z+.101),V(x+step,v+h,z+.101),.125,honey,.01,.085);
   for(const side of [-1,1])bar(V(x,y+1.96+.18*side,z),V(x+step,v+1.96-.18*side,z),.048,slate,0);
   solid(x+step/2,z,step+.01,.27,0,1.57);
   if(!k&&Math.abs(x)>12)flora.bush(x,z+1,.84)
  }
 }
 // Central gap 8.6 m, side passages framed by a broken timber gate and stonework.
 for(const [a,b] of [[-66,-40.48],[-35.52,-4.32],[4.32,33.2],[40.8,66]])wire(a,b);
 for(const x of [-54,-23,-15,17,26,53])cross(x,-146.7);
 // Weathered split timbers at the forest breach.
 for(const side of [-1,1]){
  const x=-38+2.48*side,y=land(x,-150);
  for(let j=0;j<3;j++)post(x+side*1.02,y+.12+j*.215,-149.55+j*.22,2.13,.19,.39,0x9a5933,.013).rotation.z=.16*side;
  addTree(x+side*1.63,-152.6,1.15,'pine')
 }
 // Road watch house and striped barrier raised only part-way.
 const gx=5.55,gz=-150,gy=land(gx,gz);
 post(gx,gy+1.62,gz,2.46,3.43,2.63,0xb5663c);
 for(let j=0;j<8;j++)post(gx,gy+.29+j*.388,gz+1.34,2.37,.337,.086,j%2?0xdc9953:0xd18c4e,.012);
 post(gx,gy+2.06,gz+1.4,1.83,1.04,.07,0x364255);
 for(const x of [-.91,0,.91])post(gx+x,gy+2.06,gz+1.46,.09,1.12,.07,cream);
 post(gx,gy+1.51,gz+1.52,2.12,.13,.34,honey);
 post(gx,gy+3.42,gz,3.18,.28,3.41,0x3d4e59);
 for(const x of [gx-1.17,gx+1.17])post(x,gy+1.68,gz+1.39,.17,3.48,.19,pine);
 solid(gx,gz,2.56,2.91,0,3.64);
 for(const x of [-4.2,4.2]){
  for(let j=0;j<6;j++)post(x,gy+.155+j*.34,-148.1,.37,.34,.37,j%2?cream:rust,.013);
  solid(x,-148.1,.39,.39,0,2.01);
 }
 for(let i=0;i<8;i++)post(-4.2+cos(1.25)*(.4+i*.71),gy+1.42+sin(1.25)*(.4+i*.71),-148.1,.731,.24,.22,i%2?cream:rust,.01).rotation.z=1.25;
 for(const [x,z,n,l] of [[-6,-152.4,6,4],[7,-152.4,5,3],[-4.7,-143.4,5,4],[5.1,-139.4,5,3],[-6,-128,6,3],[8,-126,4,4],[-6,-160,6,4],[7,-167,5,3],[31,-139,4,3]])sand(x,z,n,l);
 cross(3.8,-156);cross(-3.7,-133.7);
 // The gunmetal searchlight hangs over the roof lip. A muted spill is draped
 // over the real slope; no second shadow map or deferred lighting pass.
 const lip=V(gx,10.23,-149.5);
 post(gx,gy+4.62,gz,.26,2.62,.32,slate);
 post(gx,gy+5.64,gz+.52,.94,.16,1.6,slate);
 const lamp=group(scene,gx,lip.y,lip.z);
 const tube=(r1,r2,d,col,z)=>{
  const m=new T.Mesh(new T.CylinderGeometry(r1,r2,d,16),new T.MeshLambertMaterial({color:col}));
  m.rotation.x=PI/2;m.position.z=z;lamp.add(m);return m
 };
 tube(.61,.43,1.02,0x536267,0);tube(.653,.648,.15,0x36434f,.52);
 const lens=tube(.559,.569,.08,0xe5cc84,.588);
 const shaft=new T.Mesh(new T.CylinderGeometry(3.53,.53,1,22,1,true),
  new T.MeshBasicMaterial({color:0xffde8b,transparent:true,opacity:.145,blending:T.AdditiveBlending,depthWrite:false}));
 shaft.rotation.x=PI/2;lamp.add(shaft);
 const mask=document.createElement('canvas');mask.width=mask.height=64;
 const ctx=mask.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [r,c] of [[0,.85],[.55,.61],[.85,.46],[1,0]])grad.addColorStop(r,'rgba(255,245,176,'+c+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const shine=new T.CanvasTexture(mask);
 const spill=new T.Mesh(new T.PlaneGeometry(7.23,7.23,9,9).rotateX(-PI/2),
  new T.MeshBasicMaterial({map:shine,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 scene.add(spill);
 const glint=new T.Sprite(new T.SpriteMaterial({map:shine,blending:T.AdditiveBlending,depthWrite:false}));
 lamp.add(glint);glint.position.z=.74;glint.scale.set(2.55,2.55,1);
 let last=-1;
 moving.push(()=>{
  const [x,z]=sweepNorth35(life.time),y=land(x,z);
  const h=hourOfDay(),on=h<=5.7||h>=19.45;
  shaft.visible=spill.visible=glint.visible=on;
  lens.material.emissive.setHex(on?0xffdf95:0x392e1e);
  if(life.time===last)return;
  last=life.time;
  lamp.lookAt(x,y,z);
  if(!on)return;
  const dist=Math.hypot(x-gx,y-lip.y,z-lip.z);
  shaft.position.z=(dist+.68)/2;shaft.scale.y=dist-.68;
  const p=spill.geometry.attributes.position;
  spill.position.set(x,y,z);
  for(let i=0;i<p.count;i++)p.setY(i,land(x+p.getX(i),z+p.getZ(i))-y+.071);
  p.needsUpdate=true
 });
 // The culvert sits between stone abutments. Its low top is removed as a
 // single panel when the follow camera crosses it, not as transparent terrain.
 const water=new T.Mesh(new T.PlaneGeometry(3.36,25.55).rotateX(-PI/2),
  new T.MeshLambertMaterial({color:0x57bbc5,emissive:0x09333a,transparent:true,opacity:.88,depthWrite:false}));
 scene.add(water);water.position.set(37,2.364,-150);
 const ripple=group(scene,37,2.383,-150),rills=[];
 for(let i=0;i<7;i++){
  const line=new T.Mesh(new T.RingGeometry(.49,.545,18),new T.MeshBasicMaterial({
   color:0xc8fff4,transparent:true,depthWrite:false,opacity:0
  }));
  line.rotation.x=-PI/2;line.position.set(1.18*sin(4.9*i),0,10.3*cos(.97*i+.3));
  ripple.add(line);rills.push(line)
 }
 moving.push(t=>{
  ripple.visible=Math.abs(camera.position.z+150)<43&&Math.abs(camera.position.x-37)<40;
  if(!ripple.visible)return;
  for(let i=0;i<7;i++){
   const u=(i*.614+t*.74)%1;
   rills[i].scale.setScalar(.08+.86*u);
   rills[i].material.opacity=.61*sin(PI*u)
  }
 });
 for(let i=0;i<85;i++){
  const x=rr(35.44,38.56),z=rr(-162.35,-137.65),s=rr(.05,.27);
  post(x,2.37,z,s*1.81,.016,.058,one([0x97d2b6,0x8ad6d9,0xfffdd5]),0);
 }
 for(const d of [-1,1]){
  for(let i=0;i<30;i++){
   const x=37+rr(1.74,2.11)*d,z=rr(-161.9,-138.1);
   if(Math.abs(z+150)<3.9)continue;
   for(let j=-1;j<=1;j++){
    const reed=post(x,2.54,z,.046,rr(.45,1.05),.068,one([0x739032,0x6a9437,0xa7af3c]),0);
    reed.rotation.z=j*.29
   }
   if(i%3===0)post(x,3.05,z,.12,.38,.14,0x915833,.014)
  }
  for(let j=0;j<20;j++){
   const x=37+rr(1.45,2.4)*d,z=rr(-162,-138);
   if(Math.abs(z+150)>3.6)pebble(x,2.315,z,rr(.18,.39),one(stones))
  }
  const x=37+d*3.03;
  for(let k=0;k<7;k++){
   for(let i=0;i<4;i++){
    const m=post(x,2.41+k*.495,-152.25+i*1.5,1.74,.499,1.49,one([0xcfb899,0xbca282,0xdbc4a1,0xd4bd98]),.022);
    if(k===6)m.scale.x=1.11
   }
  }
  solid(x,-150,1.84,6,0,3.48);
  for(const end of [-1,1]){
   post(x,2.9,-150+3.11*end,.21,1.16,.21,slate);
   for(let k=0;k<4;k++)post(x,3.52+.185*k,-150+3.11*end,.264,.185,.225,k%2?cream:rust,.01)
  }
 }
 const top=new T.Group(),roof=group(world);
 const slab=(x,y,z,w,h,d,c)=>{
  const m=env.mesh(top,new T.BoxGeometry(w,h,d),c,.019);m.position.set(x,y,z);return m
 };
 slab(37,5.18,-150,4.54,.59,5.99,0x8a7664);
 slab(37,5.54,-150,4.55,.19,6.08,0xdcca99);
 for(const end of [-1,1]){
  for(let j=-4;j<=4;j++){
   const a=j*.237;
   // A pale ring of dressed keystones rises above the dark masonry.
   slab(37+2.25*sin(a),3.015+2.25*cos(a),-150+end*3.13,.54,.745,.35,
    j===0?0xffdfa1:j%2?0xd9bc92:0xe3caa4).rotation.z=-a
  }
  for(const d of [-1,1]){
   const side=37+d*2.14;
   slab(side,3.61,-150+end*3.08,.63,1.27,.24,0xb4a18b);
   slab(side,4.1,-150+end*3.16,.72,.21,.44,0xffdfa1)
  }
  for(let j=-1;j<=1;j++)slab(37+j*1.86,6.01,-150+end*2.81,.14,.96,.14,pine);
  slab(37,6.31,-150+end*2.81,4.3,.16,.16,honey)
 }
 batch(top,roof);
 moving.push(()=>{
  const p=indoors()?farmSites[life.room]:player;
  const nearby=Math.abs(p.x-37)<4.41&&Math.abs(p.z+150)<5;
  const cameraOver=Math.abs(camera.position.x-37)<3.2&&Math.abs(camera.position.z+150)<3.8;
  roof.visible=!(nearby||cameraOver)
 });
 // Split logs, a red shutter and a white antler crest identify
 // the forester's shelter even after sunset.
 const hx=-49,hz=-129,hy=land(hx,hz),front=hz+2.9;
 post(hx,hy+1.44,hz,7.2,3.55,5.8,0xc4894b);
 for(let j=0;j<11;j++)post(hx,hy+.125+j*.29,front,7.31,.28,.16,j%2?0x9d5b37:0xb37642,.017);
 for(const side of [-1,1]){
  post(hx+side*3.46,hy+1.48,front+.06,.28,3.36,.31,pine);
  const x=hx+side*2.14;
  post(x,hy+1.68,front+.135,1.42,1.41,.18,0x754132);
  post(x,hy+1.68,front+.24,1.16,1.16,.09,0xffcf75);
  post(x,hy+1.68,front+.29,.077,1.16,.09,pine,.011);
  post(x,hy+1.68,front+.29,1.16,.077,.09,pine,.011);
  for(const k of [-1,1])post(x+k*.86,hy+1.68,front+.22,.36,1.43,.117,rust);
  post(hx+1.95*side,hy+3.82,hz,4.59,.27,7.4,0x475760).rotation.z=-.383*side;
  for(let i=0;i<7;i++)post(hx+1.95*side,hy+3.98,hz-3.54+1.18*i,4.56,.096,.11,0x61717a,.009).rotation.z=-.383*side;
  post(hx+1.95*side,hy+3.8,front+.86,4.61,.23,.22,cream).rotation.z=-.383*side
 }
 for(let j=0;j<6;j++)post(hx,hy+3.32+j*.236,hz,Math.max(.25,6.45-j*1.06),.29,5.78,j%2?honey:0xb37642,.014);
 post(hx,hy+1.18,front+.11,1.54,2.4,.2,pine);
 post(hx,hy+1.15,front+.24,1.26,2.34,.14,0x477568);
 for(const h of [.29,1.84])post(hx,hy+h,front+.34,1.28,.17,.074,0x34534c,.009);
 post(hx+.44,hy+1.19,front+.35,.13,.13,.13,cream,.009);
 post(hx,hy+3.05,front+.29,.84,.95,.21,pine);
 for(const d of [-1,1]){
  const a=V(hx+.72*d,hy+3.26,front+.45);
  bar(V(hx,hy+2.86,front+.45),a,.104,cream);
  for(const t of [.32,.7])bar(V(hx+.72*d*t,hy+2.86+.4*t,front+.45),V(hx+d*(.72*t+.09),hy+3.32+.4*t,front+.45),.077,cream)
 }
 post(-51,hy+4.31,hz-.8,.73,2.15,.79,0xb05c47);post(-51,hy+5.4,hz-.8,.92,.21,.96,pine);
 solid(hx,hz,7.38,6.27,0,4.67);
 contact(hx,hz,5.1,4.46);
 for(let i=0;i<4;i++){
  const x=-52+i*.325;
  for(let j=0;j<4-i%2;j++){
   const log=post(x,hy+.14+j*.26,front+.51,.27,.26,.78,i%2?pine:honey,.018);
   log.rotation.z=i*.4;
   post(x,hy+.14+j*.26,front+.916,.19,.19,.02,cream,.007).rotation.z=i*.4
  }
 }
 solid(-51.5,front+.51,1.29,.84,0,1.1);
 // Hand-placed evergreen clusters leave enough space between trunks to
 // break an enemy's sightline, then rejoin either of the other approaches.
 const woods=[[-43,-112],[-47,-117],[-46,-120],[-40,-119],[-39,-124],[-35,-126],
  [-52,-135],[-45,-136],[-43,-140],[-33,-139],[-31,-143],[-49,-144],[-34,-154],
  [-38,-162],[-47,-160],[-46,-167],[-31,-165],[-28,-170],[-52,-169],[-39,-176],
  [-19,-137],[-19,-157],[-11,-164],[20,-168],[29,-164],[43,-164],
  [18,-120],[24,-128],[49,-139],[42,-121],[28,-116],[51,-110],[-3,-110]];
 for(const [x,z] of woods){
  addTree(x,z,rr(.88,1.33),x< -17?'pine':one(['oak','poplar']));
  if(x< -17)addTree(x-1.94,z-1.19,rr(.73,1.08),'pine');
  flora.bush(x+.71,z+.33,rr(.68,1.12))
 }
 for(const x of [-53,-30,-23,19,26,49]){
  for(let i=0;i<3;i++)flora.bush(x+i*1.37,-141.2+.21*sin(x+i),rr(.8,1.4));
 }
 for(const x of [-39,-35,-46,-16,19,41,-58,55])for(const z of [-108,-156,-173]){
  const px=x+rr(-2,2),pz=z+rr(-2,2);
  if(pathDist(px,pz)>.93)flora.bush(px,pz,rr(.86,1.49))
 }
 for(const [x,z,w] of [[-34,-133,3.9],[-26,-130,4.9],[-45,-155,3.1],[25,-121,2.8],[25,-166,3]]){
  const y=land(x,z),g=new T.DodecahedronGeometry(1,0);
  g.scale(w/2,2.22,1.51);
  const m=env.mesh(stage,g,0xb5ae8d,.033);m.position.set(x,y-.23,z);
  solid(x,z,w*.79,2.08,0,1.68);contact(x,z,w*.8,1.72)
 }
 // Closed tree wall across the rear horizon and angled forest to either
 // side. All collision-free scenery is located outside the walkable world.
 for(const side of [-1,1])for(let i=0;i<58;i++){
  const x=i<40?rr(67,77)*side:(i-40)*3.91*side,z=i<40?-73-i*4.1:rr(-243,-231);
  const y=land(x,z),r=rr(2.71,4.61),h=rr(6,11);
  post(x,y+h*.31,z,.71,h*.94,.71,pine,0);
  const m=env.mesh(stage,new T.SphereGeometry(1,7,5).scale(r,h*.69,r),one([0x729c39,0x3f7844,0x60904c,0x81a82e]),0);
  m.position.set(x,y+h*.88,z)
 }
 seed=old
}
