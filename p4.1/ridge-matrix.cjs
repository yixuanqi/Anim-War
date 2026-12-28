// node ridge-matrix.cjs --release [--file=dist/index.html] [--workers=8]
// node ridge-matrix.cjs --source --smoke
// node ridge-matrix.cjs --release --modes=C --plan=detour
// node ridge-matrix.cjs --release --modes=C --phases=0 --hp=34 --shelf=0,4,8,12,16,20,24
// node ridge-matrix.cjs --release --modes=C0 --out=qa/41/ridge-six-rifles.json
// Each case starts a fresh app, drives the real pointer handlers and animation
// loop, and reads outcomes. No changes to the player, enemies, or simulation.
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {createHash}=require('node:crypto');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const sha=s=>createHash('sha256').update(s).digest('hex');
const pick=(xs,k)=>xs.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3);
const n2=x=>+x.toFixed(2);
// Atlas anchors, positive diagram ordinate points south. Independent of
// scene geometry so a blocked path cannot silently move with the scenery.
const paths={
 road:[[0,154],[0,139],[10,128],[10,106],[21,93],[21,77],[9,61],[-10,54],[-34,29]],
 west:[[-12,176],[-31,173],[-51,171],[-62,146],[-53,118],[-53,100],[-40,90],[-36,76],[-49,54],[-34,29]],
 drain:[[10,173],[25,174],[44,166],[59,141],[59,119],[59,97,true],[73,89],[72,67],[48,54],[26,51],[-5,39],[-34,29]]
};
// An optional second set of routes, still no shooting. Try placing the toll
// hut between the player and N3, using the foot of the log stacks to approach
// the west gate, or slipping left when emerging from the culvert.
const controlArgs=isMainThread?process.argv.slice(2):workerData.args;
const detour=pick(controlArgs,'plan')==='detour';
const pacing=controlArgs.includes('--pace');
const fieldDressing=controlArgs.includes('--dress');
// Approximate the independent player's left cut with fixed waypoints.
const leftCut=pick(controlArgs,'plan')==='left';
if(leftCut)paths.road=[[2.6,166],[2.6,147],[9.8,138],[9.8,94],[-14,71],[-22,59],[-34,50],[-34,29]];
const shelf=pick(controlArgs,'shelf');
if(shelf)paths.drain.splice(5,0,[59,103,true]);
if(detour){
 paths.road=[[0,154],[0,139],[10,128],[10.3,107],[10.8,89],[7,86],[-14,80],[-14,69],[-10,54],[-34,29]];
 paths.west=[[-12,176],[-30,173],[-31,159],[-37,152],[-33,145],[-33,123],[-46,121],[-53,118],[-53,100],[-40,90],[-36,76],[-49,54],[-34,29]];
 paths.drain=[[10,173],[25,174],[44,166],[59,141],[59,119],[59,99,true],[55,97,true],[54,89,true],[42,81],[35,61],[26,51],[-5,39],[-34,29]];
}
const origin=[-3,-26],target=[-34,-171],seed=123;
const nativePaths=Object.fromEntries(Object.entries(paths).map(([key,pts])=>[key,pts.map(([x,z,low=false])=>[x,z-200,low])]));

