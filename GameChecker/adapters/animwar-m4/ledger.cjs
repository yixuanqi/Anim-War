'use strict';
const {balances,ownership,provenance}=require('../../core/ledger.cjs');

function run(){
  sxMute=true;
  const tap=k=>{inputSX(k);inputSX(k,false)};
  const advance=n=>{for(let i=0;i<n;i++)stepSX()};
  const restore=()=>{
    const tick=sx.tick,key=sx.run24;
    if(!saveSX())return false;
    const data=readSX(key)?.d;
    if(!data||data.run24!==key||data.tick!==tick)return false;
    beginSX(data);
    return true;
  };

  // Observe complete simulation steps. Only changes and explicit checkpoints
  // are persisted; no access to a private player profile or storage export.
  beginSX(freshSX());
  const freight=[],memory=[],interruptions=[],people=[];
  let last='',roster='',lastStory=0,atWell;
  for(let i=0;i<=36000;i++){
    const d=sx,h=d.haul,t=d.truck,step=d.tick;
    if(step!==i)throw Error('运输意外停步 '+i+' / '+step);
    if(step===14582)atWell=structuredClone(d);
    const holders=d.units.filter(u=>u.sack).map(u=>u.id);
    const counts={mill24:t.loaded,pass24:h.relay.loaded,oak:+(h.pack?.by==='oak'),ground:+(h.pack?.by==='ground')};
    const stock={step,counts,left:d.freight.left,loose:d.freight.loose.length,holders,delivered:h.delivered,
      pack:h.pack?.id??null,route:!!t.route24,entries:h.ledger.length};
    const sig=[...Object.values(counts),stock.left,stock.loose,holders.join('/'),stock.delivered,stock.pack,stock.route,stock.entries].join(':');
    if(last!==sig||i===36000){freight.push(stock);last=sig}
    const claims=d.units.map(u=>({id:u.id,owner:u.gone?'exit':u.riding?(u.id==='relay24'?'pass24':'mill24'):'field'}));
    const key=claims.map(c=>c.id+'/'+c.owner).join(':');
    if(roster!==key||step===36000){
      people.push({step,claims,bed:h.bed,north:h.north,door:d.door.phase});
      roster=key;
    }
    if(d.story.length!==lastStory){
      memory.push({step,lines:d.story.slice(lastStory),known:{...h.known},distance:gapSX(d.player,t),speed:t.speed24});
      lastStory=d.story.length;
    }
    if(i===14590||i===19190||i===32180){
      const before=JSON.stringify(sx);
      tap('KeyM');
      const paused=sxPage==='pause';
      advance(45);
      panelSX('');
      const still=before===JSON.stringify(sx);
      const loaded=restore();
      interruptions.push({step,paused,still,loaded,same:before===JSON.stringify(sx)});
    }
    if(i<36000)stepSX();
  }
  const transport={freight,people,memory,interruptions,log:sx.haul.ledger,known:sx.haul.known,story:sx.story};

  const observations=[];
  for(const [name,x,z,back] of [['front',46.5,-80.6,false],['back',46.5,-80.6,true],['far',6.42,34,false]]){
    const d=structuredClone(atWell),t=d.truck;
    const view=Math.atan2(t.x-x,t.z-z)+(back?Math.PI:0);
    Object.assign(d.player,{x,z,view,yaw:view,pitch:-.04,stance:0,prone:0});
    beginSX(d);
    sxTipTime=0; // Settle the resume hint, not the witness condition.
    const p=d.player,blocked=bodyBlockedSX(p,x,z,0,0,view);
    const start=d.story.length;
    advance(4);
    const story=d.story.slice(start);
    observations.push({name,step:d.tick,x,z,view,blocked,distance:gapSX(p,t),story,known:d.haul.known,
      events:sxLog.filter(e=>e.type==='witness'),visible:witnessYardSX(t,2.65,'truck'),phase:t.phase});
  }

  const cases=[];
  function start(id,place={}){
    const d=freshSX();
    Object.assign(d.player,place);
    beginSX(d);
    const p=sx.player;
    const box={id,place,blocked:bodyBlockedSX(p,p.x,p.z,p.prone,p.crouch,p.yaw),rows:[]};
    cases.push(box);
    return (source,delta={},once)=>{
      const p=sx.player,b=sx.bag;
      box.rows.push({step:sx.tick,source,delta,once,values:{roll:b.roll,water:b.water,ammo:p.ammo},
        hp:p.hp,energy:p.energy,clean:b.clean,wrap:p.wrap,bound:p.bound,bleed:p.bleed,
        press:p.press,flask:b.flask,gauze:b.gauze,page:sxPage});
      return box;
    };
  }
  let record=start('gauze',{x:19,z:3.2});
  record('初始');tap('KeyF');advance(46);record('取净纱',{roll:1},'gauze');
  tap('KeyF');record('重复取用');tap('KeyB');advance(12);record('开始包扎');
  inputSX('KeyW');advance(1);inputSX('KeyW',false);record('移动打断');
  tap('KeyB');advance(103);record('完成前一刻');advance(1);record('包扎完成',{roll:-1},'wrap');
  tap('KeyB');advance(1);record('再次包扎');
  record=start('flask',{x:21.85,z:22.8});
  record('初始');tap('KeyF');advance(46);record('取水',{water:1},'flask');
  tap('KeyY');record('喝水',{water:-1});
  const loaded=restore();record('恢复').loaded=loaded;
  tap('KeyF');advance(46);record('重复取用');tap('KeyY');record('最后一份',{water:-1});
  tap('KeyY');record('空壶');
  record=start('pressure',{bleed:1,hp:48});
  record('受伤');tap('KeyR');advance(125);record('按压止血');
  tap('KeyB');advance(104);record('普通包扎',{roll:-1},'wrap');
  const resumed=restore();record('恢复').loaded=resumed;
  record=start('risk',{bleed:1,hp:1});
  record('重伤');advance(65);record('未止血');advance(8);record('终局冻结');
  return {transport,observations,cases};
}

