// Authoring coordinates use the centre of the scale yard as (0,0).
// Footpaths bend between existing destinations. They never cross the current.
const paths71=[
 [[-58,17],[-59,29],[-51,43],[-36,50],[-18,51],[-14,44],[-4,44],[9,51],[23,53],[35,46],[45,32],[46,22]],
 [[19,36],[20,45],[23,53]],
 [[-36,50],[-47,55],[-69,49],[-80,34],[-84,6],[-77,-12],[-56,-14]],
 [[35,46],[57,49],[76,42],[85,22],[83,1],[77,-20]],
 [[-44,-66],[-49,-80],[-43,-94],[-20,-98],[3,-96],[24,-99],[42,-94],[56,-89],[57,-76]]
];
function bankTracks24(track){
 function way(points,w=3.1){
  track(points,w+.85,'#bfa66a');track(points,w,'#e3b478');
  track(points,.16,'#f1cb90')
 }
 way([[-23,13],[-36,16],[-52,11],[-58,-3],[-55,-15],[-44,-25],[-44,-33]],3);
 way([[-48,-27],[-36,-25],[-12,-24],[1,-26],[15,-26],[36,-26],[55,-25],[67,-27],[77,-20]],2.7);
 way([[0,-13],[2,-19],[9,-26],[18,-32]],2.8);
 way([[38,33],[46,22],[52,3],[66,-14],[67,-32]],4.9);
 way([[-44,-59],[-44,-66],[-32,-72],[-13,-69],[2,-74],[23,-69],[51,-68],[65,-69],[75,-66]],3.6);
 way([[67,-59],[67,-68],[57,-76],[35,-78],[19,-71]],4.9);
 way([[2,-74],[2,-81]],4.4);
 way([[-48,-27],[-49,-35],[-49,-41],[-44,-42],[-44,-50],[-49,-51],[-49,-62],[-43,-67]],2.25);
 for(const trail of paths71){
  track(trail,3.75,'#93894260');track(trail,2.24,'#dfbc78b0');track(trail,1.42,'#ead39592')
 }
 for(const road of [[[-9.1,36],[-9.1,58]],[[72,-79],[101,-79]]]){
  track(road,4.2,'#be884ec7');
  for(const s of [-1,1])track(road.map(([x,z])=>x<0?[x+s*1.14,z]:[x,z+s*1.14]),.29,'#8658397a')
 }
 for(const z of [-39,-54])for(let i=0;i<140;i++){
  const x=101*sin(i*2.37);spot(x,z+1.35*sin(i*5),2.5,1.4,'#e1c6908c')
 }
}
function whitebox24({F,solid,box,drum,lump,cottage,flora,contact}){
 const wood=0x8b5031,oat=0xf1d8a8,blue=0x396c75,red=0xba5030,stone=0xb8aa91;
 const Y=heightSX;
 function painted(x,y,z,label,w,yaw=0,h=.86){
  const cv=document.createElement('canvas');cv.width=768;cv.height=164;
  const ctx=cv.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#ffe5b1';ctx.font='bold 106px "KaiTi","STKaiti",serif';
  ctx.fillText(label,384,89,691);ctx.lineWidth=4;ctx.strokeStyle='#d4b789';ctx.strokeRect(6,6,756,152);
  const map=new T.CanvasTexture(cv);map.anisotropy=4;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  mesh.position.set(x,y,z);mesh.rotation.y=yaw;scene.add(mesh)
 }
 function sign(x,z,label,w=4,reverse='',c=blue){
  const y=Y(x,z);solid(x,y+.83,z,.21,1.67,.16,wood,'post');
  solid(x,y+2.09,z,w,.88,.16,c,'board');painted(x,y+2.09,z+.086,label,w-.13);
  painted(x,y+2.09,z-.086,reverse||label,w-.13,PI);
  F(x,y+2.58,z,w+.15,.11,.32,wood,.011)
 }
 function pennant(x,z,c,h=5.8){
  const y=Y(x,z);
  solid(x,y+h*.5,z,.14,h,.15,wood,'post');
  F(x,y+h-.28,z,.33,.14,.29,oat,.01);
  for(let i=0;i<6;i++){
   F(x+.24+i*.337,y+h-.98+.085*sin(i),z+.09*cos(i),.357,1.18-.054*i,.062,c,.011);
   F(x+.24+i*.337,y+h-.97+.085*sin(i),z+.09*cos(i),.36,.145,.084,oat,.004)
  }
 }
 // Foundations are built once, before batching. Keep all original caps,
 // footprints and stone courses in place. Never sample the river bed for
 // objects standing on a bridge. Only fill a real downhill undercut.
 function footing(shape,round=false){
  const {x,z,l,r,f,k,b,t,id}=shape,w=r-l,d=k-f;
  let low=b;
  for(let i=0,n=Math.ceil(w/.16);i<=n;i++){
   const a=mix(l,r,i/n);low=Math.min(low,Y(a,f),Y(a,k))
  }
  for(let i=1,n=Math.ceil(d/.16);i<n;i++){
   const a=mix(f,k,i/n);low=Math.min(low,Y(l,a),Y(r,a))
  }
  if(b-low<.01)return;
  // The triangulated terrain can dip below the walking height between
  // vertices. Bury the last course and close the same gap for ground rays.
  const base=low-.14,h=b-base;
  shape.b=base;shape.y=(base+t)/2;
  if(round)return;
  if(id==='crate'||id==='wall'){
   F(x,b-h/2,z,w,h,d,id==='crate'?wood:0xb29b7f,.012);
   return
  }
  const rows=Math.ceil(h/.49);
  for(let j=0;j<rows;j++){
   const n=Math.max(1,Math.round(w/(j%2?1.49:1.79)));
   for(let i=0;i<n;i++)F(l+(i+.5)*w/n,b-h*(j+.5)/rows,z,w/n-.018,h/rows,d,0xb3a48b,.019)
  }
 }
 function revet(x,z,w,h=1.24,d=.97,c=stone,deck=false){
  const y=deck?0:Y(x,z),k=Math.max(1,Math.round(h/.45));
  const shape=sxBox(x,y+(h-.19)/2,z,w,h+.19,d,'stone');
  if(!deck)footing(shape);
  for(let j=0;j<k;j++){
   const n=Math.max(1,Math.round(w/(1.49+.3*(j%2))));
   for(let i=0;i<n;i++)F(x-w/2+(i+.5)*w/n,y+h*(j+.5)/k-(j===0?.1:0),z,w/n-.018,h/k+(j===0?.2:0)-.013,d,j===k-1?0xd5c6ac:c,.026)
  }contact(x,z,w*.68,d*.77)
 }
 function stack(x,z,w,d,h,onDeck=false){
  const y=onDeck?0:Y(x,z);
  const shape=sxBox(x,y+h/2,z,w,h,d,'crate');
  F(x,y+h/2,z,w,h,d,0xc1894d,.021);
  if(!onDeck)footing(shape);
  for(const s of [-1,1]){
   F(x,y+h*.5,z+s*d*.5,w+.04,.136,.088,wood,.012);
   for(const t of [-1,1])F(x+t*(w*.5-.12),y+h/2,z+s*d*.5,.165,h+.067,.097,0xf7cf89,.013);
   F(x+s*w*.5,y+h*.5,z,.079,.13,d,wood,.011)
  }
  F(x,y+h+.025,z,w+.089,.11,d+.081,0xe1b573,.016)
 }
 // The river bed is walking geometry, the animated skin only marks the current.
 F(0,water24-.055,-46,204,.11,27.3,0x5eb5bd,0);
 for(let i=0;i<118;i++){
  const x=sin(i*2.41)*93,z=-46+sin(i*1.931)*6.79;
  if(Math.abs(x+44)<3)continue;
  F(x,water24+.008,z,1+.66*cos(i),.012,.074,i%2?0xa8e2d8:0x82ccc9,0)
 }
 waterLines24=group(scene);const ripples=new T.Group();
 for(let i=0;i<28;i++)box(ripples,sin(i*5)*85,water24+.02,-46+cos(i*1.047)*5.7,.7+i%3,.018,.08,0xc6eddf,0);
 batch(ripples,waterLines24,true);
 // Natural steep banks except for the tied crossing. Mark the lip in stone and reeds.
 for(const s of [-1,1]){
  for(let j=-6;j<106;j++){
   const x=-89.1+1.81*j;
   if(x> -53&&x< -40||Math.abs(x-67)<6.5||Math.abs(x-18)<3.85&&s>0)continue;
   const z=-46+s*13.57;
   const h=.59+.21*sin(2.6*x);
   solid(x,-1.79+h*.5,z,1.81,h+3.41,1.05,j%4===0?0xb19472:0xc6ac82,'bankRock',.008);
   for(let k=0;k<3;k++)F(x+k*.25-.4,h-.15,z-s*.38,.14,.35+.35*Math.abs(cos(x*k)),.15,k%2?0x859335:0xd6ba5c,0).rotation.z=.27*sin(k+x)
  }
 }
 // Only the approach and the two bends are light enough to show the submerged walking line.
 for(const [x,z,w,d] of [[-49,-39.5,3.6,4.4],[-46.8,-40.44,6.28,1.88],[-44,-46,2.56,10.2],[-46.8,-51.56,6.28,1.88],[-49,-52.5,3.6,4.4]]){
  F(x,water24+.005,z,w,.01,d,0x78cbbc,0);
  for(let j=0;j<8;j++)F(x+sin(j*7.8)*w*.35,water24+.02,z+.4*d*cos(j*2.82),.26+.11*sin(j),.01,.052,0xc3eee2,0)
 }
 function bridge(x,half,timber){
  const rail=timber?wood:0xd3bd99;
  const segment=(mid,len,loose)=>{
   const root=loose?group(scene):stage;
   function block(xx,y,z,w,h,d,c,id){
    box(root,xx,y,z,w,h,d,c,.019);
    const shape=solidSX(xx,y,z,w,h,d,id);
    if(loose)braces24.push(shape);else solidsSX.push(shape)
   }
   block(x,-.26,mid,2*half,.44,len,timber?0x71462f:0xb79a78,'slab');
   const n=Math.round(len/(timber?.64:2.2));
   for(let i=0;i<n;i++){
    const c=timber?[0xc18754,0xd09661,0xbd8151][i%3]:i%2?0xe7d1a5:0xe2c798;
    box(root,x,-.047,mid-len/2+len*(i+.5)/n,half*2,.094,len/n-.014,c,.009)
   }
   for(const s of [-1,1]){
    const a=x+(half-.105)*s;
    if(timber){
     for(const y of [.39,1.04])block(a,y,mid,.165,.145,len,rail,'rail')
    }else{
     block(a,.54,mid,.4,1.08,len,rail,'stone');
     box(root,a,1.1,mid,.49,.14,len,0xf4deb4,.014)
    }
    for(let j=0;j<3;j++){
     const z=mid+(j-1)*len*.38,w=timber?.247:.55;
     block(a,.58,z,w,1.29,w,rail,'post');box(root,a,1.25,z,w+.091,.109,w+.091,timber?oat:stone,.01)
    }
   }
   if(loose){
    const stitched=group(scene);batch(root,stitched,true);scene.remove(root);
    stitched.visible=study24!=='ford';breakMeshes24.push(stitched)
   }
  };
  if(timber){segment(-37.5,11,false);segment(-46,6,true);segment(-54.5,11,false)}
  else segment(-46,28,false);
  for(const s of [-1,1])for(const z of [-36,-43,-49,-56]){
   const xx=x+s*(half-.32),w=timber?.38:1.08;
   solid(xx,-1.95,z,w,3.61,w,timber?wood:stone,'post');
   F(xx,-.69,z,w+.27,.28,w+.24,timber?oat:0xf6deb7,.014)
  }
  if(!timber){
   for(const s of [-1,1])for(const z of [-32,-60]){
    const a=x+4.64*s;
    solid(a,1.03,z,.84,2.06,.84,stone,'post');
    F(a,2.11,z,1.02,.18,1.02,oat,.02);
    F(a,2.51,z,.44,.7,.44,0xfad079,.022);F(a,2.95,z,.77,.18,.77,blue,.02)
   }
   // A clear vehicle strip, with offset stopping bays for foot traffic.
   stack(63.95,-37.7,1.51,2,1.36,true);stack(70.14,-47.5,1.42,2.7,1.52,true);
   stack(63.92,-54.3,1.48,1.8,1.19,true);
   for(let z=-33;z> -60;z-=1.7)for(const s of [-1,1])F(67+s*1.14,.012,z,.129,.017,1.36,0xb8a483,0)
  }
 }
 bridge(-44,2.53,true);bridge(67,4.86,false);
 // Salvaged boards on the downstream railing hide a crouching traveller near the far end.
 for(let j=0;j<4;j++){
  const z=-50.06-1.85*j;
  solid(-41.62,.72,z,.182,1.44,1.81,wood,'rail');
  for(let k=0;k<4;k++)F(-41.73,.177+k*.351,z,.106,.33,1.786,k%2?0x9a5d36:0xc8854e,.012);
  F(-41.82,.74,z-.76,.097,1.47,.132,oat,.01)
 }
 // Uprights tied with undyed cloth mark the two switchbacks below the old bridge.
 for(const [x,z] of [[-50.72,-32],[-50.72,-36],[-50.72,-41.22],[-46.33,-42.91],[-46.26,-48.9],[-50.72,-50.8],[-50.72,-56],[-50.72,-60]]){
  const y=Y(x,z);solid(x,y+.89,z,.22,1.8,.23,wood,'post');
  for(const h of [1.22,1.48])F(x,y+h,z,.27,.144,.28,0xffefca,.005);
  F(x+(x<-49?.27:-.27),y+1.4,z,.47,.242,.094,0xf5d282,.012)
 }
 for(let z=-42;z>=-50;z-=.61)F(-44,-3.28,z,2.83,.14,.566,0x956640,.013);
 for(const z of [-41.88,-50.15])for(let x=-49;x< -44.6;x+=.74)F(x,-3.28,z,.712,.136,1.56,wood,.007);
 // Pale stones stay inside the cloth boundary and follow both bends.
 for(const s of [-1,1])for(const [x,u] of [[-49,14.2],[-49,12.4],[-49,10.6],[-49,8.8],[-49,7],[-48.5,5.46],[-47.2,5.46],[-45.8,5.46],[-44.45,5.46]]){
  const z=-46+u*s;
  F(x,Math.max(Y(x,z),water24)+.026,z,.56,.043,.29,0xead7a3,.01).rotation.y=sin(x+z)*.4
 }
 // Shelter at the landing leaves the dry route and its retreat open.
 revet(-41.93,-63.28,.48,1.41,3.26);
 for(let i=0;i<5;i++)F(-41.84+.14*sin(i),Y(-42.3,-62)+.7,-62.1-.42*i,.115,1.44,.14,0x839451).rotation.z=.12*cos(i);
 // Local hard cover has both a low approach and a taller fallback.
 for(const a of [[-52,-26.9,4.1,1.3],[-45.6,-28.9,1.86,1.48],[-40.5,-31,2.92,1.13],[-33,-21,6.5,1.98],[-17,-26,4,1.42],[5,-22,3,1.2],
  [20,-28.2,4,1.14],[34,-25,3.4,1.94],[47,-29,5.47,1.42],[57,-22,4,1.58],[61,-28.6,4.2,1.66],[70.56,-25.46,3.26,1.51],[77,-24,3,2.1],
  [-51.33,-63.7,3.6,1.45],[-37,-66.2,3.62,1.28],[-24,-69.7,3.2,2.1],[-9,-65.7,5.4,1.28],[12,-70,5,1.72],[36,-65,4.6,1.13],[51,-72.6,4.2,1.37],[69,-64.8,3.6,1.72],
  [-57,-7.4,3,1.07],[-53,6.9,4.72,1.44],[-40,3,4.9,1.32],[51,9.1,4.3,1.47],[44.7,-6,5,1.35]])revet(...a);
 for(const a of [[-41,-26,2.48,1.73,2.1],[-44.92,-62.3,1.3,1.42,1.5],[63,-24.53,2,1.63,1.48],[61.4,-30.9,1.42,1.87,2.07],[69.48,-30.25,1.63,1.68,1.9],[72.93,-20,2,2,1.46],[16,-28.16,2.68,1.62,1.36],[78,-69,2,2,1.5]])stack(...a);
 // The parapet interrupts the near-bank line of sight to the northern turn.
 revet(-40.96,-62.25,.78,1.46,4.25);
 revet(-34.92,-68.12,1.08,2.72,5.53);
 revet(69.4,-27.92,.87,1.48,4.23);
 revet(69.25,-33.76,1.19,1.35,2.25,stone,true);
 revet(-11.74,-21,6.9,1.58);
 revet(-21.45,-21.1,8.02,1.62);
 revet(12.85,-22.02,5,1.72);
 revet(.36,-21.06,3.69,1.71);
 // A shuttered post and a vehicle checkpoint have different silhouettes.
 function hut(x,z,w,d,roof){
  const y=Y(x,z);
  footing(sxBox(x,y+1.52,z,w,3.25,d,'wall'));
  F(x,y+1.52,z,w,3.25,d,0xf3d6a8,.021);
  for(const s of [-1,1]){
   F(x,y+3.54,z+s*d*.25,w+.68,.26,d*.6,roof,.017).rotation.x=s*.36;
   for(const i of [-1,1])F(x+i*w*.36,y+1.6,z+s*d*.5,.18,3.2,.2,wood,.018);
   F(x,y+1.72,z+s*(d*.5+.017),w*.64,1.12,.071,0x44454a);
   F(x,y+1.72,z+s*(d*.5+.07),.13,1.17,.074,wood);
   F(x,y+1.09,z+s*(d*.5+.13),w*.74,.125,.35,wood)
  }
 }
 hut(-39,-65.9,4.5,3.95,blue);hut(76,-29.6,4.13,4.1,red);
 pennant(-41.4,-60.7,blue,5.9);pennant(73.95,-26,red,6.45);pennant(62,-60,red,6.12);
 // The bridge house signals the sentry's real scan, never a global safe period.
 const shutters=[];
 for(const s of [-1,1]){
  const pivot=group(scene),panels=new T.Group();
  pivot.position.set(-39+1.46*s,Y(-39,-65.9)+1.74,-63.765);
  for(let j=0;j<4;j++)box(panels,-s*(.183+.36*j),0,0,.348,1.38,.126,j%2===0?0x477384:0x558794);
  for(const y of [-.49,.49])box(panels,-s*.71,y,.08,1.49,.105,.1,oat);
  batch(panels,pivot,true);shutters.push({s,pivot})
 }
 moving.push(()=>{
  const guard=sx.units.find(u=>u.id==='west24');
  const looking=guard?.hp>0&&!guard.gone&&gapSX(guard,{x:-39,z:-63})<2.6;
  const shut=sx.river.shutAt;
  const open=shut>=0?1-sm(0,17,sx.tick-shut):1;
  for(const {s,pivot} of shutters)pivot.rotation.y=s*(looking?open*2.81*sm(-.48,.45,cos(guard.yaw+.25)):0)
 });
 // Empty mooring, well with hand winch, windmill shoulder and the high church.
 for(const x of [14.6,21.7]){solid(x,.68,-31.7,.43,1.57,.47,wood,'post');for(let i=0;i<4;i++)F(x,.79+.122*i,-31.7,.55,.09,.55,oat,.012)}
 for(let i=0;i<7;i++)F(18.1,.045,-30.8-.31*i,5.27,.108,.298,0xbd824a,.007);
 const wy=Y(76,-64);
 const well=sxBox(76,wy+.6,-64,3.2,1.26,3.2,'stone');
 footing(well,true);
 const wellBase=Math.min(wy-.085,well.b);
 drum(stage,76,(wy+1.145+wellBase)/2,-64,1.56,wy+1.145-wellBase,stone,'y',.026,12);
 drum(stage,76,wy+1.17,-64,1.76,.162,oat,'y',.022,12);
 drum(stage,76,wy+1.262,-64,1.22,.046,0x40565b,'y',0,12);
 for(let j=-2;j<=2;j++)F(76+j*.498,wy+1.315,-64,.47,.101,3.06-.241*Math.abs(j),wood,.015);
 F(76,wy+1.416,-64,2.82,.101,.204,oat,.016).rotation.y=.5;
 for(const s of [1,-1])solid(76+s*1.4,wy+1.89,-64,.2,3.87,.22,wood,'post');
 F(76,wy+3.78,-64,4.25,.38,.42,wood);
 F(76,wy+2.94,-64,.085,1.53,.084,wood);
 // The rendered mill is a tapered drum scaled by 1.16. The old inscribed
 // square let the shoulder camera sit inside the tower at the lookout.
 const base=Y(-62,-4);
 // The mill is a rotated, scaled group. Support the projecting threshold
 // from beneath, in its own coordinates, without raising the entrance.
 const mill=stage.getObjectByName('麦丘风车');
 const tread=mill?.children.find(m=>m.geometry?.type==='BoxGeometry'&&m.position.z>3&&m.position.y<.1);
 if(tread){
  const {width,height,depth}=tread.geometry.parameters;
  const lip=tread.position.y-height/2;
  mill.updateWorldMatrix(true,false);
  let bottom=lip;
  for(const side of [-1,1])for(const end of [-1,1]){
   const p=mill.localToWorld(tread.position.clone().add(V(side*width/2,0,end*depth/2)));
   bottom=Math.min(bottom,(Y(p.x,p.z)-base-.14)/mill.scale.y)
  }
  if(bottom<lip)box(mill,tread.position.x,(bottom+lip)/2,tread.position.z,width-.08,lip-bottom,depth-.06,0xb29b7f,.012)
 }
 for(const [lo,hi,r] of [[-2,1,4.47],[1,5,4.27],[5,10.9,3.94]]){
  for(let i=0;i<8;i++){
   const a=i*PI/16,half=r*cos(a),depth=r*sin(a+PI/16);
   sxBox(-62,base+(lo+hi)/2,-4,2*half,hi-lo,2*depth,'wall')
  }
 }
 const cy=Y(2,-86);
 sxBox(2,cy+2.32,-86,11.04,11.44,12.18,'wall');
 F(2,cy-2.46,-86,11.06,4.22,12.08,0xc6af92);
 F(2,cy-.69,-86,11.3,.38,12.28,0xf6deb2);
 F(2,cy+1.38,-79.85,2.62,3.92,.18,wood);
 F(2,cy+1.38,-79.72,.095,3.92,.1,0x5c4132);
 F(2,cy+3.52,-79.83,3.15,.39,.46,oat);
 for(const s of [-1,1]){
  F(2+s*1.43,cy+1.23,-79.78,.22,4.28,.35,oat);
  F(2+s*.19,cy+1.1,-79.68,.13,.25,.095,0xe7a34b)
 }
 for(let j=0;j<7;j++){
  const z=-79.72+j*.389;
  const top=cy-.54-j*.399,base=Y(2,z)-.55;
  solid(2,(top+base)/2,z,3.46,Math.max(.12,top-base),.4,0xd3b996,'stair',.009)
 }
 for(const [x,z] of [[-29,-85],[25,-86],[48,-86],[-61,-79],[91,-63],[-69,-24]]){
  cottage(x,z,8,7,5);F(x,Y(x,z)-2.53,z,8.04,4.32,7.04,0xc2a988);sxBox(x,Y(x,z)+2,z,8.04,9,7.12,'wall')
 }
 // Hand-painted local names, no global route overlay.
 sign(-3.78,-21.4,'木桥  ←    →  大桥',5.72,'晒谷院  ↑');
 sign(18.2,-31.62,'旧渡口 · 停渡',4.64);
 sign(-46.77,-30.52,'浅滩 ↙',2.81,'风车岭  ↗');
 sign(-46.91,-61.4,'木桥 →',2.73,'← 木桥');
 sign(70.84,-31.35,'双溪大桥',3.36,'双溪大桥',red);
 sign(-52.75,-14.2,'西木桥  ↗',3.93,'风车岭');
 sign(55,-14.8,'查验处  ↗',3.9,'晒谷院  →',red);
 sign(-32,-73.4,'白石教堂  →',4.18,'←  白石教堂');
 sign(60,-69,'←  白石教堂',4.18,'白石教堂  →');
 sign(73,-64.35,'井 台',2.38);
 sign(-1.68,-77,'教堂外岔路',3.95);
 for(const [x,z,t] of [[-75,8,'pine'],[-54,2,'poplar'],[-66,-18,'oak'],[-39,-18,'poplar'],[-37,-29,'oak'],[-25,-27,'poplar'],[-9,-19.7,'oak'],[7,-29,'poplar'],[30,-29,'poplar'],[48,-18,'oak'],[55,-30,'pine'],[60,-16,'poplar'],[76,-11,'poplar'],[42,4,'oak'],[48,21,'poplar'],[60,12,'pine'],[-70,-63,'pine'],[-54,-64,'oak'],[-30,-66,'poplar'],[-16,-72,'oak'],[-9,-79,'poplar'],[10,-76,'poplar'],[21,-65,'oak'],[41,-71,'poplar'],[54,-64,'oak'],[80,-61,'pine']]){
  const tree=flora.tree(x,z,1.06,t);registerCrownSX(tree,x,z,1.06,t);sxBox(x,Y(x,z)+2.2,z,.84,5,.84,'trunk');contact(x,z,1.24,.85)
 }
 forest71({Y,flora,contact,F,box,sign});
 for(let i=0;i<170;i++){
  const x=83*sin(i*11.3),z=(i%2?-57:-35)+.77*sin(3.11*i);
  if(Math.abs(x+46)<9||Math.abs(x-67)<6)continue;
  const y=Y(x,z);
  if(i%4===0)pebble(x,y,z,.75+sin(i)*.35,0xafa98c);
  else for(let k=0;k<4;k++)F(x+k*.128,y+.35,z,.075,.95+.33*sin(i+k),.076,k%2?0xbb914b:0xffd176,0).rotation.z=.32*cos(i+k)
 }
}

