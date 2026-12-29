'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {folder,bind}=require('../r68qa/r6.cjs');
const [mid,end]=process.argv.slice(2);
const j=path.join,prev='R6-20261229-1d203ee1',hash=bind('D24R6');
const cfg=read(j(folder(mid+'-archive'),'build.json'));
function analyze(id,h){
 const dir=folder(id),p=f=>j(dir,f);
 const doc=read(p('checks.json'));
 assert.equal(doc.sha256,h);
 for(const [name,sha] of Object.entries(read(p('manifest.json'))))assert.equal(fileSha(p(name)),sha);
 const readAll=f=>fs.readFileSync(p(f+'.jsonl'),'utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
 const frames=readAll('frames').flat(),input=readAll('inputs');
 assert.equal(frames.length,doc.frames);
 const window=key=>{
  const command=input.find(x=>x.key===key);
  const start=frames[command.sample][0];
  let peak=command.sample;
  for(let i=peak;i<frames.length&&frames[i][0]-start<=500;i++){
   if(frames[i][1]>frames[peak][1])peak=i;
  }
  return {ms:+frames[peak][1].toFixed(1),tick:frames[peak][3],inputAt:command.sample,peak};
 };
 return {id,digest:fileSha(p('manifest.json')),n:frames.length,raw:doc.slow.length,max:+doc.frameTime.max.toFixed(1),x:window('KeyX'),e:window('KeyE'),
  checks:doc.checks.filter(c=>!c.ok),fps:doc.frameTime.fps,seconds:doc.duration/1000}
}
const cold=[];
for(const [label,base,code,h] of [['R6.5',prev,'a',cfg.previous],['渐变角标',mid,'b',cfg.hash],['实线角标',end,'z',hash]]){
 for(const n of [1,2,3])cold.push({label,n,...analyze(base+'-startup-'+code+n,h)});
}
const story=[analyze(mid+'-normal',cfg.hash),analyze(end+'-normal',hash)];
const dst=folder(end+'-cool');
fs.mkdirSync(dst);put(j(dst,'checks.json'),{driver:fileSha(__filename),cold,story});
console.table(cold.concat(story).map(x=>({id:x.id,X:x.x.ms,E:x.e.ms,gaps:x.raw,max:x.max})));
assert.ok([...cold,...story].every(x=>!x.checks.length));
assert.ok(story.every(x=>x.seconds>=1200));
