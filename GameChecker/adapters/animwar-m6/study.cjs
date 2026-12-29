'use strict';
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {sha}=require('../../core/model.cjs');
const {newGraph,compare,pairs}=require('../../core/explore.cjs');
const {reduce,groupFindings}=require('../../core/reduce.cjs');
const {session}=require('./engine.cjs');
const {plan,matrix,hash,policy,holdout,allowed}=require('./policy.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const key=x=>JSON.stringify([x.rule,x.entity,x.cause]);
const fingerprint=raw=>sha(JSON.stringify(raw));
const sum=actions=>actions.reduce((n,a)=>n+a.frames,0);
const names={fixed:'固定路线',auto:'自动探索',holdout:'保留路线'};
const known=g=>plan.known.some(k=>JSON.stringify(k)===key(g));
const match=(target,r)=>r.hits.find(h=>key(h)===key(target)&&h.precondition===target.precondition);
function compact(raw){
  const {hits,frames,...data}=raw;
  return {...data,groups:groupFindings(hits),hitCount:hits.length};
}
function coverage(rows){
  const graph=newGraph(),signatures=new Map(),pairsSeen=new Set(),series=[],shots={};
  let rawHits=0,steps=0;
  for(const [index,{spec,result:r,atMs}] of rows.entries()){
    const gain=graph.add(r);
    assert.equal(r.end.tick,r.steps);
    assert.equal(r.initial.seed,plan.gameSeed);
    assert.equal(r.initial.storageKeys,0);
    assert.equal(r.initial.activated,false);
    assert.equal(r.initial.locked,false);
    assert.equal(r.initial.mouseMode,'free');
    assert.equal(r.initial.tick,0);
    assert.ok(r.steps>0&&r.steps<=sum(spec.actions));
    assert.equal(r.hitCount,r.groups.reduce((s,g)=>s+g.count,0));
    if(spec.phase!=='holdout'&&r.atBoundary?.pose===spec.pose&&r.atBoundary.gear===spec.gear&&
      r.atBoundary.step===sum(spec.actions.slice(0,spec.boundary))){
      for(const pair of pairs(Object.fromEntries(Object.keys(plan.factors).map(k=>[k,spec[k]]))))pairsSeen.add(pair);
    }
    for(const [,denied,actual,spent] of r.shotsTried){
      const s=shots[denied||'eligible']??={tries:0,events:0,spent:0};
      s.tries++;s.events+=actual;s.spent+=spent;
    }
    steps+=r.steps;
    for(const g of r.groups){
      const id=key(g);
      assert.ok(g.count>0&&key(g.first)===id&&key(g.worst)===id);
      if(!signatures.has(id))signatures.set(id,{rule:g.rule,entity:g.entity,cause:g.cause,known:known(g),
        first:{...g.first,index},worst:{...g.worst,index},count:0,episodes:0});
      const merged=signatures.get(id);
      merged.count+=g.count;merged.episodes++;rawHits+=g.count;
      if(g.worst.severity>merged.worst.severity)merged.worst={...g.worst,index};
    }
    if(Object.values(gain).some(Boolean))series.push({index,atMs,gain});
  }
  const snapshot=graph.snapshot();
  return {snapshot,counts:Object.fromEntries(Object.entries(snapshot).map(([k,v])=>[k,v.length])),
    groups:[...signatures.values()],steps,rawHits,episodes:rows.length,pairs:pairsSeen.size,series,shots,
    uniqueInputs:new Set(rows.map(r=>fingerprint([r.spec.location,r.spec.device,r.spec.actions]))).size};
}
// The clock includes generation, state feedback and transfer. An input that
// finishes after the common deadline is saved but never enters the comparison.
async function cohort(browser,root,version,kind,log,budget=plan.budgetMs){
  const s=await session(browser,root,version);
  try{
    const rows=[],graph=newGraph(),held=kind==='holdout',sources=held?holdout():null;
    const warm={location:'ditch',actions:[{op:'idle',frames:12}]};
    for(const device of ['keyboard','touch'])await s.run({...warm,device});
    const start=performance.now(),driver=held?null:policy(kind);
    let overrun=null;
    while(held?rows.length<sources.length:performance.now()-start<budget){
      const spec=held?sources[rows.length]:driver.draw();
      const result=compact(await s.run(spec)),gain=graph.add(result);
      if(!held)driver.accept(spec,gain);
      const atMs=performance.now()-start;
      const row={spec,result,atMs};
      if(!held&&atMs>budget){overrun=row;break}
      rows.push(row);
    }
    const elapsedMs=performance.now()-start;
    const stats=coverage(rows);
    log(version+' · '+names[kind]+' · '+rows.length+' 条 · '+stats.steps+' 步 · '+stats.groups.length+' 个异常签名');
    return {kind,budgetMs:held?null:budget,elapsedMs,rows,overrun,stats};
  }finally{await s.close()}
}
function representatives(arms){
  const targets=new Map();
  for(const {kind,rows,stats} of arms)for(const g of stats.groups){
    const id=key(g);
    if(!targets.has(id))targets.set(id,{id,target:g.first,source:kind,spec:rows[g.first.index].spec,seen:[]});
    const entry=targets.get(id);
    entry.seen.push(kind);
    // Preserve each arm's first and worst separately. Shrink the shortest
    // observed trigger with the original event precondition, never just any failure.
    for(const [index,r] of rows.entries()){
      const found=r.result.groups.find(c=>key(c)===id&&c.first.precondition===entry.target.precondition);
      if(found&&sum(r.spec.actions)<sum(entry.spec.actions)){
        Object.assign(entry,{source:kind,spec:r.spec,target:{...found.first,index}});
      }
    }
  }
  return [...targets.values()];
}
function minimalSpec(entry,actions){
  const {location,device,seed}=entry.spec;
  return {location,device,seed,actions};
}
async function shrink(browser,root,version,arms,log){
  const cases=representatives(arms);
  if(!cases.length)return [];
  const s=await session(browser,root,version);
  try{
    for(const e of cases){
      const {target}=e;
      const test=async actions=>!!match(target,await s.run(minimalSpec(e,actions)));
      e.original=await s.run(e.spec,true);
      if(match(target,e.original))e.reduction=await reduce(e.spec.actions,test,{limit:160});
      else e.reduction={actions:e.spec.actions,attempts:1,limited:true,trace:[],unstable:true};
      e.minimal=minimalSpec(e,e.reduction.actions);
      e.trials=[];
    }
  }finally{await s.close()}
  for(let i=0;i<3;i++){
    // Each signature's trial is the first case on an otherwise fresh page.
    for(const e of cases){
      const fresh=await session(browser,root,version);
      try{e.trials.push(await fresh.run(e.minimal,true))}
      finally{await fresh.close()}
    }
  }
  for(const e of cases){
    const successes=e.trials.filter(r=>match(e.target,r));
    e.reproduced=successes.length;
    e.stable=e.reproduced===3&&new Set(successes.map(r=>fingerprint(r))).size===1;
    log(version+' · '+e.id+' · '+sum(e.spec.actions)+' → '+sum(e.minimal.actions)+' 步 · '+e.reproduced+'/3');
  }
  return cases;
}
function validateCohort(arm){
  const {kind,rows,budgetMs,elapsedMs,overrun}=arm;
  assert.ok(rows.length&&Number.isFinite(elapsedMs));
  const held=kind==='holdout',driver=held?null:policy(kind),graph=newGraph();
  if(held){
    assert.deepEqual(rows.map(r=>r.spec),holdout());
    assert.equal(budgetMs,null);
    assert.equal(overrun,null);
  }else{
    assert.ok(elapsedMs>=plan.budgetMs&&budgetMs===plan.budgetMs);
    assert.ok(rows.length>=(kind==='fixed'?plan.fixed.length:matrix.rows.length));
    if(overrun)assert.ok(overrun.atMs>budgetMs&&overrun.atMs<=elapsedMs);
  }
  let previous=0;
  for(const r of [...rows,...(overrun?[overrun]:[])]){
    const {atMs,spec,result}=r;
    assert.ok(atMs>=previous&&(held||r===overrun||atMs<=budgetMs));
    previous=atMs;
    if(driver){
      assert.deepEqual(spec,driver.draw(),'种子、输入或反馈路径变化');
      driver.accept(spec,graph.add(result));
    }
    assert.ok(spec.actions.every(a=>[...allowed(spec.device),'pistol'].includes(a.op)&&Number.isInteger(a.frames)&&a.frames>0));
    assert.deepEqual(result.atBoundary,{step:sum(spec.actions.slice(0,spec.boundary)),pose:spec.pose,gear:spec.gear});
    let step=0;
    for(const [index,input] of result.inputs.entries()){
      const a=spec.actions[index];
      assert.deepEqual(input,[step,index,a.op,a.frames]);
      step+=a.frames;
    }
  }
  assert.deepEqual(arm.stats,coverage(rows));
  if(kind==='auto')assert.equal(coverage(rows.slice(0,matrix.rows.length)).pairs,matrix.total);
}
function replayEdits(original,reduction){
  const actions=structuredClone(original);
  let last=0;
  for(const edit of reduction.trace){
    assert.ok(edit.attempt>last&&edit.attempt<=reduction.attempts);
    last=edit.attempt;
    if(edit.op==='baseline')assert.equal(edit.count,actions.length);
    else if(edit.op==='delete')actions.splice(edit.index,edit.count);
    else{
      assert.equal(edit.op,'frames');
      assert.equal(actions[edit.index].frames,edit.from);
      assert.ok(edit.to>=1&&edit.to<edit.from);
      actions[edit.index].frames=edit.to;
    }
  }
  assert.deepEqual(actions,reduction.actions);
}
function analyze(raw){
  assert.equal(raw.planSha256,hash);assert.deepEqual(raw.plan,plan);
  assert.equal(raw.sha256,builds[raw.version][1]);
  assert.deepEqual(raw.arms.map(a=>a.kind),['fixed','auto','holdout']);
  raw.arms.forEach(validateCohort);
  const entries=representatives(raw.arms);
  assert.equal(entries.length,raw.replays.length);
  const checks=[],cases=[];
  function add(id,title,step,ok,expected,actual,detail){
    cases.push({id,title,step,ok,expected,actual});
    checks.push({id:'explore/'+id,step,ok,message:title+' · '+actual,detail});
  }
  for(const arm of raw.arms){
    const s=arm.stats;
    add(arm.kind,names[arm.kind]+'输入与状态记录',0,true,'输入可复算，游戏时钟连续推进',
      s.episodes+' 条，'+s.steps+' 步，'+s.counts.states+' 种状态，'+s.counts.paths+' 段移动通路',s.counts);
  }
  const [fixed,auto]=raw.arms;
  add('pairs','五个输入维度两两覆盖',0,auto.stats.pairs===matrix.total,'全部合法值对在预期状态触发',
    matrix.rows.length+' 组输入覆盖 '+auto.stats.pairs+'/'+matrix.total+' 个值对',{factors:plan.factors});
  for(const [i,e] of raw.replays.entries()){
    for(const [k,v] of Object.entries(entries[i]))assert.deepEqual(e[k],v);
    assert.equal(e.trials.length,3);
    replayEdits(e.spec.actions,e.reduction);
    assert.deepEqual(e.minimal,minimalSpec(e,e.reduction.actions));
    const successes=e.trials.filter(r=>match(e.target,r));
    assert.equal(e.reproduced,successes.length);
    assert.equal(e.stable,e.reproduced===3&&new Set(successes.map(r=>fingerprint(r))).size===1);
    for(const r of [e.original,...e.trials]){
      assert.deepEqual(r.initial,raw.arms.find(a=>a.kind===e.source).rows[e.target.index].result.initial);
      assert.equal(r.frames.length,r.steps+1);
      assert.ok(r.frames.every((f,j)=>f.tick===j&&f.step===j));
    }
    const hit=match(e.target,successes[0]||{hits:[]})||e.target;
    add('issue-'+(i+1),(known(e.target)?'既有问题':'待查问题')+' · '+e.target.entity,hit.step,false,
      '无 '+e.target.rule+' 异常',e.seen.map(k=>names[k]).join('、')+' · '+sum(e.minimal.actions)+' 步 · '+e.reproduced+'/3',
      {rule:e.id,origin:e.minimal.location,precondition:e.target.precondition,actions:e.minimal.actions,hit,stable:e.stable});
  }
  return {...raw,checks,cases,comparison:compare(fixed.stats.snapshot,auto.stats.snapshot)};
}
async function collect(browser,root,version,log=()=>{}){
  const arms=[];
  for(const kind of ['fixed','auto','holdout'])arms.push(await cohort(browser,root,version,kind,log));
  const replays=await shrink(browser,root,version,arms,log);
  return analyze({version,sha256:builds[version][1],browser:browser.version(),planSha256:hash,plan,arms,replays});
}
module.exports={collect,analyze,cohort,shrink,coverage,match,sum,names,known,validateCohort,replayEdits,fingerprint};
