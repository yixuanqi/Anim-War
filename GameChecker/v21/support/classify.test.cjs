'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {classify}=process.env.GC21_OLD?require('../../v2/spatial/rules.cjs'):require('./index.cjs');
function platform(patch={}){
 return {kind:'support',height:1,gaps:[0,0,0,0],suspended:false,anchored:false,com:[0,1,0],
 contacts:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>({point:[x,0,z],radius:.025,mu:.5,normal:[0,1,0]})),...patch}
}
test('flat load supported and unsupported overhang',()=>{
 assert.equal(classify(platform()).flag,false);
 assert.equal(classify(platform({com:[1.3,1,.1]})).flag,true)
});
test('raised feet do not contribute to the load polygon',()=>{
 assert.equal(classify(platform({gaps:[0,0,.22,.21]})).flag,true)
});
test('gravity follows world vertical, not the ramp normal',()=>{
 const s=platform();s.contacts.forEach(c=>{c.normal=[-.6,.8,0];c.point[1]=.75*c.point[0];c.mu=.9});
 assert.equal(classify(s).flag,false);s.contacts.forEach(c=>c.mu=.4);assert.equal(classify(s).flag,true)
});
test('opposed slopes can balance without tangential friction',()=>{
 const s=platform();s.contacts.forEach(c=>{c.normal=[-.6*c.point[0],.8,0];c.mu=0});
 assert.equal(classify(s).flag,false)
});
test('foot patch radius and transform invariance',()=>{
 for(const [x,z] of [[0,0],[675,-333]]){
 const s=platform({com:[x+.08,2,z],gaps:[0],contacts:[{point:[x,0,z],normal:[0,1,0],mu:.7,radius:.1}]});
 assert.equal(classify(s).flag,false);s.com[0]+=.16;assert.equal(classify(s).flag,true)
 }
});
test('anchoring and planned embed differ from broken feet',()=>{
 assert.equal(classify(platform({anchored:true,com:[5,1,4]})).flag,false);
 assert.equal(classify(platform({gaps:[-.15,-.16,0,0],embed:.18})).flag,false);
 assert.equal(classify(platform({gaps:[-.17,-.16,0,0]})).flag,true)
});
test('gravity metadata with missing contacts is not a clean result',()=>{
 assert.equal(classify(platform({contacts:[]})).flag,null)
});
test('staggered feet and small numerical disturbances are allowed',()=>{
 assert.equal(classify(platform({gaps:[.003,.002,-.002,.001]})).flag,false)
});
