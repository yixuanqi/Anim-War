'use strict';
// Run an unmodified standalone game in a clean origin. Reuse only the HUD reader
// from M8. Changes to input order here are ordinary page-level virtual events.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {session}=require('../core/harness.cjs');
const {root,digest,save}=require('../core/integrity.cjs');
async function transfer(b,dir){
 const file=process.env.GC2_ASTRA||path.resolve(root,'../../taptap-publisher/workspace/astra-trae/offline/ASTRA.html');
 const expected='901cc0abdce60f93208f81c1729f762ba'+'a6db724a0f065d4c11caa0e5805d056';
 if(!fs.existsSync(file)||digest(file)!==expected)throw Error('Missing certified ASTRA build');
 const scratch=path.join(root,'.m9-work','gc2-flight-'+Date.now());
 fs.mkdirSync(path.join(scratch,'game'),{recursive:true});
 const copy=path.join(scratch,'game/index.html');fs.copyFileSync(file,copy,fs.constants.COPYFILE_EXCL);
 const sample=require('../../adapters/astra/index.cjs').scenes(scratch)[0].sample;
 const out=[];
 fs.mkdirSync(dir);
 for(const mode of ['normal','held-pause','pause-tap','lost-key']){
  const s=await session(b,copy,null,async p=>{
   const frames=[],tape=[];
   const take=async(label,count)=>{
    for(let i=0;i<count;i++)await p.clock.fastForward(100);
    tape.push(['step',label,count]);const state=await sample(p);
    frames.push({label,...state});return state
   };
   const key=async(action,k)=>{tape.push([action,k]);await p.keyboard[action](k)};
   await take('intro',1);await key('press','Escape');await take('menu',2);await key('press','Enter');
   let initial=await take('flight',14);
   if(initial.stage!=='flight')throw Error('flight unavailable '+JSON.stringify(initial));
   if(mode==='lost-key')await p.evaluate(()=>window.addEventListener('keydown',e=>{if(e.code==='KeyW')e.stopImmediatePropagation()},true));
   await key('down','w');const burn=await take('burn',5);
   if(mode!=='held-pause'){await key('up','w');await take('coast',2)}
   await key('press','Escape');const paused=await take('paused',2);
   if(mode==='held-pause')await key('up','w');
   if(mode==='pause-tap')await key('press','w');
   const hold=await take('hold',4);
   await key('press','Escape');const resume=await take('resume',4);
   await p.screenshot({path:path.join(dir,mode+'.jpg'),type:'jpeg',quality:84});
   return {mode,frames,tape,checks:flightChecks({initial,burn,paused,hold,resume})}
  },{external:true,viewport:{width:960,height:540}});
  assert.equal(s.environment.inMemory,s.environment.source);out.push(s)
 }
 save(path.join(dir,'check.json'),out);assert.equal(digest(file),expected);
 return out.map(s=>[s.data.mode,s.data.checks.filter(c=>c.flag).map(c=>c.rule)])
}
function flightChecks({initial,burn,paused,hold,resume}){
 const distance=(a,b)=>Math.hypot(...a.position.map((v,i)=>b.position[i]-v));
 return [
  ['render', [initial,burn,paused,hold,resume].every(s=>s.rendering)],
  ['forward-responds',burn.throttle>0&&burn.tick>initial.tick&&distance(initial,burn)>0],
  ['pause-anchored',paused.paused&&hold.paused&&hold.tick===paused.tick&&distance(hold,paused)<.01],
  ['return-advances',resume.stage==='flight'&&!resume.paused&&resume.tick>hold.tick],
  ['no-latched-input',resume.throttle===0]
 ].map(([rule,ok])=>({rule,flag:!ok}))
}
module.exports={transfer,flightChecks};

