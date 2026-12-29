'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {visibility,visibleFruit,slashVisible}=require('./visual.cjs');

test('落果要求可辨面积和暖色，黑果、严重遮挡与不可见目标均不通过',()=>{
  const base={total:430,visible:405,warm:365,dark:14};
  assert.ok(visibleFruit(base));
  assert.ok(!visibleFruit({...base,warm:0,dark:405}));
  assert.ok(!visibleFruit({...base,visible:80,warm:80}));
  assert.ok(!visibleFruit({total:0,visible:0,warm:0,dark:0}));
});

test('准星颜色与斜线方向同时成立才表示枪口受阻',()=>{
  const sight={orange:160,slash:56,reverse:12};
  assert.ok(slashVisible(sight));
  assert.ok(!slashVisible({...sight,orange:12}));
  assert.ok(!slashVisible({...sight,reverse:54}));
  assert.ok(!slashVisible({...sight,slash:14}));
});

test('提示检查区分出界、无可见字形、局部遮字和轻微混色',()=>{
  const size={width:320,height:640};
  const txt={area:120,power:30000,chars:[10000,10000,10000]};
  const row={box:[120,300,200,330],letters:['桥','在','晃'].map((char,i)=>({
    char,box:[130+20*i,304,150+20*i,326]})),ink:{reference:txt,actual:txt}};
  assert.ok(visibility(row,size).ok);
  assert.ok(visibility(row,size,{...txt,power:28500}).ok);
  assert.ok(!visibility(row,size,{...txt,power:13500}).ok);
  assert.ok(!visibility(row,size,{power:0,area:0,chars:[0,0,0]}).ok);
  const clipped=structuredClone(row);
  clipped.letters[2].box[2]=321;
  assert.deepEqual(visibility(clipped,size).boundary,{ok:false,off:['晃']});
  const covered=visibility(row,size,{area:89,power:22400,chars:[10000,2400,10000]});
  assert.equal(covered.obscured,'在');
  assert.ok(!covered.ok);
});
