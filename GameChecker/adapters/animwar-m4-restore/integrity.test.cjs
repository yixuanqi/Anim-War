'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {environment}=require('../../core/run.cjs');
const {probe}=require('../animwar-m3/probe.cjs');
const integrity=require('./integrity.cjs');

test('TPS continues both intact snapshots and exposes six single-field recovery gaps',async()=>{
  const {env,chromium}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  let result;
  try{result=await probe(browser,path.resolve(__dirname,'../../..'),'TPS',integrity)}
  finally{await browser.close()}
  const failures=data=>integrity.analyze(data).cases.filter(c=>!c.ok).map(c=>c.id);
  const find=(data,id)=>data.rows.find(r=>r.id===id);
  const gaps=['water','roll','energy','bank','premature','forgotten'];
  assert.deepEqual(failures(result),gaps);
  assert.equal(result.cases.length,11);
  for(const r of result.rows){
    assert.ok(r.exact&&r.loaded&&r.sameRun&&r.preserved);
    if(!gaps.includes(r.id))continue;
    assert.equal(r.slot,1);
    assert.equal(r.issue,'');
    assert.equal(r.pause.pointer,'0');
    assert.equal(r.pause.backupIntact,false);
    assert.deepEqual(r.pause.slots,[{step:r.actualStep,value:r.id==='water'?-2:r.value},
      {step:r.actualStep,value:r.value}]);
  }
  assert.match(find(result,'water').pause.status,/精力 100.*水 -2/);
  assert.match(find(result,'roll').pause.status,/绷带 2/);
  assert.match(find(result,'energy').pause.status,/精力 101/);
  assert.ok(find(result,'energy').next.energy<=100);
  assert.match(find(result,'bank').preview,/已经过了河/);
  assert.equal(find(result,'premature').pause.heard,true);
  assert.equal(find(result,'premature').pause.known,null);
  assert.equal(find(result,'forgotten').pause.heard,false);
  assert.equal(find(result,'forgotten').pause.known,32760);

  const altered=structuredClone(result);
  find(altered,'clean').sameRun=false;
  find(altered,'heard').pause.heard=false;
  find(altered,'ammo').issue='';
  find(altered,'grain').preserved=false;
  find(altered,'bridge').pause.backupIntact=false;
  assert.equal(failures(altered).length,11);
  find(altered,'water').value=0;
  assert.throws(()=>integrity.analyze(altered),assert.AssertionError);
  altered.rows.pop();
  assert.throws(()=>integrity.analyze(altered),/不完整/);
  assert.deepEqual(integrity.analyze(result).checks,result.checks);
});
