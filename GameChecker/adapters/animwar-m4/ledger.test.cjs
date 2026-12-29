'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {transfers,manifestErrors}=require('./ledger.cjs');
const {ownership}=require('../../core/ledger.cjs');

test('搬运中落地再捡起合法，交接不能遗漏快照或出现无效袋号',()=>{
  const moves=[['take','mill24','oak'],['drop','oak','ground'],['take','ground','oak'],['received','oak','pass24']];
  const log=moves.map(([what,from,to],i)=>({tick:i+1,what,from,to,bag:1,loaded:0,delivered:+(i===3)}));
  const freight=log.map((e,i)=>({step:e.tick,entries:i+1,route:true,pack:e.delivered?null:1,
    counts:{mill24:0,[e.to]:1},delivered:e.delivered}));
  const flow=transfers({log,freight});
  assert.equal(flow.issue,undefined);
  assert.deepEqual(ownership([{id:1,owner:'mill24'}],flow.frames),[]);
  assert.equal(transfers({log:[...log,{...log[0],tick:8}],freight}).issue.step,8);
  for(const delta of [{bag:0},{tick:9},{loaded:2},{delivered:7}]){
    const broken=[{...log[0],...delta},...log.slice(1)];
    assert.equal(transfers({log:broken,freight}).issue.step,1);
  }
});
test('交接表拒绝乘员数不变的身份替换和重复离场',()=>{
  const who=['north24','driver'];
  const log=['return','south','southExit'].map((what,i)=>({what,tick:i+1,who}));
  const people=[{step:1,claims:who.map(id=>({id,owner:'mill24'}))},
    {step:3,moves:who.map(id=>({id,from:'mill24',to:'exit'}))}];
  assert.deepEqual(manifestErrors(log,people),[]);
  for(const names of [['driver','driver'],['patient','driver']]){
    const broken=[...log.slice(0,2),{...log[2],who:names}];
    assert.equal(manifestErrors(broken,people)[0].step,3);
  }
  assert.equal(manifestErrors([...log,log[2]],people)[0].key,'southExit');
});
