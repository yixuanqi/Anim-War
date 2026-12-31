'use strict';
const {probe}=require('./adapter.cjs');
const {classify,diagnostics,supportWindows}=require('./score.cjs');
const fs=require('node:fs');
const path=require('node:path');
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const angle=x=>Math.abs(Math.atan2(Math.sin(x),Math.cos(x)));
function longestRuns(frames, kind, split=()=>false) {
  const best=new Map();
  let group=[], current;
  for (const f of frames) {
    const key=kind(f);
    const last=group.at(-1);
    if (key!==current || last && (last.tick+1!==f.tick || split(last,f))) {
      group=[]; current=key;
    }
    if (!key) continue;
    group.push(f);
    if (group.length>(best.get(key)?.length||0)) best.set(key,group);
  }
  return best;
}
function routine({path:p,activity:a}) {
  let travel=0, radius=0;
  for(let i=1;i<p.length;i++){
    travel+=distance(p[i],p[i-1]);
    radius=Math.max(radius,distance(p[i],p[0]));
  }
  return {travel,radius,actions:[...new Set(a.map(x=>x.action))],
    poses:[...new Set(a.map(x=>x.pose))],changes:Math.max(0,a.length-1)};
}
function motionSamples(origin,frames,dt) {
  const phases=longestRuns(frames, f=>f.state==='contact' && f.stock!=null?'aim':
    f.speed<.15?'idle':f.speed>.85*f.height?'run':'walk',
    (p,f)=>angle(p.facing-f.facing)>1.5*dt || p.state!==f.state || p.pose!==f.pose);
  const out=[];
  for(const [mode,rows] of phases) {
    const selected=rows.slice(Math.ceil(.35/dt),Math.ceil(2.75/dt));
    if(selected.length*dt<.7) continue;
    const speed=mean(selected.map(x=>x.speed)), height=mean(selected.map(x=>x.height));
    const source={...origin,from:selected[0].tick,to:selected.at(-1).tick,
      at:[selected[0].x,selected[0].z],pose:selected[0].pose};
    const sample={kind:'motion',height,speed,mode,dt,frames:selected,source};
    sample.rig=diagnostics(sample);
    out.push(sample);
  }
  return out;
}
function encounterSamples(source,rows,dt) {
  // Never average the interval before recognition into the approach speed.
  // Keep distinct weapon/confirmation states and every observed shot.
  const samples=[];
  for(let start=0;start<rows.length;) {
    const first=rows[start];
    let end=start+1;
    while(end<rows.length && rows[end].weapon===first.weapon &&
      rows[end].confirmed===first.confirmed && rows[end].rescue===first.rescue) end++;
    const g=rows.slice(start,end);
    if(g.length>=2) {
      const shots=g.reduce((s,x)=>s+x.shots,0), distances=g.map(x=>x.distance);
      const escort=g.some(x=>x.rescue);
      const action=escort?'rescue':shots?'attack':g.some(x=>x.state==='search')?'search':
        g.every(x=>x.state==='duty')?'work':
        distances.at(-1)-distances[0]>1?'flee':'hold';
      samples.push({kind:'encounter',job:source.job,action,weapon:first.weapon,shots,
        confirmed:first.confirmed,distances,dt,escort,
        source:{...source,from:first.tick,to:g.at(-1).tick,at:first.at}});
    }
    start=end;
  }
  return samples;
}
function transitions(frames,dt) {
  const events=[];
  let start=0;
  for(let i=1;i<frames.length;i++){
    const p=frames[i-1], f=frames[i];
    if(p.state===f.state && p.pose===f.pose && (p.speed>.15)===(f.speed>.15)) continue;
    const delta=Math.hypot(f.lift-p.lift,f.lateral-p.lateral,f.fore-p.fore);
    events.push({tick:f.tick,at:[f.x,f.z],priorDuration:(i-start)*dt,
      before:[p.state,p.pose,p.speed],after:[f.state,f.pose,f.speed],
      turn:angle(f.facing-p.facing),pelvisSpeed:delta/dt,reachDelta:Math.max(...f.reach.map((x,j)=>Math.abs(x-p.reach[j])))});
    start=i;
  }
  return events;
}
function locate(s) {
  const {actor,at,from,to}=s.source;
  return actor+' @ ('+at.map(x=>x.toFixed(2)).join(', ')+') · '+from+'–'+to;
}
function analyse(data) {
  const out=[];
  for(const s of data.samples) {
    const c=classify(s);
    const d=s.kind==='motion'?diagnostics(s):null;
    for(const r of [...c.rules,...d?.issues||[]]) out.push({
      rule:r.rule,location:locate(s),detail:r.reason,sample:s.id,
      source:s.source,metrics:c.rules.includes(r)?c.metrics:d.metrics});
  }
  for(const t of data.duties||[]) {
    const {routine:r}=t;
    const slips=t.support?.filter(x=>x.flag)||[];
    if(slips.length) {
      const first=slips[0];
      out.push({rule:'support-drift',location:t.actor+' @ '+first.from+'–'+first.to,
        detail:'同侧平底连续支撑时沿地面滑移，首段 '+(first.drift*100).toFixed(1)+' cm',
        source:{actor:t.actor,at:first.at,from:first.from,to:first.to,side:first.side},
        metrics:{count:slips.length,total:t.support.length,peak:Math.max(...slips.map(s=>s.drift)),
          largestStep:slips.map(x=>x.peak).sort((a,b)=>b.delta-a.delta)[0]}});
    }
    if(t.job==='support' && t.path.length*data.pathDt>=60 && r.radius<.8 && r.changes<2)
      out.push({rule:'static-duty', location:t.actor, detail:'支援角色在一分钟内未换岗且动作单一，需核对职责',
        metrics:r,source:{actor:t.actor,at:t.path[0]}});
  }
  for(const t of [...data.duties||[],...data.incidents||[]]) {
    const actor=t.actor??t.fixture.actor;
    const j=t.transitions.find(x=>x.turn>.6 || x.reachDelta>.29 || x.pelvisSpeed>4);
    if(j) out.push({rule:'abrupt-transition',location:actor+' @ '+j.tick,detail:'切换动作时出现瞬时转身或关节突变',metrics:j});
    const missed=t.trace?.find(r=>r.shots>0 && r.weapon!=='ranged');
    if(missed && !data.samples.some(s=>s.source.actor===actor && s.kind==='encounter' &&
       s.source.from<=missed.tick && s.source.to>=missed.tick))
      out.push({rule:'unarmed-shot',location:actor+' @ '+missed.tick,detail:'射击瞬间未出现远程武器',metrics:missed});
  }
  return out;
}
async function replayFixture(page,fixture,frame) {
  return page.evaluate(([f,t])=>window.gcKinetics.photo(f,t),[fixture,frame]);
}
function searchMetrics(frames,dt) {
  const stable=phase=>{
    const selected=longestRuns(frames,x=>x.state===phase && (phase!=='search'||x.speed>.15)?phase:null);
    return (selected.get(phase)||[]).slice(Math.ceil(.35/dt));
  };
  const gait=stable('search'), aim=stable('contact');
  const score=(rows,mode)=>rows.length<4?null:classify({kind:'motion',dt,mode,frames:rows,
    height:mean(rows.map(f=>f.height)),speed:mean(rows.map(f=>f.speed))});
  const median=a=>a.length?a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]:null;
  const fit=aim.map(f=>f.stockFit).filter(Boolean);
  const clearances=gait.map(f=>Math.min(...f.feet));
  const flight=gait.filter((f,i)=>clearances[i]>.012*f.height);
  return {
    search:{from:gait[0]?.tick,to:gait.at(-1)?.tick,count:gait.length,
      speed:median(gait.map(f=>f.speed)),bothUp:flight.map(f=>f.tick),
      peakClearance:gait.length?Math.max(...clearances):null,
      score:score(gait,gait[0]?.speed>.85*gait[0]?.height?'run':'walk')},
    aim:{from:aim[0]?.tick,to:aim.at(-1)?.tick,count:aim.length,
      socket:median(fit.map(x=>x.socket)),outsideSleeve:median(aim.map(x=>x.stock).filter(Number.isFinite)),
      nearestCloth:median(fit.map(x=>x.surface).filter(Number.isFinite)),score:score(aim,'aim')},
    shots:frames.filter(f=>f.fired).map(f=>({tick:f.tick,stockFit:f.stockFit,weapon:f.gear,distance:f.distance}))
  };
}
async function searchTrial(page,lane,dt) {
  if(!lane) return {covered:false,reason:'巡逻期间未找到无遮挡的远距接敌点'};
  const setup=await page.evaluate(t=>window.gcKinetics.prepareSearch(t),lane);
  if(!setup.valid) return {covered:false,setup,reason:'起点未通过游戏姿态与场景检查'};
  await page.keyboard.press('Space');
  const trial=JSON.parse(await page.evaluate(t=>JSON.stringify(window.gcKinetics.search(t,15)),lane));
  const metrics=searchMetrics(trial.frames,dt);
  const covered=trial.ammo<setup.ammo && metrics.search.count>=4 && metrics.aim.count>=4 && metrics.shots.length>0;
  return {...trial,setup,metrics,covered,...(covered?{}:{reason:'未完整观察到枪声、搜索、接敌与还击'})};
}
async function collect(page,outDir) {
  const capabilities=await page.evaluate(()=>window.gcKinetics?.capabilities);
  if(!capabilities?.simulation || !capabilities?.rig)
    return {samples:[],duties:[],incidents:[],pictures:[],capabilities,
      missing:[{reason:'未测：缺少角色骨骼或模拟步进接口'}],coverage:{missing:1,active:0}};
  const survey=JSON.parse(await page.evaluate(()=>JSON.stringify(window.gcKinetics.survey(120,45))));
  const {tracks,dt,...summary}=survey;
  const duties=[],incidents=[],samples=[],pictures=[],missing=[];
  for(const e of summary.roster) if(e.active&&!e.rig) missing.push({actor:e.actor,reason:'未测：角色绑定缺失'});
  for(const track of tracks){
    const {frames,fixture,...info}=track;
    const {actor,name,role,job}=track;
    const who={actor,name,role,job};
    duties.push({...info,routine:routine(track),transitions:transitions(frames,dt),support:supportWindows(frames,dt)});
    samples.push(...motionSamples({...who,scenario:'duty'},frames,dt));
    if(!fixture) {missing.push({actor,reason:'可见且可站立的测试起点未找到'});continue}
    const trial=JSON.parse(await page.evaluate(t=>JSON.stringify(window.gcKinetics.encounter(t,5)),fixture));
    const motion=trial.trace.map(r=>r.frame);
    for(const r of trial.trace) delete r.frame;
    const source={...who,scenario:'exposure',trial:incidents.length};
    samples.push(...encounterSamples(source,trial.trace,dt),...motionSamples(source,motion,dt));
    trial.transitions=transitions(motion,dt);
    if(!trial.trace.some(r=>r.confirmed)) missing.push({actor,reason:'未触发确认目击'});
    incidents.push(trial);
  }
  samples.forEach((s,i)=>s.id='k'+String(i+1).padStart(4,'0'));
  // One interaction of each observed type. Verify the repeated tick and
  // actor position before linking a screenshot to a specific trace.
  if(outDir && capabilities.inspection) {
    const types=new Set();
    for(const s of samples) {
      if(s.kind!=='encounter' || !s.confirmed) continue;
      const c=classify(s);
      const type=s.shots?'shot':c.flag?'approach':'hold';
      if(types.has(type)) continue;
      const {trial,to}=s.source;
      const {trace,fixture}=incidents[trial];
      const target=trace.find(x=>x.shots && x.tick>=s.source.from && x.tick<=to) ||
        trace.find(x=>x.tick===to);
      const stamp=await replayFixture(page,fixture,target.tick);
      if(distance(target.at,stamp.at)>.001) throw Error('取证位置与复跑不符');
      const file='kinetics-'+type+'.jpg';
      fs.mkdirSync(outDir,{recursive:true});
      await page.screenshot({path:path.join(outDir,file),type:'jpeg',quality:90});
      pictures.push({file,trial,sample:s.id,stamp});
      types.add(type);
    }
    const worst=duties.flatMap(t=>t.support.filter(x=>x.flag).map(x=>({...x,actor:t.actor})))
      .sort((a,b)=>b.peak.delta-a.peak.delta)[0];
    if(worst){
      const clip=worst.peak.delta>.04*worst.height?
        {...worst,...worst.peak,frames:worst.frames.filter(f=>[worst.peak.from,worst.peak.to].includes(f.tick))}:worst;
      const images=await page.evaluate(w=>window.gcKinetics.inspect(w),clip);
      for(const {jpg,...stamp} of images) {
        const file='kinetics-foot-'+stamp.tick+'.jpg';
        fs.mkdirSync(outDir,{recursive:true});
        fs.writeFileSync(path.join(outDir,file),Buffer.from(jpg,'base64'));
        pictures.push({file,stamp,actor:worst.actor,side:worst.side,view:'inspection'});
      }
    }
  }
  const longSearch=await searchTrial(page,summary.lane,dt);
  const supports=duties.flatMap(x=>x.support);
  const coverage={roster:summary.roster.length,active:duties.length,seconds:summary.elapsed,
    skeletonSeconds:summary.animationSeconds,supports:supports.length,
    drift:supports.filter(w=>w.flag).length,transitions:duties.reduce((s,t)=>s+t.transitions.length,0),
    staged:incidents.length,confirmed:incidents.filter(r=>r.trace.some(t=>t.confirmed)).length,
    reporters:incidents.filter(r=>r.events.some(v=>v.type==='report'&&v.detail.from===r.fixture.actor)).length,
    longSearch:longSearch.covered,missing:missing.length+Number(!longSearch.covered)};
  return {...summary,dt,duties,incidents,missing,samples,pictures,coverage,longSearch,capabilities};
}
module.exports={probe,collect,replayFixture,analyse,classify};
