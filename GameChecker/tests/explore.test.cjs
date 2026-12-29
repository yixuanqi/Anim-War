'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {random,pairs,covering,newGraph,compare}=require('../core/explore.cjs');
test('配对只统计合法组合，数字与字符串不混同',()=>{
  const factors={a:[1,'1'],b:['x','z'],c:[1,2,3]};
  const legal=p=>p.b!=='z'||p.c!==2;
  const a=covering(factors,27,legal);
  assert.equal(a.legal,10);
  assert.equal(a.total,4+6+5);
  assert.ok(a.rows.every(legal));
  assert.equal(new Set(a.rows.flatMap(pairs)).size,a.total);
  assert.deepEqual(a,covering(factors,27,legal));
  assert.throws(()=>covering(factors,27,()=>false));
  assert.throws(()=>random(0));
});
test('新状态、丢失的边和反向通路各自保留，不跨局连边',()=>{
  const a=newGraph(),b=newGraph();
  const data={states:['a','a','b'],edges:['a-b'],paths:['1-2'],orders:[]};
  assert.deepEqual(a.add(data),{states:2,edges:1,paths:1,orders:0});
  assert.equal(a.add(data).edges,0);
  b.add({states:['b','c'],edges:['c-b'],paths:['2-1'],orders:['e']});
  const c=compare(a.snapshot(),b.snapshot());
  assert.deepEqual(c.states,{fixed:2,search:2,common:1,extra:['c'],lost:['a']});
  assert.deepEqual(c.edges.lost,['a-b']);
  assert.deepEqual(c.paths.extra,['2-1']);
});
