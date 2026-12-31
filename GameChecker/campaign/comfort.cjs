'use strict';
// Read-only comparison of externally captured projection matrices.
// An unobstructed but cropped avatar still fails. Do not infer a comfort
// rating, a player's symptoms, or weapon contact from these angles.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const deg=180/Math.PI;
function sample(frame){
  const {matrix:m,view}=frame;
  assert(m.length===16&&m.every(Number.isFinite));
  const length=Math.hypot(m[3],m[7],m[11]);
  assert(length>0&&typeof view?.metrics?.clipped==='boolean');
  return {
    pitch:Math.asin(-m[7]/length)*deg,
    yaw:Math.atan2(m[3],m[11]),
    cropped:view.metrics.clipped
  };
}
const absYaw=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*deg;
function sweep(source,pan,back,aim){
  const seq=part=>source.frames.filter(f=>f.name.startsWith(part+'-')).map(sample);
  const a=seq(pan),b=seq(back),c=seq(aim);
  assert(a.length&&b.length&&c.length,'missing sweep');
  const trace=[...a,...b];
  const matching=[];
  for(const x of a){
    const y=b.reduce((p,q)=>absYaw(p.yaw,x.yaw)<=absYaw(q.yaw,x.yaw)?p:q);
    if(absYaw(y.yaw,x.yaw)<.25)matching.push(Math.abs(x.pitch-y.pitch));
  }
  assert(matching.length>0,'no matching yaw');
  return {
    sha:source.sha,frames:source.frames.length,
    cropped:source.frames.map(sample).filter(f=>f.cropped).length,
    flagged:source.summary.riskFrames,reverseFlags:source.reverse.filter(x=>x.flags.length).length,
    maxOcclusion:source.summary.maxOcclusion,
    peakPitch:Math.max(...trace.map(p=>Math.abs(p.pitch))),
    pitchTravel:trace.slice(1).reduce((s,x,i)=>s+Math.abs(x.pitch-trace[i].pitch),0),
    sameHeadingPairs:matching.length,maxSameHeadingPitch:Math.max(...matching),
    aimChange:Math.abs(b.at(-1).pitch-c.at(-1).pitch)
  };
}
module.exports={sweep};
if(require.main===module){
  const [old,next]=process.argv.slice(2);
  assert(old&&next,'expected two scene.json paths');
  const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
  const [a,b]=[old,next].map(read);
  assert.deepEqual(a.frames.map(f=>[f.name,f.ms]),b.frames.map(f=>[f.name,f.ms]));
  assert.deepEqual(a.viewport,b.viewport);
  const [control,candidate]=[a,b].map(s=>sweep(s,'slope-right','slope-center','slopeRaise'));
  const pass=!candidate.cropped&&!candidate.flagged&&!candidate.reverseFlags&&
    ['peakPitch','pitchTravel','maxSameHeadingPitch','aimChange'].every(k=>candidate[k]<=control[k]);
  console.log(JSON.stringify({control,candidate,pass}));
  if(!pass)process.exitCode=1;
}