// Serialized inside p3test's game closure. Only inputs are game controls and
// the same startup function used by the drill for instrumented parameters.
async function play41(){
 const {mode,phase,hp,route,pause}=trial;
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2));
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 if(phase===0&&hp===72&&mode!=='C0'){
  $('#mode41'+mode).click();
  $('#enter41').click();
 }else startRidge41(mode,phase,hp);
 assert.equal(ridge41.status,'play');
 assert.equal(ridge41.mode,mode);
 assert.equal(ridge41.phase,phase);
 assert.equal(life.hp,hp);
 assert.equal(player.x,-3);assert.equal(player.z,-26);
 const front=front31,actors=front.actors,units=front.ai.units;
 const active0=units.filter(e=>e.hp>0);
 assert.equal(active0.length,mode.startsWith('C')?6:4,'guard count');
 const num=n=>+n.toFixed(2),pos=e=>[num(e.x),num(e.z)];
 let rearWatch=null,underFire=0,maxContinuous=0;
 let n=0,maxAim=0,aim=0,multi=0,sight=0,worstFrame=0,shots=0,lowFrames=0,cross=null,blocked=null;
 let firstContact=null,firstAim=null,firstShot=null,firstHit=null;
 let closest=Infinity,walk=0,wetMax=0;
 const rounds=actors.map(a=>a.shots),ammo=JSON.stringify(combat.rounds),hits=[],fire={},lossGroups=[],seen=new Set(),shelfObservation=[];
 let confirmedAt=null,positiveAim=null;
 const step=()=>{
  const [px,pz,ph]=[player.x,player.z,life.hp];
  assert(queue.length,'game RAF stopped');queue.shift()(last+1000/fps);n++;
  assert(Number.isFinite(player.x+player.y+player.z+life.hp+ridge41.elapsed),'non-finite actor');
  const dt=Math.hypot(px-player.x,pz-player.z);
  walk+=dt;worstFrame=Math.max(worstFrame,dt);
  const t=num(ridge41.elapsed),active=units.filter(e=>e.hp>0);
  let a=0,s=0;
  const fired=[];
  for(const e of active){
   if(e.mode==='aim'){a++;firstAim??={t,id:e.id,p:pos(player)}}
   if(e.hot&&e.sees)confirmedAt??={t,id:e.id,p:pos(player)};
   if(e.mode==='aim'&&e.windup>0)positiveAim??={t,id:e.id,p:pos(player)};
   if(e.sees){s++;firstContact??={t,id:e.id,p:pos(player)};seen.add(e.id)}
   const dd=Math.hypot(player.x-e.x,player.z-e.z);
   closest=Math.min(dd,closest);
   const gun=actors[e.id],count=gun.shots-rounds[e.id];
   if(count>0){
    rounds[e.id]=gun.shots;shots+=count;
    fire[e.id]=(fire[e.id]||0)+count;
    firstShot??={t,id:e.id,p:pos(player),from:pos(e),distance:num(dd)};
    fired.push(e.id);
   }
  }
  if(ph>life.hp+.5&&fired.length){
   const evt={t,p:pos(player),shooters:fired,loss:num(ph-life.hp)};
   firstHit??=evt;hits.push(evt);
  } else if(ph>life.hp+.5)lossGroups.push({t,loss:num(ph-life.hp)});
  underFire=s>0?underFire+1:0;maxContinuous=Math.max(maxContinuous,underFire);
  if(ridge41.relay?.sent&&!rearWatch)rearWatch={t,wing:ridge41.relay.wing,sender:ridge41.relay.sender};
  if(a>0)aim++;if(a>=2)multi++;if(s>0)sight++;maxAim=Math.max(maxAim,a);
  if(params.crouch)lowFrames++;
  wetMax=Math.max(wetMax,body34().wet);
  if(!cross&&player.z<=-93&&pz> -93)cross={t,x:num(player.x),hp:num(life.hp),low:!!params.crouch};
 };
 function moveTo(x,z){
  const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
  const sx=(dx*Math.cos(rig.rot)-dz*Math.sin(rig.rot))/d;
  const sy=(dx*Math.sin(rig.rot)+dz*Math.cos(rig.rot))/d;
  const stickRange=trial.pace&&woundInfo41().label==='伤口绷紧'?28:47;
  const event={pointerId:4,clientX:60+stickRange*sx,clientY:60+stickRange*sy};
  if(padID===null)stick.onpointerdown(event);else stick.onpointermove(event);
 }
 // The first RAF establishes the clock origin, with no player command yet.
 queue.shift()(1);
 if(trial.dress){
  const qty=getQty('bandage');
  $('#patch41').click();
  assert.equal(task?.kind,'bandage');
  for(let i=0;i<fps*2.4;i++)step();
  assert.equal(getQty('bandage'),qty-1);assert(life.hp>hp);
 }
 let state;
 walk:for(const [x,z,low] of walkPoints){
  if(ridge41.status!=='play')break;
  if(params.crouch!==low)$('#duck').click();
  let best=Infinity,stall=0;
  while(ridge41.status==='play'&&Math.hypot(player.x-x,player.z-z)>.64){
   const d=Math.hypot(player.x-x,player.z-z);
   if(d<best-.018){best=d;stall=0}else stall++;
   if(stall>15*2||n>=fps*155){
    state=stall>fps*2?'stalled':'timeout';
    blocked={p:pos(player),target:[x,z],panel,heading:num(rig.rot),low:!!params.crouch};
    break walk;
   }
   // Both render rates consume the same 15 Hz steering updates.
   moveTo(x,z);for(let sub=0;sub<fps/15&&ridge41.status==='play';sub++)step();
  }
  if(pause!==undefined&&route==='drain'&&x===59&&z===-97&&ridge41.status==='play'){
   stick.onpointerup();
   for(let j=0;j<=pause*fps&&ridge41.status==='play';j++){
    if(j%fps===0){
     const e=units[9],eyes=V(player.x,player.y+1.42,player.z);
     shelfObservation.push({t:num(ridge41.elapsed),p:pos(player),guard:pos(e),guardMode:e.mode,guardSees:e.sees,
      canSeeGuard:vision353(eyes,V(e.x,e.y+1.89,e.z)),aimToChestClear:openLane353(e,units,e.x,e.y,e.z,playerPoint31())});
    }
    if(j<pause*fps)step();
   }
  }
 }
 stick.onpointerup();
 if(!state&&ridge41.status==='play'&&Math.hypot(player.x+34,player.z+171)<=4){
  window.onkeydown({code:'KeyE',preventDefault(){}});
  window.onkeyup({code:'KeyE',preventDefault(){}});
  if(ridge41.status==='play')step();
 }
 state??=ridge41.status;
 assert.equal(JSON.stringify(combat.rounds),ammo,'uncommanded change in player ammunition');
 if(cross){
  const lane=cross.x< -10?'west':cross.x>35?'drain':'road';
  assert.equal(lane,route,'crossed outside designated lane');
  if(lane==='drain')assert(cross.low,'stood through the arch');
 }
 if(state==='won'){
  assert(cross,'arrived without crossing gate');
  assert(Math.hypot(player.x+34,player.z+171)<=4.1,'won outside goal');
 }
 const result={...trial,status:state,frames:n,seconds:num(ridge41.elapsed),walked:num(walk),end:pos(player),hpLeft:num(life.hp),bleeding:life.bleeding,
   rearWatch,maxSeenSeconds:num(maxContinuous/fps),closest:num(closest),maxFrameMove:num(worstFrame),cross,firstContact,confirmedAt,firstAim,positiveAim,firstShot,firstHit,
   seenBy:[...seen],visibleSeconds:num(sight/fps),aimSeconds:num(aim/fps),multiAimSeconds:num(multi/fps),maxAim,
   shots,shotsByGuard:fire,hitFrames:hits.length,hits,otherAbruptLoss:lossGroups,
   crouchSeconds:num(lowFrames/fps),maxWet:num(wetMax)};
 if(blocked)result.blocked=blocked;
 if(shelfObservation.length)result.shelf=shelfObservation;
 return result;
}

