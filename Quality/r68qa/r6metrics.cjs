'use strict';
// Recalculate all camera verdicts from samples in immutable child runs.
// Count warnings by continuous interval and by frame. World/test failures
// are deliberately distinct from geometric and input limits.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs'),{verify,folder,bind}=require('./r6.cjs');
const [prefix,label]=process.argv.slice(2),sha=bind('D24R6'),A=bind('D24R');
const keys=['camera','move','move2','move3','orbit2','rates','fire','space','space2','space3','actions','actions23','params','contact','cover','mill1','orchard'];
const load=(d,f)=>JSON.parse(fs.readFileSync(path.join(d,f+'.json'))),output=folder(label);
const rows=[],inputs={},warnings=[],failures=[],invalid=[],differences=[];
for(const key of keys){
 const id=require('./r6receipt.cjs')(prefix,key),dir=folder(id);verify(dir);
 const manifest=load(dir,'manifest'),checks=load(dir,'checks');
 assert.equal(manifest.hash,sha);inputs[id]=fileSha(path.join(dir,'manifest.json'));
 for(const c of checks){
  const metrics=load(dir,c.id+'-metrics');
  const world=Object.keys({...c.actions,...c.validity}).filter(k=>({...c.actions,...c.validity})[k]===false);
  if(world.length)differences.push([key,c.id,world]);
  if(c.validity?.initialFree===false)invalid.push([key,c.id,'Initial overlap']);
  const hard=Object.values(c.fail).filter(f=>!f.key.startsWith('G5')&&f.key!=='G7');
  for(const f of hard)failures.push({id,case:c.id,...f});
  const intervals=[];
  for(const f of c.warn){
   let p=intervals.at(-1);
   if(!p||p.end+1!==f.i){
    p={start:f.i,end:f.i,tick:f.tick,input:f.input,first:f.t,last:f.t,keys:[]};intervals.push(p)
   }
   p.end=f.i;p.last=f.t;if(!p.keys.includes(f.key))p.keys.push(f.key)
  }
  const raw=intervals.length?load(dir,c.id).frames:[];
  for(const p of intervals){
   const frames=metrics.filter(v=>v.t>=p.first-1000&&v.t<=p.last+1000);
   const event=frames.filter(v=>v.i>=p.start&&v.i<=p.end);
   const focus=raw.filter(v=>v.t>=p.first-300&&v.t<=p.last);
   const span=f=>Math.max(...focus.map(f))-Math.min(...focus.map(f));
   const swing=span(f=>f.dist),stride=Math.hypot(span(f=>f.x),span(f=>f.z));
   const look=frames.filter(v=>v.t>=p.first-300&&v.t<=p.last).reduce((s,v)=>s+Math.abs(v.dx)+Math.abs(v.dy),0);
   const flips=focus.filter((v,i)=>i&&v.visible!==focus[i-1].visible).length;
   const states=[look>.01?'转镜':'',stride>.01?'位移':'',span(v=>v.aim)>.001?'举放枪':'',
     span(v=>v.prone)+span(v=>v.crouch)>.001?'变姿':'',focus.some(v=>v.vault)?'翻窗':''].filter(Boolean);
   Object.assign(p,{swing,stride,look,flips,states});
   warnings.push({id,case:c.id,...p,peak:Math.max(...event.map(v=>v.residual)),sources:[...new Set(frames.map(v=>v.source).filter(Boolean))],
    hidden:event.filter(f=>!f.visible).length,window:[frames[0].i,frames.at(-1).i],metrics:id+'/'+c.id+'-metrics.json'})
  }
  rows.push({key,name:c.id,frames:c.length,world,hard,first:c.fail,warnFrames:new Set(c.warn.map(f=>f.i)).size,intervals:intervals.length,
   stats:c.stats,px:c.shotsPx,angle:c.cumulative,moveMax:c.ops&&Math.max(...c.ops.map(o=>o.err)),start:metrics[0].t,end:metrics.at(-1).t});
 }
}

const modules=[...new Set(rows.map(x=>x.key.replace(/^(move|space|actions)(2|3|23)$/, '$1')))].map(k=>{
 const subset=rows.filter(x=>x.key.replace(/^(move|space|actions)(2|3|23)$/, '$1')===k);
 return {module:k,count:subset.length,frames:subset.reduce((s,r)=>s+r.frames,0),hard:subset.filter(x=>x.hard.length).length,noncamera:subset.filter(x=>x.world.length).length,
   warn:subset.filter(x=>x.warnFrames).length,peak:Math.max(...subset.map(x=>x.stats.residual.max))}
});
fs.mkdirSync(output);
fs.writeFileSync(path.join(output,'checks.json'),JSON.stringify({sha,A,modules,failures,invalid,differences,warnings,rows},null,1));
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify({driver:fileSha(__filename),inputs,sha,A,checks:fileSha(path.join(output,'checks.json'))},null,2));
console.table(modules);console.log('alerts',warnings.length,'limits',failures.length,'other',differences.length,'invalid',invalid.length);
if(failures.length||differences.length||invalid.length)process.exitCode=1;