function transfers(t){
  let index=0,issue;
  const frames=[];
  for(const f of t.freight){
    const events=t.log.slice(index,f.entries);
    if(!Number.isInteger(f.entries)||f.entries<index||f.entries>t.log.length)
      issue??={step:f.step,index,entries:f.entries};
    const moves=[];
    for(const e of events){
      const move=['take','drop','received'].includes(e.what);
      if(e.tick!==f.step||move!==Object.hasOwn(e,'bag')||move&&(!f.route||!Number.isInteger(e.bag)||
         e.bag<1||e.bag>12||e.loaded!==f.counts.mill24||e.delivered!==f.delivered||
         e.what==='received'&&f.pack!==null||e.what!=='received'&&f.pack!==e.bag))
        issue??={step:f.step,event:e,stock:f};
      if(move)moves.push({id:e.bag,from:e.from,to:e.to,event:[e.tick,e.what,e.bag,e.from,e.to].join('/')});
    }
    if(f.route)frames.push({step:f.step,counts:f.counts,moves});
    index=f.entries;
  }
  if(index!==t.log.length)issue??={step:t.log[index]?.tick??36000,unmatched:t.log.slice(index)};
  return {frames,issue};
}
function manifestErrors(log,actors){
  const errors=[];
  for(const key of ['return','south','southExit']){
    const events=log.filter(e=>e.what===key);
    if(events.length!==1){errors.push({step:events[1]?.tick??36000,key,events});continue}
    const {tick,who}=events[0];
    const f=actors.findLast(a=>a.step<=tick);
    const expected=(key==='southExit'?
      f.moves.filter(m=>m.from==='mill24'&&m.to==='exit'&&f.step===tick):
      f.claims.filter(c=>c.owner==='mill24')).map(m=>m.id).sort();
    if(!expected.length||!Array.isArray(who)||new Set(who).size!==who.length||
        JSON.stringify([...who].sort())!==JSON.stringify(expected))
      errors.push({step:tick,id:'manifest',key,expected,actual:who});
  }
  return errors;
}
function analyze(raw){
  const {transport:t,cases,observations}=raw;
  if(observations.map(o=>o.name).join()!=='front,back,far'||cases.map(c=>c.id).join()!=='gauze,flask,pressure,risk')
    throw Error('物资或见闻场景不完整');
  const checks=[],calibration=[];
  function check(id,message,ok,step,detail){
    checks.push({id,message,ok:!!ok,step,detail});
  }
  function inject(id,expected,issues,detail){
    calibration.push({id,expected:[expected],detected:issues.map(e=>e.id),step:issues[0]?.step,detail});
  }
  const bad=t.freight.find(f=>{const n=[...Object.values(f.counts),f.left,f.loose,f.holders.length];
    return n.some(x=>!Number.isSafeInteger(x)||x<0)||n.reduce((a,b)=>a+b)!==18||f.counts.pass24!==f.delivered});
  check('total','18 袋粮食在库、搬运、地面及两辆车之间守恒',!bad,bad?.step??36000,bad??{records:t.freight.length});
  const goods=Array.from({length:12},(_,i)=>({id:12-i,owner:'mill24'}));
  const {frames,issue}=transfers(t);
  check('journal','每条交接凭据都对应发生当步的实物与装载数',!issue,issue?.step??36000,issue??{events:t.log.length});
  const flow=ownership(goods,frames);
  const wrongBag=t.freight.find(f=>f.route&&(f.pack!==null&&f.pack!==12-f.delivered||
    (f.pack!==null)!==!!(f.counts.oak+f.counts.ground)));
  const receipts=t.log.filter(e=>e.what==='received');
  check('bags','逐袋交接的来源、去向、实物数量与签收次序',!flow.length&&!wrongBag&&receipts.length===12&&
    receipts.every((e,i)=>e.bag===12-i&&e.from==='oak'&&e.to==='pass24'),
    flow[0]?.step??wrongBag?.step??36000,flow[0]??wrongBag??{received:receipts.map(e=>e.bag)});
  const clone=structuredClone(frames),first=clone.find(f=>f.counts.pass24===1);
  first.counts.mill24++;
  inject('cloned-bag','count',ownership(goods,clone),{source:'首次签收后在原车复制一袋',...first});
  const ids='guard driver man oak clerk patient west24 east24 check24 receive24 north24 relay24'.split(' ');
  const roster=ids.map(id=>({id,owner:id==='relay24'?'pass24':'field'}));
  const actors=t.people.map((f,i)=>{
    const moves=[];
    for(const c of f.claims){
      const from=t.people[i-1]?.claims.find(a=>a.id===c.id)?.owner;
      if(from&&from!==c.owner)moves.push({...c,from,to:c.owner,event:c.id+'/'+f.step});
    }
    return {...f,moves};
  });
  const identity=ownership(roster,actors);
  check('roster','12 人身份完整且每人只归属一处',!identity.length,identity[0]?.step??36000,identity[0]??{observations:actors.length});
  const wrong=manifestErrors(t.log,actors);
  check('manifest','返程、南行与离场名单逐人与车上人员核对',!wrong.length,wrong[0]?.step??36000,wrong[0]??{events:3});
  const copy=structuredClone(t.log),exit=copy.find(e=>e.what==='southExit');
  exit.who[exit.who.indexOf('driver')]='patient';
  inject('double-patient','manifest',manifestErrors(copy,actors),{source:'离场人数不变，同一伤员挤占司机名额',exit});
  for(const [id,key] of [['north24','northSeat'],['patient','loadedDoor']]){
    const seat=t.log.filter(e=>e.what===key),exit=t.log.filter(e=>e.what==='southExit');
    const moves=actors.flatMap(f=>f.moves.filter(m=>m.id===id).map(m=>({...m,step:f.step})));
    const actual=actors.find(f=>f.step===seat[0]?.tick);
    check('passenger/'+id,(id==='north24'?'北坡伤员':'毯中伤员')+'只登车一次，离场名单与座位一致',
      seat.length===1&&seat[0].who===id&&exit.length===1&&exit[0].who.includes(id)&&moves.length===2&&
      moves[0].step===seat[0].tick&&moves[0].to==='mill24'&&moves[1].step===exit[0].tick&&moves[1].to==='exit'&&
      (id==='patient'?actual?.bed==='aboard'&&actual.door==='aboard':actual?.north==='seated'),
      seat[0]?.tick??36000,{seat,moves});
  }
  const pause=t.interruptions.find(c=>!c.paused||!c.still||!c.loaded||!c.same);
  check('pauses','搬运、扶伤、装车期间暂停和合法恢复不重算',!pause&&t.interruptions.length===3,pause?.step??36000,pause??t.interruptions);
  const heard=t.memory.filter(m=>m.lines.includes('隔着河风，听到了引擎声。'));
  check('sound','远处不记入交接，近处引擎声只提供听觉线索',t.story.length===1&&heard.length===1&&
    heard[0].speed>.1&&heard[0].distance<26&&Object.keys(t.known).length===1&&t.known.engine===heard[0].step,
    heard[0]?.step??36000,t.memory);
  const seen=[],proof=[];
  for(const o of observations){
    const front=o.name==='front',allowed=front&&o.distance<=35&&o.phase==='well';
    const fact={fact:'well',step:o.step};
    proof.push({...fact,source:o.name,allowed,observer:o.name});
    if(o.known.well||o.story.length)seen.push({...fact,step:o.known.well??o.step,observer:o.name});
    check('memory/'+o.name,({front:'正视井台',back:'同位置背向',far:'远处朝向'})[o.name]+' · 见闻与记忆对应',
      !o.blocked&&o.visible===allowed&&o.events.length===+front&&o.story.length===+front&&Object.keys(o.known).length===+front&&
      (front?o.known.well===o.step&&o.events[0].detail==='well'&&o.story[0].includes('井旁'):!o.known.well),o.step,o);
  }
  const novel=provenance(seen,proof);
  check('source','记忆由同一观察者先前或当步取得的事实支持',!novel.length,novel[0]?.step??14586,novel[0]??proof);
  inject('false-recall','unwitnessed',provenance([{observer:'back',fact:'well',step:14586}],proof),{source:'背向观察者获得前方目击记录'});
  const base={roll:1,water:1,ammo:4};
  for(const c of cases){
    const issues=balances(c.rows,base),r=c.rows;
    const bad=r.find(x=>!Number.isFinite(x.hp)||x.hp<0||x.hp>76||!Number.isFinite(x.energy)||x.energy<0||x.energy>100);
    check('quantity/'+c.id,'资源收支有据，弹药不变，血量与精力在范围内',!c.blocked&&!issues.length&&!bad,
      c.blocked?0:issues[0]?.step??bad?.step??r.at(-1).step,issues[0]??bad??{blocked:c.blocked,start:r[0],end:r.at(-1)});
    if(c.id==='gauze'){
      check('gauze','取消不耗药，净纱只在完成时扣一卷并额外恢复 5 点',
        r[1].gauze&&r[1].clean&&r[3].wrap>0&&!r[4].wrap&&r[4].clean&&r[5].wrap>0&&
        !r[6].clean&&r[6].bound&&r[6].hp===Math.min(76,r[5].hp+18)&&!r[7].wrap,r[6].step,r.slice(4));
      const extra=structuredClone(r.slice(0,7));extra.at(-1).values.roll--;
      inject('double-debit','balance/roll',balances(extra,base),{source:'同一次包扎额外扣一卷',before:r[5],after:extra.at(-1)});
    }else if(c.id==='flask'){
      check('flask','补水、喝水、读档与重复拾取无额外收益',c.loaded&&r[1].flask&&r[3].flask&&r[3].energy===r[2].energy&&
        r[2].energy===Math.min(100,r[1].energy+28)&&r[5].energy===Math.min(100,r[4].energy+28)&&r[6].energy===r[5].energy,r[3].step,r);
    }else if(c.id==='pressure'){
      check('pressure','按压止血不扣药，普通包扎恢复 13 点且读档不重复',c.loaded&&!r[1].bleed&&!r[1].bound&&
        !r[1].press&&r[2].bound&&r[2].hp===Math.min(76,r[1].hp+13)&&r[3].hp===r[2].hp,r[2].step,r);
    }else if(c.id==='risk'){
      check('risk','未处理致命出血允许死亡，终局不再推进',r[1].hp===0&&r[1].page==='dead'&&r[1].step===r[2].step,r[1].step,r);
    }
  }
  t.actors=actors;
  return {...raw,checks,calibration};
}
module.exports={run,analyze,transfers,manifestErrors};
