'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,sha,read}=require('../../core/model.cjs');
const {requireSpace}=require('../../core/storage.cjs');
const {probe,builds}=require('../animwar-m3/probe.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const {runLegacy}=require('./legacy.cjs');
const {compare}=require('./commit-probe.cjs');
const titles={world:'断桥时序、占位与逐步差异',ledger:'粮袋、人物、见闻与物资收支',saves:'读写失败与跨局恢复'};
const drivers=['index.cjs','legacy.cjs','commit-probe.cjs','display.cjs','../../core/ledger.cjs',
  '../animwar-m3/candidate.cjs','../animwar-m3/probe.cjs',...Object.keys(titles).map(k=>k+'.cjs')]
  .map(f=>path.resolve(__dirname,f));
const expected={
  world:{'duplicate-bridge-close':'world-deck-resume-once'},
  ledger:{'cloned-bag':'count','double-patient':'manifest','false-recall':'unwitnessed','double-debit':'balance/roll'},
  saves:{'old-key-pollution':'save:resume:legacy'}
};
const plans={
  world:['deck','ford','bank','far'].flatMap(p=>['walk','wait','split','resume'].map(m=>p+'-'+m)),
  ledger:['gauze','flask','pressure','risk'],
  saves:'first second resume missing-pointer latest broken version incompatible new-run origin rotate history write-denied pointer-denied first-write-denied first-denied'.split(' ')
};
function validate(name,raw,version){
  assert.equal(raw.version,version);
  assert.equal(raw.sha256,builds[version][1]);
  assert.deepEqual(raw.cases.map(c=>c.id),plans[name],'观测集合不完整 '+name);
  assert.deepEqual(raw.calibration.map(c=>c.id),Object.keys(expected[name]));
  for(const c of raw.calibration){
    assert.deepEqual(c.expected,[expected[name][c.id]]);
    assert.deepEqual(c.detected,c.expected,'故障校准失败 '+c.id);
    assert.ok(Number.isSafeInteger(c.step)&&c.step>=0);
  }
  assert.equal(raw.checks.length,({world:136,ledger:21,saves:72})[name]);
  assert.ok(raw.checks.every(c=>c.message&&Number.isInteger(c.step)&&typeof c.ok==='boolean'));
}
function audit(out,results){
  function load(suite){
    const row=results.find(r=>r.kind==='current'&&r.suite===suite);
    return read(path.join(out,row.evidence));
  }
  return require('./display.cjs')({world:load('world'),ledger:load('ledger'),saves:load('saves'),
    matrix:load('transport24').matrix,routes:load('routes').routes,results});
}
function adapter(variant){
  return {
    name:'世界、剧情与存档 · '+variant,
    workParent:root=>path.join(root,'.m9-work'),scenes:()=>[],drivers,audit,
    caption:'同局逐步对照与故障恢复。旧版异常、6 个校准反例和独立补救实验均与当前断言分开统计。',
    limitations:[
      '种子 38293，固定 30 Hz。桥下、井台观察、补给和重伤使用受控初态。等待提示与存档时间戳允许不同。',
      '运输前段只核对总量和携带者，车队交接段使用原生袋号。见闻抽查井台与引擎声，未遍历所有角色记忆和任务分支。',
      '主键拒写为隔离浏览器的同步故障。未模拟进程崩溃、并发标签页、真实设备断电和完整战役。未修改发行版。'
    ],
    async runSuites(options){
      const {root,out,scratch,env,log}=options;
      const fingerprint=sha(drivers.map(fileSha).join('\n'));
      const candidate=variant==='W'?buildCandidate(root,scratch,{wolf:true,fix:false}).base:root;
      const rows=await runLegacy({...options,candidate,variant});
      requireSpace(path.dirname(path.dirname(out)));
      const browser=await require(env.PLAYWRIGHT_PATH).chromium.launch({headless:true,executablePath:env.CHROME_PATH,
        args:['--enable-unsafe-swiftshader']});
      try{
        for(const [name,title] of Object.entries(titles)){
          log('M4 · '+variant+' · '+title);
          const start=Date.now();
          const raw=await probe(browser,candidate,variant,require('./'+name+'.cjs'));
          const evidence='raw/'+name+'.json';
          const row={id:'m4-'+name,kind:'current',suite:name,version:variant,title,checks:raw.checks,errors:[],
            evidence,command:'QA · '+name,sha256:raw.sha256,checkerSha256:fingerprint};
          try{
            validate(name,raw,variant);
            if(name==='saves'&&raw.checks.filter(c=>!c.ok).map(c=>c.id).join() === 'save:first-denied:commit')
              raw.trial=await compare(browser,candidate,variant,raw);
          }catch(e){row.errors.push(e.message)}
          fs.writeFileSync(path.join(out,evidence),JSON.stringify(raw),{flag:'wx'});
          rows.push({...row,durationMs:Date.now()-start});
        }
      }finally{await browser.close()}
      assert.equal(sha(drivers.map(fileSha).join('\n')),fingerprint,'运行期间检测脚本发生改变');
      return rows;
    }
  };
}
module.exports={...adapter('W'),adapter,validate};
