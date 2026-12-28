// The wounded radio operator faces the back slope. No access to guard orders,
// targets, combat timers or the future patrol route. Keep observation private
// until the player completes a dressing. Game time is the only clock here.
function startWatch414(){
 return {next:0,track:null,person:null,flag:null}
}
function scan414(t,d){
 // Glance across the yard unaided. Face forward before someone reaches the kit.
 return .74*sin(t*.84)*sm(3.5,7,d)
}
function seenZone414(x,z){
 if(x< -16)return z< -143?'西库北侧':z< -129?'西库旁':'木堆边';
 if(x>15)return z< -139?'晒场北沿':'晒场边';
 return z< -147?'背坡':'北院'
}
function tickWatch414(){
 const a=ridge41.aid,t=ridge41.elapsed,w=a?.watch;
 if(!w||t+1e-7<w.next||a.helped||panel||ridge41.status!=='play')return;
 w.next=(Math.floor(4*t+1e-6)+1)*.25;
 // Pose the real head even while the player is out of drawing range.
 poseAid41(t);
 const m=propsAid41.man;
 const eye=m.eyePair[0].getWorldPosition(V()).lerp(m.eyePair[1].getWorldPosition(V()),.5);
 const face=m.skull.getWorldDirection(V());face.y=0;face.normalize();
 function visible(p,range){
  const dx=p.x-eye.x,dz=p.z-eye.z,d=Math.hypot(dx,dz);
  if(d>range||d<.1||face.x*dx+face.z*dz<.34*d||Math.abs(eye.y-p.y)>d*.94)return false;
  // The helping rabbit can also get between the observer and a distant lane.
  const u=((player.x-eye.x)*dx+(player.z-eye.z)*dz)/(d*d);
  if(u>0&&u<1&&Math.hypot(player.x-eye.x-u*dx,player.z-eye.z-u*dz)<.47){
   const y=mix(eye.y,p.y,u);
   if(y>=player.y&&y<player.y+2.1-motion.low*.39)return false
  }
  return vision353(eye,p)
 }
 // Only the north-yard relief rifleman is relevant to these two crossings.
 const e=front31.ai.units[8];
 if(e?.present41&&e.hp>0&&e.duty41===weapon41.rifle&&
   visible(V(e.x,e.y+1.94,e.z),38)&&visible(V(e.x,e.y+1.35,e.z),38)){
  const prev=w.track;
  if(prev&&t>prev.at&&t-prev.at<=.38){
   const dx=e.x-prev.x,dz=e.z-prev.z,step=Math.hypot(dx,dz);
   let move=w.person?.move||null;
   if(step>=.32&&step<=4.4*(t-prev.at)){
    const dir=['北','东北','东','东南','南','西南','西','西北'][(Math.round(Math.atan2(dx,-dz)*4/PI)+8)%8];
    move={at:t,dir}
   }
   w.person={at:t,place:seenZone414(e.x,e.z),move}
  }
  w.track={x:e.x,z:e.z,at:t}
 }else w.track=null;
 // A red pennant records a deployment, even when the man never reaches his
 // post. Sample three actual vertices away from the pole. No reading through
 // buildings. A stationary lowered mast is not an observation.
 flySignals413();
 for(const mast of signalMasts413){
  const {cloth,wing,y}=mast;
  if(!cloth.visible||cloth.position.y-y<3.8)continue;
  let count=0;
  for(const index of mast.samples){
   const p=V().fromBufferAttribute(cloth.geometry.attributes.position,index).add(cloth.position);
   if(visible(p,64))count++
  }
  if(count>=2)w.flag={at:t,side:wing==='road'?'西库':'晒场'}
 }
}
function handover414(a){
 // Forget the underlying coordinates. The report is not a live actor marker.
 const {person,flag}=a.watch;
 if(person?.move)Object.freeze(person.move);
 a.report=Object.freeze({person:person&&Object.freeze(person),flag:flag&&Object.freeze(flag)});
 a.watch=null
}
function reportItem414(){
 const a=ridge41.aid,p=a?.report;
 if(!a?.helped||!p)return null;
 const person=p.person,flag=p.flag;
 // Prefer direct observations. After 20 s a newer pennant is more useful.
 if(person&&(!flag||a.at-person.at<20||flag.at<person.at+8))return person;
 return flag
}
// Only reconcile a past report with a confirmed player takedown. No
// live status check: a report remains historical when a sentry disappears.
function recordRifle414(e){
 const a=ridge41.aid;
 if(a&&ridge41.status==='play'&&e.id===8&&e.present41&&e.duty41===weapon41.rifle&&e.hp===0)
  a.rifleDownAt=ridge41.elapsed
}
function resolved414(entry){
 const at=ridge41.aid?.rifleDownAt;
 return !!entry?.place&&at!=null&&entry.at<=at
}
function intelLine414(){
 const a=ridge41.aid;
 if(!a?.helped||!a.report)return '';
 const e=reportItem414(),now=ridge41.elapsed;
 if(!e)return '通信员 · 没看清守军的去向';
 if(resolved414(e))return e.place+'目击 · 你已击倒这名步枪手';
 const age=Math.max(0,Math.floor(now-e.at));
 if(age>=35)return '消息已过时 · '+t41(e.at)+' 曾在'+(e.place||e.side)+'看见'+(e.place?'步枪手':'红旗');
 const text=(age>=15?'旧消息':'通信员')+' · '+(age?age+' 秒前':'刚才');
 if(!e.place)return text+'见'+e.side+'红旗，没看清人';
 const move=e.move,dt=move?Math.floor(now-move.at):0;
 return text+'在'+e.place+'见到步枪手'+(move&&dt<35?'，'+(dt>age+1?dt+' 秒前':'')+'往'+move.dir+'走':'')
}
function radioCall414(){
 const a=ridge41.aid;
 if(!a?.helped||!a.report)return '';
 const t=ridge41.elapsed-a.at;
 if(t>4.75)return '';
 const e=reportItem414();
 if(!e)return '通信员 · 没看清守军去向';
 if(resolved414(e))return e.place+' · 你已击倒这名步枪手';
 const prefix=(ridge41.elapsed-e.at>=15?'旧报 ':'目击 ')+t41(e.at)+' · ';
 if(!e.place)return prefix+e.side+'红旗，没看清人';
 return prefix+e.place+'见步枪手'+(e.move&&e.at-e.move.at<=1?'往'+e.move.dir+'走':'')
}

// Pencil annotations cover a named area, never an actor's exact location.
// A pennant alone only marks a roof. Fade last sightings and retire stale ink.
function mapNotes414(){
 const e=reportItem414();
 if(!e||resolved414(e))return '';
 const age=ridge41.elapsed-e.at;
 if(age>=35)return '';
 const zones={'西库北侧':[-33,-149],'西库旁':[-31,-137],'木堆边':[-45,-120],
  '晒场北沿':[30,-145],'晒场边':[27,-132],'北院':[0,-135],'背坡':[-9,-156]};
 const [x,z]=e.place?zones[e.place]:e.side==='晒场'?[53.8,-133]:[-29.44,-136];
 const ink=e.place?'#a63829':'#b13a21';
 const stamp=e.place?
  '<ellipse rx="11.5" ry="7.7" transform="rotate(-12)" fill="#f4805233" stroke-dasharray="3.5 1.8"/>':
  '<path d="M0 1v-11l8 1.4-2.6 2 2.6 2-8-.6" fill="#cd513a"/>';
 return '<g transform="translate('+x+' '+z+')" stroke="'+ink+'" stroke-width="1.1" opacity="'+(age>=15?.55:1)+'">'+stamp+'</g>'
}
