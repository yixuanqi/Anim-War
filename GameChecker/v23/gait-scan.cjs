'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {open,candidate,batch,put,launch,fileSha}=require('../campaign/input.cjs');
const frozen='17d2a7f73ef45abcd5322182500ca6e8f59262cdbf68caf07928e278ce5a2f11';
// Continuous walk, no resetting the team between turns. [label, ticks, vx, vz]
// Velocity in world m/s. Forward in the washhouse is -Z.
const diagonal=1.6/Math.SQRT2;
const route=[
  ['start',12,0,0],['strafe',30,1.6,0],['diagonal-back',30,-diagonal,diagonal],
  ['stop',14,0,0],['restart',16,0,-1.6],['turn',18,-1.6,0],
  ['reverse',9,1.6,0],['seams',82,0,-1.6],['halt',20,0,0]
];
function waypoints(legs){
  let x=-6,z=4.5;
  const points=[];
  for(const [label,ticks,vx,vz] of legs){
    assert(Number.isInteger(ticks)&&ticks>0&&Math.hypot(vx,vz)<=1.600001);
    for(let i=0;i<ticks;i++){
      x+=vx/30;z+=vz/30;
      points.push({label,x,z});
    }
  }
  return points;
}
async function measure({url,points}){
  const {tableau}=await import(url);
  const stage=await tableau(document.createElement('canvas'));
  const {T,parts:{ground,party}}=stage;
  // Read horizontal box tops from the rendered instance transforms. Query
  // in local space so rotated boxes don't acquire their AABB's extra corners.
  const surfaces=[];
  for(const mesh of ground){
    mesh.geometry.computeBoundingBox();
    const bounds=mesh.geometry.boundingBox;
    for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
      const m=new T.Matrix4();
      if(mesh.isInstancedMesh)mesh.getMatrixAt(i,m);
      m.premultiply(mesh.matrixWorld);
      const e=m.elements;
      if(Math.abs(e[1])+Math.abs(e[9])>1e-6||e[5]<=0)continue;
      const y=e[13]+e[5]*bounds.max.y;
      if(y<-.001||y>.15)continue;
      surfaces.push({bounds,y,inv:m.invert().elements});
    }
  }
  surfaces.sort((a,b)=>b.y-a.y);
  function top(x,z,seen){
    for(const {bounds:{min,max},inv:m,y} of surfaces){
      const u=m[0]*x+m[8]*z+m[12],v=m[2]*x+m[10]*z+m[14];
      if(u>=min.x&&u<=max.x&&v>=min.z&&v<=max.z){
        seen.add(Math.round(y*1000));return y;
      }
    }
    throw Error('uncovered sole at '+[x,z]);
  }
  // A seam can change the lowest vertex. Keep the horizontal landmark
  // fixed on the material, while sampling clearance at every sole vertex.
  function sampler({sole},seen){
    const pos=sole.geometry.attributes.position;
    const vertices=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
    const bounds=new T.Box3().setFromPoints(vertices);
    const mid=(bounds.min.z+bounds.max.z)*.5;
    function region(select){
      const group=vertices.filter(select);
      if(!group.length)throw Error('missing sole region');
      const center=new T.Box3().setFromPoints(group).getCenter(new T.Vector3());
      center.y=bounds.min.y;
      const world=new T.Vector3();
      return ()=>{
        let height=Infinity;
        for(const v of group){
          world.copy(v).applyMatrix4(sole.matrixWorld);
          height=Math.min(height,world.y-top(world.x,world.z,seen));
        }
        world.copy(center).applyMatrix4(sole.matrixWorld);
        return [world.x,height,world.z];
      };
    }
    const toe=region(v=>v.z>=mid),heel=region(v=>v.z<mid);
    return ()=>({toe:toe(),heel:heel()});
  }
  const walkers=party.slice(0,2).map(({a,sides})=>{
    const seen=new Set();
    return {a,feet:sides.map(side=>sampler(side,seen)),frames:[],seen};
  });
  try{
    for(let i=0;i<=points.length;i++){
      const time=stage.duration+i/30,at=points[i-1];
      stage.pose(time,at);
      for(const {a,feet,frames} of walkers){
        const {x,z}=a.position;
        if(!Number.isFinite(x+z)||at&&a===party[0].a&&Math.hypot(x-at.x,z-at.z)>.001)
          throw Error('off route at '+time);
        frames.push({time,x,z,feet:feet.map(read=>read())});
      }
    }
    return walkers.map(({frames,seen})=>({frames,floorMm:[...seen].sort((a,b)=>a-b)}));
  }finally{stage.close()}
}
async function scan(file,{legs=route}={}){
  const {inspectGait,gaitLimits}=await import('./gait.mjs');
  const stage=path.join(__dirname,'stage.mjs');
  const url='data:text/javascript;base64,'+fs.readFileSync(stage).toString('base64');
  const points=waypoints(legs);
  const report={version:'2.3',sha:fileSha(file),errors:[],fps:30,legs,limits:gaitLimits,
    modules:{stage:fileSha(stage),gait:fileSha(path.join(__dirname,'gait.mjs')),scan:fileSha(__filename)}};
  const browser=await launch();
  try{
    const ctx=await browser.newContext({serviceWorkers:'block'});
    const page=await open(ctx,file,report);
    await page.locator('#hike').waitFor({state:'visible'});
    const traces=await page.evaluate(measure,{url,points});
    await ctx.close();
    assert.deepEqual(report.errors,[]);
    assert.equal(report.sha,fileSha(file));
    assert.equal(traces.length,2);
    report.floorMm=[...new Set(traces.flatMap(t=>t.floorMm))].sort((a,b)=>a-b);
    report.frames=points.length+1;
    report.walkers=traces.map(({frames,floorMm},i)=>{
      if(legs===route)assert(floorMm.includes(44)&&floorMm.includes(53),'missing floor or plank seams');
      const result=inspectGait(frames,{fps:30,expectedFrames:report.frames});
      for(const issue of result.issues){
        const index=Math.round((issue.time-9)*30);
        issue.at=points[index-1]??{label:'lift',x:-6,z:4.5};
      }
      return {actor:i?'front':'rear',...result,frames,floorMm};
    });
    report.pass=report.walkers.every(r=>r.ok);
    return report;
  }finally{await browser.close()}
}
function catchesOriginal(r){
  assert.equal(r.sha,frozen,'wrong control');
  assert.equal(r.pass,false);
  for(const walker of r.walkers){
    assert(!walker.issues.some(i=>i.kind==='coverage'));
    for(const leg of ['strafe','diagonal-back','turn','halt'])
      assert(walker.issues.some(i=>i.kind==='slip'&&i.at.label===leg),walker.actor+' missed '+leg);
  }
}
async function main(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{
    control:{type:'boolean'},report:{type:'boolean'}
  }});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]),out=values.report?batch('gait'):null;
  if(out)console.log(out);
  let report={sha:fileSha(file)};
  try{
    report=await scan(file);
    if(values.control)catchesOriginal(report);
    process.exitCode=report.exitCode=values.control||report.pass?0:1;
    const {sha,pass,frames,floorMm,exitCode}=report;
    console.log(JSON.stringify({sha,pass,frames,floorMm,exitCode,
      walkers:report.walkers.map(({actor,issues,stats})=>({actor,stats,count:issues.length,first:issues[0]}))}));
  }catch(e){
    process.exitCode=report.exitCode=2;
    report.failure=String(e.stack||e).slice(0,1200);
    console.error(report.failure);
  }finally{
    if(out)console.log('result.json',put(out,'result.json',JSON.stringify(report)+'\n'));
  }
}
module.exports={scan,catchesOriginal,frozen,route,waypoints};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
