// North Pass only. Atlas coordinates are in metres, with Z 200 south of
// scene origin. One logical slot per soldier, even when switching variants.
const duty41=[
 // callsign, weapon, normal position and facing, handover position and facing
 ['W1','rifle',[-48,102,-56,122],[-33,91,-32,80]],
 ['N1','belt', [14,110,5,137],   [14,110,28,133]],
 ['N3','rifle',[18,83,20,98],    [7,85,2,77]],
 ['E1','scout',[68,94,56,97],    [87,79,93,73]],
 ['N2','watch',[-11,119,0,145],  [-11,119,-26,149]],
 ['W2','scout',[-58,133,-57,151],[-53,113,-58,101]]
];
const weapon41={
 scout:{label:'搜查手',eye:20,reach:14,spread:63,aim:1.25,interval:2.8,loss:15,limit:12},
 rifle:{label:'岗哨步枪',eye:32,reach:29,spread:34,aim:1.65,interval:3.3,loss:18,limit:6},
 belt:{label:'轻机枪',eye:36,reach:34,spread:22,aim:1.80,interval:3.8,loss:8,limit:0},
 watch:{label:'观察哨',eye:38,reach:0,spread:27,aim:2,interval:0,loss:0,limit:0}
};
function step41(){return ((ridge41.elapsed||0)+(ridge41.phase||0))%78}
function shift41(){const t=step41();return t>=34&&t<46}
function slot41(id){
 return id>=6&&id<10 || (id===10||id===11)&&(ridge41.mode==='C'||ridge41.mode==='C0')
}
function post41(id){
 const row=duty41[id-6];
 if(!row)return {x:0,z:-50,yaw:0};
 const t=step41();
 // After one minute on gate watch without a pending order, the same
 // sentry walks the field line on the watch clock. Dispatch takes priority.
 if(id===8&&ridge41.elapsed>=60&&!ridge41.relay){
  const lap=t%39;
  return lap>=13&&lap<26?
   {x:-26,z:-155,yaw:Math.atan2(18,-15)}:
   {x:-5,z:-147,yaw:Math.atan2(8,-14)}
 }
 // An acknowledged road alarm lets W1 begin the next handover early.
 // The return leg (46 to 78) stays open. Only the normal patrol movement
 // changes destination, never a search, aim or ongoing engagement.
 const early=id===6&&ridge41.relay?.westCover;
 // The dry bank is checked twice per watch. Entering the culvert
 // does not cause a sentry to be created behind the outlet.
 const away=id===9?t%39>=8&&t%39<30:
   id===6||id===11?(early||t>=25)&&t<46:id===8?t>=31&&t<51:
   id===7||id===10?t>=31&&t<46:shift41();
 const [x,z,a,b]=row[away?3:2];
 return {x,z:z-200,yaw:Math.atan2(a-x,b-z)}
}
function role41(id){
 if(!slot41(id)||ridge41.mode==='A')return null;
 return weapon41[id===7&&ridge41.mode!=='C'?'rifle':duty41[id-6][1]]
}
function guardInfo41(e){
 const r=e.duty41;
 let cue='';
 if(e.present41&&e.hp>0&&r){
  if(r===weapon41.watch&&e.mode==='chase')cue=e.signal41>0?'观察哨正在传信':'警报已发出';
  else if(r===weapon41.belt&&e.mode==='aim'){
   if(e.burst41)cue='机枪点射 · 退回墙后';
   else if(e.cooldown>r.aim)cue=e.belts41===0?'机枪装填 · 可以移动':'机枪停射 · 可以移动';
   else if(e.windup>0)cue='机枪架起 · 寻找硬掩体';
  }
 }
 return {id:duty41[e.id-6]?.[0]||'',label:r?.label||'巡逻兵',cue}
}
// Initial patrols use the same positions in A/B/C. A keeps the original
// clutch-and-chase AI. B holds posts. C0 adds lookouts, C enables the MG.
function placeGuard41(e){
 e.present41=slot41(e.id);
 e.duty41=role41(e.id);
 if(!e.present41){e.hp=0;e.mode='down'}
 e.burst41=e.belts41=e.next41=e.signal41=e.rack41=0;
 e.anchor41={x:e.x,z:e.z};
 e.target41=null;
 e.defence415=null;e.westSight415=false;e.outside415=0;
 e.arc41=post41(e.id).yaw;
}
// Only the initial alarm sector chooses the patrol. The later observation
// point is fixed now too. Nothing here follows the player through the yard.
const relief413={
 road:[[-35,-126.5,-51,-116,2.4],[-33.8,-141,-21,-145]],
 drain:[[23,-132,36,-134,2.4],[25,-145,7,-149]],
 west:[[-30,-154,-47,-132]]
};
function waypoint413(wing,leg){
 const [x,z,a,b,wait=0]=relief413[wing][leg];
 return {x,z,yaw:Math.atan2(a-x,b-z),wait}
}
// When a path is cut, prefer the nearest usable face of a real structure.
// Only try once. The guard still has to walk there, using normal navigation.
// Sample the wall at chest height independently of the navigation obstacle.
function shelter413(e,yaw){
 const spots=[];
 for(const [cx,cz,w,d] of ridgeBlock41){
  if(Math.hypot(cx-e.x,cz-e.z)>12+(w+d)*.5)continue;
  for(const side of [-1,1]){
   const a=clamp(e.x,cx-w*.5+.68,cx+w*.5-.68);
   const b=clamp(e.z,cz-d*.5+.68,cz+d*.5-.68);
   for(const [x,z,nx,nz] of [[cx+side*(w*.5+1),b,-side,0],[a,cz+side*(d*.5+1),0,-side]]){
    const dist=Math.hypot(x-e.x,z-e.z);
    if(dist<=12)spots.push({x,z,nx,nz,dist})
   }
  }
 }
 for(const {x,z,nx,nz,dist} of spots.sort((a,b)=>a.dist-b.dist)){
  let open=true;
  const n=Math.ceil(dist/.21)||1;
  for(let i=1;i<=n;i++){
   const px=mix(e.x,x,i/n),pz=mix(e.z,z,i/n),[u,v]=displace(px,pz);
   if(Math.hypot(u-px,v-pz)>.001){open=false;break}
  }
  if(!open)continue;
  const eye=V(x,floorAt(x,z)+1.4,z);
  if(!vision353(eye,eye.clone().add(V(nx*1.65,0,nz*1.65)))){
   // A wall at our back or flank, never deliberately face into it.
   const aligned=sin(yaw)*nx+cos(yaw)*nz;
   if(aligned>.3)yaw=Math.atan2(nz,-nx)+(sin(yaw)*nz-cos(yaw)*nx<0?PI:0);
   return {x,z,yaw,nx,nz}
  }
 }
 return null
}
function watch413(o,guard){
 if(o.orderState==='watching')return;
 o.reachedAt=ridge41.elapsed;
 o.orderState='watching';
 o.advanceAt=o.post.wait&&!o.reason?o.reachedAt+o.post.wait:null;
 guard.route=null
}
function returnToPost41(e,dt,move,turn){
 const order=ridge41.relay;
 const response=e.id===8&&order?.sent&&order.until>ridge41.elapsed&&
  (order.orderState==='moving'||order.orderState==='watching');
 const post=response?ridge41.relay.post:post41(e.id),target=e.target41;
 if(!target||target.x!==post.x||target.z!==post.z||target.yaw!==post.yaw){
  e.route=null;e.target41=post
 }
 e.defence415=null;e.westSight415=false;e.outside415=0;
 e.arc41=post.yaw;
 if(Math.hypot(e.x-post.x,e.z-post.z)>.36){
  const arrived=move(e,post.x,post.z,response?3.12:e.id===9?1.96:2.18,dt,!response&&e.mode==='patrol');
  if(response){
   if(order.departedAt==null&&Math.hypot(e.x-order.origin.x,e.z-order.origin.z)>1)order.departedAt=ridge41.elapsed;
   // Route exhaustion can mean A* stopped at the nearest reachable cell.
   const remaining=Math.hypot(e.x-post.x,e.z-post.z);
   order.idle=e.speed<.04?(order.idle||0)+dt:0;
   if(remaining<=.36)watch413(order,e);
   else if(arrived&&remaining<.6&&order.idle<.5)e.route=null;
   else if(arrived||order.idle>.85){
    const cover=order.reason?null:shelter413(e,post.yaw);
    order.reason='route-blocked';
    order.post=cover||{x:e.x,z:e.z,yaw:post.yaw};e.target41=order.post;
    order.idle=0;e.route=null;
    order.fallback=cover?'wall':'hold';
    if(!cover)watch413(order,e)
   }
  }
  e.arc41=e.yaw
 }else{
  e.speed=0;e.route=null;
  if(response)watch413(order,e);
  const scan=(e.id===7?.025:.14)*sin(.84*step41()+e.id);
  turn(e,post.yaw+scan,dt,2.4)
 }
 e.anchor41.x=e.x;e.anchor41.z=e.z
}
function cancelGuardBurst41(e){
 if(e.burst41){
  // Returning to cover interrupts the rest of the burst. Reappearing
  // never resumes an old trigger pull or an old fire solution.
  e.cooldown=Math.max(e.cooldown,weapon41.belt.interval);
  e.burst41=e.next41=0
 }
 e.rack41=e.windup=0
}
function watchPost41(e,dt,turn){
 // A sentry can search the arc of a sound without walking towards the
 // unseen player. A report concerns the last heard point, never a live lock.
 e.speed=0;e.route=null;
 const bearing=e.look+.35*sin(e.memory*2.1);
 const bound=e.duty41===weapon41.belt?.38:1.61;
 turn(e,e.arc41+clamp(vAngle(bearing-e.arc41),-bound,bound),dt,3)
}
function engage41(e,d,yaw,dt,units,move,turn){
 const r=e.duty41;
 const mg=r===weapon41.belt;
 e.speed=0;
 if(r===weapon41.watch){
  e.mode='chase';e.subtask='signal';
  turn(e,yaw,dt,3.5);return
 }
 // N3 can watch the north road after seeing a close crossing at the
 // drying yard. Only the assigned cone changes. Body, muzzle, turn speed,
 // recognition, close defence, aim and cooldown keep their normal rules.
 const order=ridge41.relay;
 if(e.id===8&&order?.eastApproach415&&e.sees&&e.hot&&d<=9&&e.seenX<e.x){
  const post=order.post;
  const [x,z]=ridgeRoads41.drain.at(-2);
  e.defence415=Math.atan2(x-post.x,z-post.z)
 }else if(e.defence415!=null&&e.westSight415&&e.sees&&e.hot&&d<=9&&e.seenX>=e.x+.5){
  // A visible retreat back into the yard releases the rifle. A half metre
  // of hysteresis prevents tiny sidesteps from toggling the assignment.
  e.defence415=null;e.westSight415=false;e.outside415=0
 }
 // Changing the firing assignment must not drag the normal search arc
 // with it. Returning to patrol clears the temporary defensive assignment.
 const delta=vAngle(yaw-(e.defence415??e.arc41));
 const sector=r.spread*PI/180;
 // Close defence is possible for a rifle. A mounted gun cannot spin
 // around the post and engage someone coming out of the northern yard.
 let within=Math.abs(delta)<=sector||(!mg&&(d<=9||r===weapon41.scout));
 // A reassigned N3 prioritises the fork. After 7.5 seconds of continuous
 // tracking with a clear shot he may also engage outside that arc.
 // Start at the edge, including a half-body width on the inside. Once
 // tracking, crossing the edge is not a loss of contact. Do not bank
 // time spent fighting at the post or covering the centre of the road.
 // Authorisation only, never skip normal aim.
 const covering=e.id===8&&r===weapon41.rifle&&e.defence415!=null;
 const lane=d<=r.reach&&(within||covering)&&fireLane353(e,units);
 if(covering){
  const tracking=e.sees&&e.hot&&lane&&Math.abs(vAngle(yaw-e.yaw))<=.24;
  const dwell=7.5;
  const edge=d>9&&(sector-Math.abs(delta))*d<=.45;
  e.outside415=tracking&&(edge||e.outside415>0)?Math.min(dwell,(e.outside415||0)+dt):0;
  if(e.outside415>=dwell-1e-7)within=true
 }
 if((d>r.reach||!within)&&r===weapon41.scout){
  e.mode='chase';e.windup=e.rack41=0;
  if(Math.hypot(e.x-e.anchor41.x,e.z-e.anchor41.z)<r.limit){
   move(e,player.x,player.z,2.76,dt);
   e.arc41=e.yaw;return
  }
 }
 if(!within||!lane){
  cancelGuardBurst41(e);
  e.mode='chase';e.subtask='hold';
  turn(e,mg?e.arc41+clamp(delta,-sector,sector):yaw,dt,mg?1.5:4.2);
  return
 }
 e.mode='aim';e.route=null;
 const error=turn(e,yaw,dt,mg?1.65:4.6);
 if(error>.24){cancelGuardBurst41(e);return}
 if(e.burst41){
  e.next41-=dt;
  if(e.next41<=1e-7)enemyFire31(e);
  return
 }
 if(e.cooldown>r.aim){e.rack41=e.windup=0;return}
 if(!e.rack41){
  e.rack41=1;
  if(front31.ai?.units[e.id]===e)rangeFx.audio('bolt',mg?2:1,0,mg?.76:.37)
 }
 e.windup=Math.min(1,e.windup+dt/r.aim);
 if(e.windup<1||e.cooldown>0)return;
 enemyFire31(e)
}
function confirmRound41(e){
 e.rack41=0;
 if(e.duty41===weapon41.belt){
  if(++e.burst41<5){e.next41+=.20;return}
  e.next41=e.burst41=0;e.belts41=(e.belts41+1)%3;
  e.cooldown=e.belts41?weapon41.belt.interval:6;
 }else e.cooldown=e.duty41.interval;
 e.windup=0
}

