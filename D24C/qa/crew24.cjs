// Run the shared physical checks at every step of six actual C duty transitions.
// Alternate per-actor histories, otherwise wrist deltas would compare two different wolves.
const fs=require('fs'),probe=require('./probe.cjs');
const checks=fs.readFileSync('motion/face.js','utf8').split('function motionClipsSX')[0]+'\n'+
 fs.readFileSync('motion/check.js','utf8').replace("e.id==='driver'&&e.riding","(e.id==='driver'||e.id==='relay24')&&e.riding");
function run(){
 sxMute=true;beginSX(freshSX());
 const failures=[],excerpts=[],sample={},events=[],snap={};
 const alarm=e=>{e.mode='search';e.fact={x:e.x,z:e.z,at:sx.sec,until:sx.sec+2,why:'noise'};e.scan=0};
 const clips=[
  ['cross',13246,14020,['oak','driver','west24','check24']],
  ['exit',14438,14960,['oak','receive24','relay24']],
  ['transfer',18199,18655,['oak','receive24','relay24']],
  ['north',18895,19220,['north24','oak']],
  ['ride',28850,29100,['oak','north24']],
  ['return',29930,30420,['oak','north24','driver']],
  ['pickup',31500,32430,['oak','man','patient','north24']],
  ['south',33200,33360,['driver','man','north24','patient']]
 ];
 const advance=n=>{while(!sxPage&&sx.tick<n)stepSX()};
 function observe(name,start,end,ids,interrupt){
  const history={};advance(start);resetMotionSX();
  for(const id of ids){seriesQA('crew',id,name);history[id]={i:0,prev:{}}}
  let old='',maxDoorGap=0;
  while(!sxPage&&sx.tick<end){
   if(!interrupt&&[14680,31960].includes(sx.tick))snap[sx.tick]=JSON.stringify(sx);
   if(interrupt&&sx.tick===start+3)alarm(sx.units.find(u=>u.id===interrupt));
   stepSX();prepareMotionSX(SX_STEP);drawDutySX(sx,SX_STEP);
   const h=sx.haul,door=sx.door;
   if(door.onBoard)maxDoorGap=Math.max(maxDoorGap,gapSX(door,sx.units[5]));
   const key=[sx.truck.phase,door.phase,h.north,h.bed,h.pack?.by,h.relay.phase].join('/');
   if(key!==old){events.push([name,sx.tick,key]);old=key}
   for(const id of ids){
    const e=sx.units.find(a=>a.id===id),a=dutyActorsSX.get(id),state=history[id];
    whoQA=id;idxQA=state.i;prevQA=state.prev;badQA=false;
    const prior=resultQA.failed;
    dutyQA(e,a);state.i=idxQA;state.prev=prevQA;
    if(resultQA.failed>prior&&excerpts.length<10)excerpts.push({name,id,tick:sx.tick,pose:e.pose,riding:e.riding,mode:e.mode});
   }
  }
  sample[name]={start,end,actualEnd:sx.tick,maxDoorGap};
  if(sx.tick!==end||maxDoorGap>.01)failures.push(name)
 }
 for(const clip of clips)observe(...clip);
 for(const [n,id,count] of [[14680,'oak',450],[31960,'man',620]]){
  beginSX(JSON.parse(snap[n]));observe('alarm-'+id,n,n+count,[id,id==='oak'?'receive24':'patient'],id)
 }
 if(resultQA.failed)failures.push('physical frames');
 return {summary:{frames:resultQA.frames,failed:resultQA.failed,faults:Object.keys(resultQA.faults)},sample,events,excerpts,resultQA,failures}
}
probe('dist/river.html',run,'evidence/haul/crew.json',checks).catch(e=>{console.error(e);process.exitCode=1})
