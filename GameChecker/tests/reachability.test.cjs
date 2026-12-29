'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {connectivity}=require('../core/reachability.cjs');
const {evaluate}=require('../adapters/animwar-m3/index.cjs');
const {read}=require('../core/model.cjs');
const path=require('node:path');

test('coincident layers, unreachable cells, one-way egress and dead ends stay distinct',()=>{
  const result=connectivity([[1,2],[0],[],[1],[5],[4],null],0);
  assert.deepEqual(result.states,['both','both','onlyIn','onlyOut','unlinked','unlinked',null]);
  assert.deepEqual(result.counts,{both:2,onlyIn:1,onlyOut:1,unlinked:2});
  assert.throws(()=>connectivity([[1],null],0));
  assert.throws(()=>connectivity([null],0));
});
test('losing one fault, swapping the positive control or dropping steps invalidates calibration',()=>{
  const get=()=>read(path.resolve(__dirname,'../reports/M3/raw/paths.json'));
  for(const change of [
    data=>data.cases.pop(),
    data=>data.cases.at(-1).checks.forEach(c=>c.ok=true),
    data=>data.cases.at(-1).checks.find(c=>!c.ok).id='another-rule',
    data=>data.cases[0].kind='injected',
    data=>data.cases[1].frames.splice(2,1)
  ]){
    const data=get();change(data);
    assert.throws(()=>evaluate('paths',data));
  }
});
test('failure of an unmodified traversal is a failed product check',()=>{
  const data=read(path.resolve(__dirname,'../reports/M3/raw/paths.json'));
  data.cases[0].checks[0].ok=false;
  const result=evaluate('paths',data);
  assert.equal(result.length,116);
  assert.equal(result.filter(r=>!r.ok).length,1);
});
