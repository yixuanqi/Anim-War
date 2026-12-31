'use strict';
const {classify:baseline}=require('../../v2/kinetics/score.cjs');
const num=Number.isFinite;
const xy=v=>Array.isArray(v)&&v.length===2&&v.every(num);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const angle=x=>Math.abs(Math.atan2(Math.sin(x),Math.cos(x)));
const invalid=reason=>({flag:null,reason,rules:[],metrics:{}});
function classify(s){
 if(!s||!['motion','encounter'].includes(s.kind))return invalid('缺少有效的时间序列类型');
 const prev=baseline(s);
 const partial=s.kind==='encounter'&&s.weapon==null&&s.shots==null&&s.action==null&&
 s.confirmed==null&&s.escort==null&&num(s.dt)&&s.dt>0&&Array.isArray(s.distances)&&s.distances.length>=2&&
 s.distances.every(v=>num(v)&&v>=0)&&Array.isArray(s.timeline)&&s.timeline.every(f=>f&&typeof f.role==='string'&&typeof f.order==='boolean'&&typeof f.task==='string');
 if(!prev.checked&&!partial)return invalid(prev.reason);
 const rules=[],metrics={};
 function add(rule,reason,from,to=from){
  if(!rules.some(r=>r.rule===rule))rules.push({rule,reason,from,to});
 }
 if(s.kind==='motion'){
  if(s.frames.some(f=>f.soles!=null&&(!Array.isArray(f.soles)||f.soles.length!==2||!f.soles.every(xy))||
      f.root!=null&&!xy(f.root)||f.yaw!=null&&!num(f.yaw)||f.planted!=null&&(!Array.isArray(f.planted)||f.planted.length!==2||!f.planted.every(v=>typeof v==='boolean'))))
   return invalid('骨骼轨迹损坏');
  motion(s,prev,metrics,add);
 }else{
  if(s.timeline!=null&&(!Array.isArray(s.timeline)||s.timeline.length!==s.distances.length||s.timeline.some(f=>!f||typeof f!=='object')))
   return invalid('感知时间轴与距离样本错位');
  for(const r of prev.rules)add(r.rule,r.reason,0,s.distances.length-1);
  if(partial)metrics.dutyOnly=true;
  encounter(s,metrics,add);
 }
 return {flag:!!rules.length,reason:rules.map(r=>r.reason).join('，')||'已测时段未触发规则',rules,metrics};
}
function motion(s,prev,m,add){
 const {frames:f,height:h,dt}=s;
 // Reuse the original phase thresholds, without blending the walk and run limits.
 const segments=[];
 let start=0;
 for(let i=1;i<=f.length;i++){
  if(i<f.length&&!f[i].reset&&f[i].phase===f[i-1].phase)continue;
  const mode=f[start].phase||s.mode;
  if(i-start>=4&&((i-start)*dt>=.36||i-start===f.length)&&!['turn','reload'].includes(mode)){
   const r=i-start===f.length&&mode===s.mode?prev:baseline({...s,mode,frames:f.slice(start,i)});
   for(const a of r.rules)add(a.rule,a.reason,start,i-1);
   segments.push({start,end:i-1,...r.metrics});
  }
  start=i;
 }
 m.phaseWindows=segments.length;
 m.maxRoll=segments.length?Math.max(...segments.map(x=>x.roll)):null;
 const sole=[null,null],turns=[];
 let direction=0,arc=0,last=0;
 let hidden=0,separated=0,aimCount=0,supports=0,maxDrift=0,maxYaw=0,maxRoot=0,changes=0;
 const required=a=>a.phase!=='reload'&&(a.aiming??((a.phase||s.mode)==='aim'));
 for(let i=0;i<f.length;i++){
  const a=f[i],b=i&&!a.reset?f[i-1]:null;
  if(!b){hidden=separated=0;sole.fill(null)}
  const aiming=required(a);
  aimCount+=Number(aiming);
  if(!b||!aiming||!required(b)||!num(a.yaw)||!num(b.yaw)){
   turns.length=0;direction=arc=0;last=i;
  }else{
   const delta=Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw));
   if(Math.abs(delta)>.003){
    if(direction&&Math.sign(delta)!==direction){
     if(Math.abs(arc)>.29&&(i-last)*dt<.4)turns.push(last);
     else turns.length=0;
     if(turns.length>=5)add('aim-oscillation','瞄准时反复快速大角度折返',turns[0],i);
     arc=0;last=i-1;
    }
    direction=Math.sign(delta);arc+=delta;
   }
  }
  hidden=aiming&&a.visibleGun===false?hidden+1:0;
  separated=aiming&&a.visibleGun!==false&&num(a.stock)&&a.stock>.045*h?separated+1:0;
  if(hidden>=2&&hidden*dt>=.045)add('aim-disappears','瞄准时手中长枪连续消失',i-hidden+1,i);
  if(separated>=2&&separated*dt>=.055)add('aim-break','连续瞄准期间枪托短暂脱离肩部',i-separated+1,i);
  if(b){
   changes+=Number(b.phase!==a.phase);
   if(num(a.yaw)&&num(b.yaw)){
    const delta=angle(a.yaw-b.yaw);
    maxYaw=Math.max(delta,maxYaw);
    if(delta>Math.max(.48,dt*(a.phase==='turn'?14:10)))add('instant-turn','相邻帧发生未经插值的急转',i-1,i);
   }
   if(a.root&&b.root){
    const jump=dist(a.root,b.root);
    maxRoot=Math.max(jump,maxRoot);
    if(jump>Math.max(.087*h,dt*(Math.abs(s.speed)*1.8+h*1.85)))add('root-jump','角色根节点在连续动作中瞬移',i-1,i);
   }
   if(Math.abs(a.lateral-b.lateral)>.08*h+dt*h*.4||angle(a.roll-b.roll)>.32+dt*3)
    add('pose-pop','相邻帧的躯干横移或翻转突变',i-1,i);
  }
  for(const side of [0,1]){
   if(!a.soles||a.planted?.[side]!==true){sole[side]=null;continue}
   if(!sole[side]){sole[side]={at:i,x:a.soles[side]};supports++;continue}
   const anchor=sole[side],travel=dist(anchor.x,a.soles[side]),secs=(i-anchor.at)*dt;
   maxDrift=Math.max(maxDrift,travel);
   if((secs>=.095&&travel>.047*h)||travel>.088*h)
    add('foot-slide','一只支撑脚相对静止地面滑移',anchor.at,i);
  }
 }
 Object.assign(m,{frames:f.length,aimCount,supports,maxDrift,maxYaw,maxRoot,changes,
  observedGun:f.filter(a=>typeof a.visibleGun==='boolean').length,observedFeet:f.filter(a=>a.soles&&a.planted).length});
}
function encounter(s,m,add){
 const {timeline:t,dt,distances:d}=s;
 if(!t){m.observed=0;return}
 // Unknown sensor values cannot be treated as positive proof of an empty scene.
 let age=s.intelAge===null?Infinity:num(s.intelAge)?s.intelAge:undefined;
 let orphan=0,noLock=0,blocked=0,cold=0,roleSince=-1,lastRole=s.job;
 const life=num(s.memory)&&s.memory>=0?s.memory:null;
 const seen={sight:0,report:0,heard:0,shot:0,aimed:0,opaque:0,order:0,casualty:0};
 let known=0,uncovered=0,changes=0;
 const permit=(i)=>t.slice(Math.max(0,i-Math.ceil(1/dt)),Math.min(t.length,i+1+Math.floor(.15/dt))).some(r=>r.order===true);
 for(let i=0;i<t.length;i++){
  const a=t[i],task=a.task??s.action;
  for(const k in seen)seen[k]+=Number(a[k]===true);
  if(a.sight===true||a.report===true||a.heard===true)age=0;
  else if(a.sight!==false||a.report!==false||a.heard!==false)age=undefined;
  else if(i&&age!==undefined)age+=dt;
  const expired=age===Infinity||(num(age)&&life!==null&&age>life+1e-6);
  if(age!==undefined)known++;else uncovered++;
  const locked=a.aimed===true,shot=a.shot===true;
  blocked=locked&&a.opaque===true?blocked+1:0;
  if(blocked&&(shot||(blocked-1)*dt>.42))add('wall-lock','不可穿透遮挡后仍精确锁定或射击',i-blocked+1,i);
  noLock=expired&&locked?noLock+1:0;
  if(noLock&&(shot||(noLock-1)*dt>.32))add('unknown-lock','无有效敌情仍精确锁定',i-noLock+1,i);
  cold=expired&&['attack','search'].includes(task)&&!s.escort?cold+1:0;
  if((cold-1)*dt>=.7){
   const start=i-cold+1,gain=d[start]-d[i];
   if(gain>Math.max(.75,.3*(cold-1)*dt))add('unknown-pursuit','敌情缺失或过期后仍持续向威胁逼近',start,i);
  }
  orphan=task==='rescue'&&a.casualty===false?orphan+1:0;
  if((orphan-1)*dt>.45)add('stale-rescue','救援对象失效后仍执行救援',i-orphan+1,i);
  if(a.role!=null&&a.role!==lastRole){
   changes++;
   roleSince=a.order===false&&!permit(i)?i:-1;
   lastRole=a.role;
  }
  if(a.order===true)roleSince=-1;
  if(roleSince>=0&&(i-roleSince)*dt>=.24)add('role-switch','未观察到调令却持续变更职责',roleSince,i);
 }
 Object.assign(m,{observed:t.length,known,uncovered,changes,signals:seen});
}
module.exports={classify,...require('./capture.cjs')};
