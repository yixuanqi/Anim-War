'use strict';
// CPU-only checks. Evaluate the unmodified game camera, collision and easing
// functions with Three.js vectors. The reduced yard contains the trunk,
// stove, walls and log pile only. Neither a full-world run nor a renderer.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..');
const [target,id]=process.argv.slice(2);
if(require.main===module)assert.ok(['D24R6','D24R68'].includes(target));
const original='Quality/evidence/R6-20261229-1d203ee1-';
const sources={driver:fileSha(__filename),'D24TPS/game/three.js':fileSha(path.join(root,'D24TPS/game/three.js'))};
function read(f){
 const abs=path.resolve(root,f);
 sources[f]=fileSha(abs);
 return fs.readFileSync(abs)
}
function frames(s,c){
 const f=original+s+'/retrace-'+c+'.json';
 return JSON.parse(read(f)).frames
}
function rotate(x,z,k){
 return [[x,z],[z,-x],[-x,-z],[-z,x]][k]
}
const T=require('../../D24TPS/game/three.js');
const build=(dir='D24R68')=>{
 const camera=new T.PerspectiveCamera(54,16/9,.05,350),hero=new T.Object3D();
 const src=f=>read(f).toString('utf8');
 const space=src('D24TPS/game/sx-space.js');
 const cam=src(dir+'/game/tps-camera.js');
 const settings=src(dir+'/game/r6-settings.js').split('const r6Controls=')[0];
 const look=src(dir+'/game/sx-look.js');
 return new Function('T','camera','hero',`
 const D24BANK=false, PI=Math.PI, {sin,cos}=Math, V=(...args)=>new T.Vector3(...args), heightSX=()=>0;
 const sx={},sxMouse=false,sxFocus=false;let sxAim=false,bankLensBlocked24;
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 ${space}
 ${settings}
 let r6Prefs=r6Comfort,portrait=false;
 ${look}
 ${cam}
 function run(frames,fixed=false,opts={}){
 tpsRig=null;r6Prefs={...r6Comfort,...opts};camera.aspect=opts.aspect||16/9;portrait=camera.aspect<1;
 sxAim=!!opts.aimed;
 const dt=opts.dt||.016;
 if(fixed){r6Resolve=(r,a,end)=>({eye:V(...frames[0].pos),h:{id:frames[0].source}})}
 const rows=[];
 for(const f of frames){
 const p={...f,lift:0};
 hero.position.set(fixed?f.anchor[0]:f.x,fixed?f.anchor[1]-1.89+.42*f.crouch+.54*f.prone:0,fixed?f.anchor[2]:f.z);sx.tick=f.tick;
 r6Camera(p,dt,0);
 const {eye,anchor,hit,loss,visible,cover}=tpsRig;
 // Independent orbit error for free look and settled full aim. No transition
 // or mixed aim input is allowed in this reduced fixture.
 if(f.aim!==Number(sxAim))throw Error('non-stationary composition');
 const axial=V(-sin(f.view)*cos(f.pitch),sin(f.pitch),-cos(f.view)*cos(f.pitch));
 const lateral=V(-cos(f.view),0,sin(f.view)),up=lateral.clone().cross(axial);
 const delta=eye.clone().sub(anchor);
 const error=V(delta.dot(lateral)-(sxAim?r6Prefs.aimShoulder:r6Prefs.shoulder),delta.dot(up),
   delta.dot(axial)-(sxAim&&!r6Prefs.fixed?r6Prefs.aimArm:r6Prefs.arm));
 if(!fixed&&error.distanceTo(tpsRig.error)>1e-8)throw Error('orbit error mismatch');
 const angular=camera.getWorldDirection(V()).angleTo(axial.negate())*180/PI;
 const old=rows.at(-1),prev=old?V(...old.eye):eye;
 const radius=Math.max(.105,camera.near*Math.hypot(1,Math.tan(camera.fov*PI/360)*Math.hypot(1,camera.aspect))+.027);
 const clipped=traceSX(anchor,eye,radius,[solidsSX],false).id||traceSX(prev,eye,radius,[solidsSX],false).id;
 rows.push({i:f.i,eye:eye.toArray(),dist:eye.distanceTo(anchor),hit,loss,visible,cover,error,clipped,angular,
   displacement:old?old.error.distanceTo(error):0,reserved:!!tpsRig.reserved,
   residual:old?old.error.distanceTo(error)*.0167/dt:0});
 }
 return rows
 }
 return {run,sxBox}
 `)(T,camera,hero)
};
function barn(t,quarter=0){
 const sxBox=(x,y,z,w,h,d,id)=>{const [dx,dz]=rotate(x,z,quarter);t.sxBox(dx,y,dz,...(quarter%2?[d,h,w]:[w,h,d]),id)};
 sxBox(-25,2.72*.94,3.31,.51*.94,5.44*.94,.51*.94,'trunk');
 for(const sign of [-1,1]){
 sxBox(-22,2,sign===1?3.2:-2.7,.26,4,sign===1?3.6:2.6,'wall');
 sxBox(-17,2,sign===1?5:-4,10,4,.26,'wall')
 }
 sxBox(-22,.42,0,.26,.84,2.8,'sill');
 sxBox(-22,3.33,0,.26,1.34,2.8,'wall');
 sxBox(-20,.665,-3.19,1.97,1.33,1.204,'stove');
 sxBox(-17.97,.78,3.75,2.953,1.56,1.712,'logs');
}

