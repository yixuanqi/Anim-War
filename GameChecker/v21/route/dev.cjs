'use strict';
// Local development only. Writes into a new private directory, never into v2.
const {open,session,fileFor}=require('../../v2/core/harness.cjs');
const {probe,collect,classify}=require('./index.cjs');
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const v2=path.join(__dirname,'../../v2/results');
const read=p=>JSON.parse(fs.readFileSync(path.join(v2,p+'.json')));
async function run(){
 const dir=fs.mkdtempSync(path.resolve(__dirname,'../../../.m9-work/route-'));
 const b=await open();
 try{
  const raw=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(v2,'field/regression/spatial/samples.json.gz'))));
  const rec=await session(b,fileFor('D24R71'),probe,p=>collect(p,raw,dir));
  console.log(dir,rec.data.coverage);
  fs.writeFileSync(path.join(dir,'obs.json'),JSON.stringify(rec));
  const named=new Map(rec.data.samples.map(x=>[x.id,x]));
  for(const r of read('spot/index').data){
   const s=named.get(r.sample),x=classify(s);
   console.log(r.id,x.flag,s.visible,s.progress,s.views.map(v=>[v.gap,v.coverage]))
  }
  for(const s of rec.data.samples.filter(x=>classify(x).flag).slice(0,20))console.log(s.id,s.from,s.progress,s.visible,s.clearance,s.passageAt,s.views,classify(s).rules)
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
