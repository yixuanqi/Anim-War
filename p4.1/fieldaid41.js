// North yard. The second extraction is signalled only after a completed dressing.
// These are exercise-only objects. Supply and exit eligibility never persist across trials.
const relayMan41={x:-3,z:-133.35},aidKit41={x:48.5,z:-133},eastFlag41={x:12,z:-161};
const aidCost414=2.25;
let propsAid41;
function initAid41(){
 ridge41.aid={taken:false,helped:false,at:null,watch:startWatch414(),report:null,prefer:''};
 if(!propsAid41){
  const yard=group(scene),man=companion35({yard},relayMan41.x,relayMan41.z,PI,0);
  man.glasses.visible=false;man.base.name='负伤的通信员';
  man.chest.rotation.order='YXZ';
  // Bow the whip behind the helmet. The cloth is tied above the ear tips and
  // catches the breeze across the yard, so it has a profile from either end.
  const radio=group(man.chest,-.33,.27,-.27);
  box(radio,0x364339,0,0,0,.27,.55,.32,.04);
  cord(radio,0x333f3a,[[-.054,.21,-.12],[.055,.48,-.575],[.065,1.21,-.66],
   [.016,1.79,-.48],[-.125,2.39,.19],[-.125,2.56,.23],[-.125,2.77,.24]],.014);
  const cloth=group(radio,-.125,2.63,.23);
  for(const [colour,h,y] of [[0x349db9,.238,0],[0xffefa5,.085,-.16]]){
   const g=new T.BoxGeometry(.64,h,.024,10,1,1),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const u=.5-p.getX(i)/.64;
    p.setXYZ(i,p.getX(i),p.getY(i)-.042*u*u,p.getZ(i)+.061*sin(TAU*u))
   }
   g.computeVertexNormals();
   mesh(cloth,g,colour,.003).position.set(-.32,y,0)
  }
  box(radio,0xeec568,0,.17,.17,.14,.06,.025);
  const wrap=group(man.chest,0,.29,0);
  oval(wrap,0xffedc5,0,0,0,.39,.102,.341,.003);wrap.rotation.z=.21;
  const kit=group(yard,aidKit41.x,land(aidKit41.x,aidKit41.z),aidKit41.z);
  kit.rotation.y=-.73;
  box(kit,0x433122,0,.6,0,.46,.28,.13,.055);
  box(kit,0x287693,0,.32,0,1.02,.64,.66,.106);
  box(kit,0x72c6d2,0,.51,0,1.06,.18,.68,.07);
  for(const k of [-1,1])box(kit,0xffe6a8,k*.27,.335,0,.105,.65,.69,.028);
  const pole=group(yard,eastFlag41.x,land(eastFlag41.x,eastFlag41.z),eastFlag41.z);
  box(pole,0x91603a,0,1.75,0,.105,3.5,.105);
  const pennant=group(pole,0,3.31,0);
  for(let i=0;i<3;i++)box(pennant,i===1?0xfff3da:0x329bbf,.78-.08*i,-.265*i,0,1.54-.16*i,.27,.044,.014,.003);
  oval(pole,0xfdd877,0,3.55,0,.14,.14,.14);
  propsAid41={yard,man,kit,pole,pennant,wrap,cloth}
 }
 propsAid41.yard.visible=ridge41.status!=='menu';
 propsAid41.kit.visible=true;propsAid41.pole.visible=propsAid41.wrap.visible=false;
 $('#assist41').hidden=true;$('#assist41').onclick=actAid41;
 poseAid41(0)
}
function poseAid41(t){
 const {man:n,pennant,cloth}=propsAid41,ok=ridge41.aid.helped;
 cloth.rotation.y=1.02+.094*sin(t*2.3)+.035*sin(t*4.9);
 cloth.rotation.z=-.12+.046*sin(3.1*t);
 if(ok)pennant.rotation.y=.19*sin(t*3.5);
 // Turn a shoulder toward someone squeezing in behind him at the crate.
 // This takes the whip clear of the helper's helmet before they bend down.
 const dx=player.x-relayMan41.x,dz=player.z-relayMan41.z,d=Math.max(.93,Math.hypot(dx,dz));
 n.chest.rotation.y=mix(.85,-1.26,sm(-.26,.26,dx))*sm(-.05,.59,dz/d)*sm(1.8,.955,d);
 n.chest.rotation.x=ok?0:.22+.021*sin(t*3);
 n.skull.rotation.y=ok?0:scan414(t,d);
 n.skull.rotation.x=ok?-.1:.15+.052*sin(t*1.8);
 for(const a of n.paws){
  const s=a.side,hand=s<0?V(-.425,.122,.19):ok?V(.68+.08*sin(t*7),.952,.26):V(.046,.27,.431);
  solveArm352(a,V(.336*s,.538,.006),hand,V(s,-.86,.07))
 }
}
// The little radio cloth can cross the follow target or fill the lens
// when a wall pushes the camera onto the helper. Work in the waving
// cloth's own frame. Hide paint and outline together, never the actor,
// the antenna or either destination. No collision or material changes.
const radioView415={
 inverse:new T.Matrix4(),ray:new T.Ray(),point:V(),
 bounds:new T.Box3(V(-.648,-.252,-.08),V(.008,.126,.08)),
 padded:new T.Box3()
};
function clearRadioView415(){
 if(!propsAid41?.yard.visible)return;
 const {cloth}=propsAid41;
 if(gapTo(relayMan41)>14){cloth.visible=true;return}
 const {inverse,ray,point,bounds,padded}=radioView415;
 cloth.updateWorldMatrix(true,false);
 inverse.copy(cloth.matrixWorld).invert();
 ray.origin.copy(camera.position).applyMatrix4(inverse);
 camera.getWorldDirection(ray.direction).transformDirection(inverse);
 const near=bounds.distanceToPoint(ray.origin),hidden=!cloth.visible;
 // Leave a wider release margin at the edge of the reticle. Keep the
 // distant identifying silhouette when looking at the yard from afar.
 const margin=(hidden?.026:.015)*near+.016;
 cloth.visible=near>(hidden?1.27:1.02)&&
  (near>(hidden?11.3:10.5)||!ray.intersectBox(padded.copy(bounds).expandByScalar(margin),point))
}
// Resolve the player's step before the patrol tick. Let the soldier
// keep their footing when the player holds forwards. The normal scene
// solver still handles hard scenery, the operator and ducking.
function avoidGuards41(step){
 if(ridge41.status!=='play'||!front31.ai||combat.range||indoors())return step;
 const units=front31.ai.units,px=player.x,pz=player.z,r=1.12;
 let [x,z]=step,changed=false;
 for(const e of units){
  if(!e.present41||e.hp<=0)continue;
  const dx=x-e.x,dz=z-e.z;
  if(dx*dx+dz*dz>=r*r)continue;
  const old=Math.hypot(px-e.x,pz-e.z),limit=Math.min(old,r+.00001);
  const d=Math.hypot(dx,dz);
  if(d>=limit)continue; // May always leave an existing overlap.
  if(d<1e-6)return [px,pz];
  [x,z]=avoidAlly41(...walkable(e.x+dx*limit/d,e.z+dz*limit/d));
  changed=true
 }
 if(!changed)return step;
 // A second body or the side of a crate can invalidate the circular
 // projection. Never push through a gap, nor gain speed from a correction.
 if(Math.hypot(x-px,z-pz)>Math.hypot(step[0]-px,step[1]-pz)+.0001)return [px,pz];
 for(const e of units){
  if(!e.present41||e.hp<=0)continue;
  if(Math.hypot(x-e.x,z-e.z)+1e-7<Math.min(r,Math.hypot(px-e.x,pz-e.z)))return [px,pz]
 }
 return [x,z]
}
function avoidAlly41(x,z){
 const dx=x-relayMan41.x,dz=z-relayMan41.z,d=Math.hypot(dx,dz);
 if(d>=.93||!ridge41.aid)return [x,z];
 return displace(relayMan41.x+.93*dx/(d||1),relayMan41.z+.93*(d?dz/d:-1),blocks,params.crouch)
}
function clearAid41(p){
 return segmentClear353(V(player.x,player.y+1.26,player.z),V(p.x,land(p.x,p.z)+(p===aidKit41?.43:1.24),p.z))
}
function focusAid41(range){
 const a=ridge41.aid;
 if(!a.taken&&gapTo(aidKit41)<=range&&clearAid41(aidKit41))return aidKit41;
 if(!a.helped&&gapTo(relayMan41)<=range&&clearAid41(relayMan41))return relayMan41;
 return null
}
function stopAid41(){
 if(!task?.aid41)return;
 // A shot after movement can arrive before the next animation frame.
 if(params.carry&&!indoors())gunCamera(0);
 task=null;document.body.classList.remove('busy');$('#actionBar').hidden=true;$('#stopHelp415').hidden=true;
 ridge41.aid.interruptUntil=ridge41.elapsed+1.8
}
function actAid41(){
 if(locked()||ridge41.status!=='play')return;
 const p=focusAid41(2.8),a=ridge41.aid;
 if(p===aidKit41){
  if(loadOf()+units('bandage')>capacity)return say('背包已满，先腾出一格。');
  a.taken=true;propsAid41.kit.visible=false;changeQty('bandage',1);say('拾得绷带 ×1',1.5);return
 }
 if(p!==relayMan41)return;
 if(!getQty('bandage'))return say(a.taken?'绷带已用完，西侧蓝白旗仍在接应。':'缺绷带，东边晒场的仓库旁还有一份。',3);
 ridge41.aid.interruptUntil=0;
 taskStart('bandage',aidCost414,'替通信员包扎',null,'bandage',()=>{
  if(a!==ridge41.aid||!getQty('bandage')||focusAid41(2.8)!==relayMan41||ridge41.status!=='play')return;
  changeQty('bandage',-1);a.helped=true;a.at=ridge41.elapsed;
  propsAid41.wrap.visible=propsAid41.pole.visible=true;
  handover414(a)
 },{aid41:true,aidHP:life.hp})
}
function nearestFlag41(){
 const a=ridge41.aid;
 if(!a.helped||a.prefer==='west')return goal41;
 if(a.prefer==='east')return eastFlag41;
 return gapTo(eastFlag41)<gapTo(goal41)?eastFlag41:goal41
}
function kitHint415(metres){
 // Same camera convention as the incoming-fire indicators. Only called
 // after focusAid41 has checked the real distance, stock and sightline.
 const arrow=sector41(threatAngle41(aidKit41)).split(' ')[0];
 const first=arrow+' 蓝色急救包 '+metres;
 if(loadOf()+units('bandage')>capacity)return first+'\n背包已满';
 const self=life.bleeding||life.hp<hpMax(),ally=!ridge41.aid.helped;
 const use=ally?(self?'自救或救人':'可救通信员'):(self?'可自救':'可备用');
 return first+'\n绷带 1 卷 · '+use
}
function drawAid41(){
 const b=$('#assist41'),p=focusAid41(12);
 if(gapTo(relayMan41)<50)poseAid41(ridge41.elapsed);
 b.hidden=!p||!!task;
 b.dataset.offer='';b.dataset.risk='';
 // Movement can finish after F was pressed. Retire only the range notice.
 if($('#message').textContent==='再走近一些'&&(b.hidden||gapTo(p)<=2.8)){
  $('#message').hidden=true;toastTime=0
 }
 if(b.hidden)return;
 const close=gapTo(p)<=2.8,kit=p===aidKit41;
 b.disabled=!close;
 if(close&&!kit&&getQty('bandage'))b.dataset.offer='rescue';
 const press=pointer351.desktop?'F　':'点此';
 const interrupted=ridge41.aid.interruptUntil>ridge41.elapsed;
 if(close&&!kit&&interrupted&&getQty('bandage')&&reliefCall413(false)){
  put('#assist41','绷带已收回 · '+press+'再救 1 卷 / '+aidCost414+' 秒');return
 }
 const msg=kit?'拾取绷带 ×1':getQty('bandage')?'救助（按一次）· 1 卷绷带 · '+aidCost414+' 秒 · 联络东旗':ridge41.aid.taken?'没有绷带 · 可去西侧蓝白旗':'缺绷带 · 东边晒场有补给';
 // From the west corner the player can already bypass the yard. Explain
 // the cost before they leave that cover, without extending the use range.
 const metres=Math.ceil(gapTo(p))+' m';
 const terms=getQty('bandage')?'1 卷绷带 / '+aidCost414+' 秒 · 可联络东旗':'缺绷带 · 西旗可撤';
 const near=kit?kitHint415(metres):'伤员 '+metres+' · '+terms;
 put('#assist41',close?(kit||getQty('bandage')?press:'')+msg:near)
}
function mapAid41(){
 const a=ridge41.aid;
 let s='';
 for(const [p,t,c] of [[relayMan41,a.helped?'已救助':'通信员','#a04430'],[aidKit41,a.taken?'':'绷带','#155777']]){
  if(!t)continue;
  s+='<g transform="translate('+p.x+' '+p.z+')" fill="'+c+'" stroke="#fff4d2"><circle r="2.1" stroke-width=".7"/><text y="-4" text-anchor="middle" font-size="5.7" font-weight="750" stroke-width="1.5" style="paint-order:stroke">'+t+'</text></g>'
 }
 return s
}
