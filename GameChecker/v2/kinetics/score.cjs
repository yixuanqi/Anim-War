'use strict';

// Scores use metres, seconds, radians. No knowledge of the stage, actor identity,
// game clock, local names or source version. Diagnostics are candidates for review.
const finite = Number.isFinite;
const q = (a, p) => a.slice().sort((a,b) => a-b)[Math.floor(p * (a.length-1))];
const span = a => q(a, .95)-q(a, .05);
const mean = a => a.reduce((s,x) => s+x, 0) / a.length;
const invalid = reason => ({checked:false, flag:false, reason, rules:[], metrics:{}});
function result(rules, metrics) {
  return {checked:true, flag:rules.length>0, rules, metrics,
    reason:rules.map(r=>r.reason).join('；') || '该段没有越过所测门槛'};
}
function longest(mask) {
  let n=0, max=0;
  for (const v of mask) max=Math.max(max, n=v?n+1:0);
  return max;
}
function motion({frames:f, dt, height:h, speed, mode}) {
  if (![h,dt].every(x=>finite(x)&&x>0) || !finite(speed) ||
      !Array.isArray(f) || f.length<4 || !f.every(x=>x && finite(x.roll) && finite(x.lateral)
        && Array.isArray(x.feet) && x.feet.length===2 && x.feet.every(finite)
        && (x.stock==null || finite(x.stock)))) return invalid('缺少连续骨骼或地面测量');
  const masks = f.map(x=>Math.min(...x.feet) > .012*h);
  const gaps = f.map(x=>x.stock).filter(finite);
  const rules=[], add=(rule, reason)=>rules.push({rule, reason});
  const m={
    lateral:span(f.map(x=>x.lateral))/h,
    roll:span(f.map(x=>x.roll)),
    flight:mean(masks.map(Number)),
    longestFlight:longest(masks)*dt,
    penetration:mean(f.map(x=>+(Math.min(...x.feet)<-.025*h))),
    medianStock:gaps.length?q(gaps,.5):null
  };
  // Robust spans cover the central 90%. A single outlying frame or a held
  // shoulder cant without a corresponding swing does not count as swaying.
  const running=mode==='run';
  const allow=running?1.4:1;
  if (m.lateral>.065*allow || m.roll>.22*allow ||
      (m.lateral>.023*allow && m.roll>.13*allow))
    add('body-sway','躯干横移或侧滚幅度过大');
  if (m.flight>(running?.38:.09) || m.longestFlight>(running?.22:.10) && longest(masks)>=2)
    add('double-flight','双足离地时间超出该步态的预期');
  if (m.penetration>.12) add('sole-depth','鞋底持续陷入支撑面');
  if (mode==='aim' && gaps.length>=f.length*.6 && m.medianStock>.04*h)
    add('stock-gap','稳定瞄准时枪托持续离肩');
  return result(rules,m);
}
function encounter({job,action,weapon,shots,confirmed,distances:d,dt,escort}) {
  if (!['combat','support','civilian'].includes(job) ||
      !['attack','search','flee','work','hold','rescue'].includes(action) ||
      !['ranged','melee','none'].includes(weapon) ||
      typeof confirmed!=='boolean' || typeof escort!=='boolean' ||
      !Number.isInteger(shots) || shots<0 || !finite(dt) || dt<=0 ||
      !Array.isArray(d) || d.length<2 || !d.every(x=>finite(x)&&x>=0))
    return invalid('缺少装备、职责或可比较的接敌距离');
  const rules=[], add=(rule, reason)=>rules.push({rule, reason});
  const seconds=(d.length-1)*dt, gain=d[0]-d.at(-1);
  const path=d.slice(1).reduce((s,x,i)=>s+Math.abs(x-d[i]),0);
  const approach=seconds>=.45 && gain>1 && gain/seconds>.28 && gain>.65*path;
  const helper=job!=='combat' && weapon==='none';
  if (shots>0 && weapon!=='ranged') add('unarmed-shot','射击与可见装备不符');
  if (confirmed && approach && action==='flee') add('wrong-way','避险时持续靠近已确认的静止威胁');
  if (helper && confirmed && !escort && action!=='rescue' && action!=='flee') {
    if (approach || action==='attack' && d.at(-1)>2.2)
      add('unarmed-pursuit','无武装非战斗人员主动接敌，未观察到护送或救援');
    else if (action==='work' && seconds>=2 && Math.min(...d)<12)
      add('ignored-threat','确认近处危险后仍持续原工作');
  }
  return result(rules,{seconds,gain,path,approach});
}
function classify(s) {
  return s?.kind==='motion'?motion(s):s?.kind==='encounter'?encounter(s):invalid('不支持的采样类型');
}

