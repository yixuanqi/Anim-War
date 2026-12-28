// node ridge-kit15.cjs --file=baseline/D15-e/index.html --workers=2
// node ridge-kit15.cjs --file=dist/index.html --workers=2 [--compare=before.json]
// Native game controls on a fresh packaged game per case. Simulated rendering, DOM, sound and storage.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const path=require('node:path');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const options=isMainThread?process.argv.slice(2):workerData.options;
assert(options.every(s=>/^--(workers|file|out|compare)=.+/.test(s)),'Use --file=, --workers=, --out= or --compare=');
const opt=(k,d)=>options.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const file=path.resolve(__dirname,opt('file','dist/index.html'));
const relative=path.relative(__dirname,file).split(path.sep).join('/');
const baseline=relative==='baseline/D15-e/index.html';
const pinned='07ce3e8a66edf4bd6602c018add9480800c98c4b225e7763c4c8a902730f8e7f';
const hash=sha(fs.readFileSync(file));
if(baseline)assert.equal(hash,pinned,'Unrecognized D1.5-E baseline');
const scriptSHA256=sha(fs.readFileSync(__filename));
const dir=path.join(__dirname,'qa','41d15','kit-choice');
function output(name){
 assert(/^[a-zA-Z0-9_-]+\.json$/.test(name),'Expected a JSON basename inside qa/41d15/kit-choice');
 return path.join(dir,name)
}
const out=output(opt('out',baseline?'before.json':'after.json'));
const compare=opt('compare')?output(opt('compare')):null;
assert(!compare||compare.toLowerCase()!==out.toLowerCase(),'Do not overwrite the reference');
const workers=Number(opt('workers',2));
assert(Number.isInteger(workers)&&workers>=1&&workers<=8);
process.argv=[process.execPath,__filename,'--release','--file='+file];
const {context,code}=require('./p3test.cjs');
const gameSHA256=sha(code);
const paths={
 first:[[10,-27],[25,-26],[44,-34],[59,-59],[59,-81],[59,-101,true],[55,-103,true],[54,-111,true],[42,-119]],
 kit:[47.6,-134.2], merge:[36,-135],west:[[35,-139],[26,-149],[-5,-161],[-34,-171]],
 signal:[[23,-135],[12,-135],[-3,-135]],east:[12,-161]
};
async function play(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied);
 const {phase,state,plan,fps}=trial,paths=kitPaths;
 const hp=['regular','max','pause72'].includes(state)?72:34;
 startRidge41('C',phase,hp);
 const r=ridge41,guards=alive41(),bag=()=>getQty('bandage');
 assert.deepEqual([life.hp,bag(),player.x,player.z,guards.length],[hp,1,-3,-26,6]);
 const q=x=>+x.toFixed(4),pos=a=>[q(a.x),q(a.z)];
 let seen=0,walked=0,peak=0,frames=0,stop='',prefix=null,split=null;
 const keys=[],marks=[],damage=[],history=[],prompts=[];
 let prompt='',ctrl=null;
 const snap=()=>({t:q(r.elapsed),p:pos(player),hp:q(life.hp),limit:hpMax(),bleed:!!life.bleeding,bandages:bag(),
  helped:!!r.aid.helped,taken:!!r.aid.taken,seen:q(seen),walked:q(walked),wet:q(body34().wet),
  enemyShots:front31.actors.reduce((s,a)=>s+a.shots,0),status:r.status});
 const mark=label=>marks.push({label,...snap()});
 const live=()=>r.status==='play'&&!stop;
 function step(){
  const before=life.hp,x=player.x,z=player.z;
  assert(queue.length);queue.shift()(last+1000/fps);frames++;
  const move=Math.hypot(player.x-x,player.z-z);
  peak=Math.max(peak,move);walked+=move;
  if(guards.some(g=>g.sees))seen+=1/fps;
  if(before-life.hp>.5)damage.push({...snap(),loss:q(before-life.hp)});
  const str=$('#assist41').hidden?'':$('#assist41').textContent;
  if(str!==prompt){prompts.push({t:q(r.elapsed),p:pos(player),str});prompt=str}
  if(!prefix){
   keys.push(ctrl);
   history.push([r.elapsed,player.x,player.z,life.hp,bag(),...guards.flatMap(e=>[e.x,e.z,e.mode,e.sees])]);
  }
  if(frames>fps*160)stop='timeout';
 }
 function release(){if(padID!==null)stick.onpointerup();ctrl=null}
 function wait(s){for(let i=0;i<s*fps&&live();i++)step()}
 function press(code){
  if(!live())return;
  ctrl=code;
  for(const k of ['onkeydown','onkeyup'])window[k]({code,preventDefault(){}});
 }
 function walk(x,z,low=false,branch=false){
  if(!live())return;
  if(params.crouch!==low)$('#duck').click();
  let best=Infinity,stall=0;
  while(live()&&Math.hypot(player.x-x,player.z-z)>.64){
   const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
   if(d<best-.018){best=d;stall=0}else if(++stall>30){stop='stalled';break}
   const sx=(dx*Math.cos(rig.rot)-dz*Math.sin(rig.rot))/d,sy=(dx*Math.sin(rig.rot)+dz*Math.cos(rig.rot))/d;
   const event={pointerId:4,clientX:60+47*sx,clientY:60+47*sy};
   ctrl=[event.clientX,event.clientY,low];
   if(padID===null)stick.onpointerdown(event);else stick.onpointermove(event);
   for(let k=0;k<fps/15&&live();k++)step();
   if(branch&&!prefix&&live()&&prompt.includes('蓝色急救包')){
    prefix={frames,input:sha(JSON.stringify(keys)),state:sha(JSON.stringify(history))};
    split=snap();mark('offer');return;
   }
  }
 }
 queue.shift()(1);mark('start');
 if(state==='pause72'){wait(2.4);mark('delay');assert.equal(bag(),1);assert.equal(life.hp,72)}
 if(state==='empty'||state==='max'){
  press('KeyB');wait(2.4);mark('self');
  assert.equal(bag(),0);assert.equal(life.hp,state==='max'?hpMax():56)
 }
 for(const point of paths.first)walk(...point);
 if(live())walk(...paths.west[0],false,true);
 if(live()&&!prefix)stop='offer-not-shown';
 const taking=['carry','heal','rescue'].includes(plan),help=['rescue','noKitRescue'].includes(plan);
 if(live()&&plan==='directHeal'){
  release();press('KeyB');wait(2.4);mark('directHeal');
  if(live()&&bag()!==0)stop='heal-interrupted';
 }
 if(live()&&taking){
  walk(...paths.kit);release();wait(.4);mark('kit');
  if(live()){
   press('KeyF');wait(.4);mark('picked');
   if(live()&&!r.aid.taken)stop='kit-not-picked';
  }
  if(live()&&plan==='heal'){
   const qty=bag();press('KeyB');wait(2.4);mark('healed');
   if(live()&&bag()!==qty-1)stop='heal-interrupted';
  }
 }
 if(live()&&(help||taking))walk(...paths.merge);
 if(live()&&help){
  for(const point of paths.signal)walk(...point);
  release();wait(.4);mark('relay');
  if(live()){
   press('KeyF');wait(2.4);mark('treated');
   if(r.aid.helped)walk(...paths.east);
   else if(live()){mark('fallback-west');walk(...paths.west.at(-1))}
  }
 }else if(live()){
  for(const point of paths.west)walk(...point)
 }
 release();mark('end');
 assert(peak<=5/fps+.001);assert.equal(r.shots,0);
 if(r.status==='won')assert.equal(r.crossing,'drain');
 return {...trial,prefix,split,marks,damage,prompts,peak:q(peak),stop:stop||null,end:snap(),reason:r.attempts[0]?.reason||null};
}
function setup(trial){
 let seed=123;const MathSeed=Object.create(Math),data=new Map();
 MathSeed.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 return {...context(),trial,kitPaths:paths,sha,Math:MathSeed,localStorage,location:{search:''}};
}
function schedule(){
 const jobs=[];
 const add=(fps,phase,state,plans)=>{
  for(const plan of plans)jobs.push({fps,phase,state,plan});
 };
 const common=['direct','carry','noKitRescue','rescue'];
 const scarce=['direct','carry','rescue'];
 const all=[...common,'directHeal','heal'];
 for(const phase of [13,26,52]){
  add(15,phase,'regular',common);add(15,phase,'hurt',all);
  add(15,phase,'empty',[...common,'heal']);add(15,phase,'max',common);
 }
 for(const phase of [52,65])for(const state of ['max','empty'])add(30,phase,state,scarce);
 for(const state of ['max','empty'])add(15,0,state,scarce);
 for(const [fps,phase] of [[15,0],[15,39],[30,0]]){
  add(fps,phase,'regular',all);
  add(fps,phase,'pause72',['direct']);
 }
 assert.equal(jobs.length,96);assert.equal(new Set(jobs.map(x=>JSON.stringify(x))).size,96);
 return jobs
}
const groupKey=r=>[r.fps,r.phase,r.state].join('/');
const sampleKey=r=>groupKey(r)+'/'+r.plan;
function check(rows){
 const grouped=new Map(),totals={won:0,dead:0,rescued:0,picked:0};
 for(const r of rows){
  const k=groupKey(r),a=r.split,e=r.end;
  assert(!r.stop&&a&&r.prefix&&r.prompts.some(p=>p.str.includes('蓝色急救包')),sampleKey(r)+' '+r.stop);
  assert(r.peak<=5/r.fps+.001&&['won','dead'].includes(e.status));
  assert.equal(e.taken,['carry','heal','rescue'].includes(r.plan));
  assert.equal(e.bandages,a.bandages+Number(e.taken)-Number(e.helped)-Number(['heal','directHeal'].includes(r.plan)));
  assert.equal(a.bandages,Number(!['empty','max'].includes(r.state)));
  if(r.state==='max')assert.equal(r.marks[1].hp,r.marks[1].limit);
  if(e.helped)assert(['rescue','noKitRescue'].includes(r.plan));
  if(e.status==='won')assert((e.helped&&r.reason.includes('东'))||(!e.helped&&r.reason.includes('蓝白旗')));
  if(!grouped.has(k))grouped.set(k,[]);
  const peers=grouped.get(k);
  if(peers.length){
   assert.deepEqual(r.prefix,peers[0].prefix,k+' input/state prefix mismatch');
   assert.deepEqual(a,peers[0].split,k+' unequal offer state');
   assert.deepEqual(r.prompts.filter(p=>p.t<=a.t),peers[0].prompts.filter(p=>p.t<=a.t),k+' unequal prompt sequence');
  }
  peers.push(r);totals[e.status]++;totals.rescued+=Number(e.helped);totals.picked+=Number(e.taken)
 }
 const groups=Array.from(grouped,([key,g])=>({key,plans:g.map(r=>r.plan),prefix:g[0].prefix,
  split:g[0].split,offer:g[0].prompts.find(p=>p.str.includes('蓝色急救包'))}));
 const pairs=groups.filter(g=>g.plans.length>1).length;
 const delays=rows.filter(r=>r.state==='pause72').map(wait=>{
  const now=rows.find(r=>r.fps===wait.fps&&r.phase===wait.phase&&r.state==='regular'&&r.plan==='direct');
  assert.equal(wait.marks[1].t,2.4);assert.equal(wait.marks[1].label,'delay');
  return {fps:wait.fps,phase:wait.phase,immediate:now.end,delayed:wait.end}
 });
 assert.equal(pairs,21);assert.equal(delays.length,3);
 return {totals,pairs,groups,delays}
}
async function worker(){
 assert.equal(hash,workerData.hash);assert.equal(scriptSHA256,workerData.scriptSHA256);
 const run=Function(...Object.keys(setup({})),code+'\nreturn ('+play.toString()+')()');
 for(const trial of workerData.jobs)parentPort.postMessage(await run(...Object.values(setup(trial))));
}
// Only the actual text of the prompt may change. Compare the recorded simulation including its timing.
function compareRows(ref,rows){
 const baseline=JSON.parse(fs.readFileSync(ref,'utf8'));
 assert.equal(baseline.sha256,pinned);assert.equal(baseline.scriptSHA256,scriptSHA256);
 assert.equal(baseline.complete,true);assert.equal(baseline.results.length,rows.length);
 const strip=({prompts,...row})=>row;
 const changed=[];
 for(const [i,row] of rows.entries()){
  const old=baseline.results[i];
  assert.deepEqual(strip(row),strip(old),sampleKey(row)+' gameplay drift');
  if(JSON.stringify(old.prompts)!==JSON.stringify(row.prompts))changed.push(sampleKey(row));
 }
 return {reference:path.basename(ref),sha256:baseline.sha256,unchangedSimulationRows:rows.length,changedPromptRows:changed}
}
async function main(){
 const jobs=schedule(),results=new Map(),team=[];
 if(compare)assert(fs.existsSync(compare),'Missing reference '+compare);
 try{
  await Promise.all(Array.from({length:workers},(_,i)=>new Promise((resolve,reject)=>{
   const w=new Worker(__filename,{workerData:{options,hash,scriptSHA256,jobs:jobs.filter((_,j)=>j%workers===i)}});
   team.push(w);
   w.on('message',r=>{
    results.set(sampleKey(r),r);
    if(results.size%12===0)console.log('kit-choice',results.size,'/',jobs.length)
   });
   w.once('error',reject);w.once('exit',n=>n?reject(Error('worker exit '+n)):resolve());
  })))
 }catch(err){await Promise.all(team.map(w=>w.terminate()));throw err}
 assert.equal(results.size,jobs.length);
 const rows=jobs.map(t=>results.get(sampleKey(t)));
 const report={sha256:hash,scriptSHA256,gameSHA256,file:relative,seed:123,mode:'C',paths,
  method:[
   'Fresh simulation, 15 Hz pointer updates, 15/30 Hz RAF, native F/B, memory storage. No camera turns, firing, saved snapshot or actor edits. No CSS, GPU or audio-device validation.',
   'Split upon the first visible blue kit prompt on the approach to (35,-139). Prefix compares every control sample, player, inventory and six guard positions, modes and sight. Seen seconds are the union of guard sight at rendered frames.',
   'regular = 72, hurt = 34, max = 72 then B, empty = 34 then B. pause72 waits 2.4 s with no B. No cross-group equality assumption.',
   'direct/drive west, carry/pick then west, directHeal/B then west, heal/pick then B then west, noKitRescue/rescue without pickup, rescue/pick then rescue. Failed rescue tries west. End status is native game settlement.'
  ],...check(rows),results:rows,comparison:compare?compareRows(compare,rows):null,complete:true};
 assert.equal(hash,sha(fs.readFileSync(file)));assert.equal(scriptSHA256,sha(fs.readFileSync(__filename)));
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(out,JSON.stringify(report)+'\n');
 console.log(out,hash,report.totals,'paired groups:',report.pairs,'delay controls:',report.delays.length);
 if(compare)console.log('same simulation:',rows.length,'changed prompt rows:',report.comparison.changedPromptRows.length)
}
(isMainThread?main:worker)().catch(e=>{console.error(e);process.exitCode=1});
