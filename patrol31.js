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
   cooldown:0,hot:false,lastX:x,lastZ:z,memory:0,pause:0,look:yaw,heard:0,fireSeen:'',checked:0};
 }
 const fields=Object.keys(initial(0));
 function save(){return units.map(e=>Object.fromEntries(fields.map(k=>[k,e[k]])))}
 function restore(data){
  for(const e of units){
   const s=data?.[e.id],v=initial(e.id);
   if(s&&Number.isFinite(s.x)&&Number.isFinite(s.z)){
    for(const k of fields)if(typeof s[k]===typeof v[k]&&(typeof v[k]!=='number'||Number.isFinite(s[k])))v[k]=s[k];
    v.way=clamp(Math.floor(v.way),0,routes[e.id].length-1);
    v.hp=clamp(v.hp,0,80);
    if(!['patrol','suspect','search','chase','aim','down'].includes(v.mode))v.mode='patrol';
    [v.x,v.z]=displace(v.x,v.z)
   }
   if(!v.hp||v.mode==='down'){v.hp=0;v.mode='down';v.speed=v.alert=v.windup=0}
   Object.assign(e,v,{y:floorAt(v.x,v.z),sees:false,route:null,inspectAt:0})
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
   Object.assign(e,post,{hp:e.hp,y:floorAt(post.x,post.z),sees:false,route:null,inspectAt:0})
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
  e.memory=clamp(4.6+Math.hypot(x-e.x,z-e.z)/2,8,17)
 }
 function investigate(e,x,z,alert,sound=false){
  rememberPoint(e,x,z);
  e.lure=false;
  e.mode='search';e.alert=Math.max(e.alert,alert);e.windup=0;
  e.look=Math.atan2(x-e.x,z-e.z);e.pause=0;e.route=null;
  e.heard=sound ? .9 : 0
 }
 // The barn stays solid. A sound inside draws listeners to the nearest
 // exterior wall, never through it or onto an unreachable interior waypoint.
 function outsideBarn(x,z){
  const a=x-YARD32.x,b=z-YARD32.z;
  if(a< -14||a> -2||b<3||b>15)return [x,z];
  if(Math.abs(a+8)>Math.abs(b-9))return [YARD32.x+(a< -8?-15.2:-.8),z];
  return [x,YARD32.z+(b<9?1.8:16.2)]
 }
 function distract(x,z){
  for(const e of wardens)if(e.hp>0){
   const offset=x+(e.id===4?.8:-.8);
   investigate(e,open(offset,z)?offset:x,z,.62,true);
   // Allow time to route around cover, then linger at the source.
   e.lure=true;e.memory+=16
  }
 }
 function noise(x,z,radius,shooter){
  for(const e of units){
   // Do not let a friendly rifle redirect a guard who is already in contact.
   if(!e.hp||e===shooter||e.id===shooter||e.hot&&(e.sees||shooter!=null))continue;
   if(Math.hypot(e.x-x,e.z-z)>radius)continue;
   if(isWarden35(e)){
    if(!atStockade32(x,z,7)||e.lure&&radius<18)continue;
    investigate(e,...outsideBarn(x,z),.66,true)
   }else if(!atStockade32(x,z))investigate(e,x,z,.66,true)
  }
 }
 function alertHit(e){
  if(!e.hp||e.mode==='down')return;
  investigate(e,player.x,player.z,1,true);
  e.hot=true;e.cooldown=Math.max(.54,e.cooldown)
 }
 function standDown(e){
  e.hot=e.lure=e.sees=false;e.alert=e.windup=e.pause=e.speed=e.memory=e.heard=0;
  e.mode='patrol';e.route=null
 }
 function search(e,dt){
  e.memory-=dt;
  if(e.memory<=0){standDown(e);return}
  e.alert=Math.min(e.alert,.92,Math.max(.1,e.memory*.17));
  // Face a fresh sound before pathfinding can steer toward a side street.
  // Keep the window short so a wall still leads to a search around it.
  if(e.heard>.4&&Math.abs(vAngle(e.look-e.yaw))>.18){
   e.speed=0;turn(e,e.look,dt,6.6);return
  }
  if(Math.hypot(e.lastX-e.x,e.lastZ-e.z)<.68||move(e,e.lastX,e.lastZ,e.hot?2.42:1.96,dt)){
   e.speed=0;e.memory=Math.min(e.memory,e.lure?12:4.6);
   turn(e,e.look+1.87*sin(e.memory*1.6),dt,2.4)
  }
 }
 function advance(e,dt,day,light){
  if(!e.hp||e.mode==='down'){e.mode='down';e.sees=false;e.speed=e.windup=e.alert=0;return}
  e.cooldown=Math.max(0,e.cooldown-dt);e.heard=Math.max(0,e.heard-dt);
  const captive=life.field31?.captive,warden=isWarden35(e);
  // Indoor coordinates are local to the room. Guards can still be seen
  // from the windows but have no line of sight to the rabbit inside.
  if(indoors()||captive?.phase==='barn'){
   e.sees=false;e.windup=0;
   if(e.mode!=='patrol'&&e.mode!=='search')investigate(e,e.lastX,e.lastZ,.65);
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
  const yaw=Math.atan2(dx,dz),angle=Math.abs(vAngle(yaw-e.yaw));
  const low=motion.low>.55,run=motion.run>.5&&motion.move>.32;
  const hidden=inPlot(player.x,player.z)&&!light;
  const visibility=watchDistance34()*(wearing.coat===2&&day>.35&&!hidden?1.08:1)*(low?.58:1)*(hidden?(low?.59:.82):1);
  // Keep the same focus while switching from investigation to suspicion.
  const focused=e.mode!=='patrol';
  const baseSight=warden?mix(6.5,11.5,day):mix(8.2,15,day);
  const sight=e.lure?6*visibility:(baseSight+(run?3.4:0))*visibility+(light?7:0)+(e.hot?5:focused?2:0);
  // Vision falls off at the sides. A glimpse starts a turn, not a shot.
  const side=sm(.68,PI/2,angle),edge=e.hot?2.3:focused?2.08:1.9;
  const reach=sight*(1-.30*side)*(1-sm(PI/2,edge,angle));
  const steps=motion.move>.32?(low?1.75:e.lure?3.5:run?13:5.6)*(1-.46*weather34().rain):0;
  const close=d<(low?1.65:2.4);
  const eye=V(e.x,e.y+1.89,e.z);
  const visibleAt=h=>segmentObstruction(eye,V(player.x,player.y+h,player.z))>=1;
  const check=d<reach||close||d<steps;
  const body=check&&visibleAt(1.35-.39*motion.low);
  const exposed=body||check&&visibleAt(1.94-.45*motion.low);
  e.sees=exposed&&(d<reach||close&&angle<edge);
  if(e.sees){
   e.lure=false;
   if(e.mode!=='chase')e.route=null;
   e.pause=e.heard=0;
   rememberPoint(e,player.x,player.z);
   if(!e.hot){
    e.mode='suspect';e.speed=0;
    const rate=(run?1.55:low?.7:1)*(1-.55*side)*(body?1:.64);
    e.alert=Math.min(1,e.alert+dt*rate/(d<2.3?.45:.85+.075*d));
    if(e.alert<1){turn(e,yaw,dt,3.3);return}
    e.hot=true
   }
   e.alert=1;
   if(captive?.phase==='yard'&&!captive.armed||mercy32()){
    e.mode='chase';e.windup=0;
    if(d>1.4)move(e,player.x,player.z,2.8,dt);
    else {e.speed=0;e.route=null;turn(e,yaw,dt,5.5)}
    return
   }
   if(d>(e.mode==='aim'?13.5:11.5)||e.cooldown>0&&d>10.4){
    e.mode='chase';e.windup=0;
    move(e,player.x,player.z,2.6+.04*e.id,dt);
    return
   }
   e.mode='aim';e.speed=0;
   if(turn(e,yaw,dt,5.5)>.19||e.cooldown>0){e.windup=0;return}
   e.windup=Math.min(1,e.windup+dt/(1.25+e.id*.1));
   if(e.windup>=1){
    e.windup=0;e.cooldown=1.74+.065*e.id;
    enemyFire31(e)
   }
   return
  }
  e.windup=0;
  if(e.mode==='aim'||e.mode==='chase')investigate(e,e.lastX,e.lastZ,.88);
  // Footsteps are muffled by cover. A close encounter behind the guard
  // also prompts a turn. Neither event can grant line of sight on its own.
  if(!e.heard&&(close&&exposed||d<steps*(exposed?1:.4))){
   investigate(e,player.x,player.z,close?.74:run?.59:.38,true)
  }
  if(e.mode==='patrol'){
   for(const s of camps)if(burnLeft(s)>0&&Math.hypot(e.x-s.fx,e.z-s.fz)<mix(20,11,day)){
    const fire=s.id+'-'+(body34().ignited?.[s.id]??s.id);
    if(e.fireSeen!==fire&&segmentObstruction(eye,V(s.fx,s.y+.97,s.fz))>=1){
     e.fireSeen=fire;investigate(e,s.x,s.z,.45);break
    }
   }
  }
  if(e.mode==='suspect'){
   if(e.alert>.43)investigate(e,e.lastX,e.lastZ,e.alert);
   else{
    e.alert=Math.max(0,e.alert-dt*.42);
    if(e.alert>0)return;
    e.mode='patrol'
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
 function tick(dt){
  if(!(dt>0))return;
  const h=hourOfDay(),day=sm(5,8,h)*(1-sm(17,20,h));
  const light=(!indoors()&&litNorth35(player.x,player.z))||camps.some(s=>burnLeft(s)>0&&Math.hypot(player.x-s.fx,player.z-s.fz)<5.5);
  for(const e of units){
   if(e.id>=6&&(indoors()?life.home?.z??0:player.z)>-63&&e.mode==='patrol')continue;
   advance(e,dt,day,light);
   if(!e.hp)continue;
   if(e.id>=6&&e.mode==='patrol'&&!indoors()&&!friendly35()&&clock>=(e.inspectAt||0)){
    e.inspectAt=clock+.7;
    const casualty=units.find(o=>o.id>=6&&!o.hp&&!(e.checked&(1<<o.id))&&Math.hypot(e.x-o.x,e.z-o.z)<10&&
     segmentObstruction(V(e.x,e.y+1.7,e.z),V(o.x,o.y+.39,o.z))>=1);
    if(casualty){
     e.checked|=1<<casualty.id;
     investigate(e,casualty.x,casualty.z,.66)
    }
   }
   if(!indoors()&&life.field31?.captive?.phase!=='barn')separate(e,player,1.12);
   for(const peer of units)if(peer!==e&&peer.hp)separate(e,peer,1.02);
   e.y=floorAt(e.x,e.z)
  }
 }
 return {units,tick,noise,distract,alertHit,save,restore,reset,resetWardens}
}
