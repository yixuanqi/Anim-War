// A folded, north-up trail map. Roads and plots come straight from the landscape.
let guideUp=false;
function closeGuide(){
 $('#guidebook').hidden=$('#veil').hidden=true;guideUp=false;document.body.classList.remove('reading')
}
function drawMap(){
 const m=$('#map').getContext('2d');
 m.setTransform(5.5,0,0,5.5,546,670);
 m.fillStyle='#ecdfad';m.fillRect(-100,-122,175,179);
 m.fillStyle='#bcc780';m.fillRect(-62,-103,124,146);
 for(const [x,z,x1,z1] of plots){m.fillStyle='#eac464';m.fillRect(x,z,x1-x,z1-z)}
 for(let i=0;i<80;i++){
  let x=sin(i*12)*57,z=cos(i*3.382)*71-30;
  if(pathDist(x,z)<5||inPlot(x,z))continue;
  m.fillStyle=i%2?'#7b9b56':'#88a44e';m.beginPath();m.arc(x,z,2.1,0,TAU);m.fill()
 }
 m.strokeStyle='#52abbe';m.lineWidth=7;m.beginPath();for(let i=-100;i<=80;i++)m.lineTo(i,river(i));m.stroke();
 for(const {pts,width} of paths){
  m.beginPath();for(let p of pts)m.lineTo(p.x,p.z);m.strokeStyle='#fff4c5';m.lineWidth=width*.56;m.stroke()
 }
 for(const {x,w} of bridges){
  m.fillStyle='#ad6337';m.fillRect(x-w,river(x)-5,w*2,10)
 }
 for(const b of blocks)if(b.hi-b.lo>7&&b.w>2){
  m.save();m.translate(b.x,b.z);m.rotate(-Math.acos(b.c)*Math.sign(b.s));m.fillStyle='#c16a3d';m.fillRect(-b.w,-b.d,2*b.w,2*b.d);m.restore()
 }
 m.fillStyle='#ccb879';m.fillRect(YARD32.x-17.5,YARD32.z-22.5,35,45);
 m.strokeStyle='#845031';m.lineWidth=.8;m.strokeRect(YARD32.x-17.5,YARD32.z-22.5,35,45);
 m.fillStyle='#ad5132';m.fillRect(YARD32.x-14,YARD32.z+3,12,12);
 m.fillStyle='#fff6d8';for(const z of [-18,9.5])m.fillRect(YARD32.x+16.5,YARD32.z+z-2,2,4);
 m.setTransform(1,0,0,1,0,0);
 const mx=x=>546+5.5*x,mz=z=>670+5.5*z;
 m.lineJoin='round';m.textAlign='center';m.font='bold 28px system-ui';m.lineWidth=9;
 function title(t,x,z){m.strokeStyle='#fff3cb';m.strokeText(t,mx(x),mz(z));m.fillStyle='#53391f';m.fillText(t,mx(x),mz(z))}
 for(let a of [['北 ↑',68,-96],['白石教堂',9,-96],['村口老井',13,-59],['苹果园',35,-20],['红瓦农舍',17,4],['风车岭',-23,-34],['麦田小径',-18,16],['双溪桥',-10,-46],['松林',-48,-80]])title(...a);
 m.beginPath();m.arc(mx(-23),mz(-29),15,0,TAU);m.fillStyle='#905834';m.fill();
 for(const s of outsideStops)if(s.kind==='camp'){
   m.fillStyle='#704326';m.fillRect(mx(s.x)-15,mz(s.z)-16,31,25);
   m.fillStyle='#ffac50';m.beginPath();m.moveTo(mx(s.x)-10,mz(s.z)+6);m.lineTo(mx(s.x),mz(s.z)-15);m.lineTo(mx(s.x)+10,mz(s.z)+6);m.fill()
 }
 title('西谷仓',-69,-39);
 const stash=life.field31?.cache;
 if(stash){
  const x=mx(stash.x),z=mz(stash.z);
  m.fillStyle='#ffcb52';m.strokeStyle='#704326';m.lineWidth=4;
  m.fillRect(x-15,z-11,30,22);m.strokeRect(x-15,z-11,30,22);
  title('遗失装备',stash.x,stash.z-4)
 }
 const me=indoors()?life.home:player;
 m.save();m.translate(mx(me.x),mz(me.z));m.rotate(-me.heading);
 m.beginPath();m.moveTo(0,24);m.lineTo(-16,-17);m.lineTo(0,-10);m.lineTo(16,-17);m.closePath();m.strokeStyle='white';m.stroke();m.fillStyle='#d83724';m.fill();m.restore()
}
$('#shut').onclick=$('#veil').onclick=closeGuide;
$('#guide').onclick=()=>{
 if(guideUp){closeGuide();return}
 routePlan=null;still();document.body.classList.add('reading');guideUp=true;drawMap();$('#guidebook').hidden=$('#veil').hidden=false;
};
$('#restart').onclick=()=>{if(life.field31?.captive||isDead32())return;if(fieldDanger31()){closeGuide();say('先甩开追兵才能返回营地');return}life.room=-1;refreshScene();reset();closeGuide();remember()};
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
 $(id).onclick=()=>{params[name]=!params[name];if(name==='sound'){if(params.sound)audioOn();if(bus)bus.gain.value=params.sound?.45:0}updateToggles()}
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
 const a=audioCtx,n=a.createBufferSource(),v=a.createGain(),f=a.createBiquadFilter(),now=a.currentTime;
 n.buffer=noise;f.type='lowpass';f.frequency.value=inPlot(x,z)?1830:760;
 n.connect(f).connect(v).connect(bus);v.gain.setValueAtTime(.0001,now);
 v.gain.exponentialRampToValueAtTime(.37,now+.009);v.gain.exponentialRampToValueAtTime(.001,now+.155);n.start(now,Math.random());n.stop(now+.17)
}
function ambience(){
 if(!audioCtx||!params.sound||!wind||!stream)return;
 const a=audioCtx,t=a.currentTime;
 wind.gain.setTargetAtTime(indoors()?.007:.045+.024*sin(clock*.55),t,.18);
 stream.gain.setTargetAtTime(indoors()?0:.084*(1-sm(3,18,Math.abs(player.z-river(player.x)))),t,.17);
 if(emberLamp?.intensity>0&&Math.random()<.25)fireCrackle();
 if(!indoors()&&hourOfDay()>5&&hourOfDay()<20&&clock>nextBird){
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
function region(){
 if(indoors())return houseNames[life.room];
 if(atStockade32(player.x,player.z))return inBarn32()?'西谷仓':'西谷看守营';
 const {x,z}=player;return Math.abs(z-river(x))<7?(ford(x)?'双溪桥':'溪畔草地'):z<-79&&x>-10&&x<22?'白石教堂':z<-54&&x<-29?'银杉松林':z<-51?'钟声小镇':
 Math.hypot(x+23,z+29)<16?'风车岭':x>20&&z<-7?'苹果园':x>6&&z<12&&z>-16?'红瓦农舍':'风车麦田'
}
let last=0,loc='',counter=0;
function game(t){
 if(isDead32()){paused32=true;return}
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
 let dt=last?clamp(gap/1000,0,.126):0;last=t;clock+=dt;
 if(document.hidden)dt=0;
 if(!locked()&&!combat.range&&active&&dt>0)tickLife(dt*rate/36,motion.run>.4?'run':motion.move>.3?'walk':'idle');
 if(isDead32()){paused32=true;return}
 stepTask(dt);
 if(isDead32()){paused32=true;return}
 updateGuns(dt);
 const samples=Math.max(1,Math.ceil(dt*36));
 for(let i=0;i<samples;i++)playerFrame(dt/samples);
 tickField31(dt);
 if(isDead32()){paused32=true;return}
 tickEscape32(dt);traceTravel32();
 animateCharacter();poseEscape32();followView(dt,t===0);
 cutaway.value.copy(hero.position);cutaway.value.y+=1.6-.21*motion.low;
 const area=region();if(loc!==area){$('#area').textContent=loc=area}
 if(indoors())room.windows.draw(farmSites[life.room],hourOfDay(),clock,dt);
 else for(let fn of moving)fn(clock,dt);
 if(++counter%6===0)ambience();
 daylight(hourOfDay(),clock,indoors());cottageFrame(hourOfDay(),clock);
 survivalFrame(dt);
 renderSight(dt);renderField31(dt);renderEscape32();
 if((saveTicker+=dt)>4&&!task){saveTicker=0;remember()}
 renderer.shadowMap.autoUpdate=quality<2||indoors();
 if(quality===2)renderer.shadowMap.needsUpdate=counter%2===0;
 const focus=indoors()?farmSites[life.room]:player;
 for(const o of world.children)if(o.userData.ink){
  const center=o.geometry.boundingSphere.center;
  o.visible=sq(center.x-focus.x)+sq(center.z-focus.z)<sq(quality===2?39:68);
 }
 renderer.render(scene,camera);requestAnimationFrame(game)
}
async function runP1(){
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
 initWardrobe();initGestures();initArmory();fit();reset();heavens();water();
 drawFields();
 await stageFrame('正在搭建村庄和风车…');
 construct();terrain();
 await stageFrame('正在描绘山坡与树影…');
 batch(stage,world);stage.clear();wheat();initDaylight();
 await stageFrame('正在布置农舍和营火…');
 prepareCountry();if(!restore()){params.carry=true;updateToggles()}setupRooms();bootUI();initShotFx();initCombat();initField31();initEnding32();initEscape32();readied=true;
 if(drill32&&!isDead32())startDrill32()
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
