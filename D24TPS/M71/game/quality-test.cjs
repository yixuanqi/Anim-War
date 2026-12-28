// Use --release --file=<P3.5.1 index.html> --baseline to run today's checks
// against the untouched, SHA-256 pinned old rig, old sampler and old game loop.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {code,context}=require('./p3test.cjs');
const baseline=process.argv.includes('--baseline');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
let source=code;
if(baseline){
 const file=process.argv.find(s=>s.startsWith('--file='))?.slice(7);
 if(!process.argv.includes('--release')||!file||require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')!=='e51d93f641f25c923f209230a90d7337d3d4318b6347bc613a74e343f05df2ff')
  throw Error('Provide the P3.5.1 release');
 source+='\n'+['props352.js','weapon352.js','stride352.js'].map(read).join('\n')+'\n'+read('animation351.js').slice(read('animation351.js').indexOf('function checkRig351('));
}
async function run(){
 for(let i=0;!readied&&i<160;i++){
  if(queue.length)queue.shift()();
  await new Promise(done=>setTimeout(done,2))
 }
 assert(readied);
 const log={};
 function record(c,n,prior,accept=()=>true){
  const s=checkRig351(c,n,prior);
  for(const p of s.issues.filter(accept)){
   const row=(log[c.id]??={});
   (row[p.note]??=[]).push(n+1)
  }
  return s
 }
 let ms=0;
 const step=()=>{queue.shift()(ms+=1000/30);hero.updateWorldMatrix(true,true)};
 for(let i=0;i<35;i++)step();
 assert(gun.visible&&combat.weapon===1);
 const q={id:'carryQ',group:4,frames:75};
 let last;
 for(let i=0;i<q.frames;i++){
  if(i===5||i===46)toggleSurvey33();
  step();
  if(i===33)assert(!gun.visible&&fieldPose33.kind==='observe');
  last=record(q,i,last,p=>p.category===4&&/手|肘/.test(p.note))
 }
 assert(!survey33&&gun.visible);
 selectGun(0);for(let i=0;i<32;i++)step();
 assert.equal(combat.weapon,0);requestShot();
 for(let i=0;i<13;i++)step();
 loadGun();assert(combat.reloadU>=0);
 let count=0;last=null;
 while(combat.reloadU>=0&&count<60){
  step();
  last=record({id:'livePistol',group:4,frames:46},count++,last,p=>p.category!==2)
 }
 assert(count>40&&count<50);
 // Walk the actual version's clips in their native order.
 for(const c of clips351){
  last=null;
  for(let i=0;i<c.frames;i++){
   sampleClip351(c,i);
   last=record(c,i,last)
  }
 }
 for(const [id,issues] of Object.entries(log))console.log(id,Object.entries(issues).map(([k,a])=>k+'@'+a[0]+'…'+a.at(-1)+' ('+a.length+')').join(', '));
 if(!baseline){assert.deepEqual(log,{});console.log('PASS full rig, live rifle ↔ Q and pistol reload');return}
 const required={observe:/眼后/,letter:/信笺脱手/,map:/地图脱手/,compass:/指北针脱手/,plot:/地图脱手|铅笔脱手/,idle:/循环/,walk:/重复/,run:/伸缩/,duck:/原地滑移/,sneak:/重复/,march:/重复/,scope:/目镜/,bolt:/穿入脸部/,reload:/拉柄/,bandage:/臂长度/,eat:/食物脱手/,drink:/水壶脱手/,bag:/行囊脱手/,light:/臂长度/,cook:/穿过锅沿/,pry32:/铁片脱手/,toss32:/藏在/,carryQ:/手跳变/,livePistol:/双手重叠/};
 for(const [key,re] of Object.entries(required))assert.match(Object.keys(log[key]||{}).join(),re,key+' not detected');
 console.log('PASS P3.5.1 negative controls',Object.keys(required).length)
}
const api={...context(),baseline};
Function(...Object.keys(api),source+'\n;return ('+run.toString()+')()')(...Object.values(api)).catch(e=>{console.error(e.message.slice(0,800));process.exitCode=1});