function forest71({Y,flora,contact,F,box,sign}){
 // Local reproducible planting. The apple rows and mission objects have
 // already consumed the chapter seed. Never use gameplay randomSX here.
 const occupied=canopyArmSX.map(t=>[t.x,t.z]);
 const onTrail=(x,z)=>paths71.some(line=>line.slice(1).some(([b,d],i)=>{
  const [a,c]=line[i],u=clamp(((x-a)*(b-a)+(z-c)*(d-c))/((b-a)**2+(d-c)**2),0,1);
  return Math.hypot(x-mix(a,b,u),z-mix(c,d,u))<2.48
 }));
 function free(x,z){
  if(Math.abs(x)>92.8||z>62.5||z< -104||z< -29&&z> -63)return false;
  if((z>42&&Math.abs(x+9.1)<5.1)||(z< -63&&x>60&&z> -87))return false;
  if(onTrail(x,z)||occupied.some(([a,b])=>Math.hypot(a-x,b-z)<4.95))return false;
  return !solidsSX.some(b=>b.id!=='trunk'&&x>b.l-2.1&&x<b.r+2.1&&z>b.f-2.1&&z<b.k+2.1)
 }
 function plant(x,z,tree){
  const name=tree.name,y=Y(x,z);
  // Previously the bottom of the smallest decorative pine was at eye level.
  // Give a standing rabbit clearance, including on a mild uphill approach.
  const s=Math.max(tree.scale.x,name==='pine'?1.68:name==='poplar'?1.58:1.06);
  tree.position.set(x,y,z);tree.scale.setScalar(s);
  tree.traverse(m=>{if(m.userData.tree34){m.userData.tree34.y=y;m.userData.tree34.h=s*(name==='pine'?8:name==='poplar'?11:9)}});
  registerCrownSX(tree,x,z,s,name);
  const w=s*(name==='poplar'?.51:name==='oak'?.86:.62);
  sxBox(x,y+2.22*s,z,w,5.04*s,w,'trunk');occupied.push([x,z]);
  contact(x,z,1.35*s,.78*s);
  for(let i=0;i<4;i++){
   const a=x+rr(-1.5,1.5),b=z+rr(-1.5,1.5);
   spot(a,b,rr(.34,1.45),rr(.15,.48),'#655b302e',rr(0,PI))
  }
 }
 // The old southern backdrop was already planted before this layer. Reuse
 // those trees, clear the lanes, and give each trunk a real footprint.
 const old=stage.children.filter(m=>m.isGroup&&m.position.z>=46&&['poplar','oak','pine'].includes(m.name));
 for(const tree of old){
  let {x,z}=tree.position;
  for(let j=0;j<80&&!free(x,z);j++){x=rr(-77,80);z=rr(44,62)}
  if(free(x,z))plant(x,z,tree);else stage.remove(tree)
 }
 function grove(n,l,r,f,k){
  for(let i=0;i<n;i++)for(let j=0;j<32;j++){
   const x=rr(l,r),z=rr(f,k);if(!free(x,z))continue;
   const t=one(['oak','oak','poplar','pine']);
   plant(x,z,flora.tree(x,z,rr(1.07,1.34),t));break
  }
 }
 grove(22,-91,-69,-28,61);grove(22,68,92,-28,61);
 grove(10,-69,-29,29,55);grove(10,38,71,31,55);
 grove(31,-89,89,-104,-87);grove(6,-92,-70,-89,-63);
 // Low shrubs and flowers remain soft. Stay away from the actual trails.
 for(let i=0;i<occupied.length;i++){
  const [x,z]=occupied[i];if(z<40&&z> -86&&Math.abs(x)<68)continue;
  const a=x+2.5*cos(i),b=z+1.9*sin(i);
  if(!onTrail(a,b)&&!band24(b)){
   if(i%3===0)flora.bush(a,b,.81);
   else flora.flowers(a,b,.97,i%2)
  }
 }
 // The two outgoing loads keep their old waypoints. Enclose the off-map
 // handoff, instead of letting the lorry vanish in an accessible clearing.
 function shed(east,x,z,len){
  const pos=(u,v)=>east?[x+v,z+u]:[x+u,z+v];
  const sample=(u,v)=>Y(...pos(u,v));
  const front=sample(0,0);
  let bottom=front,top=front;
  for(let v=0;v<=len;v+=.5)for(const i of [-2.7,0,2.7]){
   const y=sample(i,v);bottom=Math.min(bottom,y);top=Math.max(top,y)
  }
  const low=bottom-.55,high=top+4.65;
  function part(u,y,v,w,h,d,c,b=false){
   const [X,Z]=pos(u,v),a=east?d:w,k=east?w:d;
   if(b)sxBox(X,y,Z,a,h,k,'depot');
   return F(X,y,Z,a,h,k,c,.014)
  }
  const mid=(low+high)/2;
  for(const s of [-1,1]){
   part(s*2.68,mid,len*.5,.65,high-low,len,0xc6a782,true);
   for(let j=0;j<=4;j++)part(s*2.68,mid,len*j/4,.78,high-low,.29,0x865235);
   part(s*1.58,high+.74,len*.5,3.61,.32,len+1.1,0x516d65).rotation[east?'x':'z']=s*(east?.37:-.37)
  }
  part(0,mid,len,5.97,high-low,.37,0x423530,true);
  part(0,high+.07,len*.5,6.31,.39,len+.33,0x895937,true);
  const g=new T.Group(),mesh=group(scene,x,0,z),y=bottom-.3,h=high-y;
  if(east)mesh.rotation.y=-PI/2;
  box(g,0,h/2,0,4.76,h,.19,0x536263);
  for(let i=0;i<15;i++)box(g,0,h*(i+.5)/15,0,4.74,h*.051,.214,i%2?0x6b8781:0x617975,.006);
  for(let i=-4;i<=4;i++)box(g,i*.524,h*.51,0,.53,.37,.256,i%2?0xdfb54e:0x714534,.008);
  batch(g,mesh,true);shutters71.push({east,x,z,y,h,mesh})
 }
 shed(false,-9.1,48,10.3);shed(true,92,-79,8.4);
 sign(-19.5,46.75,'风车岭  ←   →  果园',5.52,'果园  ←   →  风车岭');
 sign(30,45.75,'果园  ↑   →  东桥',4.55,'东桥  ←   ↓  果园');
 sign(-17,-95.72,'白石教堂  ↘',3.93,'白石教堂  ↖');
 // Contiguous outcrops. The foot of each face and its collider use the
 // same width, depth, base and orientation. Only the upper rim retreats.
 function ledge(axis,sign,a,b,offset){
  const n=Math.ceil((b-a)/5.95),width=(b-a)/n;
  for(let i=0;i<n;i++){
   const q=a+width*(i+.5),face=offset+1.31*sin(.13*q)+.56*cos(.32*q)+rr(-.28,.28);
   const depth=(axis?102:sign>0?74:118)-face;
   const [x,z]=axis?[sign*(face+depth/2),q]:[q,sign*(face+depth/2)];
   const w=axis?depth:width+.11,d=axis?width+.11:depth;
   const ground=[-1,-.5,0,.5,1].map(t=>axis?Y(sign*face,q+t*width/2):Y(q+t*width/2,sign*face));
   const base=Math.min(...ground)-2.6,cap=Math.max(...ground)+rr(3.2,6.3)+.88*cos(q*.19);
   const rock=one([0xa28e73,0x948470,0x9a8a7a,0x998a72]);
   const shape=sxBox(x,(cap+base)/2,z,w,cap-base,d,'bluff');
   // Tilted beds of ochre limestone. Adjacent slabs overlap below grade.
   // Use faceted normals so the chipped corners pick up sky and rim light.
   function layer(lo,hi,r0,r1,color){
    const g=new T.BoxGeometry(w,hi-lo,d,3,1,3).toNonIndexed(),p=g.attributes.position;
    for(let k=0;k<p.count;k++){
     let u=p.getX(k),v=p.getZ(k),y=p.getY(k);
     const transverse=axis?v:u,axial=axis?u:v;
     const point=q+transverse;
     if(axial*sign< -depth*.47){
      const corner=Math.abs(transverse)>width*.43;
      const rough=.13*sin(point*3.48+hi)+.07*cos(axial*q+lo);
      const retreat=(y>0?r1:r0)+rough+(corner?.37:0);
      if(axis)u+=sign*retreat;else v+=sign*retreat
     }
     y+=.32*sin(point*.87)+.29*cos(point*.38)+.15*sin(axial*.71+point);
     p.setXYZ(k,u,y,v)
    }
    g.computeVertexNormals();
    const m=env.mesh(stage,g,color,.017);m.position.set(x,(hi+lo)/2,z);
    return m
   }
   const toe=Math.max(...ground)+1.64;
   layer(base,toe,0,.13,rock);
   layer(toe-.28,cap-.22,.02,1.02,one([0xc0a585,0xada088,0xbfaa91,0xb09879]));
   layer(cap-.72,cap,.61,1.38,one([0x8b9c47,0x839645,0x97a04c]));
   const edge=axis?x-sign*w/2:z-sign*d/2;
   contact(axis?edge:q,axis?q:edge,axis?1.15:width*.55,axis?width*.55:1.15);
   // A broken line of scree, grassy tufts and treetops softens the skyline.
   const at=(u,v)=>axis?[edge+sign*v,q+u]:[q+u,edge+sign*v];
   const [X,Z]=at(rr(-1.3,1.3),1.83);
   const t=i%5===2?flora.tree(X,Z,rr(.8,1.19),'pine'):flora.bush(X,Z,rr(1.23,2.07));
   t.position.y=shape.t-.25;
   for(let j=0;j<4;j++){
    const size=rr(.12,.54),[a,b]=at(rr(-2.95,2.95),rr(-.68,.06));
    pebble(a,Y(a,b)-.07,b,size,one([0xa38f6a,0xb9a27c,0x8e7d67]));
   }
   if(i%3){
    const [a,b]=at(rr(-1.86,1.86),-.06);
    flora.bush(a,b,rr(.86,1.45))
   }
  }
 }
 ledge(false,1,-102,102,67.8);ledge(false,-1,-102,102,109);
 ledge(true,-1,-115,-59,96.1);ledge(true,-1,-33,72,96.1);
 ledge(true,1,-115,-81.68,97.3);ledge(true,1,-76.32,-59,97.3);ledge(true,1,-33,72,97.3)
}
