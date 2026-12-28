// P3 — small, short-lived bursts in the same flat palette as the countryside.
// Every particle uses a reusable transform. No meshes, textures or timers per shot.
const rangeFx=(()=>{
 const rand=(a,b)=>a+(b-a)*Math.random(), UP=V(0,1,0);
 const scratch=new T.Object3D(), ink=new T.Color(), right=V(), forward=V(), delta=V();
 const pool=[],batches=[],sounds=new Map();
 let parent,chip,dart,fume,caseBody,collar,tip,flash,sweep,cursor=0,pending=null,sndCtx,warming=false,live=false;
 function batch(geometry,capacity,opacity=1,add=false){
  const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:opacity<1,opacity,depthWrite:opacity===1,
        blending:add?T.AdditiveBlending:T.NormalBlending,fog:!add});
  const mesh=new T.InstancedMesh(geometry,mat,capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0,ink);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
  batches.push(mesh);parent.add(mesh);return mesh
 }
 function put(batchObj,c){
  if(batchObj.count>=batchObj.instanceMatrix.count)return;
  scratch.updateMatrix();batchObj.setMatrixAt(batchObj.count,scratch.matrix);
  ink.setHex(c);batchObj.setColorAt(batchObj.count++,ink)
 }
 function init(){
  if(parent)return;
  parent=group(scene);parent.name='靶场 · 飞散与烟尘';
  chip=batch(new T.BoxGeometry(1,1,1),140);
  dart=batch(new T.OctahedronGeometry(1),128);
  fume=batch(new T.IcosahedronGeometry(1,0),60,.20);
  caseBody=batch(new T.CylinderGeometry(.89,1,1,8),12);
  collar=batch(new T.CylinderGeometry(1.14,1.14,1,8),12);
  tip=batch(new T.CylinderGeometry(.7,.7,1,8),12);
  flash=batch(new T.IcosahedronGeometry(1,0),8,.24,true);
  sweep=batch(new T.CylinderGeometry(.42,1,1,5),8,.65,true);
  for(let i=0;i<320;i++)pool.push({p:V(),v:V(),axis:V(),spin:V(),alive:false})
 }
 // Long axis of all splinters, streaks and casings is local Y.
 function particle(kind,p,velocity,size,life,color,gravity=0,ratio=1){
  const b=pool[cursor];cursor=(cursor+1)%pool.length;
  b.p.copy(p);b.v.copy(velocity);b.kind=kind;b.life=life;b.size=size;b.color=color;
  b.gravity=gravity;b.t=0;b.fresh=true;b.alive=true;b.ratio=ratio;b.bounces=0;
  b.spin.set(rand(-14,14),rand(-17,17),rand(-21,21));
  b.axis.copy(velocity).normalize();
  return b
 }
 function casing(index,p,d){
  right.crossVectors(d,UP).normalize();
  if(right.lengthSq()<.01)right.set(1,0,0);
  const vel=right.clone().multiplyScalar(rand(1.55,2.05)).addScaledVector(d,rand(-.75,-.24));
  vel.y=rand(1.24,1.9);
  const b=particle('brass',p,vel,[.024,.025,.029][index],2.05,0xffca56,9.8,[2.46,3.8,4.14][index]);
  b.spin.x=rand(17,26);b.spin.z=rand(15,24);
 }
 const marks={
  target:[0xffffdf,0xfb7041,0xffefbd,0xfffaf0],wood:[0xb45927,0xe79c47,0xffdf85,0xf9c970],
  stone:[0xc7b49a,0x8b7867,0xf5dcbd,0xb09787],dirt:[0xa86f3f,0xb5793b,0xe09750,0xfab761]
 };
 function shoot(index,muzzle,eject,point,material,bull){
  if(!parent)init();
  live=parent.visible=true;
  forward.subVectors(point,muzzle);
  const len=Math.max(.01,forward.length());forward.normalize();
  if(!forward.lengthSq())forward.set(0,0,-1);
  const power=[.83,1.03,1.24][index],start=muzzle.clone().addScaledVector(forward,.036);
  // The sight only shows the far field. Keep smoke off the optical reticle.
  const scoped=index===2&&typeof combat!=='undefined'&&combat.zoom>.72;
  right.crossVectors(forward,UP).normalize();
  const top=right.clone().cross(forward);
  if(!scoped){
   // A hot core, tapering petals and little embers off the end of the barrel.
   particle('petal',start,forward,.39*power,.076,0xff891a,0,.31);
   particle('petal',start,forward,.327*power,.084,0xffffb0,0,.223);
   particle('bloom',start,forward,.31*power,.083,0xffab35);
   for(let j=0;j<7;j++){
    const a=j*TAU/7+rand(-.12,.12);
    delta.copy(forward).multiplyScalar(rand(.2,1.25)).addScaledVector(top,cos(a)).addScaledVector(right,sin(a)).normalize();
    particle('petal',start,delta,rand(.115,.195)*power,.066,j%2?0xffb132:0xffec68,0,.209);
    if(j<3)particle('spark',start,delta.multiplyScalar(2.65).addScaledVector(forward,3),.096,.122,0xffde5a,3)
   }
   for(let j=0;j<4;j++){
    delta.copy(forward).multiplyScalar(.47+.46*j);delta.y+=rand(.37,.62);
    particle('smoke',start,delta,rand(.073,.13)*power,rand(.34,.56),0xfff7d7,-.38)
   }
  }
  if(len>1.05&&!scoped){
   const trace=particle('trace',start,forward,Math.min(6.2,len*.42),.057,0xffcf58);
   trace.distance=len;
  }
  if(index===2)pending={eject:eject.clone(),direction:forward.clone(),remaining:.39};
  else casing(index,eject,forward);
  if(material!=='air'){
   const s=clamp(.71+len*.021,.8,1.87);
   const front=point.clone().addScaledVector(forward,-.09);
   const metal=material==='metal',paper=material==='target',stone=material==='stone';
   const colors=marks[material]||marks.dirt;
   for(let j=0;j<(metal?11:8);j++){
    delta.set(rand(-1.91,1.91),rand(.35,2.95),rand(-1.52,1.52)).addScaledVector(forward,rand(-2,-.4)).multiplyScalar(s);
    if(metal||stone&&j<3){
     particle('spark',front,delta.multiplyScalar(1.72),s*rand(.125,.28),rand(.136,.32),j%2?0xffdd46:0xfff7cf,9.8);
    }else{
     particle('chip',front,delta,rand(.024,.054)*s,rand(.29,.62),colors[j%4],paper?4.8:11.4,
      paper?1.42:material==='wood'?3.32:1.1)
    }
   }
   for(let j=0;j<(metal?2:5);j++){
    delta.set(rand(-.93,.93),rand(.36,1.53),rand(-.79,.79)).addScaledVector(forward,-.62);
    particle('smoke',front,delta,s*rand(.12,.24),rand(.32,.62),material==='dirt'?0xf1b47b:stone?0xdddaca:0xfff7d4,-.22)
   }
   if(metal||paper){
    particle('bloom',front,forward,.29*s,.15,bull?0xffee52:0xffbe72);
    if(bull)for(let j=0;j<6;j++){
     delta.copy(top).multiplyScalar(cos(j*TAU/6)).addScaledVector(right,sin(j*TAU/6)).addScaledVector(forward,-.2).normalize();
     particle('petal',front,delta,.38*s,.136,0xffff8e,0,.115)
    }
   }
  }
  audio('fire',index);
  if(material!=='air')audio(bull?'bull':material,index,clamp(len/300,.033,.212),clamp(1.2-len*.009,.59,1))
 }
 function frame(dt,indoor){
  if(!parent)return;
  if(!warming&&typeof requestIdleCallback==='function'&&params.sound&&audioCtx&&bus){
   warming=true;
   const ctx=audioCtx,jobs=[['fire',1],['fire',0],['fire',2],['target',1],['case',0]];
   function preload(){
    if(ctx!==audioCtx||ctx.state==='closed')return;
    try{
     if(sndCtx!==ctx){sounds.clear();sndCtx=ctx}
     sample(ctx,...jobs.shift());
     if(jobs.length)requestIdleCallback(preload)
    }catch{}
   }
   requestIdleCallback(preload)
  }
  parent.visible=!indoor;
  if(!live)return;
  if(indoor){
   for(const b of pool)b.alive=false;pending=null;live=false;
   for(const m of batches)m.visible=false;
   return
  }
  if(pending && (pending.remaining-=dt)<=0){
   const e=typeof ejectWorld==='function'?ejectWorld():pending.eject;
   casing(2,e.distanceToSquared(pending.eject)<1.8?e:pending.eject,pending.direction);pending=null
  }
  for(const m of batches)m.count=0;
  for(const b of pool){
   if(!b.alive)continue;
   // Preserve one frame even on a very slow GPU.
   const h=b.fresh?0:dt;b.fresh=false;b.t+=h;
   if(b.t>=b.life){b.alive=false;continue}
   const t=b.t,u=t/b.life,k=1-u,p=b.p,v=b.v,r=b.size;
   scratch.position.copy(p);
   if(b.kind==='petal'||b.kind==='bloom'||b.kind==='trace'){
    const d=b.axis;
    scratch.quaternion.setFromUnitVectors(UP,d);
    if(b.kind==='trace'){
     const length=r*(.78+.22*k);
     scratch.scale.set(.013*k,length,.013*k);
     scratch.position.addScaledVector(d,.5*length+.8+(b.distance-length-.8)*u);
     put(sweep,b.color)
    }else if(b.kind==='petal'){
     const l=r*(1-u*u);
     scratch.position.addScaledVector(d,l*.85);scratch.scale.set(l*b.ratio,l,l*b.ratio);put(dart,b.color)
    }else{
     scratch.position.addScaledVector(d,r*.44);scratch.scale.setScalar(r*Math.sqrt(k));put(flash,b.color)
    }
    continue
   }
   p.addScaledVector(v,h);p.y-=.5*b.gravity*h*h;v.y-=b.gravity*h;
   scratch.position.copy(p);
   scratch.rotation.set(t*b.spin.x,t*b.spin.y,t*b.spin.z);
   if(b.kind==='brass'){
    const floor=floorAt(p.x,p.z)+.021;
    if(p.y<=floor&&v.y<=0){
     p.y=floor;
     if(!b.bounces)audio('case',0,0,.78);
     v.y=b.bounces++<2?Math.abs(v.y)*.32:0;v.x*=.65;v.z*=.65;
     if(b.bounces>2){v.setScalar(0);b.spin.setScalar(0);b.gravity=0}
    }
    if(b.bounces>2)scratch.rotation.set(Math.PI*.5,p.x*3,0);
    const w=r*Math.min(1,k*6),l=w*b.ratio;
    scratch.position.copy(p);scratch.scale.set(w,l,w);put(caseBody,b.color);
    delta.copy(UP).applyQuaternion(scratch.quaternion);
    scratch.position.addScaledVector(delta,-.41*l);scratch.scale.set(w,.16*l,w);put(collar,0x98501c);
    scratch.position.addScaledVector(delta,.91*l);scratch.scale.set(w,.02*l,w);put(tip,0x5d381e)
   }else if(b.kind==='smoke'){
    v.multiplyScalar(Math.exp(-h*3));v.x+=h*.69;
    const l=r*(.37+1.24*Math.sin(Math.PI*Math.sqrt(u)))*Math.min(1,4*k);
    scratch.scale.set(l,l*.83,l*.92);put(fume,b.color)
   }else if(b.kind==='spark'){
    const l=r*Math.sqrt(k);
    if(v.lengthSq()>.0001)scratch.quaternion.setFromUnitVectors(UP,delta.copy(v).normalize());
    scratch.scale.set(.128*l,l,.128*l);put(dart,b.color)
   }else{
    const l=r*Math.min(1,5*k);
    scratch.scale.set(l,l*b.ratio,l*.5);put(chip,b.color)
   }
  }
  live=!!pending;
  for(const m of batches)if((m.visible=m.count>0)){
   live=true;
   m.instanceColor.needsUpdate=true;m.instanceMatrix.needsUpdate=true
  }
 }
 // Non-musical Foley. Synthesise short, cached PCM from coloured noise and
 // damped resonances on first use. Voice pitch varies slightly on replay.
 function sample(ctx,event,w){
  const key=event+':'+(event==='fire'||event==='bolt'||event==='in'?w:'');
  if(sounds.has(key))return sounds.get(key);
  const hz=ctx.sampleRate;
  const duration=event==='fire'?[.59,.82,1.08][w]:event==='bull'||event==='finish'?.62:event==='metal'||event==='target'?.47:.34;
  const buffer=ctx.createBuffer(1,Math.ceil(duration*hz),hz),wave=buffer.getChannelData(0);
  function noiseHit(at,gain,decay,low,high,rise=.00065){
   const a=1-Math.exp(-TAU*low/hz),b=1-Math.exp(-TAU*high/hz);
   const fall=Math.exp(-1/(hz*decay)),top=Math.min(wave.length,Math.ceil((at+decay*7)*hz));
   let lower=0,upper=0,env=gain,edge=0;
   for(let i=Math.floor(at*hz);i<top;i++){
    const n=2*Math.random()-1;
    lower+=(n-lower)*a;upper+=(n-upper)*b;
    edge=Math.min(1,edge+1/(rise*hz));
    wave[i]+=env*(upper-lower)*edge;env*=fall
   }
  }
  function ring(at,gain,freq,decay,drop=0){
   const fall=Math.exp(-1/(hz*decay)),top=Math.min(wave.length,Math.ceil((at+decay*7)*hz)),settle=Math.exp(-1/(hz*decay*.34));
   let phase=0,env=gain,delta=drop;
   for(let i=Math.floor(at*hz);i<top;i++){
    wave[i]+=env*Math.sin(phase);
    phase+=(freq+delta)*TAU/hz;delta*=settle;env*=fall
   }
  }
  function metal(at,loud,pitch=1){
   noiseHit(at,.4*loud,.008,640,8500);
   ring(at,.145*loud,1080*pitch,.012,125);
   ring(at+.001,.09*loud,2730*pitch,.016);
   ring(at+.001,.072*loud,4107*pitch,.009)
  }
  function clack(at,v,pitch=1){
   noiseHit(at,v*.87,.019,140,2200);
   ring(at,.21*v,248*pitch,.022,93);
   metal(at+.004,v*.74,pitch)
  }
  if(event==='fire'){
   // Dry crack, falling low body, then separated hillside reflections.
   const wide=[.72,1,1.33][w];
   noiseHit(0,1.53,.0056*wide,1720,13200,.00025);
   noiseHit(.001,1.81,.021*wide,530,7600,.0006);
   noiseHit(.003,2.3,.043*wide,130,2100,.001);
   ring(.001,.47,[147,109,74][w],.045*wide,128);
   ring(.003,.19,[342,245,177][w],.028*wide,158);
   noiseHit(.005,1.01,.109*wide,50,570,.012);
   noiseHit(.018,.38,.118*wide,180,2700,.029);
   if(w===0){metal(.028,.47,1.18);clack(.058,.36,1.31)}
   if(w===1){noiseHit(.024,.92,.011,1850,9100);clack(.087,.28,.9)}
   if(w===2){noiseHit(.017,.95,.035,290,8200);ring(.02,.23,58,.091,33)}
   for(let j=0;j<4;j++){
    const t=[.087,.149,.231,.314][j]*wide,amount=.53*Math.pow(.68,j);
    noiseHit(t,amount,.046*wide,272,2400,.003);
    noiseHit(t,amount*.98,.091*wide,72,630,.006)
   }
  }else if(event==='target'||event==='metal'||event==='bull'||event==='finish'){
   const full=event==='bull'||event==='finish',f=full?1348:event==='target'?1044:779;
   if(event==='target'||event==='bull')noiseHit(.001,.48,.033,1300,5700);
   noiseHit(.001,.55,.025,350,2380);
   ring(0,.24,f,full?.126:.086,36);
   ring(.001,.115,f*1.021,full?.092:.068);
   ring(.001,.088,f*2.681,.051);
   ring(.004,.06,f*.427,.074);
   if(full)noiseHit(.049,.21,.045,2400,4900)
  }else if(event==='case'){
   metal(0,.39,1.47);metal(.068,.22,1.64);metal(.134,.15,1.38);
   ring(.002,.073,3210,.048)
  }else if(event==='wood'){
   noiseHit(.001,.8,.027,280,4400);ring(.002,.16,229,.025,30);ring(.008,.09,873,.017)
  }else if(event==='stone'){
   noiseHit(0,.81,.021,790,6200);
   for(let i=0;i<4;i++)ring(i*.015,.079,1670+i*379,.013)
  }else if(event==='dirt'){
   noiseHit(.001,.92,.032,75,1060);noiseHit(.003,.41,.029,1345,6700)
  }else if(event==='empty'){
   metal(0,.91,.85);clack(.034,.44,1.19)
  }else if(event==='out'){
   metal(0,.8);noiseHit(.016,.46,.055,400,4600,.023);clack(.087,.66,.88)
  }else if(event==='in'){
   noiseHit(0,.55,.035,250,3800,.027);clack(.046,1,w===0?1.13:.94);metal(.084,.49,1.24)
  }else if(event==='bolt'){
   const duration=w===2?.193:.106;
   clack(0,.83,.91);noiseHit(.012,.49,duration*.47,1100,6000,.014);
   metal(.038,.79,1.26);noiseHit(duration*.66,.36,.027,470,4110,.017);
   clack(duration,1,.79);metal(duration+.022,.65,.83)
  }else if(event==='start'){
   clack(0,.89,1.12);metal(.087,.81,1.27);noiseHit(.014,.34,.037,350,3200,.015)
  }else{
   noiseHit(.001,.89,.061,370,3100,.036);clack(.138,.58,.82)
  }
  // Local soft knee avoids hard clipping and keeps peak level below the
  // shared volume bus even when a case and a target ring coincide.
  const k=event==='fire'?[.73,.8,.85][w]:.74;
  for(let i=0;i<wave.length;i++)wave[i]=Math.tanh(wave[i]*1.27)*k*Math.min(1,(wave.length-i)/128);
  sounds.set(key,buffer);return buffer
 }
 function audio(event,index=1,delay=0,level=1){
  if(!params.sound)return;
  try{
   if(!audioCtx||!bus)audioOn();
   if(!bus||!audioCtx||audioCtx.state==='closed')return;
   const a=audioCtx;
   if(sndCtx!==a){sounds.clear();sndCtx=a}
   const w=clamp(index|0,0,2);
   const src=a.createBufferSource(),amp=a.createGain();
   src.buffer=sample(a,event,w);src.playbackRate.value=rand(.968,1.035);
   amp.gain.value=level;src.connect(amp);amp.connect(bus);
   src.onended=()=>{src.disconnect();amp.disconnect()};
   src.start(a.currentTime+delay)
  }catch{/* An unavailable audio device should not interrupt play. */}
 }
 return {init,frame,shoot,audio}
})();
function initShotFx(){rangeFx.init()}
function playShotFx(index,muzzle,eject,point,material,bull=false){rangeFx.shoot(index,muzzle,eject,point,material,bull)}
function stepShotFx(dt,indoorsBoolean){rangeFx.frame(dt,indoorsBoolean)}
function gunSfx(event,index){rangeFx.audio(event,index)}
