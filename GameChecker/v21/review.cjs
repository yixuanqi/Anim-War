'use strict';
// Additional post-lock inspection. Includes all non-overlapping unresolved
// cases and alerts in the development level, plus unflagged blocked controls.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {open,session,fileFor}=require('../v2/core/harness.cjs');
const {extra}=require('../v2/panel.cjs'),{probe}=require('../v2/spatial/index.cjs');
const {hash,read,digest,save}=require('../v2/core/integrity.cjs');
const {readData}=require('./core/field.cjs'),{old,out}=require('./core/archive.cjs');
const {judge}=require('./core/judge.cjs');
async function main(){
 const base=path.join(out,'field/regression'),dir=path.join(out,'additional');
 const dev=new Set(read(path.join(old,'results/spot/index.json')).data.map(t=>t.sample));
 const oldFlags=new Map(read(path.join(old,'results/field/regression/spatial/review.json')).flags.flatMap(x=>(x.members||[x.id]).map(id=>[id,x.rule])));
 const all=readData(base,'route').samples.filter(t=>!t.overlap&&!dev.has(t.id)).map(s=>({s,v:judge(s)}));
 const cases=all.filter(t=>t.v.flag!==false);
 const order=salt=>(a,b)=>hash(salt+a.s.id).localeCompare(hash(salt+b.s.id));
 const control=all.filter(t=>t.v.flag===false&&!t.s.restricted&&t.s.intent-t.s.progress>.3);
 cases.push(...control.sort(order('extra-one')).slice(0,7));cases.sort(order('extra-two'));
 fs.mkdirSync(dir);const b=await open();
 try{
  const both={toString:()=>'function(){('+probe.toString()+')();('+extra.toString()+')()}'};
  const r=await session(b,fileFor('D24R71'),both,async page=>{
   const list=[];
   for(const [i,{s,v}] of cases.entries()){
    const id='X'+String(i+1).padStart(2,'0'),dt=Math.ceil(s.intent/2.88*500)+13;
    const snap=k=>page.evaluate(([s,k])=>makeCard(s,k),[s,k]);
    const a=await snap(0);let mid,last;
    await page.keyboard.down('w');
    try{await page.clock.runFor(dt);mid=await snap(1);await page.clock.runFor(dt);last=await snap(2)}
    finally{await page.keyboard.up('w')}
    const file=path.join(dir,id+'.jpg');fs.writeFileSync(file,Buffer.from(last.jpg,'base64'),{flag:'wx'});
    const actual=Math.hypot(last.b.x-a.b.x,last.b.z-a.b.z);
    list.push({id,old:oldFlags.get(s.id)||'',flag:v.flag,rule:v.rules[0]||'',sample:s.id,which:'regression',sha:digest(file),start:a.b,mid:mid.b,last:last.b,expected:s.progress,actual,dt,match:mid.b.held&&last.b.held&&Math.abs(s.progress-actual)<.16})
   }
   return list
  });
  save(path.join(dir,'index.json'),{items:r.data,env:r.environment});console.log(r.data.length,r.data.filter(x=>x.match).length)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1});
