// node animation-test.cjs --source   |   --release --file=dist/index.html
// Boot the actual studio, including its controls and incremental batch scanner.
// p3test supplies a headless renderer. These are rig checks, not pixel comparisons.
'use strict';
const {context,code}=require('./p3test.cjs');
const api={...context(),location:{search:'?studio=1'},pending:[],storageAccess:[]};
api.window.location=api.location;
api.setTimeout=work=>api.pending.push(work);
api.window.localStorage=api.localStorage=new Proxy(api.localStorage,{
 get(o,k){api.storageAccess.push(String(k));return o[k]},
 set(o,k,v){api.storageAccess.push(String(k));return Reflect.set(o,k,v)},
 deleteProperty(o,k){api.storageAccess.push(String(k));return Reflect.deleteProperty(o,k)}
});
function check(){
 let now=0;
 function tick(dt=34){
  assert.equal(queue.length,1,'expected a single studio loop');
  queue.shift()(now+=dt)
 }
 const click=id=>$(id).click(),pressed=id=>$(id).getAttribute('aria-pressed')==='true';
 const key=code=>window.onkeydown({code,preventDefault(){}});
 const slider=$('#frame351'),scan=$('#scan351'),report=$('#report351');
 function seek(i){slider.oninput({target:{value:String(i)}});tick();assert.equal(+slider.value,i)}
 function changeLook(i){
  const menu=$('#look351');menu.selectedIndex=i;menu.onchange();tick();
  assert.equal(wearing.coat,[0,1,3,2][i]);
  assert(!scan.disabled)
 }
 tick();tick();
 assert(studioMode351&&document.body.classList.contains('studioMode351'));
 assert($('#loading').hidden&&!readied,'studio must not boot the campaign');
 assert($('#canvasHost351').children.includes(canvas));
 assert.equal(clips351.length,33);
 assert.equal(new Set(clips351.map(c=>c.id)).size,33);
 assert.equal(clips351.reduce((n,c)=>n+c.frames,0),2701);
 assert.equal($('#clipName351').textContent,clip351('observe').label);
 click('#play351');tick();
 const stopped=+slider.value;tick(100);assert.equal(+slider.value,stopped);
 click('#next351');tick();assert.equal(+slider.value,stopped+1);
 key('ArrowLeft');tick();assert.equal(+slider.value,stopped);
 seek(0);click('#prior351');tick();assert.equal(+slider.value,clip351('observe').frames-1);
 key('ArrowRight');tick();assert.equal(+slider.value,0);
 $('#speed351').onchange({target:{value:'.5'}});
 key('Space');tick();tick(100);assert.equal(+slider.value,1);
 click('#bones351');tick();assert(pressed('#bones351'));
 for(const c of clips351){
  click('#cat351-'+c.group);click('#clip351-'+c.id);
  seek(Math.floor(c.frames/2));
  assert.equal($('#clipName351').textContent,c.label);
  assert.equal(+slider.max,c.frames-1);
  assert.equal($('#signal351').dataset.state,'true',c.id)
 }
 for(let i=0;i<4;i++){
  click('#view351-'+i);tick();assert(pressed('#view351-'+i));
  if(i===2)assert(camera.position.z<0,'rear view')
 }
 click('#bones351');click('#cat351-0');click('#clip351-letter');seek(20);
 assert(fieldPose33.letter.visible);
 console.log('PASS studio boot, clip selection, playback, frame stepping, angles and bones');

 // Record every frame the UI actually checks. Mutate only the test runtime
 // on the final pass, keeping the original checker and its thresholds intact.
 const originalCheck=checkRig351,seen=new Map(),caught=new Set();
 const faults=[
  ['observe',0,/臂长度/,()=>{arms[0].elbow.x-=.5}],
  ['idle',1,/进入头部/,()=>arms[0].paw.position.copy(torso.worldToLocal(head.getWorldPosition(V())))],
  ['walk',2,/陷入地面/,()=>{legs[0].foot.position.y-=.4}],
  ['letter',3,/道具缺失/,()=>{fieldPose33.letter.visible=false}],
  // Frame 34 now falls exactly on toe-off. Inject on a planted interval.
  ['march',2,/支撑脚滑移/,prior=>{prior.ankles[0].z+=.08},3],
  ['rifle',3,/脱离枪托/,()=>{arms[0].paw.position.z+=.065}],
  ['run',4,/手跳变/,prior=>{prior.hands[0].x+=.8}],
  ['cook',3,/锅内/,()=>{handScenes.spoon.position.z+=.5}],
  ['pry32',3,/木板/,()=>{handScenes.iron32.position.y-=.41}],
  ['light',3,/引火物/,()=>{handScenes.spark.position.x+=.39}],
  ['toss32',3,/石子完全藏/,()=>{handScenes.stone32.position.copy(hero.worldToLocal(arms[0].paw.getWorldPosition(V())))},19],
  ['map',3,/地图脱手/,()=>{fieldPose33.book.position.z+=.6}],
  ['watch352',4,/手跳变/,prior=>{prior.hands[0].y+=.38},18]
 ];
 let auditing=false,inject=false;
 checkRig351=function(c,index,prior){
  if(!auditing)return originalCheck(c,index,prior);
  assert.equal(index,seen.get(c.id)||0,c.id+' sample order');
  if(index)assert.equal(prior.index,index-1);
  seen.set(c.id,index+1);
  const fault=inject&&faults.find(f=>f[0]===c.id&&index===(f[4]??Math.floor(c.frames/2)));
  if(fault){fault[3](prior);hero.updateWorldMatrix(true,true)}
  const state=originalCheck(c,index,prior);
  if(fault){
   assert(state.issues.some(p=>p.category===fault[1]&&fault[2].test(p.note)&&p.index===index&&p.id===c.id),
    c.id+' failed to detect '+fault[2]+': '+JSON.stringify(state.issues));
   caught.add(c.id)
  }else if(!inject)assert.deepEqual(state.issues,[],c.id+' frame '+index+' coat '+wearing.coat);
  return state
 };
 function batch(){
  seen.clear();
  click('#scan351');assert(scan.disabled);
  auditing=true;
  for(let i=0;i<clips351.length;i++){
   assert.equal(pending.length,1);
   pending.shift()();
   assert(fieldPose33.letter.visible,'batch changed preview pose')
  }
  auditing=false;
  assert(!scan.disabled&&!pending.length);
  for(const c of clips351)assert.equal(seen.get(c.id),c.frames,c.id);
  assert.match(report.innerHTML,/33 个动作 · 2701 帧/);
  tick();assert.equal(+slider.value,20);
  return [...seen.values()].reduce((a,b)=>a+b,0)
 }
 // Changing clothes invalidates an in-flight scan, including its queued task.
 click('#scan351');pending.shift()();changeLook(1);pending.shift()();
 assert.equal(pending.length,0);
 let total=0;
 for(let i=0;i<4;i++){
  changeLook(i);total+=batch();
  assert.match(report.innerHTML,/未触发异常规则/)
 }
 assert.equal(total,10804);
 console.log('PASS 4 outfits × 33 actions,',total,'frames, cancellation and preview isolation');
 inject=true;batch();
 assert.equal(caught.size,faults.length);
 for(const [id,,,,frame] of faults){
  const c=clip351(id);
  assert(report.innerHTML.includes('jump351-'+id));
  click('#jump351-'+id);tick();
  assert.equal($('#clipName351').textContent,c.label);
  assert.equal(+slider.value,frame??Math.floor(c.frames/2));
  assert(pressed('#bones351'));
  assert.equal($('#signal351').dataset.state,'true','test fault leaked into preview')
 }
 // Live warnings should highlight the affected check, then clear next frame.
 checkRig351=function(c,index,prior){
  if(c.id==='letter'&&index===20)fieldPose33.letter.visible=false;
  return originalCheck(c,index,prior)
 };
 click('#cat351-0');click('#clip351-letter');seek(20);
 assert.equal($('#signal351').dataset.state,'false');
 assert($('#metric351-3').classList.contains('warn351'));
 checkRig351=originalCheck;
 click('#next351');tick();
 assert.equal($('#signal351').dataset.state,'true');
 assert(!$('#metric351-3').classList.contains('warn351'));
 // A small slide while the foot is planted should fail even without a jump.
 const walk=clip351('walk');
 sampleClip351(walk,2);
 const prior=checkRig351(walk,2,null);
 sampleClip351(walk,3);
 legs[0].foot.position.z+=.04;hero.updateWorldMatrix(true,true);
 const slip=checkRig351(walk,3,prior);
 assert(slip.issues.some(p=>p.category===2&&p.note.includes('支撑脚滑移')));
 assert(!slip.issues.some(p=>p.category===4));
 // Force a seam defect while jumping straight to the final frame.
 // Scrubbing and ordinary playback should both have a frame-zero reference.
 for(const id of ['idle','walk']){
  const c=clip351(id);
  let notes;
  checkRig351=function(clip,i,prev){
   if(clip===c&&i===c.frames-1){
    if(id==='idle'){eyes[0].scale.y=0;ears[0].rotation.x+=.38}
    else motion.p=0
   }
   const result=originalCheck(clip,i,prev);
   if(clip===c&&i===c.frames-1)notes=result.issues.map(x=>x.note);
   return result
  };
  click('#cat351-1');click('#clip351-'+id);seek(c.frames-1);
  assert(notes.includes(id==='idle'?'眼睑循环跳变':'步态首尾重复'));
  if(id==='idle')assert(notes.includes('耳朵循环跳变'));
  assert($('#metric351-4').classList.contains('warn351'));
  checkRig351=originalCheck;
  seek(c.frames-1);assert.equal($('#signal351').dataset.state,'true')
 }
 // Four sub-threshold drifts are one detectable slip during a fixed plant.
 const crouch=clip351('duck');
 let support;
 for(let i=0;i<5;i++){
  sampleClip351(crouch,i);
  legs[1].foot.position.z+=.006*i;
  hero.updateWorldMatrix(true,true);
  support=checkRig351(crouch,i,support)
 }
 assert(support.issues.some(p=>p.note==='左脚原地滑移'));
 sampleClip351(crouch,8);
 legs[0].calf.position.y+=.086;
 assert(checkRig351(crouch,8).issues.some(p=>/腿伸缩/.test(p.note)));
 console.log('PASS scrubbed loop seams, accumulated crouch slip and shin length controls');
 // The three cameras must use a single pose, including while paused.
 let draws=[],activeScissor=false;
 renderer.setScissorTest=on=>activeScissor=on;
 renderer.setScissor=renderer.setViewport=()=>{};
 renderer.render=(scene,cam)=>draws.push([cam.position.clone(),arms[0].paw.getWorldPosition(V()),scene.getObjectByName('交互参照物').visible]);
 click('#cat351-3');click('#clip351-cook');seek(44);draws=[];
 click('#multi352');tick();
 assert.equal(draws.length,3);assert(!activeScissor);
 assert(draws[0][0].z>0&&draws[1][0].x<0&&draws[2][0].z<0);
 assert(draws.every(([,hand,set])=>hand.distanceTo(draws[0][1])<1e-6&&set));
 click('#set352');tick();assert(!draws.at(-1)[2]);
 click('#view351-2');tick();assert(!pressed('#multi352'));
 seek(113);click('#auto352');tick();tick(100);
 assert.equal($('#clipName351').textContent,clip351('pry32').label);
 assert.deepEqual(storageAccess,[],'studio accessed campaign storage');
 console.log('PASS injected arm stretch, head collision, buried foot, missing letter, foot slide, broken gun grip, hand jump, frame links, live warnings and save isolation')
}
Function(...Object.keys(api),code+'\n;('+check.toString()+')()')(...Object.values(api));
