// 双溪河 · 以晒谷院的中心为局部原点。游戏坐标转图册米制坐标为 (x+99,z+111)。
let truckSX,doorSX,coatSX,breadSX;
function heightSX(x,z){
 const bank=sm(18,28,z)*sm(49,40,z);
 const bend=34+1.15*sin((x-6)*.145);
 const dz=Math.abs(z-bend);
 // A broken watercourse with gently graded ways out under the west apron and east orchard.
 const ramp=wave(x,z,-9,30,5,9)+wave(x,z,19,30,4,8);
 const trench=sm(7.6+3*ramp,2.65,dz)*sm(30,17,Math.abs(x-5));
 const berm=bank*(1-trench)*(.92+.22*cos(.34*x))*(1-.97*ramp);
 const hill=10.5*wave(x,z,-62,-4,19,28)*sm(25,47,-x)+5.2*sm(42,74,x);
 const south=sm(43,66,z)*(4+1.4*cos(.1*x));
 const north=sm(-48,-83,z)*(8+2.3*cos(.14*x)+sin(.12*z))+sm(-91,-139,z)*14;
 const valley=sm(-32,-41,z)*sm(-60,-51,z);
 const y=berm-1.95*trench+south+(hill+north)*(1-valley)-valley*3.4;
 return D24BANK?banksY24(x,z,y):y
}
function buildLandSX(){
 const Y=heightSX, F=fieldBox, wood=0x77412b, dark=0x54392d, tan=0xb87141, metal=0x454447, straw=0xf7bd52;
 const local={...env,height:Y},flora=createFlora(local),props=createMillProps({...local,animate:()=>{}});
 const box=(g,x,y,z,w,h,d,c,i=.015)=>{
  const m=env.mesh(g,new T.BoxGeometry(w,h,d),c,i);m.position.set(x,y,z);return m
 };
 const drum=(g,x,y,z,r,h,c,axis='y',ink=.012,n=14)=>{
  const m=env.mesh(g,new T.CylinderGeometry(r,r,h,n),c,ink);
  m.position.set(x,y,z);if(axis==='z')m.rotation.x=PI/2;if(axis==='x')m.rotation.z=PI/2;return m
 };
 const lump=(g,x,y,z,w,h,d,c,i=.02)=>{
  const geo=new T.SphereGeometry(1,10,6);geo.scale(w/2,h/2,d/2);
  const m=env.mesh(g,geo,c,i);m.position.set(x,y,z);return m
 };
 const solid=(x,y,z,w,h,d,c,id='wall',ink=.021)=>{
  sxBox(x,y,z,w,h,d,id);return F(x,y,z,w,h,d,c,ink)
 };
 // Preserve 01b procedural RNG, collision registration, terrain contacts and
 // canopy data. Retire only the replaced meshes before the shared stage batch.
 function retire(first,key){
  if(!m6HasArt(key))return;
  while(stage.children.length>first)stage.remove(stage.children[stage.children.length-1])
 }
 function transport(){
  const g=new T.Group(),axles=[],green=0x78824d,pale=0xacac72,shade=0x535b42,tyre=0x383437,glass=0x485b62;
  const b=(x,y,...dims)=>box(g,x,y+.54,...dims);
  b(0,1.08,0,6.73,.27,2.46,shade,.035);
  b(-1.38,1.25,0,3.98,.12,2.51,0x8d5839);
  b(1.33,1.47,0,1.51,.66,2.36,green,.038);
  b(1.33,2.25,0,1.36,1,2.19,glass);
  b(1.33,2.83,0,1.62,.19,2.48,green,.03);
  b(2.72,1.47,0,1.24,.67,1.83,green,.025);
  b(2.66,1.86,0,1.33,.13,1.93,0x939759,.02);
  b(3.32,1.07,0,.15,.25,2.57,metal);
  b(3.35,1.52,0,.07,.56,1.26,tyre);
  for(let j=-4;j<=4;j++)b(3.393,1.51,j*.136,.035,.48,.049,pale,.005);
  b(2.02,2.24,0,.07,.94,.07,green);
  for(const s of [-1,1]){
   b(-1.39,1.77,1.2*s,3.93,.91,.10,wood);
   for(let j=0;j<4;j++)b(-1.39,1.434+j*.23,1.25*s,3.94,.2,.06,j%2?0xa76d43:0xb77b4a,.009);
   for(const x of [-3.28,-2.01,-.73,.51]){
    b(x,1.76,1.30*s,.1,.99,.068,shade);
    for(const y of [1.43,2.11])drum(g,x,y+.54,1.341*s,.035,.023,0xbdb8a4,'z',.005,6)
   }
   b(.68,2.25,1.105*s,.13,.95,.16,green);b(2,2.25,1.105*s,.145,.95,.16,green);
   b(1.26,1.52,1.195*s,1.07,.55,.045,green);
   b(1.07,1.66,1.236*s,.22,.054,.045,pale);
   b(1.12,2.32,1.099*s,.065,.58,.008,0x82969a,.003).rotation.z=-.45;
   b(1.93,2.12,1.21*s,.08,.055,.35,metal);
   b(1.93,2.21,1.38*s,.09,.31,.21,shade);
   for(const x of [-2.1,2.1]){
    const wheel=D24BANK?new T.Group():g;
    const ring=(a,h,z,...args)=>drum(wheel,a+(D24BANK?0:x),h+(D24BANK?0:.75),s*(z-(D24BANK?1.13:0)),...args);
    ring(0,0,1.13,.75,.40,tyre,'z',.024,24);
    ring(0,0,1.34,.37,.05,0x292832,'z',.014);
    ring(0,0,1.378,.30,.054,green,'z');
    ring(0,0,1.416,.126,.069,shade,'z');
    for(let j=0;j<6;j++)ring(.215*cos(j*PI/3),.215*sin(j*PI/3),1.41,.03,.029,pale,'z',0,6);
    if(D24BANK){
     const axle=new T.Group(),spin=group(axle);
     axle.position.set(x,.75,1.13*s);axle.userData.axle24=axles.length+1;
     batch(wheel,spin,true);axles.push(axle)
    }
    b(x,1.038,s*1.17,1.68,.105,.46,green);
   }
   for(let j=0;j<5;j++)b(2.54+j*.135,1.562,s*.921,.057,.235,.028,shade,.004);
   drum(g,3.32,2.046,s*.89,.185,.175,shade,'x');
   drum(g,3.425,2.046,s*.89,.14,.07,0xffd788,'x');
   drum(g,-3.373,1.69,s*.89,.076,.05,0xd65539,'x')
  }
  for(const x of [-3.314,.524])for(let j=0;j<4;j++)b(x,1.43+.23*j,0,.115,.222,2.41,0x99633c);
  truckSX=group(scene,0,0,0);truckSX.name='河谷运输队 · 粮车';batch(g,truckSX,true);
  for(const axle of axles)truckSX.add(axle);
  const d=new T.Group(),u=(...dims)=>box(d,...dims);
  u(0,1.4,0,.1,2.8,2.36,0x26495c);
  for(let j=0;j<8;j++){
   const z=-1.0325+j*.295;
   u(0,1.4,z,.141,2.793,.286,[0x36799b,0x3986a8,0x438cab][j%3],.005);
   for(let k=0;k<4;k++)u(.072,rr(.09,2.67),z+rr(-.1,.1),.006,rr(.05,.22),rr(.012,.038),k===0?0xbd8b5b:0x6199ac,0)
  }
  for(const y of [.32,2.46]){
   u(-.089,y,0,.073,.17,2.285,0x316783);
   u(.09,y,-.77,.052,.134,.80,metal);
   for(const z of [-1.08,-.75,-.48])drum(d,.123,y,z,.033,.02,0x997b53,'x',0,8)
  }
  for(let j=0;j<7;j++){
   const y=.86+j*.12;
   u(-.074,y,-.805,.008,.022,j%2?.225:.365,0xffdf9a,0);
   u(-.074,y+.025,-.573,.008,.078,.021,0xf8e8c5,0).rotation.x=-.28
  }
  u(.084,1.19,.93,.04,.324,.14,metal);drum(d,.156,1.22,.93,.065,.151,0xe2ab58,'x');
  doorSX=group(scene,-12,0,0);doorSX.name='蓝门 · 内侧有身高刻线';batch(d,doorSX,true)
 }
 function roof(x,z,w,d,y,red=true){
  const slope=red?.38:.29, half=d*.5+.56, length=half/cos(slope);
  const color=red?[0xc65236,0xd46443,0xd7653c,0xe0774c]:[0x666c66,0x777b6d,0x7d8579,0x828477];
  for(const s of [-1,1]){
   F(x,y+length*.5*sin(slope),z+s*half*.5,w+1.08,.18,length,wood,.024).rotation.x=s*slope;
   for(let j=0;j<7;j++){
    const f=(j+.5)/7, yy=y+(1-f)*length*sin(slope)+.13;
    F(x,yy,z+s*half*f,w+1.22,.12,length/7+.115,color[j%4],.012).rotation.x=s*slope*1.16
   }
   F(x,y-.054,z+s*half,w+1.16,.237,.18,dark);
   for(let j=-4;j<=4;j++)F(x+j*w*.111,y-.174,z+s*(half-.42),.21,.244,.78,tan,.012)
  }
  for(const s of [-1,1]){
   const xx=x+s*(w/2-.08),rise=(d/2)*Math.tan(slope);
   const tri=new T.Shape();tri.moveTo(-d/2,0);tri.lineTo(0,rise);tri.lineTo(d/2,0);tri.closePath();
   const end=env.mesh(stage,new T.ExtrudeGeometry(tri,{depth:.165,bevelEnabled:false}),red?0xe8b783:0xa17148,.012);
   end.position.set(xx-.083,y,z);end.rotation.y=PI/2;
   F(xx+.12*s,y,z,.22,.24,d+.25,wood);F(xx+.12*s,y+rise*.5,z,.2,rise,.21,wood)
  }
  drum(stage,x,y+length*sin(slope)+.145,z,.149,w+1.38,red?0xb84a2f:metal,'x');
  sxBox(x,y+.06,z,w+1,.2,d+1,'roof')
 }
 // Each cutout is made of separate solid piers, lintel and sill.
 function room(x,z,w,d,shed){
  const facadeStart=stage.children.length;
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
  const c=shed?0xb87848:0xf1d09a, h=4;
  function panel(xx,zz,along,a,b,lo=0,hi=h,tag='wall'){
   if(b<=a||hi<=lo)return;
   const X=along?(a+b)/2:xx,Z=along?zz:(a+b)/2,W=along?b-a:.26,D=along?.26:b-a;
   solid(X,(lo+hi)/2,Z,W,hi-lo,D,c,tag);
   if(shed){
    const count=Math.ceil((b-a)/.47);
    for(let i=1;i<count;i++){
     const t=a+(b-a)*i/count;
     F(along?t:X,(lo+hi)/2,along?Z:t,along?.026:.275,hi-lo,along?.275:.026,0x815133,0)
    }
   }
   if(lo===0){
    F(X,.165,Z,W+.052,.33,D+.052,0xa18771,.012);
    F(X,.368,Z,W+.095,.097,D+.095,wood,.008)
   }
  }
  const win=shed?1.4:1.7,top=shed?2.66:2.78;
  panel(l,0,false,n,-win);panel(l,0,false,win,s);
  panel(l,0,false,-win,win,0,.84,shed?'sill':'scale-window');panel(l,0,false,-win,win,top);
  for(const a of [-1,1])F(l,(top+.84)/2,a*(win+.061),.4,top-.74,.15,wood);
  F(l,.785,0,.5,.11,2*win+.45,tan);F(l,top+.096,0,.44,.21,2*win+.52,wood);
  for(const sign of [-1,1]){
   const shutterZ=sign*(win+.86);
   F(l-.184,1.67,shutterZ,.106,1.75,1.17,shed?0x845334:0x7d8e66);
   for(const yy of [1.1,2.23])F(l-.254,yy,shutterZ,.072,.112,1.21,dark,.01)
  }
  panel(0,n,true,l,r);
  // South-facing openings let passers-by check the hanging coat and clerk's table.
  // Cut out the actual wall and retain a sill. This exposes the room in both directions.
  function sideLight(a,b,mid){
   const left=mid-1.07,right=mid+1.07;
   panel(0,s,true,a,left);panel(0,s,true,right,b);
   panel(0,s,true,left,right,0,1.06,'sill');panel(0,s,true,left,right,2.61);
   for(const sign of [-1,1])F(mid+1.132*sign,1.84,s,.124,1.6,.322,wood,.013);
   F(mid,1.01,s,2.49,.094,.428,tan,.013);F(mid,2.69,s,2.46,.153,.387,dark,.013);
   if(shed){
    for(let i=0;i<2;i++)F(right+.58,1.26+i*.38,s+.185,1.04,.311,.089,i?0x8b522d:0xb87739,.009).rotation.z=.11-i*.14
   }else{
    F(mid,2.91,s+.27,2.72,.151,.66,0x834831,.014).rotation.x=.24;
    for(const sign of [-1,1])F(mid+1.139*sign,2.71,s+.27,.11,.463,.1,wood,.01).rotation.x=.68
   }
  }
  if(shed){
   if(SX_LOOK)sideLight(l,r,-20.44);else panel(0,s,true,l,r);
   panel(r,0,false,n,-1.2);panel(r,0,false,1.2,s);panel(r,0,false,-1.2,1.2,2.82);
   for(const a of [-1,1])F(r,1.43,1.304*a,.45,2.86,.204,dark);
   F(r,2.966,0,.43,.29,3.24,wood);
   for(let j=-4;j<=4;j++)F(x+j*.99,.009,z,.979,.016,d-.19,j%2?0x916039:0x9a6b45,0)
  }else{
   panel(r,0,false,n,s);
   panel(0,s,true,l,16.4);
   if(SX_LOOK)sideLight(19.6,r,22);else panel(0,s,true,19.6,r);
   panel(0,s,true,16.4,19.6,3.1);
   for(const a of [-1,1])F(18+1.72*a,1.55,s,.24,3.1,.42,wood);
   F(18,3.253,s,4,.305,.44,wood);F(18,3.438,s+.653,5.09,.149,1.43,0xae5034).rotation.x=.205;
   F(x,.001,z,w-.19,.012,d-.21,0xba9678,0);
   for(let i=0;i<25;i++)F(rr(20.23,r-.6),rr(.51,1.31),s+.132,rr(.13,.46),rr(.046,.12),.026,0xdbad7f,0)
  }
  for(const X of [l,r])for(const Z of [n,s])F(X,2,Z,.394,4,.394,wood);
  for(const Z of [n,s])F(x,3.72,Z,w+.23,.304,.39,wood);
  contact(x,z,w*.69,d*.671);roof(x,z,w,d,h);
  retire(facadeStart,shed?'barn':'house')
 }
 function workshop(){
  const workshopStart=stage.children.length;
  roof(3,12.5,12,7,4.35,false);
  for(const x of [-2.87,8.87])for(const z of [9.14,15.86]){
   solid(x,2.15,z,.28,4.3,.28,wood,'post');
   F(x,.272,z,.43,.54,.43,0xaca092);F(x,3.74,z,.38,.27,.38,tan);
   F(x+(x<0?.57:-.57),3.771,z,.167,1.494,.225,tan).rotation.z=x<0?-.8:.8
  }
  for(const z of [9.14,15.86])F(3,4.1,z,12.48,.36,.386,dark);
  if(SX_LOOK)rearBaySX(solid,F);
  else{
   solid(3,1.74,15.91,11.68,3.48,.166,0x976844);
   for(let j=0;j<20;j++)F(-2.56+j*.585,1.758,15.91,.028,3.51,.186,wood,0);
   for(const y of [.38,2.91])F(3,y,15.91,11.67,.195,.235,wood);
  }
  solid(6.87,.562,15.23,2.69,1.124,1.083,wood,'bench');
  F(6.87,1.132,15.23,2.905,.11,1.24,tan);
  for(let j=0;j<4;j++){
   F(6.14+j*.52,2.26,15.72,.087,.72,.098,j===1?tan:metal);
   F(6.14+j*.52,2.61,15.72,.315,.135,.174,metal)
  }
  for(let j=0;j<3;j++){
   const ring=env.mesh(stage,new T.TorusGeometry(.493,.162,7,18),0x3e393a,.013);
   ring.position.set(-1.98,.19+j*.331,14.87);ring.rotation.x=PI/2
  }
  sxBox(-1.98,.52,14.87,1.26,1.04,1.26,'tyres');
  contact(3,12.5,7.46,4.97);
  retire(workshopStart,'garage')
 }
 function sack(x,y,z,sz=1){
  lump(stage,x,y+.267*sz,z,1.21*sz,.595*sz,.812*sz,0xe9bc73);
  lump(stage,x+.568*sz,y+.31*sz,z,.229*sz,.227*sz,.31*sz,0xc4905d);
  drum(stage,x+.485*sz,y+.307*sz,z,.165*sz,.061*sz,wood,'x',0)
 }
 function furnishings(){
  const hearthStart=stage.children.length;
  // A cold hearth, a stack of roundwood, a jacket, no free bed or bonfire.
  solid(-20,.665,-3.19,1.97,1.33,1.204,0x968075,'stove');
  F(-20,.546,-2.574,1.29,.851,.053,0x44342c);F(-20,1.393,-3.19,2.167,.163,1.417,0xa68a6b);
  drum(stage,-20,2.655,-3.38,.241,2.682,metal);
  for(let j=0;j<4;j++)drum(stage,-20+rr(-.45,.45),.158,-2.574,.086,.413,0x534134,'x',0);
  for(let j=0;j<5;j++)for(let k=0;k<3;k++){
   const x=-19.14+j*.584,y=.305+k*.49,z=3.75+rr(-.042,.042);
   drum(stage,x,y,z,.293,1.683,wood,'z');
   drum(stage,x,y,z-.847,.224,.023,0xe1a366,'z')
  }
  sxBox(-17.97,.78,3.75,2.953,1.56,1.712,'logs');
  retire(hearthStart,'barn');
  if(SX_LOOK){
   solid(-20.44,2.393,4.73,2.38,.137,.162,wood,'rack');
   for(const sign of [-1,1])F(-20.44+sign*1.14,2.393,4.844,.12,.142,.29,dark,.009)
  }else F(-20.67,2.393,4.73,1.72,.137,.162,wood);
  const coat=new T.Group();
  lump(coat,-20.59,1.589,4.455,.925,1.702,.458,0x697765);
  for(const s of [-1,1]){
   lump(coat,-20.59+s*.476,1.637,4.442,.306,1.315,.365,0x536457).rotation.z=s*.212;
   box(coat,-20.59+s*.142,2.127,4.28,.229,.269,.139,0xb3a47a).rotation.z=-s*.647
  }
  for(let j=0;j<4;j++)drum(coat,-20.59,1.139+j*.222,4.223,.033,.039,straw,'z',0);
  coatSX=group(scene);coatSX.name="旧外套";batch(coat,coatSX,true);
  for(let i=0;i<74;i++)F(rr(-21.53,-16.2),.033,rr(2.451,4.51),rr(.19,.65),.019,.025,straw,0,rr(0,PI));
  const ledgerStart=stage.children.length;
  solid(22,.608,2.8,2.56,1.216,1.404,wood,'table');
  F(22,1.245,2.8,2.764,.129,1.566,tan);
  // The movable waybill is the only document, even with fallback furnishings.
  F(21.175,1.383,2.951,.665,.138,.807,0x614138,.017,-.148);
  F(21.175,1.462,2.951,.32,.008,.22,0xefd58c,0,-.148);
  for(const y of [1.368,1.814])drum(stage,22.953,y,3.129,.186,.119,metal);
  drum(stage,22.953,1.596,3.129,.142,.372,0xffdb82);
  retire(ledgerStart,'house');
  const scaleStart=stage.children.length;
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)sack(-6.23+i*1.223,0,-8.43+j*.805);
  sxBox(-5,.25,-8.021,3.65,.50,1.63,'grain');contact(-5,-8.021,2.31,1.27);
  solid(-8,.152,-7,1.65,.304,1.446,metal,'scale');
  solid(-8.741,.832,-7,.174,1.664,.211,metal,'scale');
  drum(stage,-8.741,1.676,-7,.47,.27,metal,'z');drum(stage,-8.741,1.676,-6.854,.38,.032,0xffe4b4,'z');
  for(let j=-4;j<=4;j++)F(-8.741+.323*sin(j*.437),1.676+.323*cos(j*.437),-6.828,.02,.069,.011,metal,0).rotation.z=-j*.437;
  F(-8.801,1.796,-6.817,.034,.333,.023,0xb33828,.006).rotation.z=.408;
  sack(-8.02,.31,-7,.83);
  retire(scaleStart,'square');
  const bun=new T.Group();
  lump(bun,-7.93,.405,-6.458,.493,.199,.295,0xecc394);
  for(let j=-1;j<=1;j++)box(bun,-7.93+j*.097,.493,-6.458,.021,.014,.111,0xb17b47,0).rotation.y=.31;
  breadSX=group(scene);breadSX.name="半块冷饼";batch(bun,breadSX,true)
 }
 function ditch(){
  // The overturned cart is empty. Its broken axle, one wheel and dragging tracks point west.
  const centerX=SX_LOOK?3.54:4.55,centerZ=31.42,y=Y(centerX,centerZ);
  const cart=group(stage,centerX,y+1.164,centerZ);
  cart.rotation.set(.165,-.18,-1.896,'YXZ');
  for(let i=0;i<6;i++){
   box(cart,-.98+.387*i,0,0,.378,.142,3.14,one([tan,0xa15b38,0x945330]),.012);
   for(const s of [-1,1])drum(cart,-.98+.387*i,-.08,s*1.302,.036,.03,metal,'y',0,6)
  }
  for(const s of [-1,1]){
   box(cart,1.098*s,.123,0,.126,.344,3.283,wood);
   for(let j=0;j<3;j++)box(cart,s*1.075,.412+j*.243,.067,.109,.213,3.03,j===1?0xa4673e:0xc88751);
   for(const z of [-1.346,1.346])box(cart,s*1.152,.458,z,.127,1.276,.118,dark);
   box(cart,.72*s,-.129,-.068,.19,.202,3.499,dark);
   box(cart,.72*s,-.129,1.931,.156,.194,s<0?1.36:.774,tan).rotation.x=.131
  }
  drum(cart,0,-.4,0,.127,2.938,dark,'x');
  const wheel=(g,x,y,z,r)=>{
   const m=group(g,x,y,z);m.rotation.y=r;
   for(const [R,w,c] of [[.909,.091,metal],[.832,.088,tan]]){
    const ring=env.mesh(m,new T.TorusGeometry(R,w,7,24),c,.014);ring.rotation.y=PI/2
   }
   for(let j=0;j<6;j++)box(m,0,0,0,.121,1.651,.087,wood).rotation.x=j*PI/6;
   drum(m,0,0,0,.226,.387,tan,'x');drum(m,0,0,0,.131,.459,metal,'x');return m
  };
  wheel(cart,-1.364,-.401,0,0);
  wheel(stage,1.655,Y(1.655,32.59)+.265,32.59,.348).rotation.z=1.395;
  sxBox(centerX-.04,y+1.239,centerZ,1.716,2.478,3.22,'wreck');
  sxBox(1.655,Y(1.655,32.59)+.23,32.59,1.83,.46,1.85,'wheel');
  contact(centerX,centerZ,1.6,2.36);contact(1.655,32.59,1.081,1.099);
  for(let j=0;j<25;j++){
   const x=rr(-2.91,4.46),z=rr(31.6,34.11);
   F(x,Y(x,z)+.033,z,rr(.077,.174),.056,rr(.216,.778),one([wood,tan,dark]),.007,rr(-1.27,1.82))
  }
  for(let j=0;j<11;j++){
   const x=rr(1.9,5.7),z=rr(34.056,35.005);
   lump(stage,x,Y(x,z)+.016,z,rr(.16,.647),.017,.044,0xbac8ac,0)
  }
  for(let i=0;i<67;i++){
   const x=rr(-14,23),z=34+1.15*sin((x-6)*.145)+(rand()>.47?1:-1)*rr(2.5,4.37);
   if(Math.abs(x+9)<2||Math.abs(x-19)<1.85||Math.abs(x-5)<2.5)continue;
   const yy=Y(x,z);
   pebble(x,yy-.018,z,rr(.087,.436),one([0xaa8b68,0x8f7359,0xc08e65]));
   for(let k=0;k<3;k++)F(x+rr(-.2,.2),yy+.187,z,.052,rr(.393,.813),.041,one([0xb99041,0x9eac39,0x86a243]),0).rotation.z=rr(-.31,.33)
  }
  // Fire-scarred fringe of the lane. No invisible continuous barrier across the gaps.
  for(const [x,z,r] of [[-8.1,19.2,1.37],[10.65,20.15,1.19],[-25,8.11,1.41],[24,-10.35,1.7]]){
   spot(x,z,r,r*.84,'#715139c2');spot(x,z,.704*r,.623*r,'#4a3e35c9');
   for(let j=0;j<19;j++){
    const xx=x+r*rr(.81,1.213)*cos(j*.331),zz=z+r*rr(.61,.951)*sin(j*.331);
    pebble(xx,Y(xx,zz),zz,rr(.143,.386),one([0x594134,0x94684b,0x7a5943]))
   }
  }
 }
 function boundary(){
  function wall(x,z,n,h){
   const w=1.417,wallStart=stage.children.length;
   for(let j=0;j<h;j++)for(let k=0;k<n;k++){
    const a=x+(k+.5)*w;
    stoneBlock(a,.221+j*.442,z+rr(-.028,.028),w-.027,.439,.675,rr(-.031,.031))
   }
   retire(wallStart,'square');
   sxBox(x+n*w/2,h*.221,z,n*w,h*.442,.665,'stone');contact(x+n*w/2,z,n*.812,.621)
  }
  wall(-20,16.81,6,3);wall(-6.65,16.81,3,2);wall(9.32,15.942,5,3);
  wall(9.46,-8.849,4,3);wall(-24.07,-7.95,5,2);wall(25.91,1.58,5,3);
  // The outer fence has gaps where the tow team hauled the damaged cart through.
  function rail(x,z,n,scarred=false){
   for(let k=0;k<=n;k++){
    const X=x+k*2.04,y=Y(X,z),h=k===n&&scarred?.62:1.32;
    solid(X,y+h*.5,z,.186,h,.192,wood,'fence');
    F(X,y+h+.028,z,.214,.053,.214,scarred?0x594431:tan,.009);
    if(k===n)break;
    const yy=Y(X+2.04,z);
    for(let j=0;j<2;j++){
     if(scarred&&j===1&&k===n-1)continue;
     F(X+1.02,(y+yy)*.5+.43+j*.559,z+.073,2.084,.177,.097,scarred?0x72442f:0xb06837,.014).rotation.z=Math.atan2(yy-y,2.04)
    }
    sxBox(X+1.02,(y+yy)*.5+.428,z+.073,2.04,.18,.097,'rail');
    if(!scarred||k!==n-1)sxBox(X+1.02,(y+yy)*.5+.987,z+.073,2.04,.18,.097,'rail')
   }
  }
  rail(-37.104,11.404,5,true);rail(-.925,23.82,SX_LOOK?2:3,true);rail(23.12,22.016,6);
  rail(-32,-17.09,11);rail(16.617,-17.416,7)
 }
 function wheat(x,z,w,d){
  // Four colours, one geometry each. Thin two-sided blades and ears share vertex buffers.
  const blades=[[],[],[],[]],ind=[[],[],[],[]],colors=[0xd59532,0xf4b438,0xffce54,0xffe294];
  function quad(k,a,b,c,d){
   const i=blades[k].length/3;blades[k].push(...a,...b,...c,...d);
   ind[k].push(i,i+1,i+2,i+2,i+3,i,i+2,i+1,i,i,i+3,i+2)
  }
  pen.fillStyle='#d7a34c';pen.fillRect(x,z,w,d);
  for(let i=0;i<w;i+=.324)for(let j=0;j<d;j+=.338){
   if(rand()<.134)continue;
   const X=x+i+rr(-.152,.151),Z=z+j+rr(-.13,.132);
   const y=Y(X,Z)-.062,H=rr(.591,.971),a=rr(0,PI),u=.061*cos(a),v=.061*sin(a),s=rr(-.112,.129);
   quad(rand()<.52?1:0,[X-u,y,Z-v],[X+u,y,Z+v],[X+s+u*.6,y+H,Z+v*.6],[X+s-u*.6,y+H,Z-v*.6]);
   quad(rand()<.68?2:3,[X+s-u*.76,y+H-.09,Z-v*.76],[X+s+u*.76,y+H-.09,Z+v*.76],[X+s*1.29+u*.26,y+H+.161,Z+v*.26],[X+s*1.29-u*.26,y+H+.161,Z-v*.26])
  }
  for(let i=0;i<4;i++){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(blades[i],3));g.setIndex(ind[i]);
   const normal=new Float32Array(blades[i].length);for(let j=1;j<normal.length;j+=3)normal[j]=1;
   g.setAttribute('normal',new T.BufferAttribute(normal,3));
   const m=env.mesh(stage,g,colors[i]);m.userData.softSight353=true
  }
 }
 function plantings(){
  const tree=(x,z,s,t)=>{
   if(D24BANK&&(z< -20||x< -38||x>39)&&z<46)return;
   const treeVisual=flora.tree(x,z,s,t);contact(x,z,1.45*s,.96*s);
   if(SX_LOOK&&x>=-42&&x<=43&&z>=-24&&z<=49)registerCrownSX(treeVisual,x,z,s,t);
   if(x>=-38&&x<=39&&z>=-20&&z<=45){
    const w=s*(t==='poplar'?.51:t==='oak'?.86:.62);
    sxBox(x,Y(x,z)+2.72*s,z,w,5.44*s,w,'trunk')
   }
  };
  for(const [x,z,s,t] of [[-25,3.31,.94,'poplar'],[-13.044,9.41,.843,'apple'],[SX_LOOK?14.15:13.187,11.43,.97,'apple'],
    [-31.034,-6.14,.97,'oak'],[-3.59,-16.29,1.01,'poplar'],[10.834,-16.275,.952,'poplar'],
    [27.91,-4.781,.95,'oak'],[-23.41,26.67,1.004,'apple'],[-16.6,25.88,.872,'poplar'],
    [14.314,24.19,.91,'poplar'],[21.764,27.27,.885,'apple'],[-14.62,39.49,.924,'oak'],
    [3.567,43.34,.893,'apple'],[24.45,38.59,.853,'oak']])tree(x,z,s,t);
  for(let j=0;j<3;j++)for(let k=0;k<4;k++)tree(25.332+j*5.68+rr(-.27,.39),10.887+k*4.9+rr(-.29,.48),rr(.69,.849),'apple');
  for(let i=0;i<76;i++){
   const x=rr(-82,81),z=rr(-114,-21);
   if((z< -35&&z> -54)||Math.abs(x-2)<8||Math.abs(x+44)<7||Math.abs(x-67)<6)continue;
   tree(x,z,rr(.68,1.342),one(['poplar','oak','pine']))
  }
  for(let i=0;i<24;i++){
   const x=i%2===0?rr(43,67):rr(-81,-45),z=rr(-24,59);
   if(Math.abs(z-(34+(x-6)*.56))>8)tree(x,z,rr(.74,1.46),one(['oak','poplar','pine']))
  }
  for(let i=0;i<29;i++)tree(rr(-63,72),rr(49,68),rr(.74,1.38),one(['oak','poplar','pine']));
  for(const [x,z] of [[-22.5,4.86],[-15,5.9],[-13,7.92],[13.8,10],[16.1,10.8],[14.1,-5],[24.6,3.16],[10.4,16.9],
    [-4.33,17.066],[-11.6,17.4],[-25,23.65],[-18.59,25.539],[-17,36.56],[14.13,25.81],[16.71,23.66],[26.412,32.87]]){
   flora.bush(x,z,rr(.68,1.08));contact(x,z,1.12,.831)
  }
  for(let i=0;i<109;i++){
   const x=rr(-42,44),z=rr(-19,47);
   if(Math.abs(x)<25&&z<17||Math.abs(z-34)<3.85||Math.abs(z-6.2)<3||Math.abs(z+13)<3)continue;
   flora.flowers(x,z,rr(.67,1.43),i%2)
  }
  wheat(-36.45,12.16,10.1,9.52);wheat(-.58,19.34,7.66,4.12);
  wheat(-34.38,-9.78,7.1,8.22);wheat(28,-8.92,9.548,9.94);
  wheat(-28.77,-29.41,14.77,9.6);wheat(11.24,-28.177,11.906,7.95)
 }
 function skyline(){
  const mill=props.mill(-62,-4,.872,1.16);
  const sails=mill.children.find(c=>c.userData.dynamic);
  // Three intact sails and a splintered spar. The mill is idle, the village has been requisitioned.
  if(sails){
   sails.userData.dynamic=false;
   sails.remove(sails.children.filter(c=>c.isGroup)[1]||sails.children[1]);
   box(sails,-.694,0,0,1.64,.23,.25,wood);
   box(sails,-1.64,.021,0,.42,.125,.127,tan).rotation.z=.176
  }
  const stone=0xffe6b5;
  function cottage(x,z,w,d,h,church=false){
   const y=Y(x,z)-.57;
   F(x,y+h/2,z,w,h,d,stone,.034);
   for(let j=-1;j<=1;j++){
    const a=x+j*w*.317;
    F(a,y+h*.456,z+d/2+.044,1.437,2.499,.132,0x5a4d47);
    F(a,y+h*.468,z+d/2+.135,.122,2.54,.072,tan);
    F(a,y+h*.537,z+d/2+.135,1.53,.12,.072,tan)
   }
   for(const s of [-1,1])F(x,y+h+.351,z+s*d*.246,w+1,.306,d*.638,0xcc5534).rotation.x=s*.44;
   if(church){
    F(x,y+6.376,z+d*.342,4.027,12.752,3.93,0xf9e5bd);
    F(x,y+10.473,z+d*.342+2,1.298,2.442,.223,0x4e463f);
    const cap=env.mesh(stage,new T.ConeGeometry(3.49,8.25,4),0x60687c,.07);
    cap.position.set(x,y+16.465,z+d*.342);cap.rotation.y=PI/4;
    F(x,y+21.031,z+d*.342,.161,2.097,.193,wood);F(x,y+21.311,z+d*.342,1.165,.169,.21,wood)
   }
  }
  cottage(2,-86,11,12,7.7,true);
  if(D24BANK){whitebox24({F,solid,box,drum,lump,cottage,flora,contact});return}
  for(const [x,z] of [[-12,-80],[-29,-82],[14,-81],[22,-74],[33,-78],[-51,-64],[-38,-60],[76,-64],[59,-64],[-60,-21]])cottage(x,z,rr(7.4,9.4),rr(6.7,8.3),rr(4.89,6.69));
  F(0,-1.674,-46.2,204,.177,13.597,0x639caa,0);
  for(const [x,w,c] of [[-44,4.174,wood],[67,8.618,0xba9f85]]){
   F(x,-.215,-46,w,.511,28,c);
   for(const s of [-1,1]){
    F(x+s*w*.483,.824,-46,.24,.289,28,c);
    for(let i=0;i<9;i++)F(x+s*w*.483,-1.13,-32-i*3.5,.53,4.51,.58,c)
   }
  }
 }
 function details(){ditch();boundary();plantings();skyline();if(SX_LOOK)perchesSX(solid,F,drum,lump)}
 function soil(){
  pen.fillStyle='#a0b849';pen.fillRect(-104,-268,210,346);
  for(let i=0;i<4100;i++)spot(rr(-85,85),rr(-107,66),rr(.31,5.46),rr(.12,1.38),one(['#68923730','#b3c53561','#e8ca464a','#61942c28']));
  for(let j=0;j<5;j++)spot(0,0,17-j*.66,12.8-j*.66,'#d9905988');
  function track(points,w,col){
   pen.lineWidth=w;pen.lineJoin='round';pen.lineCap='round';pen.strokeStyle=col;
   pen.beginPath();for(const p of points)pen.lineTo(...p);pen.stroke()
  }
  const east=[[-14,0],[0,0],[8,6.2],[42,6.2],[56,2],[67,-13],[67,-50]];
  const north=[[-44,-48],[-43,-21],[-31,-13],[59,-13],[67,-15]];
  const rim=[[-58,17],[-25,13],[-11,10],[-8,6],[-3,5]];
  for(const road of [east,north,rim]){
   const w=road===rim?2.86:5.406;
   track(road,w+.9,'#d5975088');track(road,w,'#dfa568');
   for(const s of [-1,1])track(road.map(([x,z])=>[x,z+s*1.15]),.238,'#ab653c55')
  }
  if(D24BANK)bankTracks24(track);
  const canal=[];
  for(let x=-21;x<33;x+=.57)canal.push([x,34+1.15*sin((x-6)*.145)]);
  track(canal,8.33,'#a88649aa');track(canal,6.47,'#aa7752');track(canal,3.04,'#906746');
  track([[-9,36],[-9,27],[-12,21],[-12,11]],2.4,'#d5a058ba');
  track([[19,36],[19,26],[22,21],[21,7]],2.3,'#d8a260c7');
  for(let j=0;j<2400;j++){
   const x=rr(-46,47),z=rr(-24,46);
   spot(x,z,rr(.04,.32),rr(.03,.12),one(['#fff1b449','#653a1c52','#86492729','#b7714139']),rr(-.76,.76))
  }
  for(let j=0;j<34;j++)spot(rr(1.2,7),rr(34.12,35.23),rr(.19,.89),rr(.078,.263),'#5058528a');
  for(const [x,z] of [[-16,3],[-9,-7],[17,4],[-2,10],[8,14],[22,17],[10,33]])contact(x,z,1.1,.62)
 }
 function ground(){
  const tex=new T.CanvasTexture(linen);tex.anisotropy=4;
  const g=new T.PlaneGeometry(span,landDepth35,308,514);
  g.rotateX(-PI/2);g.translate(0,0,74.4-landDepth35/2);
  const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,Y(p.getX(i),p.getZ(i)));
  g.computeVertexNormals();
  bindGroundSX(g,Y);
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:tex,emissive:0x100903}));
  mesh.receiveShadow=true;scene.add(mesh)
 }
 soil();transport();room(-17,.5,10,9,true);room(19,0,10,8,false);workshop();furnishings();
 details();
 ground()
}
