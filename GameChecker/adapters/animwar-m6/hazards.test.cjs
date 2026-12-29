'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {frozen,scripts,assess,summarize}=require('./hazards.cjs');
const plan=frozen(),jobs=scripts(plan);
const job=id=>jobs.find(j=>j.id===id);
const tape=spec=>spec.taps.flatMap(([t,k])=>[[t,k,true],[t,k,false]]);
const event=(tick,type,detail)=>({tick,type,detail});
const integers=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
const score=(answer)=>assess(plan,job(answer.id),answer).issues.map(i=>i.rule);
// Small, intentionally editable evidence records to regression-test the
// classifier only. The adapter always obtains its evidence from the game.
function bridge(at){
  const spec=job('bridge-wait-'+at);
  const initial={step:18650,seed:plan.seed,page:'',hold:false,layer:'timber',occupied:true,
    wait:0,near:true,phase:'open',closedAt:-1};
  const frames=[];
  for(const step of [...integers(18716,18724),...integers(18898,18902)]){
    const f={...initial,step,when:'before',phase:step>=18720?'warning':'open',
      warnAt:step>=18720?18720:-1,hitAt:step>=18900?18900:-1,wait:step>at&&step<18720?at+2700:0};
    frames.push(f);
    if(step===at)frames.push({...f,when:'after',wait:at<18720?at+2700:0});
  }
  const events=[event(18720,'bridgeWarn',18720)];
  if(at<18720)events.push(event(18720,'wakeBridge','timber'));
  events.push(event(18900,'bridgeHit',18900));
  return {id:spec.id,initial,inputs:tape(spec),ran:252,frames,events};
}
function box(at){
  const spec=job('box-search-'+at);
  const initial={step:0,seed:plan.seed,page:'',hold:false,flask:false,water:1,...plan.box.pose};
  const frames=[];
  for(const step of [0,21,at,...integers(120,130),133]){
    const done=step>=at+52&&at+52<125;
    const f={...initial,step,when:'before',water:done?2:1,flask:done,lid:step>=21?1:0,
      task:step>at&&step<125&&!done?'partssearch':'',progress:(step-at)/30,
      hp:step<125?52:29,guard:step>=99?'contact':'duty'};
    frames.push(f);
    if(step===at||!step)frames.push({...f,when:'after',task:step?'partssearch':'parts'});
  }
  const events=[event(0,'objectStart',{id:'parts'}),event(21,'objectEnd',{id:'parts'}),
    event(at,'objectStart',{id:'partssearch'}),event(99,'confirm','guard')];
  if(at+52<125)events.push(event(at+52,'take','flask'),event(at+52,'objectEnd',{id:'partssearch'}));
  events.push(event(125,'shot',{who:'guard',hit:true}));
  if(at+52>=125)events.push(event(125,'interruptedObject','partssearch'));
  events.push(event(125,'hurt',{from:'guard',hp:29}));
  return {id:spec.id,initial,inputs:tape(spec),ran:133,frames,events,
    access:{blocked:false,action:'parts',reason:''}};
}
test('高风险时序 · 预警前唤醒和预警后拒绝等候都成立，丢失唤醒或提前落板报警',()=>{
  assert.deepEqual(score(bridge(18719)),[]);
  assert.deepEqual(score(bridge(18720)),[]);
  const r=bridge(18719);
  r.events.splice(1,1);
  r.frames.at(-1).closedAt=18902;
  assert.deepEqual(score(r),['wake','support']);
  r.frames.pop();
  assert.throws(()=>score(r),/采样不完整/);
});
test('高风险时序 · 受击前已完成的搜索保留水壶，同帧和前一帧受击不得提前入账',()=>{
  for(const at of [72,73,74])assert.deepEqual(score(box(at)),[]);
  const r=box(74);
  r.events.push(event(126,'take','flask'));
  r.frames.at(-1).water++;
  assert.deepEqual(score(r),['settlement','inventory']);
  const missing=box(73);
  missing.events=missing.events.filter(e=>e.type!=='shot');
  assert.ok(score(missing).includes('hit'));
  missing.inputs.pop();
  assert.throws(()=>score(missing),/按键或时刻/);
});
test('高风险时序 · 保留样本独立，偶发重复保留次数、首例与最严重样本',()=>{
  assert.equal(new Set(jobs.map(j=>j.id)).size,21);
  assert.deepEqual(jobs.filter(j=>j.stage==='held').map(j=>j.at),[18722,18722,18722,78]);
  const e=step=>({step,rule:'inventory',severity:step===128?4:2});
  const [g]=summarize([{issues:[e(126),e(128)]},{issues:[]},{issues:[e(125)]}]);
  assert.deepEqual([g.count,g.contexts,g.first.step,g.worst.step],[3,[1,3],125,128]);
});