// A post may ring in a single sector after identification. The north-yard
// rifleman physically repositions. He receives neither coordinates nor aim.
// Breaking contact before the ring completes or disabling the post cancels it.
function ring41(e){
 if(!e.duty41||e.id===8||ridge41.relay||e.hp<=0)return;
 const wing=e.id===6||e.id===11?'west':e.id===9?'drain':'road';
 ridge41.relay={wing,sender:e.id,bell:ridge41.elapsed+2,leg:0,post:waypoint413(wing,0),sent:false}
}
function relayTick41(units){
 const r=ridge41.relay,n=units[8];
 // Keep a continuous, close sighting even if the report has expired.
 // A missing sample invalidates the crossing, never infer it in cover.
 if(n?.defence415!=null){
  if(!n.sees||!n.hot||n.hp<=0)n.outside415=0;
  n.westSight415=n.hp>0&&n.hot&&n.sees&&Math.hypot(n.seenX-n.x,n.seenZ-n.z)<=9&&
   (n.seenX<n.x||n.westSight415)
 }
 if(!r)return;
 const e=units[r.sender],t=ridge41.elapsed;
 if(r.sent){
  if(t>=r.until){ridge41.relay=null;return}
  // A completed report still exists even if a responder is lost. A fresh
  // engagement supersedes the order permanently, including on stand-down.
  if(['moving','watching'].includes(r.orderState)&&(!n.hp||n.mode!=='patrol'||n.hot||n.sees)){
   r.orderState='cancelled';r.reason=n.hp?'engaged':'down'
  }else if(r.orderState==='watching'&&r.advanceAt!=null&&t>=r.advanceAt){
   r.leg++;r.post=waypoint413(r.wing,r.leg);r.requested={...r.post};
   r.idle=0;r.advanceAt=null;r.orderState='moving'
  }
  // This runs before perception, so n.seenX/Z can certify the previous
  // tick only. Never bridge a missing sighting or a blocked substitute post.
  if(r.wing==='drain'&&r.leg===0&&r.reachedAt!=null&&!r.fallback){
   r.eastApproach415=r.orderState==='cancelled'&&r.reason==='engaged'&&
    n.target41===r.post&&n.hp>0&&n.sees&&n.hot&&n.seenX>=n.x&&
    Math.hypot(n.x-r.post.x,n.z-r.post.z)<=.36&&Math.hypot(n.seenX-n.x,n.seenZ-n.z)<=9
  }
  return
 }
 if(!e.hp||!e.hot||!e.sees){ridge41.relay=null;return}
 if(t<r.bell)return;
 r.sent=true;r.until=t+42;
 // Check the roster once at the bell. W2 stays on the gate approach
 // and W1 walks to his usual relief post. Neither gets a player position.
 const west=units[6],scout=units[11];
 r.westCover=r.wing==='road'&&west.hp>0&&west.mode==='patrol'&&scout.hp>0&&scout.mode==='patrol';
 // Eligibility is sampled once. Never clear an ongoing search to get
 // a free responder, nor hand a stale order to someone who was busy.
 const free=n.hp>0&&n.mode==='patrol'&&!n.hot&&!n.sees;
 r.orderState=free?'moving':'declined';
 r.reason=free?'':n.hp?'busy':'down';
 r.assignedAt=t;r.origin={x:n.x,z:n.z};r.requested={...r.post};r.idle=0;
 if(front31.ai?.units===units)rangeFx.audio('start',1,0,.68)
}
