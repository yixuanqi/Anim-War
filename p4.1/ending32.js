// One slot, one generation. Both death and a restart invalidate the old
// generation. A late pagehide from another tab must never revive a soldier.
let run32='',ending32=null,lastJourney32,paused32=false;
function isDead32(){return !!ending32}
function writeRun32(record,rotate=false){
 const run=rotate||!run32?Date.now().toString(36)+'-'+Math.random().toString(36).slice(2):run32;
 localStorage.setItem(SAVE,JSON.stringify({version:2,run,...record}));
 run32=run;canSave=true
}
function ownsRun32(){
 let current;
 try{current=JSON.parse(localStorage.getItem(SAVE))}catch{
  // Unavailable storage may stop persistence, never death or play itself.
  canSave=false;return true
 }
 if((current?.run||'')===run32){
  if(!!current?.ending===!!ending32||!canSave&&ending32&&!current?.ending)return true
 }
 ending32={stale:true};
 showEnding32();return false
}
function traceTravel32(final=false){
 if(combat.range||isDead32())return;
 const at=indoors()?life.home:player;
 if(!at)return;
 const route=life.trail32,point=route[route.length-1];
 if(point&&final!==true&&sq(at.x-point[0])+sq(at.z-point[1])<4)return;
 route.push([Math.round(at.x*10)/10,Math.round(at.z*10)/10]);
 // Bound save size even on multi-day journeys.
 if(route.length>320)route.splice(0,160,...route.slice(0,160).filter((p,i)=>!(i%2)))
}
function die32(reason){
 return finishRidge41('dead',reason);
 if(isDead32()||combat.range||!ownsRun32())return;
 traceTravel32(true);
 const {captures,escapes}=life.field31||{};
 ending32={reason,area:region(),time:life.time,steps:Math.round(life.trek),captures:captures||0,escapes:escapes||0,trail:life.trail32};
 // The only durable death record replaces the entire live save atomically.
 const record={ending:ending32,sound:params.sound};
 try{writeRun32(record,true)}catch{
  // Keep the death marker even if storage cannot fit a long trail.
  try{writeRun32({...record,ending:{...ending32,trail:ending32.trail.slice(-1)}},true)}
  catch{canSave=false}
 }
 try{localStorage.removeItem(storageKey)}catch{}
 showEnding32()
}
function showEnding32(){
 releasePointer351();
 if(ending32?.won){restoreAlbum35();return}
 stopHome35();
 endSurvey33();stamp33=0;$('#master33').hidden=true;
 const end=ending32;
 still();task=routePlan=nearSite=null;panel='ending32';
 if(dressing)$('#close').click();
 if(guideUp)closeGuide();
 if(bus)bus.gain.value=0;
 document.body.classList.remove('mouseLook');document.body.classList.add('ended32');
 const page=$('#ending32');
 page.hidden=false;page.classList.toggle('stale32',!!end.stale);
 const again=$('#newRun32');
 again.textContent=end.stale?'读取最新进度':practice35()?'重新演练':'重新出发';
 $('#endTitle32').textContent=end.stale?'旅程已在另一页更新':practice35()?'演练结束':'旅程结束';
 $('#endNote32').textContent=end.stale?'本页已停止存档，请读取最新进度。':
  practice35()?'本次演练已结束，正式旅程的存档不受影响。':
  canSave?'本次旅程的装备、物资、技能与手绘地图已清空。重新出发将从第一天开始。':'浏览器未能保存此次死亡记录。本页的旅程已结束。';
 $('#endTitle32').focus();
 if(end.stale)return;
 life={...freshLife(),hp:0,bag:{},field31:freshField31()};
 combat.rounds=gunBook.map(()=>[0,0]);params.carry=false;setLook32(defaults);
 const elapsed=Math.max(0,Math.floor((end.time-departure32)*60+1e-6));
 $('#endWhere32').textContent='第 '+(1+Math.floor(end.time/24))+' 天　'+timeStr(end.time)+'　·　'+end.area;
 $('#endCause32').textContent=end.reason;
 $('#endTime32').textContent=!elapsed?'不到 1 分钟':elapsed<60?elapsed+' 分钟':(elapsed>=1440?Math.floor(elapsed/1440)+' 天 ':'')+Math.floor(elapsed/60)%24+' 小时';
 $('#endWalk32').textContent=end.steps<1000?end.steps+' 米':(end.steps/1000).toFixed(2)+' 公里';
 $('#endCaught32').textContent=end.captures+' 次';
 $('#endEscaped32').textContent=end.escapes+' 次';
 drawTrail32(end.trail)
}
function newRun32(){
 if(ending32?.stale){window.location.reload();return}
 if(combat.range||!ownsRun32())return;
 if(ending32){
  const {trail,...summary}=ending32;lastJourney32=summary
 }
 endSurvey33();stamp33=0;$('#master33').hidden=true;
 ending32=null;stopHome35();
 panelClose();routePlan=task=nearSite=missionNow=null;chosen='';
 rate=1;active=false;hintAge=saveTicker=toastTime=0;scenePinStamp=missionStamp=loc='';
 document.body.classList.remove('ended32','busy','clean','sniping','glass','trial','armedPlay');
 $('#ending32').hidden=$('#message').hidden=$('#actionBar').hidden=$('#notice3').hidden=true;
 $('#fade').style.opacity=0;$('#hint').style.opacity=1;
 if(bus)bus.gain.value=params.sound?.45:0;
 life=freshLife();params.carry=true;setLook32(defaults);
 resetGunTimers();restoreAmmo();leaveHoles();
 Object.assign(combat,{challenge:null,lastShot:null,notice:0,panelStamp:'',cool:0,elevation:0});
 Object.assign(motion,{t:0,low:0,aim:0,armed:0});rig.dress=0;
 refreshScene();reset();loadField31();traceTravel32();
 remember(true);last=0;
 if(drill32)startDrill32();else if(trial34)startWeather34();else if(frontTrial35)startFront35();
 if(paused32){paused32=false;requestAnimationFrame(game)}
}
function initEnding32(){
 $('#newRun32').onclick=newRun32;
 // Keep browser shortcuts available, but no world input through the report.
 window.addEventListener('keydown',e=>{
  if(!isDead32())return;
  if(ending32?.won&&['Tab','Enter','Space'].includes(e.code))return;
  e.stopImmediatePropagation();
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.code!=='Tab'&&
    !(e.target===$('#newRun32')&&!e.repeat&&['Enter','Space'].includes(e.code)))e.preventDefault()
 },true);
 if(!drill32&&!trial34&&!frontTrial35){
  window.addEventListener('storage',e=>{
   if((e.key===SAVE||e.key===null)&&!ending32?.stale)ownsRun32()
  })
 }
 if(ending32)showEnding32();
 else if(life.hp<=0)die32(life.bleeding?'重伤失血':'伤重不治');
 else traceTravel32()
}
// The endpaper uses the actual roads, fields, river and building footprints.
// Long jumps (capture, return to camp) do not count as walked segments.
function drawTrail32(points){
 const ink=$('#trail32').getContext('2d');
 const mark=(x,z,r,fill)=>{
  ink.fillStyle=fill;ink.beginPath();ink.arc(x,z,r,0,TAU);ink.fill()
 };
 const stroke=(width,color)=>{ink.lineWidth=width;ink.strokeStyle=color;ink.stroke()};
 const northern=points?.some(p=>p[1]< -116);
 ink.save();
 if(northern)ink.setTransform(3.33,0,0,3.33,469,782);
 else ink.setTransform(4.9,0,0,4.9,495,642);
 ink.fillStyle='#ead9a5';ink.fillRect(-156,-244,300,330);
 if(northern){
  ink.fillStyle='#b7bf80';ink.fillRect(-62,-161,124,23);
  ink.fillStyle='#885234';
  for(const [a,b] of [[-62,-41],[-35,-4],[4,34],[40,62]])ink.fillRect(a,-151,b-a,2);
  ink.fillStyle='#305f83';ink.font='bold 5px system-ui';ink.textAlign='center';
  ink.fillText('三连驻地',0,-193);ink.fillText('西林',-38,-155);ink.fillText('公路',0,-155);ink.fillText('水沟',37,-155)
 }
 for(const [x,z,x1,z1] of plots){
  ink.fillStyle='#dfb967';ink.fillRect(x,z,x1-x,z1-z);
  ink.beginPath();
  for(let row=x+1;row<x1;row+=1.8){ink.moveTo(row,z);ink.lineTo(row,z1)}
  stroke(.25,'#f8df9b')
 }
 for(let i=0;i<200;i++){
  const x=sin(i*8.14)*79-13,z=cos(i*4.48)*82-32;
  if(atStockade32(x,z,2)||pathDist(x,z)<4||inPlot(x,z)||Math.abs(z-river(x))<6)continue;
  mark(x,z,2.4,'#abb070');mark(x-.7,z-.6,1.7,'#bbbd84')
 }
 ink.beginPath();
 for(let n=-100;n<80;n+=10){ink.moveTo(n,northern?-240:-135);ink.lineTo(n,75)}
 for(let n=northern?-240:-130;n<80;n+=10){ink.moveTo(-105,n);ink.lineTo(80,n)}
 stroke(.11,'#986b4044');
 ink.beginPath();for(let x=-105;x<=80;x++)ink.lineTo(x,river(x));
 stroke(8,'#769999');stroke(7,'#94b9b4');
 for(const {pts,width} of paths){
  ink.beginPath();for(const p of pts)ink.lineTo(p.x,p.z);
  stroke(width*.57+.4,'#bc955d');stroke(width*.57,'#fff0bf')
 }
 ink.fillStyle='#92603a';
 for(const {x,w} of bridges)ink.fillRect(x-w,river(x)-5,w*2,10);
 for(const b of blocks)if(b.hi-b.lo>7&&b.w>2){
  ink.save();ink.translate(b.x,b.z);ink.rotate(-Math.acos(b.c)*Math.sign(b.s));
  ink.fillStyle='#945130';ink.fillRect(-b.w,-b.d,2*b.w,2*b.d);
  ink.fillStyle='#c67e51';ink.fillRect(-b.w,-b.d,2*b.w,b.d);ink.restore()
 }
 ink.strokeStyle='#8c5f35';ink.lineWidth=.65;ink.strokeRect(YARD32.x-17.5,YARD32.z-22.5,35,45);
 ink.fillStyle='#a75d37';ink.fillRect(YARD32.x-13,YARD32.z+3,11,9);
 ink.font='bold 5px system-ui';ink.textAlign='center';ink.lineJoin='round';
 for(const [name,x,z] of [['西谷仓',YARD32.x,YARD32.z],['白石教堂',9,-96],['风车岭',-23,-34],['双溪桥',-10,-46],['麦田小径',-20,16],['苹果园',34,-20]]){
  ink.strokeStyle='#ffeec4';ink.lineWidth=1.4;ink.strokeText(name,x,z);
  ink.fillStyle='#634529';ink.fillText(name,x,z)
 }
 if(points?.length){
  ink.lineCap='round';ink.beginPath();
  let previous;
  for(const [x,z] of points){
   if(!previous||Math.hypot(x-previous[0],z-previous[1])>7)ink.moveTo(x,z);
   else ink.lineTo(x,z);
   previous=[x,z]
  }
  stroke(1.65,'#fff6d8');ink.setLineDash([1.4,1.7]);stroke(.94,'#963726');
  const [x,z]=previous;
  mark(x,z,3.6,'#88321d');mark(x,z,3,'#fff6db');mark(x,z,2.3,'#c23825')
 }
 ink.restore()
}
