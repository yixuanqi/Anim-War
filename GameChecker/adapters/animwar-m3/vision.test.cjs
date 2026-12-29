'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {compare,opportunity}=require('../../core/perception.cjs');
const {environment}=require('../../core/run.cjs');
const {probe}=require('./probe.cjs');
const vision=require('./vision.cjs');

test('qualifying sight must be continuous and cannot inherit a glimpse before occlusion',()=>{
  const options={eligible:r=>r.visible,recognised:r=>r.seen,budget:3};
  const f=[true,true,false,true,true,true,true].map((visible,i)=>({step:i+1,visible,seen:i===0||i===6}));
  assert.throws(()=>opportunity(f.slice(0,5),options),/观察窗口/);
  assert.deepEqual(opportunity(f,options),{first:4,due:6,seen:7,longest:4,ok:false});
  f[5].seen=true;
  assert.equal(opportunity(f,options).ok,true);
});
test('sampling gaps and duplicate rules are errors, recurring violations have one first step',()=>{
  const frames=[1,2,3].map(step=>({step}));
  assert.throws(()=>compare(frames.slice(1)),/序列/);
  const {checks,forbid}=compare(frames);
  forbid('x',r=>r.step>1,'bad');
  assert.equal(checks[0].step,2);
  assert.equal(checks[0].detail.count,2);
  assert.throws(()=>forbid('x',()=>false,''),/无效/);
});

test('an incomplete scene list cannot stand for a completed diagnostic',()=>{
  assert.throws(()=>vision.analyze({hz:30,cases:[]}),/场景/);
  assert.throws(()=>vision.analyze({hz:30,cases:Array(16).fill({id:'wall'})}),/场景/);
});

// Opt in to an additional live pass. Normal unit tests do not launch Chrome.
if(process.env.GC_VERIFY_VISION==='1')test('real perception update separates line of sight, gun safety, hearing and reports',async()=>{
  const {env,chromium}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  let data;
  try{
    data=await probe(browser,path.resolve(__dirname,'../../..'),'TPS',vision);
  }finally{await browser.close()}
  const failures=c=>c.checks.filter(v=>!v.ok).map(v=>v.id);
  const current=data.cases.filter(v=>v.kind==='current');
  assert.equal(current.length,13);
  assert.equal(current.flatMap(c=>c.checks).length,26);
  for(const c of current)assert.deepEqual(failures(c),[],c.id);
  assert.deepEqual(data.cases.filter(c=>c.kind==='injected').map(c=>[c.id,failures(c)]),[
    ['blind',['sight/recognise']],['xray',['sight/wall']],['stale',['relay/stale']]
  ]);
  const find=(d,id)=>d.cases.find(c=>c.id===id);
  // Modify only a detached real trace. A hidden target cannot update the last
  // point without another report. A friendly in the line cannot grant a shot.
  const copy=structuredClone(data);
  const lost=find(copy,'east-loss').frames.find(f=>f.visible===0);
  lost.fx=lost.x;
  find(copy,'ally').frames.at(-1).fire=true;
  find(copy,'sound').frames[0].source='see';
  const bad=vision.analyze(copy);
  assert.deepEqual(failures(find(bad,'east-loss')),['sight/ghost']);
  assert.deepEqual(failures(find(bad,'ally')),['sight/ally']);
  assert.deepEqual(failures(find(bad,'sound')),['sight/wall','sight/hearing']);
  assert.deepEqual(failures(find(vision.analyze(data),'east-loss')),[]);
  for(const r of find(copy,'open').frames)r.active=false;
  assert.throws(()=>vision.analyze(copy),/观察窗口/);
});
