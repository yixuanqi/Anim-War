// Observation never opens a pause menu. The previous carry state is restored
// on every exit, including capture, loss of focus, writing and room changes.
let survey33=null,book33=false,holdQ33=0;
function endSurvey33(){
 const v=survey33;if(!v)return;
 survey33=null;holdQ33=0;
 if(v.life===life){
  params.carry=v.carry&&canArm32();
  rig.wanted=v.zoom;rig.targetPitch=clamp(rig.targetPitch,-.18,1.02);
  updateToggles()
 }
 document.body.classList.remove('survey33');$('#lens33').hidden=true;
 $('#observe33').setAttribute('aria-pressed','false')
}
const compassWord33=angle=>['北','东北','东','东南','南','西南','西','西北'][(Math.round(angle*4/PI)%8+8)%8];
const azimuth33=p=>Math.atan2(p.x-player.x,player.z-p.z);
const atNight33=()=>hourOfDay()>=20||hourOfDay()<4.5;
function toggleSurvey33(){
 if(survey33){endSurvey33();return}
 if(!readied||combat.range||isDead32()||locked()||indoors()||life.field31?.captive)return;
 awake();still();routePlan=null;
 survey33={life,carry:params.carry,zoom:rig.wanted,id:'',elapsed:0,quiz:null,needle:false,target:null,hold:0};
 // Keep the ear tips below the observation bracket at the standard pitch.
 params.carry=false;rig.wanted=.918;rig.targetPitch=clamp(rig.targetPitch,-.15,.26);
 document.body.classList.remove('clean');document.body.classList.add('survey33');updateToggles();
 $('#observe33').setAttribute('aria-pressed','true');
 $('#lens33').hidden=false;$('#message').hidden=true;
 view33(0)
}
function sightSites33(){
 const kinds={door:'house',well:'well',camp:'camp',apple:'fruit',berry:'fruit',crate:'box',wood:'wood'};
 const list=[];
 for(const o of outsideStops){
  const kind=kinds[o.kind];if(!kind)continue;
  const {x,z}=kind==='house'?farmSites[o.index]:{x:o.fx,z:o.fz};
  const size=kind==='house'?7:kind==='fruit'&&o.kind==='apple'?1:.8;
  const prop=props2.find(p=>p.s===o);
  list.push({id:o.id,label:o.label,kind,x,z,size,y:o.y+(kind==='camp'?.93:0),model:prop?.g})
 }
 for(const [id,kind,label,x,z,size,h] of [
  ['mill','mill','风车岭',-23,-29,3.45,8.3],['church','church','白石教堂',10,-88,9,14],
  ['main','bridge','双溪大桥',7,river(7),1,1.5],['west','bridge','西侧小桥',-29,river(-29),1,1.5],
  ['barn','barn','西谷仓',-78,-3,7,5]
 ])list.push({id,kind,label,x,z,size,y:floorAt(x,z)+h});
 return list.concat(scoutSites35())
}
let sites33;
function inSight33(p){
 const d=gapTo(p),eye=V(player.x,player.y+1.95-.42*motion.low,player.z);
 const goal=V(p.x,p.y,p.z);
 if(d>1){
  const t=Math.max(.02,1-(p.size||0)/d);
  goal.lerpVectors(eye,goal,t);
  if(segmentObstruction(eye,goal)<.999)return false;
  for(let i=2;i<d*t-1;i+=1.65){
   const x=mix(eye.x,p.x,i/d),z=mix(eye.z,p.z,i/d);
   if(floorAt(x,z)>mix(eye.y,p.y,i/d)+.2)return false
  }
 }
 return true
}
function targets33(){
 const s=skills33(),list=[],night=atNight33();
 sites33??=sightSites33();
 const all=sites33.concat(front31.ai.units.filter(e=>e.hp>0).map(e=>({...post33(e),y:e.y+1.8,size:.23})));
 for(const p of all){
  if(p.model&&!p.model.visible)continue;
  const d=gapTo(p),offset=Math.abs(vAngle(azimuth33(p)+rig.rot)),post=p.kind==='post';
  const landmark=['mill','church','barn','pennant'].includes(p.kind),place=landmark||p.kind==='house';
  const dist=(night?(landmark?32:post?22:18):landmark?90:post?48:place?45:35)*watchDistance34();
  if(d>dist||offset>(d<3.8?PI:d<8?.78:.33))continue;
  const pos=V(p.x,p.y,p.z).project(camera);
  if(d>=4&&(pos.z>1||pos.z< -1||Math.abs(pos.y)>.96||Math.abs(pos.x)>.98))continue;
  const seen=s.map?.points.some(q=>q.id===p.id);
  const can=post||d<=(s.cart>=2?dist:place?16:12);
  const score=offset*1.8+d*.019+(can?0:.42)+(post?.15:0)+(seen?.37:0)+(d<4?-.68:0);
  list.push({...p,d,pos,post,can,seen,landmark,score})
 }
 return list.sort((a,b)=>a.score-b.score).filter(inSight33)
}
function nextSite33(){
 const v=survey33;
 if(!v||v.quiz||v.needle||v.list.length<2)return;
 const i=v.list.findIndex(p=>p.id===v.id);
 v.choice=v.list[(i+1)%v.list.length].id;view33(0)
}
function blockedSky34(){const w=weather34();return w.cloud>.67||w.mist>.38}
function calibration33(v){
 if(blockedSky34()){
  const p=v.list?.find(p=>p.landmark||p.kind==='bridge'||p.kind==='house'&&life.visits[+p.id.slice(4)]);
  return p?{method:'地标',clue:p.label+'在你'+compassWord33(azimuth33(p))+'方，记住它的位置。'}:
    {method:'地标',ready:false,clue:'天光被遮住了，寻找桥、风车、教堂或去过的农舍。'}
 }
 if(atNight33()){
  const face=v.skyVisible&&Math.abs(vAngle(rig.rot))<.32;
  return {method:'星光',clue:'北极星在北方，是天边有四道光芒的亮星。',ready:face}
 }
 const p=v.list?.find(p=>p.landmark&&Math.abs(vAngle(azimuth33(p)+rig.rot))<.25);
 if(p)return {method:'地标',clue:p.label+'在你'+compassWord33(azimuth33(p))+'方，记住它的位置。'};
 const sun=daylightVector33(hourOfDay());
 const angle=Math.atan2(sun.x,-sun.z);
 if(Math.abs(vAngle(angle+rig.rot))<.4)return {method:'太阳',clue:'此刻太阳在'+compassWord33(angle)+'方，转身找北。'};
 return {method:'影子',clue:'此刻影子指向'+compassWord33(angle+PI)+'方，以它为参照找北。'}
}
function faceNorth33(){
 const v=survey33;if(!v||v.needle)return;
 if(!v.quiz){
  const q=calibration33(v);
  if(q.ready===false)return say(q.clue,2.7);
  v.quiz={...q,start:clock,from:rig.rot};v.hold=0;view33(0);return
 }
 const q=v.quiz,s=skills33();
 if(v.hold<.65)return say('先停稳，等方位线合拢。',1);
 const err=vAngle(rig.rot);
 if(Math.abs(err)>PI/7){
  v.hold=0;
  return say(Math.abs(err)>PI*.7?'方向相反，试试转过身。':err>0?'偏西了，向右转一些。':'偏东了，向左转一些。',1.6)
 }
 const unique=s.fixes.every(f=>gapTo(f)>=15);
 if(unique&&s.fixes.length<2)s.fixes.push({x:player.x,z:player.z});
 if(!s.methods.includes(q.method))s.methods.push(q.method);
 if(q.method==='星光')s.night=true;
 v.quiz=null;v.hold=0;
 checkSkills33();remember();
 say('找准北方 · '+q.method+'辨向'+(s.nav?'':unique?'  1 / 2，换个位置再试':'  离上次地点至少 15 米再试'),2.7)
}
function startSketch33(title,done){
 if(locked()||isDead32()||life.field31.captive||combat.range)return;
 endSurvey33();
 const strain=(life.health<45?.9:0)+(life.energy<14?.7:0);
 taskStart('plot33',3+strain,title,null,null,done,{hp:life.hp});
 pencil33()
}
function cancelSketch33(text='收起画本'){
 if(task?.kind!=='plot33')return;
 $('#abort33').hidden=true;task=null;document.body.classList.remove('busy');$('#actionBar').hidden=true;say(text,1.45)
}
function drawSite33(){
 const v=survey33;if(!v||v.needle)return;
 if(v.quiz){v.quiz=null;view33(0);return}
 const p=v.target;
 if(!skills33().map)return say('地图被收走了，进农舍按 M 领取绘图纸。');
 if(!p||!p.can)return say('靠近目标再记录，熟练后可以远距离测绘。');
 if(v.elapsed<studyTime33())return say('稳住视线，再看一会儿。',1);
 // Freeze the observation, never a live reference to a moving sentry.
 const shot={id:p.id,x:p.x,z:p.z,label:p.label,kind:p.kind};
 startSketch33('绘制 · '+p.label,()=>{
  recordPoint33(shot);
  const n=skills33().kinds.length;
  say('已记下'+p.label+' · '+(n<3&&shot.kind!=='post'?'地点种类 '+n+' / 3 · ':'')+'按 M 查看地图');pencil33()
 })
}
function studyTime33(){return .55+(life.health<45?.45:0)+(life.energy<14?.25:0)+motion.run*.35}
function view33(dt){
 const v=survey33;if(!v)return;
 if(v.life!==life||indoors()||combat.range||locked()||life.field31?.captive||isDead32()){
  endSurvey33();return
 }
 const s=skills33(),q=v.quiz;
 const old=v.id;
 v.list=targets33();
 const chosen=v.choice&&v.list.find(p=>p.id===v.choice);
 if(!chosen)v.choice=null;
 const p=v.target=chosen||v.list[0];v.id=p?.id;
 $('#nextSite33').hidden=!!q||v.needle||v.list.length<2;
 v.elapsed=old===v.id&&motion.move<.25?v.elapsed+dt:0;
 const ready=v.elapsed>=studyTime33();
 if(ready&&p)scoutReport35(v,p);
 const sky=atNight33()?polaris33:daylightVector33(hourOfDay());
 const skyPos=camera.position.clone().addScaledVector(sky,100).project(camera);
 const onSky=v.skyVisible=!blockedSky34()&&skyPos.z>0&&skyPos.z<1&&Math.abs(skyPos.x)<.95&&Math.abs(skyPos.y)<.93;
 const h=$('#target33'),dir=$('#fix33');
 h.hidden=true;
 function mark(pos,label){
  if(Math.abs(pos.y)>.95||Math.abs(pos.x)>.96||pos.z<0||pos.z>=1)return;
  h.hidden=false;h.style.left=clamp(50+pos.x*50,12,88)+'%';h.style.top=clamp(50-pos.y*50,19,75)+'%';h.textContent=label
 }
 const bearing=(Math.round(-rig.rot*180/PI)%360+360)%360;
 dir.hidden=!!q||!(s.nav||v.needle);
 if(!dir.hidden)dir.textContent='◆  '+compassWord33(-rig.rot)+(v.needle||s.nav>=3?'   '+bearing+'°':'')+'  ◆';
 $('#needle33').hidden=!v.needle;
 $('#needle33 svg').style.transform='rotate('+(rig.rot*180/PI)+'deg)';
 const needle=$('#checkNeedle33');needle.hidden=!s.compass||!!q;
 needle.textContent=v.needle?'收起指南针':'指南针';
 let title,hint;
 if(v.needle){
  title='黄铜指南针 · '+compassWord33(-rig.rot)+' '+bearing+'°';
  hint='红针指北。收起指南针再凭地标练习辨向。'
 }else if(q){
  v.hold=motion.move>.12||Math.abs(vAngle(rig.rot-rig.targetRot))>.04?0:v.hold+dt;
  title='转向北方 · '+q.method+'辨向';hint=q.clue;
 }else{
  const clue=calibration33(v);
  if(p&&(chosen||!onSky||Math.abs(skyPos.x)>.21))mark(p.pos,p.label);
  else if(onSky)mark(skyPos,atNight33()?'北极星':'太阳');
  title=p?p.label+(p.seen?' · 已记录':'')+(s.nav>=3?'  '+Math.round(p.d)+' 米':''):'环顾四周';
  if(p&&!p.seen&&known35(scoutKey35(p)))title+=' · 已确认';
  hint=p?.report&&known35(p.report)?intelText35(p.report):!s.map?'进农舍按 M 补领绘图纸。':p&&!p.can?'再靠近些，熟练后可在远处测绘。':
    p?.post?'只记下目击位置，狼兵还会移动。':clue.ready===false?clue.clue:clue.method==='星光'?'寻找有十字光芒的北极星。':(pointer351.desktop?(pointer351.state==='fallback'?'右键拖动观察':'移动鼠标观察'):'拖动观察')+'，借'+clue.method+'辨认北方。'
 }
 put('#viewTitle33',title);put('#viewHint33',hint);
 $('#north33').hidden=$('#plot33').hidden=v.needle;
 $('#north33').disabled=!!q&&v.hold<.65;
 $('#plot33').disabled=!q&&(!p?.can||!s.map||!ready);
 put('#plotName33',q?'返回':!p?.can||!s.map?'速写':!ready?'观察中':p.seen?'更新':'速写');
 put('#northName33',q?v.hold>=.65?'确认北方':'停稳…':'辨北');
 $('#sight33').classList.toggle('steady',q?v.hold>=.65:!!p?.can&&ready)
}
