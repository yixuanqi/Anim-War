let guideUp=false;
function closeGuide(){
 $('#guidebook').hidden=$('#journal33').hidden=$('#veil').hidden=true;
 guideUp=book33=false;resetAtlas33();document.body.classList.remove('reading')
}
$('#shut').onclick=$('#veil').onclick=closeGuide;
$('#guide').onclick=()=>guideUp&&!book33?closeGuide():openChart33();
$('#restart').onclick=()=>{if(life.field31?.captive||isDead32())return;if(fieldDanger31()){closeGuide();say('先甩开追兵才能返回营地');return}breakRoute33();body34().rack=null;life.room=-1;refreshScene();reset();closeGuide();remember()};
$('#hide').onclick=()=>document.body.classList.add('clean');
$('#show').onclick=()=>document.body.classList.remove('clean');
$('#center').onclick=homeView;
const flag=(id,name)=>$(id).setAttribute('aria-pressed',String(params[name]));
function updateToggles(){
 for(const [id,name] of Object.entries({'#dash':'run','#duck':'crouch','#equip':'carry','#sound':'sound'}))flag(id,name);
 $('#signal').setAttribute('d',params.sound?'M14 8q4 4 0 8m3-11q7 7 0 14':'M15 9l6 6m0-6-6 6');
 $('#equip').style.opacity=params.carry?1:.71;
}
for(const [id,name] of Object.entries({'#dash':'run','#duck':'crouch','#equip':'carry','#sound':'sound'})){
 $(id).onclick=()=>{params[name]=!params[name];if(name==='sound'){if(params.sound)audioOn();if(bus)bus.gain.value=params.sound?.45:0;syncMusic35()}updateToggles()}
}
let audioCtx,bus,noise,wind,stream,nextBird=2;
function audioOn(){
 if(!params.sound)return;
 try{
  if(audioCtx){if(audioCtx.state==='suspended')audioCtx.resume();return}
  audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  const a=audioCtx;bus=a.createGain();bus.gain.value=.45;bus.connect(a.destination);
  noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate);
  const arr=noise.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
  function bed(freq){
   const n=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain();
   n.loop=true;n.buffer=noise;f.frequency.value=freq;v.gain.value=.013;n.connect(f).connect(v).connect(bus);n.start();return v;
  }
  wind=bed(610);stream=bed(3500)
 }catch{}
}
function footfall(x,z){
 if(!params.sound||!noise)return;
 splash34();
 const a=audioCtx,n=a.createBufferSource(),v=a.createGain(),f=a.createBiquadFilter(),now=a.currentTime;
 n.buffer=noise;f.type='lowpass';f.frequency.value=inPlot(x,z)?1830:760;
 n.connect(f).connect(v).connect(bus);v.gain.setValueAtTime(.0001,now);
 v.gain.exponentialRampToValueAtTime(.37,now+.009);v.gain.exponentialRampToValueAtTime(.001,now+.155);n.start(now,Math.random());n.stop(now+.17)
}
function ambience(w){
 if(!audioCtx||audioCtx.state!=='running'||!params.sound||!wind||!stream)return;
 const a=audioCtx,t=a.currentTime;
 wind.gain.setTargetAtTime(indoors()||inBarn32()?.007:(.038+.019*sin(clock*.55))*(1-.68*w.mist),t,.18);
 stream.gain.setTargetAtTime(indoors()?0:.084*(1-sm(3,18,Math.abs(player.z-river(player.x)))),t,.17);
 if(!indoors()&&!inBarn32()&&w.rain<.15&&hourOfDay()>5&&hourOfDay()<20&&clock>nextBird){
  nextBird=clock+3+6*Math.random();
  for(let i=0;i<2;i++){
   const v=a.createGain(),n=a.createOscillator(),st=t+.165*i;
   n.frequency.setValueAtTime(2430+130*i,st);n.frequency.linearRampToValueAtTime(3580,st+.045);n.frequency.linearRampToValueAtTime(2750,st+.122);
   v.gain.setValueAtTime(0,st);v.gain.linearRampToValueAtTime(.022,st+.027);v.gain.linearRampToValueAtTime(0,st+.124);
   n.connect(v).connect(bus);n.start(st);n.stop(st+.14)
  }
 }
}
function awake(){if(active){audioOn();return}active=true;$('#hint').style.opacity=0;audioOn()}
document.addEventListener('pointerdown',audioOn,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)audioCtx?.suspend();else if(params.sound)audioCtx?.resume()});
function region(){return area41()}
let last=0,loc='',counter=0;
function game(t){
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 const gap=t-last;
 if(last&&counter>2&&!document.hidden){
  slowFrames=gap>47?slowFrames+1:Math.max(0,slowFrames-1);
  fastFrames=gap<23?fastFrames+1:0;
  if((slowFrames>12||gap>220&&slowFrames>=3)&&quality<2){
   quality=gap>220?2:quality+1;fit();slowFrames=fastFrames=0;
  }else if(fastFrames>320&&quality>0){
   quality--;fit();fastFrames=slowFrames=0;
  }
 }
 let dt=last?clamp(gap/1000,0,.126):0;last=t;
 if(document.hidden)dt=0;
 if(panel||guideUp||dressing||ridge41.status!=='play')dt=0;
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 if(task?.kind==='plot33'&&(life.hp<task.hp||Math.hypot(input.mx,input.mz)>.15))cancelSketch33();
 if(task?.kind!=='plot33')stepTask(dt);
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 pointerFrame351(dt);
 updateGuns(dt);
 // Keep visibility, pose and fire decisions on short, shared steps.
 // At 15/30 fps guards now see two identical 1/60 movement steps per tick.
 const slices=Math.max(1,Math.ceil(dt*30-1e-7)),slice=Math.abs(dt*30-slices)<1e-7?1/30:dt/slices;
 for(let i=0;i<slices;i++){
  if(ridge41.status!=='play')break;
  clock+=slice;
  if(!locked()&&!combat.range&&active&&slice>0)tickLife(slice*rate/72,motion.run>.4?'run':motion.move>.3?'walk':'idle');
  if(ridge41.status!=='play')break;
  ridge41.elapsed+=slice;
  playerFrame(slice*.5);playerFrame(slice*.5);
  tickWound41(slice);
  tickField31(slice);
  ridgeTravel41(slice)
 }
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 if(task?.kind==='plot33'){
  if(life.hp<task.hp)cancelSketch33('挨了一枪，速写中断。');
  else stepTask(dt)
 }
 animateCharacter();
 const poseKind=task?.kind==='read35'?'letter':task?.kind==='plot33'?'plot':guideUp&&skills33().map?'map':survey33?(survey33.needle?'compass':'observe'):null;
 frameFieldPose33(dt,poseKind,task?.u||0);
 const climate=weather34(),core=body34();
 core.shelter=protected34();core.heat=nearbyHeat34();
 frameBody34(climate,core,dt);
 finishHands352(liveHands352,dt);
 followView(dt,t===0);

 updateCutaway();
 const area=region();if(loc!==area){$('#area').textContent=loc=area}
 if(indoors())room.windows.draw(farmSites[life.room],hourOfDay(),clock,dt);
 else for(let fn of moving)fn(clock,dt);
 weatherSound34(climate,core);
 if(++counter%6===0)ambience(climate);
 daylight(hourOfDay(),clock,false);
 weatherFX34(climate,dt);dryingFrame34();
 ridgeHUD41(dt);
 renderSight(dt);renderField31(dt);tickScope33(dt);
 if((saveTicker+=dt)>4&&!task){saveTicker=0;remember()}
 renderer.shadowMap.autoUpdate=quality<2||indoors();
 if(quality===2)renderer.shadowMap.needsUpdate=counter%2===0;
 const focus=indoors()?farmSites[life.room]:player;
 for(const o of world.children)if(o.userData.ink){
  const center=o.geometry.boundingSphere.center;
  o.visible=sq(center.x-focus.x)+sq(center.z-focus.z)<sq(quality===2?39:68);
 }
 clearRadioView415();
 debugFrame353?.(dt);
 renderer.render(scene,camera);requestAnimationFrame(game)
}
async function runP1(){
 if(studioMode351)return bootStudio351();
 const stageFrame=label=>new Promise(resolve=>{
  $('#loading span').textContent=label;
  requestAnimationFrame(()=>setTimeout(resolve,0))
 });
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.castShadow=true;scene.add(sun.target);
 const size=innerWidth<960?1024:1536;sun.shadow.mapSize.set(size,size);
 Object.assign(sun.shadow.camera,{left:-29,right:29,bottom:-29,top:29,near:1,far:110});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00038;sun.shadow.normalBias=.047;
 sun.intensity=.63;sky.intensity=.497;
 hero.traverse(o=>{if(o.isMesh&&o.material!==outline){o.castShadow=true}});
 camera.far=360;
 initWardrobe();initGestures();initArmory();fit();reset();heavens();
 await stageFrame('正在搭建北坡检查站…');
 buildRidge41();terrain();
 await stageFrame('正在描绘林地与水沟…');
 batch(stage,world);stage.clear();initDaylight();
 await stageFrame('正在布置岗哨…');
 savedFog=scene.fog;
 bootUI();initShotFx();initCombat();initField31();initReturn35();initCraft33();readied=true;
 bootPointer351();bootRidge41();
 game(0);
 $('#loading').hidden=true
}
window.addEventListener('pagehide',()=>{if(readied)remember()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&readied){releaseInput();remember();}last=0});
 function fireCrackle(){
  if(!noise)return;const a=audioCtx,n=a.createBufferSource(),v=a.createGain(),f=a.createBiquadFilter(),now=a.currentTime;
  n.buffer=noise;f.type='bandpass';f.frequency.value=1400+Math.random()*2100;
  n.connect(f).connect(v).connect(bus);v.gain.setValueAtTime(.125,now);
  v.gain.exponentialRampToValueAtTime(.002,now+.064);n.start(now,Math.random());n.stop(now+.075)
 }
 requestAnimationFrame(()=>requestAnimationFrame(()=>runP1().catch(e=>{
  $('#loading').hidden=false;$('#loading span').textContent='加载未完成 · '+e.message;console.error(e)
 })))
