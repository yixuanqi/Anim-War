// node ridge-aidroute.cjs [--source | --release --file=dist/index.html] [--quick]
// Drive two fresh games using the same stick, keys and dwell times. Only
// intervention between arrival at the medic and the second flag is one F.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const sha=x=>createHash('sha256').update(x).digest('hex');
const args=process.argv.slice(2),source=args.includes('--source');
const file=path.resolve(__dirname,args.find(s=>s.startsWith('--file='))?.slice(7)||'dist/index.html');
if(!source&&!args.includes('--release'))process.argv.push('--release','--file='+file);
const digest=source?null:sha(fs.readFileSync(file));
const {context,code}=require('./p3test.cjs');
const route=[
  [10,-27],[25,-26],[44,-34],[59,-59],[59,-81],[59,-97,'listen'],[59,-103,'low'],
  [73,-111],[72,-133],[57,-140],[48,-140],[47.6,-134.2,'cache'],
  [36,-135],[23,-135],[12,-135],[-3,-135,'signal'],
  [12,-161,'second'],[-34,-171,'west']
];
async function traverse(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2));
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 $('#mode41C').click();
 if(trial.hp===34)$('#startHP41').click();
 $('#enter41').click();
 assert.equal(ridge41.status,'play');
 assert.equal(ridge41.mode,'C');assert.equal(ridge41.phase,0);
 assert.equal(life.hp,trial.hp);assert.equal(player.x,-3);assert.equal(player.z,-26);
 assert.equal(front31.ai.units.filter(e=>e.hp>0).length,6);
 const n=v=>+v.toFixed(3),marks=[],hits=[];
 const snap=()=>({t:n(ridge41.elapsed),p:[n(player.x),n(player.z)],hp:n(life.hp),qty:getQty('bandage'),
   low:params.crouch,crossing:ridge41.crossing,taken:!!ridge41.aid?.taken,helped:!!ridge41.aid?.helped,
   status:ridge41.status,shots:ridge41.shots,enemyShots:front31.actors.reduce((s,a)=>s+a.shots,0)});
 const mark=label=>{const s={label,...snap()};marks.push(s);return s};
 const press=code=>{const e={code,preventDefault(){}};window.onkeydown(e);window.onkeyup(e)};
 let frames=0,cross=null,longest=0;
 function step(){
  assert.equal(ridge41.status,'play');
  const {x,z}=player,hp=life.hp;
  assert(queue.length,'RAF stopped');queue.shift()(last+1000/fps);frames++;
  const moved=Math.hypot(x-player.x,z-player.z);
  assert(Number.isFinite(moved+life.hp+ridge41.elapsed));
  longest=Math.max(longest,moved);
  if(z>-93&&player.z<=-93&&!cross)cross=snap();
  if(hp-life.hp>.5)hits.push({...snap(),loss:n(hp-life.hp)});
  assert(frames<=fps*155,'Timeout at '+JSON.stringify(snap()));
 }
 function wait(s){for(let i=0;i<Math.ceil(fps*s)&&ridge41.status==='play';i++)step()}
 function walk(x,z,low){
  if(params.crouch!==low)$('#duck').click();
  let best=Infinity,stalled=0;
  while(ridge41.status==='play'){
   const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
   if(d<=.55)break;
   if(d<best-.018){best=d;stalled=0}else stalled++;
   assert(stalled<31,'Blocked en route to '+[x,z]+' at '+JSON.stringify(snap()));
   const c=Math.cos(rig.rot),s=Math.sin(rig.rot);
   const e={pointerId:4,clientX:60+47*(dx*c-dz*s)/d,clientY:60+47*(dx*s+dz*c)/d};
   if(padID===null)stick.onpointerdown(e);else stick.onpointermove(e);
   for(let j=0;j<fps/15&&ridge41.status==='play';j++)step();
  }
  stick.onpointerup();
 }
 queue.shift()(1);mark('start');
 if(trial.hp===34){
  press('KeyB');wait(2.5);
  const s=mark('self');assert.equal(s.qty,0);assert(s.hp>34);
 }
 for(const [x,z,action] of waypoints){
  if(ridge41.status!=='play')break;
  walk(x,z,action==='low'||action==='listen');
  const s=mark(action||[x,z].join(','));
  if(ridge41.status!=='play')break;
  if(action==='listen'){wait(8);mark('depart')}
  if(action==='cache'){
   wait(.4);
   press('KeyF');wait(1.2);
   const after=mark('picked');
   assert(after.taken&&after.qty===s.qty+1,'Cache '+JSON.stringify(after));
  }
  if(action==='signal'&&!trial.direct){
   wait(.4);
   if(trial.help)press('KeyF');
   wait(2);
   const early=mark('pending');
   assert(!early.helped&&early.qty===s.qty,'Early donation '+JSON.stringify(early));
   wait(.6);
   const after=mark('decided');
   assert.equal(after.helped,trial.help,'Rescue '+JSON.stringify(after));
   assert.equal(after.qty,s.qty-Number(trial.help));
   assert(after.hp<=s.hp,'Donor received healing');
  }
  if(action==='second'){
   wait(.5);mark('still');
   assert.equal(ridge41.status,'play','Inactive flag accepted');
  }
 }
 const end=snap();
 assert(cross&&cross.low&&Math.abs(cross.p[0]-59)<2,'Expected low arch crossing');
 assert.equal(end.crossing,'drain');
 assert.equal(end.shots,0);
 assert(longest<5/fps,'Unexpected single-frame displacement '+longest);
 assert.equal(end.status,'won',JSON.stringify(end));
 const target=trial.help?[12,-161]:[-34,-171];
 assert(Math.hypot(player.x-target[0],player.z-target[1])<=4.1,'Wrong extraction '+JSON.stringify(end));
 if(trial.direct)assert(!marks.some(s=>s.label==='second'||s.label==='decided'));
 else assert(marks.some(s=>s.label==='second'&&s.status===(trial.help?'won':'play')));
 assert.equal(marks.some(s=>s.label==='still'&&s.status==='play'),!trial.help&&!trial.direct);
 return {...trial,frames,walked:n(life.trek),maxStep:n(longest),cross,hits,marks,end,reason:ridge41.attempts[0].reason};
}
async function run(){
 const results=[];
 for(const fps of (args.includes('--quick')?[15]:[15,30,60]))for(const hp of (args.includes('--quick')?[72]:[72,34])){
  const pair=[];
  for(const [help,direct] of [[true,false],[false,false],[false,true]]){
   const math=Object.create(Math);let seed=123;
   math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const data=new Map();
   const api={...context(),Math:math,location:{search:''},trial:{fps,hp,help,direct},fps,waypoints:direct?route.filter(p=>p[2]!=='second'):route,
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)}};
   const outcome=await Function(...Object.keys(api),code+'\nreturn ('+traverse.toString()+')()')(...Object.values(api));
   results.push(outcome);pair.push(outcome);
   console.log(fps,hp,help?'donate':direct?'direct':'wait',outcome.reason,outcome.end.t+'s',outcome.end.hp+' HP',outcome.end.qty+' left',outcome.hits.length+' hits');
  }
  const throughSignal=r=>r.marks.slice(0,r.marks.findIndex(s=>s.label==='signal')+1);
  assert.deepEqual(throughSignal(pair[0]),throughSignal(pair[1]),'Mismatched controls');
  assert.deepEqual(throughSignal(pair[0]),throughSignal(pair[2]),'Mismatched direct control');
  const decided=pair.slice(0,2).map(r=>r.marks.find(s=>s.label==='decided'));
  assert.equal(decided[0].t,decided[1].t);
  assert.deepEqual(decided[0].p,decided[1].p);
 }
 if(!source)assert.equal(sha(fs.readFileSync(file)),digest,'Build changed during run');
 const out=path.join(__dirname,'qa','411','aidroute'+(source?'-source':'')+(args.includes('--quick')?'-quick':'')+'.json');
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,JSON.stringify({version:'P4.1-D1.5',sha256:digest,gameSourceSha256:sha(code),mode:'C',seed:123,phase:0,route,
  method:'Real menu and gameplay input handlers. Full stick, 15 Hz steering. Low through culvert, listen 8 s, F at cache. 34 HP uses B before departure. Equal stop at signaler with or without F. Direct third route skips pause and goes straight from signaler to western flag. DOM, renderer, audio and RAF simulated. No teleports, no state injections.',results},null,2)+'\n');
}
run().catch(e=>{console.error(e);process.exitCode=1});
