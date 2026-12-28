const medArgs=new URLSearchParams(location.search),medMain=medArgs.get('v')!=='A',medTrack=medManifest.def.tracks;
let medJob=null,medCam=0,medLast=[],medPrev=0;
function medState(on){
 return {on,visit:false,flap:0,lid:0,lamp:1,taken:false,card:false}
}
const medSolid=medManifest.solids.map(([name,x,y,z,w,h,d])=>solidSX(medX+x,y,medZ+z,w,h,d,'aid_'+name));
function medVolumes(data){
 if(!data.med?.on)return;
 transientSX.push(...medSolid);
 const w=1.882*(1-.863*data.med.flap);
 for(let j of [-1,1])transientSX.push(solidSX(medX+j*(1.876-w/2),1.643,medZ+3.196,w,3.213,.265,'aid_flap'));
 const t=-data.med.lid*medTrack.lid.openAngle;
 for(let i=0;i<5;i++){
  let u=(i+.5)*.245;
  transientSX.push(solidSX(medX-.911,1.395+u*sin(t)+.116*cos(t),medZ-2.537+u*cos(t)-.116*sin(t),1.96,.253*(sin(t)+Math.abs(cos(t))),.252*(sin(t)+Math.abs(cos(t))),'aid_lid'))
 }
}
function medView(){
 const m=sx.med,o=medJoints;
 medRoot.visible=m.on;
 if(!m.on)return;
 for(let j of [o.curtain_l,o.curtain_r]){
  j.scale.x=1-.863*m.flap;
  j.scale.z=1+.28*m.flap;
  j.rotation.x=.028*m.flap
 }
 o.lid.rotation.x=m.lid*medTrack.lid.openAngle;
 let v=medJob?.id==='supply'?medJob.curve.height:0;
 o.rolls.position.y=.065+v;o.rolls.rotation.z=.08*sin(9*v);o.rolls.visible=!m.taken;
 o.wick.visible=m.lamp>.01;
 o.wick.scale.setScalar(.67+.33*m.lamp);
 o.glow.material.opacity=m.lamp*(.88+.096*sin(8.36*sx.sec)+.024*sin(14.18*sx.sec));
 o.flag.rotation.y=.126*sin(1.648*sx.sec)+.033*sin(4.24*sx.sec)
}
function medBlocked(){
 return [sx.player,...sx.units.filter(e=>presentDutySX(e))].some(o=>Math.abs(o.x-medX)<2.19&&Math.abs(o.z-medZ-3.19)<(o.prone>.5?1.45:.76))
}
function medNear(){
 let p=sx.player,m=sx.med;
 if(!m.on)return;
 if(medJob)return ['med',medJob.label+'　'+Math.round(100*medJob.t/medJob.tl.duration())+'%'];
 let x=p.x-medX,z=p.z-medZ;
 if(Math.abs(z-3.2)<2.22&&Math.abs(x)<1.87&&(z>2.06||Math.abs(x)<1.44||!m.flap)){
  if(!m.flap||!medBlocked())return ['flap',m.flap?'合上门帘':'拉开门帘']
 }
 if(Math.abs(x)>4.02||z>3||z< -2.968)return;
 let choices=[];
 for(let id of ['supply','lamp','cot']){
  const [a,b,c,r]=medManifest.targets[id],d=Math.hypot(a-x,c-z);
  if(d>r||id==='supply'&&z<c+.48||id==='lamp'&&z<-.34)continue;
  const hit=traceSX(V(p.x,1.59,p.z),V(medX+a,b,medZ+c));
  if(hit.id&&!({supply:['aid_kit','aid_lid'],lamp:['aid_surgery'],cot:['aid_stretcher']}[id].includes(hit.id)))continue;
  let aim=((a-x)*sin(p.view)+(c-z)*cos(p.view))/Math.max(.01,d);
  choices.push([d-aim*.81,id])
 }
 let pick=choices.sort((a,b)=>a[0]-b[0])[0]?.[1];
 if(pick==='supply')return m.lid&&!m.taken?['supply','取出绷带 · 移动中断']:['lid',m.lid?'合上空箱':m.taken?'打开空箱':'打开药箱'];
 if(pick==='lamp')return ['lamp',m.lamp?'熄灭煤油灯':'点燃煤油灯'];
 if(pick==='cot')return ['cot','查看担架上的布条']
}
function medStop(){if(medJob)medJob.tl.kill();medJob=null}
function medAct(){
 if(medJob)return;
 const pick=medNear();if(!pick)return;
 const [id,label]=pick,m=sx.med,p=sx.player;
 if(id==='cot'){
  noteSX('床脚的布条写着「绒生」。毯子还叠在床脚。',4);
  m.card=true;rememberSX('救护站留着一张空担架，床脚缝着「绒生」。');return
 }
 if(id==='flap'&&m.flap&&medBlocked()){noteSX('有人站在门下。');return}
 const spec=medTrack[id],curve={v:m[id]||0,height:0},to=m[id]?0:1;
 let tl=gsap.timeline({paused:true});
 if(id==='supply'){
  if(!m.lid||m.taken)return;
  tl.to(curve,{height:.12,duration:spec.seconds*.32,ease:spec.ease}).to(curve,{height:.035,duration:spec.seconds*.23,ease:spec.ease}).to(curve,{height:.515,duration:spec.seconds*.45,ease:'power2.in'})
 }else tl.to(curve,{v:to,duration:spec.seconds,ease:spec.ease});
 medJob={id,curve,to,tl,t:0,label:label.split(' ·')[0],x:p.x,z:p.z,hp:p.hp};
 sxFocus=false;noiseSX(p,id==='flap'?5:6,'rummage');soundSX(id==='lamp'?'click':'rustle');sxTipTime=0
}
function medTick(dt){
 if(!medJob)return;
 const j=medJob,m=sx.med,p=sx.player;
 if(j.id==='supply'&&(Math.hypot(p.x-j.x,p.z-j.z)>.14||p.hp<j.hp||p.press||p.wrap||p.aim>.3||p.recoil>.01||p.dive>.01)){
  medStop();noteSX('手松开了，绷带还在箱里。');return
 }
 if(j.id==='flap'&&!j.to&&medBlocked()){
  medStop();m.flap=1;noteSX('门下有人，门帘重新拉开。');return
 }
 j.t=Math.min(j.t+dt,j.tl.duration());j.tl.totalTime(j.t,true);
 if(j.id!=='supply')m[j.id]=j.curve.v;
 if(j.t<j.tl.duration())return;
 medStop();
 if(j.id==='supply'){
  if(!m.taken){m.taken=true;sx.bag.roll++;rememberSX('从救护站取了一卷绷带。');eventSX('take','fieldRoll');noteSX('绷带 +1　·　可包扎，也可留给伤员',3.3)}
 }else{
  m[j.id]=j.to;
  if(j.id==='lid'&&j.to&&!m.taken)noteSX(sxTouch?'再点「查看」取出绷带':'再按 F 取出绷带',2);
  if(j.id==='flap'&&j.to&&m.visit)noteSX('左侧是担架，药箱在过道尽头。',2.4)
 }
 soundSX(j.id==='lid'?'metal':'click')
}
function medMoveArm(hand,side,local,pr){
 if(!medJob||sx.player.armed||pr>.51)return;
 let j=medJob,t=j.t/j.tl.duration(),a=sin(t*PI);
 let y=j.id==='flap'?1.54:j.id==='lamp'?1.44:1.21+j.curve.height*.56;
 hand.lerp(local(V(side*(j.id==='flap'?.22+t*.684:.32),y,.91)),a*.9)
}
function medPose(){
 if(!medJob||sx.player.prone>.4)return;
 let a=sin(PI*medJob.t/medJob.tl.duration());torso.rotation.x+=a*(medJob.id==='supply'?.354:.117);head.rotation.x+=a*.13
}
function medLean(p,anchor,side,dir){
 if(!sx.med.on||p.aim>.15||sxFocus||p.prone>.3||p.z>medZ+2.91)return;
 let id=medJob?.id||medNear()?.[0];if(id==='lid')id='supply';
 if(!['supply','lamp','cot'].includes(id))return;
 const [x,y,z]=medManifest.targets[id],target=V(medX+x,y,medZ+z);
 const a=target.clone().sub(anchor);a.y=0;
 const d=a.length();a.normalize();
 const w=sm(.55,.865,a.dot(dir))*(1-sm(1.87,2.245,d));if(w<.01)return;
 const eye=anchor.clone().addScaledVector(a,id==='cot'?-.14:-1.33).addScaledVector(side,id==='cot'?1.04:2.31);eye.y=id==='cot'?2.65:3.039;
 if(id==='supply'&&portrait){eye.copy(anchor).addScaledVector(a,-.46).addScaledVector(side,.58);eye.y=2.59;target.y=1.49}
 if(id==='cot')target.set(medX-2.83,1.08,medZ+.65);
 if(traceSX(anchor,eye,.17).id)return;
 let old=camera.quaternion.clone();camera.position.lerp(eye,w);camera.lookAt(target.addScaledVector(side,portrait?-.022:-.214));camera.quaternion.slerp(old,1-w);hero.visible=anchor.distanceTo(camera.position)>1.95
}
