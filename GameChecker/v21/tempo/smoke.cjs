'use strict';
const {open,session,fileFor}=require('../../v2/core/harness.cjs');
const {probe,collect,classify}=require('./index.cjs');
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
(async()=>{
 const root=path.resolve(__dirname,'../../../.m9-work');
 const dir=fs.mkdtempSync(path.join(root,'tempo-check-')),b=await open();console.log(dir);
 try{
 for(const [who,folder] of [['D24R71','regression'],['D24R69','calibration']]){
  const data=JSON.parse(z.gunzipSync(fs.readFileSync(path.resolve(__dirname,'../../v2/results/field/',folder,'kinetics/samples.json.gz'))));
  const rec=await session(b,fileFor(who),probe,page=>collect(page,data,dir));
  const d=rec.data;
  const decisions=d.samples.map((s,i)=>({...d.sources[i],...classify(s)}));
  fs.writeFileSync(path.join(dir,who+'.json'),JSON.stringify({decisions,coverage:d.coverage,missing:d.missing,environment:rec.environment}));
  fs.writeFileSync(path.join(dir,who+'.json.gz'),z.gzipSync(JSON.stringify(d)));
  console.log(who,d.coverage,decisions.filter(d=>d.flag!==false).map(s=>[s.id,s.actor,s.scenario,s.rules.map(v=>v.rule).join(',')]));
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
