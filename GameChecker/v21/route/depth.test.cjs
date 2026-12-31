'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {classify}=require('./rules.cjs'),{depth}=require('./depth.cjs');
function sample(progress,panels,x=0){
 const s={kind:'route',intent:2,from:{x,z:5},direction:[1,0],radius:.5,progress,visible:null,slope:0,restricted:false,path:[0,0]};
 const geometry=add=>panels.forEach(([u,l,r])=>{
  const p=(y,z)=>[u+x,y,z+5];
  add({points:[p(0,l),p(0,r),p(2,r),p(0,l),p(2,r),p(2,l)]})
 });
 return {...s,...depth({geometry},[s],.5,2.1)[0]}
}
test('changing only rendered geometry changes the two-view verdict',()=>{
 const control=sample(1.2,[[1.72,-.4,.4]]);
 assert.ok(control.views.every(v=>v.coverage>.9&&Math.abs(v.gap)<.06));
 assert.equal(classify(control).flag,false);
 assert.equal(classify(sample(1.2,[[3.6,-.4,.4]])).flag,true)
});
test('opposing jambs form a narrow opening only at coincident depth',()=>{
 const gap=sample(2,[[1,-.8,-.4],[1,.4,.8]]);
 assert.ok(Math.abs(gap.clearance-.8)<.001);
 assert.deepEqual(classify(gap).rules,['route.narrow']);
 assert.equal(sample(2,[[1,-.8,-.4],[1.45,.4,.8]]).clearance,null)
});
test('camera depth is translation invariant and detects a crossed centre',()=>{
 const panels=[[1.12,-.26,.26]];
 const a=sample(2,panels),b=sample(2,panels,500);
 assert.deepEqual(a.views,b.views);assert.deepEqual(classify(a).rules,['route.penetration'])
});
test('two sampled steps are not a reproducible hard stop',()=>{
 const a=sample(1.8095,[[4,-.4,.4]]);
 assert.equal(classify(a).flag,false)
});
