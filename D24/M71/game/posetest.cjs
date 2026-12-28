// node posetest.cjs --source  (or --release --file=dist/index.html)
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,'game did not start');
 const step=()=>({lift:0,slope:0,roll:0});
 function sample(p,overrides={}){
  const state={move:1,run:0,low:0,aim:0,armed:0,carry:false,kit:true,turn:0,step,...overrides};
  Object.assign(motion,state,{p,t:p});pose(0,state)
 }
 for(const run of [0,.25,.5,.75,1]){
  let xy=0,xx=0,yy=0;
  for(let i=0;i<96;i++){
   sample(i/96,{run,armed:.74*run});
   const x=arms[0].paw.position.clone().sub(arms[1].paw.position).applyQuaternion(torso.quaternion).z;
   const y=legs[0].foot.position.z-legs[1].foot.position.z;
   xy+=x*y;xx+=x*x;yy+=y*y;
   for(const a of arms){
    assert(Math.abs(a.shoulder.distanceTo(a.elbow)-.255)<.001,'upper sleeve stretched');
    assert(Math.abs(a.elbow.distanceTo(a.paw.position)-.266)<.001,'forearm stretched');
    assert(a.elbow.x*a.side>.42,'elbow folded into coat')
   }
  }
  assert(xy/Math.sqrt(xx*yy)<-.94,'arms are out of phase with the opposite foot')
 }
 console.log('PASS opposite-foot swing and consistent arm lengths through walk and sprint');
 // Real dt, varying velocity, braking and uneven ground. Reconstruct bone
 // centres from rendered sleeves independently of the solver or checker.
 const legLength=.255*(1-.222*body.amount);
 for(const fps of [15,30,60])for(const slope of [-.22,0,.22])for(const forward of [-1,0,1]){
  Object.assign(motion,{t:0,p:0,move:0,run:0,low:0,stepping:false});
  let previous;
  for(let i=0;i<7*fps;i++){
   const t=i/fps,move=+(t>=.2&&t<5.3),run=+(t>=1.54&&t<3.1),low=+(t>=3.9&&t<6.2);
   pose(1/fps,{move,run,low,forward,strafe:forward?0:.75,aim:0,armed:0,turn:0,carry:false,kit:true,
    step:(x,z)=>({lift:slope*z,slope,roll:0})});
   const knees=legs.map((l,j)=>{
    const ankle=l.foot.position,knee=l.calf.position.clone().multiplyScalar(2).sub(ankle);
    const hip=l.thigh.position.clone().multiplyScalar(2).sub(knee);
    for(const end of [ankle,hip])assert(Math.abs(knee.distanceTo(end)-legLength)<1e-6,'leg resized');
    assert(Math.abs(hip.y-torso.position.y)<.073,'hip detached from jacket');
    if(previous)assert(knee.distanceTo(previous[j])<.235*30/fps+.012,'knee flipped');
    return knee
   });
   previous=knees
  }
 }
 console.log('PASS fixed thighs and shins, slope, acceleration and braking at 15, 30, 60 fps');
 for(const weapon of [0,1,2]){
  combat.weapon=weapon;
  for(const run of [0,1]){
   let prev;
   for(let i=0;i<48;i++){
    sample(i/48,{run,carry:true,armed:run?.74:.77,aim:run?0:.5});
    const grip=arms[1].paw.position.clone().sub(gun.position).applyQuaternion(gun.quaternion.clone().invert());
    if(prev&&!(run&&weapon===0))assert(prev.distanceTo(grip)<.001,'support paw slipped off stock');
    prev=grip
   }
  }
 }
 console.log('PASS weapon contact during travel');
 sample(0,{move:0});gesture('bag',.5,null,0);
 let prior=arms.map(a=>a.paw.position.clone());
 for(let i=1;i<=135;i++){
  sample(0,{move:0});gesture('bandage',i/135,'bandage',i/60);
  const [work,brace]=arms;
  assert(work.paw.position.distanceTo(brace.paw.position)>.28,'paws intersect while wrapping');
  for(const [j,a] of arms.entries()){
   assert(a.paw.position.distanceTo(prior[j])<.065,'discontinuous bandage motion');
   prior[j].copy(a.paw.position)
  }
  if(handScenes.wrap.visible&&handScenes.root.visible){
   const p=handScenes.wrap.position.clone().sub(torso.position).applyQuaternion(torso.quaternion.clone().invert());
   assert(new T.Line3(brace.elbow,brace.paw.position).closestPointToPoint(p,true,V()).distanceTo(p)<.001,'wrap left sleeve')
  }
 }
 assert(!handScenes.root.visible,'bandage props remain after use');
 console.log('PASS bag to bandage transition, paw clearance and sleeve attachment');
 for(const [id,item] of [['pick','apple'],['search','wood'],['cook',null],['toss32',null]]){
  const h=handScenes;let previous,contacts=0;
  for(let i=0;i<=200;i++){
   sample(0,{move:0});gesture(id,i/200,item,1.25*i/200,0,1.6);
   hero.updateWorldMatrix(true,true);
   const main=arms[0],tip=main.paw.getWorldPosition(V());
   if(previous)assert(previous.distanceTo(main.elbow)<.05,id+' elbow flipped during reach');
   previous=main.elbow.clone();
   for(const a of arms){
    assert(Math.abs(a.shoulder.distanceTo(a.elbow)-.255)<.001,id+' upper length');
    assert(Math.abs(a.elbow.distanceTo(a.paw.position)-.266)<.001,id+' fore length');
    const faceLocal=head.worldToLocal(a.paw.getWorldPosition(V()));
    assert(Math.hypot(faceLocal.x/.528,faceLocal.y/.413,faceLocal.z/.476)>1.22,id+' inside cheek')
   }
   if(!h.root.visible)continue;
   if(item&&h[item].visible){
    assert(h[item].getWorldPosition(V()).distanceTo(tip)<.14,id+' item lost');contacts++
   }else if(id==='cook'&&h.spoon.visible){
    const grip=h.spoon.worldToLocal(tip);
    assert(Math.hypot(grip.x,grip.z)<.005&&grip.y>.78&&grip.y<.98,'lost wooden spoon');contacts++
   }else if(id==='toss32'&&h.stone32.visible){
    const offset=hero.worldToLocal(tip).distanceTo(h.stone32.position);
    assert(offset>.114&&offset<.205,'stone buried in palm or floating before release');contacts++
   }
  }
  assert(contacts>48,id+' missing carried prop')
 }
 console.log('PASS two-link reach, elbow continuity, clearance and item grips for forage, search, cooking and throw')
 // Measure the shaft at each level's real stove height, throughout the
 // entrance and exit too. A tip inside the soup alone is insufficient.
 const stoves=outsideStops.filter(s=>s.kind==='camp').concat(roomFire);
 assert(stoves.length>=6);
 assert(crossesPot352(V(0,-.04,0),V(-.3,-.34,-1)));
 for(const site of stoves){
  const height=site.y-(site===roomFire?0:floorAt(site.x,site.z));
  const distance=Math.hypot(site.fx-site.x,site.fz-site.z);
  const origin=V(0,height+.934,distance);
  for(let i=0;i<=113;i++){
   sample(0,{move:0});gesture('cook',i/113,null,i/30,height,distance);
   hero.updateWorldMatrix(true,true);
   const h=handScenes;
   if(!h.root.visible||!h.spoon.visible)continue;
   const p=y=>hero.worldToLocal(h.spoon.localToWorld(V(0,y,0))).sub(origin);
   const tip=p(0);
   assert(!crossesPot352(tip,p(1),.366,.446,.04),site.label+' rim strike '+i+' at '+height);
   if(i>=36&&i<=80)assert(tip.y<.02&&tip.y>-.09&&Math.hypot(tip.x,tip.z)<.13);
   const face=head.worldToLocal(arms[0].paw.getWorldPosition(V()));
   assert(Math.hypot(face.x/.528,face.y/.413,face.z/.476)>1.22,site.label+' cheek '+i+' at '+height)
  }
 }
 console.log('PASS stir, lift and clear the rim at',stoves.length,'stoves');
 // Exercise every edible item, including the tea mug and thin herb meshes.
 let meals=0;
 for(const [item,def] of Object.entries(supplies)){
  const action=def[3];
  if(action!=='eat'&&action!=='drink')continue;
  const c={...clip351(action),item};let prev=null;
  for(let i=0;i<c.frames;i++){
   sampleClip351(c,i);
   prev=checkRig351(c,i,prev);
   const {issues}=prev;
   assert(!issues.length,item+' '+(i+1)+' '+issues.map(e=>e.note).join(', '))
  }
  meals++
 }
 assert(meals>=11);
 console.log('PASS actual food mesh contacts at both paws and mouth for '+meals+' items');
 // Negative controls at the edges of clips, where the old mid-animation
 // checks missed floating props. Resolve references after lazy prop creation.
 for(const [id,index,prop,note] of [
  ['letter',9,'letter',/信笺脱手/],['pry32',82,'iron32',/铁片脱手/],
  ['drink',11,'water',/水壶脱手/],['toss32',16,'stone32',/石子完全藏在/]
 ]){
  const c=clip351(id);
  sampleClip351(c,index);
  const o=(c.group===0?fieldPose33:handScenes)[prop];
  assert(o.visible&&o.parent.visible,id+' requires a visible item');
  const origin=o.position.clone();
  if(id==='toss32')o.position.copy(hero.worldToLocal(arms[0].paw.getWorldPosition(V())));
  else o.position.z+=.58;
  hero.updateWorldMatrix(true,true);
  assert(checkRig351(c,index,null).issues.some(e=>note.test(e.note)),id+' failed to detect '+note);
  o.position.copy(origin)
 }
 console.log('PASS early letter and flask, late pry bar and occluded stone negative controls')

}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
