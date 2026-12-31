'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {project,compare,evaluate,judge}=require('../core/judge.cjs');
const s={kind:'route',id:'case',intent:3,progress:1,radius:.55,bodyRadius:.55,step:.04,slope:0,visible:null,clearance:null,restricted:false,views:[{coverage:1,gap:null,overlap:0},{coverage:1,gap:null,overlap:0}]};
test('remove all labels, even fields below the view array',()=>{
 assert.deepEqual(project({...s,version:'foo',answer:true,priority:1,views:s.views.map(r=>({...r,id:1,answer:true}))}),project(s));
 assert.equal(project(s,false).views,undefined);
 assert.ok(judge(s).flag)
});
test('motion has separate ablation and complete tracks',()=>{
 const a={kind:'motion',id:'x',speed:0,mode:'aim',dt:.1,height:1.8,frames:Array.from({length:10},(_,i)=>({lateral:0,stock:0,roll:0,feet:[0,0],aiming:true,visibleGun:i!==5&&i!==6,hidden:'secret'}))};
 const v=compare([a]);assert.equal(v.old[0].flag,false);assert.equal(v.limited[0].flag,false);assert.equal(v.current[0].flag,true);assert.equal(project(a).frames[0].hidden,undefined)
});
test('input is not modified by a score pass and no field references are shared',()=>{
 const cloned=structuredClone(s);compare([s]);const copy=project(s);copy.views[0].gap=4;assert.deepEqual(s,cloned)
});
test('unknowns are excluded from specificity and shown in the recall floor',()=>{
 const rows=[true,null,false,true].map((flag,id)=>({id,kind:'route',flag})),key=[true,true,false,false].map((positive,id)=>({id,kind:'route',family:'test',positive}));
 const x=evaluate({current:rows,old:rows,limited:rows},key).current.all;
 assert.equal(x.falsePositiveRate,.5);assert.equal(x.recallFloor,.5);assert.equal(x.recall,1);assert.equal(x.unscored,1)
});
test('older public cases remain separated from the new holdout',()=>{
 const path=require('node:path'),{read}=require('../../v2/core/integrity.cjs');
 const q=read(path.resolve(__dirname,'../../v2/holdout/public.json'));
 const key=read(path.resolve(__dirname,'../../v2/holdout/key.json'));
 const v=evaluate(compare(q),key);
 assert.equal(v.old.all.tp,49);assert.equal(v.old.all.fp,0);assert.equal(v.current.all.n,144);
 assert.equal(v.current.all.tp,v.limited.all.tp)
});
