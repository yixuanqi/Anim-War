// node wardens-test.cjs --source [--fps=60] | --release --file=dist/index.html
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,'game did not start');
 const ai=front31.ai,guards=ai.units.filter(isWarden35),[post,rover]=guards;
 const here=(e,x,z)=>Math.hypot(e.x-YARD32.x-x,e.z-YARD32.z-z);
 const place=(x,z)=>{
  const p=yardPoint32(x,z);
  Object.assign(player,p,{y:floorAt(p.x,p.z)})
 };
 const tick=(s,each=()=>{})=>{
  for(let i=0;i<Math.ceil(fps*s);i++){ai.tick(1/fps);each()}
 };
 const old=ai.save().slice(0,4);
 old[1].hp=32;
 ai.restore(old);
 assert.equal(ai.units.length,10);
 assert.equal(guards.length,2);
 assert.equal(ai.units[1].hp,32);
 assert(here(post,6,-6)<.01&&here(rover,-11,-3)<.01);
 Object.assign(rover,{hp:0,mode:'down'});
 Object.assign(post,{hp:42,x:post.x+2});
 ai.resetWardens();
 assert.equal(rover.hp,0);
 assert.equal(post.hp,42);
 assert(here(post,6,-6)<.01);
 assert.equal(ai.units[1].hp,32);
 console.log('PASS four-patrol migration, sentry reset preserves wounds and casualties');

 ai.restore();life.time=13;
 life.field31.captive={phase:'barn',armed:false};
 place(-8,9);Object.assign(motion,{move:1,run:1,low:0});
 const visited=new Set();
 tick(80,()=>{
  assert(here(post,6,-6)<.05&&!post.sees&&!rover.sees);
  assert(!post.hot&&!rover.hot&&!post.windup&&!rover.windup);
  visited.add(rover.way)
 });
 assert.equal(visited.size,6,'patrol failed to complete its circuit');
 ai.resetWardens();
 ai.noise(player.x,player.z,25);
 assert(guards.every(e=>e.mode==='search'&&!e.sees&&!e.hot));
 tick(2);
 assert(guards.every(e=>!e.sees&&!e.hot),'heard the captive through a solid wall and acquired a target');
 console.log('PASS stationary sentry, patrol circuit, barn privacy and audible search');

 ai.resetWardens();
 life.field31.captive.phase='yard';
 place(-.5,7.5);Object.assign(motion,{move:0,run:0,low:1});
 const sound=yardPoint32(-12,-9);
 ai.distract(sound.x,sound.z);
 tick(1);
 ai.restore(JSON.parse(JSON.stringify(ai.save())));
 assert(guards.every(e=>e.lure&&e.mode==='search'));
 ai.noise(player.x,player.z,16);
 const linger=[0,0];
 // Crouch past the south side of the crates and out through the main gate.
 let t=0;
 tick(42,()=>{
  t+=1/fps;
  const length=.79*t;
  motion.move=+(length<22.5);
  place(-.5+clamp(length-2,0,20.5),7.5+Math.min(2,length));
  const [u,v]=displace(player.x,player.z);
  assert(Math.hypot(player.x-u,player.z-v)<.001,'exit path blocked');
  guards.forEach((e,i)=>{
   assert(!e.hot,'diverted guard caught quiet prisoner at gate');
   if(e.lure&&here(e,-12,-9)<1.8)linger[i]+=1/fps
  })
 });
 assert(linger.every(s=>s>=10&&s<15),'invalid inspection duration '+linger);
 assert(here(post,6,-6)<.3&&guards.every(e=>!e.lure&&e.mode==='patrol'));
 console.log('PASS saved distraction, quiet gate exit, timed inspection and return');

 // The stacked crates at (6,5) cover the head as well as the body.
 Object.assign(motion,{move:0,run:0,low:0});
 Object.assign(post,yardPoint32(6,1),{yaw:0});
 place(6,9);ai.tick(1/fps);
 assert(!post.sees,'wardens can see through stacked crates');
 ai.resetWardens();
 ai.distract(sound.x,sound.z);
 place(4,-4);ai.tick(1/fps);
 assert(post.sees&&!post.lure,'distraction prevented nearby detection');
 console.log('PASS line of sight blocked by crates and close detection during diversion');

 const fire=enemyFire31;
 let shots=0;
 enemyFire31=()=>{shots++};
 try{
  ai.resetWardens();
  place(-1,1);Object.assign(motion,{move:0,run:0,low:1});
  tick(.4);assert(!post.sees,'crouching failed to shorten the sightline');
  motion.low=0;
  tick(.5);assert(post.sees&&!post.hot,'should react before giving chase');
  tick(6);assert(post.hot&&post.mode==='chase'&&here(post,-1,1)<1.6);
  assert(!shots&&!post.windup,'fired on an unarmed prisoner');
  life.field31.captive.armed=true;
  tick(2);assert(shots>0,'did not engage after prisoner rearmed');
  place(25,10);tick(.5);
  assert(guards.every(e=>!e.sees&&!e.hot&&e.mode==='patrol'),'wardens chased into village');
  life.field31.captive=null;
  ai.restore();shots=0;
  Object.assign(player,{x:0,z:-3,y:floorAt(0,-3)});
  life.hp=26;life.field31.refused=false;
  tick(5);
  assert(ai.units[0].hot&&ai.units[0].mode==='chase'&&!shots,'guard fired during capture opportunity');
  life.field31.refused=true;tick(1.5);assert(shots>0,'guard did not resume fire');
  console.log('PASS quiet approach, unarmed pursuit, rearmed combat, perimeter and mercy window')
 }finally{enemyFire31=fire}
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
