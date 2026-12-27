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
    assert(h.stone32.getWorldPosition(V()).distanceTo(tip)<.001,'lost stone before release');contacts++
   }
  }
  assert(contacts>48,id+' missing carried prop')
 }
 console.log('PASS two-link reach, elbow continuity, clearance and item grips for forage, search, cooking and throw')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
