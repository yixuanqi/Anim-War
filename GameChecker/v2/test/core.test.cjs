'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {predict,score,filter}=require('../core/score.cjs');
const {metrics}=require('../experiments/video.cjs');
const {analyse}=require('../experiments/explore.cjs');
const {flightChecks}=require('../experiments/transfer.cjs');
test('false positive rate denominator is the real negatives, not alerts',()=>{
 const v=score([true,true,true,false,false,false,null].map((flag,id)=>({id,flag,kind:'x'})),
 [true,true,false,false,false,false,true].map((positive,id)=>({id,positive}))).all;
 assert.deepEqual([v.tp,v.fn,v.fp,v.tn,v.unscored],[2,0,1,3,1]);
 assert.equal(v.falsePositiveRate,.25);assert.equal(v.falseDiscoveryRate,1/3);
 assert.equal(v.recallFloor,2/3)
});
test('reject duplicate or unmatched truth IDs and empty denominators',()=>{
 assert.throws(()=>score([{id:'a',flag:true}],[{id:'b',positive:true}]));
 assert.throws(()=>score([{id:'a',flag:true},{id:'a',flag:false}],[{id:'a',positive:true},{id:'a',positive:false}]));
 assert.equal(score([],[]).all.recall,null)
});
test('no scenario ID, locale or file name reaches scorer',()=>{
 const s={kind:'route',intent:3,progress:.2,visible:null,restricted:false,radius:.45,clearance:null,slope:0};
 const v={...s,id:'v_2',actor:'robot',x:99,truth:false,tag:'secret'};
 assert.deepEqual(filter(v),s);
 const [a,b]=predict([v,{...s,id:'v_3',truth:true}]);assert.equal(a.flag,true);assert.equal(b.flag,true);assert.equal(a.reason,b.reason)
});
test('unknown sensor output is not a pass',()=>{
 assert.equal(predict([{kind:'motion',frames:[],id:'x'}])[0].flag,null)
});
test('stable or obscured footage cannot establish wobble',()=>{
 const f=Array.from({length:120},(_,tick)=>({mode:'search',yaw:.12,speed:2,pixels:9300,tick,cx:99}));
 assert.equal(metrics(f).p90Pixels,0);assert.ok(metrics(f.map(a=>({...a,pixels:0}))).unscored);
 const g=metrics(f.map(a=>({...a,cx:99+8*Math.sin(a.tick/6)})));assert.ok(g.changes>=3&&g.relative>.075)
});
test('opening animation is transient, persistence failure after it is not',()=>{
 const data={duty:{spans:[]},runs:[{id:1,ready:{valid:true},frames:[{transition:true,valid:false}]}]};
 assert.equal(analyse(data).length,0);data.runs[0].frames.push({transition:false,valid:false});
 assert.equal(analyse(data)[0].rule,'invalid-world')
});
test('coincidence needs the SAME two actors across six steps',()=>{
 const rows=Array.from({length:9},(_,i)=>({valid:true,pair:{ids:['a',i<4?'b':'c'],d:.22}}));
 const data={duty:{spans:[]},runs:[{id:1,ready:{valid:true},frames:rows}]};
 assert.equal(analyse(data).length,0);rows.push(rows.at(-1));assert.equal(analyse(data)[0].rule,'agents-coincide')
});
test('a ship may coast with no active engine',()=>{
 const initial={tick:1,position:[1,2,3],rendering:true,throttle:0},burn={...initial,position:[1,2,4],tick:3,throttle:1},paused={...burn,paused:true,tick:4};
 const resume={...initial,stage:'flight',tick:6,position:[1,2,6]};
 assert.ok(flightChecks({initial,burn,paused,hold:paused,resume}).every(r=>!r.flag))
});

