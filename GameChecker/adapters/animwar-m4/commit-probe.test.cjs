'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {environment}=require('../../core/run.cjs');
const {probe,build}=require('../animwar-m3/probe.cjs');
const {compare}=require('./commit-probe.cjs');
const saves=require('./saves.cjs');

test('QA-only marker ordering eliminates just the uncommitted first continue entry',async()=>{
  const {env,chromium}=environment(),root=path.resolve(__dirname,'../../..');
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const original=await probe(browser,root,'TPS',saves),snapshot=JSON.stringify(original);
    const result=await compare(browser,root,'TPS',JSON.parse(snapshot));
    assert.equal(JSON.stringify(original),snapshot);
    assert.equal(build(root,'TPS').sha256,result.sha256);
    assert.notEqual(result.signature.original,result.signature.replacement);
    assert.deepEqual(result.baseline.failed,['save:first-denied:commit']);
    assert.deepEqual(result.experiment.failed,[]);
    assert.equal(result.unchanged.length,15);
    for(const id of ['first-write-denied','pointer-denied','history','missing-pointer'])
      assert.ok(result.unchanged.includes(id));
    assert.equal(result.experiment.observed.label,'');
    assert.equal(result.experiment.observed.alternateChanged,false);
    assert.deepEqual(JSON.parse(JSON.stringify(result)),result);
    original.checks[0].ok=false;
    await assert.rejects(compare(browser,root,'TPS',original),/原版观测与报告不一致/);
  }finally{await browser.close()}
});
