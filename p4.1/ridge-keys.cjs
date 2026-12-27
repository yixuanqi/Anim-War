// Additional diagnostic. Replay the left cut from the tester's keyboard log.
// Does not steer towards waypoints. Deliberately retain standstills / shortfalls.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const file=path.join(__dirname,'dist','index.html');
process.argv.push('--release','--file='+file);
const {context,code}=require('./p3test.cjs');
const groups=[[['wd',2.8],['w',4.3],['wd',2.3]],[['wa',1.15],['w',8.7]],[['w',1.07],['wa',4.35]],[['wa',9.4]],[['w',4.4]],[['w',3.7]]];
async function replay(){
 for(let i=0;!readied&&i<160;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 startRidge41('C',phase,34);
 const marks=[],wounds=[];
 let time=0;
 const pos=()=>[+ridge41.elapsed.toFixed(2),+player.x.toFixed(2),+player.z.toFixed(2),+life.hp.toFixed(2)];
 function advance(s){
  let ms=1000*s;
  while(ms>.00001&&ridge41.status==='play'){
   const delta=Math.min(ms,frameMs),hp=life.hp;
   time+=delta;queue.shift()(time);ms-=delta;
   if(hp-life.hp>1)wounds.push(pos())
  }
 }
 const key=(code,d)=>window[d?'onkeydown':'onkeyup']({code,preventDefault(){}});
 key('KeyM',true);key('KeyM',false);advance(.12);key('KeyM',true);key('KeyM',false);
 for(const group of groups){
  for(const [letters,sec] of group){
   const keys=['ShiftLeft',...letters.toUpperCase().split('').map(l=>'Key'+l)];
   for(const k of keys)key(k,true);
   advance(sec);
   for(const k of keys.reverse())key(k,false);
   marks.push(pos())
  }
  advance(.12)
 }
 return {phase,frameMs,status:ridge41.status,firstContact:ridge41.firstContact,walk:Math.round(life.trek),end:pos(),cross:ridge41.crossing,wounds,marks}
}
async function run(){
 const results=[];
 for(const phase of [0,13,26,39,52,65])for(const frameMs of [120,1000/15,1000/30]){
  const math=Object.create(Math);let n=123;math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const api={...context(),location:{search:''},groups,phase,frameMs,Math:math};
  const r=await Function(...Object.keys(api),code+'\nreturn ('+replay.toString()+')()')(...Object.values(api));
  results.push(r);
  console.log(phase,Math.round(frameMs),r.status,r.walk,r.end)
 }
 fs.writeFileSync(path.join(__dirname,'qa','41','ridge-keys.json'),JSON.stringify({
  sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  groups,note:'All groups use Shift plus listed keys, 0.12s gaps. Marks store time, X, Z and HP. Each action ends in an exact fractional frame. Phase zero / 120 ms approximates original browser. A play result means keys ended before arrival, not death.',results},null,2))
}
run().catch(err=>{console.error(err);process.exitCode=1})
