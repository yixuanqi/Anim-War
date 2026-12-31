'use strict';
const {probe:kinetic}=require('../../v2/kinetics/adapter.cjs');
// Compose the previous unmodified observation probe with an independent
// timeline reader. No substitutions in the game or the v2 probe.
function probe(){
 const dt=SX_STEP;
 const role=e=>e.role==='guard'?'combat':e.role==='patient'?'civilian':'support';
 function init(){
  const d=freshSX();if(typeof setupDutySX==='function')setupDutySX(d);
  beginSX(d);
 }
 function step(){
  stepSX();if(typeof prepareMotionSX==='function')prepareMotionSX(dt);
  drawDutySX(sx,dt);
 }
 const opaque=(e,p)=>{
  if(typeof muzzleGuardSX!=='function'||typeof traceSX!=='function')return undefined;
  const m=muzzleGuardSX(e);
  return !!traceSX(m,targetSX(p,true)).id&&!!traceSX(m,targetSX(p,false)).id;
 };
 function occluded(e){
  // Search valid positions behind static cover; avoid positions coincident
  // with a unit and require obstruction on both torso rays, not just a toe.
  for(const off of [0,.18,-.18,.36,-.36,.62,-.62])for(const r of [6,9,12,15,18]){
   const yaw=e.yaw+off,x=e.x+Math.sin(yaw)*r,z=e.z+Math.cos(yaw)*r;
   const layer=riverLane24(x,z,e.layer||'land',sx.river);
   if(!layer||bodyBlockedSX(sx.player,x,z,0,0,yaw+Math.PI,layer)||
      sx.units.some(u=>!u.gone&&!u.riding&&Math.hypot(u.x-x,u.z-z)<1.7))continue;
   const p={...sx.player,x,z,layer,view:yaw+Math.PI,yaw:yaw+Math.PI,prone:0,crouch:0,stance:0};
   if(opaque(e,p)&&traceSX(eyeSX(e),targetSX(p)).id&&traceSX(eyeSX(e),targetSX(p,false)).id&&seeSX(e,p)===0)
    return {x,z,layer,view:p.view,yaw:p.yaw,prone:0,crouch:0,stance:0};
  }
 }
 function mission(t,hidden){
  init();
  while(sx.tick<t.tick&&!sxPage)step();
  const e=sx.units.find(u=>u.id===t.actor);
  if(!e||sx.tick!==t.tick||Math.hypot(e.x-t.at[0],e.z-t.at[1])>.001)return {missing:'起点不符'};
  const pos=hidden?occluded(e):t.player;
  if(!pos)return {missing:'未找到合法双射线遮挡点'};
  const p=Object.assign(sx.player,pos);
  const initial=e.fact?sx.sec-e.fact.at:null;
  const timeline=[],distances=[],facts=[],job=role(e);
  let shots=0,confirmed=false,weapon,life=e.fact?.until-e.fact?.at;
  for(let i=0;i<Math.ceil(5/dt)&&!sxPage;i++){
   const before=e.shots||0,wall=opaque(e,p),sight=seeSX(e,p)>0;
   const prev=e.fact?.at;
   step();
   const shot=(e.shots||0)>before;
   if(shot)shots++;
   const newFact=e.fact&&e.fact.at!==prev;
   const heard=!!newFact&&e.fact.why==='hear',report=!!newFact&&e.fact.why==='report';
   if(newFact){
    life=e.fact.until-e.fact.at;
    if(facts.at(-1)?.why!==e.fact.why)facts.push({at:i,why:e.fact.why,life})
   }
   const contact=e.mode==='contact',armed=dutyActorsSX.get(e.id)?.rifle?.visible;
   if(!weapon||shot)weapon=armed?'ranged':'none';
   const task=contact?(role(e)==='combat'?'attack':e.escape7?'flee':'hold'):e.mode==='search'?'search':e.mode==='duty'?'work':'hold';
   const pointed=contact&&role(e)==='combat'&&Math.cos(e.yaw-Math.atan2(p.x-e.x,p.z-e.z))>Math.cos(.16);
   const aimed=shot||pointed;
   confirmed||=contact&&e.fact?.why==='see';
   distances.push(gapSX(e,p));
   timeline.push({sight,opaque:wall,shot,aimed,role:role(e),task,heard,report});
  }
  const far=distances.at(-1)-distances[0];
  const action=shots?'attack':timeline.some(f=>f.task==='search')?'search':far>1?'flee':timeline.every(f=>f.task==='work')?'work':'hold';
  return {kind:'encounter',dt,job,action,weapon,shots,confirmed:!!confirmed,escort:false,distances,timeline,
   intelAge:initial,...(Number.isFinite(life)?{memory:life}:{}),detail:{pos,facts,hidden,start:t.tick,end:sx.tick,actor:e.id}};
 }
 function duties(seconds){
  init();
  const patient=sx.units.find(u=>u.role==='patient');
  const result=sx.units.filter(e=>e!==patient).map(e=>({e,job:role(e),timeline:[],distances:[],orders:[]}));
  let previous=-1,until=seconds;
  for(let i=0;i<Math.ceil(seconds/dt)&&!sxPage;i++){
   stepSX();
   if(sx.sec>=until)break;
   if(i%6!==0)continue;
   const events=sxLog.filter(a=>a.tick>previous&&a.tick<=sx.tick);
   previous=sx.tick;
   for(const r of result){
    const e=r.e;
    if(e.gone||e.hp<=0||r.closed){r.closed=true;continue}
    const order=events.find(a=>a.detail?.who===e.id&&a.detail?.what==='rearm');
    if(order){
     r.orders.push({i:r.timeline.length,tick:order.tick});
     until=Math.min(until,sx.sec+15)
    }
    const tending=!!patient&&e.mode==='duty'&&(['tend','dress7'].includes(e.pose)||e.pose==='bear'&&sx.door?.onBoard&&sx.haul?.bed==='lift');
    const f={role:role(e),order:!!order,task:tending?'rescue':e.mode==='duty'?'work':'hold'};
    if(tending)f.casualty=patient.hp>0&&!patient.gone&&!patient.transferred;
    r.timeline.push(f);
    r.distances.push(gapSX(e,sx.player));
   }
  }
  return {seconds:sx.tick*dt,entries:result.map(({e,job,timeline,distances,orders})=>({job,timeline,distances,orders,actor:e.id}))};
 }
 window.gcTempo={mission,duties};
}
const extension=probe.toString();
Object.defineProperty(probe,'toString',{value:()=> 'function(){('+kinetic.toString()+')();('+extension+')()}'});

