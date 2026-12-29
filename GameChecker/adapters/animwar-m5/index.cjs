'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {read,put,fileSha,sha,slug,evidencePath}=require('../../core/model.cjs');
const {requireSpace}=require('../../core/storage.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const perf=require('./performance.cjs'),visual=require('./visual.cjs'),audio=require('./audio.cjs');
const home=path.resolve(__dirname,'../..');
const drivers=['./bench.cjs','./performance.cjs','./soak.cjs','./visual.cjs','./audio.cjs','./display.cjs',
  '../../core/timing.cjs','../../core/av.js','../../core/av.css','../animwar-m3/probe.cjs',
  '../animwar-m3/candidate.cjs'].map(name=>require.resolve(name));
const versions=['W','TPS'];
const jobs=[
  ['soak','W','20 分钟连续运行',perf.analyzeSoak],
  ...[['performance','桌面与 CPU 降速',perf.analyze,perf.collect],
    ['visual','画面与界面',visual.analyze,visual.collect],
    ['audio','事件与音频总线',audio.analyze,audio.collect]]
    .flatMap(([id,title,analyze,collect])=>versions.map(v=>[id,v,title,analyze,collect]))
];
const labelOf=([name,version])=>name+'-'+version.toLowerCase();
const fingerprint=()=>sha([__filename,...drivers].map(fileSha).join('\n'));
function compare(job,raw){
  const [name,version,,analyze]=job;
  assert.equal(raw.version,version);
  assert.equal(raw.sha256,builds[version][1]);
  assert.ok(raw.browser);
  const again=analyze(raw);
  for(const key of ['checks','cases','calibration','groups','detail','profileStats','measures','chart','memory','total']){
    assert.deepEqual(raw[key],again[key],name+' / '+version+' 重算不一致 · '+key);
  }
  if(name==='audio'||name==='visual'){
    assert.equal(raw.calibration.length,name==='audio'?1:4);
    for(const item of raw.calibration)assert.deepEqual(item.detected,item.expected);
  }
  return raw;
}
function load(out,results){
  assert.deepEqual(results.map(r=>r.id),jobs.map(labelOf));
  const data={};
  for(const [i,job] of jobs.entries()){
    const [name,v]=job,row=results[i];
    const raw=compare(job,read(evidencePath(out,row.evidence)));
    assert.equal(row.version,v);
    assert.equal(row.sha256,raw.sha256);
    assert.deepEqual(row.checks,raw.checks);
    if(name==='soak')data.soak=raw;
    else (data[name]??={})[v]=raw;
  }
  return data;
}
async function runSuites({root,scratch,out,env,log}){
  const chrome=require(env.PLAYWRIGHT_PATH).chromium;
  const label=slug(env.M5_SOAK||'M5-soak-'+Date.now()+'-W'),rows=[],checkerSha256=fingerprint();
  if(!env.M5_SOAK){
    const dir=path.join(home,'reports',label);
    fs.mkdirSync(dir);
    log('W · 20 分钟长测 · '+label);
    await require('./soak.cjs').run(root,scratch,dir,'W',1200,log);
  }
  const bases={TPS:root,W:buildCandidate(root,scratch,{wolf:true,fix:false}).base};
  fs.mkdirSync(path.join(out,'raw'));
  for(const job of jobs){
    const [suite,version,title,,collect]=job;
    const id=labelOf(job),start=Date.now();
    requireSpace(home);
    log(id+' · '+title);
    const row={id,suite,version,title,kind:'current',sha256:builds[version][1],
      checkerSha256,checks:[],errors:[],command:collect?'animwar-m5 / '+id:'复核 '+label+'/soak.json'};
    let browser;
    try{
      if(collect)browser=await chrome.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
      const raw=collect?await collect(browser,bases[version],version,log):perf.loadSoak(home,label);
      const evidence='raw/'+id+'.json',file=path.join(out,evidence);
      put(file,raw);
      row.evidence=evidence;
      row.checks=compare(job,read(file)).checks;
      if(!collect)row.durationMs=Math.round(raw.elapsedMs);
      log(id+' · '+row.checks.filter(c=>c.ok).length+'/'+row.checks.length);
    }catch(err){
      row.errors.push(id+' · '+String(err.stack||err).slice(0,1500));
      log(row.errors[0]);
      if(!collect)throw Error('须先完成 W 长测 · '+row.errors[0]);
    }finally{if(browser)await browser.close()}
    row.durationMs??=Date.now()-start;
    rows.push(row);
  }
  assert.equal(fingerprint(),checkerSha256,'采集期间检测器有变更');
  return rows;
}
module.exports={
  name:'M5 · 真实画面、UI、音频与性能',
  caption:'W 为狼兵候选，TPS 为对照。可切换同一事件、试听总线、放大原画面或定位最长帧。下方表格列出判据、采样条件与校准。',
  limitations:[
    '使用独立 Chrome 进程和临时存储。20 分钟长测只做 W，复核指定长测原件后另跑两版短测。80 ms 为取证线，未设发布门槛。',
    '视听事件在固定游戏步采集。声音来自并联的 Web Audio 分支。切页失焦与音频受控挂起后恢复，未确认后台隐藏或冻结。未测系统混音、扬声器、蓝牙或真机。',
    '触屏尺寸为模拟。CPU 四倍降速不代表手机 GPU 和发热。资源计数无法给出显存字节数。游戏问题登记待 M8 完成后统一处理。'
  ],
  drivers,workParent:root=>path.join(root,'.m9-work'),scenes:()=>[],runSuites,load,
  audit:(out,results)=>require('./display.cjs').display(load(out,results),versions)
};
