'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {parse,execute}=require('../core/play.cjs');
test('试玩手柄区分单击、点按、组合键和原地等待',()=>{
  assert.deepEqual(parse('CLICK 120 320;Z;shift+w 2800;wait 100'),[
    {x:120,y:320,ms:96},{keys:['KeyZ'],ms:80},{keys:['ShiftLeft','KeyW'],ms:2800},{keys:[],ms:100}
  ]);
});
test('无效按键、越界点击、无穷时长和超预算输入被拒绝',()=>{
  for(const s of ['','click -3 30','click 20 576','click 1024 300','keyx','alt+tab','w 0','w 6540','wait Infinity','w 6500;a 6500',';f'])assert.throws(()=>parse(s));
});
test('按原顺序长按并反序抬键，观察时不推进浏览器时钟',async()=>{
  const a=[],device={down:k=>a.push(['down',k]),up:k=>a.push(['up',k])};
  await execute({keyboard:device,mouse:device,clock:{runFor:ms=>a.push(ms)}},parse('rmb+w 180;wait 20;space'));
  assert.deepEqual(a,[['down',{button:'right'}],['down','KeyW'],180,['up','KeyW'],['up',{button:'right'}],20,['down','Space'],80,['up','Space']]);
});