function motion(frames,dt,job){
 const speed=frames.reduce((a,f)=>a+f.speed,0)/frames.length;
 const height=frames[0].height;
 const rows=frames.map((f,i)=>{
  // Initial contact includes drawing the weapon, so delay the inferred
  // aim requirement. An explicit aiming channel needs no such inference.
  const stable=frames.slice(Math.max(0,i-Math.ceil(.3/dt)),i+1);
  const settled=stable.length>Math.ceil(.3/dt)&&stable[0].tick===f.tick-stable.length+1;
  const steady=stable.every(x=>Math.abs(Math.atan2(Math.sin(x.facing-f.facing),Math.cos(x.facing-f.facing)))<.17);
  const aiming=job==='combat'&&settled&&stable.every(x=>x.state==='contact');
  // A level boot while pivoting or shifting from rest is not sufficient
  // evidence of support. Track a short, steady, straight gait instead.
  const stride=settled&&f.speed>.2&&stable.every(x=>x.speed>=.7*f.speed&&x.speed<=1.4*f.speed&&
   Math.abs(Math.atan2(Math.sin(x.facing-f.facing),Math.cos(x.facing-f.facing)))<.17);
  const phase=aiming?'aim':f.speed<.15?'idle':f.speed>.85*height?'run':'walk';
  return {feet:f.feet,roll:f.roll,lateral:f.lateral,stock:aiming&&!steady?null:f.stock,visibleGun:f.stock!=null,aiming,
   root:[f.x,f.z],yaw:f.facing,phase,soles:f.soles,
   planted:f.feet.map((x,k)=>stride&&Math.abs(x)<=.012*height&&Math.abs(f.tilt[k])<.08),
   reset:i>0&&frames[i-1].tick+1!==f.tick}
 });
 return {kind:'motion',dt,height,speed,mode:rows[0].phase,frames:rows}
}
async function collect(page,data,dir){
 const samples=[],sources=[],missing=[],dt=data.dt;
 const put=(s,source)=>{
  const id='t'+String(samples.length+1).padStart(4,'0');
  samples.push({id,...s});sources.push({id,...source})
 };
 const features=await page.evaluate(()=>window.gcKinetics?.capabilities);
 if(!features?.simulation||!features?.rig||!features.perception||!Number.isFinite(dt))
  return {samples,sources,missing:['缺少模拟、骨骼、时钟或感知接口']};
 const survey=await page.evaluate(()=>JSON.stringify(window.gcKinetics.survey(45,45).tracks));
 for(const t of JSON.parse(survey)){
  if(t.frames.length>=4)put(motion(t.frames,dt,t.job),{actor:t.actor,scenario:'duty',start:t.frames[0].tick,end:t.frames.at(-1).tick});
 }
 for(const trial of data.incidents||[]){
  const fixture=trial.fixture;
  if(!fixture)continue;
  const frames=JSON.parse(await page.evaluate(t=>JSON.stringify(window.gcKinetics.encounter(t,5).trace.map(r=>r.frame)),fixture));
  if(frames.length>=4)put(motion(frames,dt,fixture.job),{actor:fixture.actor,scenario:'exposure',start:frames[0].tick,end:frames.at(-1).tick});
  for(const hidden of [false,true]){
   const rec=await page.evaluate(([t,h])=>window.gcTempo.mission(t,h),[fixture,hidden]);
   if(rec.missing||rec.distances.length<2){missing.push({actor:fixture.actor,hidden,why:rec.missing||'轨迹过短'});continue}
   const {detail,...s}=rec;
   put(s,{scenario:'perception',...detail});
  }
 }
 if(data.longSearch?.frames?.length>=4)put(motion(data.longSearch.frames,dt,'combat'),{scenario:'longSearch',actor:data.lane?.actor,start:data.longSearch.frames[0].tick,fromPreviousPass:true});
 const routine=await page.evaluate(()=>window.gcTempo.duties(1500));
 let changes=0,rescue=0,orders=0;
 for(const {job,actor,timeline,distances,orders:commands} of routine.entries){
  if(timeline.length<2)continue;
  changes+=timeline.filter((f,i)=>i&&f.role!==timeline[i-1].role).length;
  rescue+=timeline.filter(f=>f.task==='rescue').length;
  orders+=commands.length;
  // The duty observation has no shot or weapon sensor. Use a separate task
  // record and classifier; do not invent threat or equipment observations.
  if(timeline.some(f=>f.task==='rescue'||f.role!==job))put({kind:'encounter',job,
   timeline,distances,dt:6*dt},{scenario:'role-and-rescue',actor,commands})
 }
 return {samples,sources,missing,coverage:{
  motions:samples.filter(s=>s.kind==='motion').length,
  frames:samples.reduce((n,s)=>n+(s.frames?.length||0),0),
  sight:sources.filter(s=>s.scenario==='perception'&&!s.hidden).length,hidden:sources.filter(s=>s.hidden).length,
  opaqueFrames:samples.reduce((n,s)=>n+(s.timeline?.filter(x=>x.opaque).length||0),0),
  shots:samples.reduce((n,s)=>n+(s.shots||0),0),
  dutySeconds:routine.seconds,changes,orders,rescue,missing:missing.length
 }}
}
module.exports={probe,collect};
