'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {sha,fileSha,slug,read,evidencePath}=require('../../core/model.cjs');
const {withWorkspace,requireSpace}=require('../../core/storage.cjs');
const {environment}=require('../../core/run.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const home=path.resolve(__dirname,'../..'),root=path.dirname(home);
const versions=['W','TPS'];
const modules={study:require('./study.cjs'),hazards:require('./hazards.cjs'),
  focus:require('./focus.cjs'),faults:require('./faults.cjs')};
const shared=['../animwar-m3/candidate.cjs','../animwar-m3/probe.cjs','../../core/reduce.cjs'];
const filesFor=name=>[__filename,...[...shared,'./'+name+'.cjs',
  ...(name==='study'?['./engine.cjs','./policy.cjs','./plan.json','../../core/explore.cjs']:[]),
  ...(name==='hazards'?['./hazards-plan.json']:[])].map(f=>require.resolve(f))];
const stamp=name=>sha(filesFor(name).map(fileSha).join('\n'));
function check(name,version,raw){
  assert.ok(Object.hasOwn(modules,name)&&versions.includes(version));
  assert.equal(raw.version,version);
  assert.equal(raw.sha256,builds[version][1]);
  assert.ok(raw.browser&&raw.checks.length);
  const again=modules[name].analyze(raw);
  assert.equal(sha(JSON.stringify(raw)),sha(JSON.stringify(again)),name+' · 归档测量与计算不一致');
  return raw;
}
const write=(dst,data)=>fs.writeFileSync(dst,JSON.stringify(data)+'\n',{flag:'wx'});
function archived(dir,name,version){
  const stem=name+'-'+version;
  const meta=read(evidencePath(dir,stem+'.meta.json')),file=evidencePath(dir,stem+'.json');
  assert.equal(meta.driver,stamp(name),'采集程序变化，请重跑 '+stem);
  assert.equal(meta.file,fileSha(file));
  assert.equal(meta.name,name);assert.equal(meta.version,version);
  return {meta,raw:check(name,version,read(file))};
}
async function gather(scratch,dir,env,log=console.log,only=Object.keys(modules)){
  const bases={W:buildCandidate(root,scratch,{wolf:true,fix:false}).base,TPS:root};
  const chromium=require(env.PLAYWRIGHT_PATH).chromium;
  const failures=[];
  for(const name of only)for(const version of versions){
    assert.ok(Object.hasOwn(modules,name));
    requireSpace(home);
    const stem=name+'-'+version,driver=stamp(name),start=Date.now();
    log(stem+' · '+new Date().toISOString());
    const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
    try{
      const data=await modules[name].collect(browser,bases[version],version,log);
      const file=path.join(dir,stem+'.json');
      write(file,data);
      check(name,version,read(file));
      assert.equal(stamp(name),driver);
      write(path.join(dir,stem+'.meta.json'),{name,version,driver,started:new Date(start).toISOString(),
        durationMs:Date.now()-start,file:fileSha(file)});
      log(stem+' · '+data.checks.filter(c=>c.ok).length+'/'+data.checks.length);
    }catch(err){
      log(stem+' · '+String(err.stack||err).slice(0,1100));
      failures.push(stem);
    }finally{await browser.close()}
  }
  if(failures.length)throw Error('采集无效 '+failures.join(' / '));
}
if(require.main===module){
  const [label,...names]=process.argv.slice(2);
  const dir=path.join(home,'reports',slug(label));
  const {env}=environment();
  fs.mkdirSync(dir);
  withWorkspace(home,path.join(root,'.m9-work'),s=>gather(s,dir,env,console.log,names.length?names:undefined),{isolateTemp:true})
    .catch(e=>{console.error(e.stack?.slice(0,800));process.exitCode=2});
}
module.exports={gather,archived,check,stamp,filesFor,versions,modules,write,home,root};
