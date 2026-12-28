// New journey, live enemies, travel from the wheat field to the roll call.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied&&!practice35(),'boot: '+$('#loading span').textContent);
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
 assert.equal(player.z,27);assert.equal(player.x,0);
 const points=[[1,6],[-4,-10],[-17,-13],[-24,-17],[-28,-33],[-29,-40],[-29,-51],[-31,-62],[-20,-70],[-20,-81],[-16,-91],[-14,-103],[-15,-108],[-32,-117],[-42,-131],[-38,-140],[-38,-150],[-43,-159],[-39,-169],[-16,-177],[-9,-181],[0,-185],[0,-189]];
 for(let [x,z,duck=false] of points){
  if(params.crouch!==duck)$('#duck').click();
  let prev=Infinity,n=0;
  while(Math.hypot(player.x-x,player.z-z)>.72){
   const d=Math.hypot(player.x-x,player.z-z);
   n=d+.004>prev?n+1:0;prev=d;
   if(n>fps*1.2){throw Error('stalled '+[player.x,player.z]+' -> '+[x,z]+' panel '+panel)}
   aimStick(x,z);tick();
  }
 }
 stick.onpointerup();
 assert(friendly35());assert(contact35()?.kind==='salute35');
 window.onkeydown({code:'KeyE',preventDefault(){}});
 window.onkeyup({code:'KeyE'});
 assert(ending32?.won&&panel==='cinema35');
 for(let j=0;j<fps*24;j++)game(last+(j+1)*1000/fps);
 assert.equal(panel,'album35');
 assert.equal(ending32.bridge,'westBridge');
 assert.equal(ending32.path,'west');
 assert(ending32.steps>220&&ending32.trail.length>80);
 assert.equal(ending32.down,0);
 console.log('PASS',ending32.bridge,ending32.path,ending32.steps,ending32.captures,panel);
}
let n=123;
const rng=Object.create(Math);
rng.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const api={...context(),location:{search:''},Math:rng};
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
