// QA player. The input sequence is replayed from a fixed memory-only checkpoint each time.
// Run from the project root after build3.py. The normal release verifier
// is used so an unrecognised or stale payload cannot be tested by accident.
const [which,...actions]=process.argv.slice(2);
if(!['lane','hill'].includes(which))throw Error('Choose lane or hill, e.g. lane wait=3 c=.1 s=4');
process.argv=['node','replay.cjs','--release','--file=dist/index.html','--fps=15'];
const {context,code}=require('../../p3test.cjs');
const api={...context(),which,actions};
async function play(){
 for(let i=0;!readied&&i<160;i++){if(queue.length)queue.shift()();await new Promise(r=>setTimeout(r,2))}
 const hill=which==='hill',x=hill?12.4:1.7,z=hill?-106.3:16.55,r=hill?.1642:0;
 params.sound=false;body34().seed=353;active=true;
 Object.assign(player,{x,z,heading:r+PI,y:floorAt(x,z)});hero.position.set(x,player.y,z);
 rig.rot=rig.targetRot=r;rig.pitch=rig.targetPitch=hill?.0608:.082;combat.weapon=combat.primary=hill?2:1;
 life.time=front31.outsideTime=hill?22.55:15.45;
 front31.ai.restore();const g=front31.ai.units[hill?8:0];Object.assign(g,{x:hill?10.15:0,z:hill?-132:-1.63,yaw:0,look:0,pause:hill?6:0,way:1});g.y=floorAt(g.x,g.z);
 let t=0,lastState='';const frame=()=>{if(queue.length)queue.shift()(t+=1000/fps)};
 frame();if(hill){setAim(true);for(let i=0;i<12;i++)frame()}
 const display=(selector)=>$(selector).hidden?'':$(selector).textContent;
 function ui(force=false){
  const state=[$('#alert31').hidden?'':$('#state31').textContent,$('#alert31').hidden?'':$('#tip31').textContent, display('#cover353'),display('#impact31'),display('#wound31'),combat.glass?display('#scopeHint33'):'',params.crouch?'C':'',life.hp.toFixed(0)+' HP',combat.rounds[combat.weapon][0]+' rounds',life.field31.captive?'Captured':'',isDead32()?'End':''].filter(Boolean).join(' / ');
  if(force||state!==lastState)console.log((t/1000).toFixed(1)+'s',state);lastState=state
 }
 ui();
 const codeFor=s=>s.length===1?(isNaN(+s)?'Key':'Digit')+s.toUpperCase():s;
 for(const item of actions){
  let [buttons,n='.2']=item.split('=');
  const codes=buttons==='wait'?[]:buttons.split('+').map(codeFor);
  for(const code of codes)window.onkeydown({code,preventDefault(){}});
  for(let i=0;i<Math.max(1,Math.round(Math.min(45,+n)*fps));i++){frame();ui()}
  for(const code of codes)window.onkeyup({code});
 }
}
Function(...Object.keys(api),code+'\nreturn ('+play.toString()+')()')(...Object.values(api)).catch(e=>{console.error(e);process.exitCode=1});
