// A separate boot path. No village generation, player input, clocks or save handling.
function bootStudio351(){
 document.body.classList.add('studioMode351');
 document.title='归途 · 角色动作检验场 P3.5.3';
 const studio=$('#studio351'),host=$('#canvasHost351');
 studio.hidden=false;host.append(canvas);
 window.removeEventListener?.('resize',fit);
 initArmory();initGestures();setLook32(defaults);
 const station=rehearsal352();
 const world351=new T.Scene();
 world351.add(hero,sun,sky);sun.intensity=.68;sky.intensity=.56;sun.position.set(-4,6,3.5);
 // A small enamel turntable, engraved ticks and contact shadows.
 const base=group(world351);
 const disc=(rad,h,y,col)=>{
  const o=new T.Mesh(new T.CylinderGeometry(rad,rad,h,96),new T.MeshLambertMaterial({color:col}));
  o.position.y=y;base.add(o);return o
 };
 disc(1.74,.15,-.161,0x634932);disc(1.77,.05,-.092,0xf2c078);
 disc(1.735,.07,-.041,0xffe0a5);
 const ring=(rad,thickness,y,color)=>{
  const o=new T.Mesh(new T.RingGeometry(rad-thickness,rad,112),new T.MeshBasicMaterial({color}));
  o.rotation.x=-PI/2;o.position.y=y;base.add(o)
 };
 ring(1.69,.012,-.004,0xb99d66);ring(1.51,.012,-.004,0xc5a675);
 const ticks=[];
 for(let i=0;i<72;i++){
  const t=i*TAU/72;
  for(const r of [i%6?1.605:1.54,1.66])ticks.push(sin(t)*r,-.003,cos(t)*r)
 }
 const tg=new T.BufferGeometry();
 tg.setAttribute('position',new T.Float32BufferAttribute(ticks,3));
 base.add(new T.LineSegments(tg,new T.LineBasicMaterial({color:0xb39661})));
 const texture=document.createElement('canvas');texture.width=texture.height=96;
 const ctx=texture.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'#422811b8');g.addColorStop(.56,'#5133195c');g.addColorStop(1,'#55422b00');ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const shadowMap=new T.CanvasTexture(texture);
 function blot(x,y,z,w,l,o){
  const m=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:o,depthWrite:false}));
  m.rotation.x=-PI/2;m.position.set(x,y,z);base.add(m);return m
 }
 blot(.12,-.26,-.08,5.35,4.53,.88);blot(.11,.001,-.15,2.3,1.6,.48);
 const feet=legs.map(()=>blot(0,.003,0,.68,.91,.63));
 const bones=group(world351);
 const bead=new T.SphereGeometry(.034,10,8),tube=new T.CylinderGeometry(.013,.013,1,8);
 const link=()=>{const pair=[tube,bead,bead].map(geo=>{
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({depthTest:false,depthWrite:false,transparent:true}));
  m.renderOrder=geo===bead?23:22;bones.add(m);return m
 });return pair};
 const links=Array.from({length:8},link);
 function overlay(report){
  report.lines.forEach(({a,b,side,leg},i)=>{
   const [m,start,end]=links[i],dir=b.clone().sub(a);
   m.position.lerpVectors(a,b,.5);m.scale.y=dir.length();m.quaternion.setFromUnitVectors(Y,dir.normalize());
   start.position.copy(a);end.position.copy(b);
   const hot=report.issues.some(p=>(!p.side||p.side===side)&&(p.category===2?leg:!leg));
   m.material.color.setHex(hot?0xd8281a:side<0?0x047e84:0xdc5319);
   for(const dot of [start,end])dot.material.color.setHex(hot?0xff4632:side<0?0x66ffff:0xffd267)
  })
 }
 const ico=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 const btn=(html,attr='')=>'<button '+attr+'>'+html+'</button>';
 const flag=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
 let cat=0,c=clips351[0],index=35,playing=true,speed=1,elapsed=0,prior=null,dirty=true,
  yaw=-.55,pitch=.187,zoom=1,seq=0,lastTime=null,scanning=false,report={};
 let triple=false,advance=false;
 const categories=['探索','移动','战斗','生存','连续动作'],angles=[['正面',0],['侧面',-PI/2],['背面',PI],['斜侧',-.55]];
 const two=n=>String(n).padStart(2,'0');
 const wardrobe351=[defaults,{...defaults,hat:1,coat:1,bag:1,scarf:1},{...defaults,hat:2,scarf:3,bag:2,coat:3},{...defaults,coat:2,scarf:1}];
 $('#total351').textContent=clips351.length+' 项';
 $('#categories351').innerHTML=categories.map((n,j)=>btn(n,'id="cat351-'+j+'"')).join('');
 $('#views351').innerHTML=angles.map(([n],j)=>btn(n,'id="view351-'+j+'"')).join('');
 const refreshViews=()=>angles.forEach((v,i)=>flag('#view351-'+i,!triple&&Math.abs(vAngle(v[1]-yaw))<.02));
 angles.forEach(([n,angle],j)=>$('#view351-'+j).onclick=()=>{
  multi(false);yaw=angle;zoom=1;pitch=.187;dirty=true;refreshViews()
 });
 function multi(value){
  triple=value;
  $('#heads352').hidden=!triple;
  flag('#multi352',triple);
  refreshViews();dirty=true
 }
 $('#multi352').onclick=()=>multi(!triple);
 $('#set352').onclick=()=>{flag('#set352',station.toggle());dirty=true};
 $('#auto352').onclick=()=>{advance=!advance;flag('#auto352',advance);if(advance)setPlaying(true)};
 function setPlaying(on){
  playing=on;lastTime=null;
  $('#play351').setAttribute('aria-label',on?'暂停':'播放');
  $('#play351').innerHTML=ico(on?'M6 4H10V20H6ZM14 4H18V20H14Z':'M6 3L21 12 6 21Z');
  $('#live351').textContent=on?'实时':'定格'
 }
 function seek(i){
  setPlaying(false);index=(i+c.frames)%c.frames;
  elapsed=0;prior=null;dirty=true
 }
 function choose(entry,frame){
  c=entry;cat=c.group;prior=null;elapsed=0;dirty=true;
  $('#clipName351').textContent=c.label;
  $('#set352').hidden=!['cook','light','toss32','pick','pry32','search'].includes(c.id);
  $('#clipNo351').textContent=categories[cat]+'  /  '+(c.frames/30).toFixed(2)+' 秒';
  $('#frame351').max=c.frames-1;
  if(frame!==undefined)seek(frame);else{index=Math.floor(c.frames*.42);setPlaying(true)}
  list()
 }
 function list(){
  const box=$('#clipList351'),scroll=box.scrollTop,x=box.scrollLeft;
  const entries=clips351.filter(v=>v.group===cat);
  box.innerHTML=entries.map(v=>{
   const result=report[v.id];
   return btn('<b>'+two(clips351.indexOf(v)+1)+'</b>'+v.label+'<i class="'+(result?.first?'warn351':'')+'">'+(result?.first?'!':result?'✓':v===c?'›':'')+'</i>',
     'id="clip351-'+v.id+'" aria-pressed="'+(v===c)+'" aria-label="'+v.label+'"')
  }).join('');
  for(const entry of entries)$('#clip351-'+entry.id).onclick=()=>choose(entry);
  categories.forEach((n,j)=>flag('#cat351-'+j,j===cat));
  box.scrollTop=scroll||0;box.scrollLeft=x||0
 }
 categories.forEach((n,j)=>$('#cat351-'+j).onclick=()=>{
  if(cat!==j){
   $('#clipList351').scrollLeft=$('#clipList351').scrollTop=0;
   choose(clips351.find(v=>v.group===j))
  }
 });
 function resetReport(){
  report={};seq++;scanning=false;
  $('#report351').innerHTML='<b>拖动旋转 · 滚轮缩放</b><br>空格暂停，方向键逐帧查看。<br>「三视图」同步查看三个角度。<br>「场景」切换抽屉、营火等参照物。';
  $('#scan351').disabled=false;
  $('#scan351').innerHTML=ico('M2 8V3H7M17 3H22V8M22 16V21H17M7 21H2V16M7 12L10 15L17 8')+'检查全部动作';
  list()
 }
 $('#look351').onchange=()=>{
  setLook32(wardrobe351[$('#look351').selectedIndex]);prior=null;
  resetReport();dirty=true
 };
 function closeReport(token){
  if(token!==seq)return;
  scanning=false;
  const summary=Object.values(report);
  const issues=summary.filter(r=>r.frames);
  const total=clips351.reduce((s,c)=>s+c.frames,0);
  $('#report351').innerHTML='<b>'+summary.length+' 个动作 · '+total+' 帧</b><br>'+
   (issues.length?issues.map(r=>btn(clip351(r.id).label+' · '+r.first.note+' · 第 '+(r.first.index+1)+' 帧','id="jump351-'+r.id+'"')).join(''):'逐帧检查完成，未触发异常规则。');
  for(const r of issues)$('#jump351-'+r.id).onclick=()=>{choose(clip351(r.id),r.first.index);showBones(true)};
  $('#scan351').disabled=false;$('#scan351').textContent='重新检查';
  list()
 }
 $('#scan351').onclick=()=>{
  if(scanning)return;
  scanning=true;report={};const token=++seq;
  $('#scan351').disabled=true;
  $('#report351').textContent='正在检查臂长、关节、道具接触与动作连续性…';
  let pos=0;
  function work(){
   if(token!==seq)return;
   const clip=clips351[pos++];
   report[clip.id]=inspectClip351(clip);
   // Batch samples must never become the visible pose.
   sampleClip351(c,index);prior=null;dirty=true;
   $('#scan351').textContent='检查中　'+pos+' / '+clips351.length;
   if(pos<clips351.length)setTimeout(work,0);else closeReport(token)
  }
  setTimeout(work,0)
 };
 function showBones(on){bones.visible=on;flag('#bones351',on);dirty=true}
 $('#bones351').onclick=()=>showBones(!bones.visible);
 $('#play351').onclick=()=>setPlaying(!playing);
 $('#prior351').onclick=()=>seek(index-1);
 $('#next351').onclick=()=>seek(index+1);
 $('#speed351').onchange=e=>speed=+e.target.value;
 $('#frame351').oninput=e=>seek(+e.target.value);
 const drawer=$('#audit351'),expand=$('#audit351 h2');
 expand.setAttribute('role','button');expand.tabIndex=0;
 expand.onclick=()=>{drawer.classList.toggle('expanded351');expand.setAttribute('aria-expanded',String(drawer.classList.contains('expanded351')))};
 window.onkeydown=e=>{
  if(e.target?.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Enter'&&e.target===expand){expand.onclick();return}
  if(e.code==='Space')setPlaying(!playing);
  else if(e.code==='ArrowRight'||e.code==='ArrowLeft')seek(index+(e.code==='ArrowRight'?1:-1));
  else return;
  e.preventDefault()
 };
 window.onkeyup=null;
 let drag=null;
 canvas.onpointerdown=e=>{
  if(triple)return;
  if(!drag){canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}}
 };
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  yaw-=.011*(e.clientX-drag.x);pitch=clamp(pitch+.007*(e.clientY-drag.y),.016,1.12);
  drag.x=e.clientX;drag.y=e.clientY;dirty=true;refreshViews()
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.00087),.62,1.35);dirty=true},{passive:false});
 const status=$('#signal351'),metrics=$('#metrics351');
 const labels=checkNames351.map((name,i)=>'<div id="metric351-'+i+'"><b>'+name+'</b><span></span></div>').join('');
 metrics.innerHTML=labels;
 const numbers=checkNames351.map((name,i)=>$('#metric351-'+i+' span'));
 function showFrame(v){
  const ok=!v.issues.length;
  if(status.dataset.state!==String(ok)){
   status.dataset.state=String(ok);
   status.classList.toggle('warn351',!ok);
   status.innerHTML=ico('M21.5 12A9.5 9.5 0 1 1 2.5 12A9.5 9.5 0 1 1 21.5 12'+(ok?'M7.5 12 10.8 15.4 16.8 9':'M12 7V13M12 16V17'))+(ok?'当前帧正常':'发现异常')
  }
  const data=[v.lengths[0].toFixed(3)+' / '+v.lengths[1].toFixed(3),'无异常',v.plant.every(y=>y>.077)?'腾空':'落地',c.group===1?'自然摆臂':'正常',prior&&index>prior.index&&index-prior.index<=3?'平稳':'单帧'];
  numbers.forEach((el,j)=>{
   const issue=v.issues.find(k=>k.category===j);
   $('#metric351-'+j).classList.toggle('warn351',!!issue);
   el.textContent=issue?.note||data[j]
  });
  $('#metric351-0').title='右上臂 / 前臂长度（模型单位）';
  $('#frame351').value=index;$('#ruler351').style.setProperty('--u',index*100/(c.frames-1)+'%');
  $('#counter351').textContent=two(index+1)+' / '+c.frames
 }
 function size(){
  const r=host.getBoundingClientRect();
  camera.aspect=r.width/Math.max(1,r.height);
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,Math.sqrt(1180000/Math.max(1,r.width*r.height))));
  renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);dirty=true
 }
 function paint(stamp){
  if(!document.hidden){
   if(playing&&lastTime!=null){
    elapsed+=clamp((stamp-lastTime)/1000,0,.16)*30*speed;
    if(elapsed>=1){
     const next=index+Math.floor(elapsed);
     if(advance&&next>=c.frames){
      const start=next-c.frames,entry=clips351[(clips351.indexOf(c)+1)%clips351.length];
      choose(entry);index=start;
      $('#clip351-'+entry.id).scrollIntoView?.({block:'nearest',inline:'nearest'})
     }else{index=next%c.frames;elapsed%=1}
     dirty=true
    }
   }
   if(dirty){
    // Also inspect the preceding sample on scrub or a slow GPU.
    if(index>0&&prior?.index!==index-1){
     sampleClip351(c,index-1);
     prior=checkRig351(c,index-1)
    }
    // A scrub (or a dropped frame) can discard frame zero. Reconstruct
    // its loop reference without exposing the comparison pose on screen.
    if(index===c.frames-1&&loopClip352(c)&&!prior.loopStart){
     sampleClip351(c,0);
     prior.loopStart=checkRig351(c,0).loopStart
    }
    sampleClip351(c,index);
    const state=checkRig351(c,index,prior);
    if(bones.visible)overlay(state);
    for(const [i,l] of legs.entries()){
     feet[i].position.set(l.foot.position.x,.003,l.foot.position.z);
     feet[i].material.opacity=.6*sm(.18,.006,state.plant[i])
    }
    station.update(c,index);
    const frame=host.getBoundingClientRect(),width=Math.max(1,frame.width),height=Math.max(1,frame.height);
    function draw(angle,aspect){
    camera.aspect=aspect;
    const dist=zoom*Math.max(7.85,(triple?4.32:4.78)/camera.aspect);
    const target=V(0,1.30,0);
    camera.position.copy(target).addScaledVector(V(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch)),dist);
    camera.fov=29;camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    renderer.render(world351,camera)
    }
    if(triple){
     renderer.setScissorTest(true);
     for(let j=0;j<3;j++){
      const left=Math.round(j*width/3),w=Math.max(1,Math.round((j+1)*width/3)-left);
      renderer.setViewport(left,0,w,height);
      renderer.setScissor(left,0,w,height);
      draw(angles[j][1],w/height)
     }
     renderer.setScissorTest(false);renderer.setViewport(0,0,width,height)
    }else draw(yaw,width/height);
    showFrame(state);
    dirty=false;prior=state
   }
   lastTime=stamp
  }else lastTime=null;
  requestAnimationFrame(paint)
 }
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(size).observe(host);
 window.addEventListener('resize',size);
 size();showBones(false);resetReport();refreshViews();choose(c);
 paint(0);$('#loading').hidden=true
}
