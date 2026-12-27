// node field31test.cjs [--source | --release --file=dist/index.html] [--mobile] [--fps=15] [--surrender]
// Drive the real game clock, geometry and storage. Rendering, sound and the DOM
// use the same headless environment as the P3 integration suite.
'use strict';
const {context,code}=require('./p3test.cjs');

async function exercise(saved){
 for(let i=0;i<120&&!readied;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2));
  const message=$('#loading span').textContent;
  if(message?.includes('加载未完成'))throw Error(message)
 }
 assert(readied&&!combat.range&&!indoors(),'P3.2 should open in the countryside');
 const squad=front31.ai.units;
 assert(squad.length>=6,'missing patrols or stockade wardens');
 const guard=squad.find(e=>e.id===0);
 let t=0;
 function step(){
  assert(queue.length,'RAF loop stopped');
  queue.shift()(t+=1000/fps);
  for(const e of squad){
   for(const k of ['x','y','z','yaw','hp','alert','speed'])assert(Number.isFinite(e[k]),'bad sentry '+e.id+' '+k);
   assert(e.hp>=0&&e.hp<=80,'sentry HP out of bounds')
  }
  assert(Number.isFinite(life.hp)&&life.hp>=0&&life.hp<=hpMax(),'invalid player HP')
 }
 function pump(seconds){for(let i=0;i<Math.ceil(seconds*fps);i++)step()}
 function until(predicate,seconds,label){
  for(let i=0;i<Math.ceil(seconds*fps)&&!predicate();i++)step();
  assert(predicate(),label+' (guard '+guard.mode+', HP '+life.hp+', panel '+panel+')')
 }
 function place(x,z){
  Object.assign(player,{x,z,y:floorAt(x,z)});
  hero.position.set(x,player.y,z)
 }
 const totals=()=>combat.rounds.map(([a,b])=>a+b);
 const save=()=>JSON.parse(localStorage.getItem(SAVE));
 if(saved?.stage==='migration'){
  const before=JSON.parse(saved.raw);
  assert.deepEqual(combat.rounds,before.life.loadout.rounds);
  assert.equal(combat.weapon,1);
  assert.equal(params.carry,false);
  assert.equal(life.hp,before.life.hp);
  assert.equal(life.health,before.life.health);
  assert.deepEqual(life.bag,before.life.bag);
  remember();
  assert.equal(localStorage.getItem('homebound.p3.0'),saved.raw,'original save was overwritten');
  assert.equal(save().life.field31.guards.length,squad.length);
  console.log('PASS P3.0 journey, ammunition and holstered weapon migrated to separate storage');
  return null
 }
 const key=code=>window.onkeydown({code,preventDefault(){}});
 const lift=code=>window.onkeyup({code});
 const troop=()=>squad.map(e=>[e.id,e.hp,e.x,e.z,e.mode]);
 function targetChest(){
  setAim(true);pump(.55);
  for(let i=0;i<Math.ceil(fps*.5);i++){
   const dx=guard.x-player.x,dz=guard.z-player.z;
   rig.targetRot=Math.atan2(-dx,-dz);
   rig.targetPitch=Math.atan2(player.y+sightHeight-guard.y-1.12,Math.hypot(dx,dz));
   step()
  }
 }

 if(saved?.stage==='escaped'){
  assert(!life.field31.captive&&!life.field31.cache,'resolved encounter reappeared');
  assert.deepEqual(totals(),saved.rounds,'cold boot changed ammunition');
  assert.deepEqual(life.bag,saved.bag,'cold boot changed inventory');
  assert.equal(guard.hp,saved.hp,'wounded guard healed on reload');
  console.log('PASS recovered equipment and sentry health persisted on reload');
  place(guard.x,guard.z+7);
  selectGun(0);pump(.65);
  if(!combat.rounds[0][0]){loadGun();pump(2)}
  targetChest();requestShot();pump(.5);
  assert.equal(guard.hp,0,'finishing shot did not incapacitate wounded guard');
  assert.equal(guard.mode,'down');
  const drops=()=>life.field31.drops.filter(o=>o.id===guard.id);
  assert.equal(drops().length,1,'incapacitation did not create exactly one drop');
  const loot=drops()[0],old=getQty('rifleBox');
  place(loot.x,loot.z);recover31();recover31();
  assert.equal(getQty('rifleBox'),old+1,'drop missing or duplicated');
  assert.equal(drops().length,0,'collected drop still active');
  front31.ai.reset();pump(.4);
  assert(guard.hp===0&&guard.mode==='down','downed guard stood up after patrol reset');
  console.log('PASS guard incapacitation, one-time loot and patrol reset');
  return null
 }

 if(saved?.stage==='captured'){
  awake();pump(.25);
  const data=life.field31;
  assert(data.captive?.phase==='barn'&&!locked(),'cold boot bypassed playable capture');
  key('Escape');lift('Escape');key('KeyG');lift('KeyG');
  pump(.25);
  assert(data.captive?.phase==='barn'&&!combat.range,'capture bypass via escape or training');
  const windowPoint=yardPoint32(-9,4.1);
  place(windowPoint.x,windowPoint.z);
  handleAction();pump(.5);
  assert.equal(data.captive?.phase,'barn','window escape completed instantly');
  until(()=>data.captive?.phase==='yard'&&!locked(),5,'window escape did not finish');
  assert(player.z<YARD32.z+3&&!data.captive.armed,'window exit did not leave the player disarmed outside the barn');
  const cache=data.cache,shed=yardPoint32(11,-10);
  assert(cache&&cache.x===shed.x&&cache.z===shed.z,'missing confiscated equipment at shed');
  const remainder=totals();
  assert(remainder.every(n=>n===0),'unearned ammunition after escape');
  assert.deepEqual(cache.ammo.map((n,i)=>n+remainder[i]),saved.rounds,'missing confiscated rounds');
  assert(Math.hypot(player.x-cache.x,player.z-cache.z)>2.4,'teleported to cache');
  recover31();
  assert.deepEqual(totals(),remainder,'stash recovered remotely');
  place(cache.x,cache.z);
  // This boundary is the space available *after* recovering the confiscated pack.
  const filler=capacity34({bag:cache.worn34?.bag??2})-loadOf();
  changeQty('apple',filler);
  recover31();
  assert.deepEqual(totals(),saved.rounds,'full bag blocked ammunition recovery');
  assert(data.captive?.armed,'recovered weapons unavailable');
  assert(life.field31.cache&&loadOf(cache.items)>0,'full inventory destroyed leftover supplies');
  changeQty('apple',-filler);
  recover31();
  until(()=>!locked(),5,'recovery did not finish');
  assert(!life.field31.cache,'collected stash remained in the game');
  assert.deepEqual(totals(),saved.rounds,'recovery duplicated or lost ammunition');
  assert.deepEqual(life.bag,saved.bag,'lost or duplicated supplies');
  const bag={...life.bag};
  recover31();pump(.25);
  assert.deepEqual(totals(),saved.rounds,'repeated recovery created extra rounds');
  assert.deepEqual(life.bag,bag,'repeated recovery created extra supplies');
  const east=yardPoint32(26,9.5);
  place(east.x,east.z);pump(5);
  assert.equal(data.captive?.phase,'yard','gate crossing bypassed pursuit timer');
  until(()=>!data.captive,5,'safe withdrawal did not conclude the escape');
  remember();
  console.log('PASS captive reload, window exit, one-time recovery and safe withdrawal');
  return {stage:'escaped',rounds:totals(),bag,hp:guard.hp}
 }

 // Isolated perception fixtures start at the same point on the same road.
 // They run before the first full RAF step, leaving the real patrol untouched.
 const origin={...player},startTime=life.time;
 const simulate=(ai,seconds)=>{for(let i=0;i<Math.round(seconds*20);i++)ai.tick(.05)};
 const watch=(hour,low)=>{
  life.time=hour;params.crouch=low;motion.low=+low;
  place(0,5);
  const ai=makePatrol31();
  simulate(ai,1.75);
  return ai
 };
 const dark=watch(23,false),hidden=watch(15,true),day=watch(15,false);
 const camp=outsideStops.find(s=>s.kind==='camp');
 life.burn[camp.id]=25;
 const lit=watch(23,false);
 delete life.burn[camp.id];
 life.time=15;
 assert(lit.units[0].alert>dark.units[0].alert,'nearby campfire did not expose player at night');
 const lead=day.units[0];
 assert(lead.alert>dark.units[0].alert&&lead.alert>hidden.units[0].alert,'night/crouching did not reduce detection');
 assert(lead.sees,'unobstructed daytime sightline not recognized');
 const advance=lead.z;
 for(let i=0;i<50&&lead.mode!=='aim';i++)day.tick(.05);
 assert(lead.z>advance&&lead.mode==='aim','no pursuit leading to aim');
 const snapshot=JSON.parse(JSON.stringify(day.save()));
 const restored=makePatrol31();
 restored.restore(snapshot);
 const resumed=restored.units[0];
 assert.equal(resumed.mode,lead.mode,'reload cleared pursuit');
 assert(Math.hypot(resumed.x-lead.x,resumed.z-lead.z)<.02,'reload moved the pursuer');
 place(0,38);
 simulate(restored,.6);
 assert(!resumed.sees&&resumed.mode==='search','lost player was tracked through fog of war');
 simulate(restored,22);
 assert.equal(resumed.mode,'patrol','searcher never resumed patrol');
 assert(!resumed.sees,'player still visible from beyond sight range');
 console.log('PASS daytime detection, night, camp light, crouch, pursuit, search, return and alert save');
 Object.assign(player,origin);place(origin.x,origin.z);life.time=startTime;
 const earsOnly=makePatrol31();
 // Keep a known sound inside the 35 m radius regardless of spawn.
 earsOnly.noise(0,16,35);
 simulate(earsOnly,.2);
 assert.equal(earsOnly.units[0].mode,'search','gunfire produced no investigation');
 assert(!earsOnly.units[0].sees,'noise granted instant sight');
 console.log('PASS gunfire alerts patrol without revealing the player');

 awake();
 const initial=guard.z;
 pump(1.3);
 assert(Math.abs(guard.z-initial)>.45&&guard.mode==='patrol','idle or hostile guard at spawn');
 const chest=V(guard.x,guard.y+1.1,guard.z);
 const shootFrom=p=>trace3(p,chest.clone().sub(p).normalize(),p.distanceTo(chest)+1);
 const lane=shootFrom(V(player.x,player.y+1.4,player.z));
 assert.equal(lane.enemy?.id,guard.id,'clear sightline did not reach sentry');
 const farm=farmSites[0];
 const farSide=V(farm.x,land(farm.x,farm.z)+1.4,farm.z).lerp(chest,-.60);
 const wall=shootFrom(farSide);
 assert(!wall.enemy&&wall.d<farSide.distanceTo(chest)-1,'shot passed through farmhouse');
 console.log('PASS unobstructed shot and farmhouse cover');
 const before=troop(),campaign=totals();
 $('#toField').click();
 assert(combat.range,'safe training unavailable at spawn');
 pump(.42);requestShot();pump(.48);
 assert.equal(combat.stats.hits,1,'training shot missed');
 assert.deepEqual(troop(),before,'sentries moved or took damage during training');
 $('#toField').click();
 assert(!combat.range);
 assert.deepEqual(totals(),campaign,'practice spent travel ammunition');
 console.log('PASS moving patrol and isolated shooting range');

 // Walk the player down the opening road rather than forcing an alert.
 selectGun(1);pump(.8);
 key('KeyW');
 // Stop at rifle distance. The guard now starts approaching earlier.
 until(()=>gapTo(guard)<9,17,'could not walk toward the patrol');
 lift('KeyW');
 until(()=>guard.mode==='aim'&&guard.windup>0,14,'no visible wind-up before firing');
 const previous=life.hp;
 until(()=>life.hp<previous,20,'guard did not injure the player');
 assert(!life.field31.captive,'first injury bypassed the survival system');
 const wounded=life.hp;
 bagMenu('bandage');const paused=troop();pump(1);
 assert.deepEqual(troop(),paused,'inventory did not pause the patrol');
 assert.equal(life.hp,wounded,'took damage inside the paused inventory');
 panelClose();
 console.log('PASS enemy acquisition, incoming fire, injury and inventory pause');

 targetChest();
 const hp=guard.hp,ammo=totals();
 requestShot();pump(.35);
 assert.equal(combat.lastShot?.enemy,guard.id,'ray hit a different target');
 assert(!combat.lastShot.head&&guard.hp===hp-55&&guard.hp>0,'rifle body shot failed to injure the guard');
 assert.equal(totals()[1],ammo[1]-1,'incorrect ammunition cost');
 setAim(false);
 const rounds=totals(),bag={...life.bag};
 if(surrender31){
  until(()=>life.hp<30&&life.hp>0,70,'low health never reached');
  assert(!$('#giveup31').hidden,'no surrender option');
  $('#giveup31').click();
  assert.equal(panel,'yield31');
  $('#yield31').click();
  assert(life.field31.captive,'surrender did not start capture');
  console.log('PASS voluntary surrender')
 }else until(()=>!!life.field31.captive,70,'remaining exposed did not lead to capture');
 until(()=>life.field31.captive?.phase==='barn',5,'playable barn missing');
 assert.equal(save().life.field31.captive?.phase,'barn','capture missing from storage');
 console.log('PASS outgoing rifle hit, field ammunition and capture');
 return {stage:'captured',rounds,bag}
}

