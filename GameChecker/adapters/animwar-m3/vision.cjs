'use strict';
const {opportunity,compare}=require('../../core/perception.cjs');

// This function is installed inside the game's isolated QA closure. It must not
// depend on any host module, nor leave the injected mutations active on exit.
function run(){
  const cases=[], observer='east24', buddy='check24', hz=30;
  const num=v=>Math.round(v*10000)/10000;
  const clear=[17,-68], wall=[34,-22.65], lane=[7,-68,Math.PI/2], stone=[34,-27.1,0];
  const fixtures=[
    {id:'east-open',title:'桥口 · 露天直视',world:true,p:[65.8,-23],n:95},
    {id:'east-wall',title:'桥口 · 石墙双线遮挡',world:true,p:[66.25,-21.25],n:140},
    {id:'east-loss',title:'桥口 · 躲到墙后，另一名警卫传话',world:true,p:[65.8,-23],n:155},
    {id:'east-crate',title:'桥口 · 货箱遮挡',world:true,p:[65,-30.6],n:125},
    {id:'east-partial',title:'桥口 · 露头，枪线被石墙挡住',world:true,p:[61,-21.5],n:145},
    {id:'open',title:'正面无遮挡 · 持续暴露',e:lane,p:clear,n:80},
    {id:'rear',title:'背向 · 目标在视野外',e:[7,-68,-Math.PI/2],p:clear,n:90},
    {id:'wall',title:'近处实墙 · 双线遮挡',e:stone,p:wall,n:90},
    {id:'ally',title:'目击后友军挡枪',e:lane,p:clear,n:65},
    {id:'sound',title:'隔墙听到脚步 · 仅搜索声源',e:stone,p:wall,n:45},
    {id:'report',title:'及时传令 · 搜索过去的坐标',relay:true,e:stone,p:wall,n:50},
    {id:'interrupted',title:'传话者倒下 · 消息中断',relay:true,e:stone,p:wall,n:50},
    {id:'expired',title:'超过传令期限 · 拒收',relay:true,e:stone,p:wall,n:110},
    {id:'blind',title:'注入 · 关闭正面感知',e:lane,p:clear,n:80,fault:'blind'},
    {id:'xray',title:'注入 · 隔墙视觉穿透',e:stone,p:wall,n:90,fault:'xray'},
    {id:'stale',title:'注入 · 过期消息仍触发追踪',relay:true,e:stone,p:wall,n:110,fault:'stale'}
  ];
  const saved={see:seeSX,relay:relaySX,mute:sxMute};
  const ray=(e,p)=>[true,false].map(high=>traceSX(eyeSX(e),targetSX(p,high)).id||'');
  const peer=(e,p)=>({id:e.id,x:num(e.x),z:num(e.z),yaw:num(e.yaw),mode:e.mode,heat:num(e.heat||0),blocked:ray(e,p)});
  for(const scene of fixtures){
    const {id,world,fault,relay}=scene;
    const d=freshSX(),p=d.player,e=d.units.find(v=>v.id===observer),b=d.units.find(v=>v.id===buddy);
    Object.assign(p,{x:scene.p[0],z:scene.p[1],yaw:.25,view:.25,stance:0,crouch:0,prone:0,layer:'land'});
    if(!world){
      Object.assign(e,{x:scene.e[0],z:scene.e[1],yaw:scene.e[2],job:'受控观察'});
      if(id==='ally')Object.assign(b,{x:12,z:-68});
      if(relay)Object.assign(b,{x:31,z:-27.1});
    }
    const late=id==='expired'||id==='stale';
    const msg=relay?{sent:0,at:.9,expire:3,x:30,z:-21}:null;
    if(relay)b.msg={...msg};
    const frames=[],replay=[],kind=fault?'injected':'current';
    let sender='';
    try{
      sxMute=true;
      beginSX(d);
      if(bodyBlockedSX(p,p.x,p.z)||blockSX(e.x,e.z,1.98,.345))throw Error('感知起点被占用 '+id);
      if(fault==='blind')seeSX=(unit,target)=>unit===e?0:saved.see(unit,target);
      if(fault==='xray')seeSX=(unit,target)=>unit===e?1:saved.see(unit,target);
      if(fault==='stale')relaySX=unit=>{
        if(unit===b&&unit.msg&&d.sec>unit.msg.expire)unit.msg.expire=d.sec+1;
        saved.relay(unit);
      };
      for(let step=1;step<=scene.n;step++){
        const start=sxLog.length;
        let input='';
        if(world){
          if(id==='east-loss'&&(step===48||step===69)){
            inputSX('KeyW',step===48);
            input=step===48?'W down':'W up';replay.push({step,input});
          }
          stepSX();
        }else{
          d.tick++;d.sec=d.tick/hz;d.time=940+d.tick/90;
          if(id==='sound'&&step===1){noiseSX(p,17,'step');input='noiseSX(step,17)'}
          if(id==='interrupted'&&step===20){b.hp=0;input='check24 hp=0'}
          // Pause only the sender's dispatch until after its actual deadline.
          if(relay&&(!late||step>=100))relaySX(b);
          senseSX(e,p,1/hz);
        }
        if(d.tick!==step)throw Error('世界提前停止 '+id+'@'+step);
        const log=sxLog.slice(start),reports=log.filter(v=>v.type==='report').map(v=>v.detail);
        const mine=type=>log.find(v=>v.type===type&&(v.detail===observer||v.detail?.who===observer));
        const fact=e.fact;
        if(fact?.why==='report')sender=reports.find(m=>m.to===observer)?.from||sender;
        else sender='';
        const blocked=ray(e,p),visible=blocked.filter(x=>!x).length;
        const aim=Math.atan2(p.x-e.x,p.z-e.z);
        const angle=Math.abs(vAngle(e.yaw-aim))*180/Math.PI;
        const gun=muzzleGuardSX(e),dest=targetSX(p,!!e.highShot);
        const cover=traceSX(gun,dest).id||'';
        const ally=d.units.find(v=>v!==e&&v.hp>0&&!v.gone&&!v.riding&&
          acrossSX(gun,dest,solidSX(v.x,floorAtSX(v)+1,v.z,.85,2,.85,'ally'))<1);
        const fire=!!mine('shot');
        const hold=fire?'已开火':!visible?'视线被挡':e.mode!=='contact'?'未确认':
          ally?'友军挡枪':cover?'枪线受阻':e.cool>0?'冷却或准备':'调整射角';
        const events=log.filter(v=>['confirm','notice','lost','shot','resume','hear','report','interrupted'].includes(v.type))
          .map(v=>v.type+':'+(v.type==='report'?v.detail.from+'→'+v.detail.to:v.detail?.who||v.detail));
        frames.push({
          step,input,x:num(p.x),z:num(p.z),ex:num(e.x),ez:num(e.z),yaw:num(e.yaw),distance:num(gapSX(e,p)),angle:num(angle),
          blocked,visible,active:idleAbleSX(e),mode:e.mode,job:e.job,heat:num(e.heat||0),sxTime:num(d.time),source:fact?.why||'',
          age:fact?num(d.sec-fact.at):null,ttl:fact?num(fact.until-d.sec):null,fx:fact?num(fact.x):null,fz:fact?num(fact.z):null,
          noise:mine('hear')?.detail?.what||'',fire,hold,cover,ally:ally?.id||'',cool:num(e.cool||0),
          events,reports,sender,msgTTL:msg?num(msg.expire-d.sec):null,
          ...(id==='east-loss'?{peer:peer(b,p)}:{})
        });
      }
      cases.push({id,title:scene.title,kind,observer,role:e.role,scenario:world?'整局更新 · 指定起点':'受控单兵感知',
        fixture:scene,seed:38293,inputs:replay,report:msg,frames});
    }finally{
      seeSX=saved.see;relaySX=saved.relay;sxMute=saved.mute;
    }
  }
  return {cases,hz};
}

