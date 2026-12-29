'use strict';
// Reverse the version order without changing the monitored workload. Kept
// separate from the M5 report so no sample or assertion is counted twice.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,put,read,slug,sha,evidencePath}=require('../../core/model.cjs');
const {environment}=require('../../core/run.cjs');
const {withWorkspace,requireSpace}=require('../../core/storage.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const perf=require('./performance.cjs');
const home=path.resolve(__dirname,'../..'),root=path.dirname(home);
const order=['TPS','W'];
const driver=()=>sha([__filename,...['./performance.cjs','./bench.cjs','./soak.cjs','../../core/timing.cjs',
  '../animwar-m3/candidate.cjs','../animwar-m3/probe.cjs'].map(f=>require.resolve(f))].map(fileSha).join('\n'));
function verify(dir){
  const manifest=read(evidencePath(dir,'manifest.json'));
  assert.equal(manifest.driver,driver());
  assert.deepEqual(manifest.order,order);
  let previous=0;
  for(const v of order){
    const file=evidencePath(dir,v+'.json'),raw=read(file);
    assert.equal(manifest.files[v],fileSha(file));
    assert.equal(raw.sha256,builds[v][1]);
    assert.equal(raw.version,v);
    assert.ok(Date.parse(raw.started)>previous&&Date.parse(raw.finished)>Date.parse(raw.started));
    previous=Date.parse(raw.finished);
    const result=perf.analyze(raw);
    for(const key of ['groups','detail','profileStats','calibration','checks','cases'])assert.deepEqual(result[key],raw[key]);
    if(result.checks.some(c=>!c.ok))process.exitCode=1;
    console.log(v,raw.started,raw.finished);
    for(const g of raw.groups.filter(g=>['native','throttle'].includes(g.name))){
      console.log(g.name,g.fps+' FPS','P95',g.p95,'P99',g.p99,'max',g.max,'long',g.count);
    }
  }
}
async function main(){
  const [action,label]=process.argv.slice(2),dir=path.join(home,'reports',slug(label));
  if(action==='verify')return verify(dir);
  assert.equal(action,'run');
  const {env,chromium}=environment();
  await withWorkspace(home,path.join(root,'.m9-work'),async scratch=>{
    const manifest={driver:driver(),order,files:{}};
    fs.mkdirSync(dir);
    const bases={TPS:root,W:buildCandidate(root,scratch,{wolf:true,fix:false}).base};
    for(const v of order){
      requireSpace(home);
      const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
      try{
        const file=path.join(dir,v+'.json');
        put(file,await perf.collect(browser,bases[v],v,console.log));
        manifest.files[v]=fileSha(file);
      }finally{await browser.close()}
    }
    put(path.join(dir,'manifest.json'),manifest);
    verify(dir);
  },{isolateTemp:true});
}
main().catch(e=>{console.error(e.stack?.slice(0,1024));process.exitCode=2});
