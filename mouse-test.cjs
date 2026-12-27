// node mouse-test.cjs --source
// Drive the registered handlers in browser event order. Only the device and
// Pointer Lock API are simulated. Aim, HUD ownership and gun logic are real.
'use strict';
const {context,code}=require('./p3test.cjs');
const api=context();
for(const target of [api.window,api.document]){
 const handlers={};
 target.addEventListener=(name,fn)=>(handlers[name]??=[]).push(fn);
 target.emit=(name,e={})=>{
  e.type=name;
  target['on'+name]?.(e);
  for(const fn of handlers[name]||[])fn(e)
 }
}

async function exercise(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied&&gunReady());
 switchWorld(true);
 let capture=null,t=0;
 canvas.setPointerCapture=id=>{assert(!document.pointerLockElement);capture=id};
 canvas.hasPointerCapture=id=>capture===id;
 canvas.releasePointerCapture=id=>{assert.equal(capture,id);capture=null};
 document.exitPointerLock=()=>{document.pointerLockElement=null;document.emit('pointerlockchange')};
 const event=(button,buttons,overrides={})=>({button,buttons,pointerId:1,pointerType:'mouse',
  target:canvas,clientX:420,clientY:315,preventDefault(){},...overrides});
 const begin=(button=2)=>{
  const e=event(button,button===0?1:2);
  canvas.onpointerdown(e);window.emit('mousedown',e)
 };
 const lift=(button=2)=>{
  const e=event(button,0,{type:'pointerup'});
  canvas.onpointerup(e);window.emit('mouseup',e)
 };
 const lose=()=>{
  capture=null;canvas.onlostpointercapture(event(-1,2,{type:'lostpointercapture'}))
 };
 const lock=()=>{
  document.pointerLockElement=canvas;
  lose();document.emit('pointerlockchange')
 };
 const key=code=>window.emit('keydown',{code,preventDefault(){}});
 const owns=()=>document.body.classList.contains('mouseLook');
 const clean=()=>{
  assert(!owns()&&!combat.aim&&!combat.steady,'gesture outlived its release');
  assert(!document.pointerLockElement&&capture===null,'capture outlived its release');
  assert(!moves.size&&!combat.taps.size,'mouse leaked to touch tracking')
 };
 const advance=()=>{for(let i=0;i<20;i++)queue.shift()(t+=65)};
 advance();
 // The ordinary capture path also handles embeds without pointer-lock support.
 begin(0);canvas.onpointermove(event(-1,1,{clientX:600}));lift(0);clean();
 assert(!combat.queued,'drag fired a shot');
 begin(0);lift(0);clean();advance();assert.equal(combat.stats.count,1);
 begin(0);window.emit('mousedown',event(2,3));
 assert(owns()&&combat.aim);
 window.emit('mouseup',event(2,1));lift(0);clean();
 assert(!combat.queued,'left-first chord accidentally fired');
 console.log('PASS click, drag and left-first chord');

 for(const denied of [()=>Promise.reject(Error('denied')),()=>{throw Error('blocked')}]){
  canvas.requestPointerLock=denied;
  begin();await Promise.resolve();
  const rot=rig.targetRot;
  canvas.onpointermove(event(-1,2,{clientX:4}));assert.notEqual(rig.targetRot,rot);
  assert(owns()&&combat.aim);
  canvas.onpointermove(event(-1,0));clean();
  begin();lose();clean();
  begin();canvas.onpointercancel(event(-1,0,{type:'pointercancel'}));clean()
 }
 console.log('PASS denied lock, lost buttons, lost capture and cancellation');

 canvas.requestPointerLock=()=>Promise.resolve();
 begin();lock();
 assert(owns()&&combat.aim);
 const yaw=rig.targetRot;
 canvas.onpointermove(event(-1,2,{clientX:5}));assert.equal(rig.targetRot,yaw);
 window.emit('mousemove',event(-1,2,{movementX:125,movementY:0}));
 assert(rig.targetRot<yaw,'locked mouse cannot turn at fixed client coordinates');
 window.emit('mousedown',event(0,3));window.emit('mouseup',event(0,2));
 assert(combat.aim&&owns()&&combat.queued,'left release ended right aim');
 lift();clean();advance();assert.equal(combat.stats.count,2);
 begin();lock();window.emit('mousedown',event(0,3));
 window.emit('mouseup',event(2,1));clean();lift(0);advance();
 assert.equal(combat.stats.count,3,'right-first release duplicated or lost the shot');
 begin();lift();lock();clean();
 begin();lock();window.emit('mousemove',event(-1,1,{movementX:4,movementY:1}));clean();
 begin();lock();document.exitPointerLock();clean();
 begin();lock();window.emit('mouseup',event(2,0,{target:$('#tools')}));clean();
 console.log('PASS relative rotation, right-first chords, delayed lock and external unlock');

 begin();lock();key('KeyR');assert(combat.reloadU>=0);
 lift();clean();begin();lock();assert(combat.aim);
 key('Escape');clean();resetLine();
 begin();lock();key('KeyX');clean();
 key('KeyX');assert(combat.aim&&!owns(),'keyboard toggle stole the mouse');
 key('Escape');clean();
 begin();lock();key('KeyW');window.emit('blur');clean();assert(!down.size);
 begin();lock();document.hidden=true;document.emit('visibilitychange');document.hidden=false;clean();
 begin();lock();key('KeyG');clean();assert(!combat.range);
 begin();lock();key('KeyM');clean();assert(guideUp);closeGuide();
 begin();lock();key('KeyI');clean();assert.equal(panel,'bag');panelClose();
 begin();lock();key('KeyB');clean();assert(dressing);key('KeyB');
 begin();lock();key('KeyV');clean();assert(!params.carry);
 console.log('PASS reload, X, Escape, focus loss, hidden page, range, map, bag, outfit and holster')
}
Function(...Object.keys(api),code+'\nreturn ('+exercise.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
