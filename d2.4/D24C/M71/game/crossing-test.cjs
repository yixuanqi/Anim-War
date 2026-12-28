// node crossing-test.cjs --source | --release --file=dist/index.html
// Exercise the live trial entry, touch movement, natural clock and guard AI.
// Only the in-memory browser, WebGL renderer, random source and frame delivery
// are harness inputs. Every crossing starts a separate journey via the UI.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied&&frontTrial35,'boot: '+$('#loading span').textContent);
 let framesRun=0;
 const tick=()=>{
  game(last+1000/fps);
  framesRun++;
  assert(!isDead32()&&!life.field31.captive,'journey interrupted, z='+player.z);
 };
 const aimStick=(x,z)=>{
  const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
  const pointer={pointerId:4,clientX:60+dx*47/d,clientY:60+dz*47/d};
  if(padID===null)stick.onpointerdown(pointer);
  else stick.onpointermove(pointer)
 };
 const choose=path=>{
  assert.equal(panel,'front35');
  document.querySelector('[data-front="'+path+'"]').click();
  assert(!locked()&&player.z>=-119&&player.z<=-116);
  assert.equal(front31.ai.units.filter(e=>e.hp>0&&e.id>=6).length,4);
  assert.equal(life.hp,72);
  framesRun=0
 };
 function cross(path,waypoints){
  choose(path);
  const t=life.time,ammo=JSON.stringify(combat.rounds),visited=new Set();
  let wet=0,arch=false;
  for(const [x,z,duck=false] of waypoints){
   if(params.crouch!==duck)$('#duck').click();
   if(path==='drain'&&z===-154.5){
    stick.onpointerup();
    // Watch for the east sentry to pass towards the pines. By the time
    // we emerge from the arch he will be walking the other way.
    const east=front31.ai.units[9],limit=framesRun+fps*36;
    while(!(east.x>34.8&&east.x<35.5&&sin(east.yaw)>.85)){
     assert(framesRun<limit,'missed the eastern patrol cycle');
     tick()
    }
    assert(vision353(V(player.x,player.y+1.58,player.z),V(east.x,east.y+1.89,east.z)),'waited for an invisible guard');
   }
   const prior=framesRun;
   while(Math.hypot(player.x-x,player.z-z)>.72){
    assert(framesRun-prior<fps*38,'stalled '+path+' '+[player.x,player.z]+' -> '+[x,z]);
    aimStick(x,z);tick();
    for(const e of front31.ai.units)if(e.id>=6&&e.mode!=='patrol')visited.add(e.id);
    if(underArch35(player.x,player.z)){
     assert(params.crouch);arch=true
    }
    wet=Math.max(wet,body34().wet)
   }
  }
  stick.onpointerup();
  const rounds=front31.actors.reduce((sum,a)=>sum+a.shots,0);
  console.log('CROSSED',path,(framesRun/fps).toFixed(1)+'s',timeStr(t),timeStr(life.time),
   Math.round(life.trek)+'m','hp',life.hp,'damp',Math.round(wet),'alerted',Array.from(visited),'enemy shots',rounds,'seed',body34().seed);
  assert(player.z<=-178&&friendly35()&&known35('flag'));
  assert.equal(march35().path,path);assert(known35(path));
  assert.equal(arch,path==='drain');
  if(arch){
   assert(wet>12);
   assert.equal(life.hp,72,'the concealed exit should allow a clean crossing')
  }
  assert(life.trek>=59&&life.energy<91&&life.time>t+.31);
  assert.equal(JSON.stringify(combat.rounds),ammo);assert(!combat.lastShot)
 }
 cross('road',[[0,-180]]);
 newRun32();
 cross('west',[[-42,-131],[-38,-140],[-38,-150],[-43,-159],[-39,-169],[-16,-177],[-9,-181]]);
 newRun32();
 // Stay low around the pines east of the culvert until clear of the sentry.
 cross('drain',[[37,-143],[37,-154.5,true],[43,-159,true],[46,-164,true],[45,-169,true],[36,-175],[29,-181]]);
 newRun32();
 choose('road');
 // Stay low while watching the shift from the fork, away from the road patrol.
 if(!params.crouch)$('#duck').click();
 window.onkeydown({code:'KeyW',preventDefault(){}});
 window.onkeyup({code:'KeyW'});
 const sentry=front31.ai.units[7];
 assert(!relief35()&&sentry.z< -146);
 while(life.time<16.27&&framesRun<fps*18)tick();
 assert(relief35()&&sentry.x>8&&sentry.z> -139,'sentry did not leave the road');
 while(life.time<16.65&&framesRun<fps*36)tick();
 assert(!relief35()&&sentry.x<2&&sentry.z< -146,'sentry did not resume guard');
 console.log('PASS 16:00 relief, actual movement away from post and return')
}
let n=123;
const rng=Object.create(Math);
rng.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const api={...context(),location:{search:'?front=1'},Math:rng};
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
