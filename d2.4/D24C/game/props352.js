// Grip checks use the solid surface in prop coordinates. Distances are in
// torso units, independent of camera zoom, avatar scale or preview angle.
function checkProps352(c,index,state,report){
 const {id,item}=c,u=index/(c.frames-1),p=fieldPose33,h=handScenes;
 const visible=o=>!!(o?.visible&&o.parent?.visible);
 const local=(o,j)=>o.worldToLocal(arms[j].paw.getWorldPosition(V()));
 const distance=(o,j,nearest)=>{
  const at=local(o,j);
  const a=torso.worldToLocal(o.localToWorld(at.clone()));
  const b=torso.worldToLocal(o.localToWorld(nearest(at)));
  return a.distanceTo(b)
 };
 const boxGap=(o,j,x,y,z)=>distance(o,j,v=>v.clamp(V(-x,-y,-z),V(x,y,z)));
 const axisGap=(o,j,lo,hi)=>distance(o,j,v=>V(0,clamp(v.y,lo,hi),0));
 const required=(o,start,end,name)=>{
  if(!visible(o)&&u>=start&&u<=end)report(3,name+'缺失');
  return visible(o)
 };
 // Paws have a skin radius of .113–.127 plus a narrow outline.
 const contact=(d,j,name)=>{
  if(!Number.isFinite(d)||d>.148)report(3,name+'脱手',arms[j].side)
 };
 if(id==='observe'&&u>.14&&u<.86){
  const palm=local(head,0);
  if(palm.z<eyes[0].position.z-.056||palm.y<eyes[0].position.y-.006||palm.x>-.22)
   report(3,'遮光手停在眼后或低于视线',-1)
 }
 if(['letter','map','plot','compass'].includes(id)){
  const dial=id==='compass',letter=id==='letter',plot=id==='plot';
  const o=dial?p.dial:letter?p.letter:p.book;
  const name=dial?'指北针':letter?'信笺':'地图';
  if(required(o,.29,.70,name)){
   for(const j of plot?[1]:[0,1]){
    if(dial)contact(distance(o,j,v=>{
     const k=Math.min(1,.2/Math.max(1e-6,Math.hypot(v.x,v.z)));
     return V(v.x*k,clamp(v.y,-.037,.058),v.z*k)
    }),j,name);
    else contact(letter?boxGap(o,j,.2485,.01,.2175):boxGap(o,j,.338,.048,.232),j,name)
   }
  }
  if(plot&&required(p.pen,.22,.76,'铅笔')){
   contact(axisGap(p.pen,0,.06,.455),0,'铅笔');
   if(u>.22&&u<.76){
    const tip=p.book.worldToLocal(p.pen.getWorldPosition(V()));
    if(tip.distanceTo(p.curve.getPointAt(sm(.218,.765,u)))>.012)report(3,'笔尖离开笔迹',-1)
   }
  }
 }
 if(id==='drink'||id==='eat'){
  const o=h[item]||h[id==='drink'?'water':'bread'];
  if(required(o,.25,.68,id==='drink'?'水壶':'食物')){
   // Food ranges from thin herb sprigs to bowls and a mug with a handle.
   // Check the actual mesh in torso space, including the visibility and
   // changing size of individual bites, rather than a generic box.
   const mouth=torso.worldToLocal(head.localToWorld(V(0,-.222,.427)));
   const points=[arms[0].paw.position,arms[1].paw.position,mouth];
   const gaps=[Infinity,Infinity,Infinity],at=V();
   const inverse=torso.matrixWorld.clone().invert();
   o.traverseVisible(node=>{
    if(!node.isMesh||node.material===outline)return;
    const matrix=new T.Matrix4().multiplyMatrices(inverse,node.matrixWorld);
    const vertices=node.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
     at.fromBufferAttribute(vertices,i).applyMatrix4(matrix);
     for(let j=0;j<3;j++)gaps[j]=Math.min(gaps[j],at.distanceToSquared(points[j]))
    }
   });
   for(let j=0;j<2;j++)contact(sqrt(gaps[j]),j,id==='drink'?'水壶':'食物');
   if(Math.abs(u-.5)<.015&&sqrt(gaps[2])>.085)report(3,'食物或杯口未触嘴')
  }
 }
 if(id==='pry32'&&item==='boards'&&required(h.iron32,.23,.77,'铁片'))
  contact(boxGap(h.iron32,0,.045,.027,.27),0,'铁片');
 if(id==='toss32'&&required(h.stone32,.22,.46,'石子')){
  const d=local(h.root,0).distanceTo(h.stone32.position);
  if(d<.105)report(3,'石子完全藏在手掌内',-1);
  if(d>.133+.102*h.stone32.scale.x)report(3,'石子提前脱手',-1)
 }
 if(id==='bag'&&required(h.bag,.32,.68,'行囊'))
  contact(boxGap(h.bag,0,.29,.17,.16),0,'行囊');
 if(id==='bandage'){
  if(required(h.bandage,.25,.65,'绷带卷'))contact(boxGap(h.bandage,0,.116,.077,.116),0,'绷带卷');
  if(required(h.wrap,.35,.8,'敷料')){
   const pt=torso.worldToLocal(h.wrap.getWorldPosition(V()));
   if(new T.Line3(arms[1].elbow,arms[1].paw.position).closestPointToPoint(pt,true,V()).distanceTo(pt)>.025)
    report(3,'敷料脱离手臂',1)
  }
 }
 if(id==='light'&&required(h.spark,.25,.68,'火柴'))contact(axisGap(h.spark,0,0,.2),0,'火柴');
 if(id==='cook'&&required(h.spoon,.30,.72,'木勺'))contact(axisGap(h.spoon,0,.70,1),0,'木勺')
}

