// Four bridge duties. All timers belong to the actual on-duty actor or the freight ticket.
// None of these jobs grants knowledge of the player. Recognition runs in senseSX.
const postRoster24=[
 ['west24','桥房观察员','guard',-39.12,-62.72,-.34],
 ['east24','桥口警卫','guard',72.8,-30.6,1.8],
 ['check24','查验兵','guard',74.66,-26.7,2.73],
 ['receive24','接车员','clerk',73.82,-67.5,1.33]
];
const postIds24=postRoster24.map(row=>row[0]);
function initPosts24(d){
 for(const [id,name,role,x,z,yaw] of postRoster24){
  d.units.push({id,name,x,z,yaw,role,mode:'duty',job:'交班',pose:'watch',hp:80,speed:0,wait:0,post:0,
   sack:false,riding:false,gone:false,watch24:true,homeX:x,homeZ:z,layer:'land'});
 }
 d.river.posts={officer:'check24',signal:0,inspect:0,unavailable:0,ready:false,late:false,seen:false,cleared:0};
 d.truck.signal24=false;d.truck.cleared24=false
}
function validPosts24(d){
 const ticket=d.river.posts;
 return ticket&&['check24','east24'].includes(ticket.officer)&&
  ['signal','inspect','unavailable','cleared'].every(k=>Number.isSafeInteger(ticket[k])&&ticket[k]>=0)&&
  ['ready','late','seen'].every(k=>typeof ticket[k]==='boolean')&&
  typeof d.truck.signal24==='boolean'&&typeof d.truck.cleared24==='boolean'&&
  d.truck.cleared24===(ticket.cleared>0)&&
  postRoster24.every(([id,name,role,x,z],i)=>{
   const e=d.units[6+i];
   return e?.id===id&&e.role===role&&e.watch24&&e.homeX===x&&e.homeZ===z&&
    Number.isFinite(e.yaw)&&Number.isSafeInteger(e.post)&&e.post>=0&&Number.isFinite(e.wait)&&e.wait>=0
  })
}
function postGround24(e,x,z){
 // Local searches cannot put the bridge staff on the deck or in the convoy's lane.
 return !band24(z)&&Math.hypot(x-e.homeX,z-e.homeZ)<=9.7&&
  (e.id==='west24'||x>69.05&&(e.id!=='receive24'||z> -71.12))&&!blockSX(x,z,1.98,.345)
}
function postRoute24(e,x,z){
 // Grid detours are only for an actual obstruction on a return to work.
 const grid=.48,pt=(i,j)=>({x:e.x+i*grid,z:e.z+j*grid,i,j});
 const queue=[pt(0,0)],marks=new Set([0]);let best=queue[0],error=Infinity;
 for(let n=0;n<queue.length&&n<1400;n++){
  const p=queue[n],r=Math.hypot(p.x-x,p.z-z);
  if(r<error){best=p;error=r}
  if(error<.36)break;
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const q=pt(p.i+di,p.j+dj),k=q.i*128+q.j;
   if(marks.has(k))continue;
   marks.add(k);
   if(!postGround24(e,q.x,q.z))continue;
   q.prev=p;queue.push(q)
  }
 }
 const path=[];
 for(let q=best;q.prev;q=q.prev)path.push([q.x,q.z]);
 return {x,z,path,next:sx.tick+84}
}
function turnPost24(e,yaw,dt){
 e.yaw+=clamp(vAngle(yaw-e.yaw),-dt*2.8,dt*2.8)
}
function walkPost24(e,x,z,dt,speed,tol){
 const duty=e.mode==='duty';
 const r=Math.hypot(x-e.x,z-e.z);
 e.speed=0;
 if(r<=tol){e.nav=null;return true}
 if(e.nav&&(e.nav.x!==x||e.nav.z!==z||!duty||e.nav.next<=sx.tick))e.nav=null;
 const path=e.nav?.path;
 while(path?.length&&Math.hypot(path.at(-1)[0]-e.x,path.at(-1)[1]-e.z)<.07)path.pop();
 const [tx,tz]=path?.at(-1)||[x,z],dx=tx-e.x,dz=tz-e.z;
 const k=Math.min(1,speed*dt/Math.max(.001,Math.hypot(dx,dz)));
 const nx=e.x+dx*k,nz=e.z+dz*k;
 if(duty)turnPost24(e,Math.atan2(dx,dz),dt);
 if(!duty&&Math.hypot(nx-e.homeX,nz-e.homeZ)>5.5)return false;
 if(postGround24(e,nx,nz)){
  e.x=nx;e.z=nz;e.speed=speed
 }else if(duty&&!e.nav)e.nav=postRoute24(e,x,z);
 return false
}
function atPost24(e,dt,x,z,yaw,job,pose='watch'){
 e.job=job;e.pose=pose==='tie'?'tie':'watch';
 if(!walkPost24(e,x,z,dt,1.69,.085))return false;
 e.pose=pose;turnPost24(e,yaw,dt);
 return Math.abs(vAngle(yaw-e.yaw))<.18
}
function cyclePost24(e,dt,cycle){
 const [x,z,yaw,seconds,job,pose]=cycle[e.post%cycle.length];
 if(!atPost24(e,dt,x,z,yaw,job,pose))return;
 if(++e.wait>=seconds*30){e.wait=0;e.post=(e.post+1)%cycle.length}
}
const westCycle24=[
 [-39.12,-62.72,-.37,4.6,'开窗望桥面'],
 [-39.12,-62.72,-1.26,3.7,'察看柳滩'],
 [-36.08,-62.72,1.57,1.2,'离窗传话'],
 [-36.08,-65.06,-1.57,12,'到侧门传话','tie'],
 [-36.08,-62.72,0,1.8,'回桥房']
];
const eastCycle24=[
 [72.8,-30.6,-1.26,4.3,'查看桥面'],
 [72.8,-29.2,.47,5.4,'守住来路'],
 [72.8,-29.2,-2.16,2.7,'回看桥头'],
 [72.8,-30.6,1.63,6.5,'向岗亭交班']
];
const checkCycle24=[
 [74.66,-26.7,2.73,12,'回棚登记','tie'],
 [73.61,-24.2,.76,6,'等下一辆粮车'],
 [71.84,-23.91,-1.45,3.4,'核看横路'],
 [73.61,-24.2,1.24,5.2,'交还路单','tie']
];
const wellCycle24=[
 [73.82,-67.5,1.33,6,'清点井台空位','ledger'],
 [76.68,-66.88,.51,10,'核对交接簿','stamp'],
 [73.82,-67.5,2.32,5,'查看接驳车道']
];
function postLine24(e,text){
 if(sxTipTime>0||!audibleYardSX(e,18)||dangerSX())return false;
 sxWait=0;sx.nextLine=sx.tick+156;noteSX(text,3.8);
 eventSX('overheard',{who:e.id,tag:e.job});return true
}
function clearPost24(d){return !!d.truck.cleared24}
function checkpoint24(d,dt,east,check){
 const t=d.truck,q=d.river.posts;
 if(t.phase!=='queue'&&t.phase!=='check'){
  if(freeDutySX(east))cyclePost24(east,dt,eastCycle24);
  if(freeDutySX(check))cyclePost24(check,dt,checkCycle24);
  return
 }
 let officer=q.officer==='east24'?east:check,other=officer===check?east:check;
 if(!freeDutySX(officer)){
  q.unavailable++;
  if(freeDutySX(other)&&(!presentDutySX(officer)||q.unavailable>=360)){
   [officer,other]=[other,officer];q.officer=officer.id;q.unavailable=0;
   // A replacement must see the ticket and the load in person.
   q.signal=q.inspect=0;
   eventSX('postRelief24',officer.id)
  }
 }else q.unavailable=0;
 if(freeDutySX(other)){
  const facing=.34-.92*Math.sin(d.sec*.54);
  atPost24(other,dt,72.8,-26.9,facing,'留守来路与队尾')
 }
 if(!freeDutySX(officer)||t.broken||clearPost24(d))return;
 if(t.phase==='queue'){
  if(!atPost24(officer,dt,70.2,-23.45,-.69,'示意车头向前','tie'))return;
  officer.flag24=true;
  if(++q.signal===96){
   t.signal24=true;
   eventSX('signal24',officer.id);
   postLine24(officer,'「头车上来！后面的，留出桥口。」')
  }
  return
 }
 // Hands only count when physically beside a stopped truck.
 const inspecting=q.inspect<240,counting=q.inspect<480;
 const stage=inspecting?[69.22,-23.65,-1.95,'到车旁看封条','tie']:
  counting?[69.22,-22.14,-2.34,'绕到车尾点袋','watch']:
  [71.04,-22.05,-2.25,'离开车道放行','tie'];
 if(!atPost24(officer,dt,...stage))return;
 officer.flag24=!counting;
 if(++q.inspect===1){
  eventSX('inspect24',officer.id);
  const covered=freeDutySX(other)&&gapSX(other,{x:72.8,z:-26.9})<.3;
  postLine24(officer,covered?'「我查封条，你盯着来路。」':'「停稳。等我查完封条！」')
 }
 if(q.inspect===480)postLine24(officer,t.loaded===12?'「十二袋，往井台去！」':'「数好了，往井台去！」');
 if(q.inspect>=558){
  q.cleared=d.tick;t.cleared24=true;
  eventSX('clear24',officer.id)
 }
}
const receiptSpot24={x:72.2,z:-70.9};
function receiverReady24(d){
 const e=d.units.find(u=>u.id==='receive24');
 return d.truck.phase==='well'&&d.river.posts.ready&&freeDutySX(e)&&gapSX(e,receiptSpot24)<.12
}
function wellDuty24(d,dt,e){
 const q=d.river.posts,t=d.truck;
 const was=q.ready;q.ready=false;
 if(!freeDutySX(e))return;
 if(!q.heardWell&&d.time<1110&&!q.seen&&d.tick%12===0&&
    postLine24(e,'「这块地方留给南岸的粮车。货一到，就换车送去雁口。」')){
  q.heardWell=d.tick;rememberSX('井旁的接车人给南岸粮车留了空位。')
 }
 if(d.haul?.delivered===12||d.time<1060){
  cyclePost24(e,dt,wellCycle24);return
 }
 // The receiver knows the expected time, not the truck's location in the yard.
 // The bell is only answered after a sighting on the north bank.
 if(!q.seen&&t.phase!=='gone'&&t.z< -51&&gapSX(t,e)<22&&
    Math.abs(vAngle(Math.atan2(t.x-e.x,t.z-e.z)-e.yaw))<1.06){
  const view=traceSX(eyeSX(e),V(t.x,floorAtSX(t)+2.5,t.z));
  if(!view.id||['cab','truck'].includes(view.id)){
   q.seen=true;eventSX('wellSight24',e.id)
  }
 }
 if(t.phase==='well'&&gapSX(t,e)<13){
  if(!atPost24(e,dt,receiptSpot24.x,receiptSpot24.z,-2.73,'逐袋核交','stamp'))return;
  q.ready=true;
  if(!was){
   eventSX('receiptReady24',e.id);
   postLine24(e,'「车停稳！一袋一袋过手，别落下。」')
  }
 }else if(d.time>=1115&&!q.seen){
  if(!q.late){
   q.late=true;
   eventSX('overdue24',e.id);
   postLine24(e,'「车还没到，我去桥头问问。」')
  }
  atPost24(e,dt,70.87,-62.43,-.63,'去北口核查误点')
 }else{
  const arrived=atPost24(e,dt,73.82,-67.5,-1.13,'等车靠井台');
  if(arrived&&q.seen){e.pose='tie';e.flag24=true;e.job='示意停车'}
 }
}
function tickPosts24(d,dt){
 const [west,east,check,receiver]=d.units.slice(6,10);
 for(const e of [west,east,check,receiver]){
  e.flag24=false;
  if(!freeDutySX(e))e.job=e.mode==='duty'?'离岗':'中断工作'
 }
 if(freeDutySX(west)){
  const post=west.post;
  cyclePost24(west,dt,westCycle24);
  if(post!==west.post&&west.post===2&&!d.river.posts.relayCall&&
     postLine24(west,'「我去后门传个话，回来再看柳滩。」')){
   d.river.posts.relayCall=d.tick
  }
 }
 checkpoint24(d,dt,east,check);
 wellDuty24(d,dt,receiver)
}
// The flag follows the visible hand after worker IK, not a second animation clock.
function drawPosts24(){
 for(const id of ['east24','check24','receive24']){
  const e=sx.units.find(u=>u.id===id),a=dutyActorsSX.get(id);
  if(!a||!e)continue;
  if(!a.flag24)a.flag24=pieceDutySX(a.root,'引车旗',g=>{
   box(g,0x79452c,0,.47,0,.052,1.32,.052,.01);
   box(g,0xc54726,.35,.89,0,.69,.49,.045,.018);
   box(g,0xffdda0,.35,.89,.001,.69,.088,.052,.004)
  });
  a.flag24.visible=!!e.flag24&&freeDutySX(e);
  if(a.flag24.visible){
   a.flag24.position.copy(a.arms[1].paw.position);
   a.flag24.rotation.z=-.48+.39*Math.sin(sx.sec*5)
  }
 }
}
if(typeof moving!=='undefined'&&Array.isArray(moving))moving.push(drawPosts24);
