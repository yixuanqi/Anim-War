'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const deps = require('./acceptance-deps.cjs');

const ROOT = deps.REPO_ROOT;
const BASELINE = '54aa8fd';
const MANIFEST_REV = '328b3c84cda5f0d52e77c6a792deb507880adeb6';
const MANIFEST_PATH = 'Quality/docs/R6.8-resource-manifest.json';
const { sha256 } = deps;

function git(cwd, args) {
  const r = cp.spawnSync('git', ['--no-optional-locks', '-c', 'core.quotepath=false', ...args], { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('git ' + args.join(' ') + ': ' + (r.stderr || r.stdout));
  return r.stdout.trim();
}

function mkRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'animwar-deps-'));
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'core.autocrlf', 'false']);
  return dir;
}

function write(root, rel, data) {
  const p = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
}

function commit(root, msg) {
  git(root, ['add', '-A']);
  git(root, ['commit', '-q', '-m', msg]);
}

function reportHtml({ B = 'D', params = ['arm-4'], clips = [], images = [], metrics = 'evidence/D/C01-metrics.json', meta = {} } = {}) {
  const payload = {
    series: [{ name: 's1', B: { dir: 'D', id: 'C01', metrics, images } }],
    clips, params: params.map(name => ({ name })), build: {}, A: 'A', B, meta, alerts: [], longFrames: []
  };
  return `<script>\nconst {series,clips,params,build,A,B,meta,alerts,longFrames}=${JSON.stringify(payload)};\nconst $=x=>x;\n</script>`;
}

function focusHtml({ t = 'T1', pairs = [], rows = [], bridge = [], cold = [], story = [] } = {}) {
  const payload = { t, pairs, rows, bridge, cool: { cold, story }, hash: 'x' };
  return `<script>\nconst data=${JSON.stringify(payload)},q=id=>document.getElementById(id);\n</script>`;
}

test('固定 54aa8fd 检出 745 个正式报告遗漏与 53 个 Checker 输入遗漏', () => {
  const ev = deps.evaluate({ root: ROOT, rev: BASELINE, verifyHashes: false });
  assert.equal(ev.required['local-only'], 798);
  assert.equal(ev.required.missing, 0);
  assert.deepEqual(ev.byModule, {
    'R6.5-report': { total: 654, 'local-only': 654, missing: 0, 'hash-mismatch': 0 },
    'R6.8-report': { total: 44, 'local-only': 44, missing: 0, 'hash-mismatch': 0 },
    'R6.8-round2': { total: 44, 'local-only': 44, missing: 0, 'hash-mismatch': 0 },
    'R6.8-focus': { total: 3, 'local-only': 3, missing: 0, 'hash-mismatch': 0 },
    'checker-full-regression': { total: 2, 'local-only': 2, missing: 0, 'hash-mismatch': 0 },
    'checker-hud': { total: 45, 'local-only': 45, missing: 0, 'hash-mismatch': 0 },
    'checker-replay': { total: 6, 'local-only': 6, missing: 0, 'hash-mismatch': 0 }
  });
  const w = deps.whitelist({ root: ROOT, rev: BASELINE });
  assert.equal(w.total, 798);
  assert.equal(w.totalBytes, 128935353);
  assert.deepEqual(w.groups, { 'group1-r65-report': 654, 'group2-r68-report': 91, 'group3-checker-inputs': 53 });
  for (const f of w.files) {
    assert.match(f.sha256, /^[0-9a-f]{64}$/);
    assert.ok(f.size > 0);
    assert.ok(f.sources.length >= 1);
    assert.ok(!path.isAbsolute(f.path));
  }
});

test('三份报告各识别 22 组参数共 44 张图片', () => {
  for (const rel of ['Quality/R6-report.html', 'Quality/R6.8-report.html', 'Quality/R6.8-round2.html']) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const reg = deps.createRegistry();
    deps.collectReportDeps(rel, html, reg);
    const params = [...reg.map.values()].filter(d => d.kind === 'report-param');
    assert.equal(params.length, 44, rel);
    for (const d of params) assert.match(d.path, /-params\/.+-free\.jpg$|-params\/.+-aim\.jpg$/);
  }
});

