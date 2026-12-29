'use strict';
// Continuous rotation, reverse through the branch cut, fine corrections
// and an abrupt stop. Realistic held controls and synthetic intervals.
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{create,bind,folder}=require('./r6.cjs');
const fs=require('fs'),assert=require('assert/strict'),{fileSha}=require('../../GameChecker/core/model.cjs');
const [target,hash,id]=process.argv.slice(2),entry=d.prepare(target);
const b=create(folder(id),target,bind(target,hash),{test:fileSha(__filename),site:[-32,34],viewport:[1280,720]});
const setup=()=>{window.placeOrbit=pose=>{
 const w=freshSX(),p=w.player;
 Object.assign(p,{x:-32,z:34,stance:pose,view:Math.PI,yaw:Math.PI,crouch:+(pose===1),prone:+(pose===2)});
 if(bodyBlockedSX(p,p.x,p.z))throw Error('invalid pose');
 beginSX(w)
}};
fs.writeFileSync(entry.file,fs.readFileSync(entry.file,'utf8').replace('window.r6Read=rx;',()=> '('+setup.toString()+')();window.r6Read=rx;'));
b.manifest.fixture=fileSha(entry.file);
async function main(browser){
 for(let pose=0;pose<3;pose++){
  const s=await d.open(browser,entry,'story',[1280,720]);
  try{
   const id='C06-long-'+pose;
   await s.page.evaluate(x=>placeOrbit(x),pose);await s.wait(320);
   const mark=()=>s.page.evaluate(()=>r6Read.n),start=await mark(),marks={};
   const pan=async(n,total,ms)=>{
    for(let i=0;i<n;i++){
     await s.page.evaluate(dx=>document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,bubbles:true})),Math.round(total*(i+1)/n)-Math.round(total*i/n));
     await s.wait(ms)
    }
   };
   await pan(350,-2793,16);marks.double=await mark();await s.snap(b.f(id+'-double.jpg'));
   await pan(176,1396,16);marks.back=await mark();
   for(let i=0;i<5;i++){await pan(9,9,32);await pan(9,-9,32)}
   await pan(27,216,16);marks.stop=await mark();await s.snap(b.f(id+'-stop.jpg'));await s.wait(2112);marks.end=await mark();
   const raw=await s.read();assert.deepEqual(s.errors,[]);raw.frames=raw.frames.filter(v=>v.i>=start);
   const v=b.save(id,raw,{open:true,pure:true},{marks});
   const arc=JSON.parse(fs.readFileSync(b.f(id+'-metrics.json'))).find(f=>f.i===marks.double).cumulative;
   console.log('double',pose,arc);
   if(Math.abs(arc-720)>.5||Object.keys(v.fail).some(k=>!k.startsWith('G5')))process.exitCode=1
  }finally{await s.ctx.close()}
 }
 b.finish()
}
d.launch().then(async browser=>{try{await main(browser)}finally{await browser.close()}})
