// West span. These are views of recorded ticks, never simulation or collision
// objects. A seek through the warning, a reload or a long wait needs no replay.
let breachPaint24;
function breachView24(d){
 const w=d.river,broken=w.phase==='broken';
 // Draw the newly opened gap in the same frame as the sight / floor change.
 if(seenBreak24!==w.phase){
  for(const g of breakMeshes24)g.visible=!broken;
  seenBreak24=w.phase
 }
 if(!breachPaint24){
  if(w.phase==='open'&&!(w.fightAt>=0))return;
  breachPaint24=buildBreach24()
 }
 breachPaint24(w,d.tick)
}
function buildBreach24(){
 const root=group(scene),stamp=new T.Object3D(),color=new T.Color(),batches=[];
 root.name='西木桥 · 风烟与落木';
 // Fixed, reusable instance buffers. No simulation RNG or wall clock.
 function pool(geo,cap,mat){
  const m=new T.InstancedMesh(geo,mat,cap);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.setColorAt(0,color);m.instanceColor.setUsage(T.DynamicDrawUsage);
  m.frustumCulled=false;m.visible=false;root.add(m);batches.push(m);return m
 }
 const timber=pool(new T.BoxGeometry(1,1,1),156,makeStorybookMat(0xffffff,true));
 const spray=pool(new T.OctahedronGeometry(1),112,new T.MeshBasicMaterial());
 const smoke=pool(new T.IcosahedronGeometry(1,0),80,new T.MeshBasicMaterial({transparent:true,opacity:.28,depthWrite:false}));
 const flash=pool(new T.OctahedronGeometry(1),32,new T.MeshBasicMaterial({transparent:true,opacity:.88,depthWrite:false,blending:T.AdditiveBlending}));
 const x=-44,z=-46;
 function put(m,c,dx,y,dz,a,b,h,rx=0,ry=0,rz=0){
  stamp.position.set(x+dx,y,z+dz);stamp.rotation.set(rx,ry,rz);
  stamp.scale.set(a,b,h);stamp.updateMatrix();
  m.setMatrixAt(m.count,stamp.matrix);m.setColorAt(m.count++,color.setHex(c))
 }
 // The distant fight sits behind the NW treeline. Successive flashes leave
 // distinct plumes spreading downwind. Never highlight an individual NPC.
 function shell(t,dx,y,dz,r){
  if(t<0||t>=13)return;
  if(t<.32){
   const q=r*(1-sm(.04,.32,t));
   put(flash,0xff9a39,dx,y,dz,1.83*q,1.46*q,1.64*q);
   put(flash,0xffe7a1,dx,y,dz,q*.93,q*2,q*.98);
   for(let i=-2;i<=2;i++)put(flash,0xffad48,dx+q*i*.61,y+q,dz,q*.16,q*(1.5+.5*cos(i*5)),q*.15,0,0,-i*.47)
  }
  for(let i=0;i<12;i++){
   const u=t-i*.089;if(u<0)continue;
   const a=i*2.4,k=r*sm(0,1.15,u)*(1-sm(5,11,u))*(.61+u*.099);
   if(k<=0)continue;
   const rise=r*(1-Math.exp(-u*.4))*(3.8+.42*i);
   put(smoke,i%3?0x55505a:0xb19988,dx+u*.92+k*cos(a),y+rise,dz+k*sin(a),k,k*.79,k,0,a+u*.11)
  }
 }
 function warn(t,hit){
  // Broken grain widens from the rail towards the middle. The structural
  // deck underneath stays level and intact until the lane has cleared.
  const n=sm(0,4.6,t),split=hit>=0;
  for(const s of [-1,1]){
   for(let j=0;j<5;j++){
    const span=.49+j*.042,u=2.3-j*.49;
    if(j>0&&n*5<j&&!split)continue;
    put(timber,0x472a24,s*u,.012,s*(.24+.12*cos(j*3)),span,.022,split?.19:.06+.07*n,0,sin(j*5+s)*.61)
   }
   for(let j=0;j<3;j++){
    const v=split?1:.5+.5*sin(t*9+j*2+s);
    put(timber,0xdba262,s*(1.55+.26*j),.04+.17*v,.4*(j-1),.67,.05,.13,0,.22*s,.37*s*v)
   }
   // Dust and chips from both joints, readable at a low approach angle and
   // from below. Stop shedding splinters if someone delays the actual drop.
   if(split&&hit>=1.6)continue;
   for(let j=0;j<10;j++){
    const a=t+.24*s-j*.17,b=a-1.6*Math.floor(a/1.6);
    const joint=2.31*(j%2?1:-1),u=s*(2.34+.36*cos(j*3));
    const fade=sm(0,.2,b)*(1-sm(.75,1.6,b));
    const r=(.55+b*.31)*fade;
    put(smoke,j%2?0xd7a468:0xffddb8,u+.58*b,1.08+b*1.31,joint+.54*sin(j),r,r*1.24,r,0,a);
    const y=.97+(4.6+1.3*cos(j))*b-4.905*b*b;
    if(y>water24){
     put(timber,j%3?0xefbb71:0x9c5f32,u+s*b*.8,y,joint+b*sin(j),.063,.33,.077,b*6,0,b*4);
     put(spray,0xf8d598,u-s*b*.5,y*.72,joint-.67*b,.046,.17,.07,b*4,0,b*6)
    }
   }
  }
 }
 // Rails split at the centre post. Each short length rolls outwards while
 // the decking drops down between the piers. All sizes match banks24.js.
 function fall(t){
  for(let j=-4;j<=4;j++){
   const v=Math.max(0,t-.03*Math.abs(j));
   const y=-.046-4.905*v*v;
   if(y<water24-.96)continue;
   for(const s of [-1,1]){
    const a=.77*v*(1+.44*sin(j*2.74));
    put(timber,[0xc18754,0xd09661,0xbd8151][(j+4)%3],s*(1.265+.12*v),y,j*2/3,2.526,.17,.65,v*.65*cos(j*5),s*v*.08,a*s)
   }
  }
  for(const s of [-1,1]){
   const turn=-s*1.26*t,dx=s*(2.425+.69*t),base=-4.905*t*t;
   for(const h of [.39,1.04])for(const sign of [-1,1]){
    put(timber,0x8b5031,dx-h*sin(turn),base+h*cos(turn),sign*1.5,.165,.145,2.99,-.65*t*sign,.2*s*t,turn)
   }
   for(let i=-1;i<=1;i++)put(timber,0x8b5031,dx-.58*sin(turn),base+.58*cos(turn),i*2.28,.247,1.29,.247,-.34*t*i,0,turn)
  }
 }
 function splash(t){
  if(t<0||t>=3.6)return;
  for(let j=0;j<56;j++){
   const a=j*2.4,v=t-(j%7)*.048;if(v<=0)continue;
   const dy=(3.6+1.85*sin(j*4.3))*v-4.905*v*v;
   if(dy<0)continue;
   const r=1.68+v*(1.68+.64*cos(j*3.32));
   put(spray,j%2?0xe9ffeb:0xb4eee7,cos(a)*r,water24+dy,sin(a)*r,.089,.16+.24*cos(a)**2,.13,v*1.5,a,-v*1.1)
  }
  for(let j=0;j<32;j++){
   const a=j*PI/16,r=2.42+t*(1.03+.17*sin(j*3.7)),fade=1-sm(1.14,3.6,t);
   put(spray,0xc6fff8,r*cos(a),water24+.04,r*sin(a),.08*fade,.31*fade/(1+4*t),.54*fade,0,-a)
  }
 }
 // The two torn lips stay visible after the cloud disperses, including in
 // the already broken practice scene. Fragments lean down, never up as steps.
 function stubs(){
  for(const s of [-1,1]){
   for(let j=-7;j<=7;j++){
    const a=.45+.37*cos(j*51+s),len=.32+.66*sq(sin(j*8.3+s));
    put(timber,j%3?0xb78251:0xe5b977,j*.335,-.17-len*.39*sin(a),s*(3.13-.4*len*cos(a)),.31,.163,len,-s*a,.09*sin(j))
   }
   for(const side of [-1,1]){
    const dx=side*2.425;
    for(const h of [.39,1.04])put(timber,0x854629,dx,h-.34,s*2.82,.152,.138,1.08,-s*.89,.09*side);
    put(timber,0xe0a665,dx-.08*side,.91,s*3.16,.069,.068,.61,-s*.5,.12*side);
    put(timber,0x67412e,dx,-.54,s*2.56,.203,.162,1.7,-s*.48,.06*side)
   }
  }
 }
 let last='';
 return (w,tick)=>{
  const age=start=>start>=0?(tick-start)/30:-1;
  const fight=age(w.fightAt),hit=age(w.hitAt),drop=age(w.closedAt);
  const quiet=fight<0||fight>120,settled=w.phase==='broken'&&(drop<0||drop>=13);
  const steady=quiet&&(settled||w.phase==='open')?w.phase:'';
  if(steady&&steady===last)return;
  last=steady;
  for(const b of batches)b.count=0;
  if(!quiet){
   shell(fight,-12,9,-30,2.24);
   shell(fight-2.42,-7,8,-29,1.48);
   shell(fight-8.7,-20,7,-26,2.57);
   shell(fight-38,-14,9,-29,2.21);
   shell(fight-76,-9,8,-27,1.74);
   shell(fight-107,-17,9,-30,2.26)
  }
  if(w.phase==='warning')warn(age(w.warnAt),hit);
  if(hit>=0)shell(hit,2.5,.51,-.26,1.54);
  if(w.phase==='broken'){
   stubs();
   if(drop>=0&&drop<1.1)fall(drop);
   splash(drop-.67)
  }
  for(const b of batches){
   b.visible=b.count>0;
   if(b.visible)b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true
  }
 }
}
