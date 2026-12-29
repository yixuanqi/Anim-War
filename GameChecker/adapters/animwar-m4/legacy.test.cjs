'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {read,summarize} = require('../../core/model.cjs');
const {inspect} = require('./legacy.cjs');

function sample(suite,version='TPS') {
  const paths = {
    bridge:version==='C'?'D24D/evidence/bridge/c-red':'D24TPS/evidence/bridge/d-repeat',
    steps:'D24TPS/evidence/bridge/steps', guard:'D24TPS/evidence/bridge/guard',
    transport24:'D24TPS/evidence/haul/transport', routes:'D24TPS/evidence/routes/release05/routes',
    continuity:'D24TPS/evidence/banks/continuity'
  };
  const doc = read(path.resolve(__dirname,'../../..',paths[suite]+'.json'));
  const reference = suite==='routes' ? structuredClone(doc) : undefined;
  if (reference) doc.label='m4';
  const row = {id:suite+'-'+version,suite,version,sha256:doc.sha256,checkerSha256:doc.driverSHA,
    kind:version==='C'?'history':'current',exitCode:0,errors:[],checks:[]};
  return {doc,row,check:()=>inspect(row,doc,reference)};
}

test('C reproduces both A06 and A07 only with the original bridge states',()=>{
  const {doc,row,check}=sample('bridge','C');
  check();
  assert.deepEqual(row.errors,[]);
  assert.deepEqual(row.checks.filter(c=>!c.ok).map(c=>c.id),['chapter still open','fall over occupied ford']);
  const current=sample('bridge');
  current.check();
  assert.equal(summarize([row,current.row]).status,'pass');
  doc.summary.occupied.solid=true;
  check();
  assert.ok(row.errors.length);
});

test('six current suites have their complete rosters',()=>{
  const rows=[];
  for (const [suite,n] of Object.entries({bridge:2,steps:11,guard:51,continuity:14,transport24:41,routes:7})) {
    const {row,check}=sample(suite);
    check();
    assert.equal(row.checks.length,n);
    rows.push(row);
  }
  assert.equal(summarize(rows).status,'pass');
});

test('guard enforces exact test names, report integrity and distinguishes real failure',()=>{
  for (const change of [
    d=>d.tests[9].name=d.tests[10].name,d=>d.tests.pop(),d=>d.errors.push('error'),
    d=>d.sha256='0'.repeat(64),d=>d.summary.tests--,d=>d.tests[9].pass=false
  ]) {
    const {doc,check}=sample('guard');
    change(doc);
    assert.throws(check);
  }
  const {doc,row,check}=sample('guard');
  row.version='W';
  assert.throws(check);
  row.version='TPS';
  doc.tests[9].pass=false;
  doc.failures=[doc.tests[9].name];
  doc.summary.failures=1;
  row.exitCode=1;
  check();
  assert.equal(summarize([row]).status,'fail');
});

test('bridge steps require live saves and matching player and river states',()=>{
  for (const change of [d=>delete d.slots.fight,d=>d.slots.hold.player.hp--,
    d=>d.slots.warn.river.phase='open',d=>d.summary.exits.KeyW.side='south']) {
    const {doc,check}=sample('steps');
    change(doc);
    assert.throws(check);
  }
});

test('transport rejects missing resumes and inconsistent measurements even on a green summary',()=>{
  for (const change of [m=>m.pop(),m=>m[3].saves.pop(),m=>m[4].unequal++,m=>m[1].points--,
    m=>m[2].cancelled=0,m=>m[9].delivered++,m=>m[6].maxDist++]) {
    const {doc,check}=sample('transport24');
    change(doc.matrix);
    assert.throws(check);
  }
});

test('routes detect changes before a matching ending and reject the wrong F04 source',()=>{
  const {doc,row,check}=sample('routes');
  doc.prefix[0].hp--;
  doc.routes.east.log.pop();
  check();
  assert.deepEqual(row.checks.filter(c=>!c.ok).map(c=>c.id),['F04 prefix','east']);
  assert.equal(summarize([row]).status,'fail');
  doc.oldKeysSHA='f'.repeat(64);
  assert.throws(check);
});
