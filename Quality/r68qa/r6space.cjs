'use strict';
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{bind,folder,create}=require('./r6.cjs'),fs=require('fs'),{fileSha}=require('../../GameChecker/core/model.cjs'),assert=require('assert/strict');
const [target,hash,id,pick]=process.argv.slice(2);
const {PI}=Math;
const fixtures=[
 ['C10-wreck',[6.42,34,PI+.15]],['C10-board',[16,-30.95,PI]],['C10-desk',[19.82338,.01389,3.29159,2]],['C10-tree',[-9.4,12,2.62]],
 ['C11-window',[-23.35,0,PI/2]],['C11-church',[5.12,-78.6,0]],['C11-wheel',[0,2.6,0,2]],['C11-scale',[19.05,2.2,PI/2,2]],
 ['C11-ford',[-44,-46,PI,1,'ford']],['C11-bend',[-49,-39.1,PI,2,'ford']],['C11-unseen',[73,-62,1.87]],
 ['C11-corner',[-23.32,3.32,PI/2]],['C11-rail',[67.2,-44,PI,0,'stone']]
];
// Separate, explicitly requested replay of the first free-play obstruction.
// Do not change the registered thirteen cases or their order.
if(pick==='orchard')fixtures.push(['C10-orchard',[36.66662588622973,21.46499419627561,3.1622593202564597]]);
const b=create(folder(id),target,bind(target,hash),{fixtures,pick,viewport:[1280,720]}),entry=d.prepare(target);
const setup=`
window.r6site=(a)=>{
 const w=freshSX(),p=w.player,[x,z,view,stance=0,layer='land']=a;
 Object.assign(p,{x,z,view,yaw:view,stance,crouch:+(stance===1),prone:+(stance===2),layer});
 if(z<-60)w.river.side='north';
 const overlap=bodyBlockedSX(p,x,z);
 if(overlap)return {invalid:overlap.id||true};
 beginSX(w);return {x,z,view,layer}
};
`;
fs.writeFileSync(entry.file,fs.readFileSync(entry.file,'utf8').replace('window.r6Read=rx;',()=>setup+'window.r6Read=rx;'));
b.manifest.fixture=fileSha(entry.file);b.manifest.test=fileSha(__filename);
async function run(browser){
 for(const [name,site] of fixtures.filter(([key])=>!pick||new RegExp(pick).test(key))){
  const s=await d.open(browser,entry,'story',[1280,720]);
  try{
   const placement=await s.page.evaluate(a=>r6site(a),site);
   if(placement.invalid){console.log('INVALID',name,placement.invalid);(b.manifest.invalid??=[]).push({name,placement});process.exitCode=2;continue}
   await s.wait(320);
   const start=await s.page.evaluate(()=>r6Read.n),marks={};
   const snap=async n=>{marks[n]=await s.page.evaluate(()=>r6Read.n);await s.snap(b.f(name+'-'+n+'.jpg'))};
   const turn=async(n,x,y=0)=>{for(let i=0;i<n;i++){
    await s.inner.evaluate(([movementX,movementY])=>{if(!document.pointerLockElement)throw Error('lock');document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY,bubbles:true}))},[x,y]);await s.wait(16)
   }};
   const hold=async(k,ms)=>{await s.key.down(k);await s.wait(ms);await s.key.up(k)};
   await snap('initial');
   const orbit=name.startsWith('C10');
   if(orbit){await turn(88,8);await snap('forward');await s.wait(1536);await turn(88,-8);await s.wait(1536);await snap('reverse')}
   else{await turn(42,14);await snap('sweep');await s.wait(1536);await turn(42,-14);await s.wait(1536)}
   if(name.includes('tree')){
    await turn(32,8);await turn(15,5,-5);await snap('canopy');await turn(15,-5,5);await turn(8,8);await turn(8,-8)
   }
   await hold('a',352);await hold('d',688);await hold('s',464);await s.wait(1536);
   await s.mouse.down({button:'right'});await s.wait(304);await snap('aim');await s.key.press('Space');await s.wait(192);
   await s.mouse.up({button:'right'});await s.wait(1536);await snap('end');
   const raw=await s.read();assert.deepEqual(s.errors,[]);
   raw.frames=raw.frames.filter(f=>f.i>=start);raw.events=raw.events.filter(e=>e.frame>start);raw.ticks=raw.ticks.filter(t=>t.t>=raw.frames[0].t);
   if(raw.frames.at(-1).t-raw.frames[0].t<7600)(b.manifest.short??=[]).push(name);
   const out=b.save(name,raw,{},{site,marks});
   if(Object.keys(out.fail).some(k=>!k.startsWith('G5')))process.exitCode=1
  }finally{await s.ctx.close()}
 }
 b.finish()
}
d.launch().then(async browser=>{try{await run(browser)}finally{await browser.close()}})
