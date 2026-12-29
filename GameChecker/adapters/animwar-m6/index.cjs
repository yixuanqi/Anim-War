'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {sha,fileSha,slug,read,evidencePath}=require('../../core/model.cjs');
const {requireSpace}=require('../../core/storage.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const ac=require('./acquire.cjs');
const labels={study:'自动探索与输入缩减',hazards:'预警与受击时序',focus:'真实输入失焦',confirm:'真实键盘复核',faults:'检测器校准'};
const jobs=Object.keys(labels).flatMap(k=>ac.versions.map(v=>[k,v]));
const drivers=[...new Set([...Object.keys(ac.modules).flatMap(ac.filesFor),
  ...['./confirm.cjs','./display.cjs','../../core/exploration.js','../../core/exploration.css'].map(n=>require.resolve(n))])];
const stamp=()=>sha([__filename,...drivers].map(fileSha).join('\n'));
const id=(name,v)=>name+'-'+v;
function confirmAnalysis(raw){
  const {trials,version}=raw;
  assert.equal(trials.length,3);
  const confirm=require('./confirm.cjs');
  for(const trial of trials){
    assert.equal(trial.version,version);
    assert.equal(trial.sha256,builds[version][1]);
    const replayed=confirm.analyze(trial);
    assert.deepEqual(trial.checks,replayed.checks);
    assert.deepEqual(trial.cases,replayed.cases);
  }
  const checks=[],cases=[];
  const first=trials[0];
  for(const [i,c] of first.cases.entries()){
    const observed=trials.map(t=>t.cases[i]);
    assert.ok(observed.every(r=>r.id===c.id));
    const failures=observed.filter(r=>!r.ok),entry=failures[0]||c;
    const actual=entry.actual+' · 异常 '+failures.length+'/3';
    cases.push({...entry,actual});
    checks.push({id:entry.id,step:entry.step,ok:entry.ok,message:entry.title+' · '+actual,
      detail:trials.map(t=>t.checks[i].detail)});
  }
  return {...raw,checks,cases};
}
async function confirm(browser,base,v,log){
  const trials=[];
  for(let i=0;i<3;i++)trials.push(await require('./confirm.cjs').collect(browser,base,v,log));
  return confirmAnalysis({version:v,sha256:builds[v][1],browser:browser.version(),trials});
}
function validate(name,v,bundle){
  const {raw,meta}=bundle;
  assert.equal(meta.name,name);
  assert.equal(meta.version,v);
  assert.equal(raw.version,v);
  assert.equal(raw.sha256,builds[v][1]);
  assert.equal(meta.file,sha(JSON.stringify(raw)+'\n'));
  if(name==='confirm'){
    assert.equal(meta.driver,fileSha(require.resolve('./confirm.cjs')));
    const recalculated=confirmAnalysis(raw);
    assert.deepEqual(raw.checks,recalculated.checks);
    assert.deepEqual(raw.cases,recalculated.cases);
  }else{
    assert.equal(meta.driver,ac.stamp(name));
    ac.check(name,v,raw);
  }
  return raw;
}
function load(out,results){
  const data={};
  assert.deepEqual(results.map(r=>r.id),jobs.map(pair=>id(...pair)));
  for(const [i,[name,v]] of jobs.entries()){
    const r=results[i],bundle=read(evidencePath(out,r.evidence));
    const raw=validate(name,v,bundle);
    assert.deepEqual(r.checks,raw.checks);
    assert.equal(r.sha256,raw.sha256);
    (data[v]??={})[name]=raw;
  }
  return data;
}
async function runSuites({root,scratch,out,env,log}){
  const driver=stamp(),results=[];
  const base=env.M6_CAPTURE?path.join(ac.home,'reports',slug(env.M6_CAPTURE)):path.join(scratch,'capture');
  if(!env.M6_CAPTURE){
    fs.mkdirSync(base);
    await ac.gather(scratch,base,env,log);
  }
  const study=env.M6_STUDY?path.join(ac.home,'reports',slug(env.M6_STUDY)):base;
  const bases={TPS:root,W:buildCandidate(root,scratch,{wolf:true,fix:false}).base};
  const chromium=require(env.PLAYWRIGHT_PATH).chromium;
  fs.mkdirSync(path.join(out,'raw'));
  for(const [name,v] of jobs){
    requireSpace(ac.home);
    const key=id(name,v),evidence='raw/'+key+'.json',file=path.join(out,evidence);
    let bundle;
    if(name==='confirm'){
      const start=Date.now();
      const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
      try{
        const raw=await confirm(browser,bases[v],v,log);
        bundle={raw,meta:{name,version:v,driver:fileSha(require.resolve('./confirm.cjs')),
          started:new Date(start).toISOString(),durationMs:Date.now()-start,file:sha(JSON.stringify(raw)+'\n')}};
      }finally{await browser.close()}
    }else bundle=ac.archived(name==='study'?study:base,name,v);
    ac.write(file,bundle);
    const raw=validate(name,v,read(file));
    const source=name==='study'?env.M6_STUDY||env.M6_CAPTURE:name==='confirm'?'':env.M6_CAPTURE;
    results.push({id:key,suite:name,version:v,title:labels[name],kind:'current',sha256:raw.sha256,
      command:source?'校验 '+source+'/'+key+'.json':'独立采样 '+key,errors:[],
      durationMs:bundle.meta.durationMs,checkerSha256:bundle.meta.driver,evidence,checks:raw.checks});
    log(key+' · '+raw.checks.filter(c=>c.ok).length+'/'+raw.checks.length);
  }
  assert.equal(driver,stamp(),'执行期间检测器改变');
  return results;
}
module.exports={name:'M6 · 未知组合探索与故障注入',drivers,workParent:root=>path.join(root,'.m9-work'),
  caption:'先看输入缩减与真键复核，再对照探索覆盖。检查数含检测器校准，同一问题在不同版本和验证方式中会重复出现。',
  limitations:[
    '探索从正常章或定向合法起点开始，以固定 30 Hz 逻辑步驱动游戏事件处理器，跳过 GPU 提交。时间预算包含生成和反馈，排除启动、预热和超时尾例。',
    '键鼠、触摸按钮的合成事件与独立真实输入分开。切页失焦未证明页面真正进入后台。手动等待期间每个渲染帧可能推进多个逻辑步。',
    '探索按规则、实体和原因归并。最短已知输入只对固定初态及已验证的前提成立。人为故障仅在隔离上下文中启用。游戏修复保留至 M8 完成后。'
  ],runSuites,load,validate,scenes:()=>[],audit:(out,results)=>require('./display.cjs').display(load(out,results))};
