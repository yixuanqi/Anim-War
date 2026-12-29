'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {summarize, sha, put, snapshot, verify, slug, evidencePath} = require('../core/model.cjs');
const {validateInputs, compareTape} = require('../core/record.cjs');
const {render} = require('../core/report.cjs');

const row = () => ({id:'a',suite:'s',version:'one',sha256:sha('one'),kind:'current',errors:[],checks:[{id:'x',ok:true}]});
const history = () => ({...row(),id:'b',version:'two',sha256:sha('two'),kind:'history',
  checks:[{id:'x',ok:false},{id:'y',ok:true}],expected:{count:1,idsSha256:sha('["x"]')}});

test('current regression, reproduced negative control and harness error are distinct', () => {
  const r = row();
  const a = summarize([r,history()]);
  assert.equal(a.status,'pass');
  assert.equal(a.breakdown.suite.historicalTriggers,1);
  assert.equal(a.breakdown.suite.historicalExpected,1);
  r.checks[0].ok=false;
  assert.equal(summarize([r,history()]).status,'fail');
  r.errors.push('page failed');
  assert.equal(summarize([r,history()]).status,'error');
});
test('wrong negative control, absent results, duplicate checks and mixed builds fail closed', () => {
  const swapped = history();
  swapped.checks.forEach(c=>{c.ok=!c.ok;});
  for (const rows of [[],[history()],[row(),swapped],[row(),row()],[row(),{...row(),id:'z',sha256:sha('other')}],
    [{...row(),checks:[]}],[{...row(),checks:[{id:'a',ok:1}]}],
    [{...row(),checks:[{id:'z',ok:true},{id:'z',ok:true}]}]]) {
    assert.equal(summarize(rows).status,'error');
  }
});
test('input order, supported event types, state progression and release are checked', () => {
  const on={step:1,action:'down',code:'KeyQ'}, off={step:2,action:'up',code:'KeyQ'};
  validateInputs([on,off],2);
  for (const events of [[on],[off],[on,on,off],[on,{...off,step:3}],[{...on,step:2},{...off,step:1}],
    [{step:1,action:'move',x:NaN,y:1}],[{...on,action:'evaluate'}]]) {
    assert.throws(()=>validateInputs(events,2));
  }
  const sample={schema:1,sha256:sha('p'),inputs:[on,off],samples:[{step:1,x:0},{step:2,x:1}],issues:[]};
  compareTape(sample,structuredClone(sample));
  assert.throws(()=>compareTape(sample,{...sample,sha256:sha('q')}),/sha256/);
  assert.throws(()=>compareTape(sample,{...sample,samples:[sample.samples[0],{step:2,x:0}]}),/step 2/);
  assert.throws(()=>compareTape(sample,{...sample,issues:[{step:2,id:'x'}]}),/issues/);
});
test('relative labels and evidence filenames cannot leave the report', () => {
  for (const v of ['..','a/..','NUL','game:1','C:\\temp','a&del','']) assert.throws(()=>slug(v));
  for (const v of ['../lib','a/../../x','/abs','C:/tmp']) assert.throws(()=>evidencePath(__dirname,v),/不合法/);
});
test('report data stays inert even for an HTML-looking diagnostic', () => {
  const text = '</script><img src=x onerror=alert(1)>';
  assert.ok(!render({errors:[text]}).includes(text));
});
function bundle(t,mutate) {
  const base = path.resolve(__dirname,'../.work');
  fs.mkdirSync(base,{recursive:true});
  const dir=fs.mkdtempSync(path.join(base,'test-'));
  t.after(()=>{
    if (path.dirname(fs.realpathSync(dir))===fs.realpathSync(base) && /^test-\w{6}$/.test(path.basename(dir)))
      fs.rmSync(dir,{recursive:true});
  });
  const r = {...row(),id:'capture-sc-one',evidence:'t.json',source:'capture',checkerSha256:sha('driver')};
  const tape={id:'sc-one',schema:1,sha256:r.sha256,driverSha256:r.checkerSha256,steps:1,samples:[{step:1}],issues:[]};
  const rec={version:'one',kind:r.kind,group:'sc',frameCount:1,tape:r.evidence,sha256:r.sha256};
  const data={schema:1,driverSha256:r.checkerSha256,results:[r],errors:[],recordings:[rec],...summarize([r])};
  mutate?.(tape,data);
  put(path.join(dir,'summary.json'),data);
  put(path.join(dir,'t.json'),tape);
  fs.writeFileSync(path.join(dir,'report.html'),render(data));
  snapshot(dir,['summary.json','t.json','report.html']);
  return dir;
}
test('manifest detects evidence mutation, refuses overwrite', t=>{
  const dir=bundle(t);
  assert.equal(verify(dir).status,'pass');
  assert.throws(()=>put(path.join(dir,'t.json'),{}),/EEXIST/);
  fs.appendFileSync(path.join(dir,'t.json'),' ');
  assert.throws(()=>verify(dir),/已改变/);
});
test('internally inconsistent manifests reject dropped frames, changed issue location and builds', t=>{
  for (const change of [trace=>trace.samples.pop(),trace=>trace.issues.push({step:1}),
    trace=>trace.sha256=sha('different'),(_,s)=>s.recordings[0].frameCount=99,(_,s)=>s.recordings=[]]) {
    assert.throws(()=>verify(bundle(t,change)),/不匹配|缺少录制索引/);
  }
});
