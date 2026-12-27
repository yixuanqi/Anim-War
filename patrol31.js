// Guards keep only the last seen position (or the source of a sound).
// All clocks below are in real seconds. The travel clock controls light and fires.
const relief35=()=>life.time%1<1/3;
function makePatrol31(){
 const yard=points=>points.map(([x,z])=>[YARD32.x+x,YARD32.z+z]);
 const routes=[
  [[0,-9],[0,0]],
  [[24,3],[12,4],[8,.5],[8,-10],[14,-14],[22,-10],[23,-1]],
  [[-23,-17],[-27,-22],[-28,-33],[-20,-36],[-17,-28],[-19,-21]],
  [[7,-36],[7,-45],[7,-56],[6,-63],[7,-56],[7,-45]],
  yard([[6,-6]]),
  yard([[-11,-3],[2,-3],[3,12],[12,12],[12,0],[2,-3]]),
  [[-38,-136],[-38,-149],[-41,-158],[-38,-149]],
  [[1,-147]],
  [[-14,-132],[12,-132]],
  [[31,-160],[38,-160],[26,-160]]
 ];
 const camps=outsideStops.filter(s=>s.kind==='camp');
 const units=routes.map((_,id)=>({id,hp:80}));
 function initial(id){
  const start=id>=6&&id!==7?(body34().seed>>>(id-6))%routes[id].length:0;
  const [x,z]=routes[id][start],[xx,zz]=routes[id].length>1?routes[id][(start+1)%routes[id].length]:[x,z+1];
  const yaw=Math.atan2(xx-x,zz-z);
  return {x,z,yaw,hp:80,way:(start+1)%routes[id].length,mode:'patrol',speed:0,alert:0,windup:0,lure:false,
   // Point estimates survive a save. Live line-of-sight and routes never do.
   seenX:x,seenZ:z,soundX:x,soundZ:z,travelYaw:yaw,source:'',subtask:'',
   goalX:x,goalZ:z,scans:0,dwell:0,afterImage:0,radio:0,reportIn:0,reportX:x,reportZ:z,sender:-1,
   cooldown:0,hot:false,lastX:x,lastZ:z,memory:0,pause:0,look:yaw,heard:0,fireSeen:'',checked:0};
 }
 const fields=Object.keys(initial(0));
 function save(){return units.map(e=>Object.fromEntries(fields.map(k=>[k,e[k]])))}
 function live(e,v){
  Object.assign(e,v,{y:floorAt(v.x,v.z),sees:false,route:null,inspectAt:0,cover353:null,
    exposure:0,gaze:0,threat:0,stuck:0,reach:0,windup:0})
 }
 function restore(data){
  for(const e of units){
   const s=data?.[e.id],v=initial(e.id);
   if(s&&Number.isFinite(s.x)&&Number.isFinite(s.z)){
    for(const k of fields)if(typeof s[k]===typeof v[k]&&(typeof v[k]!=='number'||Number.isFinite(s[k])))v[k]=s[k];
    v.way=clamp(Math.floor(v.way),0,routes[e.id].length-1);
    v.hp=clamp(v.hp,0,80);
    if(!['patrol','suspect','search','chase','aim','down'].includes(v.mode))v.mode='patrol';
    [v.x,v.z]=displace(v.x,v.z);
    v.alert=clamp(v.alert,0,1);v.memory=clamp(v.memory,0,36);
    if(!Number.isFinite(s.goalX)||!Number.isFinite(s.goalZ)){
     v.goalX=v.seenX=v.lastX;v.goalZ=v.seenZ=v.lastZ;
     if(v.mode==='search'){v.source=v.heard?'gun':'visual';v.subtask='approach'}
    }
   }
   if(!v.hp||v.mode==='down'){v.hp=0;v.mode='down';v.speed=v.alert=v.windup=0}
   live(e,v)
  }
 }
 function reset(){
  const old=save();
  restore(old.map((s,id)=>s.hp>0?{...initial(id),hp:s.hp}:s))
 }
 const wardens=units.filter(isWarden35);
 function resetWardens(){
  for(const e of wardens)if(e.hp>0){
   const post=initial(e.id);
   live(e,{...post,hp:e.hp})
  }
 }
 restore();

 // Match the player's collision radius, including railings and both bridge decks.
 // Cache local obstacle lists so path checks do not scan every tree in the valley.
 const bins=new Map();
 function nearby(x,z){
  const i=Math.floor(x/6),j=Math.floor(z/6),key=512*i+j;
  if(!bins.has(key))bins.set(key,blocks.filter(b=>Math.abs(b.x-6*i-3)<b.w+b.d+b.r+3.55&&Math.abs(b.z-6*j-3)<b.w+b.d+b.r+3.55));
  return bins.get(key)
 }
 function open(x,z){
  const [u,v]=displace(x,z,nearby(x,z));
  return Math.abs(x-u)+Math.abs(z-v)<.0001
 }
 function clear(a,b){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.24);
  for(let i=1;i<=n;i++)if(!open(mix(a.x,b.x,i/n),mix(a.z,b.z,i/n)))return false;
  return true
 }
 // A* is needed only when the straight path is blocked. Cache the smoothed
 // route until its destination moves or an obstacle interrupts a step.
 function plan(start,goal){
  if(clear(start,goal))return [goal];
  const first={x:start.x,z:start.z,i:0,j:0,g:0,f:0};
  const queue=[first],best=new Map([[0,0]]);
  let end=first,nearest=Infinity;
  for(let n=0;queue.length&&n<4500;n++){
   let m=0;
   for(let k=1;k<queue.length;k++)if(queue[k].f<queue[m].f)m=k;
   const p=queue[m];queue[m]=queue[queue.length-1];queue.pop();
   if(p.g>best.get(512*p.i+p.j))continue;
   const distance=Math.hypot(p.x-goal.x,p.z-goal.z);
   if(distance<nearest){nearest=distance;end=p}
   if(distance<.5)break;
   if(distance<1.6&&clear(p,goal)){end={...goal,prev:p};break}
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    if(!a&&!b)continue;
    const i=p.i+a,j=p.j+b,key=512*i+j,g=p.g+(a*b?1.4142:1);
    if(best.has(key)&&best.get(key)<=g)continue;
    const x=start.x+i*.85,z=start.z+j*.85;
    if(!open(x,z)||!open((x+p.x)/2,(z+p.z)/2))continue;
    best.set(key,g);
    queue.push({i,j,x,z,g,prev:p,f:g+1.22*Math.hypot(x-goal.x,z-goal.z)/.85})
   }
  }
  const raw=[];
  for(let p=end;p.prev;p=p.prev)raw.push(p);
  const path=[];
  for(let i=raw.length-1,from=start;i>=0;i--){
   while(i>0&&clear(from,raw[i-1]))i--;
   path.push(from={x:raw[i].x,z:raw[i].z})
  }
  return path
 }
 function turn(e,yaw,dt,rate){
  const diff=vAngle(yaw-e.yaw);
  e.yaw=vAngle(e.yaw+clamp(diff,-rate*dt,rate*dt));
  return Math.abs(diff)
 }
 function move(e,x,z,speed,dt){
  let r=e.route;
  if(!r||Math.hypot(r.x-x,r.z-z)>1.2&&r.age>.48){
   r=e.route={x,z,path:plan(e,{x,z}),age:0}
  }
  r.age+=dt;
  const p=r.path[0];
  if(!p){e.speed=0;return true}
  const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz);
  if(d<.13){r.path.shift();if(!r.path.length){e.speed=0;return true}return false}
  const angle=turn(e,Math.atan2(dx,dz),dt,e.mode==='patrol'?3:5.4);
  const step=Math.min(d,dt*speed*sm(1.8,.32,angle));
  const [u,v]=displace(e.x+step*dx/d,e.z+step*dz/d);
  const moved=Math.hypot(e.x-u,e.z-v);
  if(step>.01&&moved<step*.3&&r.age>.45)e.route=null;
  e.x=u;e.z=v;e.speed=moved/dt;
  return false
 }
 function patrol(e,dt){
  const track=routes[e.id],p=track[e.way];
  if(e.id===7){
   // The sentry physically leaves the road during the clock's relief period.
   // A search or an engagement overrides the schedule until contact is lost.
   const away=relief35(),goal=away?[10,-137]:p;
   if(e.away!==away){e.away=away;e.route=null}
   if(Math.hypot(e.x-goal[0],e.z-goal[1])>.4)move(e,...goal,away?2.48:2.08,dt);
   else{e.speed=0;e.route=null;turn(e,away?PI/2:.48*sin(life.time*21),dt,2.4)}
   return
  }
  if(track.length===1&&Math.hypot(e.x-p[0],e.z-p[1])<.25){
   e.speed=0;e.route=null;turn(e,-PI/4,dt,2.2);return
  }
  if(e.pause>0){
   e.pause-=dt;e.speed=0;
   turn(e,e.look+.71*sin(3.4*e.pause),dt,2.2);return
  }
  if(move(e,p[0],p[1],e.id>=4?1.05:1.1+.064*e.id,dt)){
   e.route=null;e.way=(e.way+1)%track.length;
   e.look=e.yaw;e.pause=e.id>=4?1.35:1.5+.25*e.id;
  }
 }
 function rememberPoint(e,x,z){
  e.lastX=x;e.lastZ=z;
  e.memory=clamp(6+Math.hypot(x-e.x,z-e.z)/1.96,8,20)
 }
 function setGoal(e,x,z,task){
  e.goalX=x;e.goalZ=z;e.subtask=task;
  e.route=null;e.stuck=0;e.dwell=0
 }
 function investigate(e,x,z,alert,source,heard=false){
  rememberPoint(e,x,z);
  e.lure=source==='lure';e.source=source;e.cover353=null;
  e.mode='search';e.alert=Math.max(e.alert,alert);e.windup=0;
  e.look=Math.atan2(x-e.x,z-e.z);e.pause=0;e.scans=0;
  e.heard=heard?.9:0;
  if(heard){e.soundX=x;e.soundZ=z}
  const d=Math.hypot(x-e.x,z-e.z);
  if(heard&&d>30&&!e.lure){
   // Avoid a futile 40 m dash. Look from a reachable point on our side.
   let step=3.5;
   while(step>.4&&!clear(e,{x:e.x+step*sin(e.look),z:e.z+step*cos(e.look)}))step-=.5;
   step=Math.max(0,step);e.memory=6;
   setGoal(e,e.x+step*sin(e.look),e.z+step*cos(e.look),'observe')
  }else setGoal(e,x,z,'approach')
 }
 // Only report a sighting once. Delivery happens on a subsequent tick,
 // independently of the order in which guards happened to see the rabbit.
 function report(e){
  if(e.radio>0||isWarden35(e)||life.field31?.captive||mercy32())return;
  const zone=squad353(e);
  if(units.some(o=>o.hp&&squad353(o)===zone&&o.radio>0))return;
  let helper=null,nearest=18.001;
  for(const o of units){
   if(o===e||!o.hp||squad353(o)!==zone||o.id===7||o.hot||o.sees||o.mode!=='patrol'||o.reportIn>0)continue;
   const d=Math.hypot(o.x-e.x,o.z-e.z);
   if(d<nearest){helper=o;nearest=d}
  }
  if(!helper)return;
  e.radio=6;helper.reportIn=.42+nearest*.024;
  helper.reportX=Math.round(e.seenX/3)*3;helper.reportZ=Math.round(e.seenZ/3)*3;
  helper.sender=e.id
 }
 function deliver(e){
  e.reportIn=0;
  const sender=units[e.sender];
  if(!sender||!sender.hp||!e.hp||e.hot||e.sees||e.mode!=='patrol'||indoors()||friendly35()||life.field31?.captive)return;
  const x=e.reportX,z=e.reportZ;
  investigate(e,x,z,.36,'report');
  const axis=Math.atan2(e.x-x,e.z-z),side=e.x>=sender.x?1:-1;
  for(const a of [axis+side*.85,axis-side*.85,axis,axis+PI]){
   const px=x+4.5*sin(a),pz=z+4.5*cos(a);
   if(open(px,pz)&&Math.hypot(px-sender.x,pz-sender.z)>1.1){
    setGoal(e,px,pz,'flank');break
   }
  }
 }
 // The barn stays solid. Never route a listener into the local indoor scene.
 function outsideBarn(x,z){
  const a=x-YARD32.x,b=z-YARD32.z;
  if(a< -14||a> -2||b<3||b>15)return [x,z];
  if(Math.abs(a+8)>Math.abs(b-9))return [YARD32.x+(a< -8?-15.2:-.8),z];
  return [x,YARD32.z+(b<9?1.8:16.2)]
 }
 function distract(x,z){
  for(const e of wardens)if(e.hp>0&&!(e.hot&&e.sees)){
   const offset=x+(e.id===4?.8:-.8);
   investigate(e,open(offset,z)?offset:x,z,.62,'lure',true);
   e.memory+=16
  }
 }
 function noise(x,z,radius,shooter,impact){
  for(const e of units){
   if(!e.hp||e===shooter||e.id===shooter||e.hot&&(e.sees||shooter!=null)||e.sees)continue;
   if(shooter!=null&&typeof shooter==='object'&&squad353(shooter)!==squad353(e))continue;
   const shot=Math.hypot(e.x-x,e.z-z)<=radius;
   if(!shot&&(!impact||Math.hypot(e.x-impact.x,e.z-impact.z)>9))continue;
   const sx=shot?x:impact.x,sz=shot?z:impact.z;
   const type=!shot?'impact':shooter!=null?'ally':radius===16?'window':'gun';
   const warden=isWarden35(e);
   if(warden?!atStockade32(sx,sz,7)||e.lure&&radius<18:atStockade32(sx,sz))continue;
   if(e.heard>.35&&(e.source==='hit'||type==='ally'||type==='impact'))continue;
   // A distant impact is local evidence, not a backpointer to the shooter.
   let p=hearing353(e,sx,sz,type);
   if(warden)p=outsideBarn(...p);
   investigate(e,...p,type==='impact'?.4:.66,type,true)
  }
 }
 function alertHit(e){
  if(!e.hp||e.mode==='down')return;
  if(!e.sees)investigate(e,...hearing353(e,player.x,player.z,'hit'),1,'hit',true);
  e.hot=true;e.cooldown=Math.max(.54,e.cooldown)
 }
 function standDown(e){
  e.hot=e.lure=e.sees=false;e.alert=e.windup=e.pause=e.speed=e.memory=e.heard=0;
  e.mode='patrol';e.source='';e.subtask='';e.route=e.cover353=null;
  e.scans=e.threat=e.exposure=e.gaze=e.reportIn=e.afterImage=0
 }
 function nextCorner(e){
  // Only the most recent clue and static geometry may influence this choice.
  // Prefer a reachable edge overlooking ground hidden from the clue.
  if(e.scans>=2||e.memory<1.35)return false;
  let best=null;
  const direction=e.source==='visual'?e.travelYaw:e.look;
  const origin=V(e.x,e.y+1.89,e.z),side=(e.id%2?1:-1)*(e.scans?-1:1);
  for(const delta of [.7,1.46,-.75,-1.48,.12,2.38]){
   const a=direction+delta*side,x=e.lastX+3.1*sin(a),z=e.lastZ+3.1*cos(a);
   const d=Math.hypot(x-e.x,z-e.z);
   if(d<1.2||d>Math.max(3,e.memory*1.95)||!open(x,z)||!clear(e,{x,z}))continue;
   if(units.some(o=>o!==e&&o.hp&&o.mode==='search'&&Math.hypot(o.goalX-x,o.goalZ-z)<2))continue;
   const far=V(x+2*sin(direction),floorAt(x,z)+1.45,z+2*cos(direction));
   const edge=!vision353(origin,far)&&vision353(V(x,floorAt(x,z)+1.89,z),far);
   const score=(edge?5:0)-Math.abs(delta)-d*.09;
   if(!best||score>best.score)best={x,z,score}
  }
  if(!best)return false;
  e.scans++;setGoal(e,best.x,best.z,'scan');return true
 }
 function search(e,dt){
  e.memory-=dt;
  if(e.memory<=0){standDown(e);return}
  e.alert=Math.min(e.alert,.92,Math.max(.1,e.memory*.17));
  if(e.heard>.4&&Math.abs(vAngle(e.look-e.yaw))>.18){
   e.speed=0;turn(e,e.look,dt,6.6);return
  }
  const d=Math.hypot(e.goalX-e.x,e.goalZ-e.z);
  if(!e.dwell&&d>.65){
   const x=e.x,z=e.z,arrived=move(e,e.goalX,e.goalZ,e.hot?2.42:1.96,dt);
   e.stuck=Math.hypot(e.x-x,e.z-z)<dt*.15?e.stuck+dt:0;
   if(!arrived&&e.stuck<.8)return;
   if(d>1&&!e.lure&&nextCorner(e))return
  }
  e.speed=0;e.route=null;
  if(!e.dwell){
   const observe=e.subtask==='observe',linger=e.lure?12:observe?3.8:e.scans>=2?2.2:.86;
   e.dwell=linger;
   if(e.lure||observe||e.scans>=2)e.memory=Math.min(e.memory,linger);
   else if(!e.scans)e.memory=Math.min(e.memory,8.2)
  }
  e.dwell=Math.max(0,e.dwell-dt);
  turn(e,e.look+1.87*sin(e.memory*1.6),dt,2.4);
  if(!e.dwell&&!e.lure&&e.subtask!=='observe'&&!nextCorner(e))standDown(e)
 }
 function advance(e,dt,day,light){
  if(!e.hp||e.mode==='down'){e.mode='down';e.sees=false;e.cover353=null;e.speed=e.windup=e.alert=0;return}
  e.cooldown=Math.max(0,e.cooldown-dt);e.heard=Math.max(0,e.heard-dt);
  const captive=life.field31?.captive,warden=isWarden35(e);
  // Indoor coordinates are local to the room. Guards can still be seen
  // from the windows but have no line of sight to the rabbit inside.
  if(indoors()||captive?.phase==='barn'){
   e.sees=false;e.windup=0;
   if(e.mode!=='patrol'&&e.mode!=='search')investigate(e,e.lastX,e.lastZ,.65,'visual');
   if(e.mode==='search')search(e,dt);else patrol(e,dt);
   return
  }
  // Keep the compound patrol local. Crossing the gate alone does not
  // break pursuit, but running out of the perimeter does.
  if(warden&&!atStockade32(player.x,player.z,7)){
   if(e.mode!=='patrol')standDown(e);
   patrol(e,dt);return
  }
  if(friendly35()){
   if(e.mode!=='patrol')standDown(e);
   patrol(e,dt);return
  }
  const dx=player.x-e.x,dz=player.z-e.z,d=Math.hypot(dx,dz);
  const yaw=Math.atan2(dx,dz),angle=Math.abs(vAngle(yaw-e.yaw-e.gaze));
  const cue=sight353(e,dt,day,light,dx,dz,d,angle,warden);
  if(e.sees){
   if(e.source==='visual'&&Math.hypot(player.x-e.seenX,player.z-e.seenZ)>.0001)
    e.travelYaw=Math.atan2(player.x-e.seenX,player.z-e.seenZ);
   else if(e.source!=='visual')e.travelYaw=yaw;
   e.seenX=player.x;e.seenZ=player.z;
   e.source='visual';e.subtask='';e.afterImage=.4;e.look=yaw;
   e.lure=false;e.reportIn=0;
   if(e.mode!=='chase')e.route=null;
   e.pause=e.heard=0;
   rememberPoint(e,player.x,player.z);
   if(!e.hot){
    e.mode='suspect';e.speed=0;
    e.alert=Math.min(1,e.alert+dt*cue.recognition);
    if(e.alert<1-1e-7){turn(e,yaw,dt,3.3);return}
    e.hot=true;report(e)
   }
   e.alert=1;
   if(captive?.phase==='yard'&&!captive.armed||mercy32()){
    e.mode='chase';e.windup=0;e.cover353=null;
    if(d>1.4)move(e,player.x,player.z,2.8,dt);
    else {e.speed=0;e.route=null;turn(e,yaw,dt,5.5)}
    return
   }
   if(d>(e.mode==='aim'?13.5:11.5)||e.cooldown>0&&d>10.4){
    e.mode='chase';e.windup=0;e.cover353=null;
    move(e,player.x,player.z,2.6+.04*e.id,dt);
    return
   }
   if(!fireLane353(e,units)){blockedMove353(e,dt,open,clear,turn,units);return}
   e.mode='aim';e.speed=0;
   if(turn(e,yaw,dt,5.5)>.19||e.cooldown>0){e.windup=0;return}
   e.windup=Math.min(1,e.windup+dt/(1.25+e.id*.1));
   if(e.windup>=1){
    e.windup=0;e.cooldown=1.74+.065*e.id;
    enemyFire31(e)
   }
   return
  }
  e.windup=0;e.cover353=null;
  if(e.mode==='aim'||e.mode==='chase')investigate(e,e.lastX,e.lastZ,.88,'visual');
  // Footfall pulses do not continuously copy a hidden player's location.
  if(!e.heard&&(cue.close||footfall&&cue.footstep)&&!(e.hot&&e.afterImage>0)){
   const pt=hearing353(e,player.x,player.z,'step');
   investigate(e,...pt,cue.close?.74:cue.run?.59:.38,'step',true)
  }
  if(e.mode==='patrol'){
   for(const s of camps)if(burnLeft(s)>0&&Math.hypot(e.x-s.fx,e.z-s.fz)<mix(20,11,day)){
    const fire=s.id+'-'+(body34().ignited?.[s.id]??s.id);
    if(e.fireSeen!==fire&&vision353(V(e.x,e.y+1.89,e.z),V(s.fx,s.y+.97,s.fz))){
     e.fireSeen=fire;investigate(e,s.x,s.z,.45,'camp');break
    }
   }
  }
  if(e.mode==='suspect'){
   if(e.alert>.43)investigate(e,e.lastX,e.lastZ,e.alert,'visual');
   else{
    if(e.afterImage>0)return;
    e.alert=Math.max(0,e.alert-dt*.42);
    if(e.alert>0)return;
    standDown(e)
   }
  }
  if(e.mode==='search')search(e,dt);else patrol(e,dt)
 }
 // Resolve body separation against the same geometry, never by teleporting.
 function separate(e,other,limit){
  const dx=e.x-other.x,dz=e.z-other.z,d=Math.hypot(dx,dz);
  if(d>=limit)return;
  const s=Math.min(.18,limit-d);
  [e.x,e.z]=displace(e.x+s*(d?dx/d:1),e.z+s*(d?dz/d:0))
 }
 let stepX=0,stepZ=0,walking=false,footfall=false;
 function tick(dt){
  if(!(dt>0))return;
  const h=hourOfDay(),day=sm(5,8,h)*(1-sm(17,20,h));
  const moving=motion.move>.32&&!indoors()&&!inBarn32();
  footfall=moving&&(!walking||Math.hypot(player.x-stepX,player.z-stepZ)>=(motion.run>.5?1.18:.68));
  if(footfall){stepX=player.x;stepZ=player.z}
  walking=moving;
  const light=!indoors()&&(litNorth35(player.x,player.z)||camps.some(s=>burnLeft(s)>0&&
    Math.hypot(player.x-s.fx,player.z-s.fz)<5.5&&vision353(V(s.fx,s.y+.97,s.fz),playerPoint31())));
  // Process only reports already queued at the start of the tick.
  for(const e of units){
   e.radio=Math.max(0,e.radio-dt);
   e.afterImage=Math.max(0,e.afterImage-dt);
   if(e.reportIn>0&&(e.reportIn-=dt)<=0)deliver(e)
  }
  for(const e of units){
   if(e.id>=6&&(indoors()?life.home?.z??0:player.z)>-63&&e.mode==='patrol')continue;
   advance(e,dt,day,light);
   const glance=e.mode==='suspect'?clamp(vAngle(e.look-e.yaw),-.35,.35):
    e.mode==='search'?.26*sin(e.memory*3.1):0;
   e.gaze=mix(e.gaze,glance,1-Math.exp(-dt*12));
   if(!e.hp)continue;
   if(e.id>=6&&e.mode==='patrol'&&!indoors()&&!friendly35()&&clock>=(e.inspectAt||0)){
    e.inspectAt=clock+.7;
    const casualty=units.find(o=>o.id>=6&&!o.hp&&!(e.checked&(1<<o.id))&&Math.hypot(e.x-o.x,e.z-o.z)<10&&
     Math.abs(vAngle(Math.atan2(o.x-e.x,o.z-e.z)-e.yaw))<1.91&&
     vision353(V(e.x,e.y+1.7,e.z),V(o.x,o.y+.39,o.z)));
    if(casualty){
     e.checked|=1<<casualty.id;
     investigate(e,casualty.x,casualty.z,.66,'casualty')
    }
   }
   if(!indoors()&&life.field31?.captive?.phase!=='barn')separate(e,player,1.12);
   for(const peer of units)if(peer!==e&&peer.hp)separate(e,peer,1.02);
   e.y=floorAt(e.x,e.z)
  }
 }
 return {units,tick,noise,distract,alertHit,save,restore,reset,resetWardens}
}
