'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {distribution,hotspots,groupFrames}=require('../core/timing.cjs');

test('首帧、等于门限的帧、分位数与长帧占用均保留',()=>{
  const source=[120,16,16,80,40,20];
  const d=distribution(source);
  assert.deepEqual(d.first,{index:0,atMs:0,ms:120});
  assert.deepEqual(d.buckets,[2,1,1,2]);
  assert.deepEqual([d.n,d.count,d.aboveMs,d.p50,d.p95,d.p99,d.max],[6,2,200,20,120,120,120]);
  assert.equal(d.fps,20.55);
  assert.equal(distribution([6,18,12,90]).first.atMs,36);
  assert.equal(distribution([16,17]).first,null);
  assert.equal(source[0],120);
  for(const a of [[],[-1],[Infinity],[NaN],[0]])assert.throws(()=>distribution(a));
});
test('长短片段合并时逐帧重算分位数',()=>{
  const rows=[{name:'A',frames:[180]},{name:'B',frames:[25]},{name:'A',frames:Array(100).fill(10)}];
  const [a,b]=groupFrames(rows,r=>r.name);
  assert.deepEqual([a.p95,a.p99,a.max,a.n,b.n],[10,10,180,101,1]);
});
test('CPU 样本按绝对时钟重排，保留归属与总时间，拒绝无源数据',()=>{
  const nodes=['a','b','c'].map((functionName,id)=>({id,callFrame:{functionName,lineNumber:1,columnNumber:0}}));
  const p={nodes,samples:[0,1,2],timeDeltas:[1200,-200,800]};
  const hot=hotspots(p);
  assert.deepEqual([hot.outOfOrder,hot.totalMs,hot.activeMs],[1,1.8,1.8]);
  assert.deepEqual(hot.top.map(h=>[h.name,h.ms]),[['b',1],['c',.6],['a',.2]]);
  assert.throws(()=>hotspots({...p,timeDeltas:[-10,50,500]}));
  assert.throws(()=>hotspots({...p,samples:[0,8,1]}));
  assert.throws(()=>hotspots({...p,timeDeltas:[100,NaN,500]}));
});
test('CPU 热点合并同一函数的多次采样，排除空闲时间',()=>{
  const nodes=['(idle)','render','sim','render'].map((functionName,id)=>({id,callFrame:{functionName,lineNumber:4,columnNumber:1}}));
  const p={nodes,samples:[0,1,2,3],timeDeltas:[9000,500,1000,1500]};
  const h=hotspots(p);
  assert.equal(h.activeMs,3);
  assert.deepEqual(h.top[0],{name:'render',line:5,ms:2,samples:2,share:66.67});
  assert.throws(()=>hotspots({...p,samples:[1]}));
  nodes[1].callFrame.scriptId='one';
  nodes[3].callFrame.scriptId='two';
  assert.equal(hotspots(p).top.filter(h=>h.name==='render').length,2);
});
