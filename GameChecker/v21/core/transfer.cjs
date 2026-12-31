'use strict';
// One independently authored game, different controls/geometry from the holdouts.
// The sealed detector neither imports nor sees the external game implementation.
const {home,file,put,get,iso,locked}=require('./archive.cjs'),{compare,evaluate}=require('./judge.cjs');
const {read,digest}=require('../../v2/core/integrity.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
function predict(base,inputHash,keyHash){
 const source=path.resolve(home,'island',base);assert.ok(source.startsWith(path.resolve(home,'island')+path.sep));
 const pub=path.join(source,'public.json'),key=path.join(source,'key.json');
 assert.equal(inputHash,digest(pub));assert.equal(keyHash,digest(key));
 const rules=locked().tree;
 put('transfer-votes',compare(read(pub)));
 put('transfer-receipt',{at:iso(),base,inputHash,keyHash,rules,predictions:digest(file('transfer-votes'))});
 console.log(get('transfer-receipt'))
}
function score(audit=false){
 const m=get('transfer-receipt'),dir=path.resolve(home,'island',m.base),pub=path.join(dir,'public.json'),key=path.join(dir,'key.json');
 assert.equal(m.rules,locked().tree);assert.equal(m.predictions,digest(file('transfer-votes')));
 assert.equal(m.inputHash,digest(pub));assert.equal(m.keyHash,digest(key));
 const votes=get('transfer-votes');assert.deepEqual(JSON.parse(JSON.stringify(compare(read(pub)))),votes);
 const s=JSON.parse(JSON.stringify(evaluate(votes,read(key))));
 if(audit)assert.deepEqual(s,get('transfer-score'));else put('transfer-score',s);
 console.log(s.old.all,s.current.all)
}
module.exports={predict,score};
