'use strict';
// Align independent observation RAFs to actual animation callbacks by timestamp.
// IPC can span callbacks, so a sample index is not a render index.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const root=path.join(__dirname,'../evidence'),[id,clock]=process.argv.slice(2);
assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-profile\w+$/);
const dir=path.join(root,id);
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json')));
const data=read('soak'),marks=read('checks'),manifest=read('manifest');
for(const [f,digest] of Object.entries(manifest))assert.equal(fileSha(path.join(dir,f)),digest);
assert.ok(data.instrumented&&marks.checks.every(c=>c.ok));
const rows=data.rows,base=rows[0].profile.info.at(-1)[0]-rows[0].elapsed,zero=Date.parse(data.started);
const records=rows.flatMap(v=>v.profile.info);
const events=rows.flatMap(v=>v.profile.tasks);
const raf=records.map(v=>v[0]),r3=x=>Math.round(x*1000)/1000;
let timer=[],spikes=[];
if(clock){
 assert.match(clock,/^R6-[\w-]+$/);
 timer=fs.readFileSync(path.join(root,clock,'intervals.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 spikes=timer.flatMap(v=>v.late);
}
const stats=arr=>{
 let t=arr.sort((a,b)=>a-b),p=q=>t[Math.max(0,Math.ceil(q*t.length)-1)];
 return {n:t.length,p50:p(.5),p95:p(.95),p99:p(.99),max:t.at(-1),ge80:t.filter(v=>v>=80).length}
};
let t=base,n=0,miss=0;
const long=[],byStep={},discrepancies=[];
for(const row of rows){
 for(let k=0;k<row.frames.length;k++){
  const d=row.frames[k],start=t;
  t+=d;
  while(n<raf.length&&raf[n]<t-.25)n++;
  if(n===raf.length||Math.abs(raf[n]-t)>.25){
    if(discrepancies.length<20)discrepancies.push([row.index,k+1,t,raf[n]]);
    miss++;continue;
  }
  const q=records[n],p=records[n-1],c=row.camera[k],b=k?row.camera[k-1]:row.initial;
  if(d>=80){
   const tasks=events.filter(e=>e.start<t+1&&e.start+e.duration>start+2);
   const at=zero+t-base, covered=timer.length&&at>=timer[0].at-30000&&at<=timer.at(-1).at;
   const j=spikes.filter(([tm,x])=>tm-x<=at+25&&tm>=at-d-25);
   long.push({segment:row.index,scene:row.name,frame:k+1,tick:c[0],at:r3(t-base),
    gap:d,realGap:p?r3(q[0]-p[0]):null,mainBefore:p?.[2],mainAfter:q[2],stepBefore:p?.[3],
    camBefore:p?.[6],submitBefore:p?.[7],reset:q[10],bridge:q[11],
    heapChange:p?q[15]-p[15]:null,programDelta:p?q[12]-p[12]:null,
    gapOutside:r3(q[1]-(p?p[1]+p[2]:q[1])-q[10]),
    optical:r3(c[14]),yawDeg:r3(Math.atan2(Math.sin(c[4]-b[4]),Math.cos(c[4]-b[4]))*180/Math.PI),
    longTask:tasks.filter(z=>z.type==='longtask').length,blocking:Math.max(0,...tasks.map(z=>z.blocking||0)),
    clockLate:covered?j:null,tasks});
  }
  n++;
 }
}
const names=data.profileColumns.split(' ');
for(let i=2;i<=11;i++)byStep[names[i]]=stats(records.map(a=>a[i]));
const out={id,sha256:data.sha256,driver:fileSha(__filename),manifest:fileSha(path.join(dir,'manifest.json')),total:marks.frameTime,
 timelineMs:r3(t-base),rafCount:records.length,measured:marks.frameTime.n,miss,discrepancies,
 actualIntervals:stats(records.slice(1).map((v,i)=>r3(v[0]-records[i][0]))),byStep,long};
assert.ok(Math.abs(out.timelineMs-marks.elapsedMs)<1);
const o=dir+'-phase';fs.mkdirSync(o);
fs.writeFileSync(path.join(o,'checks.json'),JSON.stringify(out,null,1));console.log(id,out.measured,out.miss,out.actualIntervals,out.byStep.gameMs,out.long.length);
if(miss||long.length!==marks.frameTime.count)process.exitCode=1;
