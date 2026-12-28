// The crossing is free play. Only the sentry's acknowledgement ends a run.
let arrival35=null,replay35=false,keepsake35=null;
const practice35=()=>frontTrial35||drill32||trial34;
function syncMusic35(){
 const a=$('#score35');
 $('#mute35').textContent=params.sound?'静音':'开启声音';
 if(!a?.play)return;
 if(document.hidden||!params.sound||!(arrival35||atHome35)){
  a.pause();return
 }
 a.volume=.76;
 if(a.paused&&!a.ended)a.play()?.catch(()=>{})
}
function playScore35(film=false){
 const a=$('#score35');
 if(a?.play){
  // Let a short approach carry straight into the first shot. If the player
  // stayed outside listening, return to the lead-in for the reunion.
  if(!film||a.currentTime>11||a.ended)a.currentTime=film?6:0
 }
 syncMusic35()
}
function stopHome35(){
 arrival35=null;replay35=atHome35=false;
 document.body.classList.remove('arrival35');
 $('#scene35').hidden=$('#album35').hidden=true;
 resetHome35();syncMusic35()
}
function meet35(){
 if(isDead32()||locked()||!friendly35()||life.field31?.captive||
  Math.hypot(player.x,player.z+189.6)>3.3||!ownsRun32())return;
 traceTravel32(true);
 const trip=march35(),f=life.field31;
 ending32={won:true,area:'三连驻地',reason:'平安归队',path:trip.path,bridge:trip.bridge,
  time:life.time,steps:Math.round(life.trek),captures:f.captures||0,escapes:f.escapes||0,
  trail:life.trail32,meals:life.meals||0,fires:trip.fires,showers:trip.showers,
  intel:intelCount35(),points:skills33().map?.points.length||0,empty:!!f.disarmed,
  look:confirmedLook34(),seed:body34().seed,
  down:front31.ai.units.filter(e=>e.hp<=0).length,letter:known35('letter')};
 // Retire the slot before the first shot, even if the tab closes mid-film.
 try{writeRun32({ending:ending32,sound:params.sound},true)}
 catch{canSave=false}
 keepsake35=ending32;
 try{localStorage.setItem(SAVE+'.win35',JSON.stringify(ending32))}catch{}
 endSurvey33();still();task=routePlan=nearSite=null;
 resetGunTimers();params.carry=params.run=params.crouch=false;updateToggles();
 document.body.classList.remove('clean','armedPlay','looking','mouseLook','sniping','glass');
 replay35=true;startFilm35()
}
function startFilm35(){
 releasePointer351();
 if(!ending32?.won||!replay35)return;
 if(!atHome35){
  life.time=ending32.time;
  body34().seed=ending32.seed;
  setLook32(ending32.look);
  Object.assign(player,{x:0,z:-189.6,y:floorAt(0,-189.6)});
  hero.position.set(0,player.y,player.z);
  atHome35=true
 }
 arrival35={t:0,last:null,burn:0};
 panel='cinema35';document.body.classList.add('arrival35');
 $('#album35').hidden=$('#title35').hidden=true;$('#scene35').hidden=false;
 $('#dip35').style.opacity=0;$('#line35').textContent='';
 $('#skip35').focus();if(bus)bus.gain.value=params.sound?.19:0;
 playScore35(true);
 if(paused32){paused32=false;requestAnimationFrame(game)}
}
function film35(t){
 const a=arrival35;
 if(!a){paused32=true;return}
 if(document.hidden){a.last=null;requestAnimationFrame(game);return}
 const dt=a.last==null?0:clamp((t-a.last)/1000,0,1);
 a.last=t;a.t+=dt;clock+=dt;
 const u=a.t;
 if(u>=23){restoreAlbum35();paused32=true;return}
 for(const fn of moving)fn(clock,dt);
 homeFrame35(dt,a);updateCutaway();
 daylight(hourOfDay(),clock,false);
 const w=weather34(),settle=clamp((u-4)/5,0,1);
 weatherFX34({...w,rain:w.rain*(1-.90*settle),mist:w.mist*(1-.80*settle)},dt);
 if(u>7&&params.sound&&(a.burn-=dt)<0){a.burn=.28+Math.random()*.52;fireCrackle()}
 $('#dip35').style.opacity=clamp(1-Math.abs(u-7)*1.65,0,1);
 $('#line35').textContent=u<.42?'':u<2.43?'「是三连的吗？」':u<4.33?'「三连一排，归队。」':
  u<6.4?'「回来就好。」':u>7.8&&u<10.48?'「快，趁热喝。」':'';
 $('#title35').hidden=u<16.9;$('#title35').style.opacity=clamp((u-16.9)/2.3,0,1);
 renderer.shadowMap.needsUpdate=true;
 renderer.render(scene,camera);requestAnimationFrame(game)
}
function restoreAlbum35(){
 if(!ending32?.won)return;
 arrival35=null;panel='album35';
 replay35=!!ending32.look;
 document.body.classList.add('arrival35');
 $('#scene35').hidden=true;
 if(bus)bus.gain.value=0;
 showAlbum35(ending32,false)
}
function archiveButton35(){
 return keepsake35?.won&&!practice35()?'<button id="archive35" class="openNotes33">上次归队的纪念册　›</button>':''
}
function bindArchive35(){
 const b=$('#archive35');
 if(b&&keepsake35)b.onclick=()=>showAlbum35(keepsake35,true)
}
function showAlbum35(e,archive){
 const path=Object.hasOwn(routeNames35,e.path)?routeNames35[e.path]:'北坡',
  point=(name,n,unit=' 次')=>'<div><dt>'+name+'</dt><dd>'+Math.max(0,Math.round(n)||0)+unit+'</dd></div>';
 $('#album35').hidden=false;
 $('#where35').textContent='第 '+(1+Math.floor(e.time/24))+' 天　'+timeStr(e.time)+'　·　'+path;
 $('#letter35').textContent=(e.letter?'爸，信我收到了。':'家里一切都好吗？')+
  (e.escapes?'从谷仓逃出来的时候，我以为再也见不到大伙了。':e.showers?'雨把衣服浇透了，走到这儿才觉得暖和。':'过了'+path+'，我又看见了咱们的蓝白旗。')+
  (e.empty?'枪没能带回来，大伙却只顾着给我盛汤。':'大伙挪了挪，给我空出了火堆旁的老位置。')+'我平安到了。';
 $('#counts35').innerHTML=point('走过',e.steps,' 米')+point('收集情报',e.intel,' 条')+point('地图标记',e.points,' 处')+
  point('遇雨',e.showers)+point('生火',e.fires)+point('吃过热饭',e.meals,' 顿')+
  point('被俘',e.captures)+point('逃脱',e.escapes)+point('击退守军',e.down,' 名');
 $('#storage35').textContent=archive?'上次归队的记录。本次旅程仍在继续。':practice35()?'本次为独立演练，正式存档不变。':
  canSave?'纪念册已保存在此浏览器。重新出发后可从时钟页回看。':'此浏览器暂时无法保存，离开前请保留纪念册截图。';
 $('#path35').innerHTML=sketch35(e);
 $('#repeat35').hidden=archive||!replay35;
 $('#again35').textContent=archive?'返回旅程':practice35()?'重新演练':'重新出发';
 $('#again35').onclick=archive?()=>{$('#album35').hidden=true;panelClose()}:newRun32;
 $('#album35').scrollTop=0;$('#caption35').focus()
}
function initReturn35(){
 try{keepsake35=JSON.parse(localStorage.getItem(SAVE+'.win35'))}catch{}
 $('#status').append($('#story35'));
 $('#story35').onclick=()=>{if(!locked()&&!isDead32())openIntel35()};
 // Give the score a second chance if a mobile browser required a tap.
 document.addEventListener('pointerdown',()=>{if(atHome35&&$('#score35').paused)syncMusic35()},{passive:true});
 $('#mute35').onclick=()=>{
  params.sound=!params.sound;
  if(params.sound)audioOn();if(bus)bus.gain.value=params.sound?.19:0;
  updateToggles();syncMusic35()
 };
 $('#repeat35').onclick=startFilm35;$('#skip35').onclick=restoreAlbum35;
 document.addEventListener('visibilitychange',()=>{
  if(arrival35)arrival35.last=null;
  syncMusic35()
 })
}
// Draw real samples on a north-up endpaper. Don't join teleports to the barn.
function sketch35(e){
 const xy=(x,z)=>[Math.round(196+x*1.85),Math.round(392+z*1.76)];
 const trail=(Array.isArray(e.trail)?e.trail:[]).filter(p=>Number.isFinite(p?.[0])&&Number.isFinite(p?.[1]));
 let route='',shore='',wood='',cottages='';
 for(const [i,p] of trail.entries()){
  const q=trail[i-1];route+=(!q||Math.hypot(q[0]-p[0],q[1]-p[1])>10?'M':'L')+xy(...p)
 }
 for(let x=-90;x<66;x+=2)shore+=(shore?' L':'M')+xy(x,river(x));
 for(const [x,z] of [[-60,-159],[-42,-167],[-45,-148],[-24,-151],[-27,-132],[-49,-120],[33,-168],[51,-133],[-61,-62],[44,-47],[51,-35],[-57,14],[-48,18],[39,17]]){
  wood+='<g transform="translate('+xy(x,z)+')"><path d="M0 -12L8 3H-8Z" fill="#5c8568" stroke="#597258"/><path d="M0 2V7" stroke="#805234" stroke-width="2"/></g>'
 }
 for(const [x,z] of [[-70,-12],[14,-6],[24,-9],[-8,-64],[11,-80],[23,-65],[34,-76]])
  cottages+='<g transform="translate('+xy(x,z)+')" stroke="#915437"><rect x="-8" y="-4" width="16" height="11" fill="#f1cf91"/><path d="M-10 -3L-1 -12L10 -3Z" fill="#b66545"/></g>';
 const start=trail.length?xy(...trail[0]):[196,420];
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 476" role="img" aria-label="旅程足迹">'+
 '<defs><pattern id="grid35" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M0 19V0H19" stroke="#a28252" stroke-width=".7" fill="none"/></pattern></defs>'+
 '<rect width="340" height="476" rx="6" fill="url(#grid35)" opacity=".33"/>'+
 '<path d="M19 126Q35 38 115 30T297 47Q365 94 281 166T39 174Z" fill="#9cae79" opacity=".36"/>'+
 '<path d="M28 392Q81 296 164 350T300 358L298 438Q130 525 28 392Z" fill="#ecbd5e" opacity=".4"/>'+
 '<path d="M92 132H300" stroke="#8a553a" stroke-width="4" stroke-dasharray="12 5"/>'+
 '<path d="M196 53V154Q192 194 207 255L209 311Q200 381 196 424" stroke="#dbb170" stroke-width="8" fill="none"/>'+
 '<path d="'+shore+'" stroke="#6aa8b6" stroke-width="12" opacity=".82" fill="none"/>'+
 bridges.map(b=>'<path d="M'+xy(b.x,b.z-6)+'v21" stroke="#896443" stroke-width="10"/>').join('')+
 wood+cottages+'<g fill="#664b32" font-size="14" font-weight="600"><text x="35" y="293">双溪河</text><text x="245" y="251">白石教堂</text><text x="33" y="401">西谷仓</text><text x="27" y="114">北坡</text><text x="228" y="447">风车麦田</text><text x="284" y="35">北</text><path d="M291 39L299 69L291 62L283 69Z"/></g>'+
 '<path fill="none" stroke="#fff7d3" stroke-width="6" d="'+route+'"/><path fill="none" stroke="#b34429" stroke-width="3.2" d="'+route+'" stroke-linecap="round" stroke-dasharray="5 5"/>'+
 '<circle cx="'+start[0]+'" cy="'+start[1]+'" r="5" fill="#d56042" stroke="#fff0bc" stroke-width="2"/>'+
 '<g transform="translate(185 16)">'+messageFlag35+'</g><text x="120" y="48" fill="#35676b" font-weight="bold" font-size="16">三连驻地</text></svg>'
}
