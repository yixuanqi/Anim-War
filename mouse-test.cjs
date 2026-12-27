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
 const press=(button=0,x=innerWidth-5,buttons=button===2?2:1)=>{
  const e=event(button,buttons,{clientX:x});
  if(buttons!==3)canvas.onpointerdown(e);
  window.emit('mousedown',e)
 };
 const up=(button=0,buttons=0)=>{
  const e=event(button,buttons,{type:'pointerup',clientX:innerWidth-5});
  if(!buttons)canvas.onpointerup(e);
  window.emit('mouseup',e)
 };
 const key=code=>window.emit('keydown',{code,altKey:code.startsWith('Alt'),preventDefault(){}});
 const lift=code=>window.emit('keyup',{code});
 const advance=(n=16)=>{for(let i=0;i<n;i++)queue.shift()(t+=65)};
 const lock=()=>{document.pointerLockElement=canvas;document.emit('pointerlockchange')};
 const owns=()=>document.body.classList.contains('mouseLook');
 const clean=()=>{
  assert(!owns()&&!combat.aim&&!combat.steady&&!mouseDrag);
  assert(!document.pointerLockElement&&capture===null);
  assert(!moves.size&&!combat.taps.size)
 };
 const engage=()=>{press();up();assert.equal(pointer351.state,'pending');lock();assert(ownsMouse351()&&owns())};
 const move=(dx,dy=0,buttons=0,x=innerWidth-1)=>{
  const e=event(-1,buttons,{clientX:x,movementX:dx,movementY:dy});
  canvas.onpointermove(e);
  window.emit('mousemove',e)
 };
 const wheel=deltaY=>wheel351({deltaY,preventDefault(){}});
 advance();
 canvas.requestPointerLock=()=>Promise.resolve();
 press();move(1,0,1);lock();up();
 assert(!combat.queued&&owns()&&ownsMouse351(),'first click leaked into fire');
 const yaw=rig.targetRot;
 for(let i=0;i<30;i++)move(125);
 assert(Math.abs(rig.targetRot-yaw+3750*1.47/Math.max(400,Math.min(920,innerHeight)))<1e-6,'edge turn lost or doubled');
 assert(!combat.queued);
 press();assert(combat.queued,'shot must be taken on press');
 move(70,0,1);up();advance();assert.equal(combat.stats.count,1);
 assert(owns());
 press(2);move(-5,3,2);assert(combat.aim&&owns());
 press(0,19,3);assert(combat.queued);up(0,2);assert(combat.aim);
 up(2);advance();assert.equal(combat.stats.count,2);assert(owns()&&!combat.aim);
 press(2);press(0,7,3);up(2,1);up();advance();assert.equal(combat.stats.count,3);
 assert(owns()&&!combat.aim);
 press(2);key('KeyR');assert(combat.reloadU>=0);up(2);assert(owns()&&!combat.aim);
 advance(40);
 console.log('PASS first click, continuous edge motion, one press one shot, button chords and reload');
 const initialZoom=rig.wanted;
 wheel(-100);assert(rig.wanted<initialZoom);advance();
 const distance=rig.wanted;
 press(2);advance();const fov=camera.fov;wheel(100);advance(2);
 assert(camera.fov>fov&&rig.wanted===distance);
 wheel(-100);up(2);key('Digit3');advance();
 assert.equal(combat.weapon,2);
 press(2);advance();wheel(80);advance(2);
 assert.equal(opticPower(),3.75);assert.equal($('#lens em').textContent,'3.75×');
 for(let i=0;i<20;i++)wheel(80);
 assert.equal(opticPower(),1.5);up(2);assert(owns());
 console.log('PASS independent wheel distance, rifle and scope magnification');
 press(2);key('AltLeft');clean();
 const frozen=rig.targetRot;
 move(80);press();up();assert(!combat.queued&&rig.targetRot===frozen);
 lift('AltLeft');lock();assert(owns());
 press(2);key('Escape');clean();assert.equal(panel,'pause351');
 $('#continue351').click();lock();assert(owns()&&!panel&&!combat.queued);
 document.exitPointerLock();clean();assert.equal(panel,'pause351');
 key('Enter');lock();assert(owns()&&!panel);
 key('KeyW');press(2);window.emit('blur');clean();assert(!down.size&&!panel);
 engage();press(2);document.hidden=true;document.emit('visibilitychange');clean();document.hidden=false;
 press();up();window.emit('blur');lock();clean();
 engage();key('KeyG');clean();assert(!combat.range);
 engage();key('KeyM');clean();assert(guideUp);closeGuide();
 engage();key('KeyI');clean();assert.equal(panel,'bag');panelClose();
 engage();key('KeyB');clean();assert(dressing);key('KeyB');
 engage();key('KeyV');assert(!params.carry&&owns());press();up();assert(!combat.queued);
 const unarmed=rig.targetRot;move(85);assert.notEqual(rig.targetRot,unarmed);
 key('KeyQ');assert(survey33&&owns());press();up();assert(!combat.queued);key('KeyQ');
 key('KeyV');assert(gunReady());
 // Browsers can consume Escape before the DOM sees a keydown.
 for(const exit of [()=>document.exitPointerLock(),()=>key('Escape')]){
  key('KeyQ');assert(survey33&&owns()&&!params.carry);
  exit();clean();assert(!survey33&&params.carry&&!panel);
  engage();key('KeyQ');startSketch33('速写',()=>assert.fail('cancelled sketch completed'));
  assert(owns()&&task?.kind==='plot33');
  exit();clean();assert(!task&&!panel&&params.carry);
  engage()
 }
 life.room=0;press();up();assert(!combat.queued);life.room=-1;
 const oldZ=player.z;player.z=-182;press();up();assert(!combat.queued);player.z=oldZ;
 releasePointer351();clean();
 console.log('PASS Alt, pause, delayed lock, blur, map, inventory, outfit, holster, survey, cottage and allies');
 switchWorld(true);advance();
 for(const deny of [undefined,()=>Promise.reject(Error('denied')),()=>{throw Error('blocked')},()=>{}]){
  pointer351.denied=false;
  canvas.requestPointerLock=deny;
  press();up();await Promise.resolve();
  if(pointer351.state==='pending')document.emit('pointerlockerror');
  assert.equal(pointer351.state,'fallback');assert(!combat.queued);
  const before=rig.targetRot;move(160);assert.equal(before,rig.targetRot);
  press(2,80);move(60,0,2,140);assert.notEqual(rig.targetRot,before);
  assert(owns()&&combat.aim);
  up(2);clean();
  for(const dir of [-1,1]){
   const edge=dir===1?innerWidth-1:0;
   press(2,edge);
   const still=rig.targetRot;
   pointerFrame351(.35);assert.equal(rig.targetRot,still,'press at edge must stay still');
   move(-dir*40,0,2,edge-dir*40);move(dir*40,0,2,edge);
   const pan=rig.targetRot;
   for(let j=0;j<5;j++)pointerFrame351(.08);
   assert((pan-rig.targetRot)*dir>.01,'fallback cannot turn past the display edge');
   move(-dir,0,2,edge-dir);
   const stop=rig.targetRot;
   pointerFrame351(.4);assert.equal(rig.targetRot,stop,'edge turn continued after reversal');
   up(2);clean()
  }
  press(2);move(1,0,0);clean();
  press(2);capture=null;canvas.onlostpointercapture(event(-1,2,{type:'lostpointercapture'}));clean();
  press(2);canvas.onpointercancel(event(-1,0,{type:'pointercancel'}));clean();
  press();assert(combat.queued,'fallback left click should fire');up();advance();releasePointer351()
 }
 assert.equal(combat.stats.count,4);
 press();up();key('Escape');assert.equal(panel,'pause351');
 canvas.requestPointerLock=()=>Promise.resolve();
 $('#retry351').click();lock();assert(owns()&&!panel&&!combat.queued);
 key('AltRight');clean();canvas.requestPointerLock=()=>Promise.reject(Error('activation'));
 lift('AltRight');await Promise.resolve();clean();assert.equal(pointer351.state,'free');
 canvas.requestPointerLock=()=>Promise.resolve();
 engage();assert(!combat.queued);releasePointer351()
 console.log('PASS unsupported, rejected, thrown and asynchronous failures, fallback drag, edge rotation and cancellation')
}
Function(...Object.keys(api),code+'\nreturn ('+exercise.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
