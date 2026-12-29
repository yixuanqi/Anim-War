'use strict';
// Additional mathematical stress sweeps for the yard close-up. Input positions
// exercise camera geometry; they are not certified gameplay routes. No browser,
// hidden clock, synthetic frame presented as real-time, or gameplay mutation.
const {build,barn,read,sources,original,root}=require('./r68tight.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const id=process.argv[2];
if(id)assert.match(id,/^R6-[A-Za-z0-9-]+$/);
const old=build('D24R6'),cur=build('D24R68');barn(old);barn(cur);
const records=JSON.parse(read(original+'contact/C08-turn.json')).frames;
const model=records.find(f=>f.i===67);
const all=[];
const profiles={
 default:{},tight:{arm:4.2},long:{arm:6.6},wide:{fov:70,aspect:2560/1080},portrait:{aspect:.5},
 flat:{shoulder:0,pitch:0},high:{pitch:.36},low:{pitch:-.18},edge:{shoulder:.5},
 rate30:{dt:1/30},rate120:{dt:1/120}
};
function measure(scene,frames,options){
 const rows=scene.run(frames,false,options);
 let max=rows[0],min=rows[0],clip=null,flips=0,velocity=0;
 for(const [n,r] of rows.entries()){
  if(r.clipped&&!clip)clip=r;
  if(r.residual>max.residual)max=r;
  if(r.dist<min.dist)min=r;
  if(n&&rows[n-1].visible!==r.visible)flips++;
  if(n)velocity+=Math.abs(r.dist-rows[n-1].dist)
 }
 const sorted=rows.slice(1).map(r=>r.residual).sort((a,b)=>a-b);
 const quantile=q=>sorted[Math.ceil(q*sorted.length)-1];
 return {peak:max.residual,frame:max.i,min:min.dist,clip:clip?.i,flips,travel:velocity,
  rawPeak:Math.max(...rows.map(r=>r.displacement)),p95:quantile(.95),p99:quantile(.99),
  firstAlert:rows.find(r=>r.residual>.25)?.i??null,angle:Math.max(...rows.map(r=>r.angular))}
}
function test(group,profile,x,z,pixels,angles){
 const opts=profiles[profile];
 const frames=angles.map((v,i)=>({...model,tick:24+Math.floor(i/2),i,x,z,view:Math.PI-v,pitch:opts.pitch??model.pitch}));
 all.push({group,profile,x,z,pixels,sign:Math.sign(angles[1]),A:measure(old,frames,opts),B:measure(cur,frames,opts)})
}
const grid=[245,275,335,349,363,410,445];
for(const x of [-24.85,-24.5,-24.2,-23.9,-23.6,-23.3,-23.0,-22.8])
 for(const z of [.3,.6,.9,1.2,1.5,1.8,2.1,2.4,2.7,3,3.3,3.6,3.9])
  for(const px of grid){
   if(Math.hypot(x+25,z-3.31)<1.1)continue;
   test('positions','default',x,z,px,[0,...Array(3).fill(px*.0045)])
  }
for(const [name,opts] of Object.entries(profiles)){
 for(const px of [...grid,-349]){
  test('options',name,model.x,model.z,px,[0,...Array(8).fill(px*.0045)])
 }
 for(const x of [-23.4,-22.96]){
  const n=Math.round(1.6/(opts.dt||.016));
  for(const sign of [-1,1]){
   const angles=Array.from({length:n+1},(_,j)=>sign*2.65*j/n);
   angles.push(...angles.slice(0,-1).reverse(),...Array(Math.ceil(1.5/(opts.dt||.016))).fill(0));
   test('sweep',name,x,model.z,null,angles)
  }
 }
}
const counts={};
for(const key of ['positions','options','sweep']){
 const rows=all.filter(z=>z.group===key);
 const reduce=v=>({alerts:rows.filter(x=>x[v].peak>.25).length,peak:Math.max(...rows.map(x=>x[v].peak)),
  clips:rows.filter(x=>x[v].clip!=null).length,flips:rows.reduce((s,x)=>s+x[v].flips,0),
  totalChangeM:rows.reduce((s,x)=>s+x[v].travel,0),angle:Math.max(...rows.map(x=>x[v].angle))});
 counts[key]={n:rows.length,A:reduce('A'),B:reduce('B'),
  worse:rows.filter(x=>x.B.peak>x.A.peak+.001).length,newAlerts:rows.filter(x=>x.A.peak<=.25&&x.B.peak>.25).length}
}
const identify=({group,profile,x,z,pixels,sign,A,B})=>({
 group,profile,x,z,pixels,sign,before:A.peak,after:B.peak,beforeFrame:A.frame,afterFrame:B.frame
});
const worse=all.filter(x=>x.B.peak>x.A.peak+.001).map(identify);
const persistent=all.filter(x=>x.B.peak>.25&&x.A.peak>.25).map(identify);
const newAlerts=all.filter(x=>x.B.peak>.25&&x.A.peak<=.25).map(identify);
const report={driver:fileSha(__filename),sources,profiles,counts,worse,persistent,newAlerts,all};
if(id){
 const dir=path.join(root,'Quality/evidence',id);
 fs.mkdirSync(dir);
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(report,null,1),{flag:'wx'});
 for(const name of ['sx-look.js','tps-camera.js']){
  const src=path.join(root,'D24R68/game',name);
  assert.equal(fileSha(src),sources['D24R68/game/'+name]);
  fs.copyFileSync(src,path.join(dir,name));
 }
}
console.log(JSON.stringify(counts));
// Retain all residuals. A comparison can improve but still have open cases.
if(newAlerts.length||Object.values(counts).some(v=>v.B.clips||v.B.angle>.0001))process.exitCode=1;
