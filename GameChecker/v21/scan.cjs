'use strict';
// Additional fresh run entry. Always use a new working directory, never append
// to a sealed experiment. Only certified versions are accepted by fileFor().
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),z=require('node:zlib');
const {open,fileFor,session}=require('../v2/core/harness.cjs');
const {digest,save,root}=require('../v2/core/integrity.cjs');
const {run}=require('../v2/core/run.cjs'),{locked}=require('./core/archive.cjs');
const {readData,evaluateField}=require('./core/field.cjs');
async function scan(label,target,...selected){
 locked();assert.match(label,/^[A-Za-z0-9_-]+$/);
 const wanted=selected.length?[...new Set(selected)]:['route','support','tempo','video','explore'];
 const needs={route:'spatial',support:'spatial',tempo:'kinetics',video:'video',explore:'explore'};
 for(const k of wanted)assert.ok(Object.hasOwn(needs,k),'Unsupported module');
 const pageFile=fileFor(target),work=path.join(root,'.m9-work'),dir=path.join(work,'gc21-scan-'+label),raw=path.join(dir,'original');
 fs.mkdirSync(work,{recursive:true});fs.mkdirSync(dir);
 const b=await open();
 const report={source:digest(pageFile),target,modules:{},errors:[]};
 try{
  const old=await run(b,target,raw,[...new Set(wanted.map(k=>needs[k]))]);
  report.errors.push(...old.errors);
  for(const k of wanted){
   const dep=needs[k];
   if(!old.modules[dep])continue;
   if(dep===k){report.modules[k]=old.modules[dep];continue}
   try{
    const lib=require('./'+k+'/'+(k==='support'?'field':'index')+'.cjs');
    const base=readData(raw,dep),dst=path.join(dir,k);
    fs.mkdirSync(dst);
    const {data,environment}=await session(b,pageFile,lib.probe,p=>lib.collect(p,base,dst));
    const review=evaluateField(k,data),{rows,...stats}=review;
    save(path.join(dst,'review.json'),review);
    const f=path.join(dst,'samples.json.gz');
    fs.writeFileSync(f,z.gzipSync(JSON.stringify(data)),{flag:'wx'});
    report.modules[k]={...stats,coverage:data.coverage,missing:data.missing,observations:digest(f),environment};
    if(!review.count)report.errors.push({k,reason:'无可用观测'})
   }catch(e){report.errors.push({k,reason:e.stack})}
  }
  assert.equal(report.source,digest(pageFile));
  save(path.join(dir,'run.json'),report);console.log(dir);
  if(report.errors.length)throw Error(JSON.stringify(report.errors))
 }finally{await b.close()}
}
if(require.main===module)scan(...process.argv.slice(2)).catch(e=>{console.error(e.stack);process.exitCode=1});
