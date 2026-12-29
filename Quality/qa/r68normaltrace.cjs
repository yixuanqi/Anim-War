'use strict';
// Parse a separate unscripted-clock capture. Never infer a mouse input
// from camera motion. Key records are at the host's last sampled frame.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
module.exports=function normalTrace(dir,hash){
 const file=name=>path.join(dir,name);
 const meta=JSON.parse(fs.readFileSync(file('checks.json')));
 const manifest=JSON.parse(fs.readFileSync(file('manifest.json')));
 for(const [name,sha] of Object.entries(manifest))assert.equal(fileSha(file(name)),sha);
 assert.equal(hash,meta.sha256);
 assert.ok(meta.duration>=1200000&&meta.wall>=1200000);
 const read=name=>fs.readFileSync(file(name+'.jsonl'),'utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
 const frames=read('frames').flat(),keys=read('inputs'),out=[];
 assert.equal(meta.frames,frames.length);
 const round=v=>Math.round(v*10000)/10000;
 function record(i){
   const v=frames[i],p=frames[i-1]||v,k=keys.findLast(k=>k.sample<=i),d=v[8]-p[8];
   assert.ok(v[4]===p[4]&&v[3]>=p[3]);
   return {t:round(v[0]-frames[0][0]),ms:round(v[1]),scene:'chapter',group:1,num:i+1,tick:v[3],
    turn:round(Math.atan2(Math.sin(d),Math.cos(d))*180/Math.PI),dist:round(Math.hypot(v[13]-p[13],v[14]-p[14],v[15]-p[15])),
    key:k&&(k.event==='down'||(k.event==='press'&&k.sample===i))?k.key:'',
    yawError:round(Math.abs(v[9])*180/Math.PI),hit:v[16],fov:round(v[12])};
 }
 frames.forEach((v,i)=>{
   if(v[1]<80)return;
   let lo=i,hi=i;
   while(lo>0&&v[0]-frames[lo-1][0]<=1000)lo--;
   while(hi<frames.length-1&&frames[hi+1][0]-v[0]<=1000)hi++;
   out.push({f:record(i),samples:Array.from({length:hi-lo+1},(_,k)=>record(lo+k))});
 });
 assert.equal(out.length,meta.slow.length);
 return out
};
