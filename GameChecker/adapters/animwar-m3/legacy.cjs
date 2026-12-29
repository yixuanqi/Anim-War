'use strict';

// Execute only the original scripts from the verified TPS snapshot. The same
// tuck checker and inputs must identify the archived B failure signature.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {sha, fileSha, read} = require('../../core/model.cjs');
const {inspect: inspectLayers} = require('../animwar/suites.cjs');

const {builds}=require('./probe.cjs');
const history = {count:37, idsSha256:'533807c9d5271c21eae6a3d4b6938061837c693b6c3b9a1df36b0b437bf08a7b'};
const fingerprint = arr => sha(JSON.stringify(arr));
const plan = [
  ['tuck24', '贴边趴下、转向与退出', 'B', 'c0/tuck-m3B.json', 'm3B'],
  ['tuck24', '贴边趴下、转向与退出', 'TPS', 'c0/tuck-m3.json', 'm3'],
  ['retreat24', '后退脱离与退路提示', 'TPS', 'c0/retreat-m3.json', 'm3'],
  ['layers', '地层、动作与弹道', 'TPS', 'banks/layers.json'],
  ['posts', '四处哨位与返岗', 'TPS', 'posts/m3/posts.json', 'm3']
];

function inspectTuck(doc) {
  const ids = ['R4','rail','crate'].flatMap(k => [0,-.057,.057,-.139,.139]
    .flatMap(a => [0,3,7].map(t => [k,a,t].join('/'))));
  const failures = [];
  const checks = doc.rows.map(({ok,...r}) => {
    const {caseId,offset,lag,start,blocked,before,after,dist} = r;
    const id = [caseId,offset,lag].join('/');
    for (const v of [before,after]) assert.ok(v.length===5 && v.every(Number.isFinite),id);
    assert.ok(Math.abs(Math.hypot(after[0]-before[0],after[1]-before[1])-dist)<1e-9,id);
    // The final body query is only in the original ok flag. Independently
    // recheck all earlier predicates that are present in the raw record.
    if (ok) assert.ok(!start && blocked==='' && dist>.53,id);
    else failures.push([caseId,offset,lag,start??null,blocked,+dist.toFixed(2)]);
    return {id,ok,detail:r};
  });
  assert.deepEqual(checks.map(c=>c.id),ids);
  assert.deepEqual(doc.failures,failures);
  assert.deepEqual(doc.summary,{count:45,failed:failures.length});
  return checks;
}

function inspectRetreat(doc) {
  const prompts = {right:'右侧',behind:'右后',left:'左后','office exit':'桌',bend:'桥底',
    'cancel prompt':'中断','cancel feedback':'停止'};
  const ids = ['rail','crate','turn','table'].flatMap(k=>[0,-.1,.1,-.22,.22].map(a=>k+a));
  assert.deepEqual(doc.summary.map(c=>c.name),ids.concat(Object.keys(prompts)));
  return doc.summary.map(({name:id,ok,info:detail})=>{
    if (Object.hasOwn(prompts,id)) {
      if (ok) assert.ok(detail.includes(prompts[id]),id);
    } else {
      const {a,x,z,delta} = detail;
      assert.ok([a.x,a.z,x,z,delta].every(Number.isFinite),id);
      assert.ok(Math.abs(Math.hypot(x-a.x,z-a.z)-delta)<1e-9,id);
      if (ok) assert.ok(delta>.64,id);
    }
    return {id,ok,detail};
  });
}

function inspectPosts(doc) {
  assert.equal(doc.checks.length,33);
  assert.equal(fingerprint(doc.checks.map(c=>c.name)),
    'b1e6315acf72d8a39e33f8487813a91d537b3f0d795d7a3c3b31a9be69714c28','哨位检查项有变化');
  const checks = doc.checks.map(({name:id,pass:ok,detail})=>({id,ok,detail}));
  for (const {id,ok,detail} of checks.slice(2,10)) {
    const {notice,confirm,shot,role} = detail;
    assert.equal(role,id.startsWith('receive24')?'clerk':'guard');
    if (ok) assert.ok(notice>0 && notice<=30 && confirm>=notice && confirm<=90 &&
      (role==='guard'?shot>confirm && shot-confirm<=90:!shot),id);
  }
  assert.deepEqual(doc.pair,checks.at(-1).detail);
  const [a,b] = doc.pair;
  assert.deepEqual([a.key,b.key],['seal','count']);
  if (checks.at(-1).ok) {
    assert.ok(a.initial.stationary && b.initial.stationary);
    assert.deepEqual(a.initial.truck,b.initial.truck);
    assert.deepEqual(a.initial.player,b.initial.player);
    assert.ok(a.responses.every(e=>e.type!=='confirm') && b.responses.some(e=>e.type==='confirm'));
  }
  return checks;
}

