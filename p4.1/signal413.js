// Two existing roof ridges carry the yard's red dispatch pennants.
// A raised pennant records a departure from the post. It is not a live
// position or life indicator and remains up for the order's whole watch.
const signalRoofs413=[],signalMasts413=[];
function initSignals413(){
 if(signalMasts413.length)return;
 for(const {x,y,z,wing} of signalRoofs413){
  // Structural parts participate in the same physical trace as every roof.
  const pole=box(world,0x785238,x,y+2.12,z,.17,4.54,.17,.018,.014);
  const crown=box(world,0xffbd59,x,y+4.43,z,.29,.28,.29,.045,.011);
  pole.updateMatrixWorld(true);crown.updateMatrixWorld(true);
  // Soft, two-sided signal cloth. Keep the sky visible through its swallowtail.
  const geo=new T.BufferGeometry(),xyz=[],colors=[],links=[];
  const points=[0,.075,.16,.24,.33,.41,.50,.59,.68,.77,.85,.93,1];
  const rows=[0,.09,.40,.50,.60,.91,1];
  for(let i=0;i<points.length-1;i++)for(let j=0;j<rows.length-1;j++){
   const stripe=i===1||i===2;
   const color=new T.Color(stripe?0xffefbe:j===0||j===rows.length-2?0xb72c22:0xf14324);
   for(const [a,b] of [[i,j],[i+1,j],[i,j+1],[i+1,j],[i+1,j+1],[i,j+1]]){
    xyz.push(0,0,0);colors.push(color.r,color.g,color.b);
    links.push([points[a],rows[b]])
   }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const cloth=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  cloth.visible=false;cloth.frustumCulled=false;scene.add(cloth);
  const samples=[.33,.59,.77].map(u=>links.findIndex(([a,b])=>u===a&&b===.50));
  signalMasts413.push({wing,x,y,z,pole,cloth,links,samples})
 }
}
function flySignals413(){
 const r=ridge41.relay,t=ridge41.elapsed;
 for(const {wing,x,y,z,cloth,links} of signalMasts413){
  const flying=r?.sent&&r.departedAt!=null&&t<r.until&&
   wing===(r.wing==='drain'?'drain':'road');
  cloth.visible=!!flying;
  if(!flying)continue;
  const up=sm(0,.85,t-r.departedAt)*sm(0,.85,r.until-t);
  cloth.position.set(x,y+1.19+2.92*up,z);
  const attr=cloth.geometry.attributes.position;
  const sign=wing==='road'?-1:1;
  for(let i=0;i<links.length;i++){
   const [u,v]=links[i],wind=sin(5*t-7*u+.62*v);
   const tip=.75*sm(.67,1,u)*(1-2*Math.abs(v-.5));
   const span=3.33*u-tip;
   attr.setXYZ(i,sign*(.08+span*(.91+.036*wind)),
    -v*1.64-.31*u+.11*wind*u,(wing==='road'?.37:.79)*span+.25*wind*u)
  }
  attr.needsUpdate=true
 }
}
function reliefCall413(nearby){
 const t=ridge41.elapsed,r=ridge41.relay;
 if(r&&!r.sent)return '守军准备传信 · 躲到掩体后';
 if(r&&t<r.assignedAt+4.8){
  if(r.westCover&&step41()<25&&t-r.assignedAt<1.65)return '警哨响起 · 林门提前换岗';
  if(r.departedAt==null)return '警哨响起';
  return r.wing==='drain'?'东侧升红旗 · 增援去晒场':
   r.wing==='road'?'西侧升红旗 · 增援去木堆':'西侧升红旗 · 增援去林道'
 }
 if(ridge41.mode==='A'||!nearby)return '';
 const u=step41();
 if(u>=30&&u<34)return '岗哨响铃 · 即将交接';
 return shift41()?'换岗中 · 留意守卫移动':''
}
function shelfHint413(){
 // Compass cue for the real shelf, independent of enemies or current alerts.
 const {x,z}=player;
 if(!params.crouch||Math.abs(x-59)>1.84||z>-96.8||z< -101.6||cos(rig.rot)<.72||combat.aim)return '';
 return x<60.47||z> -100.45?'贴右侧蹲行 · 到矮墙处停':'向右看晒场 · 保持蹲姿'
}
