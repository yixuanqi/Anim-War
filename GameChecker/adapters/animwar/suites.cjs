'use strict';

// Only this adapter knows about AnimWar releases, QA seams and historical exit semantics.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { isDeepStrictEqual: same } = require('node:util');
const hash = data => createHash('sha256').update(data).digest('hex');
const digest = file => hash(fs.readFileSync(file));
const fingerprint = values => hash(JSON.stringify(values));

const pages = {
  D1: ['D24D', '195f25ad2640696049e23cf2e940d991ab3c2b4a5c1d7e5e3c2395e1cd7bd73a'],
  C: ['D24C', '410576fd34a5d905e500fb0d0745c167547b35ee81c178ac0b61580141d8bcc4'],
  TPS: ['D24TPS', '35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a']
};
// Digests of ordered check IDs only. Enforce the exact roster even when a script
// silently skips a conditional check or reports the same number of different IDs.
const roster = {
  animation: [69, '7a1c1f54deaecde2814298f41f4c7132fb0f73847c94ad976efcb43727638510'],
  feedback: [9, '8e3da76a67f04ee373389b7db2eec74ff0d9b7ef18524398f718fb0049dd0ddc'],
  input: [32, 'f9dfa179358a291d7ea6511cea9f54b2cfcd279a55266ac7c769b5e60d64d271'],
  continuity: [14, 'fef59f6ff1abae06ba5f757445bc66b57ed5f0686138255e97eaffc0c76bf765'],
  layers: [120, 'ec1dec923ce0498e3b43d39d52d5d4bd351e8952c095118dbc24bf01529cd3cc']
};
const bridgeIDs = ['chapter still open', 'fall over occupied ford'];
const history = {
  C: {count:2,idsSha256:fingerprint(bridgeIDs)},
  D1:{count:36,idsSha256:'537a00d8f6ba9197b075f961b247be97c35090e150945713bc424af2d3929f62'}
};
const scripts = {
  animation: ['qa/tps-check.cjs', 'motion/check-tps.js'],
  bridge: ['qa/d-red.cjs', 'qa/probe.cjs'],
  feedback: ['qa/tps-feedback.cjs', 'qa/probe.cjs'],
  input: ['qa/tps-input.cjs'],
  continuity: ['qa/continuity.cjs', 'qa/probe.cjs'],
  layers: ['qa/layers.cjs', 'qa/probe.cjs', 'motion/face.js', 'motion/check.js']
};
const plan = [
  ['animation', '动作与控制', 'D1', 'tps/gc-d1', '../D24D/dist/river.html', 'gc-d1'],
  ['animation', '动作与控制', 'TPS', 'tps/gc-tps', 'dist/river.html', 'gc-tps'],
  ['bridge', '西桥事件与占用保护', 'C', 'bridge/c-red', '--c'],
  ['bridge', '西桥事件与占用保护', 'TPS', 'bridge/d-repeat'],
  ['feedback', '情境提示与射击反馈', 'TPS', 'tps/gc-feedback', 'gc-feedback'],
  ['input', '输入与焦点恢复（虚拟指针锁）', 'TPS', 'tps/inputs'],
  ['continuity', '重开、续档与剧情连续性', 'TPS', 'banks/continuity'],
  ['layers', '地层、动作与弹道', 'TPS', 'banks/layers']
];