function inspect(row,doc) {
  assert.equal(row.sha256,builds[row.version][1]);
  assert.equal(doc.sha256,row.sha256);
  assert.deepEqual(doc.errors,[]);
  if (row.suite==='layers') return inspectLayers(row,doc);
  row.checks = ({tuck24:inspectTuck, retreat24:inspectRetreat, posts:inspectPosts})[row.suite](doc);
  assert.ok(row.checks.every(c=>typeof c.ok==='boolean'));
  const failed = row.checks.filter(c=>!c.ok).map(c=>c.id);
  if (row.suite!=='tuck24') assert.deepEqual(doc.failures,failed);
  assert.equal(row.exitCode,Number(failed.length>0),'退出码与报告不一致');
  if (row.version==='B') {
    assert.equal(row.suite,'tuck24');
    assert.equal(failed.length,history.count);
    assert.equal(fingerprint(failed),history.idsSha256);
    // Failure tuples include blocked object IDs and rounded escape distances
    // in D24C/evidence/c0/tuck-B.json, independent of this fresh execution.
    assert.equal(fingerprint(doc.failures),'2174e3b0b661c9109b101d5462dc0a7987f1bb9512a4eeae3469aa94719f0b97');
    row.expected = history;
  }
}

async function runLegacy({root,out,scratch,env,log=()=>{},candidate,variant='TPS'}) {
  const cwd = fs.mkdtempSync(path.join(scratch,'legacy-'));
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
  const files = new Set(['qa/probe.cjs','motion/face.js','motion/check.js',...plan.map(([suite])=>'qa/'+suite+'.cjs')]);
  for (const file of files) copy(path.join(source,file),file,digests.get(file));
  for (const v of ['B',variant]) {
    const [dir,hash]=builds[v];
    copy(path.join(v==='B'?root:candidate||root,dir,'dist/river.html'),'dist/'+dir+'.html',hash);
  }
  fs.mkdirSync(path.join(out,'raw'),{recursive:true});
  const rows = [];
  for (const [suite,title,original,report,...extra] of plan) {
    const version=original==='TPS'?variant:original;
    const [dir,sha256] = builds[version];
    const id = suite+'-'+version.toLowerCase();
    const script = 'qa/'+suite+'.cjs', html = 'dist/'+dir+'.html';
    const args = [script,html,...extra];
    const deps = [script];
    if (suite!=='posts') deps.push('qa/probe.cjs');
    if (suite==='layers') deps.push('motion/face.js','motion/check.js');
    const row = {id,title,suite,version,sha256,kind:version==='B'?'history':'current',
      checks:[],errors:[],exitCode:null,evidence:null,checkerSha256:digests.get(script),
      dependencies:Object.fromEntries(deps.map(f=>[f,digests.get(f)])),command:'node '+args.join(' ')};
    if (version==='B') row.expected = history;
    const start = Date.now();
    log(id+' · '+title);
    try {
      const output = path.join(cwd,'evidence',report);
      assert.ok(!fs.existsSync(output),'拒绝复用已存在的报告');
      assert.equal(fileSha(path.join(cwd,html)),sha256);
      const p = spawnSync(process.execPath,args,{cwd,env,windowsHide:true,encoding:'utf8',timeout:180000});
      if (p.error) throw p.error;
      row.exitCode = p.status;
      if (p.signal || !fs.existsSync(output)) throw Error('未生成完整结果 '+(p.signal||p.stderr||p.stdout).slice(-800));
      const raw = 'raw/'+id+'.json';
      fs.copyFileSync(output,path.join(out,raw),fs.constants.COPYFILE_EXCL);
      row.evidence = raw;
      inspect(row,read(output));
      assert.equal(fileSha(path.join(cwd,html)),sha256);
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