async function job(){
 const {release,file}=workerData;
 process.argv=[process.execPath,__filename,...(release?['--release','--file='+file]:['--source'])];
 const {context,code}=require('./p3test.cjs');
 const digest=sha(code);
 const make=trial=>{
  let r=seed;
  const math=Object.create(Math);
  math.random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
  const data=new Map(),localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
  return {...context(),trial,walkPoints:nativePaths[trial.route],location:{search:''},localStorage,Math:math,fps:trial.fps};
 };
 const invoke=Function(...Object.keys(make({})),code+'\nreturn ('+play41.toString()+')()');
 parentPort.on('message',async trial=>{
  try{
   const result=await invoke(...Object.values(make(trial)));
   parentPort.postMessage({result,digest});
  }catch(error){parentPort.postMessage({error:String(error.stack||error),trial})}
 });
 parentPort.postMessage({ready:true});
}
function summarize(rows){
 const lines=[];
 const tally=(xs,key)=>xs.reduce((m,x)=>(m[x[key]]=(m[x[key]]||0)+1,m),{});
 const roll=(xs,key)=>n2(xs.reduce((s,row)=>s+row[key],0)/xs.length);
 for(const mode of ['A','B','C0','C'])for(const route of Object.keys(paths)){
  const xs=rows.filter(r=>r.mode===mode&&r.route===route);
  if(!xs.length)continue;
  const passes=xs.filter(r=>r.status==='won');
  lines.push({mode,route,cases:xs.length,outcomes:tally(xs,'status'),crossed:xs.filter(r=>r.cross).length,
   clean:passes.filter(r=>r.hitFrames===0&&r.hpLeft>=r.hp-.01).length,
   meanShots:roll(xs,'shots'),meanHitFrames:roll(xs,'hitFrames'),meanAim:roll(xs,'aimSeconds'),
   meanClearTime:passes.length?roll(passes,'seconds'):null});
 }
 const pairs=rows.filter(x=>x.fps===15).map(a=>[a,rows.find(b=>b.fps===30&&a.mode===b.mode&&a.route===b.route&&a.hp===b.hp&&a.phase===b.phase&&a.pause===b.pause)]).filter(([a,b])=>b);
 return {outcomes:tally(rows,'status'),lines,fpsPairs:pairs.length,divergentOutcomes:pairs.filter(([a,b])=>a.status!==b.status).map(([a,b])=>[a.index,b.index])};
}
async function run(){
 const args=process.argv.slice(2),release=args.includes('--release'),smoke=args.includes('--smoke');
 const file=path.resolve(__dirname,pick(args,'file')||'dist/index.html');
 const out=path.resolve(__dirname,pick(args,'out')||('qa/41/ridge-'+(smoke?'smoke':'matrix')+(pacing?'-pace':'')+(shelf?'-shelf':'')+(leftCut?'-left':detour?'-detour':'')+(release?'':'-source')+'.json'));
 const modes=(pick(args,'modes')|| (smoke?'C':'ABC')).split(/,|(?=[ABC])/);
 const phases=(pick(args,'phases')|| (smoke?'0':'0,13,26,39,52,65')).split(',').map(Number);
 const rates=(pick(args,'rates')||(smoke?'15':'15,30')).split(',').map(Number);
 const health=(pick(args,'hp')||(smoke?'72':'72,34')).split(',').map(Number);
 const ways=leftCut?['road']:shelf?['drain']:(pick(args,'routes')||'road,west,drain').split(',');
 const waits=shelf?shelf.split(',').map(Number):[undefined];
 assert(!shelf||(!detour&&waits.every(w=>Number.isInteger(w)&&w>=0&&w<=60)),'use --shelf=0,4,8 on direct route');
 const jobs=[];
 for(const fps of rates)for(const phase of phases)for(const hp of health)for(const route of ways)for(const mode of modes)for(const pause of waits){
  assert(['A','B','C','C0'].includes(mode)&&paths[route]&&[15,30].includes(fps)&&[34,72].includes(hp)&&phase>=0&&phase<78);
  jobs.push({index:jobs.length,mode,route,phase,hp,fps,pause,dress:fieldDressing,pace:pacing});
 }
 const lanes=Math.min(jobs.length,+(pick(args,'workers')||8));assert(lanes>=1&&lanes<=24);
 const hash=release?sha(fs.readFileSync(file)):null;
 const records=[],pool=[],start=Date.now();
 let task=0,gameDigest;
 console.log('P4.1',release?'release '+hash:'source',jobs.length+' cases · '+lanes+' workers');
 try{
  await new Promise((resolve,reject)=>{
   for(let n=0;n<lanes;n++){
    const w=new Worker(__filename,{workerData:{release,file,args}});pool.push(w);
    w.on('error',reject);
    w.on('message',msg=>{
     if(msg.error)return reject(Error(JSON.stringify(msg.trial)+'\n'+msg.error));
     if(msg.result){
      gameDigest??=msg.digest;
      if(msg.digest!==gameDigest)return reject(Error('Inconsistent game source across workers'));
      const r=msg.result;
      records.push(r);
      if(smoke||!['won','captured','dead'].includes(r.status))console.log(r.mode,r.route,r.phase+'s',r.hp+'hp',r.fps+'fps',r.status,r.seconds+'s',r.shots+' shots',r.hpLeft+' left',r.blocked||'');
      else if(records.length%18===0)console.log(records.length+'/'+jobs.length,Math.round((Date.now()-start)/1000)+'s');
      if(records.length===jobs.length){resolve();return}
     }
     if(task<jobs.length)w.postMessage(jobs[task++]);
    });
   }
  });
 }finally{await Promise.all(pool.map(w=>w.terminate()))}
 if(release)assert.equal(sha(fs.readFileSync(file)),hash,'build changed during matrix');
 const results=records.sort((a,b)=>a.index-b.index),summary=summarize(results);
 const report={version:'P4.1',plan:leftCut?'left':detour?'detour':'direct',artifact:release?path.basename(file):'sources.json',sha256:hash,gameSourceSha256:gameDigest,
  setup:{seed,origin,target,phasesSeconds:phases,initialHp:health,rates,paths:nativePaths,controls:(fieldDressing?'Bandage once before departure. ':'No items. ')+(pacing?'Relax stick during wound warning':'Maximum stick')+', 15 Hz steering, no shots, crouch through culvert. Player position and enemy state never injected. Native X,Z metres.',environment:'Real game loop and Three.js transforms via p3test. DOM, storage, sound, WebGL and frame scheduling are test doubles.'},summary,results};
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log('Saved',path.relative(__dirname,out),summary.outcomes,'FPS splits',summary.divergentOutcomes.length+'/'+summary.fpsPairs);
 console.table(summary.lines.map(({outcomes,...r})=>({...r,won:outcomes.won||0,dead:outcomes.dead||0,captured:outcomes.captured||0})));
 assert(results.every(r=>['won','captured','dead'].includes(r.status)),'At least one run stalled or exited without a result');
}
(isMainThread?run:job)().catch(e=>{console.error(e);process.exitCode=1});
