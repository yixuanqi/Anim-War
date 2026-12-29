'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: same } = require('node:util');
const { fileSha, sha, read } = require('../../core/model.cjs');
const { builds } = require('../animwar-m3/probe.cjs');
const { inspect: inspectOriginal } = require('../animwar/suites.cjs');

const oldPage = '410576fd34a5d905e500fb0d0745c167547b35ee81c178ac0b61580141d8bcc4';
const keysSha = '5560de41a8cd3f9ddaeb1b8ffd068e73fff1d221f7593da7ad003d94a12d199c';
const buildSha = 'e5c14db86fddea857d2096b0fd06c4a79534f63e22822778c5eb1fd1f647a802';
const referenceSha = 'b756e1d73df9810107c95bf56a1f09dcda1c3d94c901c6ee4d549c797a2c3e0b';
const history = {count:2,idsSha256:sha(JSON.stringify(['chapter still open','fall over occupied ford']))};
const plan = [
  ['bridge','西桥 A06、A07 旧版复现','d-red','bridge/c-red','--c'],
  ['bridge','西桥时序与占用保护','d-red','bridge/d-repeat'],
  ['steps','正常章节存档与双向离桥','d-steps','bridge/steps'],
  ['guard','合法存档与损坏状态拒绝','d-guard','bridge/guard'],
  ['continuity','重开、续档与剧情连续性','continuity','banks/continuity'],
  ['transport24','运输、交接、等待与跨日一致性','transport24','haul/transport'],
  ['routes','F04 原输入与六条剧情分支','d-routes','routes/m4/routes','m4','D']
];

// Cross-check the original pass flags against the actual replay measurements.
function transport(doc, checks) {
  assert.equal(doc.matrix.length,12);
  for (const [i,x] of doc.matrix.entries()) {
    const id = x.plan+' '+x.mode;
    assert.equal(id,checks[i].id);
    const parked = x.plan==='noDriver';
    const saves = parked ? ['before','after'] : ['before','crossing','pack','help','return','bed','slide','after'];
    const ok = x.tick===36000 && x.points>0 && x.points===doc.matrix[i-i%4].points &&
      x.unequal===0 && x.maxDist===0 && same(x.missed,[]) &&
      (x.mode!=='wait' || x.waitSteps>30000) && (x.mode!=='split' || x.cancelled>30) &&
      (x.mode!=='resume' || saves.every(id=>x.saves.some(s=>s.id===id && s.ok===true))) &&
      (parked ? x.phase==='parked' && x.delivered===0 : x.phase==='gone' && x.delivered===12);
    assert.equal(checks[i].ok,ok,'运输实测数据与结论矛盾 '+id);
    const {tick,points,unequal,maxDist,phase,delivered,first} = x;
    checks[i].detail = {tick,points,unequal,maxDist,phase,delivered,first};
  }
}

function steps(doc) {
  const names = ['fight','approach','bank','gap','view','wide','on','warn','hold'];
  const {events,exits} = doc.summary;
  assert.deepEqual(events.map(e=>e[0]),['early',...names]);
  assert.deepEqual(Object.keys(doc.slots),names);
  const checks = events.slice(1).map(([name,state,saved])=>{
    const slot = doc.slots[name];
    assert.ok(saved===true && slot.tick===state.tick && slot.river.phase===state.phase &&
      slot.river.side===state.side && ['x','z','hp','layer'].every(k=>slot.player[k]===state[k]),
      '存档与采集状态不符 '+name);
    return {id:'save '+name,ok:true,detail:state};
  });
  for (const [key,side] of [['KeyS','south'],['KeyW','north']]) {
    const x = exits[key];
    checks.push({id:'exit '+key,ok:x.side===side && x.layer==='land' && x.phase==='broken',detail:x});
  }
  // d-steps also checks wait/wake and the precise collapse time.
  for (const id of doc.failures) {
    const check = checks.find(c=>c.id===id);
    if (check) check.ok=false;
    else checks.push({id,ok:false});
  }
  return checks;
}

function routes(row, doc, reference) {
  assert.equal(doc.driverSHA,row.checkerSha256);
  assert.equal(doc.oldKeysSHA,keysSha);
  assert.equal(doc.sourceSave,oldPage+' chapter');
  assert.equal(doc.source,'dist/river.html');
  assert.equal(doc.build,'D');
  assert.equal(doc.label,'m4');
  assert.deepEqual(Object.keys(doc.routes),Object.keys(reference.routes));
  const checks = [{id:'F04 prefix',ok:same(doc.prefix,reference.prefix),detail:{samples:doc.prefix.length}}];
  for (const [id,expected] of Object.entries(reference.routes)) {
    const actual = doc.routes[id];
    const changed = Object.keys(expected).filter(k=>!same(actual[k],expected[k]));
    checks.push({id,ok:same(actual,expected),detail:{changed,end:actual.end,expectedEnd:expected.end}});
  }
  return checks;
}

