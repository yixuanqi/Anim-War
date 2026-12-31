'use strict';
const {read,save,digest,hash,tree,walk,check}=require('../../v2/core/integrity.cjs');
const {compare,evaluate}=require('./judge.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const home=path.resolve(__dirname,'..'),out=path.join(home,'results'),old=path.resolve(home,'../v2'),file=(n)=>path.join(out,n+'.json');
const sample=k=>path.join(home,'blind',k+'.json');
const get=n=>read(file(n)),put=(n,data)=>save(file(n),data);
const legacy=()=>{
 const manifest=read(path.join(old,'results/delivery.json'));
 for(const [f,h] of Object.entries(manifest.files))assert.equal(digest(path.resolve(home,'../..',f)),h,f);
 return digest(path.join(old,'results/delivery.json'))
};
function signature(){
 return tree(['core','support','route','tempo','test'].flatMap(k=>walk(path.join(home,k))).concat(['cli.cjs','protocol.md','contract.md'].map(n=>path.join(home,n))))
}
const iso=()=>new Date().toISOString();
function lock(publicHash,keyHash){
 assert.equal(digest(sample('public')),publicHash);
 assert.equal(digest(sample('key')),keyHash);
 const seal={at:iso(),release:'2.1.0',gameTree:check(),v2:legacy(),samples:['D24','D24R6'],publicHash,keyHash,...signature()};
 put('lock',seal);console.log(seal.tree)
}
function locked(){
 const m=get('lock');assert.deepEqual(signature().files,m.files);
 assert.equal(m.tree,signature().tree);assert.equal(m.v2,digest(path.join(old,'results/delivery.json')));
 assert.equal(m.publicHash,digest(sample('public')));return m
}
function predict(){
 const m=locked();assert.ok(!fs.existsSync(file('score')));
 const input=read(sample('public'));assert.ok(input.length>=192);
 const votes=compare(input);
 put('predictions',votes);const receipt={at:iso(),lock:digest(file('lock')),rules:m.tree,inputs:m.publicHash,predictions:digest(file('predictions'))};
 put('receipt',receipt);console.log(receipt.predictions,input.length)
}
function checkPredictions(recalc=false){
 const m=locked(),r=get('receipt');assert.equal(r.lock,digest(file('lock')));assert.equal(r.inputs,m.publicHash);
 assert.equal(r.rules,m.tree);assert.equal(r.predictions,digest(file('predictions')));
 const votes=get('predictions');
 if(recalc)assert.deepEqual(JSON.parse(JSON.stringify(compare(read(sample('public'))))),votes);
 return votes
}
function score(audit=false){
 const m=locked();const votes=checkPredictions(true);const a=get('field-seal');
 assert.equal(a.receipt,digest(file('receipt')));
 assert.deepEqual(tree(walk(path.join(out,'field'))),{tree:a.tree,files:a.files});
 assert.equal(m.keyHash,digest(sample('key')));assert.equal(m.v2,legacy());assert.equal(m.gameTree,check());
 const result=JSON.parse(JSON.stringify(evaluate(votes,read(sample('key')))));
 if(audit)assert.deepEqual(result,get('score'));else put('score',result);
 for(const k of ['old','limited','current'])console.log(k,result[k].all);
 return result
}
module.exports={home,out,old,get,put,file,lock,locked,checkPredictions,predict,score,iso};
