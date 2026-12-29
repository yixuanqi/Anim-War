'use strict';
// A failed protection certificate prevents the standard replay path. Leave that
// rejection intact. Record all eight original scenes afresh, then compare each
// timeline offline. No use of failed receipt data to drive the new recordings.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read,put,verify,evidencePath}=require('../../GameChecker/core/model.cjs');
const {environment,replaySources,driverDigest}=require('../../GameChecker/core/run.cjs');
const {capture,compareTape}=require('../../GameChecker/core/record.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {env,chromium}=environment();
const [id]=process.argv.slice(2);assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suiteB[A-Za-z0-9_-]+$/);
const j=path.join,root=path.dirname(home),e=j(root,'Quality/evidence'),source=j(e,id);
const {base,hash,tree}=read(j(source,'progress.json'));
assert.equal(path.dirname(base),j(root,'.m9-work'));assert.match(path.basename(base),/^s6[0-9a-f]{8}$/);assert.equal(frozen(),tree);
const parent=fs.existsSync(j(source,'config.json'))?source:base,g=j(parent,'Quality/evidence/R5-motion/R5-motion');
const data=verify(g);assert.equal(data.adapter,'animwar-m2');assert.equal(data.status,'error');assert.equal(data.recordings.length,8);
let refusal;
try{replaySources(g,'animwar-m2')}catch(err){refusal=err.message}
assert.ok(refusal?.includes('执行错误'));
const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteTapes');
fs.mkdirSync(out);console.log(out);
const meta={id,hash,tree,driver:fileSha(__filename),refusal,source:fileSha(j(g,'summary.json')),policy:inputPolicy,rows:[]};
withWorkspace(home,j(root,'.m9-work'),async scratch=>{
 const copy=(f,d)=>{fs.mkdirSync(path.dirname(d),{recursive:true});fs.cpSync(f,d,{recursive:true})};
 for(const n of ['D24D/dist/river.html','GameChecker/core','GameChecker/adapters'])copy(j(base,n),j(scratch,n));
 copy(j(base,'D24R/dist/river.html'),j(scratch,'D24TPS/dist/river.html'));
 const area=j(scratch,'GameChecker/adapters/animwar-m2'),driver=j(area,'driver.cjs'),entry=j(area,'index.cjs');
 const text=fs.readFileSync(driver,'utf8');
 fs.writeFileSync(driver,text.replace('35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a',hash));
 const plugin=require(entry),driverSha256=driverDigest(entry,plugin);assert.equal(driverSha256,data.driverSha256);
 const specs=plugin.scenes(scratch);assert.equal(specs.length,8);
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  for(const spec of specs){
    const {result,recording}=await capture(spec,{browser,out,env,driverSha256,log:console.log});
    assert.deepEqual(result.errors,[]);
    const previous=data.recordings.find(r=>r.group===spec.group&&r.version===spec.version);
    const old=evidencePath(g,previous.tape),fresh=evidencePath(out,recording.tape);
    const row={group:spec.group,version:spec.version,sha256:result.sha256,steps:spec.steps,tape:recording.tape,
       before:fileSha(old),after:fileSha(fresh),video:recording.video,matched:false};
    if(spec.kind==='current')assert.equal(result.sha256,hash);
    try{compareTape(read(old),read(fresh));row.matched=true}catch(err){row.error=err.message;process.exitCode=1}
    meta.rows.push(row);
  }
 }finally{await browser.close()}
 put(j(out,'checks.json'),meta);copy(__filename,j(out,'driver.cjs'));
 const files={};for(const f of fs.readdirSync(out,{recursive:true}))if(fs.statSync(j(out,f)).isFile())files[f]=fileSha(j(out,f));
 put(j(out,'manifest.json'),files);
 console.log('matched',meta.rows.filter(r=>r.matched).length,'/',meta.rows.length);
},{isolateTemp:true}).catch(e=>{console.error(e.stack);process.exitCode=2});

