'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {environment}=require('../../core/run.cjs');
const {probe}=require('../animwar-m3/probe.cjs');
const saves=require('./saves.cjs');

test('checkpoint fixtures verify the real continue and history handlers, including a refused first marker',async()=>{
  const {env,chromium}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  let report;
  try{report=await probe(browser,path.resolve(__dirname,'../../..'),'TPS',saves)}
  finally{await browser.close()}
  const failures=data=>saves.analyze(data).checks.filter(c=>!c.ok).map(c=>c.id);
  const row=(data,id)=>data.rows.find(r=>r.id===id);
  const known='save:first-denied:commit';
  assert.deepEqual(failures(report),[known]);
  assert.equal(report.cases.length,16);
  assert.equal(report.legacyCount,88);
  assert.equal(row(report,'first-denied').tick,270);
  assert.match(row(report,'first-denied').label,/继续/);
  assert.deepEqual(report.polluted,[report.mutation]);
  assert.deepEqual(report.calibration[0].detected,['save:resume:legacy']);
  const copy=structuredClone(report);
  row(copy,'resume').changed=report.polluted;
  row(copy,'missing-pointer').slot=0;
  row(copy,'latest').tip='';
  row(copy,'broken').preserved=false;
  row(copy,'version').inputReset=false;
  row(copy,'incompatible').saved=true;
  row(copy,'origin').sameRun=false;
  row(copy,'history').exact=false;
  row(copy,'first-write-denied').label='继续';
  assert.deepEqual(failures(copy),[
    'save:resume:legacy','save:missing-pointer:record','save:latest:notice','save:broken:preserve',
    'save:version:input','save:incompatible:block','save:origin:record','save:history:record',
    'save:first-write-denied:commit',known
  ]);
  copy.polluted=[];
  assert.deepEqual(saves.analyze(copy).calibration[0].detected,[]);
  row(copy,'pointer-denied').denied=0;
  assert.throws(()=>saves.analyze(copy),/未触发拒写/);
  copy.rows.pop();
  assert.throws(()=>saves.analyze(copy),/不完整/);
  assert.deepEqual(failures(report),[known]);
});
