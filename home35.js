// The company bivouac. Static scenery goes into the valley colour/ink cells.
// Only the pennants, lanterns, fire, steam and the three veterans animate.
let camp35;
function buildHome35(){
 const c=camp35={gate:group(scene),yard:group(scene),lamps:[],puffs:[],sparks:[],flags:[],flames:[]};
 c.gate.visible=c.yard.visible=false;
 const keep=seed;
 const oak=0x8f502d,pine=0xc77d3b,dark=0x41343a,blue=0x1876aa,skyblue=0x30a7cd,
  ivory=0xffefbc,brass=0xf4b54e,olive=0x7d8e49,iron=0x555867;
 const fixed=(x,z,a=0)=>{const r=group(stage,x,land(x,z),z);r.rotation.y=a;return r};
 const set=(p,geo,color,x,y,z,ink=.013)=>{const m=env.mesh(p,geo,color,ink);m.position.set(x,y,z);return m};
 const rect=(p,col,x,y,z,w,h,d,ink)=>set(p,new T.BoxGeometry(w,h,d),col,x,y,z,ink);
 const drum=(p,col,x,y,z,r,h,rt=r,n=12)=>set(p,new T.CylinderGeometry(rt,r,h,n),col,x,y,z);
 const bulb=(p,col,x,y,z,w,h,d)=>set(p,new T.SphereGeometry(1,12,7).scale(w,h,d),col,x,y,z);
 function beam(p,col,x,y,z,u,v,w,r){
  const d=V(u-x,v-y,w-z);
  const b=drum(p,col,(x+u)/2,(y+v)/2,(z+w)/2,r,d.length(),r,7);
  b.quaternion.setFromUnitVectors(Y,d.normalize())
 }
 const mask=document.createElement('canvas');mask.width=mask.height=64;
 const pen=mask.getContext('2d'),a=pen.createRadialGradient(32,32,0,32,32,32);
 for(const [s,f] of [[0,1],[.19,.68],[.39,.29],[.71,.081],[1,0]])a.addColorStop(s,'rgba(255,255,255,'+f+')');
 pen.fillStyle=a;pen.fillRect(0,0,64,64);c.soft=new T.CanvasTexture(mask);
 function glow(p,color,x,y,z,r){
  const s=new T.Sprite(new T.SpriteMaterial({map:c.soft,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  s.position.set(x,y,z);s.scale.set(r,r,1);p.add(s);return s
 }
 const lit=new T.MeshBasicMaterial({color:0xffee9c});
 function lamp(p,x,y,z){
  for(const s of [-1,1])drum(p,oak,x,y+s*.25,z,.22,.081,s<0?.22:.14,8);
  for(const s of [-1,1])rect(p,dark,x+s*.167,y,z,.028,.48,.038,.003);
  const at=p.localToWorld(V(x,y,z)),m=new T.Mesh(new T.CylinderGeometry(.164,.164,.42,8),lit);
  m.position.copy(at);c.gate.add(m);
  c.lamps.push(glow(c.gate,0xffac35,at.x,at.y,at.z+.04,2.56))
 }
 function flag(x,z,h,w,side){
  const g=fixed(x,z);
  drum(g,oak,0,h/2,0,.101,h,.069);bulb(g,brass,0,h+.083,0,.16,.174,.16);
  for(const v of [h-.19,h-.18-.547*w])drum(g,brass,0,v,0,.127,.095);
  const uvs=[],rgb=[],idx=[],geo=new T.BufferGeometry();
  for(const [a,b,hex] of [[0,.31,blue],[.31,.7,0xfff9da],[.7,1,skyblue]]){
   const col=new T.Color(hex);
   for(let i=0;i<=20;i++){
    const u=i/20,j=uvs.length/2;
    for(const v of [a,b]){uvs.push(u,(.5-v)*(1-u));rgb.push(col.r,col.g,col.b)}
    if(i)idx.push(j-2,j-1,j,j-1,j+1,j)
   }
  }
  geo.setIndex(idx);geo.setAttribute('position',new T.BufferAttribute(new Float32Array(rgb.length),3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  m.position.set(x,land(x,z)+h-.19-.272*w,z);m.frustumCulled=false;c.gate.add(m);
  c.flags.push({m,w,side,uvs});disc(x,z,.14,h);
 }
 flag(-2.85,-191.5,9.9,4.45,1);flag(-3.86,-201.28,6,3.03,1);
 function sandbags(x,z,n,yaw){
  const g=fixed(x,z,yaw);
  for(let j=0;j<3;j++)for(let i=0;i<n-j%2;i++){
   const cx=(i-(n-1-j%2)*.5)*1.29,y=.202+j*.35;
   const sack=bulb(g,[0xdba567,0xecc888,0xf1d294][(i+j)%3],cx,y,0,.78,.26,.48);
   sack.rotation.y=.08*sin(i*12+j);sack.rotation.z=.034*sin(2*i+j)
  }
  solid(x,z,1.29*n,.84,yaw,1.14);contact(x,z,n*.86,.97)
 }
 for(const s of [-1,1]){
  sandbags(s*6.71,-191.8,6,-s*.18);sandbags(s*13.2,-194.1,5,-s*.53);
  const post=fixed(s*3.33,-190.46);
  rect(post,oak,0,1.58,0,.26,3.16,.26);rect(post,pine,-s*.36,3.12,0,1.21,.16,.21);
  beam(post,oak,0,2.55,0,-s*.48,3.12,0,.069);
  rect(post,blue,0,1.65,0,.28,.68,.28);rect(post,ivory,0,1.67,0,.3,.24,.3);
  lamp(post,-s*.74,2.69,0);disc(s*3.33,-190.46,.16,3);
  for(let j=0;j<4;j++)flora.flowers(s*(3.65+j*1.57),-190.6-.15*j,.82,j%3);
 }
 // Canvas tents with a pitched fly, striped valance, tied flaps and a lit interior.
 function tent(x,z,a,medical){
  const g=fixed(x,z,a),canvas=medical?0xe9d5a9:0xa5a653,hem=medical?0x52a5ac:0x617440;
  rect(g,canvas,0,.92,0,6.25,1.9,6.6);
  const profile=new T.Shape();profile.moveTo(-3.3,1.81);profile.lineTo(3.3,1.81);profile.lineTo(0,3.56);profile.closePath();
  set(g,new T.ExtrudeGeometry(profile,{depth:6.6,bevelEnabled:false}),canvas,0,0,-3.3);
  rect(g,0x633427,0,1.03,3.36,2.1,2.11,.12);
  rect(g,0xe89343,0,.96,3.437,1.52,1.91,.02,.0);
  rect(g,0xffcc6e,0,.47,3.45,1.52,.99,.03,0);
  for(const s of [-1,1]){
   rect(g,canvas,s*1.76,2.78,0,4.03,.145,7.52).rotation.z=-s*.49;
   rect(g,hem,s*3.51,1.78,0,.17,.39,7.51);
   rect(g,hem,s*1.74,2.77,3.76,4.02,.19,.13).rotation.z=-s*.49;
   rect(g,canvas,s*1.15,1.02,3.54,.76,2.13,.23).rotation.z=s*.27;
   rect(g,pine,s*3.27,.98,3.38,.11,2.15,.12);
   for(const f of [-1,1])beam(g,0x977359,s*3.45,1.8,f*3.47,s*4.13,0,f*3.56,.023);
   rect(g,hem,2.31*s,1.05,3.34,1.06,.64,.02);
   for(let j=-1;j<=1;j++)rect(g,brass,2.31*s+j*.304,1.05,3.38,.261,.535,.02,0);
  }
  if(medical){
   rect(g,blue,0,2.65,3.353,.37,1.06,.083);
   rect(g,blue,0,2.65,3.364,1.06,.37,.083)
  }
  rect(g,pine,0,3.72,0,.22,.19,7.76);
  lamp(g,1.76,1.56,3.77);solid(x,z,6.56,7.14,a,3.75);contact(x,z,5,4)
 }
 tent(-7,-204,.47,true);tent(3.7,-211,-.23,false);tent(-13,-213,.66,false);tent(17,-206,-.88,true);
 function truck(x,z,a){
  const g=fixed(x,z,a);
  rect(g,dark,0,.86,0,2.93,.42,7.36);
  rect(g,olive,0,1.65,2.02,3.01,1.55,3.16);rect(g,olive,0,2.61,1.21,2.87,1.87,1.64);
  rect(g,0x65703a,0,3.57,1.16,3.09,.19,1.92);
  rect(g,iron,0,1.7,3.644,1.82,1.03,.09);rect(g,olive,0,.98,3.88,3.37,.26,.25);
  for(let j=-4;j<=4;j++)rect(g,dark,j*.192,1.69,3.705,.088,.859,.071,.008);
  // Hoop-supported canvas over the load bed.
  rect(g,0xc3b777,0,2.22,-1.67,2.83,1.5,4.47);
  set(g,new T.CylinderGeometry(1.42,1.42,4.47,12,1,false,-PI*.5,PI),0xc3b777,0,2.95,-1.67).rotation.x=-PI/2;
  for(let j=-1;j<=1;j++)rect(g,oak,0,1.49+.26*j,-1.67,3.04,.246,4.55);
  for(const s of [-1,1]){
   rect(g,0x355769,.681*s,2.96,2.05,1.274,.843,.07);
   rect(g,0x385260,1.453*s,2.96,1.21,.073,.824,1.275);
   rect(g,olive,1.59*s,1.81,2.5,.57,.217,2.3);
   drum(g,0xffda79,1.2*s,1.94,3.67,.231,.175).rotation.x=PI/2;
   for(const j of [-2.83,-1.24,2.52]){
    drum(g,dark,s*1.48,.77,j,.77,.52,.77,16).rotation.z=PI/2;
    drum(g,olive,s*1.75,.77,j,.465,.1).rotation.z=PI/2;
    drum(g,iron,s*1.81,.77,j,.199,.12).rotation.z=PI/2
   }
   for(let i=0;i<4;i++)rect(g,pine,s*1.57,1.49,-3.55+i*1.29,.106,1.02,.14);
   rect(g,ivory,s*1.54,2.096,1.37,.036,.411,.411,.003).rotation.x=.785
  }
  solid(x,z,3.59,7.8,a,4.4);contact(x,z,2.7,5)
 }
 truck(9.51,-199.54,-.8);
 // Field kitchen, stove pipe, stockpot, packed crates and three seats.
 const stove=fixed(-2.48,-205.47,.15);
 rect(stove,iron,0,.62,0,2.07,1.19,1.23);
 drum(stove,0x534444,-.66,2.48,-.21,.147,3.06);drum(stove,dark,-.66,4.08,-.21,.22,.16);
 drum(stove,iron,.31,1.58,.13,.48,.74,.63);drum(stove,dark,.31,1.97,.13,.68,.071);
 drum(stove,oak,.31,2.06,.13,.112,.14);
 rect(stove,dark,0,.49,.67,.91,.64,.12);
 for(let i=-2;i<=2;i++)rect(stove,0xff7431,i*.162,.5,.74,.074,.41,.051,.001);
 solid(-2.48,-205.47,2.25,1.5,.15,1.93);
 for(const [x,z] of [[-3.7,-195],[-4.9,-195],[6,-194],[6,-195.4],[-1.2,-206.4]]){
  const p=fixed(x,z,x*.36);
  rect(p,pine,0,.492,0,1,1,1);for(const s of [-1,1])rect(p,oak,s*.32,.5,0,.1,1.06,1.055);
  solid(x,z,1,1,x*.36,1.04)
 }
 for(const s of [-1,1]){
  for(let j=0;j<9;j++)addTree(s*(20+6*sin(j*8)),-181-5.2*j,.84+.28*cos(j*4),j%2?'poplar':'oak');
  for(let j=0;j<5;j++)addTree(s*(14.31+j*3.92),-221+1.3*cos(j),1.22,j%3?'pine':'poplar')
 }
 for(const [x,z,a] of [[0,-200.35,0],[-2.32,-198.67,1.413],[2.32,-198.67,-1.413]]){
  const seat=fixed(x,z,a);
  drum(seat,oak,0,.21,0,.486,.44,.447);
  drum(seat,0xf3b65b,0,.447,0,.438,.041);
  disc(x,z,.414,.49,false)
 }
 const pit=fixed(0,-198.3);
 for(let j=0;j<11;j++)bulb(pit,j%2?0x84736a:0x9e8d76,.77*sin(j*2.4),.133,.77*cos(j*2.4),.257,.216,.233);
 for(let i=0;i<4;i++)drum(pit,oak,0,.21+i*.042,0,.124,1.21).rotation.set(PI/2,PI*i/4,0,'YXZ');
 disc(0,-198.3,.78,.7,false);disc(1.6,-191,.39,2.4,false);
 c.fire=group(c.yard,0,5.25,-198.3);
 c.hearth=glow(c.fire,0xff9736,0,.57,0,3.35);
 const glowmat=col=>new T.MeshBasicMaterial({color:col});
 for(let i=0;i<7;i++){
  const m=new T.Mesh(new T.OctahedronGeometry(.37),glowmat(i===6?0xfff9a9:i%2?0xffb22c:0xff682b));
  c.fire.add(m);c.flames.push(m)
 }
 const ember=new T.OctahedronGeometry(.025),emberMat=glowmat(0xffdc64);
 for(let j=0;j<16;j++){const spark=new T.Mesh(ember,emberMat);c.fire.add(spark);c.sparks.push(spark)}
 // Stove smoke is translucent against the sky, never an additive light.
 for(let j=0;j<8;j++){
  const puff=glow(c.yard,0xeedcc3,-3,9,-205,2);
  puff.material.blending=T.NormalBlending;
  c.puffs.push(puff)
 }
 c.lamp=new T.PointLight(0xff9b3d,0,9,1.55);scene.add(c.lamp);
 c.lamp.position.set(0,6.57,-198.05);
 seed=keep;
}
// Clone just the anatomical joints and the original face. No shared transforms
// or wardrobe references: a captured, hatless player still meets uniformed men.
function companion35(c,x,z,yaw,style){
 const stand=style===0,base=group(c.yard,x,land(x,z),z),chest=group(base,0,.585,0);
 base.rotation.y=yaw;base.name=['接应哨兵','炊事班','通讯员'][style];
 const skull=group(chest,0,1.147,0),shell=group(skull);
 skull.scale.set(1.262,1.196,1.184);
 for(const item of head.children){
  if(item===beret||item===steelCap||eyes.includes(item)||ears.includes(item))continue;
  if(item.isMesh)shell.add(item.clone())
 }
 if(style!==1){
  const cap=(stand?steelCap:beret).clone();cap.visible=true;shell.add(cap)
 }else{
  oval(shell,0xfbeaca,0,.257,0,.539,.236,.5);
  turned(shell,0xe1bb82,[[.533,.108],[.554,.127],[.534,.204],[.509,.235]],.92,.008)
 }
 const earPair=ears.map(e=>{const m=e.clone();skull.add(m);return m});
 const eyePair=eyes.map(e=>{const m=e.clone();skull.add(m);return fieldKit.rigid(m)});
 fieldKit.rigid(shell);
 const coat=group(chest),tone=stand?green:style===1?0xe0ae5e:0x4c8798;
 const j=jacket.clone();j.material=paints.get(green);j.visible=true;j.scale.set(1.086,.817,1.088);
 if(!stand)j.material=j.material.clone(),j.material.color.setHex(tone);
 coat.add(j);
 for(let k=0;k<3;k++)oval(coat,0xffcc67,0,.097+k*.154,.325-k*.012,.033,.036,.023,.003);
 oval(coat,stand?0x2385ba:style===1?0xb24b36:0xf2b640,0,.679,0,.425,.114,.387);
 box(coat,0x6f4725,0,.15,0,.777,.09,.609,.043,.007);
 box(coat,0xfad176,0,.155,.328,.147,.103,.037,.009,.004);
 fieldKit.rigid(coat);
 const paws=arms.map(a=>{
  const limb={side:a.side,elbow:V(),shoulder:V()};
  for(const key of ['paw','cuff','fore','upper']){
   const p=limb[key]=a[key].clone();chest.add(p);
   if(key==='upper'&&p.children.length>1)p.remove(p.children[p.children.length-1]);
   p.material=p.material.clone();p.material.color.setHex(key==='paw'?fur:key==='cuff'?0x8c7434:tone)
  }
  return limb
 });
 const feet=group(base);
 for(const l of legs){
  const s=l.side,f=l.foot.clone(),knee=stand?V(.192*s,.41,.022):V(.224*s,.433,.318);
  f.position.set(s*.193,.216,stand?0:.42);f.rotation.set(0,s*.092,0);feet.add(f);
  for(const [a,b] of [[V(s*.167,.576,0),knee],[knee,f.position]]){
   joint(oval(feet,olive,0,0,0,.151,.22,.154),a,b,.104)
  }
 }
 fieldKit.rigid(feet);
 let glasses;
 if(stand){
  glasses=group(chest);
  for(const s of [-1,1]){
   for(const [d,r,h,col] of [[.037,.119,.278,0x423838],[.156,.126,.058,0x675542],[.192,.099,.024,0x5db0be]]){
    const tube=mesh(glasses,new T.CylinderGeometry(r,r,h,16),col,.006);tube.rotation.x=PI/2;tube.position.set(s*.25,0,d)
   }
   oval(glasses,0xfff6b2,s*.25-.03,.034,.208,.026,.024,.01,0)
  }
  box(glasses,0x5b4030,0,0,.022,.4,.104,.134);
  fieldKit.rigid(glasses)
 }else disc(x,z,.59,2,false);
 base.traverse(p=>{if(p.isMesh&&p.material!==outline)p.castShadow=true});
 return {base,chest,skull,eyePair,earPair,paws,glasses,bowl:stand?null:soup35(chest,c.soft)}
}
function soup35(owner,mask){
 const cup=group(owner),bowl=group(cup);
 turned(bowl,0xd8522f,[[0,-.161],[.114,-.16],[.152,-.122],[.203,-.065],[.228,-.012],[.226,.009],[.209,.013],[.2,-.066],[0,-.084]],1,.006);
 turned(bowl,0xffdf92,[[.221,-.038],[.233,-.023],[.236,.011],[.218,.019],[.211,.011]],1,.003);
 oval(bowl,0xffb537,0,-.022,0,.212,.019,.211,0);
 for(const [x,z,k] of [[.066,.043,0x78a337],[-.074,.078,0xff7328],[-.089,-.035,0xffedaf],[.094,-.07,0xffdc69]]){
  box(bowl,k,x,-.01,z,.07,.038,.076,.013,.0).rotation.y=x*14
 }
 fieldKit.rigid(bowl);
 const mist=new T.SpriteMaterial({map:mask,color:0xfffbe3,transparent:true,depthWrite:false,opacity:.45});
 for(let i=0;i<4;i++)cup.add(new T.Sprite(mist));
 return cup
}
function shareSoup35(cup,paws,t,u){
 // Grip the bowl at the same two local-space points all the way to the lips.
 const breath=sin(2.03*t);
 cup.visible=true;
 cup.position.set(0,.375+.279*u+.01*breath,.558+.053*u);
 cup.rotation.x=.48*u;
 for(const a of paws){
  const s=a.side,shoulder=V(.343*s,.538,.11);
  const grip=V(.237*s,-.069,-.017).applyQuaternion(cup.quaternion).add(cup.position);
  dressArm(a,shoulder,bend(shoulder,grip,V(s,-1,.03),.317),grip)
 }
 for(let j=1;j<=4;j++){
  const cloud=cup.children[j],p=(t*.83+j*.25)%1;
  cloud.position.set(.069*sin(6*p+.3*t),p*.545,.03*p+.046*cos(1.7*t));
  cloud.scale.set(.163+.123*p,.243+.065*p,1).multiplyScalar((1-p**4)*(1-.6*u))
 }
}
function companions35(c,t,arrival){
 if(!c.guard){
  c.guard=companion35(c,1.6,-191,0,0);
  c.friends=[companion35(c,-2.32,-198.67,1.413,1),companion35(c,2.32,-198.67,-1.413,2)];
  c.soup=soup35(torso,c.soft);c.soup.visible=false;
  c.cap=steelCap.clone();c.cap.visible=false;c.yard.add(c.cap);
  c.beret=beret.clone();c.beret.visible=false;c.yard.add(c.beret)
 }
 for(const [i,n] of [c.guard,...c.friends].entries()){
  const u=t+2.16*i,b=sin(u*2.1);
  n.chest.position.y=.582+.01*b;
  n.skull.rotation.set(.014*b,.089*sin(1.34*u),.036*cos(u),'YXZ');
  for(let j=0;j<2;j++){
   n.eyePair[j].scale.y=1.102-Math.pow(Math.max(0,cos(u*1.73)),89);
   n.earPair[j].rotation.set(-.062+.027*b,.07*(2*j-1),(1-2*j)*(.327+.041*sin(3*u+j)));
  }
  if(i){
   const sip=sm(.56,.96,cos(.84*u));n.skull.rotation.x=.19+.055*sip;
   shareSoup35(n.bowl,n.paws,u,sip);continue
  }
  const ready=!!arrival,dx=(ready?0:player.x)-1.6,dz=(ready?-189.6:player.z)+191;
  const distance=Math.hypot(dx,dz),optics=sm(13,18,distance);
  n.base.rotation.y=Math.atan2(dx,dz)+(ready?.186:0);
  const wave=ready?0:sm(15,10,distance)*sm(1.8,4.8,distance);
  const salute=ready?sm(1.4,1.97,arrival.t)*sm(4.85,4.16,arrival.t):0;
  const nod=ready?sm(4.26,4.63,arrival.t)*sm(5.29,4.63,arrival.t):0;
  n.skull.rotation.y*=1-optics;n.skull.rotation.x=.173*nod;
  n.skull.rotation.z*=1-optics;
  n.glasses.position.set(0,.361+.664*optics,.46+.217*optics);
  n.glasses.rotation.x=1.056*(1-optics);
  for(const a of n.paws){
   const s=a.side;
   let hand=V(.445*s,.102,.106).lerp(V(.387*s,1.016,.635),optics);
   if(s===1)hand.lerp(V(.772+.115*sin(8*t),1.031+.069*cos(8*t),.28),wave);
   if(s===-1)hand.lerp(V(-.617,1.105,.377),salute);
   const shoulder=V(s*(.351+.092*salute),.539+.122*Math.max(salute,optics,wave),.106+.07*optics);
   dressArm(a,shoulder,bend(shoulder,hand,V(s,-.86,.07),.352),hand)
  }
 }
}
function lightCamp35(c,t,night){
 const w=weather34().wind;
 for(const {m,w:width,side,uvs} of c.flags){
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const u=uvs[2*i],v=uvs[2*i+1],r=sin(12*u-4*t+v+.7*width)*(.065+.081*w)*u;
   p.setXYZ(i,side*width*u*(.965+.022*cos(9*u-4*t)),width*(.545*v-.113*u*u+.35*r),width*r);
  }
  p.needsUpdate=true
 }
 for(const g of c.lamps)g.material.opacity=.26+.59*night+.035*sin(t*7);
 if(!c.yard.visible)return;
 c.hearth.material.opacity=(.105+.315*night)*(1+.139*sin(t*8.36));
 for(const [j,p] of c.puffs.entries()){
  const u=(.23*t+j*.125)%1;
  p.position.set(-3.17+u*(2.83+4*w)+.23*sin(7*u),9.17+6*u,-205.53+u*.81);
  p.scale.setScalar(.72+u*4);p.material.opacity=.46*(1-u*u)
 }
 for(const [j,f] of c.flames.entries()){
  const k=(j===6?.9:j%2?.77:1.15)*(.85+.22*sin(8*t+j*11)+.16*cos(13*t-j));
  f.position.set(.327*sin(j*2.4),.36*k,j===6?.336:.312*cos(j*2.4));
  f.scale.set(.81,k,.73);f.rotation.z=.29*sin(t*7+j)
 }
 for(const [j,s] of c.sparks.entries()){
  const u=(t*.56+j*.113)%1;
  s.position.set(.29*sin(j*81+u*4)+u*w,.26+u*2,.32*cos(j*91+u*4));
  s.scale.setScalar((1-u)*(1+.32*sin(t*11+j)))
 }
}
function greeting35(c,t){
 const seated=t>=7;
 c.cinema=true;
 for(const o of [bodyFx34.puff,bodyFx34.drops,gun])if(o)o.visible=false;
 steelCap.visible=!seated&&wearing.hat===0;beret.visible=!seated&&wearing.hat===1;
 gear.pack.visible=gear.straps.visible=!seated&&wearing.bag!==2;
 if(seated)fieldKit.belt.visible=fieldKit.tucked.visible=fieldKit.sling.visible=false;
 c.soup.visible=seated;c.cap.visible=seated&&wearing.hat===0;c.beret.visible=seated&&wearing.hat===1;
 const look=(from,at,angle)=>{
  camera.position.copy(from);camera.lookAt(at);camera.fov=angle;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 };
 const h=land(0,-189.6),portrait=camera.aspect<.96;
 if(!seated){
  hero.position.set(0,h,-189.6);hero.rotation.y=2.116;
  const nod=sm(.46,.97,t)*sm(1.56,1,t),lift=sm(1.08,1.54,t)*sm(4,3.38,t);
  torso.rotation.set(.073*nod,0,.009*sin(2.84*t));
  head.rotation.set(.183*nod-.08*lift,.055*sin(t),.029*cos(t),'YXZ');
  poseHand34(arms[0],V(-.619,1.111,.364),lift,true);
  const u=sm(0,6.89,t),a=.53+.36*u,d=(portrait?7.71:6.26)-u*.84;
  look(V(.68+d*sin(a),h+2.48-.82*u,-190.28+d*cos(a)),V(.76,h+1.475,-190.25),portrait?51:37);
  c.lamp.position.set(.42,h+2.42,-188.45);return
 }
 const seconds=t-7,sip=sm(1.45,2.76,seconds)*sm(4.34,3.48,seconds);
 const relax=sm(3.33,5,seconds),breath=sin(seconds*2.15);
 hero.position.set(0,land(0,-200.35),-200.35);hero.rotation.y=.023;
 torso.position.set(0,.58+breath*.011,0);torso.rotation.set(.046-.065*sip,0,0);
 head.rotation.set(.187+.058*sip-.124*relax,.033*breath+.27*relax,.039*cos(seconds*1.32),'YXZ');
 for(const j of [0,1]){
  const ear=ears[j];ear.rotation.x=-.16-.26*relax+.05*sin(2*seconds+j);
  ear.rotation.z=(1-j*2)*(.343+.191*relax);
  eyes[j].scale.y=1.1-1.03*sm(2.66,2.99,seconds)*sm(4.9,4.07,seconds)
 }
 for(const l of legs){
  const s=l.side,knee=V(.201*s,.446,.259);
  l.foot.position.set(s*.219,.213,.439);l.foot.rotation.set(-.05,.15*s,0);
  joint(l.thigh,V(.177*s,.582,0),knee,.117);joint(l.calf,knee,l.foot.position,.085)
 }
 const cap=wearing.hat===0?c.cap:c.beret;
 cap.position.set(.895,h,-200.09);cap.rotation.y=-.5;
 shareSoup35(c.soup,arms,seconds,sip);
 c.lamp.position.set(-.42,h+.86,-198.43);
 // Track the steam and the softening expression, then clear the canopy and
 // look back along the road. All samples are absolute for a low-frame-rate cut.
 const drift=sm(0,5.64,seconds),crane=sm(4.22,13.4,seconds);
 const distance=(portrait?5.23:4.91)+1.89*drift+18*sm(5.7,13.4,seconds);
 const angle=-.243+.625*drift+2.57*crane;
 const high=2.54+.61*drift+8.8*sm(3.44,7.87,seconds)+1.4*crane;
 look(V(distance*sin(angle),h+high,-200.35+distance*cos(angle)),
  V(.018,h+1.49-.028*drift+2.5*crane,-200.22+1.14*drift+4.31*crane),portrait?49:40+5*drift)
}
function resetHome35(){
 const c=camp35;if(!c)return;
 c.lamp.intensity=0;c.gate.visible=c.yard.visible=false;
 if(!c.cinema)return;
 c.cinema=false;c.soup.visible=c.beret.visible=c.cap.visible=false;
 applyLook()
}
function homeFrame35(dt,arrival){
 const c=camp35;if(!c)return;
 if(!arrival&&c.cinema)resetHome35();
 c.gate.visible=!!arrival||!indoors()&&!combat.range&&player.z< -65;
 c.yard.visible=!!arrival||c.gate.visible&&player.z< -142&&Math.abs(player.x)<51;
 if(!c.gate.visible){c.lamp.intensity=0;return}
 const night=1-sm(5.1,7,hourOfDay())+sm(17,20,hourOfDay());
 const t=clock;
 lightCamp35(c,t,night);
 if(!c.yard.visible){c.lamp.intensity=0;return}
 companions35(c,t,arrival);
 const gate=arrival?arrival.t<7:player.z> -194;
 c.lamp.position.set(gate?.51:0,gate?7.48:6.35,gate?-189.03:-198.43);
 // Keep the face in soft daylight. Only the fire-side bounce grows at dusk.
 c.lamp.intensity=(gate?.065:.094)+night*(gate?1.32:1.47)+(.014+.061*night)*sin(t*8.43);
 if(arrival){
  pose(dt,{turn:0,low:0,aim:0,armed:0,move:0,run:0,carry:false,kit:canArm32(),
   step:()=>({lift:0,slope:0,roll:0})});
  greeting35(c,arrival.t)
 }
}
