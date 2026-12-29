'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {ownership,balances,provenance}=require('../core/ledger.cjs');

test('分步领取与消费，拒绝负数、来源重复和时钟倒退',()=>{
  const initial={coin:1};
  const rows=[{step:1,source:'find',once:'chest',values:{coin:2},delta:{coin:1}},
    {step:2,source:'pay',values:{coin:0},delta:{coin:-2}}];
  assert.deepEqual(balances(rows,initial),[]);
  const replay=[...rows,{...rows[0],values:{coin:1}}];
  assert.deepEqual(balances(replay,initial).map(e=>e.id),['order','duplicate']);
  assert.equal(balances([{...rows[1],values:{coin:-1}}],initial)[0].id,'balance/coin');
  assert.throws(()=>balances([...rows,{...rows[0],delta:{unknown:1}}],initial));
});
test('物件来源、领取人和事件身份独立校验',()=>{
  const initial=[{id:'tool',owner:'counter'}];
  const change={step:5,moves:[{id:'tool',from:'counter',to:'hero',event:'accept'}],
    claims:[{id:'tool',owner:'hero'}],counts:{counter:0,hero:1}};
  assert.deepEqual(ownership(initial,[change]),[]);
  assert.deepEqual(ownership(initial,[change,change]).map(e=>e.id),['duplicate','source']);
  const duplicate={...change,claims:[...change.claims,...initial]};
  assert.deepEqual(ownership(initial,[duplicate]).map(e=>e.id),['multiple','owner']);
  assert.equal(ownership(initial,[{...change,claims:[]}])[0].id,'missing');
  assert.equal(ownership(initial,[{...change,counts:{hero:2}}])[0].id,'count');
  assert.throws(()=>ownership([...initial,...initial],[change]));
});
test('人物记忆不能借用另一人的事实、未来消息或被阻挡的视线',()=>{
  const recall={fact:'storm',observer:'traveller',step:25};
  const evidence={...recall,allowed:true,source:'lookout'};
  assert.deepEqual(provenance([recall],[evidence]),[]);
  for(const delta of [{observer:'other'},{step:26},{allowed:false},{fact:'rain'},{source:''}]){
    assert.equal(provenance([recall],[{...evidence,...delta}])[0].id,'unwitnessed');
  }
});
