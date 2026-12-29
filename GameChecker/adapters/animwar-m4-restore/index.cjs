'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,sha,read,put,evidencePath}=require('../../core/model.cjs');
const {requireSpace}=require('../../core/storage.cjs');
const {probe,builds}=require('../animwar-m3/probe.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');

// Leave the pinned M4 drivers and the archived 355-check contract intact.
const suites={
  pages:['双页实测 · 原始单页',1],
  reload:['浏览器刷新、双槽与跨局历史',17],
  integrity:['数值、世界与记忆损坏',11],
  witness:['目击依据与离场顺序',22]
};
const versions=['W','TPS'];
const drivers=['index','../animwar-m3/candidate','../animwar-m3/probe',...Object.keys(suites)]
  .map(name=>path.resolve(__dirname,name+'.cjs'));
const fingerprint=()=>sha(drivers.map(fileSha).join('\n'));
function validate(suite,version,raw){
  assert.equal(raw.version,version);
  assert.equal(raw.sha256,builds[version][1]);
  assert.ok(raw.browser);
  assert.equal(raw.checks.length,suites[suite][1]);
  assert.equal(raw.cases.length,raw.checks.length);
  for(const [i,c] of raw.cases.entries()){
    const r=raw.checks[i];
    assert.ok(c.title&&c.expected&&c.actual&&r.message&&Number.isInteger(c.step)&&c.step>=0);
    assert.equal(c.ok,r.ok);
    assert.equal(c.step,r.step);
    assert.equal(typeof c.ok,'boolean');
  }
}
async function runSuites({root,scratch,out,env,log}){
  const rows=[],driver=fingerprint();
  fs.mkdirSync(path.join(out,'raw'));
  const browser=await require(env.PLAYWRIGHT_PATH).chromium.launch({headless:true,
    executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    for(const version of versions){
      const candidate=version==='W'?buildCandidate(root,scratch,{wolf:true,fix:false}).base:root;
      for(const [suite,[title]] of Object.entries(suites)){
        requireSpace(path.resolve(__dirname,'../..'));
        log(version+' · '+title);
        const start=Date.now(),mod=require('./'+suite+'.cjs');
        const raw=mod.collect?await mod.collect(browser,candidate,version,log):await probe(browser,candidate,version,mod);
        validate(suite,version,raw);
        const id=suite+'-'+version.toLowerCase(),evidence='raw/'+id+'.json';
        put(path.join(out,evidence),raw);
        rows.push({id,version,suite,title,kind:'current',sha256:raw.sha256,checkerSha256:driver,
          checks:raw.checks,errors:[],durationMs:Date.now()-start,evidence,command:'M4 · '+suite});
      }
    }
  }finally{await browser.close()}
  assert.equal(fingerprint(),driver,'复测过程中脚本发生变化');
  return rows;
}

function audit(out,results){
  const get=(version,suite)=>{
    const row=results.find(r=>r.version===version&&r.suite===suite);
    return read(evidencePath(out,row.evidence));
  };
  const browser=get('W','pages').browser;
  const matrix=Object.fromEntries(Object.keys(suites).map(k=>[k,versions.map(v=>get(v,k))]));
  const table=(title,note,columns,rows)=>({title,note,columns:columns.split(' '),rows});
  const row=(cells,ok,group)=>({cells,ok,group});
  function pairs(key,select=()=>true){
    const [w,t]=matrix[key];
    return w.cases.flatMap((a,i)=>{
      const b=t.cases[i];
      assert.equal(a.id,b.id);
      if(!select(a,i))return [];
      const joint=(x,y)=>x===y?x:'W '+x+' / TPS '+y;
      return [row([a.title,joint(a.expected,b.expected),joint(a.actual,b.actual),a.ok?'通过':'异常',b.ok?'通过':'异常'],
        a.ok&&b.ok,a.ok&&b.ok?'均通过':'有异常')];
    });
  }
  const compare='场景 预期 实测 W TPS';
  const result=results.flatMap(r=>r.checks).filter(c=>!c.ok);
  const problems=result.length?[{suite:'两版对照',id:'M4',message:'有 '+new Set(result.map(c=>c.id)).size+
    ' 条不同的检查未通过。下表合并相同观测，版本分别判定，同一问题可触发多条检查。'}]:[];
  const pages=matrix.pages.flatMap((r,j)=>r.traces.map((t,i)=>{
    const {shared,newer,older,again}=t,ok=[older,again].every(e=>e.tick===newer.tick);
    return row([versions[j],i+1,shared.tick,newer.tick,older.tick,again.tick,again.ticks.join(' / '),
      again.ticks.includes(newer.tick)?'是':'否'],ok,versions[j]);
  }));
  const writes=matrix.reload.flatMap((r,j)=>r.rows.map((d,i)=>{
    const fmt=a=>a.map(v=>v??'空').join(' / ');
    return row([versions[j],r.cases[i].title,fmt(d.before),d.writes.map(w=>w.name+(w.denied?'拒写':'')).join(' → '),
      fmt(d.opened),d.label,d.historyLabel,d.reopenTip||'无异常提示'],r.cases[i].ok,versions[j]);
  }));
  const corruption=matrix.integrity.flatMap((r,j)=>r.rows.filter(d=>d.path).map(d=>{
    const val=v=>Array.isArray(v)?v.join('')||'空手记':v;
    return row([versions[j],d.path,val(d.before),val(d.value),d.slot,
      ...[0,1].map(i=>val(d.pause?.slots[i].value)),d.pause?.backupIntact?'保留':'已改写'],
      r.cases.find(c=>c.id===d.id).ok,versions[j]);
  }));
  const tabs=[
    {label:'双页保存',tables:[
      table('同一局在两个页面打开','第一行使用未经改写的正常章和浏览器键鼠。下面三行按指定步号控制游戏，保存后实际刷新。A270 表示 A 局第 270 步。',compare,
        [...pairs('pages'),...pairs('reload',(_,i)=>i>=14)]),
      table('原始单页 · 暂停后读到的进度','每次都用新的浏览器上下文，按 M 自动保存。控制时钟，检查器只读存储。数字均为模拟步。按版本筛选可查看三次独立结果。',
        '版本 轮次 共同起点 新页面 旧页首次暂停 旧页再次暂停 最终双槽 较新进度仍在',pages)
    ]},
    {label:'刷新与历史',tables:[
      table('浏览器刷新后的继续与回顾','A、B、C 为先后开的三局。拒写由隔离环境触发。历史入口通过游戏失联菜单检查，未模拟真实死亡。',compare,pairs('reload',(_,i)=>i<14)),
      table('写入与读取顺序','四个位置依次为主键、槽 0、槽 1、历史。只有与运行时完整快照逐字节相同才显示局名和步号。',
        '版本 场景 保存前 写入顺序 刷新后 继续 回顾 刷新提示',writes)
    ]},
    {label:'存档内容',tables:[
      table('两组合法存档与九次单字段损坏','在隔离副本中改动最新槽的一个字段。期望优先恢复同局健康备用槽。异常样本不代表正常游戏会自行生成坏档。',compare,pairs('integrity')),
      table('继续后立即暂停','在同一步按 M 并读取双槽。负水量组先按 Y 喝水。数值和手记取自实际存档。',
        '版本 字段 原值 注入值 读取槽 暂停后槽0 暂停后槽1 旧备用槽',corruption)
    ]},
    {label:'见闻与离场',tables:[
      table('井台辨认与物资转运','受控观察位置。只有目击发车或拐弯才能认出车。对照听见、背向和隔墙，核对恢复后新增的手记与时间。',compare,pairs('witness',(_,i)=>i<18)),
      table('正常章 · 两车与十二人','连续 36,000 步，分别在离场前、当步和下一步重新载入。',compare,pairs('witness',(_,i)=>i>=18))
    ]}
  ];
  return {browser,problems,tabs};
}
module.exports={name:'M4 复测 · 进度、资源与见闻',workParent:root=>path.join(root,'.m9-work'),
  scenes:()=>[],drivers,runSuites,audit,validate,fingerprint,suites,versions,
  caption:'W 与 TPS 各 51 项补充检查。检查数含同一现象的不同复现方式，原 M4 的 355 项另计。',
  limitations:[
    '同源隔离浏览器，两个页面依序保存。以旧页面未主动回退时不应静默覆盖较新进度为判据。未测不同设备、断电或同时写入。',
    '拒写采用同步异常。数值、岸别与记忆损坏为单字段注入。六组见闻指定观察位置，离场检查只覆盖无干预路线。',
    '原始单页双页复验仅控制时钟。其他场景在 QA 入口步进，不更改正式游戏和玩家存档。'
  ]};
