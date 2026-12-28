// These are regular starting positions in the yard. A shortcut changes only
// the player's stance and position. Doors, rewards and NPCs retain their state.
const abStartsSX={gate:[16.7,5.8,PI],meds:[17.625,-.51,Math.atan2(.375,-1.23)],parts:[2.62,13.25,0]};
function abPlaceSX(p,[x,z,yaw]){
 Object.assign(p,{x,z,yaw,view:yaw,pitch:.05,stance:1,crouch:1,prone:0});
}
function openReviewSX(){
 // SHARED CHECKER
 const panel=document.createElement('div');panel.id='lab';document.body.append(panel);
 const el=id=>panel.querySelector('#'+id);
 panel.innerHTML=`
 <header class="row">
 <div class="name">
 <svg viewBox="0 0 44 45" aria-hidden="true"><path d="M8 29C5 23 8 18 13 16Q5 3 10 2Q14 0 21 13L24 13Q28 0 33 2Q38 4 31 16Q40 21 36 29M3 34Q10 29 19 34T39 34M6 41Q14 37 21 41T36 41M15 23v2M29 23v2M20 27h4l-2 2z"/></svg>
 <b>双溪河</b><strong>动作检验场</strong></div>
 <select id="clips" aria-label="选择动作" title="选择动作（[ / ] 切换片段）"></select>
 <div class="launch row">
 <label for="spot">起点</label>
 <select id="spot" aria-label="选择试玩起点">
 <option value="">断渠新局</option><option value="resume" disabled>暂无存档</option>
 <optgroup label="互动起点 · 按 F"><option value="gate">院门拉绳</option><option value="meds">急救箱</option><option value="parts">行军箱</option></optgroup>
 </select>
 <button id="enterA">试玩 A</button><button id="enterB">试玩 B</button>
 </div>
 </header>
 <div id="split"></div>
 <div class="labTag" id="before"><b>A　原版</b><span></span></div>
 <div class="labTag" id="after"><b>B　修复版</b><span></span></div>
 <footer>
 <div class="row stats"><b id="index"></b><span id="abHint"></span>
 <div id="summary"><span>超限帧</span><strong id="nA"></strong><b id="nB"></b></div></div>
 <div class="railwrap"><canvas id="rail" width="2048" height="12"></canvas><i id="peakMark"></i>
 <input type="range" min="0" step="1" value="0" aria-label="检查帧" id="time"></div>
 <div class="row controls">
 <div class="row transport">
 <button id="prev" aria-label="上一帧" title="上一帧（←）"><svg viewBox="0 0 24 24"><path d="M6 5v14m13-14L9 12l10 7z"/></svg></button>
 <button id="play" title="播放或暂停（空格）">慢放</button>
 <button id="next" aria-label="下一帧" title="下一帧（→）"><svg viewBox="0 0 24 24"><path d="M18 5v14M5 5l10 7-10 7z"/></svg></button>
 <select id="speed" aria-label="播放速度"><option value=".1">0.1×</option><option value=".25" selected>0.25×</option><option value=".5">0.5×</option><option value="1">1×</option></select>
 <button id="seek" title="跳至 A 版当前测量项的峰值（K）">定位峰值</button>
 </div>
 <span id="legend">橙色为超限帧，菱形为峰值</span>
 <div class="row lenses">
 <button id="angle" title="切换视角（1 正面 / 2 侧面 / 3 背面）"><svg viewBox="0 0 24 24"><path d="M5 9a10 6 0 1 1-2 7m0-10v5h5M12 4v14"/></svg><span></span></button>
 <button id="zoom" title="切换近景与全身（Z）"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6M10 7v6"/></svg><span></span></button>
 </div></div>
 </footer>`;
 const list=el('clips'),slider=el('time'),spot=el('spot'),sets=[],tabs={};
 const rec=readSX(),resume=spot.querySelector('[value="resume"]');
 if(rec){
  resume.disabled=false;
  resume.textContent='继续 '+timeSX(rec.d.time);
  spot.value='resume'
 }else if(sxLoadError)resume.textContent=sxLoadError;
 function add(group,name,data){
  if(!tabs[group]){tabs[group]=document.createElement('optgroup');tabs[group].label=group;list.append(tabs[group])}
  const option=document.createElement('option');option.value=sets.length;option.textContent=name;tabs[group].append(option);
  sets.push({name,...data})
 }
 const terrain=motionClipsSX();
 for(const i of [1,0,6,2,3,4,5,7,8,9,10,11,12])add('阿穗 · 地形','阿穗 · '+terrain[i].name,{samples:terrain[i].samples,metric:'neck.gap',reverse:i===4||i===10});
 const names={guard:'警卫',man:'小满',driver:'石榴',oak:'大栎',clerk:'记账员',patient:'绒生'};
 for(const [id,desc,path,metric] of [
  ['man','弯腰喂水',['idle','tend','idle'],'hip.open'],
  ['oak','搬粮上车',['stoop','sack','stack','idle'],'arm.stretch'],
  ['driver','检修车轮',['tie','hammer','notice'],'hand.snap'],
  ['clerk','翻账盖章',['ledger','stamp','notice','search'],'hand.snap'],
  ['guard','警戒开火',['watch','notice','contact','fire','search'],'arm.stretch'],
  ['guard','接替敲钉',['watch','hammer','tie','bear'],'tool'],
  ['man','抬门救伤',['walk','bear','idle'],'hip.open'],
  ['clerk','受击倒地',['ledger','hurt','down','down'],'glove.missing'],
  ['patient','卧姿与呼吸',['rest','hurt','down','down'],'breathing']
 ])add('运输队 · 作业与警戒',names[id]+' · '+desc,{id,path,metric});
 for(const [name,from,to] of [['起跑急卧','run','dive'],['翻窗','hurt','vault'],['掏枪瞄准','idle','aim'],['按压伤口','hurt','press'],['负伤包扎','hurt','wrap'],['蹲姿射击','crouch','lowFire'],['疲劳发冷','exhaust','cold']])
  add('阿穗 · 姿态过渡','阿穗 · '+name,{edge:[from,to],metric:to==='vault'?'hip.outside':'hand.snap'});
 const medsReplay=[18,-.32,PI];
 const jobs=[
  ['推开院门','gate',[18,5.72,PI],0],
  ['开医疗箱','meds',medsReplay,0],['翻找净纱','medssearch',medsReplay,1],
  ['开行军箱','parts',abStartsSX.parts,0],['取出水壶','partssearch',abStartsSX.parts,1],
  ['翻阅路单','ledger',[20,2.6,PI/2]],
  ['拉绳关门','gate',abStartsSX.gate,1],['合医疗箱','meds',medsReplay,1],['合行军箱','parts',abStartsSX.parts,1]
 ];
 for(const job of jobs)
  for(const cancel of [false,true])add('互动与取消',job[0]+(cancel?' · 移动打断':' · 完成'),{job,cancel,metric:cancel?'neck.snap':'hand.snap'});
 function startJob([name,id,origin,open]){
  const k=id.replace('search','');
  sxPage='';sxLast=sxWait=sxStamp=0;sxAxis=[0,0];sxMouse=sxAim=sxFocus=sxHold=false;
  abPlaceSX(sx.player,origin);
  if(k==='ledger')sx.bag.gauze=true; // The nearer first-aid pouch was already taken.
  else{
   sx.m6[k]=open;
   if(open&&id===k&&k!=='gate')sx.bag[m6Sites[k][4]]=true
  }
  dynamicSX(sx);sxRender(1/30);
  inputSX('KeyF');inputSX('KeyF',false);
  if(!m6Job||m6Job.id!==id)throw Error('无法回放'+name+' · '+sxTip);
  return {count:Math.ceil(m6Job.dur*30)+1}
 }
 let choice,frame=0,peak=0,playing=false,angle=0,zoom=1,last=0,ticket=0,rows,n,metric;
 const field=new Set();
 const extra=Object.values(m6Nodes).filter(n=>n&&n.isObject3D);
 function nodesOf(obj){const arr=[];obj.traverse(n=>arr.push(n));return arr}
 function freeze(nodes){
  const data=new Float64Array(nodes.length*11);
  nodes.forEach((o,i)=>{const j=i*11;o.position.toArray(data,j);o.quaternion.toArray(data,j+3);o.scale.toArray(data,j+7);data[j+10]=+o.visible});
  return ()=>nodes.forEach((o,i)=>{const j=i*11;o.position.fromArray(data,j);o.quaternion.fromArray(data,j+3);o.scale.fromArray(data,j+7);o.visible=!!data[j+10]})
 }
 function prepare(c,fixed){
  const out=[];hero.rotation.set(0,0,0);sx=freshSX();sxMute=true;sxPage='review';
  sxKeys.clear();sxLog.length=sxTape.length=0;m6Clear();m6ArtView(sx,null);dynamicSX(sx);
  setMotionVersionSX(fixed);resetQA();seriesQA('lab'+(++ticket),c.id||'hero',c.name);
  let actor,unit,job,frames=c.samples;
  if(c.edge)frames=heroEdge(...c.edge,48);
  if(c.id){
   const i=sx.units.findIndex(e=>e.id===c.id);
   // Keep the patient on the actual bedroll, with its original heading.
   unit=c.id==='patient'?{...sx.units[i]}:{...sx.units[i],x:6.42,z:25.45,yaw:PI};
   const old=dutyActorsSX.get(c.id);scene.remove(old.root);
   actor=makeSentry31(i);actor.body=actor.root.getObjectByName('tunic');actor.rifle=actor.root.getObjectByName('rifle');
   Object.assign(actor,{x:unit.x,z:unit.z,yaw:unit.yaw,down:0,beat:0});dressDutySX(actor,unit);
   dutyActorsSX.set(c.id,actor);
   if(fixed&&c.id==='guard'&&c.path.includes('hammer'))workerToolSX(actor,{id:'guard',pose:'hammer'});
   frames=c.path.flatMap(key=>Array.from({length:42},(_,k)=>[key,k]))
  }
  const target=actor?.root||hero;
  if(c.job!==undefined){
   job=startJob(c.job);frames=Array.from({length:job.count},(_,i)=>i)
  }
  for(let i=0;i<frames.length;i++){
   liveMetrics={};
   const failures=resultQA.failed;
   const f=frames[i];
   if(c.id){
    workerFrame(unit,f[0],f[1],42);dutyQA(unit,actor)
   }else if(job){
    if(c.cancel&&i===Math.floor(job.count/2))inputSX('KeyW');
    if(i)stepSX();sxRender(1/30);heroQA(sx.player)
   }else{heroFrame(f);heroQA(f)}
   target.visible=true;
   const frameNodes=nodesOf(target);
   if(job)frameNodes.push(...extra);
   const p=job?sx.player:f;
   const item={metrics:liveMetrics,bad:resultQA.failed>failures,apply:freeze(frameNodes),prone:c.id?0:p.prone,
    center:target.position.clone(),yaw:c.id?unit.yaw:p.yaw};
   out.push(item)
  }
  if(job&&!sxLog.some(e=>e.type===(c.cancel?'interruptedObject':'objectEnd')))throw Error('互动未按预期结束 · '+c.name);
  m6Clear();sxKeys.clear();sxPage='review';
  delete resultQA.cases[groupQA];delete resultQA.groups[groupQA];
  return {target,out}
 }
 function choose(k){
  pause();list.value=k;choice=sets[k];angle=choice.id?1:0;orbit=0;zoom=1;
  for(const obj of field.keys())if(obj!==hero)scene.remove(obj);
  field.clear();
  const render=renderer.render;renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};
  try{rows=[prepare(choice,false),prepare(choice,true)]}finally{renderer.render=render}
  for(const r of rows){field.add(r.target);r.target.visible=false}
  hero.visible=false;
  for(const a of dutyActorsSX.values())a.root.visible=false;
  n=rows[0].out.length;peak=0;slider.max=n-1;
  const bar=el('rail'),ctx=bar.getContext('2d'),w=bar.width/n;
  ctx.clearRect(0,0,bar.width,bar.height);
  metric=choice.metric;
  if(metric==='neck.gap'&&!rows[0].out.some(f=>f.metrics[metric]>.002)&&rows[0].out.some(f=>f.metrics['face.buried']>.012))
   metric='face.buried';
  let best=-Infinity;
  rows.forEach(({out},r)=>{
   out.forEach(({bad,metrics},i)=>{
    ctx.fillStyle=bad?'#fa9969':r?'#80b6a4':'#6c9088';ctx.fillRect(i*w,r*7,w+1,5);
    const v=metrics[metric];
    if(!r&&v>best){peak=i;best=v}
   });
   el(r?'nB':'nA').textContent=(r?'B  ':'A  ')+out.filter(f=>f.bad).length+' / '+n
  });
  el('peakMark').style.left=100*peak/(n-1)+'%';
  el('seek').title='定位 A 版第 '+(peak+1)+' 帧（K）';
  frame=peak;paint()
 }
 const labels={'neck.gap':'头颈间隙','face.buried':'脸部穿地','hip.open':'髋部错位','arm.stretch':'手臂拉长','hand.snap':'手部帧差','neck.snap':'头部帧差','hip.outside':'髋部偏移'};
 function show(m){
  const k=metric,v=m[k];
  if(v===undefined)return k==='tool'?'未到持物阶段':k==='breathing'?'呼吸中':k==='glove.missing'?'双手握枪':'暂无帧差';
  if(k==='glove.missing')return v?'手套丢失':'手套在位';
  if(k==='tool')return v>.006?'缺少工具':'持物正常';
  if(k==='breathing')return v>.0001?'仍在起伏':'静止偏移 '+(1000*v).toFixed(1)+' mm';
  return labels[k]+' '+(Math.max(0,v)*100).toFixed(1)+' cm'
 }
 const near=camera.near,glass=m6Nodes.gate_left.material.clone();
 Object.assign(glass,{transparent:true,opacity:.16,depthWrite:false});
 function paint(){
  const W=innerWidth,H=innerHeight,top=panel.querySelector('header').offsetHeight,bot=panel.querySelector('footer').offsetHeight;
  const v=H>W,space=H-top-bot;
  const split=el('split');split.style.cssText=v?'left:0;right:0;height:2px;top:'+(top+space/2)+'px':'width:2px;left:50%;top:'+top+'px;bottom:'+bot+'px';
  const views=v?[[0,bot+Math.floor(space/2),W,Math.ceil(space/2)],[0,bot,W,Math.floor(space/2)]]:
   [[0,bot,Math.floor(W/2),space],[Math.floor(W/2),bot,Math.ceil(W/2),space]];
  // Show the unobstructed flank on the cart and thicket clips.
  const side=choice.reverse?-PI/2:PI/2;
  const sample=rows[0].out[frame],yaw=sample.yaw+[side,.7,0,PI,PI-.75,-side][angle]+orbit;
  const mid=sample.center.clone(),flat=choice.id==='patient',downAt=choice.path?.indexOf('down')??-1;
  const down=downAt<0?0:sm(0,14,frame-downAt*42);
  mid.y+=flat?0:choice.id?mix(1.46,.82,down):mix(1.4,.68,sm(0,1,sample.prone));
  if(flat)mid.addScaledVector(V(sin(sample.yaw),0,cos(sample.yaw)),-1.08);
  if(choice.job!==undefined)mid.addScaledVector(V(sin(sample.yaw),0,cos(sample.yaw)),.39);
  if(zoom>1)mid.addScaledVector(V(sin(sample.yaw),.13,cos(sample.yaw)),.18);
  const front=cos(yaw-sample.yaw);
  const eye=mid.clone().add(V(4.35*sin(yaw),flat?2.1:mix(.72,2.1,down),4.35*cos(yaw)));
  // The crest between camera and subject can be higher than both endpoints.
  // Clear the whole sightline without changing any of the sampled transforms.
  for(let k=1;k<=20;k++){
   const t=k/20,x=mix(mid.x,eye.x,t),z=mix(mid.z,eye.z,t);
   const y=heightSX(x,z)+.10+.38*t;
   eye.y=Math.max(eye.y,mid.y+(y-mid.y)/t)
  }
  const rear=Math.max(0,-front);
  eye.y+=sample.prone*Math.min(2.75-.95*Math.max(0,front)+1.5*rear,Math.max(0,eye.y-mid.y-.72)*(1.6+.85*rear));
  const dist=eye.distanceTo(mid);
  const cutaway=choice.job&&front>.38;
  const k=choice.job?.[1].replace('search','');
  const pale=cutaway?(k==='gate'?['gate_left','gate_right','house']:k==='ledger'?['house']:[k,k+'_lid',k+'_goods']):[];
  // Cut through foreground walls in the *review* camera only. Draw a translucent
  // prop from the far side so hand contact remains visible. Keep depth elsewhere.
  camera.near=choice.job?Math.max(near,dist-1.89):near;
  sun.target.position.copy(mid);sun.position.copy(mid).add(V(-18,29,14));
  el('index').textContent='第 '+(frame+1)+' / '+n+' 帧';slider.value=frame;
  slider.setAttribute('aria-valuetext',el('index').textContent);
  el('angle').querySelector('span').textContent=orbit?'自由视角':['侧面','前侧','正面','背面','后侧','另一侧'][angle];
  el('zoom').querySelector('span').textContent=zoom===1?'近景':'全身';
  el('abHint').textContent=pale.length?'前景道具半透明，便于查看握点':choice.job?'F 互动，移动打断':choice.id?'拖动画面旋转视角':'← → 逐帧，空格播放，拖动画面转向';
  renderer.setScissorTest(true);
  for(let i=0;i<2;i++){
   const [x,y,w,h]=views[i];if(h<1)continue;
   const r=rows[i],item=r.out[frame];
   for(const o of field.keys())o.visible=false;
   if(!r.target.parent)scene.add(r.target);
   item.apply();r.target.visible=true;
   camera.position.copy(eye);camera.aspect=w/h;
   const span=Math.max(flat?1.48:choice.id?1.78:mix(1.82,1.41,sm(0,1,sample.prone)),(choice.job?1.98:1.68)/camera.aspect);
   camera.fov=2*Math.atan(span/(zoom*dist))*180/PI;
   camera.lookAt(mid);camera.updateProjectionMatrix();renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);
   const restore=pale.map(key=>m6Nodes[key].material);
   for(const key of pale)m6Nodes[key].material=glass;
   try{renderer.render(scene,camera)}
   finally{pale.forEach((key,j)=>m6Nodes[key].material=restore[j])}
   const tag=el(i?'after':'before');tag.style.left=x+12+'px';tag.style.top=H-y-h+12+'px';
   const txt=tag.querySelector('span');txt.textContent=show(item.metrics);txt.style.color=item.bad?'#ffb38c':'#e6f5d4'
  }
  renderer.setScissorTest(false);renderer.setViewport(0,0,W,H)
 }
 let raf,orbit=0,drag;
 function pause(){playing=false;cancelAnimationFrame(raf);el('play').textContent=el('speed').value==='1'?'播放':'慢放'}
 function step(k){pause();frame=clamp(k,0,n-1);paint()}
 function animate(t){
  if(!playing)return;
  const ms=1000/(30*Number(el('speed').value)),delta=Math.floor((t-last)/ms);
  if(delta>0){
   frame=(frame+Math.min(delta,4))%n;
   last=delta>4?t:last+delta*ms;paint()
  }
  raf=requestAnimationFrame(animate)
 }
 list.onchange=()=>choose(+list.value);
 el('speed').onchange=()=>{if(!playing)pause();last=performance.now()};
 slider.oninput=()=>step(+slider.value);
 el('play').onclick=()=>{if(playing)return pause();playing=true;last=performance.now();el('play').textContent='暂停';raf=requestAnimationFrame(animate)};
 el('prev').onclick=()=>step(frame-1);el('next').onclick=()=>step(frame+1);
 function setAngle(a){angle=a;orbit=0;paint()}
 el('angle').onclick=()=>setAngle(orbit?0:(angle+1)%6);
 el('zoom').onclick=()=>{zoom=zoom===1?1.49:1;paint()};
 el('seek').onclick=()=>step(peak);
 for(const version of ['A','B'])el('enter'+version).onclick=()=>{
  const q=new URLSearchParams({play:version,clip:list.value});
  if(spot.value==='resume')q.set('resume','1');
  else if(spot.value)q.set('spot',spot.value);
  location.search=q
 };
 canvas.onpointerdown=e=>{
  if(e.button||drag)return;
  drag={x:e.clientX,orbit,id:e.pointerId};canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  orbit=drag.orbit+(drag.x-e.clientX)*TAU/Math.max(innerWidth*.6,340);paint()
 };
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===drag?.id)drag=null};
 addEventListener('resize',()=>{fit();paint()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.target.tagName==='SELECT'&&!/^(Digit[123]|KeyK|KeyZ|BracketLeft|BracketRight)$/.test(e.code))return;
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();step(frame+(e.code==='ArrowLeft'?-1:1))}
  if(e.repeat)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();el('play').click()}
  if(e.code==='KeyK')step(peak);
  if(e.code==='KeyZ')el('zoom').click();
  if(e.code==='BracketLeft'||e.code==='BracketRight')choose((+list.value+(e.code==='BracketLeft'?-1:1)+sets.length)%sets.length);
  if(/^Digit[123]$/.test(e.code))setAngle([2,0,3][+e.code.at(-1)-1])
 });
 const initial=Number(new URLSearchParams(location.search).get('clip'));
 choose(Number.isInteger(initial)&&sets[initial]?initial:0);
 document.title='双溪河 · 动作对照'
}
