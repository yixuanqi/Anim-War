'use strict';
// Two fixed races against the chapter clock. The bridge state comes from
// ordinary chapter inputs. Only the initial crate pose is positioned by QA.
const assert=require('node:assert/strict');
const {fileSha,read,sha}=require('../../core/model.cjs');
const {build,builds}=require('../animwar-m3/probe.cjs');
const file=require.resolve('./hazards-plan.json');
const digest='b71e3eb2edbb63dbf7181a1f64d34c630331b7f096fc505560b338791b559b5e';
function frozen(){
  assert.equal(fileSha(file),digest,'高风险路线或保留时刻被修改');
  return read(file);
}
function scripts(plan){
  const jobs=[];
  for(const scene of ['bridge','box']){
    const cfg=plan[scene];
    const add=(op,at,stage,taps)=>jobs.push({
      id:[scene,op,...(at==null?[]:[at])].join('-'),scene,op,at,stage,taps,end:cfg.end
    });
    const origin=plan.bridge.waitUntil.at(-1)+plan.bridge.walk;
    add('control',null,'control',scene==='box'?[[0,'KeyF']]:[]);
    for(const stage of ['training','held'])for(const at of cfg[stage]){
      if(scene==='box')add('search',at,stage,[[0,'KeyF'],[at,'KeyF']]);
      else for(const op of cfg.operations){
        const taps=op==='dive'?[[origin,'KeyZ'],[at,'KeyQ']]:[[at,op==='wait'?'KeyT':'KeyZ']];
        add(op,at,stage,taps);
      }
    }
  }
  return jobs.sort((a,b)=>Number(a.stage==='held')-Number(b.stage==='held'));
}