async function test(){
 let saved=null;
 for(let boot=0;boot<3;boot++){
  const api=context();
  api.surrender31=process.argv.includes('--surrender');
  // Reproducible spread and hit outcomes, independent of unrelated test runs.
  let seed=28031;
  api.Math=Object.create(Math);
  api.Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  saved=await Function(...Object.keys(api),'checkpoint31',code+'\nreturn ('+exercise.toString()+')(checkpoint31)')(...Object.values(api),saved);
 }
 if(saved)throw Error('Cold recovery case did not complete');
 const api=context();
 api.localStorage.removeItem('homebound.p3.1');
 const raw=JSON.stringify({version:2,life:{time:15.25,hp:56,health:76,bag:{apple:3},
  loadout:{rounds:[[7,10],[4,11],[1,2]],weapon:1,primary:1}},
  p:{x:0,z:16,heading:Math.PI,rot:0,pitch:.082,carry:false,sound:false}});
 api.localStorage.setItem('homebound.p3.0',raw);
 await Function(...Object.keys(api),'checkpoint31',code+'\nreturn ('+exercise.toString()+')(checkpoint31)')(...Object.values(api),{stage:'migration',raw});
 console.log('PASS P3.2 field integration')
}
test().catch(error=>{console.error(error);process.exitCode=1});
