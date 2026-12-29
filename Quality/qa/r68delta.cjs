'use strict';
// Compare each recorded world and each rendered camera frame before and after
// the reticle change. Keep first mismatch and counts even if assertions fail.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {folder,bind}=require('../r68qa/r6.cjs'),receipt=require('../r68qa/r6receipt.cjs');
const [before,after]=process.argv.slice(2),j=path.join,out=folder(after+'-delta');
const old=read(j(folder(before+'-archive'),'build.json')),cur=bind('D24R6');
const origin=j(__dirname,'../../D24R68');
const changes=[];
for(const file of fs.readdirSync(j(origin,'game'),{recursive:true})){
 const src=j(origin,'game',file),ref=j(folder(before+'-archive'),'game',file);
 if(!fs.statSync(src).isFile())continue;
 if(fileSha(src)!==fileSha(ref))changes.push(file);
}
assert.deepEqual(changes.sort(),['sx-view.js','sx.css']);
const summary={driver:fileSha(__filename),before:old.hash,after:cur,changes,manifests:[],frames:0,inputs:0,rows:[]};
function result(prefix,hash){
 const dir=folder(prefix+'-metrics'),m=read(j(dir,'manifest.json'));
 assert.equal(m.sha,hash);assert.equal(m.checks,fileSha(j(dir,'checks.json')));
 summary.manifests.push(fileSha(j(dir,'manifest.json')));
 return read(j(dir,'checks.json'));
}
const a=result(before,old.hash),b=result(after,cur);
const fields='tick dt input lock focus x z stance prone crouch view pitch body move vault press wrap dive aim ads read zoom ammo hp time pos anchor end quat matrix proj ray yaw dip roll fov aspect dist ground floor clear visible source frac clip path inside wall ret side arm'.split(' ');
function diff(x,y,kind){
 if(JSON.stringify(x)===JSON.stringify(y))return [];
 return kind==='frame'?fields.filter(k=>JSON.stringify(x[k])!==JSON.stringify(y[k])):['events'];
}
assert.deepEqual(a.rows.map(v=>[v.key,v.name]),b.rows.map(v=>[v.key,v.name]));
for(const {key,name} of b.rows){
 const [left,right]=[before,after].map(p=>read(j(folder(receipt(p,key)),name+'.json')));
 const events=v=>v.events.map(e=>[e.type,e.code,e.down,e.dx,e.dy,e.t-v.events[0].t]);
 const row={key,name,length:[left.frames.length,right.frames.length],events:events(left).length,
  inputs:!diff(events(left),events(right),'event').length,mismatch:0};
 summary.inputs+=row.events;summary.frames+=right.frames.length;
 for(let i=0;i<Math.max(...row.length);i++){
  const x=left.frames[i],y=right.frames[i];
  const keys=x&&y?diff(x,y,'frame'):['missing'];
  if(keys.length){
   row.mismatch++;row.first??={i,keys,tick:[x?.tick,y?.tick]}
  }
 }
 summary.rows.push(row);
}
summary.fields=fields;
summary.divergent=summary.rows.filter(x=>x.mismatch||!x.inputs);
summary.warnings=[a.warnings.length,b.warnings.length];
summary.hard=[a.failures.length,b.failures.length];
summary.invalid=[a.invalid,b.invalid];summary.differences=[a.differences,b.differences];
fs.mkdirSync(out);put(j(out,'checks.json'),summary);
console.log(summary.frames,summary.inputs,summary.rows.length,summary.warnings,summary.hard,summary.divergent.slice(0,3));
assert.deepEqual(summary.divergent,[]);
