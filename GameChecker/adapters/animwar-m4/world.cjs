'use strict';

// Runs inside the chapter QA seam. Keep the actual world and PRNG trajectory
// in the browser. Only return adjacent boundary evidence and the first delta.
function run(){
  sxMute=true;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const press=k=>{inputSX(k);inputSX(k,false)};
  const start=18660,warn=18720,hit=18900,leave=18915,end=19400;
  function advance(t){
    while(sx.tick<t&&!sxPage&&!sxHold){
      const n=sx.tick;
      stepSX();
      if(sx.tick!==n+1)throw Error('西桥初态时钟异常 '+n+' → '+sx.tick);
    }
    if(sx.tick!==t)throw Error('西桥初态回放中断 '+sx.tick+' / '+t);
  }
  function move(k,n){inputSX(k);advance(sx.tick+n);inputSX(k,false)}
  // d-steps.cjs chapter route. No clock jumps. Use one run for all four modes.
  beginSX(freshSX());press('KeyZ');advance(25);
  for(const [turn,n] of [[-662.946558,24],[346.790416,524],[349.086262,555],[8.603814,83],[-6.968302,66]]){
    lookSX(turn,0);move('KeyW',n);
  }
  press('KeyZ');advance(1302);lookSX(-2.187669,0);
  for(const n of [15240,18350]){
    while(sx.tick<n){
      if(!sxWait)press('KeyT');
      advance(Math.min(n,sx.tick+30));
    }
    if(sxWait)press('KeyT');
  }
  const approach=clone(sx);
  move('KeyW',300);advance(start);
  const deck=clone(sx),ford=clone(deck);
  // Only this starting position is synthetic, following d-guard.cjs.
  Object.assign(ford.player,{x:-44,z:-46,layer:'ford',yaw:PI,view:PI});
  beginSX(approach);advance(start);const bank=clone(sx);
  beginSX(freshSX());advance(start);const far=clone(sx);
  const cases=[];
  const slab=(x,z)=>traceSX(V(x,2,z),V(x,-2,z)).id==='slab';
  function observe(){
    const p=sx.player,w=sx.river;
    return {tick:sx.tick,phase:w.phase,occupied:occupiesBreach24(sx),slab:slab(-44,-46),
      westEnd:slab(-44,-41),east:slab(67,-46),lane:riverLane24(-44,-46,'timber',w),
      layer:p.layer,x:p.x,z:p.z,wet:w.wet,cold:p.cold,energy:p.energy,hp:p.hp,
      ammo:p.ammo,water:sx.bag.water,roll:sx.bag.roll,alert:dangerSX(),waiting:!!sxWait,seed:sx.seed};
  }
  function checkpoints(...ticks){
    return new Set(ticks.filter(t=>t>=start).flatMap(t=>[t-1,t,t+1]));
  }
  for(const [place,initial] of Object.entries({deck,ford,bank,far})){
    const held=place==='deck'||place==='ford',base=new Map();
    let release=null,targets=checkpoints(warn,hit);
    for(const mode of ['walk','wait','split','resume']){
      beginSX(clone(initial));
      const frames=[],events=[],saves=[],missed=[],stops=[],started=[],faults=[];
      const waiting=mode==='wait'||mode==='split';
      let waitSteps=0,first=null,differences=0,clear=null,retreat=false;
      function fail(rule,tick,detail){
        if(!faults.some(f=>f.rule===rule))faults.push({rule,tick,detail});
      }
      function sample(){
        const point=observe(),t=sx.tick,prev=frames.at(-1);
        frames.push(point);
        if(prev?.occupied&&!point.occupied&&clear===null)clear=t;
        if(mode==='walk'&&clear!==null)release=clear;
        if(!point.westEnd||!point.east||point.slab!==(point.phase!=='broken')||
          !!point.lane!==point.slab||point.phase==='broken'&&(point.occupied||prev?.occupied))
          fail('surface',t,point);
        if(![point.cold,point.energy,point.hp].every(Number.isFinite)||point.cold<0||point.cold>1||
          point.energy<0||point.energy>100||point.hp<=0||point.hp>sx.player.max||
          point.ammo!==initial.player.ammo||JSON.stringify(sx.bag)!==JSON.stringify(initial.bag))
          fail('resources',t,point);
        if(t>start&&place==='ford'&&(!point.wet||point.cold<.79))fail('wet',t,point);
        if(place==='far'&&JSON.stringify(sx.story)!==JSON.stringify(initial.story))fail('memory',t,sx.story.slice());
        // Waiting UI and save stamps are not part of simulation state.
        const {tick,seed,truck,units,freight,haul,river,door,bag,player,story}=sx;
        const state={tick,seed,truck,units,freight,haul,river,door,bag,player,story,
          alert:point.alert,slab:point.slab,lane:point.lane};
        const value=JSON.stringify(state);
        if(mode==='walk')base.set(t,value);
        else if(value!==base.get(t)){
          differences++;
          if(!first){
            const expected=JSON.parse(base.get(t)||'{}');
            first={tick:t,keys:Object.keys(state).filter(k=>JSON.stringify(state[k])!==JSON.stringify(expected[k]))};
          }
        }
      }
      function collect(){
        for(const e of sxLog)if(e.tick===sx.tick&&['bridgeWarn','bridgeHit','bridgeClosed','wakeBridge','wakeAlarm','wet24'].includes(e.type))
          events.push({tick:e.tick,type:e.type,detail:e.detail});
      }
      sample();
      while(sx.tick<end&&!sxPage&&!sxHold){
        const t=sx.tick;
        if(waiting&&(t===start||mode==='split'&&t===start+30)){
          press('KeyT');if(sxWait)started.push(t);
        }
        if(mode==='split'&&t===start+15&&sxWait){press('KeyT');stops.push({tick:t,reason:'input'})}
        if(held&&t===leave){inputSX('KeyS');retreat=true}
        const active=!!sxWait;
        if(active)waitSteps++;
        stepSX();collect();
        if(active&&!sxWait)stops.push({tick:sx.tick,reason:'world'});
        if(sx.tick!==t+1){fail('clock',t,{actual:sx.tick});break}
        if(mode==='resume'&&targets.has(sx.tick)){
          const d=saveSX()&&readSX(sx.run24)?.d;
          if(!d||d.tick!==sx.tick||d.run24!==sx.run24||!validSX(d))missed.push(sx.tick);
          else {
            saves.push(sx.tick);beginSX(d);collect();
            if(retreat&&sx.tick!==release)inputSX('KeyS');
          }
        }
        sample();
        if(retreat&&sx.tick===release){inputSX('KeyS',false);retreat=false}
      }
      if(retreat)inputSX('KeyS',false);
      const w=sx.river;
      if(mode==='walk')targets=checkpoints(warn,hit,clear,w.closedAt);
      const nearby=checkpoints(warn,hit,clear,w.closedAt);
      const points=frames.filter(p=>nearby.has(p.tick)||p.tick===start||p.tick===sx.tick);
      cases.push({id:place+'-'+mode,title:({deck:'桥上',ford:'桥下',bank:'岸边',far:'远处'})[place]+' · '+
        ({walk:'原速',wait:'整段等待',split:'分段等待',resume:'存读档'})[mode],place,mode,
        fixture:place==='ford'?'注入桥底初始位置':'正常章输入',start,end:sx.tick,warn:w.warnAt,hit:w.hitAt,clear,
        closed:w.closedAt,wake:events.find(e=>e.type==='wakeBridge')?.tick??null,
        saves,missed,targets:[...targets].sort((a,b)=>a-b),waitSteps,started,stops,events,first,differences,points,faults,
        allowed:waiting?'等待标记与中断提示，近桥允许预警唤醒':mode==='resume'?'读档提示和保存时间不参与世界比较':'原速基准'});
    }
  }
  return {cases};
}

