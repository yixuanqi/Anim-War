// An open-front cottage, assembled in local coordinates and batched by finish.
// North (-Z) is the rear wall. All clearances are expressed at rabbit scale.
function makeFarmRoom(interior){
 const sites=[
  {kind:'pantry',x:-5.7,z:-3.33,fx:-5.7,fz:-4.61,y:1.4,label:'食物柜'},
  {kind:'rack',x:-2.42,z:-3.42,fx:-2.42,fz:-4.79,y:.86,label:'柴堆'},
  {kind:'hearth',x:.35,z:-3.25,fx:.35,fz:-4.8,y:.21,label:'壁炉'},
  {kind:'bed',x:3.65,z:-3.3,fx:5.18,fz:-3.3,y:1.04,label:'木床',sleepPose:{x:5.78,y:1.04,z:-2.55,yaw:Math.PI}},
  {kind:'chest',x:-4.7,z:2.16,fx:-6.15,fz:2.16,y:.95,label:'储物箱'}
 ];
 const wood=0x90502b,oak=0xb66b34,rim=0xd6924a,dark=0x56301e,gold=0xf3b248,ivory=0xffefca,brick=0xb85735,blue=0x4c8586;
 const PI=Math.PI,half=PI/2;
 const lit=makeStorybookMat(0xffffff,true);lit.vertexColors=true;
 const board=new T.MeshLambertMaterial({vertexColors:true,emissive:0x090503});
 const fabric=makeStorybookMat(0xffffff,true);fabric.vertexColors=true;
 const ink=new T.MeshBasicMaterial({color:0x4d2818,side:T.BackSide});
 const windows=makeFarmWindows(interior);
 const reflection=new T.MeshBasicMaterial({color:0xffdf86,transparent:true,opacity:.15,depthWrite:false,blending:T.AdditiveBlending});
 const wick=new T.MeshBasicMaterial({color:0xffb735});
 let batches=new Map(),owner=interior;
 const cache=new Map(),u=V(),n=V(),R=new T.Matrix4();
 const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,10,7);
 function geom(g,x,y,z,w,h,d,col,edge=.015,rot=null,mat=lit){
  if(!batches.has(mat))batches.set(mat,{p:[],n:[],c:[],i:[],e:[],j:[]});
  const a=batches.get(mat),start=a.p.length/3,ie=a.e.length/3,c=new T.Color(col);
  if(rot)R.makeRotationFromEuler(new T.Euler(...rot,'YXZ'));else R.identity();
  const attrs=g.attributes;
  for(let k=0;k<attrs.position.count;k++){
   u.fromBufferAttribute(attrs.position,k);
   n.fromBufferAttribute(attrs.normal,k);
   n.set(n.x/w,n.y/h,n.z/d).transformDirection(R);
   u.set(u.x*w,u.y*h,u.z*d);
   if(edge&&g===cube){
    const v=V(u.x+Math.sign(u.x)*edge,u.y+Math.sign(u.y)*edge,u.z+Math.sign(u.z)*edge).applyMatrix4(R);
    a.e.push(v.x+x,v.y+y,v.z+z)
   }
   u.applyMatrix4(R);
   a.p.push(u.x+x,u.y+y,u.z+z);a.n.push(n.x,n.y,n.z);a.c.push(c.r,c.g,c.b);
   if(edge&&g!==cube){u.addScaledVector(n,edge);a.e.push(u.x+x,u.y+y,u.z+z)}
  }
  for(const k of g.index.array){a.i.push(k+start);if(edge)a.j.push(k+ie)}
 }
 const B=(...args)=>geom(cube,...args),O=(...args)=>geom(ball,...args);
 function C(x,y,z,r,h,c,top=1,rot=null,edge=.014,mat=lit){
  if(!cache.has(top))cache.set(top,new T.CylinderGeometry(top,1,1,12));
  geom(cache.get(top),x,y,z,r,h,r,c,edge,rot,mat)
 }
 function put(b,m,outer){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(outer?b.e:b.p,3));
  if(!outer)for(const [key,src] of [['color',b.c],['normal',b.n]])g.setAttribute(key,new T.Float32BufferAttribute(src,3));
  g.setIndex(outer?b.j:b.i);
  const obj=new T.Mesh(g,m);owner.add(obj);
  obj.castShadow=m===lit||m===fabric;obj.receiveShadow=obj.castShadow||m===board;
  if(m===reflection)obj.renderOrder=1
 }
 const movable={};
 function finish(){
  for(const [m,a] of batches){put(a,m,false);if(a.j.length)put(a,ink,true)}
 }
 function articulated(kind,x,y,z,build){
  const original=batches;
  batches=new Map();owner=movable[kind]=group(interior,x,y,z);
  build();finish();
  for(const mesh of owner.children)mesh.position.set(-x,-y,-z);
  owner=interior;batches=original
 }
 const flat=(x,z,w,d,c,y=.008,mat=board,a=0)=>B(x,y,z,w,.006,d,c,0,[0,a,0],mat);
 const yardLight=cottageYard351(B,O);
 // Plaster and mouldings, warm skirting and wide random-length floorboards.
 B(0,-.31,0,16.66,.46,12.55,dark,.035);
 B(0,-.085,0,16.4,.10,12.35,0x754125,0,null,board);
 const colors=[0xbe7f49,0xe3a968,0xd99a57,0xce8e56,0xcd8750,0xd59556,0xe2a76c];
 for(let j=0;j<15;j++){
  const z=j*.8-5.6;
  for(let a=-8.1,k=0;a<8.09;k++){
   const len=Math.min(k?4.59:1.25+(j*7%9)*.39,8.1-a);
   B(a+len/2,-.04,z,len-.021,.08,.778,colors[(j*5+k)%7],0,null,board);
   if(len>1.2){
    for(let s of [-1,1])flat(a+.136,z+s*.204,.044,.048,0x734029,.004);
    flat(a+len*.53,z+.15*Math.sin(j*k),len*.39,.019,0xb47742,.003)
   }
   a+=len
  }
 }
 B(0,3.25,-6.17,16.62,6.56,.36,0xf8d7a3,0);
 B(0,5.98,-5.94,16.55,.38,.47,wood,.024);
 B(0,.89,-5.93,16,1.77,.18,0x93552e,0);
 for(const y of [.19,1.71])B(0,y,-5.773,16,.19,.16,oak);
 for(let i=0;i<=24;i++)B(i*.64-7.68,.88,-5.825,.59,1.4,.067,i%2?0xb77742:0xc0854c,0);
 for(const x of [-7.86,-3.61,2.23,7.86])B(x,3.05,-5.8,.34,6.2,.44,wood,.023);
 for(const s of [-1,1]){
  B(s*8.17,3.24,-1.44,.36,6.56,9.19,0xf6cf95,0);
  B(s*8.17,1.06,4.58,.36,2.17,2.94,0xf6cf95);
  B(s*8,6,-1.48,.49,.36,9.45,wood);
  B(s*7.92,.89,0,.18,1.78,12,0xbc7540);
  for(const y of [.2,1.68])B(s*7.795,y,0,.18,.19,12.09,oak);
  for(const z of [-5.77,-1.68,3.06,5.92])B(7.85*s,z>4?1.08:3.06,z,.36,z>4?2.21:6.27,.38,wood);
  B(s*4.7,.073,6.05,6.85,.22,.31,wood);
  B(s*1.39,.16,6,.22,.38,.39,oak)
 }
 // A wool rug, sawtooth hem and central hooked diamond.
 flat(0,.58,6.35,4.51,0x864727,.01);
 flat(0,.54,6.31,4.38,0xffffff,.018,fabric);
 flat(0,.54,6.08,4.16,0xf6cd8b,.027);
 flat(0,.54,5.87,3.97,0xffffff,.036,fabric);
 flat(0,.54,2.07,2.07,0xffdfa1,.043,board,PI/4);
 flat(0,.54,1.78,1.78,0xffffff,.051,fabric,PI/4);
 flat(0,.54,.88,.88,0xf7c571,.057,board,PI/4);
 for(const s of [-1,1]){
  for(let i=0;i<27;i++)flat(s*3.201,-1.55+.16*i,.21,.093,ivory,.016);
  for(let i=-5;i<=5;i++)flat(i*.46,.54+s*1.68,.16,.16,0xf5bb73,.042,board,PI/4);
  for(const x of [1.76,2.49])flat(x*s,.54,.42,.42,0xf8d194,.052,board,PI/4);
 }
 flat(0,5.22,2.6,1.27,0x77462c,.011);
 flat(0,5.22,2.45,1.12,0xba8250,.019);
 for(const x of [-1,-.88,.88,1]) flat(x,5.22,.04,1.06,0xfbd59e,.027);
 // Sashes and curtains stand in front of the shared view into the village.
 function windowAt(cx){
  for(const y of [2.13,3.52,5.21])B(cx,y,-5.65,3.43,y===3.52?.091:.184,.154,wood,.01);
  for(const x of [-1.6,0,1.6])B(cx+x,3.68,-5.65,.132,3.07,.164,oak,.01);
  B(cx,2.05,-5.55,3.67,.17,.622,rim);
  B(cx,5.45,-5.5,3.85,.103,.11,dark);
  for(const s of [-1,1]){
   C(cx+s*1.355,4.231,-5.45,.161,2.36,0xffffff,2.62,[0,0,-.12*s],.013,fabric);
   C(cx+s*1.481,2.61,-5.44,.342,1.04,0xffffff,.432,null,.015,fabric);
   C(cx+s*1.481,3.16,-5.44,.19,.157,gold);
   C(cx+s*1.481,2.221,-5.442,.332,.085,ivory,.945);
   for(const x of [-.255,0,.255])O(cx+s*1.33+x,5.125,-5.43,.294,.319,.321,0xffedd6,.011);
  }
  for(let j=-2;j<=2;j++)O(cx+.44*j,5.225,-5.476,.36,.265,.2,0xffffff,.008,null,fabric);
 }
 for(const cx of windows.centres)windowAt(cx);
 // Sunlit rectangles on the floor. Animated with daylight intensity.
 for(let i=0;i<2;i++)for(let k=0;k<2;k++)flat(-3.15+i*1.23-.26*k,-1.73+1.66*k,1.10,1.56,0xffffff,.071,reflection,.169);
 function jug(x,y,z,c,s=1){
  C(x,y+.219*s,z,.201*s,.465*s,c,1.115);
  C(x,y+.485*s,z,.209*s,.122*s,c,.731);
  C(x,y+.59*s,z,.146*s,.115*s,rim);
  C(x,y+.274*s,z,.23*s,.128*s,ivory,1,null,.004)
 }
 function plantPot(x,y,z,s){
  C(x,y+.225*s,z,.215*s,.47*s,0xca603b,1.28);
  C(x,y+.455*s,z,.311*s,.092*s,0xf1905d);
  for(let j=-2;j<=2;j++)O(x+j*.152*s,y+(.73-.075*Math.abs(j))*s,z+.141*s*Math.sin(j*3.4),.107*s,.373*s,.105*s,j%2?0x78a044:0x9ab849,.011,[0,0,-j*.545]);
  for(let j=-1;j<=1;j++)O(x+j*.205*s,y+(.99-.136*Math.abs(j))*s,z,.111*s,.11*s,.115*s,j?0xffbe33:0xf86543,.01)
 }
 plantPot(4.64,2.155,-5.36,.87);plantPot(-4.96,2.155,-5.36,.79);
 // Counter under the left window and bread basket.
 B(-5.73,.679,-5.05,3.474,1.327,1.541,wood);
 for(let j=-1;j<=1;j++){
  const x=-5.73+1.09*j;
  B(x,.712,-4.262,1.03,1.058,.098,oak);
  B(x,.712,-4.195,.809,.879,.058,rim);
  O(x,.99,-4.09,.087,.087,.087,gold,.015)
 }
 B(-5.73,1.341,-5.045,3.65,.162,1.729,0xd78d48,.025);
 jug(-6.99,1.431,-5.12,blue,1.28);jug(-6.603,1.431,-4.69,0xb75330,.925);
 jug(-4.364,1.431,-5.139,blue,.864);
 for(let i=0;i<3;i++)O(-5.59,1.515+i*.101,-4.927,.751+i*.031,.111,.543,0xd49035,.013);
 articulated("pantry",-5.59,1.697,-4.927,()=>{
 for(let i=-1;i<=1;i++){
  const x=-5.617+i*.312;
  O(x,1.936,-4.624,.178,.171,.171,i?0xe84424:0x99bd2c,.01);
  O(x+.064,2.098,-4.624,.089,.039,.054,0x639039,.007,[0,0,.52])
 }
 O(-5.71,2.08,-5.106,.682,.289,.27,0xffbb57,.016,[0,0,.191]);
 for(let j=-1;j<=1;j++)O(-5.687+j*.258,2.209+j*.051,-4.91,.046,.123,.037,0xffdc8f,0,[0,0,.51]);
 });
 // Dark firebox framed by limestone voussoirs and a ticking clock.
 B(.35,3.103,-5.75,3.316,6.18,.456,0xc27248,.016);
 B(.35,1.46,-5.435,2.441,2.938,.145,0x402321,.014);
 B(.35,.098,-4.868,3.65,.213,2.15,0x956045,.019);
 for(const s of [-1,1]){
  for(let j=0;j<5;j++)B(.35+s*1.397,.485+j*.475,-4.979,.612,.441,1.346,j%2?0xe0b183:0xecc592,.012);
  for(let j=0;j<6;j++)B(.35+s*(1.241-(j%2)*.2),3.92+j*.32,-5.48,j%2?.79:.644,.28,.081,0xda8f55,.008)
 }
 for(let j=-4;j<=4;j++){
  const a=j*.301;
  B(.35+1.384*Math.sin(a),2.284+.825*Math.cos(a),-4.979,.413,.58,1.35,j===0?ivory:0xeac093,.013,[0,0,-a*.78])
 }
 B(.35,3.523,-5.03,3.765,.255,1.684,wood,.023);
 B(.35,3.677,-5.03,3.916,.12,1.741,oak);
 jug(1.605,3.747,-4.91,blue,.994);jug(1.09,3.747,-4.903,0x9a4441,.65);
 C(.35,4.779,-5.29,.787,.237,dark,1,[half,0,0]);
 C(.35,4.779,-5.125,.673,.161,ivory,1,[half,0,0]);
 for(let j=0;j<12;j++)B(.35+.545*Math.sin(j*PI/6),4.779+.545*Math.cos(j*PI/6),-5.026,.061,.12,.027,wood,0,[0,0,-j*PI/6]);
 const hands=[.312,.467].map(len=>{
  const hand=group(interior,.35,4.779,-4.977);
  const m=new T.Mesh(new T.BoxGeometry(.058,len,.065),new T.MeshBasicMaterial({color:dark}));
  m.position.y=len*.411;hand.add(m);return hand
 });
 const candles=[[-.937,3.747,-4.885],[-.532,3.747,-4.826],[3.241,1.24,-5.04],[5.863,1.427,2.67]];
 for(let j=0;j<candles.length;j++){
  const [x,y,z]=candles[j],h=j%2?.335:.519;
  C(x,y+.058,z,.19,.114,gold);C(x,y+.1+h/2,z,.119,h,ivory);
  O(x,y+h+.21,z,.067,.132,.068,0xfff5a3,0,null,wick)
 }
 // Firewood on an iron rack.
 for(const x of [-3.304,-1.585])B(x,.658,-5.016,.123,1.276,1.069,0x593c30);
 articulated("rack",-2.42,.065,-5.02,()=>{
 for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
  const x=-2.935+i*.509+j*.256,y=.32+j*.439,z=-5.055+i*.044;
  C(x,y,z,.257,1.359,wood,1,[half,0,0]);
  C(x,y,z+.683,.215,.028,0xedb270,1,[half,0,0],0);
  C(x,y,z+.71,.093,.024,0xb7773c,1,[half,0,0],0)
 }
 });
 B(-2.42,.076,-5.02,1.816,.147,1.35,dark);
 // Wrought bedposts and a thick quilt. The pillow sits under the rabbit's head.
 B(5.78,.526,-3.57,2.85,.346,4.13,wood,.02);
 B(5.78,.797,-3.56,2.671,.313,3.98,ivory,.017);
 B(5.78,.943,-3.112,2.736,.19,3.149,0xffffff,.018,null,fabric);
 B(5.78,1.03,-4.392,2.785,.101,.394,ivory,.011);
 B(5.78,1.035,-1.896,2.758,.033,.092,0xf4c57a,.006);
 B(5.78,1.034,-2.05,2.756,.035,.044,ivory,.005);
 for(const x of [4.475,7.085]){
  B(x,.758,-3.119,.156,.503,3.181,0xffffff,.013,null,fabric);
  for(const z of [-5.678,-1.405]){
   const h=z<-2?1.934:1.164;
   C(x,h*.5,z,.126,h,wood);O(x,h,z,.164,.174,.164,rim)
  }
 }
 for(let j=-2;j<=2;j++)B(5.78+j*.465,1.062,-5.677,.452,1.214,.173,j%2?oak:rim,.011);
 B(5.78,1.663,-5.661,2.58,.102,.224,wood);
 O(5.78,1.033,-4.688,1.133,.178,.528,0xfff7e8,.011);
 for(let j=-2;j<=2;j++)for(const z of [-2.452,-3.798]){
  const x=5.78+j*.458;
  flat(x,z,.22,.22,0xffdaa2,1.053,board,PI/4);
  flat(x,z,.123,.123,0xffffff,1.063,fabric,PI/4)
 }
 B(3.278,.593,-5.061,1.296,1.187,1.32,wood);
 B(3.278,1.167,-5.061,1.46,.157,1.477,rim);
 for(const h of [.348,.853]){
  B(3.278,h,-4.378,1.188,.43,.072,oak);
  O(3.278,h,-4.294,.082,.082,.064,gold)
 }
 // Trunk against the west wall. Its lid rotates around the rear hinges.
 B(-6.431,.622,2.16,1.663,1.139,2.788,wood,.025);
 B(-6.431,1.183,2.16,1.51,.047,2.579,0x3e271f);
 B(-6.431,1.219,2.16,1.293,.024,2.339,0x291b1b,0);
 for(const z of [1.312,3.008]){
  B(-5.563,.627,z,.124,1.165,.16,0x5c4333);
  for(let h of [.256,.917])O(-5.486,h,z,.039,.05,.052,gold,.005)
 }
 for(const h of [.431,.753])B(-5.596,h,2.16,.017,.031,2.666,dark,0);
 B(-5.555,.974,2.16,.14,.364,.288,gold);
 C(-5.472,.961,2.16,.056,.056,dark,1,[0,0,half]);
 articulated('chest',-7.215,1.203,2.16,()=>{
  B(-6.431,1.323,2.16,1.736,.241,2.885,oak,.021);
  B(-6.431,1.473,2.16,1.444,.126,2.865,rim,.01);
  for(const z of [1.312,3.008])B(-6.431,1.413,z,1.798,.293,.166,0x5c4333);
  B(-5.513,1.245,2.16,.126,.251,.167,gold,.015)
 });
 // A peg rail with hanging copper pans. Additional framed embroidery near the bed.
 B(-7.75,3.416,-.867,.189,.232,3.86,wood);
 for(const [z,r] of [[-2,.457],[-.916,.357],[.12,.509]]){
  C(-7.587,3.427,z,.065,.384,rim,1,[0,0,half]);
  B(-7.57,3.048,z,.094,.731,.133,dark);
  C(-7.56,2.323,z,r,.173,0xbc6233,1,[0,0,half]);
  C(-7.448,2.323,z,r*.8,.095,0xe39047,1,[0,0,half]);
 }
 B(7.731,3.563,-.153,.172,2.036,2.47,wood);
 B(7.623,3.563,-.153,.065,1.84,2.238,0xffe5b7);
 B(7.568,3.563,-.153,.031,1.526,1.973,0x8fcfca,0);
 O(7.519,3.879,.383,.04,.214,.208,0xffde84,0);
 O(7.519,3.049,-.434,.04,.251,.68,0x8fa845,0);
 O(7.453,3.007,.209,.04,.199,.625,0x70963e,0);
 B(7.41,3.384,-.593,.051,.451,.489,ivory,.009);
 B(7.404,3.65,-.593,.061,.418,.418,brick,.009,[PI/4,0,0]);
 // A small writing table with an enamel mug and a map.
 for(const x of [5.114,6.99])for(const z of [1.451,3.093])B(x,.664,z,.178,1.34,.177,wood);
 B(6.052,1.34,2.297,2.68,.174,2.256,oak,.022);
 flat(6.637,2.321,.818,2.29,0xffffff,1.438,fabric);
 for(const x of [6.317,6.95])flat(x,2.32,.04,2.276,ivory,1.444);
 B(6.635,1.139,3.451,.82,.632,.041,0xffffff,.015,null,fabric);
 flat(5.461,1.956,.896,.727,0xffe6b2,1.446,board,.24);
 for(let j=-2;j<=2;j++)flat(5.461+j*.031,1.956+j*.11,.448+.078*(j%2),.027,0x915b36,1.453,board,.24);
 C(6.696,1.492,2.519,.318,.081,ivory);
 C(6.696,1.712,2.519,.162,.348,blue,1.206);
 C(6.696,1.898,2.519,.199,.036,ivory,1,null,.006);
 C(6.696,1.921,2.519,.171,.012,dark,1,null,0);
 O(6.914,1.718,2.519,.119,.112,.038,blue,.01);
 plantPot(6.574,1.436,1.679,.852);
 C(5.838,.795,4.177,.549,.156,rim);
 for(const s of [-1,1])for(const d of [-1,1])B(5.838+.28*s,.383,4.177+.28*d,.113,.745,.114,wood,.011,[-.115*d,0,.116*s]);
 // Corner storage, brass hoops and climbing flowers.
 for(const h of [.181,.837])C(-6.987,h,4.815,.592,.119,0x534034);
 C(-6.987,.529,4.815,.572,1.058,wood);
 C(-6.987,1.074,4.815,.566,.08,oak);
 plantPot(-6.987,1.11,4.816,1.23);
 for(const [x,z,w,d] of [[-5.61,-4.9,3.82,1.97],[-2.42,-5.02,1.96,1.61],[.35,-4.9,3.824,2.38],[5.78,-3.52,3.1,4.56],[-6.431,2.16,1.97,3.095],[6.052,2.297,2.267,2.068]]){
  flat(x-.044,z+.031,w,d,0x955434,.009)
 }
 finish();
 // Faint light shafts and drifting flour dust during the day, candle bloom at night.
 function veil(points,colors,indices,color){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const mat=new T.MeshBasicMaterial({color,vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const obj=new T.Mesh(geometry,mat);obj.renderOrder=2;interior.add(obj);return mat
 }
 const halos=(()=>{
  const points=[],tint=[],indices=[];
  candles.forEach(([x,y,z],j)=>{
   const base=points.length/3,h=y+(j%2?.335:.519)+.226;
   points.push(x,h+.031,z+.094);tint.push(1,1,1);
   for(let k=0;k<14;k++){
    const a=k*PI/7,s=.646*Math.sin(a);
    points.push(x+.652*Math.cos(a),h+.84*s,z-.46*s);tint.push(0,0,0);
    indices.push(base,base+k+1,base+(k+1)%14+1)
   }
  });
  return veil(points,tint,indices,0xff9b42)
 })();
 const shafts=(()=>{
  const points=[],tint=[],indices=[];
  for(const side of [-1,1])for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
   const h=j*.25,u=(i-2)*.5;
   const l=(1-u*u)*Math.sin(h*PI*.86);
   points.push((side<0?-2.85:2.18)+h*3.02*side+(1.95-.72*h)*u,.08+4.22*h,-.54-4.78*h);
   tint.push(l,l,l);
   const v=points.length/3-1;
   if(j&&i)indices.push(v-6,v-1,v,v-6,v,v-5)
  }
  return veil(points,tint,indices,0xffe6a2)
 })();
 const dustMesh=new T.BufferGeometry(),dustCoord=[];
 for(let i=0;i<47;i++){
  const y=.38+3.14*(i*.618%1);
  dustCoord.push((i%2?1:-1)*(2.45+.717*y)+1.61*Math.sin(i*1.372),y,-.47-y*1.21+.67*Math.cos(i*4.86))
 }
 dustMesh.setAttribute('position',new T.Float32BufferAttribute(dustCoord,3));
 const dust=new T.Points(dustMesh,new T.PointsMaterial({color:0xffefab,size:.045,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 dust.renderOrder=3;interior.add(dust);
 const bounds=[
  [-7.57,-3.884,-5.88,-4.182],[-3.383,-1.484,-5.718,-4.304],[-1.475,2.174,-5.985,-3.791],
  [2.589,3.994,-5.781,-4.369],[4.316,7.257,-5.821,-1.31],[-7.266,-5.497,.702,3.61],
  [-7.581,-6.37,4.204,5.438],[4.687,7.41,1.16,3.452],[5.32,6.35,3.649,4.69]
 ];
 // Leave headroom for the ears beside pans and framed pictures. The
 // previous nearest-face iteration oscillated between overlapping pads
 // (e.g. the chair and desk), allowing a camera to end up inside the desk.
 const walls=bounds.map(([l,r,a,b])=>[l-.493,r+.493,a-.493,b+.493]);
 const legal=(x,z)=>!walls.some(([l,r,a,b])=>x>l&&x<r&&z>a&&z<b);
 const xs=walls.flatMap(w=>w.slice(0,2)).filter(x=>Math.abs(x)<=6.65);
 const zs=walls.flatMap(w=>w.slice(2)).filter(z=>z>=-3.65&&z<=5.61);
 function collide(x,z){
  x=clamp(x,-6.65,6.65);z=clamp(z,-3.65,5.61);
  if(legal(x,z))return [x,z];
  // Closest valid point is a projection to one edge or an intersection.
  let gap=Infinity,px=x,pz=z;
  const test=(u,v)=>{
   const d=sq(x-u)+sq(z-v);
   if(d<gap&&legal(u,v)){px=u;pz=v;gap=d}
  };
  for(const u of xs)test(u,z);
  for(const v of zs)test(x,v);
  for(const u of xs)if(sq(x-u)<gap)for(const v of zs)test(u,v);
  return [px,pz]
 }
 function searched(kind,amount){
  const o=movable[kind];if(!o)return;
  const q=Math.max(0,Math.min(1,+amount||0));
  if(kind==='chest')o.rotation.z=q*1.572;
  else{o.visible=q<.999;o.scale.setScalar(Math.max(.001,1-q))}
 }
 const tints=[0xbf4931,0x3c8191,0x799044,0xb35d3e,0x547399,0x9d4752];
 let previous=-1;
 function update(hour,fire,variant,t,status){
  const daylit=Math.sin((hour-6)*PI/12);
  const daylight=Math.max(0,Math.min(1,(daylit+.155)*2.22));
  const sunset=Math.max(0,1-Math.abs(daylit)*3.2);
  yardLight(daylight,sunset);
  reflection.opacity=.225*daylight*(.54+.46*Math.sin(hour*.41-1.535));
  halos.opacity=(.21+.035*Math.sin(t*4.906))*(1-daylight*.81);
  shafts.opacity=.076*daylight+.011*sunset;
  dust.material.opacity=daylight*.472;dust.visible=daylight>.02;
  dust.position.set(.193*Math.sin(t*.515),.209*Math.cos(t*.462),.139*Math.cos(.339*t));
  wick.color.setRGB(1,.736+.12*Math.sin(t*9),fire?.24:.39);
  hands[0].rotation.z=-hour*PI/6;hands[1].rotation.z=-hour*2*PI;
  const id=variant|0;
  if(id!==previous){
   previous=id;
   fabric.color.setHex(tints[Math.abs(id)%tints.length]);
   for(const key of ['pantry','rack','chest'])searched(key,0)
  }
  if(status)for(const key of ['pantry','rack','chest'])if(status[key]!==undefined)searched(key,status[key])
 }
 update(8,false,0,0);
 return {sites,collide,update,searched,windows}
}
