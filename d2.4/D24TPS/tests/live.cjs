// Independent final-frame check. Reconstruct heights from the indexed triangles the GPU receives.
'use strict';
const {run,read}=require('./rig.cjs'),fs=require('fs'),assert=require('node:assert/strict'),crypto=require('crypto');
const html=read('dist/Anim-War-Motion-AB.html');
function live(side){
 const land=scene.children.find(n=>n.geometry?.parameters?.heightSegments===514)?.geometry;
 if(!land?.index)throw Error('Missing indexed ground');
 const attr=land.attributes.position,{widthSegments:n,heightSegments:m}=land.parameters;
 const x0=attr.getX(0),z0=attr.getZ(0),dx=(attr.getX(n)-x0)/n,dz=(attr.getZ(m*(n+1))-z0)/m;
 function floorAt(x,z){
  const cell=Math.floor((z-z0)/dz)*n+Math.floor((x-x0)/dx);
  for(let j=cell*6;j<cell*6+6;j+=3){
   const a=land.index.getX(j),b=land.index.getX(j+1),c=land.index.getX(j+2);
   const ux=attr.getX(b)-attr.getX(a),uz=attr.getZ(b)-attr.getZ(a);
   const vx=attr.getX(c)-attr.getX(a),vz=attr.getZ(c)-attr.getZ(a);
   const px=x-attr.getX(a),pz=z-attr.getZ(a),den=ux*vz-uz*vx;
   const u=(px*vz-pz*vx)/den,v=(ux*pz-uz*px)/den;
   if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)return attr.getY(a)*(1-u-v)+attr.getY(b)*u+attr.getY(c)*v;
  }
  throw Error('uncovered ground '+[x,z])
 }
 setMotionVersionSX(side==='B');sxMute=true;renderer.render=()=>{};
 const results=[];
 const capture=()=>[head,torso,scarf,gun,...arms.flatMap(a=>[a.paw,a.fore]),...legs.flatMap(a=>[a.thigh,a.foot])].flatMap(o=>o.matrixWorld.elements);
 for(const hz of [20,30,60,120]){
  m6Clear();sxKeys.clear();sxHold=sxMouse=sxAim=sxFocus=false;sxWait=0;
  resetQA();beginSX(freshSX());sxPage='';sxMute=true;
  inputSX('KeyW',true,false);
  const rec={hz,side,frames:0,peakGap:0,overlap:Infinity,peakBurial:-Infinity,minZ:Infinity,freeze:0,drift:0};
  seriesQA('final','hero',hz+'Hz');
  motionObserverSX=dt=>{
   if(!dt)return;
   const p=sx.player,k=auditJointSX(floorAt);
   if(![k.gap,k.overlap,k.clear].every(Number.isFinite))throw Error('invalid head');
   rec.overlap=Math.min(rec.overlap,k.overlap);
   const loc={tick:sx.tick,i:rec.frames,x:p.x,z:p.z};
   if(k.gap>rec.peakGap){rec.gapAt=loc;rec.peakGap=k.gap}
   if(-k.clear>rec.peakBurial){rec.burialAt=loc;rec.peakBurial=-k.clear}
   rec.minZ=Math.min(rec.minZ,p.z);
   heroQA(p,30*dt);rec.frames++
  };
  for(let i=1;i<=hz*9;i++){
   while(sx.tick<Math.floor(i*30/hz))stepSX();
   sxRender(1/hz);
   if(side==='B'&&i%(hz/2)===0){
    const first=capture(),before=JSON.stringify(sx);
    for(let k=0;k<3;k++){
     sxRender(0);
     if(JSON.stringify(sx)!==before)throw Error('redraw mutated world');
     rec.drift=Math.max(rec.drift,...capture().map((n,i)=>Math.abs(first[i]-n)));
     rec.freeze++
    }
   }
  }
  motionObserverSX=null;results.push(rec)
 }
 const clips=[];
 for(const {name,samples} of motionClipsSX()){
  resetQA();
  const c={name,max:-Infinity,at:0,n:0};
  for(const p of samples){
   heroFrame(p);const f=auditJointSX(floorAt);
   if(!Number.isFinite(f.clear))throw Error('invalid floor');
   if(-f.clear>c.max){c.max=-f.clear;c.at=c.n}c.n++
  }
  clips.push(c);
 }
 report({results,clips,stats:resultQA})
}
const record={sha:crypto.createHash('sha256').update(html).digest('hex')};
for(const s of ['A','B'])run(html,['face','catalog','check'].map(f=>read('motion/'+f+'.js')).join('\n')+'\n('+live.toString()+')("'+s+'");',{report:r=>record[s]=r});
fs.writeFileSync('reports/live.json',JSON.stringify(record,null,1));
for(const s of ['A','B']){
 const r=record[s];console.log(s,r.results.map(t=>[t.hz,t.minZ,t.peakGap,t.peakBurial,t.drift,t.overlap]),Object.keys(r.stats.faults));
 assert(r.results.every(t=>t.frames===9*t.hz&&t.minZ<28));
}
assert(record.A.results.every(t=>t.peakGap>.02));
assert(record.B.results.every(t=>t.peakGap<=.002&&t.peakBurial<=.012&&t.overlap>=.008&&t.drift<1e-6&&t.freeze===54));
assert.equal(record.B.stats.failed,0);
console.log('GPU ground',record.B.clips.filter(t=>t.max>.012));
assert(record.B.clips.length===13&&record.B.clips.every(t=>t.n&&t.max<=.012));
