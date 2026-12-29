'use strict';
// Independent timer reference only. No desktop, application or process discovery.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {env}=require('../../GameChecker/core/run.cjs').environment();
const [id,until]=process.argv.slice(2);
assert.match(id,/^R6-[\w-]+$/);
const f=path.resolve(__dirname,'../evidence',id);fs.mkdirSync(f);
const total=Number(until);assert.ok(total>10&&total<=7200&&env.GC_PLAYWRIGHT_MODULE);
let last=performance.now(),wall=Date.now(),from=last,report=last,peak=0,n=0,start=last,late=[];
fs.writeFileSync(path.join(f,'config.json'),JSON.stringify({id,driver:fileSha(__filename),wall,start,total,period:16}));
const timer=setInterval(()=>{
 const t=performance.now(),d=t-last;
 if(d>=40)late.push([Date.now(),Math.round(d*100)/100]);
 n++;peak=Math.max(d,peak);last=t;
 if(t-report>30000||t-start>total*1000){
  fs.appendFileSync(path.join(f,'intervals.jsonl'),JSON.stringify({at:Date.now(),from,t,n,peak,late})+'\n');
  report=from=t;late=[];peak=n=0;
 }
 if(t-start>=total*1000){clearInterval(timer);console.log('closed',id)}
},16);