function inspect(row, doc) {
  const { suite, version, errors } = row;
  function verify(ok, why) { if (!ok) errors.push(why); }
  verify(doc.sha256 === row.sha256, '报告与被测单页散列不符');
  for (const field of ['errors', 'pageErrors', 'external']) {
    if (field === 'errors' || Object.hasOwn(doc, field))
      verify(same(doc[field], []), field + ' 异常 ' + JSON.stringify(doc[field]));
  }
  if (suite === 'animation') verify(doc.checker === row.checkerSha256, '动作检查器散列不符');
  if (suite === 'input') verify(doc.test === row.checkerSha256, '输入脚本散列不符');

  if (suite === 'bridge') {
    // d-red treats C's two known defects as successful reproduction and exits 0.
    // Independently read the observed surface and clock before accepting its labels.
    const { normal, occupied } = doc.summary;
    const old = version === 'C';
    verify(normal.tick === 19020 && occupied.tick === (old ? 90 : 18990), '未推进至预定桥梁采样时刻');
    verify(typeof occupied.solid === 'boolean' && ['open','warning','broken'].includes(normal.phase)
      && ['open','warning','broken'].includes(occupied.phase), '桥面状态缺失');
    row.checks = [
      { id: bridgeIDs[0], ok: normal.phase === 'broken' && normal.tick === 19020, detail: normal },
      { id: bridgeIDs[1], ok: occupied.phase === 'warning' && occupied.solid === true, detail: occupied }
    ];
    if (old) verify(normal.phase === 'open' && occupied.phase === 'broken' && occupied.solid === false,
      '旧 C 未复现原始两种失效状态');
    else if (row.checks[0].ok) verify(normal.hit === 18900 && normal.closed === 18900, '正常剧情断桥时刻异常');
  } else if (suite === 'layers') {
    row.checks = Object.entries(doc.groups).flatMap(([group, rows]) => {
      verify(same(doc.summary[group], { pass: rows.filter(x => x.pass).length, total: rows.length }),
        '分组统计不符 ' + group);
      return rows.map(({ name, pass, ...detail }) => ({ id: group + '/' + name, ok: pass, detail }));
    });
    verify(doc.summary.animationFrames === 1560 && doc.animation.frames === 1560
      && doc.summary.animationFailed === 0 && doc.animation.failed === 0, '地层动作采样缺失或失败');
  } else {
    const rows = suite === 'continuity' ? doc.rows : doc.checks;
    row.checks = rows.map(c => ({ id: c.id ?? c.name, ok: c.ok, detail: c.value ?? c.data ?? c.detail ?? null }));
    if (suite === 'continuity') verify(same(doc.summary, rows.map(c => [c.name, c.ok])), '连续性汇总不符');
    if (suite === 'feedback') verify(doc.summary === rows.length, '反馈检查汇总不符');
  }
  const ids = row.checks.map(c => c.id);
  if (suite !== 'bridge') {
    const [count, signature] = roster[suite];
    verify(ids.length === count && fingerprint(ids) === signature, '检查项缺失、重复或顺序变化，预期 ' + count);
  }
  verify(row.checks.every(c => typeof c.ok === 'boolean'), '检查结论缺失');
  const failed = row.checks.filter(c => !c.ok).map(c => c.id);
  if (suite === 'bridge') verify(same(doc.observations, failed), '断桥观察和实测值矛盾');
  const declared = suite === 'layers'
    ? doc.failures.map(c => c.section + '/' + c.name) : doc.failures;
  verify(same(declared, version === 'C' ? [] : failed), '失败清单和逐项结论不符');
  // D1 has a specific 36-ID failure signature. An equal count is insufficient.
  if (version === 'D1') verify(failed.length === history.D1.count
    && fingerprint(failed) === history.D1.idsSha256,
    'D1 的 36 项历史缺陷集合发生变化');
  const expectedExit = version === 'C' ? 0 : Number(failed.length > 0);
  verify(row.exitCode === expectedExit, '退出码与逐项结果不符，预期 ' + expectedExit);
}

function execute(program, args, cwd, env) {
  const result = spawnSync(program, args, {
    cwd, env, windowsHide: true, encoding: 'utf8', timeout: 180000, maxBuffer: 2 ** 20
  });
  if (result.error) throw result.error;
  if (result.signal) throw new Error(program + ' interrupted ' + result.signal);
  return { exit: result.status, message: (result.stderr || result.stdout || '').slice(-1200).trim() };
}

