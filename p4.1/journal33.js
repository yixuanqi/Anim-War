// The field notebook and the map share the same pause, veil and Escape key.
const notes33={
 nav:['换了个地方，抬头再望，还是认得出北方。','沿着认准的方向走，纸上的小点真的出现在眼前。','天黑以后，星星也能领我走回来。'],
 cart:['画了三种地物。现在可以把它们之间的小路也描下来。','沿着铅笔线走回了老地方。远处的屋顶也能当作绘图的参照。','我绕过了巡逻路。涂红的地方，得留出一圈余地。'],
 sniper:['呼气时，远处的狼兵在镜中停稳了片刻。','放完那一枪，我在掩体后等到脚步声远去。','收镜，换个位置。多花一口气，从容得多。']
};
function tips33(k){
 const s=skills33();
 if(k==='sniper')return scopeTip33();
 if(k==='nav')return [
  '在野外按 Q 环顾，按 R 借影子或地标辨向，转向北方再按 R。换到 15 米外再试。已确认 '+s.fixes.length+' / 2 处。',
  '用两种线索找北，再到达地图上选定的实测地点。已用'+s.methods.join('、')+'。'+(s.visited?'已抵达目标。':'从 14 米外出发。'),
  (s.night?'已认出北极星。':'夜里找到十字亮星并用它辨北。')+(s.returned?'已重访旧地。':'在地图上选一处到过的地物，离开 14 米后再走回来。'),
  '观察时可以读出角度和距离。北极星始终指向地图上方。'
 ][s.nav];
 return [
  '靠近水井、木柴、营地等，按 Q 观察并用 E 速写。记录三种地物，已画 '+s.kinds.length+' / 3 种。',
  '在地图上开始记录，走至少 11 米后收笔。'+s.lines.length+' / 2 段不同路线。'+(s.returned?'已重访旧地。':'选到过的地物作目的地，从 14 米外走回去。'),
  s.detour?'已绕开巡逻。':'观察狼兵并速写，或用瞄准镜跟踪。接近到 18 米内，沿侧面绕到另一边，离开警戒区。全程别被追上。',
  '地图会圈出情报点周围的危险地带，并估算路线消耗。那是上次看到狼兵的地方，随时可能变化。'
 ][s.cart]
}
function notebook33(tab='return'){return showMap41();
 if(isDead32()||task||panel||combat.range||dressing)return;
 endSurvey33();still();routePlan=null;guideUp=book33=true;document.body.classList.add('reading');
 $('#guidebook').hidden=true;$('#veil').hidden=$('#journal33').hidden=false;
 const s=skills33(),m=s.map,kinds=['nav','cart','sniper'];
 $('#date33').textContent='第 '+dayNumber()+' 天　'+timeStr(life.time)+'　·　'+region();
 $('#papers33').textContent=(m?'手绘地图 · '+m.points.length+' 处地物 · '+m.routes.length+' 段路线':'图纸被扣 · 农舍可补领')+(s.compass?'　指南针在身':'');
 for(const k of ['return','sum',...kinds]){
  const btn=$('#'+k+'33');btn.setAttribute('aria-pressed',String(k===tab));
  btn.onclick=()=>notebook33(k)
 }
 const page=$('#folio33');
 const art={
  nav:'<circle cx="24" cy="26" r="18"/><path d="M19 8C13-1 35-1 29 8M24 10v4m0 24v4M8 26h4m24 0h4"/><path fill="#d36844" d="m15 37 6-15 12-7-6 15z"/><path fill="#ffedc3" d="m15 37 6-15 6 8z"/>',
  cart:'<path fill="#fce3af" d="M3 10l14-5 14 5 14-5v33l-14 5-14-5-14 5z"/><path d="M17 5v33m14-28v33"/><path stroke="#b74a29" d="M7 33q9-22 14-11t15-7m-2-3 6 5m0-6-6 7"/>',
  sniper:'<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="12"/><circle cx="24" cy="24" r="3" fill="#cb5731"/><path d="M24 1v16m0 14v16M1 24h16m14 0h16"/>'
 };
 const icon=k=>'<svg viewBox="0 0 48 48">'+art[k]+'</svg>';
 if(tab==='return')intelPage35(page,s);
 else if(tab==='sum'){
  const past=s.log.slice(0,3).map(e=>'<p><b>第 '+(1+Math.floor(e.time/24))+' 天 · '+e.area+'</b>　'+notes33[e.key][e.level-1]+'</p>').join('');
  page.innerHTML='<div class="skills33">'+kinds.map(k=>'<button id="leaf'+k+'33">'+icon(k)+'<div><b>'+skillData33[k][0]+'</b><small>'+skillData33[k][s[k]+1]+'</small></div><strong>'+ranks33[s[k]]+'　›</strong></button>').join('')+'</div>'+
   '<aside><h3>沿途见闻</h3>'+(past||'<p>队伍往北走了。只要记住风车和河流，我一定能跟上。</p><p>先找个安全的地方，画下第一处营地。</p>')+'</aside>';
  for(const k of kinds)$('#leaf'+k+'33').onclick=()=>notebook33(k)
 }else{
  const rank=s[tab],data=skillData33[tab];
  const detail=tab==='nav'?'失去地图也能辨北。收取狼兵补给时可以找到一枚指南针。':
    tab==='cart'?'野外作画需要 3 秒，虚弱或疲惫时更慢。移动会停笔。地图被收走后可以在农舍补领。':
    '冲刺后停下来，蹲下再屏息。水分、精力和健康会影响稳定性。靶场不计入旅程。';
  page.innerHTML='<div class="steps33"><h3>'+icon(tab)+data[0]+'</h3>'+ranks33.map((r,i)=>'<div class="'+(rank>=i?'learned33':'')+'"><b>'+r+'</b>'+data[i+1]+'</div>').join('')+'</div><aside><h3>'+(rank===3?'心得':'下一次尝试')+'</h3><p>'+tips33(tab)+'</p><p>'+detail+'</p></aside>'
 }
 page.scrollTop=0;
 $('#toTime33').hidden=!!life.field31?.captive;
 $('#try33').hidden=indoors()||!!life.field31?.captive||tab==='sniper'
}
function openChart33(){return showMap41();
 if(isDead32()||combat.range||task||dressing||panel)return;
 endSurvey33();routePlan=null;still();
 document.body.classList.add('reading');guideUp=true;book33=false;
 $('#journal33').hidden=true;$('#guidebook').hidden=$('#veil').hidden=false;drawMap()
}
function initCraft33(){
 $('#abort33').onclick=()=>cancelSketch33();
 $('#abandon33').onclick=()=>{
  const m=skills33().map;
  if(m?.recording){m.recording=null;remember();drawMap()}
 };
 $('#observe33').onclick=toggleSurvey33;
 $('#exitView33').onclick=endSurvey33;
 $('#nextSite33').onclick=nextSite33;
 $('#plot33').onclick=drawSite33;
 $('#north33').onclick=faceNorth33;
 $('#checkNeedle33').onclick=()=>{if(survey33&&skills33().compass){survey33.needle=!survey33.needle;view33(0)}};
 $('#toNotes33').onclick=()=>notebook33();
 $('#toTime33').onclick=()=>{closeGuide();clockMenu()};
 $('#try33').onclick=()=>{closeGuide();toggleSurvey33()};
 $('#shutNotes33').onclick=closeGuide;
 $('#notesMap33').onclick=openChart33;
 $('#recordRoute33').onclick=toggleRoute33;
 $('#pickPaper33').onclick=()=>{
  const s=skills33();
  if(!s.map&&indoors()&&!life.field31?.captive){
   s.map=blankMap33();remember();pencil33();drawMap()
  }
 }
}
function fieldKey33(k){
 if(combat.range||panel||dressing||isDead32())return false;
 if(k==='KeyN'){
  if(book33)closeGuide();else notebook33();return true
 }
 if(guideUp)return false;
 if(k==='KeyQ'){
  toggleSurvey33();if(survey33)holdQ33=clock+.48;return true
 }
 if(!survey33)return false;
 if(k==='KeyZ'){nextSite33();return true}
 if(k==='KeyE'){drawSite33();return true}
 if(k==='KeyR'){faceNorth33();return true}
 if(k==='Escape'){endSurvey33();return true}
 if(['KeyX','KeyV','Digit1','Digit2','Digit3','Space','KeyG','KeyB','KeyI','KeyT','Tab','KeyH'].includes(k))endSurvey33();
 return false
}
function journalFrame33(dt){
 $('#abort33').hidden=task?.kind!=='plot33';
 if(stamp33>0&&(stamp33-=dt)<=0)$('#master33').hidden=true;
 const bar=$('#navigation33');bar.hidden=true;
 if(combat.range||isDead32())return;
 walkChart33();view33(dt);
 if(indoors()||locked()||life.field31.captive||combat.aim||combat.glass||survey33?.quiz||fieldDanger31())return;
 const s=skills33(),m=s.map,g=m?.goal;
 let msg='';
 if(m?.recording)msg='●  描图中　'+Math.round(trailLength33(m.recording.points))+' 米　·　M 收笔';
 if(g){
  const dir=s.nav>=2||s.compass?bearing31(g)+' '+compassWord33(azimuth33(g))+'　':'';
  msg+=(msg?'　':'')+dir+g.label+(s.nav>=3||s.compass?'　'+Math.round(gapTo(g))+' 米':'')
 }
 if(msg){bar.hidden=false;put('#navigation33',msg)}
}