function review(c){
  const checks=[];
  function check(rule,ok,step,message,detail){
    checks.push({id:'world-'+c.id+'-'+rule,ok:!!ok,step,message:c.title+' · '+message,detail});
  }
  const held=c.place==='deck'||c.place==='ford';
  const waiting=c.mode==='wait'||c.mode==='split';
  const near=c.place!=='far',wake=waiting&&near;
  const event=type=>c.events.filter(e=>e.type===type);
  const close=event('bridgeClosed'),expectedClose=held?c.clear+1:18900;
  const at=t=>c.points.find(p=>p.tick===t);
  const fault=c.faults[0];
  check('state',!fault&&c.start===18660&&c.end===19400,fault?.tick??c.end,
    '每步时钟、支撑面、通行、物资和远处记忆',fault??{end:c.end});
  check('same',!c.first&&c.differences===0,c.first?.tick??c.end,
    '同初态相同绝对步的世界、随机序列与资源一致',c.first??{differences:c.differences});
  for(const [type,t,actual] of [['bridgeWarn',18720,c.warn],['bridgeHit',18900,c.hit]]){
    const log=event(type);
    check(type,actual===t&&log.length===1&&log[0].tick===t,log.find(e=>e.tick!==t)?.tick??t,
      type==='bridgeWarn'?'西桥按时预警一次':'西桥按时受击一次',{actual,log});
  }
  check('once',close.length===1,close[1]?.tick??expectedClose,'同局含读档只落板一次',close);
  check('release',c.closed===expectedClose&&close[0]?.tick===expectedClose&&
    (held?c.clear>18915&&at(18900)?.occupied&&at(c.clear-1)?.occupied&&!at(c.clear)?.occupied:
      c.clear===null&&!at(18900)?.occupied),Math.min(c.closed<0?c.end:c.closed,expectedClose),
    '有占位时保护，步首步尾均净空才落板',{clear:c.clear,closed:c.closed,expectedClose});
  const edges=[18720,18900,expectedClose];
  if(held)edges.push(c.clear);
  const targets=[...new Set(edges.flatMap(t=>[t-1,t,t+1]))].sort((a,b)=>a-b);
  const bad=targets.find(t=>{
    const p=at(t),open=t<expectedClose;
    return !p||p.phase!==(t<18720?'open':open?'warning':'broken')||
      p.slab!==open||p.lane!==(open?'timber':'')||!p.east||!p.westEnd||
      p.occupied!==(held&&t<c.clear);
  });
  check('edges',bad===undefined,bad??expectedClose,'核对相邻步实体射线、可通行层及占位',bad===undefined?targets:at(bad)??{missing:bad});
  const wakeLog=event('wakeBridge');
  const expectedWait=waiting?(near?60:740)-(c.mode==='split'?15:0):0;
  check('wait',c.waitSteps===expectedWait&&c.started.length===(c.mode==='split'?2:waiting?1:0)&&
    wakeLog.length===Number(wake)&&c.wake===(wake?18720:null)&&
    at(18719)?.waiting===waiting&&at(18720)?.waiting===(waiting&&!near)&&!event('wakeAlarm').length,
    c.stops.find(e=>e.reason==='world')?.tick??18720,'按实际中断步对齐等待，远处不因断桥唤醒',
    {waitSteps:c.waitSteps,expectedWait,stops:c.stops,wakeLog});
  if(c.mode==='resume'){
    check('restore',!c.missed.length&&JSON.stringify(c.saves)===JSON.stringify(targets),
      c.missed[0]??targets.find(t=>!c.saves.includes(t))??c.end,'相邻步逐次同局保存、读取、恢复',
      {saves:c.saves,missed:c.missed,targets});
  }
  if(c.place==='ford'){
    const p=at(18900);
    check('wet',event('wet24').length===1&&p?.wet&&p.cold>=.79&&p.energy<at(c.start)?.energy,
      18900,'涉水后出现湿冷及精力代价',{cold:p?.cold,energy:p?.energy});
  }
  return checks;
}

