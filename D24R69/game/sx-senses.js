// Recognition belongs to an observer. A report contains a point in the past.
function eyeSX(e){return V(e.x,floorAtSX(e)+1.7,e.z)}
function targetSX(p,high=true){
 let k=p.prone*(high?.45:-.13),h=high?1.61-.3*p.crouch-1.05*p.prone:1.38-.37*p.crouch-.94*p.prone;
 return V(p.x+sin(p.yaw)*k,floorAtSX(p)+h+(p.lift||0),p.z+cos(p.yaw)*k)
}
function idleAbleSX(e){return e.hp>0&&!e.riding&&!e.gone&&e.role!=='patient'&&e.id!=='patient'}
function seeSX(e,p){
 let r=gapSX(e,p),dir=Math.atan2(p.x-e.x,p.z-e.z),dot=cos(e.yaw-dir);
 const looking=e.mode!=='duty',low=p.prone>.65,night=sm(1050,1170,sx.time);
 const busy=SX_LOOK&&yardBusySX(e)&&r>3.5;
 // The lamp only cancels dusk loss inside its physical beam. Facing, posture,
 // occlusion, work and actual distance still apply to every recognition.
 const lit=D24BANK&&e.watch24&&night>0&&r<38&&convoyLit24(sx,p);
 const range=(looking?38:e.role==='clerk'?34:31)*(lit?1:1-night*.42)*(low?.51:p.crouch>.5?.81:1)*(busy?.69:1);
 if(r>range||dot<(r<2?-.35:looking?.12:busy?.72:.44))return 0;
 let a=eyeSX(e),v=Number(!traceSX(a,targetSX(p)).id)+Number(!traceSX(a,targetSX(p,false)).id);
 if(!v)return 0;
 return (v===1?.61:1)*(dot<.65?.59:1)*(1-r/(range*1.35))*(low?.48:p.crouch>.5?.78:1)*(p.aim>.2?1.8:1)*(p.run>.2?1.45:1)*(r<6?2.1:1.32)
}
function factSX(e,pos,why,life){
 e.fact={x:pos.x,z:pos.z,why,at:sx.sec,until:sx.sec+life};e.nav=null;e.mode=why==='see'?'contact':'search';e.speed=0;e.scan=0;
}
function noiseSX(p,r,what){
 let found=null,dist=Infinity;
 for(let e of sx.units){
  if(!idleAbleSX(e)||e.mode==='contact')continue;
  let d=gapSX(e,p);
  if(d<dist&&d<r*(SX_LOOK?yardHearingSX(e,p,what):1)*(traceSX(eyeSX(e),targetSX(p)).id?.57:1)){found=e;dist=d}
 }
 if(!found)return;
 let e=found;
 if(e.fact&&e.fact.why==='hear'&&sx.sec-e.fact.at<1.8)return;
 factSX(e,{x:Math.round(p.x/3)*3,z:Math.round(p.z/3)*3},'hear',10);
 e.delay=.55;eventSX('hear',{who:e.id,what,x:e.fact.x,z:e.fact.z});
 if(dist<17){noteSX('「……听见什么了？」');soundSX('warn')}
}
function relaySX(e){
 const m=e.msg;
 if(!m)return;
 if(!idleAbleSX(e)||sx.sec>m.expire){e.msg=null;eventSX('interrupted',e.id);return}
 if(sx.sec<m.at)return;
 e.msg=null;
 for(let b of sx.units){
  if(D24BANK&&(e.watch24||b.watch24)&&gapSX(e,b)>21)continue;
  if(!idleAbleSX(b)||b===e||b.mode==='contact'||gapSX(e,b)>30)continue;
  if(b.role!=='guard'&&b.id!=='driver'&&b.id!=='clerk')continue;
  if(b.fact&&b.fact.at>m.sent)continue;
  factSX(b,m,'report',13);b.delay=.6;
  eventSX('report',{from:e.id,to:b.id,x:m.x,z:m.z})
 }
}
function muzzleGuardSX(e){return eyeSX(e).add(V(.42*sin(e.yaw),-.46,.42*cos(e.yaw)))}
function guardShotSX(e,p){
 const a=muzzleGuardSX(e),q=targetSX(p,!!e.highShot),b=traceSX(a,q);
 if(b.id){e.highShot=true;return false}
 for(const f of sx.units)if(e!==f&&f.hp>0&&!f.gone&&!f.riding&&acrossSX(a,q,solidSX(f.x,floorAtSX(f)+1,f.z,.85,2,.85,'ally'))<1)return false;
 e.shots=(e.shots||0)+1;e.flash=.15;e.cool=1.54;e.highShot=false;
 let hit=randomSX()<clamp(1.09-gapSX(e,p)*.016-.14*p.run-.17*p.prone,.32,.99);
 eventSX('shot',{who:e.id,hit});soundSX('shot');streakSX(a,q,hit,e);
 if(hit)hurtSX(19+Math.floor(randomSX()*7),e);else noteSX('子弹擦过身旁，找实墙！');
 return true
}
function senseSX(e,p,dt){
 relaySX(e);
 if(!idleAbleSX(e))return;
 let v=seeSX(e,p),r=gapSX(e,p);
 e.flash=Math.max(0,(e.flash||0)-dt);
 e.cool=Math.max(0,(e.cool||0)-dt);
 e.heat=clamp((e.heat||0)+dt*(v||-.43),0,1);
 if(v&&e.mode!=='contact'&&(e.heat>=.15||e.mode==='notice')){
  if(e.mode!=='notice'){
   eventSX('notice',e.id);e.mode='notice';e.speed=0;
   if(r<17)noteSX('「谁在那儿？」');
   soundSX('warn')
  }
  e.fact={x:p.x,z:p.z,at:sx.sec,until:sx.sec+6,why:'glimpse'};
  if(e.heat>=.999){
   eventSX('confirm',e.id);factSX(e,p,'see',16);e.cool=Math.max(e.cool,.85);e.contactStart=sx.sec;
   if(!e.lastCry||sx.sec-e.lastCry>6){
    e.msg={sent:sx.sec,at:sx.sec+.9,expire:sx.sec+3,x:p.x,z:p.z};e.lastCry=sx.sec;
    noteSX(e.watch24?'「桥口有人！隐蔽！」':'「院里有人！警卫！」');soundSX('alarm')
   }
  }
 }
 if(e.mode==='duty')return;
 if(!e.fact||sx.sec>=e.fact.until){e.mode='duty';e.heat=0;e.fact=null;e.nav=null;eventSX('resume',e.id);return}
 let f=e.fact;
 if(e.mode==='contact'){
  if(v){f.x=p.x;f.z=p.z;f.at=sx.sec;f.until=sx.sec+16}
  else if(sx.sec-f.at>.42){e.mode='search';e.heat=.36;e.scan=0;eventSX('lost',{who:e.id,x:f.x,z:f.z})}
 }
 let want=Math.atan2(f.x-e.x,f.z-e.z);
 e.yaw+=clamp(vAngle(want-e.yaw),-dt*4.9,dt*4.9);e.speed=0;
 if(e.mode==='notice'&&!v&&sx.sec-f.at>.55){e.mode='search';e.scan=0}
 if(e.mode==='contact'){
  if(!v||Math.abs(vAngle(want-e.yaw))>.16)return;
  const armed=e.role==='guard';
  if(armed){
   if(r>23&&!e.watch24)goSX(e,f.x,f.z,dt,3.25,20);
   else if(e.cool<=0&&!guardShotSX(e,p)){
    e.stuck=(e.stuck||0)+dt;
    if(e.stuck>.34)goSX(e,e.x+cos(want)*1.4+sin(want)*.5,e.z-sin(want)*1.4+cos(want)*.5,dt,1.85)
   }
  }else if(r>4.6&&e.role!=='clerk'&&e.role!=='driver')goSX(e,f.x,f.z,dt,2.25,3);
  else if(r<1.7&&sx.sec-e.contactStart>1.25&&e.cool<=0){hurtSX(12,e);e.cool=1.5}
 }else if(e.mode==='search'){
  if(e.delay>0){e.delay-=dt;return}
  if(!e.scan&&gapSX(e,f)>1.4)goSX(e,f.x,f.z,dt,e.role==='guard'?2.72:1.65,1.25);
  else{e.scan=(e.scan||0)+dt;e.yaw=want+1.7*sin(e.scan*1.8)}
 }
}
function bodyTarget24(e){
 const h=e.id==='patient'?.74:1.94;
 return solidSX(e.x,floorAtSX(e)+h*.5,e.z,1.02,h,1.02,e.id)
}
function firePathSX(a,dir,muzzle,sets=null,ground=true){
 let end=a.clone().addScaledVector(dir,65),aim=traceSX(a,end,0,sets,ground),q=aim.point;
 // Preserve the background trace for diagnostics. For a reticle on a visible actor,
 // converge within the exposed chord only. Physical cover still wins from the muzzle.
 if(!sets&&ground){
  let nearest=aim.f;
  for(const e of sx.units){
   if(e.hp<=0||e.gone||e.riding)continue;
   const box=bodyTarget24(e),at=acrossSX(a,end,box);
   // A bystander between the shoulder camera and barrel is not a forward target.
   if(at>=nearest||at<=0||at*65<=dir.dot(muzzle.clone().sub(a)))continue;
   const far=Math.min(1-acrossSX(end,a,box),aim.f);
   if(far<=at+1e-7)continue;
   nearest=at;q=a.clone().lerp(end,(at+far)*.5)
  }
 }
 let hit=traceSX(muzzle,q,0,sets,ground);
 return {aim,hit,q,near:!!hit.id&&hit.point.distanceTo(q)>.13};
}
function blockedMuzzleSX(id){
 const label=({window:'窗台',wall:'墙角','scale-window':'窗框',sill:'窗台',table:'桌沿',truck:'车身',door:'蓝门',stone:'石墙',post:'木柱',trunk:'树干',crate:'果箱',grain:'粮袋',hay:'草垛'})[id]||'近处掩体';
 return '枪口受阻 · 离'+label+'太近了'
}
function shotSX(){
 let p=sx.player;if(p.cool>0||p.wrap||p.press||p.vault||p.dive>.22||sxPage)return;
 if(!p.ammo){noteSX('空膛 · 没有备用弹');soundSX('click');return}
 // A snap shot uses the displayed axis, even if a new mouse packet
 // has arrived since the previous draw. Never force a prone body through a wall.
 const optical=camera.getWorldDirection(V()),facing=Math.atan2(optical.x,optical.z);
 const turn=vAngle(facing-p.yaw);
 if(Math.abs(turn)>.001&&!r6TurnAllowed(p,turn)){
  noteSX('转身受阻 · 移出掩体再开火');return
 }
 // A post between the camera and the body is not a target behind
 // the shooter. A wall in front of the body still blocks the muzzle.
 const screenOrigin=camera.position.clone();
 const torsoDepth=V(p.x,floorAtSX(p)+1.35,p.z).sub(screenOrigin).dot(optical);
 if(torsoDepth>0&&traceSX(screenOrigin,screenOrigin.clone().addScaledVector(optical,torsoDepth)).id){
  noteSX('近处挡住准星 · 横移后再开火');return
 }
 p.yaw+=turn;
 p.armed=true;p.ammo--;p.cool=.46;p.aim=1;
 hero.position.set(p.x,floorAtSX(p),p.z);hero.rotation.y=p.yaw;
 poseSX(0,{...p,ballistic:true,floor:D24BANK?riverFloor24(p):heightSX,carry:true,pitch:Math.asin(optical.y),recoil:0});p.recoil=1;
 const a=camera.position.clone(),m=muzzleSX(),dir=camera.getWorldDirection(V());
 let {aim,hit,q,near}=firePathSX(a,dir,m);
 let best=hit.f,actor=null;
 for(let e of sx.units){
  if(e.hp<=0||e.gone||e.riding)continue;
  let t=acrossSX(m,q,bodyTarget24(e));
  if(t<best){best=t;actor=e}
 }
 let end=m.clone().lerp(q,best);
 if(actor){
  actor.hp=Math.max(0,actor.hp-53);
  if(actor.hp===0)actor.fallenAt=sx.tick;
  if(actor.hp>0&&idleAbleSX(actor))factSX(actor,{x:Math.round(p.x/3)*3,z:Math.round(p.z/3)*3},'hear',12);
  noteSX(actor.hp?'对方负伤了':'一人倒下了')
 }else if(near)noteSX('枪口受阻 · 子弹打在近处');
 else if(aim.id)noteSX('击中掩体');
 else noteSX('打空了');
 eventSX('pistol',{muzzle:m.toArray(),aim:aim.id,hit:actor?.id||hit.id||aim.id,near});
 soundSX('shot');streakSX(m,end,true);noiseSX(p,53,'gun');
 if(near&&!actor)noteSX(blockedMuzzleSX(hit.id))
}
