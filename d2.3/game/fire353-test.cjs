// node fire353-test.cjs --source --fps=30
// node fire353-test.cjs --release --file=../baseline352.html --baseline --fps=30
'use strict';
const {context,code}=require('./p3test.cjs');
const baseline=process.argv.includes('--baseline');
if(baseline){
 const file=process.argv.find(v=>v.startsWith('--file='))?.slice(7);
 const bytes=require('./p3-release.cjs').verify(file);
 require('node:assert/strict')(process.argv.includes('--release')&&
   require('node:crypto').createHash('sha256').update(bytes).digest('hex')===
    '2838a00ff168a1ee268b9c74d1d70dd33eea1fb503fa26f674d96c41a5ed4b37','Expected P3.5.2');
}
async function check(baseline){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 const f=front31,ai=f.ai,units=ai.units,dt=1/fps;
 let time=0;
 const step=()=>queue.shift()(time+=dt*1000);
 function at(w,x,z,yaw=0){
  Object.assign(w,{x,z,y:floorAt(x,z),yaw});
  if(w===player){hero.position.set(x,w.y,z);hero.rotation.y=player.heading=PI}
 }
 function reset(id,x,z,yaw,px,pz){
  active=true;life.hp=72;life.health=80;life.bleeding=false;life.time=f.outsideTime=15.45;
  f.grace=f.close=0;ai.restore();
  for(const g of units)if(g.id!==id){g.hp=0;g.mode='down'}
  for(const a of f.actors){a.lock=null;a.down=a.shots=a.hurt=a.fire=a.volley353=0}
  at(units[id],x,z,yaw);at(player,px,pz);
  renderField31(0)
 }
 // Keep a real guard in front of a partially exposed rabbit. If the new
 // guard does move around cover, shots from an actually clear lane are legal.
 for(const [id,x,z,yaw,px,pz,duration] of [
  [0,1,8,PI/2,6,8,16],[8,-4.7,-145.4,0,-4.7,-137.4,22]
 ]){
  reset(id,x,z,yaw,px,pz);
  const e=units[id],a=f.actors[id],eye=V(x,e.y+1.89,z);
  const clear=(from,p)=>{const ray=p.clone().sub(from);return trace3(from,ray.clone().normalize(),ray.length(),false).kind==='air'};
  assert(clear(eye,V(px,player.y+1.94,pz)),'head must be visible');
  assert(!clear(V(x,e.y+1.38,z),playerPoint31()),'chest must be covered from shoulder height');
  let first=null,response=null,illegal=0,lastShots=0;
  for(let i=0;i<fps*duration;i++){
   step();
   if(e.sees&&e.hot&&first===null)first=i;
   if(first!==null&&(e.subtask==='angle'||e.subtask==='hold')&&response===null)response=(i-first)*dt;
   if(a.shots>lastShots){
    if(Math.hypot(e.x-x,e.z-z)<.05)illegal++;
    lastShots=a.shots
   }
   if(life.hp<30)break
  }
  console.log('F1 guard',id,'shots',a.shots,'into cover',illegal,'response',response,'hp',life.hp);
  assert(first!==null,'guard did not notice head');
  if(baseline)assert(illegal>=4&&life.hp===72,'expected repeated obstructed shots on old field');
  else assert(response!==null&&response<=1&&illegal===0,'no visible reaction to blocked lane')
 }
 // Recreate the original first round from a displayed pose. Check the
 // physical intercept independently before exercising the release guard.
 const g=units[0],mate=units[1],shooter=f.actors[0];
 function primed(ally){
  reset(0,0,-1,0,0,5);
  Object.assign(g,{hot:true,sees:true,mode:'aim',alert:1,windup:.95});
  if(ally){at(mate,0,2);Object.assign(mate,{hp:80,mode:'patrol'})}
  renderField31(0);
  for(const i of [0,1])f.actors[i].actor.step(.45,{mode:i?'patrol':'aim',yaw:0});
  shooter.lock=playerPoint31()
 }
 primed(true);
 const barrel=shooter.actor.muzzle(),target=playerPoint31(),dist=target.distanceTo(V(g.x,g.y+1.38,g.z));
 const aim=target.clone();aim.x+=(.065+.009*dist)*6/dist;aim.y+=.09*sin(5);
 const line=aim.clone().sub(barrel).normalize(),end=target.clone().sub(barrel).dot(line);
 assert.equal(trace3(barrel,line,end,true).enemy?.id,mate.id,'front guard is off the firing line');
 assert.equal(trace3(barrel,line,end,false).kind,'air','unexpected scenery');
 enemyFire31(g);
 console.log('F3 aligned shooter, ally and player',shooter.shots,'shots, player hp',life.hp,'ally hp',mate.hp);
 assert.equal(mate.hp,80);
 if(baseline){
  assert.equal(life.hp,51);assert.equal(shooter.shots,1);
  console.log('PASS baseline detected repeated wall shots and firing through a teammate');return
 }
 assert.equal(life.hp,72);assert.equal(shooter.shots,0);
 for(let i=0;i<100;i++){
  primed(false);
  assert(fireLane353(g,units));
  at(mate,.005*(i-50),2);Object.assign(mate,{hp:80,mode:'patrol'});
  assert(!fireLane353(g,units));
  enemyFire31(g);
  assert.equal(shooter.shots,0);assert.equal(life.hp,72);assert.equal(mate.hp,80);
  // A short step around the wall's edge is still inside the damage
  // tolerance of the original lock. A stale hit here would cross cover.
  reset(0,1,7.35,PI/2,6,7.2);
  Object.assign(g,{hot:true,sees:true,mode:'aim',alert:1,windup:.95});
  shooter.actor.step(.45,{mode:'aim',yaw:PI/2});shooter.lock=playerPoint31();
  assert(fireLane353(g,units));
  at(player,6,7.5+i*.001);
  assert(!fireLane353(g,units));
  enemyFire31(g);
  assert.equal(life.hp,72);assert.equal(shooter.shots,0)
 }
 primed(true);step();
 assert.equal(g.windup,0);assert.equal(shooter.lock,null);
 mate.hp=0;mate.mode='down';
 let aimed=-1;
 for(let i=0;i<5*fps&&!shooter.shots;i++){
  step();if(g.windup>0&&aimed<0)aimed=i;
  if(shooter.shots)assert(aimed>=0&&(i-aimed)*dt>=1,'short windup after ally moved')
 }
 assert.equal(shooter.shots,1);assert.equal(life.hp,51,'clear shot failed to hit');
 reset(0,0,-1,0,0,5);
 for(let i=0;i<fps*5&&!shooter.lock;i++)step();
 assert(shooter.lock&&g.windup>.57);
 at(player,-.92,5);
 for(let i=0;i<fps&&!shooter.shots;i++)step();
 assert.equal(shooter.shots,1,'sidestep should be a miss, not a retarget');
 assert.equal(life.hp,72,'shot tracked the player after lock');
 // Two unobstructed guards ready on the same frame must stagger releases.
 primed(false);
 at(mate,2,-1,Math.atan2(-2,6));
 Object.assign(mate,{hp:80,hot:true,sees:true,mode:'aim',alert:1,windup:.9999});
 g.windup=.9999;
 f.actors[1].lock=playerPoint31();
 step();
 assert.equal(shooter.shots,1);
 assert.equal(f.actors[1].shots,0);
 let wait=0;
 while(wait<1&&f.actors[1].shots===0){step();wait+=dt}
 assert(wait>=.35-1e-6&&wait<1&&f.actors[1].shots===1,'invalid squad spacing '+wait);
 console.log('PASS F2/F3 100 blocked releases and 100 ally intercepts, recovery, windup and sidestep, volley gap',wait)
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')('+baseline+')')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
