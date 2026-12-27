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
 // The dry bank is checked twice per watch. Entering the culvert
 // does not cause a sentry to be created behind the outlet.
 const away=id===9?t%39>=8&&t%39<30:
   id===6||id===11?t>=25&&t<46:id===8?t>=31&&t<51:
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
 e.arc41=post41(e.id).yaw;
}
function returnToPost41(e,dt,move,turn){
 const response=e.id===8&&ridge41.relay?.sent&&ridge41.relay.until>ridge41.elapsed;
 const post=response?ridge41.relay.post:post41(e.id),target=e.target41;
 if(!target||target.x!==post.x||target.z!==post.z||target.yaw!==post.yaw){
  e.route=null;e.target41=post
 }
 e.arc41=post.yaw;
 if(Math.hypot(e.x-post.x,e.z-post.z)>.36){
  move(e,post.x,post.z,response?3.12:e.id===9?1.96:2.18,dt);
  e.arc41=e.yaw
 }else{
  e.speed=0;e.route=null;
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
 const delta=vAngle(yaw-e.arc41);
 const sector=r.spread*PI/180;
 // Close defence is possible for a rifle. A mounted gun cannot spin
 // around the post and engage someone coming out of the northern yard.
 const within=Math.abs(delta)<=sector||(!mg&&(d<=9||r===weapon41.scout));
 if((d>r.reach||!within)&&r===weapon41.scout){
  e.mode='chase';e.windup=e.rack41=0;
  if(Math.hypot(e.x-e.anchor41.x,e.z-e.anchor41.z)<r.limit){
   move(e,player.x,player.z,2.76,dt);
   e.arc41=e.yaw;return
  }
 }
 if(!within||d>r.reach||!fireLane353(e,units)){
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
 const [x,z,a,b]=({road:[-26,-155,-15,-138],west:[-30,-154,-47,-132],drain:[10,-163,30,-143]})[wing];
 ridge41.relay={wing,sender:e.id,bell:ridge41.elapsed+2,post:{x,z,yaw:Math.atan2(a-x,b-z)},sent:false}
}
function relayTick41(units){
 const r=ridge41.relay;
 if(!r)return;
 const e=units[r.sender],n=units[8],t=ridge41.elapsed;
 if(!n.hp||r.sent&&t>=r.until){ridge41.relay=null;return}
 if(r.sent)return;
 if(!e.hp||!e.hot||!e.sees){ridge41.relay=null;return}
 if(t<r.bell)return;
 r.sent=true;r.until=t+42;
 // A report can only redirect a free guard. Existing visual contact wins.
 if(n.mode==='search'&&!n.hot&&!n.sees){n.memory=.001}
 if(front31.ai?.units===units)rangeFx.audio('start',1,0,.68)
}
