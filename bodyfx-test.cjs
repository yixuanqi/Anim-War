// Weather reactions on the production rabbit rig, including busy-hand priority.
// node bodyfx-test.cjs --source --fps=30
'use strict';
const {code,context}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'game not ready: '+$('#loading span').textContent);
 const p=bodyFx34,b=body34(),w={rain:0,temp:18,wind:.77},dt=1/fps;
 let previous=null,run=0,carry=false,gestureKind=null,field=null;
 const base={turn:0,low:0,aim:0,armed:0,kit:true,step:()=>({lift:0,slope:0,roll:0})};
 const armPose=()=>arms.map(a=>a.paw.position.clone());
 function frame(){
  pose(dt,{...base,move:run,run,carry});
  gesture(gestureKind,.5,null,motion.t);
  frameFieldPose33(dt,field,.43);
  const before=armPose();
  frameBody34(w,b,dt);
  hero.updateWorldMatrix(true,true);
  hero.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite),'invalid matrix '+o.name));
  const tag=[task?.kind,p.pose,p.age,task?.u].join(' ');
  if(gestureKind||field||carry){
   for(const [i,a] of arms.entries())assert(before[i].distanceTo(a.paw.position)<1e-6,'stolen hand');
   previous=null;return
  }
  assert(arms[0].paw.position.distanceTo(arms[1].paw.position)>.225,'intersected paws '+tag);
  for(const [i,a] of arms.entries()){
   assert(Math.abs(a.elbow.distanceTo(a.shoulder)-.255)<.001,'upper arm '+tag);
   assert(Math.abs(a.elbow.distanceTo(a.paw.position)-.266)<.001,'forearm '+tag);
   if(previous)assert(previous[i].distanceTo(a.paw.position)<7.5*dt,'wrist jump '+tag);
   const v=head.worldToLocal(a.paw.getWorldPosition(V()));
   const gap=Math.hypot(v.x/.529,v.y/.411,v.z/.482);
   assert(gap>1.105,'cheek overlap '+gap+' '+tag)
  }
  previous=armPose()
 }
 const tick=n=>{for(let i=0;i<Math.ceil(n*fps);i++)frame()};
 setLook32(defaults);kit34();
 const original=jacket.material,greenBefore=original.color.getHex();
 life.kit34.wet[0]=100;tick(.36);
 assert(jacket.material!==original&&jacket.material.color.getHex()!==greenBefore&&original.color.getHex()===greenBefore);
 life.kit34.wet[0]=0;frame();assert.equal(jacket.material,original);
 w.rain=.41;tick(.65);assert.equal(p.pose,'drops');
 assert(head.rotation.x<-.22&&arms[0].paw.position.z>.61);
 w.rain=1;run=1;tick(1.25);assert.equal(p.pose,'brim');
 const rim=head.worldToLocal(arms[0].paw.getWorldPosition(V()));
 assert(rim.x<-.59&&rim.z>.26&&Math.abs(rim.y)<.03,'lost helmet grip');
 w.rain=0;b.wet=67;run=0;life.room=0;tick(.5);
 assert(p.shake>0&&p.pose==='shake'&&p.drops?.visible);tick(1.32);
 life.room=-1;b.temp=34;w.temp=5;tick(.72);
 assert(p.pose==='cold'&&p.puff?.visible,'missing shiver or breath');
 const puff=p.puff.position.clone();tick(.25);assert(p.puff.position.y>puff.y);
 tick(1.7);b.temp=39;w.temp=26;tick(1);assert.equal(p.pose,'wipe');
 tick(2);
 console.log('PASS independent wet cloth, rain, helmet grip, shake, shiver, breath and sweat');
 b.temp=36.8;
 for(const kind of bodyActions34){
  for(const part of (kind==='change34'?['coat','scarf','hat','bag']:[null]))for(const room of [-1,0]){
   life.room=room;
   const n=Math.round(fps*({change34:1.6,dry34:2,warm34:4.5,wrap34:1.8})[kind]);
   for(let i=0;i<=n;i++){
    task={kind,part,u:i/n,coat:2};frame();
    if(Math.abs(task.u-.56)>.09)continue;
    if(kind==='warm34'){
     assert(legs[0].foot.position.z<-.15&&torso.position.y<.415,'knee did not lower');
     assert(arms.every(a=>a.paw.position.z>.42))
    }
    if(kind==='dry34'){
     const item=p.folds[2];assert(item.visible);
     const centre=arms[0].paw.position.clone().lerp(arms[1].paw.position,.5);
     assert(item.position.distanceTo(centre)<.03,'cloth not in reach')
    }
    if(kind==='wrap34')assert(p.cloak?.visible);
   }
   task=null;frame();assert(!p.cloak?.visible&&p.folds.every(f=>!f.visible))
  }
 }
 console.log('PASS changing, kneeling at fire, folded garment and cloak');
 life.room=-1;b.temp=34;w.rain=1;b.blanket=true;tick(.3);assert(p.cloak.visible);
 carry=true;tick(.5);assert(gun.visible);carry=false;
 gestureKind='bandage';tick(.36);gestureKind=null;
 field='plot';tick(.72);assert(fieldPose33.book.visible);field=null;tick(.58);
 b.blanket=false;frame();assert(!p.cloak.visible);
 console.log('PASS weapon, bandage and sketch priority');
 // Run the integrated action path, not only individual poses.
 const pump=s=>{for(let i=0;i<Math.ceil(s*fps);i++)game(last+1000*dt)};
 for(const e of front31.ai.units){e.hp=0;e.mode='down'}
 b.temp=36.8;params.carry=true;awake();pump(.3);
 commitKit34(planKit34('hat',2));
 pump(.81);assert(task?.kind==='change34'&&!gun.visible&&!handScenes.active);
 assert(arms.every(a=>a.paw.position.y>.91),'helmet adjustment not visible');
 pump(1.07);assert(!task&&gun.visible&&wearing.hat===2);
 capture31('blanket test');pump(.15);
 $('#wrap34').click();pump(1.26);
 assert(p.cloak.visible&&!gear.pack.visible&&!steelCap.visible);
 pump(.76);
 assert(body34().blanket&&p.cloak.visible&&inBarn32());
 console.log('PASS live change, weapon restoration, confiscation and blanket pickup')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