// Hero-local rehearsal fixtures. Keep these reference volumes independent
// of the animated spoon, match and pry tool so a bad reach is measurable.
const stageMarks352={pot:[0,.93,1.58],stove:[-.10,.33,1.23],board:[-.24,1.04,1.15],
 drawer:[-.06,.29,.579],fruit:[-.30,.28,.68],
 drawerBase:[0,-.214,.041,1.29,.072,.601],slot:[0,0,.037]};
function checkSet352(c,index,state,report){
 const u=index/(c.frames-1),id=c.id,h=handScenes;
 const local=(o,p=V())=>hero.worldToLocal(o.localToWorld(p));
 if(id==='cook'&&h.root?.visible&&h.spoon?.visible){
  const centre=V(...stageMarks352.pot),tip=local(h.spoon).sub(centre);
  if(u>.295&&u<.726&&(Math.hypot(tip.x,tip.z)>.235||tip.y>.02||tip.y<-.16))report(3,'勺尖离开锅内',-1);
  const handle=local(h.spoon,V(0,1,0)).sub(centre);
  if(crossesPot352(tip,handle))report(3,'勺柄穿过锅沿',-1)
 }
 if(id==='light'&&u>.45&&u<.635){
  if(!h.ember.visible||local(h.ember).distanceTo(V(...stageMarks352.stove))>.153)report(3,'火柴未碰到引火物',-1)
 }
 if(id==='pry32'&&u>.20&&u<.81){
  const slot=V(...stageMarks352.board).add(V(...stageMarks352.slot));
  if(local(h.iron32,V(0,0,.3245)).distanceTo(slot)>.009)report(3,'撬尖离开木板槽',-1)
 }
 if(id==='search'){
  // Measure visible surface vertices, including the boot sole when
  // kneeling. A hand-centre-only volume misses the drawer bottom.
  const [x,y,z,w,b,d]=stageMarks352.drawerBase;
  const centre=V(...stageMarks352.drawer).add(V(x,y,z));
  const inverse=hero.matrixWorld.clone().invert(),pt=V();
  function penetrates(o){
   let hit=false;
   o.traverseVisible(m=>{
    if(hit||!m.isMesh||m.material===outline)return;
    const vertices=m.geometry.attributes.position;
    const matrix=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld);
    for(let i=0;i<vertices.count;i++){
     pt.fromBufferAttribute(vertices,i).applyMatrix4(matrix).sub(centre);
     if(Math.abs(pt.x)<w/2-.002&&Math.abs(pt.y)<b/2-.002&&Math.abs(pt.z)<d/2-.002){hit=true;break}
    }
   });
   return hit
  }
  for(const leg of legs)if(penetrates(leg.foot))report(1,'靴子穿入抽屉底板',leg.side);
  for(const a of arms)if(penetrates(a.paw))report(1,'手掌穿入抽屉底板',a.side);
  if(h.root.visible&&h.wood.visible&&penetrates(h.wood))report(1,'木柴穿入抽屉底板',-1)
 }
 if(id==='search'&&u>.25&&u<.53){
  for(const a of arms){
   const pt=local(a.paw).sub(V(...stageMarks352.drawer));
   if(Math.abs(pt.x)>.574||Math.abs(pt.z)>.26||pt.y<-.09||pt.y>.21)report(3,'手未伸入抽屉',a.side)
  }
 }
 if(id==='pick'&&u>.34&&u<.43){
  if(!h.apple.visible||local(h.apple).distanceTo(V(...stageMarks352.fruit))>.075)report(3,'采集点偏离苹果',-1)
 }
}

// Include the whole approach and recovery. The bowl can be inside the pot
// even when the shaft reaches it through the wall. Allow for shaft radius.
function crossesPot352(tip,end,inner=.293,outer=.333,lip=.039){
 const axis=end.clone().sub(tip);
 const steps=Math.max(1,Math.ceil(axis.length()/.02));
 for(let k=0;k<=steps;k++){
  const f=k/steps,y=tip.y+axis.y*f;
  if(y>lip+.026||y<-.39)continue;
  const radius=Math.hypot(tip.x+axis.x*f,tip.z+axis.z*f);
  if(radius>inner-.026&&radius<outer+.026)return true
 }
 return false
}
