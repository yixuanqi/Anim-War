'use strict';
const {isDeepStrictEqual:same}=require('node:util');

// Executed in the chapter QA seam in a fresh, isolated origin. Never write
// story flags, journal entries, run IDs or the simulation clock.
function run(){
  if(location.origin!=='http://checker.invalid'||window.localStorage.length||
     SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D')throw Error('见闻复验需要独立空白的正常章检测环境');
  sxMute=true;
  const advance=t=>{
    while(sx.tick<t&&!sxPage&&!sxHold)stepSX();
    if(sx.tick!==t)throw Error('见闻复验意外中断于 '+sx.tick+' / '+t);
  };
  function resume(){
    const step=sx.tick,before=JSON.stringify(sx),saved=saveSX();
    const record=saved&&readSX(sx.run24)?.d;
    const sameRun=!!record&&!!sx.run24&&record.run24===sx.run24;
    if(sameRun&&record.tick===step)beginSX(record);
    return {step,saved,sameRun,exact:sameRun&&record.tick===step&&JSON.stringify(sx)===before};
  }

  // Full chapter without movement or synthetic starting positions. Examine
  // all steps, retaining transitions and the neighbours of each real exit.
  beginSX(freshSX());
  const boundaries=[18641,18642,18643,33317,33318,33319];
  const people=[],loads=[];
  let start,last='';
  for(let step=0;step<=36000;step++){
    advance(step);
    if(step===10799)start=structuredClone(sx);
    const claims=sx.units.map(u=>({id:u.id,owner:u.gone?'exit':!u.riding?'field':u.id==='relay24'?'pass24':'mill24'}));
    const main=sx.truck.phase,relay=sx.haul.relay.phase;
    const key=JSON.stringify([main,relay,claims]);
    if(last!==key||boundaries.includes(step)||step===36000)people.push({step,claims,main,relay});
    last=key;
    if(boundaries.includes(step))loads.push(resume());
  }
  const exits=sx.haul.ledger.filter(e=>['passExit','southExit'].includes(e.what));

  // Controlled viewpoints, not a continuous player route. Simulate the
  // intervening ticks from cover. Only settle the resume tip at the well,
  // where a non-rendered simulation would otherwise keep it indefinitely.
  function position(x,z,back){
    const {truck:t,player:p}=sx,view=Math.atan2(t.x-x,t.z-z)+(back?Math.PI:0);
    Object.assign(p,{x,z,view,yaw:view,pitch:-.04,stance:0,prone:0});
    beginSX(sx);
  }
  function observe(){
    const {truck:t,player:p,haul:h}=sx;
    const height=t.phase==='depart'?2.8:2.65;
    return {step:sx.tick,x:p.x,z:p.z,view:p.view,phase:t.phase,truck:t.id,distance:gapSX(p,t),
      blocked:!!bodyBlockedSX(p,p.x,p.z,p.prone,p.crouch,p.yaw),danger:dangerSX(),
      hit:traceSX(V(p.x,floorAtSX(p)+1.84,p.z),V(t.x,floorAtSX(t)+height,t.z)).id||'',
      visible:witnessYardSX(t,height,'truck'),porter:witnessYardSX(sx.units[3],1.6),
      carried:!!sx.units[3].relayBag&&h.pack?.by==='oak',
      departure:!!sx.observedDeparture,turn:!!sx.observedTruck,heard:!!sx.heardEngine,
      story:sx.story.slice(),known:{...h.known},events:sxLog.filter(e=>e.type==='witness')};
  }
  const observations=[];
  for(const id of ['none','heard','departure','turn','back','wall']){
    beginSX(structuredClone(start));
    if(id==='turn'){
      advance(11050);
      position(24,26,false);
    }else if(['heard','departure','wall'].includes(id))position(4,25,id==='heard');
    advance(id==='turn'?11052:10824);
    const yard=observe(),yardLoad=resume();
    for(const key of ['x','z','view','yaw','pitch','stance','prone'])sx.player[key]=start.player[key];
    advance(14582);
    const before=observe();
    position(42,id==='wall'?-84:-80,id==='back');
    sxTipTime=0;
    advance(14586);
    const well=observe(),wellLoad=resume();
    sxTipTime=0;
    advance(14754);
    const transfer=observe();
    observations.push({id,yard,yardLoad,before,well,wellLoad,transfer});
  }
  return {people,loads,exits,observations};
}

// This is the fixed unopposed route only. A real intervention changes the
// crew and must be assessed against a separate itinerary.
const route={
  guard:['field'],driver:['field','mill24','exit'],man:['field','mill24','exit'],
  oak:['field','mill24','field','mill24','field'],clerk:['field'],patient:['field','mill24','exit'],
  west24:['field'],east24:['field'],check24:['field'],receive24:['field'],
  north24:['field','mill24','exit'],relay24:['pass24','exit']
};
function rosterError(people){
  const prev=new Map(),ids=Object.keys(route);
  let last=-1;
  for(const {step,claims} of people){
    if(!Number.isSafeInteger(step)||step<=last||step>36000||last===-1&&step!==0)
      return {step:last+1,reason:'人员时间线不连续',actual:step};
    last=step;
    if(claims.length!==ids.length||new Set(claims.map(c=>c.id)).size!==ids.length)
      return {step,reason:'身份缺失或重复',claims};
    for(const {id,owner} of claims){
      if(!Object.hasOwn(route,id))return {step,id,reason:'未知人员'};
      const path=route[id],index=prev.get(id)??-1;
      if(index>=0&&owner===path[index])continue;
      if(owner!==path[index+1])return {step,id,from:path[index]??'初态',actual:owner,expected:path[index+1]??path[index]};
      prev.set(id,index+1);
    }
  }
  if(last!==36000)return {step:last+1,reason:'缺少终点'};
  const id=ids.find(id=>prev.get(id)!==route[id].length-1);
  return id?{step:last,id,reason:'未完成行程'}:null;
}

const unfamiliar='井旁停着一辆缠蓝布的车。',familiar='井旁那截蓝布我认得，院里的车到了。';
const names={none:'未见未闻',heard:'只听发动机',departure:'看到发车',turn:'看到拐弯',back:'背向井台',wall:'隔墙看井台'};
const loaded=(r,step)=>r.step===step&&r.saved&&r.sameRun&&r.exact;
function matches(o,step,story,known,event){
  return o.step===step&&same(o.story,story)&&same(o.known,known)&&
    same(o.events.map(e=>[e.type,e.tick,e.detail]),event?[['witness',step,event]]:[]);
}
function analyze(raw){
  const {people,loads,exits,observations}=raw;
  if(!same(observations.map(o=>o.id),Object.keys(names)))throw Error('缺少或重复见闻对照');
  const checks=[],cases=[];
  function check(key,title,step,ok,expected,actual,detail){
    const id='witness:'+key;
    checks.push({id,message:title,step,ok:!!ok,detail});
    cases.push({id,title,step,ok:!!ok,expected,actual});
  }
  for(const {id,yard,yardLoad,before,well,wellLoad,transfer} of observations){
    const departure=id==='departure'||id==='wall',turn=id==='turn',heard=departure||id==='heard';
    const sight=departure||turn,front=id!=='back'&&id!=='wall',step=turn?11052:10824;
    const prior=[];
    if(heard)prior.push('院里响起了发动机声。');
    if(departure)prior.push('粮车开动了。');
    if(turn)prior.push('粮车从过秤房前拐上了横路。沿车辙能辨方向。');
    const flags=o=>o.heard===heard&&o.departure===departure&&o.turn===turn&&o.truck==='mill24';
    const valid=flags(yard)&&!yard.blocked&&yard.phase==='depart'&&yard.visible===sight&&
      matches(yard,step,prior,{},turn?'truck':departure?'departure':null);
    check(id+':source',names[id]+' · 先前见闻与存档',valid&&loaded(yardLoad,step)?14582:step,
      valid&&loaded(yardLoad,step)&&flags(before)&&matches(before,14582,prior,{},null),
      prior.join('')||'无先前见闻',before.story.join('')||'无先前见闻',{yard,yardLoad,before});
    const line=sight?familiar:unfamiliar,story=front?[...prior,line]:prior;
    const scene=o=>flags(o)&&!o.blocked&&!o.danger&&o.phase==='well'&&o.distance<=35&&
      o.visible===front&&(o.hit==='wall')===(id==='wall');
    check(id+':well',names[id]+' · 井台辨认',14586,
      scene(well)&&matches(well,14586,story,front?{well:14586}:{},front?'well':null),
      front?line:'不记井台见闻',well.story.slice(prior.length).join('')||'不记井台见闻',well);
    const hand='搬粮的狼兵正把麻袋转到另一辆车上。';
    check(id+':transfer',names[id]+' · 恢复后只新增可见搬运',loaded(wellLoad,14586)?14754:14586,
      loaded(wellLoad,14586)&&scene(transfer)&&transfer.carried&&transfer.porter===front&&
      matches(transfer,14754,front?[...story,hand]:story,front?{well:14586,hand:14754}:{},front?'hand':null),
      front?hand:'无新增见闻',transfer.story.slice(story.length).join('')||'无新增见闻',{wellLoad,transfer});
  }
  const error=rosterError(people);
  check('roster','正常章 · 人员上下车顺序与离场不可逆',error?.step??36000,!error,
    '12 人各自完成行程，离场后不返回',error?JSON.stringify(error):'12 人行程一致',error??{frames:people.length});
  for(const [what,at,vehicle,ids,key,phase,title] of [
    ['passExit',18642,'pass24',['relay24'],'relay','depart','雁口续运车'],
    ['southExit',33318,'mill24',['driver','man','north24','patient'],'main','south','南行原车']
  ]){
    const log=exits.filter(e=>e.what===what),e=log[0];
    const who=what==='passExit'?[e?.driver]:[...(e?.who??[])].sort();
    const mismatch=people.find(f=>((f[key]==='gone')!==(f.step>=at))||
      ids.some(id=>(f.claims.find(c=>c.id===id)?.owner==='exit')!==(f.step>=at)));
    const prior=people.find(f=>f.step===at-1);
    const edges=prior?.[key]===phase&&ids.every(id=>prior.claims.some(c=>c.id===id&&c.owner===vehicle))&&
      [at,at+1].every(step=>people.some(f=>f.step===step));
    check(what,title+' · 车与人员同一步离场一次',mismatch?.step??at,
      !mismatch&&edges&&log.length===1&&e.tick===at&&e.vehicle===vehicle&&same(who,ids),
      at+' 步 · '+ids.join('、'),mismatch?'人员或车辆离场时序异常':(e?.tick??'缺失')+' 步 · '+who.join('、'),
      {log,edges,mismatch:mismatch??null});
  }
  const targets=[18641,18642,18643,33317,33318,33319],miss=targets.find((s,i)=>!loads[i]||!loaded(loads[i],s));
  check('restore','两车离场前后 · 同局恢复不改变状态',miss??33319,
    loads.length===targets.length&&miss===undefined,'6 次完整恢复',loads.filter(r=>r.exact).length+' 次完整恢复',loads);
  return {...raw,checks,cases};
}
module.exports={run,analyze,rosterError,matches};
