const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{create,bind,folder}=require('./r6.cjs'),{fileSha}=require('../../GameChecker/core/model.cjs'),fs=require('fs'),assert=require('assert/strict');
const [target,hash,id,mode='all']=process.argv.slice(2),b=create(folder(id),target,bind(target,hash),{mode,source:'fixed open ground, virtual input'});
const entry=d.prepare(target);
const inject=`
window.fixture6=(pose,x,z,view=Math.PI,layer='land')=>{
 const w=freshSX(),p=w.player;
 Object.assign(p,{x,z,stance:pose,view,yaw:view,crouch:+(pose===1),prone:+(pose===2),layer});
 if(bodyBlockedSX(p,x,z))throw Error('invalid initial pose');
 beginSX(w);
 return [floorAtSX(p),view]
}
`;
fs.writeFileSync(entry.file,fs.readFileSync(entry.file,'utf8').replace('window.r6Read=rx;',()=>inject+';window.r6Read=rx;'));
b.manifest.fixture=fileSha(entry.file);b.manifest.moves=fileSha(__filename);
async function run(browser){
 const s=await d.open(browser,entry,'story',[1280,720]);
 const zero=()=>s.inner.evaluate(()=>r6Read.n);
 const grab=async start=>s.inner.evaluate(start=>{const {frames,events,shots,ticks}=r6Read,rows=frames.filter(f=>f.i>=start);return {frames:rows,events:events.filter(e=>e.frame>start),shots:shots.filter(v=>v.frame>start),ticks:ticks.filter(t=>t.t>=rows[0].t)}},start);
 const fix=async (p,x=-32,z=34,view=Math.PI)=>{await s.inner.evaluate(v=>fixture6(...v),[p,x,z,view]);await s.wait(304);return zero()};
 const turn=async(v,n)=>{for(let k=0;k<n;k++){await s.inner.evaluate(dx=>{if(!document.pointerLockElement)throw Error('no virtual lock');document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,bubbles:true}))},Math.round(v*(k+1)/n)-Math.round(v*k/n));await s.wait(16)}};
 for(const pose of [0,1,2]){
  let i=await fix(pose),name='C06-orbit-'+pose;
  for(let k=0;k<4;k++){
   await s.snap(b.f(name+'-'+k+'.jpg'));await turn(349,44)
  }
  await s.wait(1536);let raw=await grab(i);
  assert.ok(raw.events.filter(e=>e.type==='look').length===176);
  b.save(name,raw,{pure:true,open:true});
  const ops=[];
  for(let k=0;k<4;k++){
   const yaw=Math.PI+k*Math.PI/2;let start=await fix(pose,-32,34,yaw);
   for(const [keys,q] of [['w',0],['s',Math.PI],['a',Math.PI/2],['d',-Math.PI/2],['wa',Math.PI/4],['sd',-3*Math.PI/4]]){
    const at=await zero();
    for(const key of keys)await s.key.down(key);await s.wait(208);
    for(const key of keys)await s.key.up(key);
    const sub=await grab(at),a=sub.frames[0],z=sub.frames.at(-1);
    const angle=Math.atan2(z.x-a.x,z.z-a.z)-yaw-q,err=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))*180/Math.PI;
    ops.push({k,keys,i:at,err,dist:Math.hypot(z.x-a.x,z.z-a.z),turn:z.body,model:z.model});
    if(keys==='s'||keys==='d')await s.wait(144)
   }
   await s.wait(320);b.save('C06-move-'+pose+'-'+k,await grab(start),{open:true},{ops:ops.filter(a=>a.k===k)})
  }
  const bad=ops.filter(e=>e.err>3||e.dist<.01);console.log('move',pose,bad.length,bad[0]);if(bad.length)process.exitCode=1
 }
 assert.deepEqual(s.errors,[]);await s.ctx.close();b.finish()
}
d.launch().then(async browser=>{try{await run(browser)}finally{await browser.close()}})