if(require.main!==module){module.exports={build,barn,read,frames,sources,original,root};return}
const cases=[];
function add(name,ok,details){cases.push({name,ok,...details})}
const raw=JSON.parse(read(original+'contact/C08-turn.json')).frames;
const old=j=>raw.find(f=>f.i===j);
const exact=(r,p)=>Math.hypot(...r.eye.map((x,i)=>x-p.pos[i]))<1e-6;
const near=(x,y)=>Math.abs(x-y)<1e-6;
for(let k=0;k<4;k++){
 // Quarter turns of the entire fixture guard against world-axis branches.
 for(const pixels of [349,335,363]){
  const scene=build(target);barn(scene,k);
  const inputs=raw.map(f=>{
   const [x,z]=rotate(f.x,f.z,k);
   return {...f,x,z,view:f.view+k*Math.PI/2+(f.i<68?0:(349-pixels)*.0045)}
  });
  const rows=scene.run(inputs),prev=rows.find(v=>v.i===67),now=rows.find(v=>v.i===68);
  if(target==='D24R6'&&k===0&&pixels===349){
   assert.ok(exact(prev,old(67))&&exact(now,old(68))&&near(now.residual,.8489777833499963))
  }
  const peak=Math.max(...rows.map(r=>r.residual)),clip=rows.find(r=>r.clipped);
  add('turn/'+k+'/'+pixels,!clip&&peak<=.25&&prev.dist>1.5&&now.dist>1.5,
    {before:prev.dist,after:now.dist,peak,clip:clip?.i,frame:now.i,source:now.hit})
 }
}
const A=frames('closeA','A'),C=frames('closeC','C');
{
 const scene=build(target);
 barn(scene);
 const rows=scene.run(A.filter(f=>f.i>4557&&f.i<=4840));
 const old=rows.find(r=>r.i===4693),peak=Math.max(...rows.map(r=>r.residual));
 if(target==='D24R6')assert.ok(exact(old,A[4692]));
 // Evaluate the rendered metal flue independently of the camera solver.
 const gaps=rows.map(r=>Math.hypot(r.eye[0]+20,r.eye[2]+3.38)-.26);
 const worst=Math.min(...gaps),i=gaps.indexOf(worst);
 const front=A[4692],sight=new T.Ray(new T.Vector3(...old.eye),new T.Vector3(...front.ray));
 const pipe=new T.Box3(new T.Vector3(-20.26,1.387,-3.64),new T.Vector3(-19.74,4.041,-3.12));
 const point=sight.intersectBox(pipe,new T.Vector3()),dist=point?point.distanceTo(sight.origin):null;
 add('flue',worst>=.105&&(!point||dist>old.dist)&&peak<=.25&&!rows.some(r=>r.clipped),
   {frame:old.i,oldLine:dist,arm:old.dist,nearest:worst,closestFrame:rows[i].i,peak})
}
// Replay actual R6.5 distances to check only the hero fade response. The
// full browser runs separately verify new positions and visible pixels.
for(const [name,f] of [['corner',A[4226]],['ford',C[7951]],['free',C[9472]]]){
 const [r]=build(target).run([f],true);
 assert.ok(near(r.dist,f.dist),'recorded shoulder anchor diverged');
 add(name,r.visible&&(name==='free'?r.cover===1:r.cover>=.08&&r.cover<=.52),
     {frame:f.i,arm:r.dist,cover:r.cover,visible:r.visible})
}
const failures=cases.filter(r=>!r.ok).map(r=>r.name);
const results={target,inputs:sources,tests:cases.length,failures,cases};
if(id){
 assert.match(id,/^R6-[A-Za-z0-9-]+$/);
 const dir=path.join(root,'Quality/evidence',id);
 fs.mkdirSync(dir);
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(results,null,2),{flag:'wx'})
}
console.log(JSON.stringify(results,null,1));
if(failures.length)process.exitCode=1;
