// Integrated patrol tests. Use the same saved guards, terrain and lifecycle
// as the game. Tick the field directly for long waits without drawing a HUD.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let n=0;n<160&&!readied;n++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 const dt=1/fps,f=front31,ai=f.ai,[g]=ai.units,a=f.actors[0];
 const place=(v,x,z,yaw=0)=>Object.assign(v,{x,z,yaw,y:floorAt(x,z)});
 function idle(name){
  assert.equal(player.z,27);assert.equal(player.x,0);
  const hp=life.hp;
  for(const on of [false,true]){
   active=on;
   for(let i=0;i<fps*35;i++){
    tickField31(dt);
    assert(ai.units.every(e=>e.hp===0||e.mode==='patrol'&&!e.sees&&!e.hot),'unsafe '+name)
   }
   assert.equal(life.hp,hp);assert(!f.actors.some(o=>o.shots))
  }
 }
 idle('start');
 place(player,0,16);$('#restart').click();idle('return');
 newRun32();idle('restart');
 console.log('PASS V6 start, return, fresh journey, before/after controls');
 // Migrate a pre-353 save which was one frame away from firing.
 place(player,0,-3);
 life.field31.guards=ai.units.map((e,i)=>i?{x:e.x,z:e.z,hp:0}:
   {x:0,z:-9,hp:80,yaw:0,windup:.9999,alert:1,mode:'aim',hot:true,lastX:0,lastZ:-3});
 a.lock=V(0,3,12);loadField31();
 assert.equal(a.lock,null);assert(!g.windup&&!g.sees&&g.hot);
 tickField31(dt);assert(!a.shots&&!a.lock&&g.windup<.2);
 const before=JSON.stringify(ai.save());
 panel='bag';
 for(let i=0;i<fps*3;i++)tickField31(dt);
 assert.equal(JSON.stringify(ai.save()),before);
 panel=null;moveAway();
 tickField31(dt);
 assert(!g.sees&&!g.windup&&!a.lock&&!a.shots&&g.mode==='search');
 console.log('PASS R3 no first-frame shot on load, no active clock in inventory');
 function moveAway(){place(player,55,39);motion.move=motion.low=motion.run=0}
 function isolated(x,z,yaw=0){
  life.time=15.45;
  ai.restore();
  for(const u of ai.units)if(u.id){u.hp=0;u.mode='down'}
  place(g,x,z,yaw)
 }
 function recognition(hour){
  isolated(0,-9);place(player,0,-1);life.time=hour;
  for(let i=1;i<=fps*4;i++){ai.tick(dt);if(g.hot)return i*dt}
  return Infinity
 }
 const times=[15.45,17.71,7.65].map(recognition);
 assert(times.every(Number.isFinite)&&times.slice(1).every(v=>v>times[0]),'bad weather '+times);
 isolated(-12,-16);place(player,-12,2);assert(inPlot(player.x,player.z));motion.low=1;
 for(let i=0;i<10*fps;i++){ai.tick(dt);assert(!g.sees&&!g.hot);place(g,-12,-16)}
 moveAway();
 isolated(0,-9);
 ai.noise(56,36,19,null,V(1,2,-8));
 assert(g.source==='impact'&&!g.sees&&!g.hot&&Math.hypot(g.lastX-1,g.lastZ+8)<.36);
 console.log('PASS V4 clear/storm/mist seconds',times,'wheat and impact-only clue');
 // Check natural search decisions in the village, at a bridge, a dead end
 // and on the northern sandbags. Sweep ten uncertainty offsets per site.
 let maxIdle=0,maxJump=0;
 const cases=[[0,7,-38,7,-54],[1,12,4,15,-5],[8,8,-121,8,-131],[9,37,-158,37,-145]];
 for(let n=0;n<10;n++)for(const [id,x,z,tx,tz] of cases){
  const msg=[n,id,tx,tz].join('/');
  body34().seed=n*6323;moveAway();
  // Keep the northern patrol active while the rabbit is silently out of range.
  if(id>=6)place(player,-48,-104);
  life.time=15.45;ai.restore();
  for(const u of ai.units)if(u.id!==id){u.hp=0;u.mode='down'}
  const e=ai.units[id];
  place(e,...displace(x,z));
  ai.noise(tx,tz,36);
  assert(e.mode==='search'&&!e.hot,msg);
  let still=0,elapsed=0,advanced=0;
  for(;elapsed<fps*22&&e.mode==='search';elapsed++){
   const {x,z,yaw}=e;
   ai.tick(dt);
   const s=Math.hypot(x-e.x,z-e.z);
   maxJump=Math.max(maxJump,s);advanced+=s;
   assert(s<=dt*2.1+.001,'jump '+[s,msg]);
   assert(!underArch35(e.x,e.z),'entered culvert '+msg);
   assert(Math.abs(e.z-river(e.x))>=4.749||ford(e.x),'fell into river '+msg);
   assert(!e.sees&&!e.windup&&!e.hot,'saw hidden player '+msg);
   still=s<.01*dt&&Math.abs(vAngle(yaw-e.yaw))<.01*dt&&!e.dwell?still+dt:0;
   maxIdle=Math.max(maxIdle,still);
   assert(still<=1.5,'stuck '+msg)
  }
  assert(e.mode==='patrol'&&advanced>.5,'no return or travel '+msg);
  if(!id)assert(e.z<river(e.x)-5,'did not cross bridge '+msg)
 }
 console.log('PASS S2 40 searches, max idle',maxIdle,'max step',maxJump);
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
