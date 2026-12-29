'use strict';
// G6/G7 diagnostic copy only. The browser's virtual timer drives the original
// rAF callback at specified, independently scheduled intervals. Each callback
// submits a real draw. None of the sample rates below are hardware FPS.
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{create,bind,folder}=require('./r6.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs'),{deg,stats}=require('../../GameChecker/adapters/animwar-r68/check.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const [target,hash,id,snapshot,repeat='1']=process.argv.slice(2);
assert.ok(['D24R','D24R6'].includes(target));
const view=path.resolve(snapshot||path.join(d.root,target==='D24R6'?'D24R68':target,'dist/river.html'));
if(!snapshot||target==='D24R')bind(target,hash);
assert.equal(fileSha(view),hash);
assert.equal(require('../../GameChecker/portable/check.cjs').frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const tmp=fs.mkdtempSync(path.join(d.root,'.m9-work','r6-rate-')),file=path.join(tmp,'diagnostic.html');
const pulse=[-24,-24,-24,-24,-24,18,18,18,18,18,18,18].map((dx,k)=>({at:k*70+2,dx,dy:k%2?6:-6}));
const b=create(folder(id),target,hash,{repeat:+repeat,source:'C06/C07/C09 G6/G7, diagnostic copy, synthetic clock, real renders',pulse,profiles:[30,60,120,[16,16,50,16]],walkway:[-7.2,-60.84,Math.PI/2],distantPoint:[41,6,-71],exposed:[-14,-12.15,Math.PI/2]});
function install(){
 const original=requestAnimationFrame;
 let queued;
 window.requestAnimationFrame=(callback)=>{
  if(callback!==frameSX)return original.call(window,callback);
  if(queued)throw Error('duplicate frame');
  queued=callback;return -1
 };
 window.r6Pump=()=>{
  const step=queued;queued=null;
  if(!step)throw Error('missing rAF');
  const i=rx.n;step(performance.now());
  if(rx.n!==i+1)throw Error('missing displayed frame')
 };
 window.r6Fresh=(walk)=>{
  const w=freshSX(),p=w.player;
  const view=walk?Math.PI/2:Math.PI;
  const north=walk==='north';
  Object.assign(p,{x:north?-7.2:walk?-14:-32,z:north?-60.84:walk?-12.15:34,view,yaw:view,pitch:.1,stance:0,crouch:0,prone:0});
  if(north)w.river.side='north';
  if(bodyBlockedSX(p,p.x,p.z))throw Error('blocked fixture');
  if(walk)for(let x=p.x-6;x<=p.x+31;x+=.05)if(Math.abs(heightSX(x,p.z))>1e-8)throw Error('not flat');
  beginSX(w)
 };
 window.r6Look=([movementX,movementY])=>{
  if(!document.pointerLockElement)throw Error('virtual lock missing');
  document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY,bubbles:true}))
 }
}
const source=d.diagnostic(fs.readFileSync(view,'utf8')),seam='/* SX QA SEAM */';
assert.equal(source.split(seam).length,2);
fs.writeFileSync(file,source.replace(seam,()=> '('+install.toString()+')();'));
b.manifest.fixture=fileSha(file);b.manifest.rates=fileSha(__filename);
const entry={file,original:view},summary=[],errors=[];
function check(label,condition,detail){if(!condition)errors.push({label,detail})}
function interpret(name,raw,opt,extra){
 const t=raw.frames.map(f=>f.t),durationMs=t.at(-1)-t[0];
 const sampleHz=(t.length-1)*1000/durationMs;
 const result=b.save(name,raw,opt,{...extra,sampleHz,durationMs});
 const row={name,sampleHz,durationMs,frames:t.length,final:raw.frames.at(-1).yaw,responseMs:result.stats.response,
  angularError:result.stats.error.max,hard:Object.keys(result.fail).filter(k=>!/^G[57]/.test(k)),...extra};
 summary.push(row);return row
}
async function attach(browser,viewport=[1280,720],config){
 const s=await d.open(browser,entry,'story',viewport,false,config);
 const advance=async ms=>{if(ms>0)await s.wait(ms);await s.inner.evaluate(()=>r6Pump())};
 const frame=()=>s.inner.evaluate(()=>r6Read.n);
 const fixture=async walk=>{await s.inner.evaluate(v=>r6Fresh(v),walk);await advance(16);await advance(16);return frame()};
 async function grab(first){
  return s.inner.evaluate(first=>{
   const {frames,events,shots,ticks}=r6Read,rows=frames.filter(f=>f.i>=first);
   return {frames:rows,events:events.filter(e=>e.frame>first),ticks:ticks.filter(t=>t.t>=rows[0].t),shots:shots.filter(o=>o.frame>=first)}
  },first)
 }
 async function series(rate,duration,packets=[],take){
  let t=0,f=0;
  const work=packets.slice();
  while(t<duration){
   const next=rate==='jitter'?t+[16,16,50,16][f++%4]:Math.round(1000*(++f)/rate);
   while(work.length&&work[0].at<=next){
    const {at,dx,dy}=work.shift();
    if(at>t)await s.wait(at-t);
    await s.inner.evaluate(v=>r6Look(v),[dx,dy]);t=at
   }
   await advance(next-t);t=next;
   if(take)await take(f,t)
  }
 }
 const close=async()=>{assert.deepEqual(s.errors,[]);await s.ctx.close()};
 return {...s,advance,fixture,frame,grab,series,close}
}
async function input(s,rate,name,config={},equal=false,picture=false){
 const first=await s.fixture(false);
 const events=pulse.map(e=>({...e,dx:e.dx/(equal?config.look:1),dy:e.dy/(equal?config.look:1)}));
 await s.series(rate,2400,events);
 if(picture)await s.snap(b.f(name+'.jpg'));
 const raw=await s.grab(first);
 const received=raw.events.filter(e=>e.type==='look'),start=raw.frames[0].t;
 check(name+' packet equality',received.length===events.length&&received.every((e,i)=>e.t-start===events[i].at&&e.dx===events[i].dx&&e.dy===events[i].dy),received);
 const reactions=received.map(e=>{
  const f=raw.frames.find(v=>v.t>=e.t&&v.i>=e.frame);
  const previous=raw.frames[raw.frames.indexOf(f)-1];
  const latency=f.t-e.t;
  const error=Math.abs(deg(f.yaw-previous.yaw+e.dx*.0045*(config.look||1)*(config.x||1)));
  const pitch=Math.abs(deg(f.dip-previous.dip-e.dy*.0045*(config.look||1)*(config.y||1)*(config.invert?-1:1)));
  return {t:e.t,first:f.i,ms:latency,error,pitch,applied:f.i===previous.i+1&&previous.t<=e.t&&error<=.5&&pitch<=.5}
 });
 check(name+' first frame',reactions.every(o=>o.applied),reactions.find(o=>!o.applied));
 const row=interpret(name,raw,{pure:true,open:true,...config},{rate,equal,reactions,viewport:raw.frames[0].canvas.slice(2)});
 return row.final
}
function span(a){return Math.max(...a)-Math.min(...a)}
function amplitude(seq,seconds,period){
 const avg=seq.reduce((u,v)=>u+v,0)/seq.length;
 const harmonic=fn=>seq.reduce((u,v,i)=>u+(v-avg)*fn(seconds[i]*Math.PI*2/period),0)*2/seq.length;
 return Math.hypot(harmonic(Math.sin),harmonic(Math.cos))
}
async function flat(s,run,label,exposed=false){
 const name='C06-'+(exposed?'exposed-':'flat-')+label;
 const initial=await s.fixture(exposed?'south':'north');
 await s.key.down('w');if(run)await s.key.down('Shift');
 await s.series(60,600);
 const first=await s.frame();
 await s.snap(b.f(name+'-start.jpg'));
 await s.series(60,5000);
 const raw=await s.grab(first);
 await s.snap(b.f(name+'-finish.jpg'));
 await s.key.up('w');if(run)await s.key.up('Shift');
 await s.series(60,320);
 const all=await s.grab(initial);
 interpret(name+'-full',all,{open:true},{initial,first});
 const base=raw.frames[0],speed=run?5.34:2.88;
 const c=Math.cos(.1),v=Math.sin(.1);
 const values=raw.frames.map(f=>{
  // Independently known: level region y=0, stable speed, +X, pitch .1.
  // Project a fixed distant reference above the poplar or the north pine.
  const seconds=(f.t-base.t)/1000,[X,Y,Z]=exposed?[48,6,-18]:[41,6,-71];
  const p=[X-f.pos[0],Y-f.pos[1],Z-f.pos[2]],m=f.matrix,w=f.canvas[2],h=f.canvas[3];
  const dot=i=>p.reduce((n,t,j)=>n+t*m[i+j],0);
  const u=w*(1+f.proj[0]*dot(0)/-dot(8)-f.proj[8])/2;
  const y=h*(1-f.proj[5]*dot(4)/-dot(8)+f.proj[9])/2;
  const x=X-base.pos[0]-speed*seconds,dy=Y-base.pos[1],z=Z-base.pos[2];
  const scale=h*.5/Math.tan(base.fov*Math.PI/360)/(x*c-dy*v);
  return {i:f.i,seconds,floor:f.floor,arm:f.dist,noise:f.noise,
   residualMm:1000*(f.pos[1]-base.pos[1]),heightErrorMm:1000*(f.pos[1]-1.89-5.2*v),
   refErrorX:u-(w/2+z*scale),refErrorY:y-(h/2-(x*v+dy*c)*scale)}
 });
 const period=run?.32:.50,times=values.map(v=>v.seconds),key=k=>values.map(v=>v[k]);
 const delta=raw.frames.at(-1).x-base.x;
 const info={speed,delta,period,extremaMm:span(key('residualMm')),refPx:[span(key('refErrorX')),span(key('refErrorY'))],
  harmonicMm:amplitude(key('residualMm'),times,period),harmonicPx:amplitude(key('refErrorY'),times,period),
  floor:span(key('floor')),contacts:[...new Set(raw.frames.map(f=>f.source).filter(Boolean))]};
 info.stable=times.at(-1)>=5&&info.floor<1e-8&&info.contacts.length===0&&Math.abs(delta-speed*5)<.001&&
   raw.frames.every(f=>f.move>.99&&f.run===+run);
 info.hp=[base.hp,raw.frames.at(-1).hp];
 if(!exposed)check(name+' flat/stable',info.stable,info);
 else info.exclusion='South guard can hit the player. Retain this as a damage sequence; the original 5 s constant-speed condition is still evaluated above.';
 fs.writeFileSync(b.f(name+'-reference.json'),JSON.stringify(values));
 interpret(name,raw,{flat:true,open:true},info)
}
async function mobile(browser){
 const c=await browser.newContext({viewport:{width:320,height:640},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const p=await c.newPage();p.on('pageerror',e=>errors.push({label:'touch',detail:e.message}));
 await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
 await p.goto(pathToFileURL(file).href);await p.clock.runFor(128);
 const start=await p.locator('[data-page=new]').boundingBox();
 await p.touchscreen.tap(start.x+start.width/2,start.y+start.height/2);
 const pump=async()=>{await p.clock.runFor(16);await p.evaluate(()=>r6Pump())};
 for(let i=0;i<12;i++)await pump();
 await p.evaluate(()=>r6Fresh(false));await pump();
 const first=await p.evaluate(()=>r6Read.n);
 for(const [j,[width,height]] of [[320,640],[640,320],[320,640]].entries()){
  await p.setViewportSize({width,height});
  for(let k=0;k<14;k++)await pump();
  await p.screenshot({path:b.f('C09-touch-'+j+'.jpg'),quality:86})
 }
 for(let i=0;i<96;i++)await pump();
 const raw=await p.evaluate(first=>{
  const {frames,events,shots,ticks}=r6Read,rows=frames.filter(x=>x.i>=first);
  return {frames:rows,events:events.filter(e=>e.frame>first),shots,ticks:ticks.filter(t=>t.t>=rows[0].t)}
 },first);
 const sizes=[...new Set(raw.frames.map(v=>v.canvas.slice(2).join('x')))];
 check('touch orientation',sizes.includes('320x640')&&sizes.includes('640x320')&&!raw.frames.some(v=>v.lock),sizes);
 interpret('C09-touch-rotate',raw,{open:true,pure:true},{sizes});
 await c.close()
}
async function run(browser){
 const s=await attach(browser);
 const final=[];
 for(let j=1;j<=+repeat;j++){
  for(const rate of [30,60,120,'jitter'])final.push(await input(s,rate,'C06-rate-'+rate+'-'+j,{},false,j===1));
 }
 check('same-rate-endpoint',final.every(v=>Math.abs(deg(v-final[0]))<=.5),final);
 await flat(s,false,'walk');await flat(s,true,'run');
 await flat(s,false,'walk',true);await flat(s,true,'run',true);
 await s.close();
 for(const size of [[1920,1080],[2560,1080],[320,640]]){
  const q=await attach(browser,size);
  for(let j=1;j<=+repeat;j++)final.push(await input(q,60,'C06-size-'+size.join('x')+'-'+j,{},false,j===1));
  await q.close()
 }
 await mobile(browser);
 for(const look of [.5,1.5]){
  const conf={look},q=await attach(browser,[1280,720],conf);
  await input(q,60,'C06-gain-'+look,conf);
  final.push(await input(q,60,'C06-angle-'+look,conf,true));await q.close()
 }
 check('same-angle-endpoint',final.every(v=>Math.abs(deg(v-final[0]))<=.5),final);
 const config={fov:58,look:1.5,x:1.5,y:.5,invert:true,zoom:6,fixed:true,arm:5.8,aimIn:300,aimOut:220,focusTime:180,focusZoom:8};
 const q=await attach(browser,[1280,720],config);
 await input(q,60,'C06-invert',config);
 const first=await q.fixture(false);
 const marks=[];
 for(const [key,len] of [['x',100],['x',100],['x',300],['x',220],['e',180],['e',180]]){
  await q.key.press(key);const n=await q.frame();await q.series(60,len);const chunk=await q.grab(n);
  const previous=chunk.frames[0].fov,finish=chunk.frames.at(-1).fov,ms=chunk.frames.at(-1).t-chunk.frames[0].t;
  const wanted=[52,58,52,58,50,58][marks.length];
  const goal=chunk.frames.at(-1).ads?52:chunk.frames.at(-1).read?50:58;
  const direction=Math.sign(wanted-previous),monotone=chunk.frames.every((f,i,a)=>!i||(f.fov-a[i-1].fov)*direction>=-1e-8);
  marks.push({n,key,ms,previous,finish,wanted,goal,monotone});
  check('zoom-transition-'+n,monotone&&goal===wanted&&Math.abs(finish-wanted)<=Math.abs(previous-wanted)+1e-7&&
   chunk.frames.every(f=>f.fov>=50&&f.fov<=58&&Math.abs(f.arm-5.8)<1e-5),marks.at(-1))
 }
 await q.series(60,1500);
 const zoom=await q.grab(first);
 check('zoom-restored',Math.abs(zoom.frames.at(-1).fov-58)<=.1,zoom.frames.at(-1).fov);
 interpret('C07-variable',zoom,{...config,variable:true,open:true},{marks});
 await q.close()
}
d.launch().then(async browser=>{
 try{await run(browser)}finally{await browser.close()}
 assert.equal(fileSha(view),hash);
 const hard=summary.filter(r=>r.hard.length);
 fs.writeFileSync(b.f('rates.json'),JSON.stringify({summary,errors},null,1));
 b.finish();
 console.log('G6/G7',summary.length,hard.length,'hard failures',errors.length,'protocol or response failures',JSON.stringify(errors.slice(0,3)));
 if(hard.length||errors.length)process.exitCode=1
}).catch(e=>{console.error(e);process.exitCode=1})