function inspect(row, doc, reference) {
  if (row.version==='C') {
    assert.equal(row.suite,'bridge');
    assert.equal(row.sha256,oldPage);
    row.expected = history;
  } else {
    assert.ok(['W','TPS'].includes(row.version));
    assert.equal(row.sha256,builds[row.version][1]);
  }
  if (row.suite==='bridge' || row.suite==='continuity') return inspectOriginal(row,doc);
  assert.equal(doc.sha256,row.sha256,'报告与被测页面散列不符');
  assert.deepEqual(doc.errors,[],'浏览器或回放异常 '+JSON.stringify(doc.errors));
  if (row.suite==='routes') {
    row.checks = routes(row,doc,reference);
    // This driver checks route completion but does not compare the frozen event trace.
    assert.equal(row.exitCode,0);
    return;
  }
  if (row.suite==='steps') row.checks = steps(doc);
  else {
    const guard = row.suite==='guard';
    assert.ok(guard || row.suite==='transport24');
    const raw = guard ? doc.tests : doc.checks;
    const signature = guard ? '829430dc5389591f019569b3dbc44791fb1ce17876b1293ba9d344b9a300a04b'
      : '025b73ee164b345df834074899306c0e4b8bfd002a1196a877c541cc95f80618';
    assert.equal(sha(JSON.stringify(raw.map(c=>c.name))),signature,'检查项缺失、重复或顺序变化');
    row.checks = raw.map(c=>({id:c.name,ok:guard?c.pass:c.ok,detail:guard?c.detail:c.details}));
    if (!guard) transport(doc,row.checks);
    assert.deepEqual(doc.summary,guard ? {tests:51,failures:doc.failures.length}
      : {matrix:12,checks:41,failed:doc.failures.length});
  }
  assert.ok(row.checks.every(c=>typeof c.ok==='boolean'),'缺失检查结论');
  const failed = row.checks.filter(c=>!c.ok).map(c=>c.id);
  assert.deepEqual(doc.failures,failed,'失败清单与逐项结论不符');
  assert.equal(row.exitCode,Number(failed.length>0),'退出码异常');
}

async function runLegacy({root,out,scratch,env,log=()=>{},candidate,variant='TPS'}) {
  assert.ok(['W','TPS'].includes(variant));
  const cwd = path.join(fs.mkdtempSync(path.join(scratch,'legacy-')),'current');
  const source = path.join(root,'D24TPS');
  const manifest = path.join(source,'SHA256SUMS');
  assert.equal(fileSha(manifest),'4f7182e37bb4cdbcd79f35675288dbf5a321237f0cd9f9fd01d6279976c681f9');
  const digests = new Map(fs.readFileSync(manifest,'utf8').trim().split(/\r?\n/).map(line=>[line.slice(66),line.slice(0,64)]));
  function copy(file,relative,hash) {
    const to = path.join(cwd,relative);
    fs.mkdirSync(path.dirname(to),{recursive:true});
    fs.copyFileSync(file,to,fs.constants.COPYFILE_EXCL);
    assert.equal(fileSha(to),hash,relative);
  }
  const scripts = new Set(['qa/probe.cjs',...plan.map(p=>'qa/'+p[2]+'.cjs')]);
  for (const file of scripts) copy(path.join(source,file),file,digests.get(file));
  const [dir,currentSha] = builds[variant];
  copy(path.join(candidate||root,dir,'dist/river.html'),'dist/river.html',currentSha);
  for (const [name,digest] of [['dist/river.html',oldPage],['evidence/blind/F04/keys.txt',keysSha],['evidence/blind/F04/build.txt',buildSha]]) {
    copy(path.join(root,'D24C',name),'../D24C/'+name,digest);
  }
  // The frozen route oracle is never copied to the script's output tree.
  const archived = path.join(source,'evidence/routes/release05/routes.json');
  assert.equal(fileSha(archived),referenceSha);
  const reference = read(archived);
  fs.mkdirSync(path.join(out,'raw'),{recursive:true});
  const rows = [];
  for (const [suite,title,name,report,...extra] of plan) {
    const old = extra.includes('--c');
    const version = old?'C':variant;
    const sha256 = old?oldPage:currentSha;
    const html = path.join(cwd,old?'../D24C/dist/river.html':'dist/river.html');
    const id = suite+'-'+version.toLowerCase();
    const script = 'qa/'+name+'.cjs', args = [script,...extra];
    const deps = suite==='routes' ? [script] : [script,'qa/probe.cjs'];
    const row = {id,title,suite,version,sha256,kind:old?'history':'current',
      checks:[],errors:[],exitCode:null,evidence:null,checkerSha256:digests.get(script),
      dependencies:Object.fromEntries(deps.map(f=>[f,digests.get(f)])),command:'node '+args.join(' ')};
    if (suite==='routes') row.referenceSha256=referenceSha;
    const start = Date.now();
    log(id+' · '+title);
    try {
      const output = path.join(cwd,'evidence',report+'.json');
      assert.ok(!fs.existsSync(output),'拒绝复用已存在的报告');
      assert.equal(fileSha(html),sha256);
      if (suite==='guard') {
        const steps = rows.find(r=>r.suite==='steps');
        assert.ok(!steps.errors.length && steps.checks.every(c=>c.ok),'断桥快照采集失败');
        assert.equal(fileSha(path.join(cwd,'evidence/bridge/steps.json')),fileSha(path.join(out,steps.evidence)));
      }
      const p = spawnSync(process.execPath,args,{cwd,env,windowsHide:true,encoding:'utf8',timeout:300000});
      if (p.error) throw p.error;
      row.exitCode = p.status;
      if (p.signal || !fs.existsSync(output)) throw Error('未生成完整结果 '+(p.signal||p.stderr||p.stdout).slice(-800));
      const raw = 'raw/'+id+'.json';
      fs.copyFileSync(output,path.join(out,raw),fs.constants.COPYFILE_EXCL);
      row.evidence = raw;
      inspect(row,read(output),reference);
      assert.equal(fileSha(html),sha256);
      for (const f of deps) assert.equal(fileSha(path.join(cwd,f)),digests.get(f));
    } catch (e) {
      row.errors.push(e.message);
    }
    row.durationMs = Date.now()-start;
    rows.push(row);
  }
  return rows;
}

module.exports = {runLegacy,inspect};
