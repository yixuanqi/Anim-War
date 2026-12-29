'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {read,summarize} = require('../../core/model.cjs');
const {inspect} = require('./legacy.cjs');

function sample(suite,version='TPS') {
  const location = {
    B:'D24C/evidence/c0/tuck-B.json',
    tuck24:'D24TPS/evidence/c0/tuck-TPS05.json',
    retreat24:'D24TPS/evidence/c0/retreat-TPS05.json',
    posts:'D24TPS/evidence/posts/post05/posts.json'
  };
  const old = version==='B';
  const doc = read(path.resolve(__dirname,'../../..',location[old?'B':suite]));
  const row = {id:suite+'-'+version,suite,version,sha256:doc.sha256,exitCode:old?1:0,
    kind:old?'history':'current',checks:[],errors:[]};
  return {doc,row};
}

test('historical B and TPS use the same 45 tuck IDs and only B reproduces 37 failure signatures',()=>{
  const b=sample('tuck24','B'), t=sample('tuck24');
  for (const {doc,row} of [b,t]) inspect(row,doc);
  assert.deepEqual(b.row.checks.map(c=>c.id),t.row.checks.map(c=>c.id));
  assert.equal(b.row.checks.filter(c=>!c.ok).length,37);
  assert.equal(summarize([b.row,t.row]).status,'pass');
  // Keep 37 failures but change which solid blocks the first one.
  b.doc.rows[0].blocked=b.doc.failures[0][4]='crate';
  assert.throws(()=>inspect(b.row,b.doc));
});

test('wrong build, page errors, inconsistent exit, truncated report and fabricated motion are invalid',()=>{
  for (const change of [
    (d,r)=>r.exitCode=0, d=>d.errors.push('page error'), d=>d.sha256='f'.repeat(64),
    d=>d.rows.pop(), d=>d.rows[0].after[0]+=1
  ]) {
    const {row,doc}=sample('tuck24','B');
    change(doc,row);
    assert.throws(()=>inspect(row,doc));
  }
});

test('retreat keeps its 20 geometric trials and 7 HUD checks and distinguishes a game regression',()=>{
  const {row,doc}=sample('retreat24');
  inspect(row,doc);
  assert.equal(row.checks.length,27);
  const c=doc.summary[0];
  c.info.x=c.info.a.x;c.info.z=c.info.a.z;c.info.delta=0;
  assert.throws(()=>inspect(row,doc));
  c.ok=false; doc.failures=[c.name]; row.exitCode=1;
  inspect(row,doc);
  assert.equal(summarize([row]).status,'fail');
});

test('four posted and returning observers, guard fire timing and paired inspection window are checked',()=>{
  const {row,doc}=sample('posts');
  inspect(row,doc);
  assert.equal(row.checks.length,33);
  doc.checks[2].detail.shot=123;
  assert.throws(()=>inspect(row,doc));
  doc.checks[2].detail.shot=55;
  doc.pair[1].responses=[];
  doc.checks.at(-1).detail=doc.pair;
  assert.throws(()=>inspect(row,doc));
});
