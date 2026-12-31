// Matched actions, same skeleton, time and root-relative space. These
// differences describe the motion. They cannot judge whether a limp is good.
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export function compareMotion(a,b){
  if(!a?.length||a.length!==b?.length||a.length<3)throw Error('unmatched clips');
  const sum=new Map();
  for(let k=0;k<a.length;k++){
    if(!Number.isFinite(a[k].time)||a[k].time!==b[k].time||k&&a[k].time<=a[k-1].time)
      throw Error('unaligned time');
    const keys=Object.keys(a[0].points);
    if(!keys.length||[a[k],b[k]].some(f=>Object.keys(f.points).length!==keys.length))throw Error('missing markers');
    for(const key of keys){
      const x=a[k].points[key],y=b[k].points[key];
      if(![x,y].every(p=>p?.length===3&&Array.from(p).every(Number.isFinite)))throw Error('invalid marker');
      const r=distance(x,y),s=sum.get(key)??{peak:0,total:0};
      s.peak=Math.max(s.peak,r);s.total+=r*r;sum.set(key,s);
    }
  }
  return Object.fromEntries([...sum].map(([key,s])=>[key,{peak:s.peak,rms:Math.sqrt(s.total/a.length)}]));
}
export function cycles(frames,marker,threshold){
  if(!(threshold>0)||!frames.length)throw Error('invalid sequence');
  const h=frames.map(f=>f.points[marker][1]);
  if(!h.every(Number.isFinite))throw Error('incomplete height track');
  const rest=Math.min(...h),events=[];let rising=false;
  for(const [i,y] of h.entries()){
    if(!rising&&y-rest>threshold){events.push(i);rising=true}
    if(y-rest<threshold/2)rising=false;
  }
  return {events,intervals:events.slice(1).map((k,i)=>frames[k].time-frames[events[i]].time)};
}