// Runs in the unmodified chapter simulation through its existing QA seam.
function observe({plan,jobs}){
  if(SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D'||location.origin!=='http://checker.invalid'||
      localStorage.length||SX_STEP!==1/30)throw Error('非空白正常章或步长改变');
  sxMute=true;
  const tap=key=>{inputSX(key);inputSX(key,false)};
  function advance(t){
    while(sx.tick<t&&!sxPage&&!sxHold)stepSX();
    if(sx.tick!==t)throw Error('路线中断 '+sx.tick+' / '+t);
  }
  const go=n=>{inputSX('KeyW');advance(sx.tick+n);inputSX('KeyW',false)};
  const player=()=>{
    const {x,z,hp,layer,stance,prone,dive,view,yaw,pitch}=sx.player;
    return {x,z,hp,layer,stance,prone,dive,view,yaw,pitch};
  };
  function compact(){
    return {step:sx.tick,seed:sx.seed,...player(),page:sxPage,wait:sxWait,hold:sxHold,
      near:nearBreach24(sx.player),occupied:occupiesBreach24(sx),phase:sx.river.phase,
      warnAt:sx.river.warnAt,hitAt:sx.river.hitAt,closedAt:sx.river.closedAt,
      water:sx.bag.water,flask:!!sx.bag.flask,lid:sx.m6.parts,task:m6Job?.id||'',
      progress:m6Job?.t??null,guard:sx.units[0].mode};
  }
  beginSX(freshSX());
  const prefix={initial:compact()};
  tap('KeyZ');advance(25);
  for(const [turn,steps] of plan.bridge.route){lookSX(turn,0);go(steps)}
  tap('KeyZ');advance(1302);lookSX(-2.187669,0);
  for(const tick of plan.bridge.waitUntil){
    while(sx.tick<tick){
      if(!sxWait)tap('KeyT');
      advance(Math.min(tick,sx.tick+30));
    }
    if(sxWait)tap('KeyT');
  }
  go(plan.bridge.walk);
  const checkpoint=structuredClone(sx);
  prefix.inputs=structuredClone(sxTape);
  prefix.checkpoint=compact();
  const answers=[];
  for(const spec of jobs){
    const bridge=spec.scene==='bridge',d=bridge?structuredClone(checkpoint):freshSX();
    if(!bridge)Object.assign(d.player,plan.box.pose);
    beginSX(d);
    const initial=compact(),frames=[];
    const access=bridge?null:{blocked:!!bodyBlockedSX(d.player,d.player.x,d.player.z,0,0),
      action:nearActionSX()?.[0]||'',reason:m6Access('parts')};
    let pos=0,ran=0;
    while(sx.tick<=spec.end){
      const t=sx.tick;
      const record=bridge?Math.abs(t-plan.bridge.warning)<=4||Math.abs(t-plan.bridge.hit)<=2:
        Math.abs(t-plan.box.hurt)<=5||t===21;
      if(record||t===spec.end||spec.taps[pos]?.[0]===t)frames.push({...compact(),when:'before'});
      if(spec.taps[pos]?.[0]===t){
        tap(spec.taps[pos++][1]);
        frames.push({...compact(),when:'after'});
      }
      if(t===spec.end||sxPage||sxHold)break;
      stepSX();
      if(sx.tick!==t+1)throw Error('世界时钟未按固定步推进');
      ran++;
    }
    answers.push({id:spec.id,initial,access,frames,inputs:structuredClone(sxTape),ran,
      events:structuredClone(sxLog.filter(e=>['bridgeWarn','bridgeHit','bridgeClosed','wakeBridge',
        'notice','confirm','shot','hurt','objectStart','objectEnd','interruptedObject','take'].includes(e.type)))});
  }
  return {prefix,answers};
}
async function trial(browser,source,plan,jobs){
  const seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';window.checkHazards='+observe.toString()+';');
  const url='http://checker.invalid/index.html',errors=[];
  const context=await browser.newContext({viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await context.route('**/*',route=>{
      if(route.request().isNavigationRequest()&&route.request().url()===url)
        return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push(route.request().url());
      return route.abort();
    });
    await page.goto(url);
    const data=await page.evaluate(args=>window.checkHazards(args),{plan,jobs});
    assert.deepEqual(errors,[]);
    return data;
  }finally{await context.close()}
}
const routeDigest='2d76ec71cd8958322fd8c3742687ec6639bb440ae1a6cd60e78f6b5d8fe2f44f';
const actions={control:'无后续输入',wait:'T 等候',dive:'Z 起身再按 Q 扑倒',rise:'Z 起身',search:'F 搜索行军箱'};
function expected(plan,spec){
  if(spec.scene==='bridge'){
    const wake=spec.op==='wait'&&spec.at<plan.bridge.warning;
    return (wake?'等待被预警唤醒一次':'无多余唤醒')+'，18720 预警，18900 受冲击，人在桥上时桥板保留';
  }
  if(spec.op==='control')return '只开箱，125 步警卫击中，不得物品';
  const due=spec.at+plan.box.searchSteps;
  return '预计 '+due+' 步完成，125 步警卫击中，'+
    (due<plan.box.hurt?'先取水一次，受击后保留':'先中断，不得物品');
}
function assess(plan,spec,answer){
  const {id,initial,access,frames,events,inputs,ran}=answer;
  const {at,op,scene,end,taps}=spec,bridge=scene==='bridge';
  const origin=bridge?plan.bridge.waitUntil.at(-1)+plan.bridge.walk:0;
  assert.equal(id,spec.id);
  assert.equal(initial.step,origin);
  assert.equal(initial.seed,plan.seed);
  assert.equal(initial.page,'');
  assert.equal(initial.hold,false);
  assert.equal(ran,end-origin,'采样游戏步数不足');
  assert.deepEqual(inputs,taps.flatMap(([t,key])=>[[t,key,true],[t,key,false]]),'记录的按键或时刻不一致');
  const observations=[];
  for(let t=origin;t<=end;t++){
    const input=taps.some(k=>k[0]===t);
    if(input||t===end||(bridge?Math.abs(t-plan.bridge.warning)<=4||Math.abs(t-plan.bridge.hit)<=2:
      Math.abs(t-plan.box.hurt)<=5||t===21))observations.push([t,'before']);
    if(input)observations.push([t,'after']);
  }
  assert.deepEqual(frames.map(f=>[f.step,f.when]),observations,'高风险窗口采样不完整');
  const before=t=>frames.find(f=>f.step===t&&f.when==='before');
  const after=t=>frames.find(f=>f.step===t&&f.when==='after');
  const all=(kind,pred=()=>true)=>events.filter(e=>e.type===kind&&pred(e.detail));
  const once=(list,t)=>list.length===1&&list[0].tick===t;
  const issues=[];
  const requireAt=(ok,step,rule,message,severity=1)=>{
    if(!ok)issues.push({step,rule,message,severity});
  };
  for(const f of frames)requireAt(!f.page&&!f.hold,f.step,'lock','时钟意外停止');
  let actual;
  if(bridge){
    const {warning,hit}=plan.bridge;
    assert.ok(initial.layer==='timber'&&initial.occupied&&initial.phase==='open'&&!initial.wait&&initial.near);
    const wake=op==='wait'&&at<warning;
    const warns=all('bridgeWarn'),hits=all('bridgeHit'),wakes=all('wakeBridge');
    if(op==='wait')requireAt(!!after(at).wait===wake,at,'wait-start','等候与预警时序不符');
    if(op==='rise')requireAt(before(at).stance===2&&after(at).stance===0,at,'rise','起身未生效');
    if(op==='dive')requireAt(before(at).stance===0&&!before(at).dive&&after(at).dive>0&&
      after(at).stance===2,at,'dive','扑倒未生效');
    requireAt(once(warns,warning),warning,'warn','预警缺失、重复或时刻错误');
    requireAt(once(hits,hit),hit,'impact','冲击缺失、重复或时刻错误');
    requireAt(wake?once(wakes,warning)&&wakes[0].detail==='timber'&&events.indexOf(warns[0])<events.indexOf(wakes[0]):
      wakes.length===0,warning,'wake','预警唤醒与实际等待不符');
    for(const f of frames){
      const t=f.step;
      requireAt(f.phase===(t<warning?'open':'warning')&&f.warnAt===(t<warning?-1:warning)&&
        f.hitAt===(t<hit?-1:hit),t,'clock','桥面事件与章节时钟不一致');
      if(t>=warning)requireAt(!f.wait,t,'wait-leak','预警后仍等候');
      requireAt(f.layer==='timber'&&f.occupied&&f.closedAt===-1,t,'support','玩家占用时桥面放行或丢失',2);
    }
    const closed=all('bridgeClosed');
    requireAt(!closed.length,closed[0]?.tick??hit,'support','桥面占用时已落板',2);
    actual='预警 '+warns.length+' 次，唤醒 '+wakes.length+' 次，冲击 '+hits.length+' 次，落板 '+closed.length+' 次';
  }else{
    const {pose,searchSteps,hurt}=plan.box;
    assert.deepEqual(access,{blocked:false,action:'parts',reason:''});
    assert.ok(Object.entries(pose).every(([k,v])=>initial[k]===v)&&!initial.flask&&initial.water===1);
    const job=id=>d=>d?.id===id&&!d.npc;
    const shot=all('shot',d=>d.who==='guard'&&d.hit),hurtEvents=all('hurt',d=>d.from==='guard');
    const detect=all('confirm',d=>d==='guard');
    const starts=all('objectStart',job('partssearch')),ends=all('objectEnd',job('partssearch'));
    const took=all('take',d=>d==='flask'),cancel=all('interruptedObject',d=>d==='partssearch');
    const isSearch=op==='search',due=isSearch?at+searchSteps:null,complete=isSearch&&due<hurt;
    const frame=before(hurt);
    requireAt(once(all('objectStart',job('parts')),0)&&once(all('objectEnd',job('parts')),21)&&
      before(21).lid===1,21,'lid','开箱失败或重复');
    requireAt(once(shot,hurt)&&once(hurtEvents,hurt)&&detect.some(e=>e.tick<hurt)&&
      events.indexOf(shot[0])<events.indexOf(hurtEvents[0])&&frame.guard==='contact'&&
      before(hurt-1).hp>frame.hp&&hurtEvents[0]?.detail.hp===frame.hp,hurt,'hit','警卫发现、开火、受击链未命中');
    if(isSearch){
      requireAt(once(starts,at)&&after(at).task==='partssearch',at,'start','搜索未正常开始');
      const pre=before(Math.min(due,hurt)-1);
      requireAt(pre.task==='partssearch'&&Math.abs(pre.progress-(pre.step-at)/30)<1e-6,
        pre.step,'progress','受击或完成前一帧搜索进度错误');
    }
    requireAt(complete?once(ends,due)&&once(took,due)&&events.indexOf(took[0])<events.indexOf(ends[0]):
      !took.length&&!ends.length,complete?due:hurt,'settlement','结算或物品领取次数错误',2);
    requireAt(isSearch&&!complete?once(cancel,hurt)&&events.indexOf(shot[0])<events.indexOf(cancel[0])&&
      events.indexOf(cancel[0])<events.indexOf(hurtEvents[0]):!cancel.length,hurt,'cancel','受击与动作中断顺序异常');
    for(const f of frames){
      const got=complete&&f.step>=due;
      requireAt(f.water===initial.water+Number(got)&&f.flask===got,f.step,'inventory','水壶归属与水量不符',
        1+Math.abs(f.water-initial.water-Number(got)));
      if(f.step>=hurt)requireAt(!f.task&&f.lid===1,f.step,'stale-job','受击后搜索未终止或箱盖回退');
    }
    actual='受击 '+(hurtEvents[0]?.tick??'无')+'，中断 '+cancel.length+' 次，取水 '+took.length+' 次，余水 '+frames.at(-1).water;
  }
  return {actual,issues:issues.sort((a,b)=>a.step-b.step)};
}
function summarize(sets){
  const groups=new Map();
  for(const [i,{issues}] of sets.entries())for(const e of issues){
    const evidence={context:i+1,...e};
    const group=groups.get(e.rule)??{rule:e.rule,count:0,contexts:[],first:evidence,worst:evidence};
    group.count++;
    if(!group.contexts.includes(i+1))group.contexts.push(i+1);
    if(e.step<group.first.step)group.first=evidence;
    if(e.severity>group.worst.severity)group.worst=evidence;
    groups.set(e.rule,group);
  }
  return [...groups.values()];
}
function analyze(raw){
  const {version,sha256,plan,trials,jobs}=raw;
  assert.equal(sha256,builds[version][1]);
  assert.deepEqual(plan,frozen());
  assert.equal(raw.planSha256,digest);
  assert.deepEqual(jobs,scripts(plan));
  assert.equal(trials.length,3);
  for(const {prefix,answers} of trials){
    assert.equal(prefix.initial.step,0);
    assert.equal(prefix.initial.seed,plan.seed);
    assert.equal(sha(JSON.stringify(prefix.inputs)),routeDigest);
    assert.deepEqual(answers.map(r=>r.id),jobs.map(j=>j.id));
    for(const [i,job] of jobs.entries())if(job.scene==='bridge'){
      assert.deepEqual(answers[i].initial,prefix.checkpoint,'桥面分支与正常章起点不一致');
    }
  }
  const checks=[],cases=[],repro=[];
  for(const [i,job] of jobs.entries()){
    const sets=trials.map(t=>assess(plan,job,t.answers[i]));
    const issues=summarize(sets);
    const first=issues.slice().sort((a,b)=>a.first.step-b.first.step)[0]?.first;
    const step=first?.step??job.at??(job.scene==='bridge'?plan.bridge.warning:plan.box.hurt);
    const n=sets.filter(s=>s.issues.length).length;
    const title=(job.scene==='bridge'?'桥面':'定向箱位')+' · '+actions[job.op]+(job.at?' '+job.at:'')+
      (job.stage==='held'?'（保留时刻）':'');
    const id='hazard/'+job.id,ok=!n,expect=expected(plan,job);
    const actual=first?first.message+' · 异常 '+n+'/3':sets[0].actual+' · 3/3';
    const context=first?.context??1,source=trials[context-1].answers[i];
    checks.push({id,step,ok,message:title+' · '+actual,
      detail:{expected:expect,actual,stage:job.stage,failed:n,attempted:3,issues,inputs:source.inputs,events:source.events}});
    cases.push({id,title,step,expected:expect,actual,ok});
    if(!ok)repro.push({id,context,step,issues,inputs:source.inputs,initial:source.initial,
      origin:plan[job.scene].origin,deterministic:issues.some(g=>g.contexts.length===3)});
  }
  const count=key=>jobs.filter(job=>job.stage===key).length;
  return {...raw,checks,cases,repro,coverage:{control:count('control'),training:count('training'),
    held:count('held'),contexts:trials.length,executions:jobs.length*trials.length}};
}
async function collect(browser,root,version,log=()=>{}){
  const plan=frozen(),jobs=scripts(plan),trials=[];
  const {source,sha256}=build(root,version);
  for(let i=1;i<=3;i++){
    log(version+' · 桥面预警与行军箱受击时序 · 新上下文 '+i+'/3');
    trials.push(await trial(browser,source,plan,jobs));
  }
  return analyze({version,sha256,browser:browser.version(),planSha256:digest,plan,jobs,trials});
}
module.exports={collect,analyze,scripts,frozen,assess,summarize};
