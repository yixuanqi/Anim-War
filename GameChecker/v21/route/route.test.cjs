'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {classify}=require(process.env.GC_ROUTE_BASELINE?'../../v2/spatial/rules.cjs':'./index.cjs');
const views=(gap=null,overlap=0,coverage=.95)=>[1,2].map(()=>({gap,overlap,coverage}));
const walk={kind:'route',intent:3,radius:.45,bodyRadius:.55,step:.08,progress:1.46,slope:0,restricted:false,clearance:null,visible:null,views:views()};
test('contact surfaces at both views explain a shortened step despite raw mesh clearance',()=>{
 assert.equal(classify({...walk,visible:1.85,views:views(.14)}).flag,false)
});
test('a visible gate narrower than the moving body is a defect only if crossed',()=>{
 const gate={...walk,clearance:.89,passageAt:2,visible:1.58};
 assert.equal(classify(gate).flag,false);
 assert.equal(classify({...gate,progress:2.8}).flag,true)
});
test('two obscured viewpoints cannot clear an unexplained stop',()=>{
 assert.equal(classify({...walk,views:views(null,0,.1)}).flag,null)
});
test('both views confirm a torso passing through a surface',()=>{
 assert.equal(classify({...walk,progress:3,views:views(-1.2,.62)}).flag,true)
});
test('one grazed edge never establishes a torso penetration',()=>{
 assert.equal(classify({...walk,progress:3,visible:1,views:views(.01)}).flag,false)
});
test('intentional limits, angular slope and normal step error',()=>{
 assert.equal(classify(walk).flag,true);
 for(const extra of [{restricted:true},{slope:1.02},{progress:2.93}])assert.equal(classify({...walk,...extra}).flag,false)
});
test('unrelated metadata and translation cannot influence voting',()=>{
 assert.deepEqual(classify(walk),classify({...walk,id:99,from:{x:-938,z:84},feedback:'other'}))
});
test('a missing measurement is not a pass',()=>assert.equal(classify({...walk,progress:NaN}).flag,null));
