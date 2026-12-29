'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {summarize,analyzeTabs}=require('./reload.cjs');
const pages=require('./pages.cjs');

test('同一时刻不同局和不完整的载荷不能冒充完整快照',()=>{
  const snapshots={A180:'{"tick":180,"run":"A"}',B180:'{"tick":180,"run":"B"}'};
  const original=['1',null,snapshots.B180,snapshots.A180];
  const first={checkpoints:snapshots,before:original,after:original,persisted:original};
  const second={opened:original,end:original,loaded:original[2],history:original[3]};
  const row=summarize({id:'case'},first,second);
  assert.equal(row.loaded,'B180');
  assert.equal(row.history,'A180');
  assert.equal(summarize({},first,{...second,loaded:'{"tick":180}'}).loaded,'未知记录');
  assert.throws(()=>summarize({},first,{...second,opened:[null,null,null,null]}),/额外写入/);
});

test('双页判据接受按序继续和保留较新进度，拒绝静默回退',()=>{
  const base=['1','A90','A270',null],newer=['0','A360','A270',null];
  const event=(tick,after=base)=>({tick,before:base,after});
  const tabs=[
    {id:'serial',events:[event(360,newer)],opened:newer,label:'继续 · 15:44',loaded:'A360'},
    {id:'stale',events:[event(180)],opened:base,label:'继续 · 15:43',loaded:'A270'},
    {id:'twice',events:[event(180),event(181)],opened:base,label:'继续 · 15:43',loaded:'A270'}
  ];
  assert.ok(analyzeTabs(tabs).checks.every(c=>c.ok));
  tabs[1].loaded='A180';
  assert.deepEqual(analyzeTabs(tabs).checks.map(c=>c.ok),[true,false,true]);
  tabs[2].events[1].before=newer;
  assert.throws(()=>analyzeTabs(tabs),/不连续/);
});

test('键鼠实测要求完整复验和正确页面，间歇覆盖也算失败',()=>{
  const frame=(a,b)=>({tick:a,head:'0',ticks:[a,b],same:true,pause:true,notice:'安全时自动记录'});
  const trace={responses:['v','v'],start:frame(12,null),shared:frame(12,12),newer:frame(66,12),
    older:frame(66,12),again:frame(66,12)};
  const raw={sha256:'v',traces:Array.from({length:3},()=>structuredClone(trace))};
  assert.ok(pages.analyze(raw).checks[0].ok);
  raw.traces[2].again=frame(36,24);
  assert.equal(pages.analyze(raw).checks[0].ok,false);
  assert.match(pages.analyze(raw).cases[0].actual,/1\/3/);
  raw.traces[1].responses[1]='other';
  assert.throws(()=>pages.analyze(raw),assert.AssertionError);
  raw.traces.pop();
  assert.throws(()=>pages.analyze(raw),/缺少/);
});
