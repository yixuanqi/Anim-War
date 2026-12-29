'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {verify, summarize} = require('../core/model.cjs');
const {replaySources} = require('../core/run.cjs');
const {capture, compareTape} = require('../core/record.cjs');

const digest = value => createHash('sha256').update(value).digest('hex');
const game = '<canvas></canvas>', sha256 = digest(game), driverSha256 = digest('driver');
const scene = {group:'move',version:'v1',kind:'current',fps:20,steps:2,
  viewport:{width:640,height:360},seed:42,fixture:{save:{level:2}}};

// Write the v1 wire format directly. A future writer/reader pair changing together
// must still read this fixture without the original game, browser or video encoder.
function archive(t, change = () => {}) {
  const base = path.join(fs.realpathSync(path.join(__dirname,'..')),'.work');
  fs.mkdirSync(base,{recursive:true});
  assert.equal(fs.realpathSync(base),base);
  const dir = fs.mkdtempSync(path.join(base,'m8-contract-'));
  t.after(() => {
    assert.equal(fs.realpathSync(dir),dir);
    assert.equal(path.dirname(dir),base);
    assert.match(path.basename(dir),/^m8-contract-\w{6}$/);
    fs.rmSync(dir,{recursive:true,maxRetries:2});
  });
  const {group,version,kind,...header} = scene;
  const tape = {schema:1,id:'move-v1',sha256,driverSha256,...header,
    inputs:[{step:1,action:'down',code:'KeyA'},{step:2,action:'up',code:'KeyA'}],
    samples:[{step:1,state:{x:1}},{step:2,state:{x:1}}],issues:[]};
  const row = {id:'capture-move-v1',version,kind,source:'capture',sha256,checkerSha256:driverSha256,
    evidence:'move.json',errors:[],checks:[{id:'stop',step:2,ok:true}]};
  const counts = {currentPassed:0,currentTotal:0,historicalTriggers:0,historicalExpected:0};
  const summary = {schema:1,adapter:'board',driverSha256,status:'pass',results:[row],errors:[],
    recordings:[{group,version,kind,sha256,frameCount:2,tape:row.evidence}],
    stats:{current:{passed:1,total:1},history:{detected:0,total:0},invalid:0},
    breakdown:{suite:counts,capture:{...counts,currentPassed:1,currentTotal:1}}};
  const manifest = {format:1,files:{}};
  change({summary,tape,manifest});
  for (const [name,body] of Object.entries({'report.html':'<title>v1</title>',
    'move.json':JSON.stringify(tape),'summary.json':JSON.stringify(summary)})) {
    fs.writeFileSync(path.join(dir,name),body,{flag:'wx'});
    manifest.files[name] = digest(body);
  }
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest),{flag:'wx'});
  return dir;
}

test('v1 archive is readable and replay stays bound to the original project', t => {
  const dir = archive(t);
  assert.equal(verify(dir).status,'pass');
  const prior = replaySources(dir,'board');
  assert.deepEqual([...prior.keys()],['move-v1']);
  assert.deepEqual(prior.get('move-v1').fixture,scene.fixture);
  assert.throws(() => replaySources(dir,'other'),/适配器不一致/);
});

test('future v1-incompatible manifest, report and tape versions fail even with matching file hashes', t => {
  assert.throws(() => verify(archive(t,({manifest}) => manifest.format=2)),/清单不完整/);
  assert.throws(() => verify(archive(t,({summary}) => summary.schema=2)),/不支持的报告格式/);
  assert.throws(() => verify(archive(t,({tape}) => tape.schema=2)),/结果行不匹配/);
});

test('replay checks evidence bytes, driver linkage and recorded counts before returning inputs', t => {
  const dir = archive(t);
  fs.appendFileSync(path.join(dir,'report.html'),'changed');
  assert.throws(() => replaySources(dir,'board'),/证据已改变 report\.html/);
  const changed = archive(t,({summary}) => summary.driverSha256=digest('other'));
  assert.throws(() => replaySources(changed,'board'),/结果行不匹配/);
  const inflated = archive(t,({summary}) => summary.stats.current.passed++);
  assert.throws(() => replaySources(inflated,'board'),/汇总与断言不符/);
});

test('capture refuses changed game, driver, scene, clock, viewport, seed or save before opening a page', async t => {
  const dir = archive(t), prior = replaySources(dir,'board').get('move-v1');
  const file = path.join(dir,'game.html');
  fs.writeFileSync(file,game,{flag:'wx'});
  const browser = {newContext:t.mock.fn(() => assert.fail('unexpected browser access'))};
  const replay = (overrides,driver = driverSha256) =>
    capture({...scene,file,...overrides},{browser,prior,driverSha256:driver});
  for (const [key,patch] of Object.entries({id:{group:'stop'},fps:{fps:30},steps:{steps:3},
    viewport:{viewport:{...scene.viewport,width:800}},seed:{seed:43},fixture:{fixture:{save:{level:3}}}})) {
    await assert.rejects(replay(patch),new RegExp('回放前提不符 '+key+'$'));
  }
  await assert.rejects(replay({},digest('new driver')),/回放前提不符 driverSha256/);
  fs.appendFileSync(file,' ');
  await assert.rejects(replay({}),/回放前提不符 sha256/);
  assert.equal(browser.newContext.mock.callCount(),0);
});

test('input drift reports the first divergent step, including a missing final event', t => {
  const prior = replaySources(archive(t),'board').get('move-v1');
  const changed = structuredClone(prior);
  changed.inputs.forEach(event => event.code='KeyB');
  assert.throws(() => compareTape(prior,changed),/inputs · step 1$/);
  assert.throws(() => compareTape(prior,{...prior,inputs:prior.inputs.slice(0,1)}),/inputs · step 2$/);
});

test('historical controls require a registered, ordered and nonempty failure signature', t => {
  const [current] = verify(archive(t)).results;
  const expected = {count:2,idsSha256:digest('["move","stop"]')};
  const control = (ids,signature) => ({id:'control',version:'v0',kind:'history',sha256:digest('old'),
    errors:[],expected:signature,checks:ids.map(id => ({id,ok:false}))});
  const good = summarize([current,control(['move','stop'],expected)]);
  assert.equal(good.status,'pass');
  assert.equal(good.breakdown.suite.historicalTriggers,2);
  const missing = control(['move','stop'],expected);
  missing.checks.forEach(check => check.ok=true);
  for (const row of [missing,control(['move','stop']),control(['stop','move'],expected)]) {
    const result = summarize([current,row]);
    assert.equal(result.status,'error');
    assert.equal(result.stats.invalid,1);
    assert.match(row.errors[0],/历史异常签名不匹配/);
  }
});
