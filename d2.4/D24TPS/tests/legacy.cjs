// Additional isolation test alongside the archived 33-clip sampler.
const {read}=require('./rig.cjs');
const gameRequire=require('node:module').createRequire(require('node:path').resolve(__dirname,'../game/animation-test.cjs'));
const body=read('game/animation-test.cjs');
const switchTest=`
 let switches=0;
 for(let outfit=0;outfit<4;outfit++){
  changeLook(outfit);
  const signature=c=>{
   sampleClip351(c,0);
   const state=originalCheck(c,0,null);
   assert.deepEqual(state.issues,[],c.id+' entry');
   return [...state.hands,...state.elbows,...state.ankles,head.position,torso.position].flatMap(v=>v.toArray().map(n=>Math.round(n*1e5)))
  };
  const ref=clips351.map(signature);
  for(const a of clips351)for(const [i,b] of clips351.entries()){
   sampleClip351(a,a.group===4?3:Math.floor(a.frames/2));
   assert.deepEqual(signature(b),ref[i],a.id+' -> '+b.id);
   switches++
  }
 }
 assert.equal(switches,4356); console.log('PASS entry poses',switches);
}
`;
const anchor='// Record every frame the UI';
if(!body.includes(anchor))throw Error('studio sampler changed');
try{Function('require',body.slice(0,body.indexOf(anchor))+'const originalCheck=checkRig351;\n'+switchTest+body.slice(body.lastIndexOf('Function(...Object.keys(api)')))(gameRequire)}catch(e){console.error(e.stack.slice(0,650));process.exitCode=1}