function analyze(raw){
  const types=['bridgeWarn','bridgeHit','bridgeClosed','wakeBridge','wakeAlarm','wet24'];
  const plan=new Set(['deck','ford','bank','far'].flatMap(place=>['walk','wait','split','resume'].map(mode=>place+'-'+mode)));
  if(raw.cases?.length!==plan.size||raw.cases.some(c=>c.id!==c.place+'-'+c.mode||!plan.delete(c.id)))
    throw Error('西桥四地点、四推进模式的证据缺失或重复');
  const checks=[];
  const cases=raw.cases.map(c=>{
    const results=review(c);
    checks.push(...results);
    return {...c,ok:results.every(r=>r.ok),eventCounts:Object.fromEntries(types.map(k=>[k,c.events.filter(e=>e.type===k).length]))};
  });
  // Copy a real event across a real save boundary. Never alter the original
  // case or count the deliberately corrupted trace as a game failure.
  const c=cases.find(c=>c.id==='deck-resume');
  const step=c.closed+1,prior=c.events.find(e=>e.type==='bridgeClosed');
  const expected=['world-deck-resume-once'];
  const valid=prior&&prior.tick===c.closed&&c.saves.includes(c.closed)&&c.saves.includes(step);
  const detected=valid?review({...c,events:[...c.events,{...prior,tick:step,detail:step}]})
    .filter(r=>!r.ok).map(r=>r.id):[];
  return {cases,checks,calibration:[{id:'duplicate-bridge-close',expected,detected,step,
    detail:{source:c.id,saved:c.closed,mutation:'复制已结算的落板事件到读档下一步'}}]};
}

module.exports={run,analyze};
