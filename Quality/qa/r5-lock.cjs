'use strict';
// M6 diagnostic on three migrated tape differences. New contexts per sequence.
// Use the frozen entry point in both cases. Explicit denial is a page-local
// branch of the virtual lock test, never an invocation of a native lock.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha,put,read,slug}=require('../../GameChecker/core/model.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {compact}=require('../../GameChecker/adapters/animwar-m6/replay.cjs');
const {session}=require('../../GameChecker/adapters/animwar-m6/engine.cjs');
const {builds}=require('../../GameChecker/adapters/animwar-m3/probe.cjs');
const root=path.dirname(home),out=path.join(root,'Quality/evidence',slug(process.argv[2]||'R5-lock'));
const source=path.join(root,'Quality/evidence/R5-v2-sweep/retest.json');
const results=read(source),diff=results.results.find(r=>r.kind==='auto').changes;
const versions={W:['Quality/evidence/Q0-wolf',builds.W[1]],R:['D24R',results.target]};
assert.deepEqual(diff.map(x=>x.index),[207,717,1365]);
fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async base=>{
 const {chromium,env}=environment(),rows=[];
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 let initialFailure;
 try{
  for(const [version,[folder,digest]] of Object.entries(versions)){
   // Register the tested file and its digest only in this process.
   const file=path.join(root,folder,version==='R'?'dist/river.html':'river.html');
   assert.equal(fileSha(file),digest);
   const dest=path.join(base,version,'dist');fs.mkdirSync(dest,{recursive:true});
   fs.copyFileSync(file,path.join(dest,'river.html'));
   builds[version]=[version,digest];
   for(const denied of [false,true]){
    const host=denied?{async newContext(options){
     const ctx=await b.newContext(options);
     await ctx.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
       if(!Object.getOwnPropertyDescriptor(Element.prototype,'requestPointerLock')?.configurable){
         Element.prototype.requestPointerLock=async()=>{throw new DOMException('virtual denied','NotAllowedError')};
       }else throw Error('virtual lock missing');
     },{once:true}));
     return ctx;
    }}:b;
    for(const {index,spec,before,after} of diff){
     const s=await session(host,base,version);
     try{
      const record=compact(await s.run(spec));
      assert.deepEqual(record,denied?before:after);
      rows.push({version,digest,denied,index,spec,shots:record.shotsTried,ammo:record.end.ammo});
      if(!denied&&index===207&&version==='R'){
        let invariant='';
        try{await s.run({device:'keyboard',location:'ditch',actions:[{op:'idle',frames:12}]})}
        catch(e){invariant=e.message}
        assert.match(invariant,/探索初态必须无用户激活且未锁鼠标/);
        initialFailure={index,spec,invariant};
      }
     }finally{await s.close()}
    }
   }
  }
  put(path.join(out,'diagnosis.json'),{tree:frozen(),...inputPolicy,source:fileSha(source),driver:fileSha(__filename),initialFailure,rows});
  console.table(rows.map(({version,denied,index,ammo})=>({version,denied,index,ammo})));
 }finally{await b.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