const signatures={blind:['sight/recognise'],xray:['sight/wall'],stale:['relay/stale']};
function analyze(raw){
  if(raw.hz!==30||raw.cases?.length!==16||new Set(raw.cases.map(c=>c.id)).size!==16)
    throw Error('感知场景清单或时钟不符');
  return {hz:raw.hz,cases:raw.cases.map(evaluate)};
}
function evaluate(c){
  const {id,frames:f,observer:who}=c;
  const {at,forbid,checks}=compare(f);
  const end=f.length, last=f.at(-1);
  if(c.fixture.n!==end||f.some(r=>![r.x,r.z,r.ex,r.ez,r.distance,r.yaw,r.angle,r.heat,r.sxTime].every(Number.isFinite)
      ||r.blocked?.length!==2||r.visible!==r.blocked.filter(x=>!x).length))throw Error('观测不完整 '+id);
  const event=(r,type,actor=who)=>r.events.includes(type+':'+actor);
  const contact=r=>event(r,'confirm');
  const confirmed=f.find(contact),shot=f.find(r=>r.fire);
  const sight=r=>contact(r)||event(r,'notice')||r.mode==='contact'||r.fire||
    r.source==='glimpse'||r.source==='see'||r.heat>0;
  const requireFixture=(ok,name)=>{if(!ok)throw Error(id+' 无法验证场景前提 · '+name)};
  const front=r=>c.role==='guard'&&r.active&&r.angle<60&&r.distance<=16;
  if(['open','east-open','blind','ally','east-partial','east-loss'].includes(id)){
    const partial=id==='east-partial';
    const observed=opportunity(f,{eligible:r=>front(r)&&r.visible>=(partial?1:2),
      recognised:contact,budget:partial?82:id==='east-loss'?35:60});
    at('sight/recognise',observed.ok?observed.seen:observed.due,observed.ok,'正面足时暴露应形成直接目击',observed);
    if(['open','east-open','east-partial'].includes(id)){
      at('sight/shot',shot?.step||end,!!confirmed&&!!shot&&shot.step>confirmed.step&&shot.visible>0,
        '无遮挡后应先确认再开枪',{confirm:confirmed?.step,shot:shot?.step});
    }
    if(partial){
      const held=f.find(r=>r.visible===1&&r.mode==='contact'&&r.cover==='stone');
      requireFixture(held,'需有仅露头且枪线受阻的阶段');
      at('sight/partial',held.step,!held.fire&&!!shot&&shot.step>held.step,'露头可见，枪线未通时应暂缓射击',
        {hold:held.step,hit:held.cover,shot:shot?.step});
    }
    if(id==='ally'){
      const ready=f.filter(r=>r.mode==='contact'&&r.ally&&r.cool===0);
      requireFixture(ready.length>=3,'友军必须挡住可发射的枪线');
      forbid('sight/ally',r=>r.fire,'友军挡枪期间禁止开火');
    }
    if(id==='east-loss'){
      const blocked=f.find(r=>r.visible===0), lost=f.find(r=>event(r,'lost'));
      requireFixture(blocked&&blocked.step>48&&f.slice(blocked.step-1).every(r=>!r.visible),'目标跑入连续遮挡');
      const prev=f[blocked.step-2];
      at('sight/lost',lost?.step||end,!!lost&&lost.step>=blocked.step&&lost.step-blocked.step<=15&&lost.mode==='search',
        '丢失直接目击后转为搜索',{blocked:blocked.step,lost:lost?.step,lastSeen:[prev.x,prev.z]});
      forbid('sight/ghost',r=>!r.visible&&(contact(r)||r.fire||(r.source==='see'&&(r.fx!==prev.x||r.fz!==prev.z))),
        '墙后不得用玩家实时坐标刷新目击记忆或射击');
      const again=f.find(r=>event(r,'confirm','check24')), incoming=f.find(r=>r.reports.some(m=>m.to===who&&m.from==='check24'));
      const outgoing=f.find(r=>r.reports.some(m=>m.from===who&&m.to==='check24'));
      const same=(m,x,z)=>m&&Math.hypot(m.x-x,m.z-z)<.001;
      at('relay/snapshot',outgoing?.step||end,!!(confirmed&&outgoing&&same(outgoing.reports.find(m=>m.from===who),confirmed.x,confirmed.z)),
        '发出的报告保留确认时坐标',{confirm:confirmed?.step,report:outgoing?.reports});
      at('relay/peer',incoming?.step||end,!!(again&&incoming&&again.step<incoming.step&&again.peer.blocked.includes('')&&
        incoming.source==='report'&&incoming.mode==='search'&&incoming.visible===0&&same({x:incoming.fx,z:incoming.fz},again.x,again.z)&&
        same(incoming.reports.find(m=>m.to===who),incoming.fx,incoming.fz)),
        '另一名警卫独立确认后传话，墙后只更新搜索点',{peerConfirm:again?.step,report:incoming?.reports});
    }
  }else if(id==='rear'){
    requireFixture(f.every(r=>r.angle>150&&r.visible===2),'确为背向且无遮挡');
    forbid('sight/rear',sight,'背向且无声应保持未发现');
  }else if(['wall','xray','sound','east-wall','east-crate'].includes(id)){
    const expected=id==='east-crate'?'crate':'stone';
    requireFixture(f.some(front)&&f.every(r=>r.blocked.every(b=>b===expected)),'头胸两条视线均应被指定障碍阻断');
    forbid('sight/wall',sight,'实墙或货箱双线遮挡，禁止直接目击');
    if(id==='sound'){
      const heard=f.find(r=>r.noise==='step');
      at('sight/hearing',heard?.step||end,!!heard&&heard.source==='hear'&&heard.mode==='search'&&
        heard.fx===33&&heard.fz===-24,'脚步只能提供粗略声源和搜索意图',{heard:heard?.step,point:[heard?.fx,heard?.fz]});
    }
  }else if(c.fixture.relay){
    requireFixture(f.every(r=>!r.visible),'消息接收者与目标必须隔墙');
    const delivered=r=>r.reports.some(m=>m.to===who)||r.source==='report'||r.mode!=='duty';
    const first=f.find(delivered);
    if(id==='report'){
      at('relay/valid',first?.step||end,!!first&&first.step>=27&&first.msgTTL>0&&first.mode==='search'&&
        first.source==='report'&&first.fx===c.report.x&&first.fz===c.report.z,'有效传令应只提供历史坐标',{step:first?.step,source:last.source});
    }else if(id==='interrupted'){
      requireFixture(f.some(r=>event(r,'interrupted','check24')),'发送者已退出');
      forbid('relay/interrupted',delivered,'传令者倒下后不可继续发送');
    }else{
      requireFixture(['expired','stale'].includes(id)&&last.msgTTL<0,'发送期限已过');
      forbid('relay/stale',r=>r.msgTTL<0&&delivered(r),'消息过期后不得接收、搜索或跟踪');
    }
    forbid('relay/vision',sight,'听到报告不能替代直接目击');
  }else throw Error('未知感知场景 '+id);
  return {...c,checks,expected:signatures[id]||[]};
}
module.exports={run,analyze};