test('能检出缺失的逐帧图片和录像', () => {
  const ev = deps.evaluate({ root: ROOT, rev: BASELINE, verifyHashes: false });
  const map = new Map(ev.issues.map(i => [i.path, i.status]));
  assert.equal(map.get('Quality/evidence/R6-20261229-1d203ee1-film/C03-quarter.mp4'), 'local-only');
  assert.equal(map.get('Quality/evidence/R6-20261229-1d203ee1-film/C05-quarter.mp4'), 'local-only');
  assert.equal(map.get('Quality/evidence/R6-20261229-1d203ee1-actfilm/C12-slope.mp4'), 'local-only');
  assert.ok(ev.issues.some(i => /-actions\/C12-pose-before\.jpg$/.test(i.path)));
});

test('能检出缺失的冷启动详情', () => {
  const ev = deps.evaluate({ root: ROOT, rev: BASELINE, verifyHashes: false });
  const paths = new Set(ev.issues.map(i => i.path));
  for (const z of ['z1', 'z2', 'z3']) {
    assert.ok(paths.has(`Quality/evidence/R6-20261229-12deae50-startup-${z}/checks.json`));
  }
  // 独立夹具：focus 报告引用冷启动 checks.json。
  const dir = mkRepo();
  try {
    write(dir, 'Quality/R6.8-focus.html', focusHtml({ t: null, cold: [{ id: 'S1' }] }));
    commit(dir, 'focus');
    const r = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: false, includeOptional: false });
    assert.deepEqual(r.issues.map(i => i.path), ['Quality/evidence/S1/checks.json']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('result.json 已提交但引用截图未提交时能被检出', () => {
  const dir = mkRepo();
  try {
    const img = Buffer.from('fake-jpeg-content');
    const digest = sha256(img);
    write(dir, 'Quality/qa/r68hud.cjs', "const tapes={AW24:['abc12345-blind','A',1]};\n");
    write(dir, 'GameChecker/reports/R6-20261229-abc12345-blind/A/result.json', JSON.stringify({
      rows: [{ seq: 0, file: '0000.jpg' }, { seq: 1, file: '0001.jpg', digest }]
    }));
    commit(dir, 'record');
    // 本地存在截图但未提交。
    write(dir, 'GameChecker/reports/R6-20261229-abc12345-blind/A/0001.jpg', img);
    const ev = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: true, includeOptional: false });
    assert.equal(ev.issues.length, 1);
    assert.equal(ev.issues[0].path, 'GameChecker/reports/R6-20261229-abc12345-blind/A/0001.jpg');
    assert.equal(ev.issues[0].status, 'local-only');
    assert.equal(ev.results.find(r => r.path.endsWith('result.json')).status, 'committed');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('能检出 actions.jsonl 未提交的问题', () => {
  const ev = deps.evaluate({ root: ROOT, rev: BASELINE, verifyHashes: false });
  const actions = ev.issues.filter(i => i.path.endsWith('/actions.jsonl')).map(i => i.path);
  assert.equal(actions.length, 6);
  const dir = mkRepo();
  try {
    write(dir, 'Quality/qa/r68batch.cjs', "const old='R6-20261229-11111111',raw=old+'-blind';\nfor(const [name,session,player,n] of [['closeA',raw,'A',2]]){ add('replay',name); }\n");
    commit(dir, 'batch');
    write(dir, 'GameChecker/reports/R6-20261229-11111111-blind/A/actions.jsonl', '{}\n');
    const r = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: false, includeOptional: false });
    assert.deepEqual(r.issues.map(i => i.path), ['GameChecker/reports/R6-20261229-11111111-blind/A/actions.jsonl']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('能检出本地存在但 Git 树内不存在的文件，以及暂存区预检', () => {
  const dir = mkRepo();
  try {
    write(dir, 'Quality/R6-report.html', reportHtml());
    commit(dir, 'report');
    write(dir, 'Quality/evidence/D/C01-metrics.json', '{}');
    let ev = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: false, includeOptional: false });
    assert.equal(ev.required['local-only'], 1);
    git(dir, ['add', 'Quality/evidence/D/C01-metrics.json']);
    ev = deps.evaluate({ root: dir, rev: 'HEAD', staged: true, verifyHashes: false, includeOptional: false });
    assert.equal(ev.required['local-only'], 0);
    assert.equal(ev.required.committed, 1);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('能检出 Git 树中文件散列不一致', () => {
  const dir = mkRepo();
  try {
    const img1 = Buffer.from('version-one');
    const digest = sha256(img1);
    write(dir, 'Quality/qa/r68hud.cjs', "const tapes={AW24:['abc12345-blind','A',1]};\n");
    write(dir, 'GameChecker/reports/R6-20261229-abc12345-blind/A/result.json', JSON.stringify({
      rows: [{ seq: 0 }, { seq: 1, file: '0001.jpg', digest }]
    }));
    write(dir, 'GameChecker/reports/R6-20261229-abc12345-blind/A/0001.jpg', img1);
    commit(dir, 'first');
    write(dir, 'GameChecker/reports/R6-20261229-abc12345-blind/A/0001.jpg', Buffer.from('version-two'));
    commit(dir, 'second');
    const ev = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: true, includeOptional: false });
    assert.equal(ev.issues.length, 1);
    assert.equal(ev.issues[0].status, 'hash-mismatch');
    assert.equal(ev.issues[0].path, 'GameChecker/reports/R6-20261229-abc12345-blind/A/0001.jpg');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('正确处理重复引用、相对路径、中文路径和 HTML 锚点', () => {
  assert.equal(deps.resolveRef('#trajectory', 'Quality').kind, 'skip');
  assert.equal(deps.resolveRef('证据/图.jpg#a', 'Quality').path, 'Quality/证据/图.jpg');
  assert.equal(deps.resolveRef('../D24R68/dist/river.html', 'Quality').path, 'D24R68/dist/river.html');
  assert.equal(deps.resolveRef('docs/R6.md#trajectory', 'Quality').path, 'Quality/docs/R6.md');
  const dir = mkRepo();
  try {
    write(dir, 'Quality/R6-report.html', '<a href="证据/图.jpg#a">1</a><img src="./证据/图.jpg"><a href="#only">x</a>');
    write(dir, 'Quality/证据/图.jpg', 'pic');
    commit(dir, 'cn');
    const ev = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: false, includeOptional: false });
    const entries = ev.results.filter(r => r.path === 'Quality/证据/图.jpg');
    assert.equal(entries.length, 1);
    assert.equal(entries[0].status, 'committed');
    assert.equal(ev.required.total, 1);
    assert.equal(ev.invalid.length, 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('区分交付必需资源与历史可选归档', () => {
  const dir = mkRepo();
  try {
    write(dir, 'Quality/R6-report.html', reportHtml({ params: [] }));
    write(dir, 'Quality/evidence/D/C01-metrics.json', '{}');
    commit(dir, 'required');
    // 本地存在历史伴随记录，但未提交，不应阻塞必需检查。
    write(dir, 'Quality/evidence/D/manifest.json', '{"complete":true}');
    const ev = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: false, includeOptional: true });
    assert.equal(ev.issues.length, 0);
    const opt = ev.results.find(r => r.path === 'Quality/evidence/D/manifest.json');
    assert.ok(opt);
    assert.equal(opt.required, false);
    assert.equal(opt.layer, 'C');
    assert.equal(opt.status, 'local-only');
    const m = deps.generateManifest({ root: dir, rev: 'HEAD' });
    const me = m.entries.find(e => e.path === 'Quality/evidence/D/manifest.json');
    assert.equal(me.required, false);
    assert.equal(me.sha256, null);
    assert.equal(m.entries.find(e => e.path === 'Quality/evidence/D/C01-metrics.json').required, true);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('阻止路径越界并排除无关工程', () => {
  const dir = mkRepo();
  try {
    write(dir, 'Quality/R6-report.html', '<a href="../../etc/passwd">a</a><img src="/abs/x.jpg"><a href="../M8/out/M8-Studio.html">m</a><a href="https://example.com/x.jpg">e</a>');
    commit(dir, 'bad');
    const ev = deps.evaluate({ root: dir, rev: 'HEAD', verifyHashes: false, includeOptional: false });
    assert.equal(ev.invalid.length, 3);
    const reasons = ev.invalid.map(x => x.reason).sort();
    assert.deepEqual(reasons, ['absolute', 'escapes-root', 'excluded:M8']);
    assert.deepEqual(ev.external, ['https://example.com/x.jpg']);
    assert.equal(ev.results.length, 0);
    assert.equal(deps.validateRel('M8/out/x.html').ok, false);
    assert.equal(deps.validateRel('node_modules/a.js').ok, false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('修复后同一工具验证新 HEAD 无必需遗漏', () => {
  const head = deps.revParse(ROOT, 'HEAD');
  const base = deps.revParse(ROOT, BASELINE);
  if (head === base) {
    const ev = deps.evaluate({ root: ROOT, rev: 'HEAD', verifyHashes: false });
    assert.equal(ev.issues.length, 798);
    return;
  }
  const ev = deps.evaluate({ root: ROOT, rev: 'HEAD', verifyHashes: true });
  assert.equal(ev.required['local-only'], 0);
  assert.equal(ev.required.missing, 0);
  assert.equal(ev.required['hash-mismatch'], 0);
  assert.equal(ev.invalid.length, 0);
  assert.ok(ev.required.committed >= 2693);
});

test('按 R6.8 归档提交重建完整清单，HEAD 与工作区保留归档原件', () => {
  const archived = deps.makeTreeReader(ROOT, MANIFEST_REV).read(MANIFEST_PATH);
  const generated = deps.generateManifest({ root: ROOT, rev: MANIFEST_REV });
  const bytes = Buffer.from(JSON.stringify(generated, null, 2) + '\n');
  assert.ok(bytes.equals(archived), '归档提交无法逐字节重建原清单');
  assert.ok(archived.equals(deps.makeTreeReader(ROOT, 'HEAD').read(MANIFEST_PATH)), 'HEAD 归档清单已变化');
  assert.ok(archived.equals(fs.readFileSync(path.join(ROOT, MANIFEST_PATH))), '工作区归档清单已变化');
});

test('HEAD 完整清单可重复生成且不含绝对路径或自引用', () => {
  const head = deps.revParse(ROOT, 'HEAD');
  const base = deps.revParse(ROOT, BASELINE);
  if (head === base) return;
  const a = JSON.stringify(deps.generateManifest({ root: ROOT, rev: head }), null, 2) + '\n';
  const b = JSON.stringify(deps.generateManifest({ root: ROOT, rev: head }), null, 2) + '\n';
  assert.ok(a === b, '同一 HEAD 两次生成的清单不同');
  const m = JSON.parse(a);
  // 允许补交可选证据和更新协作文档，逐项比对归档中的固定资源。
  const archived = JSON.parse(deps.makeTreeReader(ROOT, MANIFEST_REV).read(MANIFEST_PATH));
  const living = new Set(['AGENTS.md', 'PROGRESS.md', 'ROADMAP.md', 'Quality/DEFECTS.csv']);
  const current = new Map(m.entries.map(e => [e.path, e]));
  for (const entry of archived.entries) {
    if (!entry.required) continue;
    const now = current.get(entry.path);
    assert.ok(now?.required, entry.path);
    if (!living.has(entry.path)) assert.equal(now.sha256, entry.sha256, entry.path);
  }
  assert.equal(m.priorEntries, 1768);
  assert.ok(m.entries.some(e => e.path === 'Quality/evidence/R6-20261229-12deae50-startup-z1/checks.json' && e.required));
  assert.ok(!a.includes(ROOT));
  assert.ok(!m.entries.some(e => e.path === MANIFEST_PATH));
  assert.equal(m.stats.required, m.entries.filter(e => e.required).length);
});
