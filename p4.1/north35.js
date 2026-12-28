// The north pass has its own stand-alone metre grid. North is -Z.
const routeNorth35=x=>x< -20?'west':x>36?'drain':'road';
const inDrain35=(x,z)=>Math.abs(x-59)<1.88&&Math.abs(z+90)<11.4;
const underArch35=(x,z)=>Math.abs(x-59)<2.24&&Math.abs(z+93)<3.6;
let drainTip35=false;
function holdDrain35(){
 const {x,z}=player,close=Math.abs(x-59)<3.8&&Math.abs(z+93)<10;
 if(!close){drainTip35=false;return}
 if(underArch35(x,z)){
  if(!params.crouch){params.crouch=true;updateToggles()}
 }else if(!params.crouch&&!drainTip35&&!locked()){
  drainTip35=true;say('浅水会浸湿衣服。',2)
 }
}
function sweepNorth35(t){
 const a=.89*sin(t*TAU*3)-.36;
 return [16+22*sin(a),-106+22*cos(a)]
}
function litNorth35(x,z){
 if(z< -107||z> -77||Math.abs(x-13)>26)return false;
 const h=hourOfDay();if(h>5.7&&h<19.45)return false;
 const [u,v]=sweepNorth35(life.time);
 return sq(x-u)+sq(z-v)<sq(3.25)&&segmentObstruction(V(16,land(16,-106)+7,-106),V(x,floorAt(x,z)+1.2,z))>=1
}
const westTrail35=ridgeRoads41.west,mainTrail35=ridgeRoads41.road;
// An abandoned field line crosses the return road, with loose coils by
// the snag. Keep it on the terrain, not on the player's screen. The paint
// must not consume the seeded foliage sequence or create cover.
function lineToRelay415(){
 const stroke=(points,width,c)=>{
  pen.beginPath();pen.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)pen.lineTo(...points[i]);
  pen.lineWidth=width;pen.strokeStyle=c;pen.stroke()
 };
 const wire=(points)=>{
  stroke(points,.34,'#7d49294d');
  stroke(points,.205,'#3f392e');
  stroke(points,.07,'#918362')
 };
 pen.save();pen.lineCap='round';pen.lineJoin='round';
 const run=[[-.7,-167.8],[-.7,-165.2],[.41,-162.66],[.57,-161.8],[.29,-160.2],[.04,-158.8],
  [-.28,-158],[-.47,-156.2],[.2,-155],[1.04,-154.4],[1.44,-153.9],[1.43,-153.41],[1.02,-153.06],
  [.38,-153.15],[.05,-153.56],[.05,-154.25],[.49,-154.65],[1.45,-154.55],[2.82,-153.65],[3.3,-152.68]];
 const tail=[[3.5,-151.6],[3.67,-150.86],[3.14,-150.31],[.23,-148.73],[-.75,-147.36],[-1.64,-145.5],
  [-2.01,-143.57],[-1.6,-141.5],[-1.67,-139.18],[-2.52,-136.11],[-2.38,-134.2],[-2.89,-133.39]];
 // Scuffed drag marks in the steep grass, a heel pattern turning towards
 // the operator. These are old prints, not a breadcrumb or a compass.
 for(let i=0;i<19;i++){
  const f=i/18,z=-149.8+14.7*f,x=3.1-5.86*Math.sqrt(f)+.19*cos(i*PI);
  pen.save();pen.translate(x,z);pen.rotate((i<5?.57:.21)+cos(i*4)*.13);
  pen.fillStyle=i%3===0?'#6d472966':'#774b2c4f';
  pen.fillRect(-.16,-.23,.32,.29);pen.fillRect(-.14,.15,.28,.14);pen.restore()
 }
 wire(run);wire(tail);
 for(const [x,z,s] of [[3.3,-152.68,1],[3.5,-151.6,-1]]){
  stroke([[x,z],[x+.09*s,z+.27*s]],.105,'#c57735');
  stroke([[x,z],[x-.23*s,z+.23*s]],.078,'#dda851')
 }
 // Scraps of the same signal cloth tied to the radio. The long strip is
 // caught under a loose loop and lies flat across the track.
 for(const [x,z,a,k] of [[1.36,-153.8,.25,1],[-1.68,-144.66,-.36,.64],[-2.53,-135.04,.52,.51]]){
  pen.save();pen.translate(x,z);pen.rotate(a);pen.scale(k,k);
  pen.beginPath();pen.moveTo(-.39,-.42);pen.lineTo(.28,-.56);pen.lineTo(.7,.86);
  pen.lineTo(.82,2.18);pen.lineTo(.26,1.81);pen.lineTo(-.45,2.36);pen.lineTo(-.33,.64);pen.closePath();
  pen.fillStyle='#2687a2';pen.fill();pen.strokeStyle='#584632';pen.lineWidth=.095;pen.stroke();
  stroke([[-.16,-.3],[-.055,.7],[-.16,1.85]],.23,'#ffe5a5');
  stroke([[-.42,.33],[.5,.15]],.16,'#443a2d');pen.restore()
 }
 pen.restore()
}
function buildRidge41(){
 const old=seed;seed=4101227;
 const post=fieldBox, bark=0x75442f,moss=0x708449,pine=0x935431,honey=0xd9974d,slate=0x455365,
   cream=0xffebbf,rust=0xc75137,blue=0x286f97,teal=0x279599,steel=0x485a61;
 function beam(x,y,z,a,b,c,w,d,color,ink=.012){
  const v=V(a-x,b-y,c-z),m=post((x+a)/2,(y+b)/2,(z+c)/2,w,v.length(),d,color,ink);
  m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m
 }
 // Paint lanes in terrain space so their widths read the same on slopes.
 paths.length=0;
 pen.fillStyle='#a1bb45';pen.fillRect(-104,-272,210,355);
 for(let i=0;i<8800;i++){
  const x=rr(-101,101),z=rr(-214,-9);
  spot(x,z,rr(.23,4.7),rr(.1,2.2),one(['#ccdc4588','#92ad3f55','#67983f60','#dee64752','#7baf3e62']),rr(-.45,.45))
 }
 for(let i=0;i<1100;i++){
  spot(rr(-93,-24),rr(-168,-27),rr(.74,4.7),rr(.7,3.2),one(['#3e7c363c','#60974737','#6f9c323c']))
 }
 function road(pts,w,surface,tracks=false){
  let p=route(w,...pts).getSpacedPoints(Math.ceil(pts.length*32));
  pen.lineCap=pen.lineJoin='round';
  for(const [width,c] of [[w+.66,'#c3b653'],[w,surface]]){
   pen.strokeStyle=c;pen.lineWidth=width;pen.beginPath();for(const q of p)pen.lineTo(q.x,q.z);pen.stroke()
  }
  for(let i=0;i<p.length-1;i++){
   const {x,z}=p[i],v=p[i+1],a=Math.atan2(v.z-z,v.x-x);
   for(let n=0;n<7;n++){
    const d=rr(-.54,.54)*w;
    spot(x-sin(a)*d,z+cos(a)*d,rr(.12,.7),rr(.052,.25),one(['#fff4b766','#9b5c3525','#ffdb965e','#fac7514b']),a+.22)
   }
   if(tracks)for(const side of [-1,1]){
    const d=1.19*side+.05*sin(i*.14);
    spot(x-sin(a)*d,z+cos(a)*d,.57,.145,'#9b573221',a)
   }
   if(i%4===0){
    const off=(rand()>.5?1:-1)*(w*.5+rr(.13,1)),px=x-sin(a)*off,pz=z+cos(a)*off;
    if(i%12===0)flora.flowers(px,pz,rr(.5,.88),i%3);
    else pebble(px,land(px,pz)-.043,pz,rr(.076,.193),one(stones))
   }
  }
 }
 for(const r of ridgeLinks41)road(r,1.82,'#cfa854');
 road(westTrail35,2.96,'#dd9d56');
 road(ridgeRoads41.drain.slice(0,7),2.43,'#dfad69');
 road(ridgeRoads41.drain.slice(7),2.73,'#dfae6c');
 road(mainTrail35,5.56,'#e7a45b',true);
 spot(59,-90,3.1,13.75,'#beaa68');spot(59,-90,2.12,12.1,'#739578');
 spot(goal41.x,goal41.z,8,6,'#d9a657');
 lineToRelay415();
 // Paint the actual collection area onto the terrain, between the two
 // posts. No meshes, collision, new randomness or screen-space overlays.
 const paintRing=(radius,start,end,colour,width)=>{
  pen.beginPath();pen.arc(goal41.x,goal41.z,radius,start,end);
  pen.strokeStyle=colour;pen.lineWidth=width;pen.stroke()
 };
 pen.save();
 const rim=rendezvousRadius415-.16;
 for(let k=0;k<16;k++){
  const from=k*TAU/16+.022,to=(k+1)*TAU/16-.022;
  paintRing(rim,from,to,'#85582c',.42);
  paintRing(rim,from,to,k%2?'#237595':'#fff5cf',.30)
 }
 // A pair of crossed canvas strips at the handoff point.
 pen.translate(goal41.x,goal41.z);pen.rotate(PI/4);
 for(let k=0;k<2;k++){
  pen.fillStyle='#245d76';pen.fillRect(-1.44,-.29,2.88,.58);
  pen.fillStyle='#ffefbb';pen.fillRect(-1.32,-.16,2.64,.32);
  pen.rotate(PI/2)
 }
 pen.restore();
 // Hard cover can be recognised by its dark base stripe. Lighter sandbags
 // are low cover. Their physical top and the actual rounded mesh coincide.
 function sand(x,z,w,h=1.21){
  const count=Math.ceil(w/1.18),bw=w/count,bh=h/3;
  for(let row=0;row<3;row++){
   for(let i=0;i<count+(row%2);i++){
    const half=row%2&&(i===0||i===count),width=half?bw*.5:bw;
    const px=x-w/2+(half?(i?w-bw*.25:bw*.25):bw*(i+(row%2?0:.5)));
    const g=new T.SphereGeometry(1,8,6),p=g.attributes.position;
    const round=a=>Math.sign(a)*Math.pow(Math.abs(a),.58);
    for(let j=0;j<p.count;j++)p.setXYZ(j,.546*width*round(p.getX(j)),bh*.56*round(p.getY(j)),.48*round(p.getZ(j)));
    g.computeVertexNormals();
    const sack=env.mesh(stage,g,one([0xe5c283,0xdab67b,0xe1bf8b,0xedcc90]),.014);
    sack.position.set(px,land(px,z)+bh*(row+.46),z+rr(-.03,.03));sack.rotation.y=rr(-.07,.07)
   }
  }
  // Timber backing closes the small triangular seams between offset sacks.
  // Follow the grade in independent strips and leave the rounded rims visible.
  for(let i=0;i<w*2;i++){
   const px=x-w/2+.25+i*.5;
   post(px,land(px,z)+h*.434,z,.503,h*.975,.33,0xb28a53,0)
  }
  solid(x,z,w,1,0,h);contact(x,z,w*.7,.92)
 }
 for(const [x,z,w] of ridgeBags41)sand(x,z,w,x===14?1.02:1.21);
 function paling(left,right){
  const count=Math.ceil((right-left)/3.65),s=(right-left)/count,z=-93;
  for(let i=0;i<=count;i++){
   const x=left+i*s,y=land(x,z);
   post(x,y+1.28,z,.29,3.36,.33,bark,.016);
   post(x,y+2.96,z,.33,.13,.38,honey,.011);
   if(i===count)break;
   const h=land(x+s,z);
   for(let k=0;k<5;k++){
    const u=x+s*(k+.5)/5,hi=rr(2.14,2.32),base=land(u,z);
    post(u,base+hi/2-.22,z,s*.202,hi+.44,.18,one([0x9a653e,0xaa6a42,0xaf734e,0xac7046]),.011)
   }
   for(const v of [.55,1.7])beam(x,y+v,z+.15,x+s,h+v,z+.15,.14,.12,pine);
   for(const k of [-1,1])beam(x,y+2.56+.18*k,z,x+s,h+2.56-.18*k,z,.047,.052,steel,0);
   solid(x+s*.5,z,s+.01,.33,0,2.23);
   if(i%3===0)flora.bush(x+.77,z+.94,rr(.5,.89));
  }
 }
 for(const [l,r] of ridgeFence41)paling(l,r);
 // Silhouettes vary by route. West is log stacks and a pine shelter,
 // centre is plaster and red oxide, east is limestone and teal sluices.
 // Timbers left for the broken field line. The sign marks the western
 // end, and the canvas wraps only the last few boards. Keep a flat,
 // walkable shoulder on both long faces. No visual-only collision box.
 function lineStock415(x,z,w,d){
  const high=Math.max(...[-1,1].flatMap(s=>[-1,1].map(t=>land(x+s*w*.5,z+t*d*.5))));
  const top=high+2.19,base=high-.65;
  post(x,base+(top-base)*.5,z,w-.045,top-base-.05,d-.06,0x784630,.013);
  const tones=[0xb67942,0xd3914d,0xba7641,0xd49758,0xb97744,0xb5733e,0xcf8b4d,0xb77140];
  for(let i=0;i<8;i++){
   const by=top-.18-.324*i;
   post(x,by,z,w-.015,.304,d-.02,tones[i],.009);
   for(const s of [-1,1])for(let j=0;j<3;j++){
    const ex=x+s*(w*.5-.01),ez=z+d*(j-1)*.32;
    post(ex,by,ez,.022,.27,d*.292,i%3===j?0xe6ac6a:0xd69a57,.006)
   }
  }
  // A folded rain sheet, bound with two straps and buckles.
  post(x+.38,top-.034,z,w-.78,.069,d,0x558a81,.009);
  for(const s of [-1,1]){
   const sz=z+s*d*.5;
   post(x+.38,top-.26,sz,w-.78,.53,.047,0x57877f,.009);
   post(x+.38,top-.46,sz+.025*s,w-.81,.047,.025,0x9bb49a,.004);
   for(const k of [-1,1]){
    const px=x+w*k*.334;
    post(px,top-1.18,sz+.04*s,.102,2.37,.055,steel,.006);
    post(px,top-.63,sz+.073*s,.143,.159,.035,0xdab47b,.005);
    post(px,top-.63,sz+.095*s,.076,.067,.018,0x5e5141,0)
   }
  }
  for(const k of [-1,1])post(x+w*k*.334,top,z,.108,.042,d+.14,steel,.005);
  contact(x,z,w*.68,d*.78);
  solid(x,z,w,d,0,top-land(x,z)+.02);blocks.at(-1).lid415=true
 }
 function structure(x,z,w,d,tag){
  if(tag==='lineStock')return lineStock415(x,z,w,d);
  const y=land(x,z),wood=x< -18,canal=x>34,booth=x===16&&z===-106;
  const kind=booth?'booth':w===3?'wall':d>=6.95?'house':wood?'logs':canal?'stone':'crate';
  const h={wall:3.12,booth:4.5,house:4.4,logs:2.69,stone:2.8,crate:2.89}[kind];
  const roof=wood?0x87513d:canal?0x477982:0xb84830;
  const wallCol=wood?0xc58e58:canal?0xd7c89c:0xf4d8a4;
  let low=y-.7,high=y;
  for(let a of [-.5,.5])for(let b of [-.5,.5]){
   const v=land(x+w*a,z+d*b);
   low=Math.min(low,v-.38);high=Math.max(high,v)
  }
  const top=high+h;
  post(x,(top+low)/2,z,w,top-low,d,kind==='logs'?0x835538:kind==='crate'?0xb8814b:wallCol,.035);
  post(x,(low+high+.64)*.5,z,w+.036,high+.64-low,d+.04,wood?bark:0xa88d70,.012);
  if(kind==='house'||booth){
   const ridgeH=booth?.7:1.38,lean=Math.atan2(ridgeH,d*.5+.28);
   for(const side of [-1,1]){
    const fz=z+side*(d/2+.065);
    post(x,top+ridgeH*.5,z+side*(d*.25+.13),w+.58,.31,Math.hypot(d*.5+.28,ridgeH),roof,.022).rotation.x=side*lean;
    post(x,top-.26,fz,w,.27,.14,pine,.014);
    const sections=Math.max(1,Math.floor(w/2.7));
    for(let j=0;j<sections;j++){
     const px=x+w*((j+.5)/sections-.5),pw=Math.min(1.82,w/sections*.64);
     post(px,top-1.68,fz,pw+.18,1.43,.12,wood?pine:slate,.012);
     post(px,top-1.67,fz+side*.08,pw,1.21,.058,0x486064,.005);
     post(px,top-1.67,fz+side*.126,.103,1.27,.055,cream,.005);
     post(px,top-2.37,fz,pw+.42,.14,.42,wood?honey:cream,.015);
     if(!booth)for(const s of [-1,1])post(px+s*(pw*.5+.225),top-1.67,fz,.31,1.34,.153,wood?rust:canal?teal:moss,.01)
    }
    for(const k of [-1,1])post(x+k*(w*.5-.13),(high+top)*.5,fz,.24,h+.03,.17,wood?pine:cream,.013);
    // Solid gable and eave, also readable from the cross alleys.
    const ex=x+side*(w*.5+.016);
    for(let j=0;j<6;j++)post(ex,top+(j+.5)*ridgeH/6,z,.09,ridgeH/6+.01,d*(1-j/6),wallCol,0);
    post(ex,top-1.67,z,.11,1.49,Math.min(1.8,d*.6),slate,.015);
    post(ex+side*.084,top-1.67,z,.065,1.52,.14,cream,.009);
    if(!booth){
     post(ex+side*.055,top-2.43,z,.26,.16,2.31,honey,.012);
     for(let k of [-1,1]){
      post(ex+side*.04,top-1.67,z+k*1.1,.12,1.53,.33,wood?rust:canal?teal:moss,.01);
      for(let r=0;r<4;r++)post(ex+side*.012,high+.83+r*.37,z+k*(d*.5-.3),.124,.32,r%2?.51:.73,wood?pine:0xc99e75,.009);
     }
    }
   }
   post(x,top+ridgeH+.1,z,w+.76,.22,.41,roof,.012);
   if(!booth)post(x+w*.23,top+.87,z-d*.18,.87,2.65,.78,0xad7754,.015);
   if((x===-28&&z===-136)||(x===52&&z===-133)){
    signalRoofs413.push({x:x+(x<0?-.16:.36)*w,y:top+ridgeH+.2,z,wing:x<0?'road':'drain'})
   }
   solid(x,z,w,d,0,top+ridgeH-y);
  }else{
   if(kind==='logs'){
    for(let j=0;j<=Math.floor(w/.68)-1;j++){
     const step=w/Math.floor(w/.68),px=x+(j+.5)*step-w/2;
     for(let k=0;k<4;k++)for(let end of [-1,1]){
      const g=new T.CylinderGeometry(step*.455,step*.46,.13,8);
      let m=env.mesh(stage,g,one([0xddaa6a,0xd69a4f,0xe8bd85]),.024);
      m.position.set(px,top-.32-k*.655,z+end*d*.5);m.rotation.x=PI/2
     }
    }
    for(const s of [-.31,.31])post(x+w*s,(high+top)/2,z,.17,h+.09,d+.2,steel,.01)
   }else if(kind==='crate'){
    for(let side of [-1,1]){
     const ex=x+side*(w*.5+.025);
     if(side===1)for(let j=1;j<6;j++)post(x,high+h*j/6,z,w+.07,.036,d+.034,0x945831,0);
     for(const k of [-1,1]){
      post(ex,(top+high)*.5,z+k*d*.44,.14,h,.21,bark,.012);
      post(ex,high+(k>0?h-.19:.29),z,.168,.18,d*.91,honey,.012)
     }
     beam(ex,high+.27,z-d*.42,ex,top-.21,z+d*.42,.143,.18,honey);
     for(let k of [-.44,0,.44])post(x+w*k,(top+high)*.5,z+side*d*.5,.26,h,.14,bark,.012);
     for(let k of [-1,1])beam(x,high+.3,z+side*(d/2+.08),x+w*.44*k,top-.23,z+side*(d/2+.08),.21,.1,honey)
    }
   }else{
    for(const r of [.25,.5,.75])post(x,high+r*h,z,w+.054,.055,d+.045,0xa67e4e,0)
   }
   post(x,top+.058,z,w+.12,.16,d+.12,kind==='wall'?rust:kind==='logs'?pine:kind==='crate'?honey:0xe7c298,.017);
   solid(x,z,w,d,0,top+.14-y);
   // The lid is flat. Its painted upper face is at top + .138. Only the
   // rear camera boom may pass above this lid with a closer clearance.
   if(kind==='crate')blocks.at(-1).lid415=true
  }
  contact(x,z,w*.67,d*.72)
 }
 ridgeBlock41.forEach(a=>structure(...a));
 // The arch stays visible. Camera clearance is resolved on its solid triangles.
 const bed=waterBed41,xWater=59;
 const water=new T.Mesh(new T.PlaneGeometry(3.76,22.8).rotateX(-PI/2),
  new T.MeshLambertMaterial({color:0x57bbc5,emissive:0x09333a,transparent:true,opacity:.87,depthWrite:false}));
 scene.add(water);water.position.set(xWater,bed+.136,-90);
 for(let i=0;i<48;i++){
  const x=xWater+rr(-1.78,1.78),z=rr(-101,-79),s=rr(.06,.26);
  post(x,bed+.15,z,s*1.7,.017,.058,one([0x97d2b6,0x8ad6d9,0xdfffec]),0).userData.ripple412=true
 }
 for(const side of [-1,1]){
  for(let i=0;i<34;i++){
   const x=59+side*rr(1.96,2.21),z=rr(-101.1,-78.8);
   if(Math.abs(z+93)<3.8)continue;
   for(const j of [-1,0,1])post(x,land(x,z)+.26,z,.05,rr(.48,.99),.06,one([0x819631,0x92ae42,0x548343]),0).rotation.z=j*.28
  }
  const x=59+side*3;
  for(let i=0;i<4;i++)for(let row=0;row<8;row++){
   const block=stoneBlock(x,bed+.21+row*.481,-95.25+i*1.5,2,.51,1.54,0);
   block.userData.intact415=true
  }
  solid(x,-93,2,6,0,3.81);
  for(const end of [-1,1])for(let k=0;k<6;k++){
   const marker=post(x,bed+1.2+.23*k,-93+end*3.14,.32,.23,.26,k%2?teal:cream,.009);
   marker.userData.intact415=true
  }
 }
 const top=new T.Group(),roof=group(world);
 function slab(x,y,z,w,h,d,c){
  const m=env.mesh(top,new T.BoxGeometry(w,h,d),c,.018);m.position.set(x,y,z);m.userData.intact415=true;return m
 }
 slab(59,bed+2.94,-93,4.21,.64,6,0x8c806e);
 slab(59,bed+3.57,-93,4.26,.65,6.04,0xcfb692);
 for(const s of [-1,1]){
  for(let j=-4;j<=4;j++){
   const a=j*.246;
   slab(59+2.22*sin(a),bed+.76+2.22*cos(a),-93+s*3.13,.56,.69,.32,j?0xe1cc9f:0xffdda0).rotation.z=-a
  }
  for(let i=-1;i<=1;i++)slab(59+i*1.9,bed+4.32,-93+s*2.81,.12,1,.12,bark);
  slab(59,bed+4.66,-93+s*2.81,4.28,.15,.16,honey)
 }
 batch(top,roof);
 roof.updateMatrixWorld(true);
 roof412=roof.children.filter(m=>m.isMesh&&!m.userData.ink);
 for(const m of roof412)m.userData.cover412='bridge';
 // Semaphore arm stays off the road volume, so a lowered arm is never an
 // invisible collision or bullet shield. Motion, not just colour, signals shift.
 const arm=group(scene,7.77,land(7.77,-93)+3.16,-92.61);
 for(let i=0;i<9;i++){
  const p=new T.Mesh(new T.BoxGeometry(.571,.32,.17),new T.MeshLambertMaterial({color:i%2?cream:rust}));
  p.position.x=.57*(i+.5);arm.add(p)
 }
 const lamp=new T.Mesh(new T.SphereGeometry(.44,10,8),new T.MeshBasicMaterial({color:0xff5633}));
 lamp.position.set(7.77,land(7.77,-93)+4.13,-92.64);scene.add(lamp);
 for(let x of [7.77,13.2]){
  let y=land(x,-93);
  for(let j=0;j<10;j++)post(x,y+.19+.379*j,-93,.38,.38,.4,j%2?rust:cream,.018)
 }
 moving.push((t,dt)=>{
  const open=typeof shift41==='function'&&shift41();
  lamp.material.color.setHex(open?0x28ee91:0xff5934);
  arm.rotation.z=mix(arm.rotation.z,open?1.39:.035,1-Math.exp(-3.8*dt));
 });
 // The north marker can be recognised from every final route; the centre
 // stays free for the physical rendezvous trigger.
 for(let s of [-1,1]){
  const x=-34+s*4.3,z=-172.5,y=land(x,z),h=s<0?10:6;
  post(x,y+h/2,z,.21,h+.32,.21,bark);
  disc(x,z,.14,h);
  for(let j=0;j<3;j++)post(x,y+1+j*.5,z,.26,.5,.26,j%2?cream:blue,.013);
  const f=group(scene,x,y+h-.14,z);
  for(let j=0;j<3;j++){
   const part=new T.Mesh(new T.BoxGeometry(4,.67,.063),new T.MeshLambertMaterial({color:[blue,cream,0x208ccc][j]}));
   part.position.set(-2*s,-.333-j*.665,0);f.add(part);
  }
  moving.push(t=>{f.rotation.y=.1+.19*sin(t*1.74+s);f.rotation.z=.04*sin(t*3.15+s)});
  sand(-34+s*8.2,-173,5.85,1.15)
 }
 // Dry lip on the inside of the culvert exit: at the shelf a standing rabbit
 // can be fired on, while the sill stops a line to its crouched chest.
 for(let i=0;i<5;i++){
  const z=-102.62+i*1.43;
  const top=i<2?4.04:4.81,foot=land(61.55,z)-.14;
  post(61.55,(top+foot)*.5,z,1.1,top-foot,1.449,0xbd9e77,.018);
  post(61.55,top,z,1.14,.1,1.45,0xe0c589,.009);
  solid(61.55,z,1.1,1.45,0,top+.05-land(61.55,z))
 }
 // Rest the other side of the pennants. Keep the path to the flag open.
 for(const [x,z] of [[-46,-178.8],[-19,-174.5],[-45,-165.8]]){
  const y=land(x,z);
  for(const s of [-1,1]){
   post(x+s*1.75,y+2.15,z,4.34,.13,6.24,0x8b9854,.021).rotation.z=-s*.59;
   post(x+s*3.46,y+.45,z,.14,1.7,6,0x737e42);
   post(x+s*1.89,y+1.88,z+3,3.1,2.23,.14,0x9daa61,.01);
   post(x+s*.45,y+1.18,z+3.15,.17,2.53,.13,bark)
  }
  post(x,y+1.1,z+3.05,.85,2.26,.12,0x4c543b);
  post(x,y+2.51,z+3.07,2.8,.48,.14,blue);
  post(x,y+3.33,z, .18,.15,6.8,bark);
  post(x,y+1.26,z-3,6.51,2.8,.14,0x788542);
  solid(x,z,7,6.2,0,3.33);contact(x,z,4.6,4.1)
 }
 // Direction boards live on verge posts. The canvas lettering has no HUD or
 // save dependency. Solid posts and boards use the normal static world batch.
 function board(x,z,rows,stockSign=false){
  const y=land(x,z);
  post(x,y+1.59,z,.24,3.71,.24,bark,.021);disc(x,z,.14,3.44);
  if(stockSign)blocks.at(-1).stockSign415=true;
  contact(x,z,.75,.59);
  rows.forEach(([title,c],i)=>{
   const yy=y+3.01-i*.805;
   post(x,yy,z+.13,3.58,.763,.164,0x744531,.022);
   for(const k of [-1,1]){
    post(x+k*1.4,yy,z+.039,.14,.746,.06,pine,.006);
    for(const l of [-1,1])post(x+k*1.4,yy+l*.24,z+.004,.067,.067,.04,steel,0)
   }
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=100;
   const ink=canvas.getContext('2d');ink.fillStyle=c;ink.fillRect(0,0,512,100);
   ink.fillStyle='#fff4cf';ink.font='bold 66px Microsoft YaHei, sans-serif';ink.textAlign='center';ink.textBaseline='middle';
   ink.fillText(title,256,54);
   for(const a of [18,494]){ink.beginPath();ink.arc(a,50,5,0,TAU);ink.fill()}
   const tex=new T.CanvasTexture(canvas);
   const p=new T.Mesh(new T.PlaneGeometry(3.46,.67),new T.MeshBasicMaterial({map:tex}));
   p.position.set(x,yy,z+.218);scene.add(p)
  })
 }
 board(1.25,-30.9,[['↑  北 坡','#98432c'],['←  杉 林','#446337'],['东 沟  →','#26627a']]);
 board(-55.8,-42,[['↑  西 口','#446337']]);
 board(54.9,-66,[['低 涵 洞','#256579']]);
 board(-6.4,-141,[['↖  西 旗','#245f8b']],true);
 board(34,-144,[['←  西 旗','#245f8b']]);
 // A railway-style marker over the checkpoint stays legible over the bend.
 const towerY=land(16,-106)+4.7;
 for(let s of [-1,1]){
  post(16+s*.86,towerY+1.22,-106,.18,3.24,.18,steel,.014);
  for(let n=0;n<3;n++)post(16+s*.86,towerY+.44+n*.46,-106,.21,.415,.21,n===1?cream:rust,.011)
 }
 post(16,towerY+2.59,-106,2.88,.27,1.84,slate);
 const lampBase=group(scene,16,towerY+3.19,-106);
 const shell=new T.Mesh(new T.CylinderGeometry(.66,.48,1.17,12),new T.MeshLambertMaterial({color:slate}));
 shell.rotation.x=PI/2;lampBase.add(shell);
 const face=new T.Mesh(new T.CircleGeometry(.58,12),new T.MeshBasicMaterial({color:0xffe690}));
 face.position.z=.6;lampBase.add(face);
 moving.push(()=>{let [x,z]=sweepNorth35(life.time);lampBase.lookAt(x,land(x,z),z)});
 // Group trees on the flanks and behind hard cover. Keep the benchmark and
 // patrol corridors clear, including the route exits on both sides of the wire.
 const nearWay=(x,z)=>pathDist(x,z)<1.82||blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.sqrt(sq(b.w)+sq(b.d))+b.r+1.9);
 const forest=[[-81,-53,13,9],[-77,-82,18,10],[-72,-114,17,9],[-88,-143,18,19],[-64,-152,12,11],
 [-30,-39,11,5],[-44,-74,10,6],[-24,-97,8,6],[-24,-128,13,8],[-61,-67,3,3],[-47,-144,6,5],
 [38,-70,8,6],[78,-59,14,9],[83,-95,10,9],[83,-146,16,11],[27,-164,8,7],[6,-138,11,6],[62,-169,15,12]];
 for(let [cx,cz,r,count] of forest){
  let n=0;
  for(let attempt=0;attempt<3*count&&n<count;attempt++){
   const x=cx+rr(-r,r),z=cz+rr(-r,r);
   if(Math.abs(x)>93||Math.abs(z+93)<3||nearWay(x,z))continue;
   if(x>-64&&x< -29&&z< -89&&z> -113||x> -63&&x< -47&&z> -90&&z< -62)continue;
   if(x> -15&&x<27&&z> -121&&z< -46||x>52&&x<77&&z< -75&&z> -126)continue;
   n++;
   addTree(x,z,rr(.74,1.38),x< -16?'pine':one(['oak','poplar','oak']));
   if(rand()>.3)flora.bush(x+rr(-1,1),z+rr(-1,1),rr(.65,1.28))
  }
 }
 // Safe skyline, beyond the movement bounds.
 for(let i=0;i<140;i++){
  const x=i<98?rr(97,102)*(i%2?1:-1):rr(-96,96),z=i<98?rr(-218,-18):rr(-225,-201);
  const y=land(x,z),r=rr(2.65,5.1),h=rr(6,11);
  post(x,y+h*.27,z,.71,h,.71,pine,0);
  const m=env.mesh(stage,new T.SphereGeometry(1,7,5).scale(r,h*.7,r),one([0x739c38,0x467e41,0x568745,0x799b39]),0);
  m.position.set(x,y+h*.87,z)
 }
 for(let i=0;i<200;i++){
  const x=rr(-87,87),z=rr(-191,-25);
  if(pathDist(x,z)<1.1||Math.abs(x-59)<3.5&&Math.abs(z+93)<17)continue;
  if(i%3===0)flora.bush(x,z,rr(.52,.82));
  else flora.flowers(x,z,rr(.65,1.12),i%3)
 }
 seed=old
}
