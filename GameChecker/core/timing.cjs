'use strict';
// Real rAF deltas in milliseconds. Never turn a sampling threshold into a
// product budget, and never discard the first frame at a scene boundary.
const thresholdMs=80;
function distribution(frames,threshold=thresholdMs){
  if(!Array.isArray(frames)||!frames.length||!Number.isFinite(threshold)||threshold<=0||
    frames.some(x=>!Number.isFinite(x)||x<0))throw Error('无效的帧时间序列');
  const ordered=[...frames].sort((a,b)=>a-b),n=frames.length;
  const at=q=>ordered[Math.ceil(q*n)-1];
  let duration=0,first=null,peak=0,count=0,above=0;
  const buckets=[0,0,0,0];
  for(const [i,x] of frames.entries()){
    if(x>=threshold){
      if(first===null)first={index:i,atMs:duration,ms:x};
      count++;
      above+=x;
    }
    if(x>frames[peak])peak=i;
    buckets[x<20?0:x<40?1:x<80?2:3]++;
    duration+=x;
  }
  if(duration<=0)throw Error('时钟未推进');
  return {n,durationMs:+duration.toFixed(3),fps:+(1000*n/duration).toFixed(2),
    p50:at(.5),p95:at(.95),p99:at(.99),max:ordered.at(-1),firstFrame:frames[0],
    threshold,count,first,peak,aboveMs:+above.toFixed(3),buckets};
}

function groupFrames(segments,select){
  const groups=new Map();
  for(const row of segments){
    const id=select(row);
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(...row.frames);
  }
  return [...groups].map(([name,frames])=>({name,...distribution(frames)}));
}

// Weighted self time. Attribute each sample to the function that was
// executing, never to every entry on the stack. Reject incomplete profiles.
function hotspots(profile,limit=12){
  const {nodes,samples,timeDeltas}=profile;
  if(!samples?.length||samples.length!==timeDeltas?.length)throw Error('性能采样不完整');
  const calls=new Map(nodes.map(n=>[n.id,n.callFrame]));
  const groups=new Map();
  let total=0,active=0,outOfOrder=0;
  // V8 can deliver samples from the profiler out of timestamp order. Keep
  // sample ownership and absolute timestamps together. Never clamp a negative
  // delta to zero, which would inflate the duration of the profile.
  const timed=samples.map((id,i)=>{
    if(!Number.isFinite(timeDeltas[i])||!calls.has(id))throw Error('无效的 CPU 采样 '+i+' · '+id+' · '+timeDeltas[i]);
    total+=timeDeltas[i];
    if(total<0)throw Error('CPU 时间戳早于采样起点');
    if(timeDeltas[i]<0)outOfOrder++;
    return {id,at:total};
  });
  if(outOfOrder)timed.sort((a,b)=>a.at-b.at);
  let last=0;
  for(const {id,at} of timed){
    const us=at-last,call=calls.get(id);
    last=at;
    if(['(idle)','(root)'].includes(call.functionName))continue;
    const name=call.functionName||'匿名函数',line=call.lineNumber+1;
    const key=JSON.stringify([call.scriptId,call.url,name,line,call.columnNumber]);
    const item=groups.get(key)??{name,line,us:0,samples:0};
    item.us+=us;
    item.samples++;
    active+=us;
    groups.set(key,item);
  }
  const top=[...groups.values()].sort((a,b)=>b.us-a.us).slice(0,limit)
    .map(r=>({name:r.name,line:r.line,ms:+(r.us/1000).toFixed(2),samples:r.samples,share:+(100*r.us/(active||1)).toFixed(2)}));
  return {samples:samples.length,totalMs:last/1000,activeMs:active/1000,outOfOrder,top};
}
module.exports={distribution,groupFrames,hotspots,thresholdMs};
