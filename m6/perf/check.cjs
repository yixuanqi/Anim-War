'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto');
const sum=b=>crypto.createHash('sha256').update(b).digest('hex');
function check(data,root){
 const {calibration,staticSamples,dynamic,loads,artifacts}=data;
 assert.equal(data.errors.length,0);
 const n=calibration ? 1 : 3;
 assert.equal(data.views.length,6);
 const nonempty=calibration ? ['A']:['A','B','AB'];
 assert.equal(new Set(nonempty.map(k=>artifacts[k].sha256)).size,nonempty.length);
 for(const k of nonempty){
   const bytes=fs.readFileSync(path.join(root,artifacts[k].file));
   assert.equal(artifacts[k].bytes,bytes.length); assert.equal(artifacts[k].sha256,sum(bytes));
   const start=loads.filter(x=>x.k===k);
   assert.equal(start.length,n);
   assert(start.every(x=>x.width===960&&x.height===540),'Wrong first WebGL buffer '+k);
   assert(start.every(x=>x.firstWebGL>0&&x.firstRaf>=x.firstWebGL&&x.navigation.loadEventEnd>0&&x.ready>0));
   if(k==='AB'){
     assert(start.every(x=>x.toggle.buffers.length===2&&x.toggle.buffers.every(([,w,h])=>w===960&&h===540)),'A or B iframe size is wrong after toggles');
     assert(start.every(x=>x.toggle.sw.length===10),'incomplete toggle series');
     continue;
   }
   assert.equal(dynamic.filter(x=>x.k===k).length,n);
   for(let seq=0;seq<n;seq++){
     const flow=dynamic.find(r=>r.k===k&&r.round===seq);
     assert(flow&&flow.frames.length>15);
     assert.deepEqual(flow.size,[960,540]); assert.equal(flow.status,'');
     assert(flow.frames[0].at>=60&&flow.frames.at(-1).at>=360);
     assert(flow.frames.every((f,i,a)=>f.calls>0&&f.tris>0&&(!i||f.t>a[i-1].t)));
     assert(flow.trace.length>5&&flow.trace.every(x=>x.units.length===6));
     assert(Math.abs(flow.trace.at(-1).z-flow.trace[0].z)>6);
     assert(flow.trace.some(f=>f.focus)&&flow.trace.some(f=>f.stance===0));
     const flat=staticSamples.filter(x=>x.k===k&&x.round===seq);
     for(let view=0;view<6;view++){
       const rows=flat.filter(x=>x.view===view);
       assert.equal(rows.length,4);
       assert(rows.every(x=>x.ms>0&&x.calls>0&&x.tris>0&&x.color[3]===255));
     }
   }
 }
 const first=dynamic[0].trace;
 for(const run of dynamic){
   assert.equal(run.renderer, dynamic[0].renderer);
   assert.equal(run.seed,dynamic[0].seed);
   assert(run.trace[0].units.some((unit,i)=>run.trace.at(-1).units[i][1]!==unit[1]));
   assert.deepEqual(run.trace.map(x=>[x.at,x.x,x.z,x.stance,x.focus]),first.map(x=>[x.at,x.x,x.z,x.stance,x.focus]));
 }
 for (const v of data.staticInfo){
   assert.deepEqual(v.size,[960,540]);
   assert.equal(v.renderer,dynamic[0].renderer);
 }
 return 'OK';
}
if(require.main===module){
 const fn=process.argv[2]||'evidence/perf/measurements.json';
 console.log(check(JSON.parse(fs.readFileSync(fn)),path.resolve(__dirname,'..')));
}
module.exports={check,sum};