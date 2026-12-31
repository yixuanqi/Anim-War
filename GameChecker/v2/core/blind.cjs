'use strict';
const {home,hash,digest,read,save,rules,check}=require('./integrity.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {predict,score}=require('./score.cjs');
const commitments={
 public:'aa4df475d8833b52f4f1b1462033e8ba2b8bba2d329a5d4d936d48483837503d',
 key:'7778913d735676249e319a8924a989dde9e5ffcde9d47e31bcc7732de804fb56',
 commitment:'3dba08b3929c8a25cb25547bae28dfadc52441c6940af39bd15d1dcc388be35a'
};
const base=path.join(home,'results'),trial=path.join(home,'holdout'),p=name=>path.join(base,name+'.json');
const sealed=name=>{
 const f=path.join(trial,name+'.json');assert.equal(digest(f),commitments[name]);return f
};
function lock(){
 const data={at:new Date().toISOString(),engine:'2.0.0',gameTree:check(),plans:commitments,known:'D24R69',regression:'D24R71',holdouts:['D24C','D24D'],...rules()};
 save(p('lock'),data);console.log('locked',data.tree)
}
function checkLock(){
 const frozen=read(p('lock'));assert.deepEqual(frozen.plans,commitments);assert.equal(frozen.tree,rules().tree,'Changed checker');return frozen
}
function blind(){
 const data=checkLock();assert.ok(!fs.existsSync(p('score')));
 const input=read(sealed('public'));assert.equal(input.length,144);
 const votes=predict(input);save(p('predictions'),votes);
 const record={at:new Date().toISOString(),digest:digest(p('predictions')),rules:data.tree,inputs:commitments.public,lock:digest(p('lock'))};
 save(p('sealed'),record);console.log('prediction receipt',record.digest,'entries',votes.length,'abstentions',votes.filter(v=>v.flag===null).length);
}
function verifyVotes(){
 const m=read(p('sealed'));assert.equal(m.rules,checkLock().tree);assert.equal(m.lock,digest(p('lock')));
 assert.equal(m.digest,digest(p('predictions')));assert.equal(m.inputs,commitments.public);
 const votes=read(p('predictions'));assert.equal(JSON.stringify(predict(read(sealed('public')))),JSON.stringify(votes));
 return votes
}
function unblind(verify=false){
 const votes=verifyVotes();sealed('commitment');
 const results=score(votes,read(sealed('key')));
 if(verify)assert.deepEqual(read(p('score')),JSON.parse(JSON.stringify(results)));
 else save(p('score'),results);
 console.log(verify?'verified':'scored',results.all,results.kinds);
}
module.exports={lock,blind,verifyVotes,unblind,checkLock};

