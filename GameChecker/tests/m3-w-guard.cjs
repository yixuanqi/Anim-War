'use strict';
// Validate a local W build against the archived W checks. Never substitute a
// previous run when the new candidate's own certificate or browser data is absent.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {read,put,fileSha,slug,summarize,snapshot,verify}=require('../core/model.cjs');
const {render}=require('../core/report.cjs');
const {builds}=require('../adapters/animwar-m3/probe.cjs');
const repo=path.resolve(__dirname,'../..'),w=path.join(repo,'D24W'),candidate=builds.WRise[1];
const [work,tag='M3-W-guard',trial='m3w']=process.argv.slice(2);
const dir=path.join(repo,'GameChecker/reports',slug(tag));
function check({verified,wolf,terrain,execution}){
  assert.equal(execution.sha256,candidate);
  assert.ok(execution.complete&&execution.full&&execution.sourceUnchangedSinceStart);
  assert.deepEqual(execution.failures,[]);
  assert.equal(execution.results['raw-world'].exit,1);
  assert.equal(execution.results['raw-art'].exit,1);
  for(const [name,doc] of Object.entries({verified,wolf,terrain})){
    const original=read(path.join(w,'evidence',name+'.json'));
    assert.equal(original.sha256,builds.W[1]);
    assert.deepEqual(doc,{...original,sha256:candidate});
  }
  assert.equal(wolf.driver,fileSha(path.join(w,'qa/wolf-check.cjs')));
  assert.equal(verified.failures,0);
  assert.equal(Object.values(verified.nodeChecks).reduce((s,v)=>s+v,0),297);
  assert.equal(Object.keys(verified.executions).length,28);
  assert.equal(wolf.checks.length,27);assert.deepEqual(wolf.errors,[]);
  assert.equal(terrain.measured.length,49);assert.deepEqual(terrain.fail,[]);assert.deepEqual(terrain.errors,[]);
  const row=(id,title,checks)=>({id,title,suite:id,kind:'current',version:'WRise',sha256:candidate,
      evidence:'raw/'+id+'.json',errors:[],checks,command:'node GameChecker/tests/m3-w-guard.cjs'});
  const rows=[
    row('verified','W 候选完整保护',Object.entries(verified.executions).map(([id,v])=>
      ({id,ok:v===0&&execution.results[id].exit===0,detail:execution.results[id].seconds}))),
    row('wolf','狼兵动作与警戒',wolf.checks.map(c=>({id:c.name,ok:c.pass,detail:c.metric}))),
    row('terrain','坡地基座与低位射线',terrain.measured.map(o=>({id:o.name,ok:o.rayHoles===0&&o.gap<=.01,detail:o})))
  ];
  const data=JSON.parse(JSON.stringify(rows));
  assert.equal(summarize(data).status,'pass');
  return data;
}
if(work && work!=='--from'){
  const cwd=path.resolve(work),base=path.join(cwd,'evidence/protection',slug(trial)+'-river');
  assert.equal(fileSha(path.join(cwd,'dist/river.html')),candidate);
  const bundle={verified:read(path.join(base,'verified.json')),execution:read(path.join(base,'summary.json')),
    wolf:read(path.join(cwd,'wolf.json')),terrain:read(path.join(cwd,'terrain.json'))};
  const results=check(bundle);
  const data={schema:1,adapter:'w-rise-guard',mode:'run',name:'W 起身修复候选 · 独立复核',label:tag,
    errors:[],recordings:[],results,...summarize(results),environment:{browser:'Chrome '+bundle.terrain.chrome},
    runCommand:'node GameChecker/tests/m3-w-guard.cjs',limitations:['只复核独立实跑的保护证书与测量数据。原样历史诊断退出 1，不计入通过。',
      '与 W 存档逐字段比较，仅构建散列变化。未重新执行 W 的长时穿模录像。']};
  fs.mkdirSync(dir);fs.mkdirSync(path.join(dir,'raw'));
  const files=['summary.json','report.html'];
  for(const [name,obj] of Object.entries(bundle)){
    files.push('raw/'+name+'.json');put(path.join(dir,files.at(-1)),obj);
  }
  put(path.join(dir,'summary.json'),data);
  fs.writeFileSync(path.join(dir,'report.html'),render(data),{flag:'wx'});
  snapshot(dir,files);
}
const data=verify(dir);
const bundle=Object.fromEntries(['execution','verified','wolf','terrain'].map(k=>[k,read(path.join(dir,'raw',k+'.json'))]));
assert.deepEqual(data.results,check(bundle));
console.log(tag,data.status,data.stats.current);
