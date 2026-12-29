'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {fileSha,read,slug,evidencePath}=require('../../core/model.cjs');
const {distribution,groupFrames,thresholdMs,hotspots}=require('../../core/timing.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const bench=require('./bench.cjs'),soak=require('./soak.cjs');
const scenes=['queue','inspection','transfer','injury','bed','contact'];
const starts=[11935,12424,14800,18850,31800,12424];
const names={queue:'桥头排队',inspection:'查验',transfer:'井台转粮',injury:'北坡伤员',bed:'装载伤员',contact:'遭遇警卫'};
function result(){
  const checks=[],cases=[];
  function add(id,title,step,ok,expected,actual,detail){
    assert.equal(typeof ok,'boolean');
    cases.push({id,title,step,expected,actual,ok});
    checks.push({id:'performance/'+id,message:title+' · '+actual,step,ok,detail});
  }
  return {checks,cases,add};
}
function analyze(raw){
  const {runs,environment:env,profile}=raw;
  assert.equal(raw.smoke,false,'短调试不能作为正式基准');
  assert.deepEqual(raw.errors,[]);
  assert.deepEqual(env.viewport,[1920,1080]);
  assert.ok(env.ready>0&&env.load>0&&env.raf>0&&env.menu.page==='start'&&env.renderer);
  assert.equal(raw.throttle,4);
  assert.deepEqual(runs.map(r=>r.name),['first','steady',...Array(10).fill('restart'),
    'plain','monitor','encode','encode','monitor','plain','calibration',...Array(6).fill('native'),...Array(6).fill('throttle')]);
  const detail=runs.map(bench.describeRun);
  const by=name=>runs.filter(r=>r.name===name);
  const {checks,cases,add}=result();
  const first=runs[0],steady=runs[1],restarts=by('restart');
  assert.ok(first.elapsed>=2200&&steady.elapsed>=6000&&restarts.every(r=>r.elapsed>=700));
  add('enter','从开始菜单首次入场',first.entered.tick,first.entered.tick===0&&!first.entered.page&&
    first.end.tick>0&&steady.end.tick>first.end.tick&&steady.end.calls>0,'画面提交，世界时钟推进',
    '菜单就绪 '+env.ready+' ms · 入场首帧 '+first.frames[0]+' ms · 稳态结束于 '+steady.end.tick+' 步',
    {before:first.before,entered:first.entered,end:steady.end});
  const keys=['g','t','actors','children'];
  const fixed=restarts.map(r=>keys.map(k=>r.end[k]));
  const failure=restarts.findIndex((r,i)=>r.entered.tick!==0||r.entered.page||r.end.tick<=0||
    r.end.page||fixed[i].some((n,j)=>n!==fixed[0][j]));
  add('restart','连续重开十次',failure<0?10:failure+1,failure<0,'重开后时钟归零，几何、纹理、角色和场景节点数量稳定',
    failure<0?'10 次稳定，几何 '+fixed[0][0]+'，纹理 '+fixed[0][1]:'第 '+(failure+1)+' 次出现差异',{keys,fixed});
  for(const mode of ['native','throttle']){
    const rows=by(mode);
    assert.deepEqual(rows.map(r=>r.scene),scenes);
    assert.deepEqual(rows.map(r=>r.entered.tick),starts,'起始快照错误');
    assert.ok(rows.every(r=>r.elapsed>=1600&&r.action==='scene'&&r.entered.canvas.join()==='1920,1080'));
    const bad=rows.find(r=>r.entered.page||r.end.tick<=r.entered.tick||!r.entered.calls||
      (r.end.page&&r.end.page!=='dead'));
    add(mode,mode==='native'?'原速六场景':'CPU 四倍降速六场景',bad?.entered.tick??0,!bad,'切换后有绘制与世界更新',
      bad?names[bad.scene]+' 未推进':'六处均推进，包含第一帧',rows.map(r=>[r.scene,r.entered.tick,r.end.tick,r.frames[0]]));
  }
  assert.ok(raw.beforeThrottle>env.load&&raw.beforeThrottle>by('native').at(-1).requested&&
    raw.throttleReady>=raw.beforeThrottle&&by('throttle')[0].requested>=raw.throttleReady-.001);
  assert.ok(profile.hot.samples&&profile.hot.top.length&&profile.traceInfo.events>0);
  assert.deepEqual(hotspots(profile.input),profile.hot);
  const profileStats=bench.describeRun(profile.scene);
  const worst=detail.filter(r=>r.name==='throttle').reduce((a,b)=>a.max>=b.max?a:b);
  assert.equal(profileStats.scene,worst.scene);
  const control=by('calibration')[0],d=distribution(control.frames);
  assert.ok(control.action==='stall'&&control.actionMs>=134&&d.first?.index<=1,'人工卡顿未命中');
  const calibration={id:'stall',actionMs:control.actionMs,limitMs:thresholdMs,detected:d.first};
  const extra=by('encode');
  assert.ok(extra.every(r=>r.bytes>1024&&r.codec&&r.monitored)&&by('plain').every(r=>!r.monitored));
  const groups=groupFrames(runs.filter(r=>r.name!=='calibration'),r=>r.name);
  return {...raw,checks,cases,detail,groups,calibration,profileStats};
}
async function collect(browser,root,version,log){
  return analyze(await bench.collect(browser,root,version,log));
}

function memoryTrend(rows){
  // Compare the identical first pose of each queue cycle. The first three
  // cycles warm caches. A growing count is evidence to investigate, not a
  // measurement of memory bytes or by itself proof of a leak.
  const marks=rows.filter(r=>r.name==='queue').map(r=>({elapsed:r.elapsed,g:r.first[5],t:r.first[6]}));
  const drift=key=>{
    const warmed=marks.slice(3).map(m=>m[key]);
    const size=Math.floor(warmed.length/3);
    if(size<2)throw Error('稳定段不足');
    const floors=[0,1,2].map(i=>Math.min(...warmed.slice(i*size,i===2?undefined:(i+1)*size)));
    return {floors,growing:floors[0]<floors[1]&&floors[1]<floors[2],min:Math.min(...warmed),max:Math.max(...warmed)};
  };
  return {marks,geometry:drift('g'),texture:drift('t')};
}
function analyzeSoak(raw){
  assert.equal(raw.version,'W');
  assert.equal(raw.sha256,builds.W[1]);
  assert.equal(raw.scenesSha,soak.scenesSha);
  assert.equal(raw.driver,fileSha(require.resolve('./soak.cjs')));
  assert.deepEqual(raw.errors,[]);
  assert.deepEqual(raw.environment.canvas,[1920,1080]);
  assert.deepEqual(raw.environment.viewport,[1920,1080]);
  assert.ok(raw.environment.renderer&&raw.environment.dpr===1);
  assert.ok(raw.seconds===1200&&raw.elapsedMs>=1200000&&raw.elapsedMs<1210000&&
    Date.parse(raw.finished)-Date.parse(raw.started)>=1199000,'缺少完整的 20 分钟采样');
  let previous=0;
  const {checks,cases,add}=result();
  const chart=raw.rows.map((row,i)=>{
    const d=distribution(row.frames);
    assert.equal(row.name,scenes[i%scenes.length]);
    assert.equal(row.first[0],starts[i%scenes.length],'长测起始快照错误');
    assert.ok(d.durationMs-row.frames.at(-1)<5500.01&&
      (d.durationMs>=5499.99||row.last[1]),'持续时间与切换条件不符');
    assert.ok(Math.abs(d.durationMs-(row.elapsed-previous))<1,'间隔与分段时钟不一致');
    assert.ok([row.first,row.last].every(r=>r.length===8&&Number.isSafeInteger(r[0])&&
      Number.isInteger(r[5])&&r[5]>0&&Number.isInteger(r[6])&&r[6]>0));
    const start=previous;
    previous=row.elapsed;
    return {name:row.name,start,end:row.elapsed,p50:d.p50,p95:d.p95,p99:d.p99,max:d.max,long:d.count,n:d.n,
      first:d.firstFrame,peak:d.peak,geom:row.last[5],texture:row.last[6],from:row.first[0],to:row.last[0]};
  });
  assert.ok(Math.abs(previous-raw.elapsedMs)<.01);
  const groups=groupFrames(raw.rows,r=>r.name),total=distribution(raw.rows.flatMap(r=>r.frames));
  const bad=raw.rows.find(r=>r.hidden||r.first[1]||r.last[0]<=r.first[0]||
    (r.last[1]&&(r.last[1]!=='dead'||r.last[4]>0)));
  add('soak','W 连续运行 20 分钟',bad?.first[0]??0,!bad,'场景按序绘制且推进',
    bad?'采样异常 · '+bad.name:chart.length+' 段 · '+total.n+' 帧',{total,groups,bad:bad?.name??null});
  const memory=memoryTrend(raw.rows);
  add('growth','同一位置资源计数趋势',0,!memory.geometry.growing&&!memory.texture.growing,
    '暖机后三个时段的几何或纹理最小值不持续升高',
    '几何 '+memory.geometry.floors.join(' / ')+' · 纹理 '+memory.texture.floors.join(' / '),
    {geometry:memory.geometry,texture:memory.texture});
  return {...raw,checks,cases,chart,total,groups,memory};
}
function loadSoak(home,label){
  const dir=path.join(home,'reports',slug(label)),file=evidencePath(dir,'soak.json');
  const manifest=read(evidencePath(dir,'manifest.json'));
  assert.equal(manifest.sha256,fileSha(file),'长测数据不完整');
  return analyzeSoak(read(file));
}
module.exports={analyze,collect,analyzeSoak,loadSoak,memoryTrend,scenes,names};