function prepare(root, scratch, env) {
  const work = path.join(scratch, 'animwar-check');
  fs.mkdirSync(work); // Refuse to reuse any previous run, including partial runs.
  const cwd = path.join(work, 'D24TPS');
  const source = path.join(root, 'D24TPS');
  // Copy a subset of the README rebuild tree. No dist or evidence from TPS.
  for (const name of ['game','motion','review','qa','make.py','baseline.json']) {
    fs.cpSync(path.join(source, name), path.join(cwd, name), { recursive: true, errorOnExist: true, force: false });
  }
  const manifest = path.join(source, 'SHA256SUMS');
  if (digest(manifest) !== '4f7182e37bb4cdbcd79f35675288dbf5a321237f0cd9f9fd01d6279976c681f9')
    throw new Error('D24TPS 原始清单不匹配');
  const files = new Map(fs.readFileSync(manifest, 'utf8').trim().split(/\r?\n/).map(line =>
    [line.slice(66), line.slice(0,64)]));
  const tools = {};
  for (const file of new Set(scripts.animation.concat(...Object.values(scripts)))) {
    tools[file] = digest(path.join(cwd, file));
    if (tools[file] !== files.get(file)) throw new Error('原检查脚本与已验证快照不符 ' + file);
  }
  for (const [version, [dir, expected]] of Object.entries(pages)) {
    const html = path.join(dir, 'dist/river.html');
    if (digest(path.join(root, html)) !== expected) throw new Error('交付单页变化 ' + html);
    if (version !== 'TPS') fs.cpSync(path.join(root, html), path.join(work, html));
  }
  const windows = process.platform === 'win32';
  const build = execute(windows ? 'py' : 'python3', [...(windows ? ['-3'] : []), '-I','-B','-X','utf8','make.py'], cwd, env);
  if (build.exit !== 0) throw new Error('隔离重建失败 ' + build.message);
  if (digest(path.join(cwd, 'dist/river.html')) !== pages.TPS[1]) throw new Error('隔离重建与 TPS 交付页不符');
  return { cwd, work, tools };
}

async function run({ root, scratch, out, env, log = () => {} }) {
  const { cwd, work, tools } = prepare(root, scratch, env);
  fs.mkdirSync(path.join(out, 'raw'), {recursive: true});
  const results = [];
  for (const [suite, title, version, file, ...args] of plan) {
    const [script] = scripts[suite];
    const [dir, sha256] = pages[version];
    const html = path.join(work, dir, 'dist/river.html');
    const id = suite + '-' + version.toLowerCase();
    const row = {
      id, title, version, sha256, kind: version === 'TPS' ? 'current' : 'history', suite,
      expected: history[version],
      checks: [], errors: [], evidence: null, exitCode: null,
      command: ['node', script, ...args].join(' '),
      checkerSha256: tools[suite === 'animation' ? 'motion/check-tps.js' : script],
      dependencies: Object.fromEntries(scripts[suite].map(p => [p, tools[p]]))
    };
    log(id + ' · ' + title);
    const start = Date.now();
    const report = path.join(cwd, 'evidence', file + '.json');
    try {
      if (fs.existsSync(report)) throw new Error('拒绝复用已有报告');
      if (digest(html) !== sha256) throw new Error('运行前单页散列异常');
      const { exit, message } = execute(process.execPath, [script, ...args], cwd, env);
      row.exitCode = exit;
      if (!fs.existsSync(report)) throw new Error('无新报告 ' + message);
      const evidence = 'raw/' + id + '.json';
      fs.copyFileSync(report, path.join(out, evidence), fs.constants.COPYFILE_EXCL);
      row.evidence = evidence;
      const doc = JSON.parse(fs.readFileSync(report, 'utf8'));
      inspect(row, doc);
      if (digest(html) !== sha256) row.errors.push('运行期间单页发生变化');
      if (row.errors.length && message) row.errors.push(message);
    } catch (error) {
      row.errors.push(error.message);
    }
    row.durationMs = Date.now() - start;
    results.push(row);
  }
  return results;
}

module.exports = run;
module.exports.inspect = inspect;