// Optional high-resolution telemetry from a rig adapter. Kept separate from
// the blind score, whose input may contain no world positions or joints.
function diagnostics(track) {
  const {frames:f, height:h, dt, speed}=track;
  const issues=[];
  const ranges={};
  for(const key of ['lift','fore','pitch','yaw']) ranges[key]=span(f.map(r=>r[key]));
  const slips=[], jerks=[], stretches=[], translations=[], lean=[];
  for(let i=1;i<f.length;i++) {
    const p=f[i-1], r=f[i];
    // Match the same foot across consecutive low, flat frames. Discard toe
    // roll, changes in support, and unsupported phases, even at slow speeds.
    for(let side=0;side<2;side++){
      if ([p,r].some(v=>Math.abs(v.feet[side])>.012*h || Math.abs(v.tilt[side])>.13)) continue;
      const [x,z]=r.soles[side], [px,pz]=p.soles[side];
      slips.push(Math.hypot(x-px,z-pz)/dt);
    }
    stretches.push(Math.max(...r.reach)/h);
    translations.push(Math.hypot(r.x-p.x,r.z-p.z)/dt);
    lean.push(Math.abs((r.lateral+r.head[0])/2)/h);
    if(i>1) {
      const prev=f[i-2];
      jerks.push(Math.hypot(...['fore','lift','lateral'].map(k=>r[k]-2*p[k]+prev[k]))/(h*dt*dt));
    }
  }
  const m={ranges, supportIntervals:slips.length, slide:slips.length?q(slips,.5):null,
    supportFastFraction:slips.length?mean(slips.map(x=>+(x>Math.max(.22,.38*speed)))):null,
    maxReach:Math.max(...stretches), maxRootSpeed:Math.max(...translations),
    maxPelvisAcceleration:Math.max(...jerks), lateralCentreProxy:q(lean,.95)};
  const flag=(rule,reason)=>issues.push({rule,reason});
  if (slips.length*dt>.35 && m.supportFastFraction>.5)
    flag('planted-slide','同一只平放的脚连续贴地时，相对地面移动过快');
  if (m.maxReach>.41) flag('arm-extension','肩至腕的距离超过身高的 41%');
  if (m.maxRootSpeed>Math.max(4.5,speed*2.7)) flag('root-jump','根节点瞬时位移远超本段速度');
  if (m.maxPelvisAcceleration>45) flag('pelvis-impulse','骨盆在相邻三帧发生突变');
  if (m.lateralCentreProxy>.12) flag('body-lean','头部与骨盆的横向中点明显偏离根节点');
  if (ranges.pitch>.36 || ranges.yaw>.62 || ranges.lift>.13*h || ranges.fore>.12*h)
    flag('body-travel','躯干前后、纵向或旋转幅度偏大');
  return {metrics:m,issues};
}
// Search every support interval, including the short parts discarded when
// choosing a long representative clip. Only measure one flat shoe at a time.
function supportWindows(frames,dt) {
  const windows=[];
  for(let side=0;side<2;side++){
    let start=0;
    const low=r=>r && r.speed>.2 && Math.abs(r.feet[side])<=.012*r.height && Math.abs(r.tilt[side])<.08;
    for(let i=0;i<=frames.length;i++) {
      if(low(frames[i]) && (i===0 || frames[i].tick===frames[i-1].tick+1)) continue;
      const run=frames.slice(start,i);
      const prior=frames.slice(Math.max(0,start-Math.ceil(.3/dt)),start);
      start=i+Number(!low(frames[i]));
      if((run.length-1)*dt<.2 || prior.length*dt<.3) continue;
      const a=run[0],b=run.at(-1);
      if(prior.some(r=>r.speed<.7*a.speed) || prior.at(-1).tick+1!==a.tick) continue;
      const turn=Math.max(...run.map(x=>Math.abs(Math.atan2(Math.sin(x.facing-a.facing),Math.cos(x.facing-a.facing)))));
      if(turn>.35) continue;
      const [x,z]=a.soles[side], [u,v]=b.soles[side];
      const drift=Math.hypot(u-x,v-z);
      const record={from:a.tick,to:b.tick,side,drift,turn,height:a.height,at:[a.x,a.z],flag:drift>.075*a.height};
      if(record.flag) {
        record.frames=run;
        record.peak=run.slice(1).map((r,i)=>{
          const p=run[i];
          const [x,z]=p.soles[side], [nx,nz]=r.soles[side];
          return {from:p.tick,to:r.tick,delta:Math.hypot(nx-x,nz-z),rootDelta:Math.hypot(r.x-p.x,r.z-p.z)};
        }).sort((a,b)=>b.delta-a.delta)[0];
      }
      windows.push(record);
    }
  }
  return windows.sort((a,b)=>a.from-b.from);
}
module.exports={classify,diagnostics,supportWindows};
