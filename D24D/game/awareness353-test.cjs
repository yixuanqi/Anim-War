// Baseline: node awareness353-test.cjs --release --file=../baseline352.html --baseline
// Uses the production AI, map, weather and animation state. No test hooks in the game.
'use strict';
const {context,code}=require('./p3test.cjs');
const baseline353=process.argv.includes('--baseline');
if(baseline353){
 const path=process.argv.find(v=>v.startsWith('--file='))?.slice(7);
 const bytes=require('./p3-release.cjs').verify(path);
 require('node:assert/strict')(process.argv.includes('--release')&&
  require('node:crypto').createHash('sha256').update(bytes).digest('hex')===
  '2838a00ff168a1ee268b9c74d1d70dd33eea1fb503fa26f674d96c41a5ed4b37')
}
async function check(){
 for(let n=0;n<160&&!readied;n++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 const dt=1/fps;
 const moveTo=(v,x,z,yaw=0)=>Object.assign(v,{x,z,y:floorAt(x,z),yaw});
 function sceneAt(x,z,ids=[0]){
  life.field31.captive=null;life.time=15.45;life.hp=72;
  params.carry=true;combat.aim=false;combat.zoom=0;
  Object.assign(motion,{move:0,run:0,low:0,aim:.5});
  moveTo(player,x,z);player.heading=PI;
  const ai=makePatrol31();
  for(const g of ai.units)if(!ids.includes(g.id))g.hp=0;
  return ai
 }
 function repeat(ai,s,fn){
  for(let i=1;i<=Math.round(fps*s);i++){ai.tick(dt);if(fn?.(i*dt))return i*dt}
  return Infinity
 }
 function lane(aim){
  const ai=sceneAt(1.7,16.55),g=ai.units[0];
  combat.aim=aim;combat.zoom=motion.aim=aim?1:.5;
  let seen=Infinity,near=Infinity,begin=Infinity;
  const hot=repeat(ai,35,t=>{
   const d=gapTo(g);near=Math.min(near,d);
   if(d<=24)begin=Math.min(begin,t);
   if(g.sees)seen=Math.min(seen,t);
   return g.hot
  });
  console.log('lane',aim,{near,begin,seen,hot});
  if(baseline353)assert(near>16.5&&near<17&&seen===Infinity&&hot===Infinity);
  else assert(seen<=begin+.4&&hot<=begin+7&&hot>seen)
 }
 lane(false);lane(true);
 const lure=sceneAt(YARD32.x-5,YARD32.z-4,[4]);
 life.field31.captive={phase:'yard',armed:false};
 const w=lure.units[4];
 moveTo(w,YARD32.x+3,YARD32.z-4,-PI/2);
 w.hot=true;lure.tick(dt);assert(w.sees&&w.mode==='chase');
 const target=yardPoint32(-12,-9);
 lure.distract(target.x,target.z);lure.tick(dt);
 console.log('stone while in sight',w.mode,w.lure,w.sees);
 if(baseline353)assert(w.lure&&!w.sees&&w.mode==='search');
 else assert(!w.lure&&w.sees&&w.mode==='chase');
 const far=sceneAt(0,35),listener=far.units[0];
 far.noise(0,35,45);moveTo(player,45,34);
 assert(!listener.hot&&listener.mode==='search');
 const initial=listener.subtask;
 const result=repeat(far,24,()=>listener.mode==='patrol');
 if(baseline353){
  assert(result>=16.9&&result<17.3&&Math.abs(listener.z-35)>10);
  console.log('PASS P3.5.2 reproduction: lane / lure / abandoned search');return
 }
 assert(initial==='observe'&&result<=20&&Math.hypot(listener.x,listener.z+9)<6);
 function confirm(d,aim=false,angle=0,hour=15.45,low=false){
  const ai=sceneAt(0,-9+d),g=ai.units[0];
  g.yaw=angle;life.time=hour;motion.low=+low;
  combat.aim=aim;combat.zoom=aim?1:0;motion.aim=aim?1:.5;
  let seen=Infinity;
  const time=repeat(ai,8,t=>{if(g.sees)seen=Math.min(seen,t);return g.hot});
  return {time,seen}
 }
 const results={};
 for(const [d,min,max] of [[2,.35,.65],[8,1,1.5],[14,1.5,2.2],[18,2.2,3.2],[22,3.2,7]]){
  const {time,seen}=confirm(d);results[d]=time;
  assert(seen<=.4&&time>=min&&time<=max+1e-5,'recognition '+[d,time,seen])
 }
 const rapid=confirm(18,true).time,benefit=1-rapid/results[18];
 assert(benefit>=.15-1e-5&&benefit<=.25,'aim benefit '+benefit);
 const side=confirm(8,false,PI/2).time;
 assert(side>results[8]&&side<=2);
 assert(confirm(12,false,PI/2).seen>dt);
 assert(confirm(8,false,0,15.45,true).time>results[8]);
 console.log('PASS V1-V3',fps,results,'aim',rapid,'side',side);
 for(const [hour,low] of [[23,0],[15.45,1]]){
  const ai=sceneAt(0,9),g=ai.units[0];life.time=hour;motion.low=low;
  repeat(ai,10,()=>{moveTo(g,0,-9);assert(!g.hot&&!g.sees)})
 }
 const storm=sceneAt(0,-21);life.time=17.71;motion.run=motion.move=1;
 assert(weather34().rain>.9);storm.tick(dt);assert.equal(storm.units[0].mode,'patrol');
 const cold=sceneAt(0,-14),rear=cold.units[0];
 repeat(cold,5,()=>{moveTo(rear,0,-9);assert(!rear.sees&&!rear.hot)});
 const house=farmSites[0],at=d=>[house.x+sin(house.a)*d,house.z+cos(house.a)*d];
 const wall=sceneAt(...at(4)),g=wall.units[0];let a=at(-4);moveTo(g,...a,house.a);
 repeat(wall,30,()=>{moveTo(g,...a,house.a);assert(!g.sees&&!g.hot&&!g.windup)});
 const peek=sceneAt(0,9),p=peek.units[0];
 repeat(peek,.25);const partial=p.alert;assert(partial>0&&!p.hot);
 moveTo(player,0,34);repeat(peek,.25);assert(!p.sees&&!p.windup);
 moveTo(player,0,9);repeat(peek,.25);assert(p.alert>partial);
 moveTo(player,0,34);repeat(peek,5);assert(!p.hot&&p.mode==='patrol');
 console.log('PASS rear, 30s cover, night, low profile, weather and brief exposures');
 for(const offset of [0,1]){
  const born=sceneAt(start.x,start.z,[0,1,2,3,4,5,6,7,8,9]);active=!!offset;
  repeat(born,35,()=>{assert(born.units.every(h=>h.mode==='patrol'&&!h.hot&&!h.windup))})
 }
 const orig=sceneAt(0,16);assert(repeat(orig,20,()=>orig.units[0].hot)<12);
 for(let seedN=0;seedN<10;seedN++){
  body34().seed=seedN*6323;
  const shot=sceneAt(0,19),guard=shot.units[0];
  shot.noise(0,19,36);const snap=shot.save();
  const error=Math.hypot(guard.lastX,guard.lastZ-19);
  assert(error>=3&&error<=6&&guard.source==='gun'&&!guard.sees&&!guard.hot);
  shot.restore(JSON.parse(JSON.stringify(snap)));
  moveTo(player,45,34);repeat(shot,.45);
  assert(guard.lastX===snap[0].lastX&&guard.lastZ===snap[0].lastZ);
  const sideSearch=side=>{
   const localAI=sceneAt(0,1),u=localAI.units[0];repeat(localAI,3,()=>u.hot);
   assert(u.hot);moveTo(player,side*42,32);
   const log=[],points=new Set();
   const done=repeat(localAI,23,()=>{
    assert(!u.windup&&!u.sees);
    if(u.mode==='patrol')return true;
    if(u.subtask==='scan')points.add([u.goalX,u.goalZ].join(','));
    log.push([u.x,u.z,u.lastX,u.lastZ,u.subtask]);
   });
   assert(done<=22&&points.size>0,'search failed '+[done,points.size]);
   return log
  };
  assert.deepEqual(sideSearch(1),sideSearch(-1),'AI followed silent movement');
 }
 const allies=sceneAt(0,1,[0,1,2,7]),[lead,helper,third]=allies.units;
 moveTo(helper,5,-9,PI);moveTo(third,7,-9,PI);moveTo(allies.units[7],2,-9,PI);
 for(const h of [helper,third]){h.pause=6;h.look=PI}
 const lock=repeat(allies,3,()=>lead.hot);assert(Number.isFinite(lock));
 const heard=repeat(allies,1.25,()=>helper.source==='report');
 assert(heard>=.4-1e-6&&heard<=.9+dt&&helper.mode==='search'&&!helper.hot);
 assert(!helper.sees&&!helper.windup&&third.source!=='report'&&allies.units[7].source!=='report');
 assert(Math.hypot(helper.goalX-lead.lastX,helper.goalZ-lead.lastZ)>=2);
 console.log('PASS new start, saved sound uncertainty, 10 paired searches, local help',heard)
}
const api={...context(),baseline353};
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
