// Watercoloured icons for the small travel watch and the forecast.
function iconSky34(k,h){
 const night=h<5||h>=19.6,storm=k==='storm',sun=k==='sun',fog=k==='mist';
 const cx=sun?24:17,cy=sun?24:17;
 const orb=night?'<path fill="#ffe492" d="M30 6a17 17 0 1 0 11 23A17 17 0 0 1 30 6Z"/><path fill="#fff1bb" d="m36 8 2 5 5 2-5 1-2 6-2-6-4-1 4-2z"/>':
  '<g transform="translate('+cx+' '+cy+')"><g stroke="#db9135" stroke-width="2.8">'+Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+')" d="M0-17V-21"/>').join('')+'</g><circle fill="#ffce4f" r="13.7"/><path stroke="#fff7c6" stroke-width="3" d="M-8-3Q-6-8 0-9"/></g>';
 const cloud='<path fill="'+(storm?'#8da5b9':'#e9f5f8')+'" d="M11 32a8 8 0 1 1 1-16c4-13 23-12 25 1a7.5 7.5 0 0 1 0 15Z"/><path stroke="'+(storm?'#d7ecf1':'white')+'" stroke-width="3" d="M17 16q4-7 12-4"/>';
 return '<svg class="itemArt sky34" viewBox="0 0 48 48" fill="none" stroke="#694537" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+
  (sun||k==='cloud'?orb:'')+(sun?'':'<g transform="translate(0 '+(k==='cloud'?6:1)+')">'+cloud+'</g>')+
  (k==='rain'||storm?'<path stroke="#3694bd" stroke-width="3" d="M14 37l-3 5m13-5-4 7m14-7-3 5'+(storm?'M8 36l-2 4m34-4-3 6':'')+'"/>':fog?'<path stroke="#6e9592" stroke-width="3" d="M5 27h25m-15 7h29M4 41h26"/>':'')+'</svg>'
}
const nameSky34=(k,h)=>k==='sun'&&(h<5||h>=19.6)?'晴夜':k==='mist'&&h>10?'雾气':skyNames34[k];
function advice34(){
 if(ridge41.status==='play'){
  if(body34().temp>=37.9)return '找掩体歇一下，背包里的水可以解渴。';
  if(damp34()>=25)return '湿衣会带走热量，尽量沿干地走。';
  if(weather34().mist>.38)return '雾里看不远，留意脚步和警哨。';
  return '地图和背包暂停时间，包扎时岗哨仍会移动。'
 }
 const w=weather34(),b=body34();
 if(b.temp>=37.9)return '慢下来，喝水或换薄衬衫。';
 if(b.temp<35.8)return '换干衣、靠近炉火，或喝热汤。';
 if(b.blanket)return '旧毯挡风保暖，取回装备时放下。';
 if(damp34()>=25)return '湿衣会带走热量。在壁炉边烘干备用外套。';
 if(indoors())return '按 B 翻找衣柜，可换装或寄存衣物。';
 if(w.rain>.07)return '雨声能掩盖脚步。换风衣或进屋避雨。';
 if(w.mist>.38)return '雾中能见度低，留意桥梁与屋顶。';
 return '靠近农舍，进屋后按 B 翻找衣柜。'
}
function weatherHUD34(){
 const w=weather34(),b=body34(),h=hourOfDay();
 const icon=$('#dayPic'),key=w.kind+(h<5||h>=19.6?'moon':'day');
 if(icon.dataset.sky!==key){icon.dataset.sky=key;icon.innerHTML=iconSky34(w.kind,h)}
 const short=innerWidth<800||innerHeight<550;
 put('#place',(short?'':region()+' · ')+nameSky34(w.kind,h)+' '+Math.round(w.temp)+'°');
 const cold=b.temp<36,hot=b.temp>=37.5,wet=damp34()>18,tag=$('#feeling34');
 tag.hidden=!(wet||cold||hot||b.blanket);
 if(!tag.hidden){
  tag.dataset.tone=hot?'hot':cold?'cold':'damp';
  put('#feeling34',(cold||hot?comfort34(b.temp):b.blanket?'披着旧毯':'衣物潮湿')+
   (wet?'　'+Math.round(damp34())+'%':'　'+b.temp.toFixed(1)+'°'))
 }
 $('#trialSky34').hidden=!trial34||!!life.field31?.captive;
 if(indoors())noteHome34()
}
function noteHome34(){
 const b=body34(),i=life.room;
 // Visits note only the player's own deposits, never the contents of unopened chests.
 const sig=Object.keys(kit34().stock).filter(k=>kit34().stock[k]===i).join('|');
 const v=b.visits[i];
 if(!v||v.sig!==sig||life.time-v.time>.05)b.visits[i]={time:life.time,sig,items:locker34(i)};
 const m=skills33().map;
 if(m)(m.shelters??={})[i]=b.visits[i].time
}
function homeNote34(p){
 if(p.kind!=='house'||!p.id)return '';
 const i=+p.id.slice(4),v=body34().visits[i];
 if(!v&&!life.visits[i])return '';
 return '。可避雨 · 有壁炉和木床'+(v?.items.length?'。寄存了'+v.items.join('、'):'')
}
function comfortPanel34(){
 const b=body34(),w=weather34(),t=b.temp;
 const wet=Math.round(kit34().wet[wearing.coat]);
 return '<div class="core34" data-tone="'+(t>=37.5?'hot':t<36?'cold':'fine')+'">'+
  '<div><b>体温 '+t.toFixed(1)+'° · '+comfort34(t)+'</b><span>'+ (b.heat>.15?'靠近火源':b.shelter?'避雨中':skyNames34[w.kind]+' '+Math.round(w.temp)+'°')+'</span></div>'+
  '<div class="tempBar34"><i style="left:'+clamp((t-32)/10*100,2,98)+'%"></i></div>'+
  '<small>'+wardrobe.coat.labels[wearing.coat]+' 湿 '+wet+'%　身体 '+Math.round(b.wet)+'%'+(b.warmUntil>life.time?'　热食暖身':'')+'</small><p>'+advice34()+'</p></div>'
}
function forecast34(){
 const w=weather34(),t=life.time;
 const times=[0,.5,1,2];
 let content='<div class="forecast34">'+times.map((d,i)=>{
  const v=weatherAt34(t+d,trial34?body34().force:null);
  return '<div><small>'+(i?timeStr(t+d):'此刻')+'</small>'+iconSky34(v.kind,(t+d)%24)+'<b>'+Math.round(v.temp)+'°</b><span>'+nameSky34(v.kind,(t+d)%24)+'</span></div>'
 }).join('')+'</div>';
 if(trial34){
  content+='<h3>天气体验 · 不影响正式旅程</h3><div class="trialGrid34">'+
   Object.entries(skyNames34).map(([k,n])=>'<button data-weather="'+k+'" aria-pressed="'+(body34().force===k)+'">'+n+'</button>').join('')+'</div>'
 }
 return content
}
function bindForecast34(){
 if(!trial34)return;
 for(const button of document.querySelectorAll('[data-weather]'))button.onclick=()=>{
  const b=body34();b.force=button.dataset.weather;
  panelClose();awake();say('体验 · '+skyNames34[b.force]+'　按 T 切换天气',2)
 }
}
function startWeather34(){
 document.body.classList.add('weatherTrial34');
 const b=body34();b.force='rain';params.carry=false;
 for(const e of front31.ai.units){e.hp=0;e.mode='down';front31.actors[e.id].down=1}
 supplyTrial34();updateToggles();
 $('#trialSky34').onclick=clockMenu;
 say(innerWidth<850?'天气体验 · 点左上角切换天气 · 不存档':'天气体验 · T 切换天气　B 换衣　此处不存档',3.5)
}
function restInfo34(s){
 const w=weather34(),b=body34(),camp=s.kind==='camp',fire=camp?s:roomFire;
 const heat=burnLeft(fire),danger=camp&&[0,.5,1,1.5,2].some(d=>weatherAt34(life.time+d,trial34?b.force:null).rain>.7);
 return '<div class="core34"><div><b>'+nameSky34(w.kind,hourOfDay())+' '+Math.round(w.temp)+'°</b><span>体温 '+b.temp.toFixed(1)+'°</span></div>'+
 '<small>'+(camp?'营火':'壁炉')+(heat?'剩 '+heat.toFixed(1)+' 小时':'已熄灭')+'　衣物湿度 '+Math.round(damp34())+'%</small>'+
 '<p>'+(danger?'大雨可能浇灭营火，建议进屋。':damp34()>30?'建议先换干衣或烤火。':'体温异常或露宿时火灭会提前醒来。')+'</p></div>'
}
function warmOptions34(s){
 const b=body34(),room=s.kind==='hearth',lit=burnLeft(s)>0;
 let options='<div class="fireside34"><button id="warm34" '+(!lit?'disabled':'')+'>坐下烤火 · 20 分钟</button>';
 if(room){
  const clothes=carriedCoats34().filter(i=>i<3&&i!==wearing.coat&&kit34().wet[i]>1);
  if(b.rack)options+='<button id="collect34">收回'+wardrobe.coat.labels[b.rack.coat]+' · 湿 '+Math.ceil(kit34().wet[b.rack.coat])+'%</button>';
  else if(!clothes.length)options+='<small>换下湿外套后，可在壁炉旁挂起烘干。</small>';
  else for(const i of clothes)options+='<button data-dry="'+i+'" '+(!lit?'disabled':'')+'>挂起'+wardrobe.coat.labels[i]+' · '+Math.round(kit34().wet[i])+'%</button>'
 }else if(weather34().rain>.12)options+='<small>雨中柴火消耗更快，大雨会浇灭营火。</small>';
 for(const id of Object.keys(cookbook)){
  if(getQty(id)&&!hotFood34(id))options+='<button data-reheat="'+id+'" '+(burnLeft(s)<.12?'disabled':'')+'>加热'+labelOf(id)+'</button>'
 }
 return options+'</div>'
}
function bindWarm34(s){
 if(s.kind==='hearth'&&body34().rack)$('#collect34').onclick=()=>{
  const rack=body34().rack;
  if(!rack)return;
  taskStart('dry34',1.4,'收回'+wardrobe.coat.labels[rack.coat],s,null,()=>{
   body34().rack=null;say('已收回 · '+wardrobe.coat.labels[rack.coat])
  },{coat:rack.coat})
 };
 $('#warm34').onclick=()=>{
  if(!burnLeft(s))return;
  if(fieldDanger31())return say('先甩开附近的追兵。');
  taskStart('warm34',4.5,'伸手取暖',s,null,()=>say((burnLeft(s)?'暖和了一些':'火已熄灭')+' · 体温 '+body34().temp.toFixed(1)+'°'),{hours:1/3})
 };
 for(const el of document.querySelectorAll('[data-dry]'))el.onclick=()=>{
  const coat=+el.dataset.dry;
  if(!indoors()||!burnLeft(s)||body34().rack||wearing.coat===coat||!carriedCoats34().includes(coat))return;
  taskStart('dry34',2.1,'挂起'+wardrobe.coat.labels[coat],s,null,()=>{
   body34().rack={room:life.room,id:s.id,coat};say('烘干后自动收回。可以坐下烤火，或在屋内休息。')
  },{coat})
 };
 for(const el of document.querySelectorAll('[data-reheat]'))el.onclick=()=>{
  const id=el.dataset.reheat;
  if(!getQty(id)||burnLeft(s)<.12)return;
  taskStart('cook',2.8,'热一热'+labelOf(id),s,id,()=>{
   if(tickLife(.1)){
    if(burnLeft(s))heatMeal34(id);
    say(burnLeft(s)?'热好了 · '+labelOf(id):'火熄灭了，食物还是凉的。')
   }
  })
 }
}
let dryingProp34;
function dryingFrame34(){
 if(dryingProp34)dryingProp34.visible=false;
 if(!indoors())return;
 const a=body34().rack||((task?.kind==='dry34'&&task.u>=.72)?task:null);
 if(!a||a.room!=null&&a.room!==life.room)return;
 if(!dryingProp34){
  const rack=dryingProp34=group(houseRoot,-1.05,0,-4.16);
  const post=0x865635;
  for(const side of [-1,1]){
   box(rack,post,side*.5,.79,0,.074,1.57,.08);
   box(rack,post,side*.5,.063,0,.12,.12,.5)
  }
  box(rack,post,0,1.56,0,1.18,.082,.074);
  rack.userData.fabric=[0x828039,0x456882,0xe5a337].map(col=>{
   const g=group(rack);
   box(g,col,0,1.017,0,.634,1.088,.225,.044,.012);
   for(const side of [-1,1]){
    const arm=box(g,col,side*.36,1.18,.08,.197,.64,.18,.035,.009);arm.rotation.z=side*.19;
    box(g,0xc58e54,side*.215,1.54,.132,.075,.142,.057)
   }
   box(g,0x825339,0,1,.12,.024,1.015,.02);
   for(let j=0;j<4;j++)oval(g,0xf3c880,0,.61+j*.216,.14,.037,.037,.02,.004);
   return g
  })
 }
 dryingProp34.visible=true;
 dryingProp34.userData.fabric.forEach((g,i)=>g.visible=i===a.coat)
}
