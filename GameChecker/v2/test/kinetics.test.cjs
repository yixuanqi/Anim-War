'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {classify}=require('../kinetics/score.cjs');
const segment=(mode='walk',extra=()=>({}))=>({kind:'motion',mode,height:1.5,dt:1/30,speed:2,
 frames:Array.from({length:30},(_,i)=>({lateral:0,roll:0,feet:[0,0],...extra(i)}))});
const episode={kind:'encounter',job:'support',action:'search',weapon:'none',confirmed:true,shots:0,escort:false,dt:.5,distances:[10,9,8,7,6]};
const has=(s,key)=>classify(s).rules.some(x=>x.rule===key);
test('a static lean and one noisy sample are not periodic sway',()=>{
 assert.equal(classify(segment('walk',i=>({roll:.3,lateral:i===10?.25:0}))).flag,false)
});
test('alternating offsets relative to height are scale independent',()=>{
 for(const scale of [.5,1,3]){
  const s=segment('walk',i=>({lateral:scale*.12*Math.cos(i)}));s.height*=scale;
  assert.ok(has(s,'body-sway'))
 }
});
test('running allows a brief flight phase, walking does not allow repeated long gaps',()=>{
 const air=i=>({feet:i%10<3?[.06,.08]:[0,.03]});
 assert.ok(!has(segment('run',air),'double-flight'));assert.ok(has(segment('walk',air),'double-flight'))
});
test('missing stock observations never imply a floating weapon',()=>{
 assert.ok(!has(segment('aim',()=>({stock:null})),'stock-gap'));
 assert.ok(has(segment('aim',()=>({stock:.15})),'stock-gap'));
 assert.ok(!has(segment('walk',()=>({stock:.15})),'stock-gap'))
});
test('a shadow below ground is not required to catch persistent foot penetration',()=>{
 assert.ok(has(segment('walk',()=>({feet:[-.12,.04]})),'sole-depth'))
});
test('escort, rescue or uncertain contact do not constitute unauthorized pursuit',()=>{
 assert.ok(has(episode,'unarmed-pursuit'));
 for(const patch of [{escort:true},{action:'rescue'},{confirmed:false},{weapon:'ranged'},{distances:[9,11,8,10,7]}])
  assert.ok(!has({...episode,...patch},'unarmed-pursuit'))
});
test('a non-ranged role cannot fire shots even when stationary',()=>{
 assert.ok(has({...episode,distances:[12,12],weapon:'melee',shots:1},'unarmed-shot'))
});
test('malformed traces abstain',()=>{
 for(const s of [{...episode,distances:[9,NaN]},segment('walk',()=>({feet:[1]})),{...episode,dt:0}])
  assert.equal(classify(s).checked,false)
});
