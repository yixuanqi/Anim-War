'use strict';
// 验收资源依赖解析、清单生成与 Git 提交树完整性检查。
// 只读 Git，不修改证据；支持任意 revision 与暂存区预检。
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');

const REPO_ROOT = path.resolve(__dirname, '../..');
const PRIOR_MANIFEST = 'Quality/docs/R6.8-manifest.json';
const DEFECT_BASELINE = '54aa8fd';
const REPORT_FILES = [
  'Quality/R6-report.html',
  'Quality/R6.8-report.html',
  'Quality/R6.8-round2.html',
  'Quality/R6.8-focus.html'
];
const DOC_FILES = [
  'Quality/docs/R6.md',
  'Quality/docs/R6-acceptance.md',
  'Quality/docs/R6.8-acceptance.md'
];
const CHECKER_SCRIPTS = {
  init: 'Quality/qa/r6suite.cjs',
  pinned: 'Quality/qa/r68compat.cjs',
  hud: ['Quality/qa/r68hud.cjs', 'Quality/qa/r68hud-edge.cjs', 'Quality/qa/r68hud-tail.cjs'],
  batch: 'Quality/qa/r68batch.cjs'
};
// 历史完整重制所需但本轮不提交的伴随记录，仅作 C 类统计。
const OPTIONAL_COMPANIONS = ['manifest.json', 'config.json', 'inputs.jsonl', 'frames.jsonl', 'progress.json'];
const EXCLUDED_PREFIXES = ['M8/', '.m9-work/', '.git/', 'node_modules/', '__pycache__/'];
// 这些协作文档会随轮次更新，原始清单散列保留在清单文件中，不作为后续提交的固定散列门禁。
const LIVING_DOCS = new Set(['PROGRESS.md', 'ROADMAP.md', 'Quality/DEFECTS.csv']);

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function git(root, args, opts = {}) {
  const res = cp.spawnSync('git', ['--no-optional-locks', '-c', 'core.quotepath=false', ...args], {
    cwd: root,
    encoding: opts.binary ? 'buffer' : 'utf8',
    maxBuffer: opts.maxBuffer || 1024 * 1024 * 1024
  });
  if (res.error) throw res.error;
  if (res.status !== 0 && !opts.allowFail) {
    const err = Buffer.isBuffer(res.stderr) ? res.stderr.toString('utf8') : res.stderr;
    throw new Error('git ' + args.join(' ') + ' 失败: ' + (err || '').trim());
  }
  return res;
}

function revParse(root, rev) {
  return git(root, ['rev-parse', '--verify', rev]).stdout.trim();
}

// 支持 stdin 的 cat-file 批量读取。
function prefetchBlobs(root, shas, cache) {
  const need = [...new Set(shas)].filter(s => !cache.has(s));
  if (!need.length) return;
  const chunk = 48;
  for (let i = 0; i < need.length; i += chunk) {
    const part = need.slice(i, i + chunk);
    const res = cp.spawnSync('git', ['--no-optional-locks', 'cat-file', '--batch'], {
      cwd: root,
      input: part.join('\n') + '\n',
      maxBuffer: 512 * 1024 * 1024
    });
    if (res.status !== 0) throw new Error('git cat-file --batch 失败');
    const buf = res.stdout;
    let pos = 0;
    for (const sha of part) {
      const nl = buf.indexOf(0x0a, pos);
      if (nl < 0) break;
      const header = buf.slice(pos, nl).toString('utf8').split(' ');
      if (header[1] === 'missing') { pos = nl + 1; continue; }
      const size = Number(header[2]);
      const body = buf.slice(nl + 1, nl + 1 + size);
      cache.set(sha, body);
      pos = nl + 1 + size + 1;
    }
  }
}

function makeTreeReader(root, rev, { staged = false } = {}) {
  const entries = new Map();
  const out = git(root, ['ls-tree', '-r', '-z', rev]).stdout;
  for (const rec of out.split('\0')) {
    if (!rec) continue;
    const tab = rec.indexOf('\t');
    const meta = rec.slice(0, tab).split(' ');
    entries.set(rec.slice(tab + 1), { mode: meta[0], type: meta[1], sha: meta[2] });
  }
  if (staged) {
    const idx = git(root, ['ls-files', '--stage', '-z']).stdout;
    for (const rec of idx.split('\0')) {
      if (!rec) continue;
      const tab = rec.indexOf('\t');
      const meta = rec.slice(0, tab).split(' ');
      if (meta[2] !== '0') continue;
      entries.set(rec.slice(tab + 1), { mode: meta[0], type: 'blob', sha: meta[1], staged: true });
    }
  }
  const blobBySha = new Map();
  return {
    entries,
    has: p => entries.has(p),
    list: () => [...entries.keys()],
    prefetch(paths) {
      const shas = [];
      for (const p of paths) {
        const e = entries.get(p);
        if (e && e.type === 'blob' && !blobBySha.has(e.sha)) shas.push(e.sha);
      }
      if (shas.length) prefetchBlobs(root, shas, blobBySha);
    },
    read(p) {
      const e = entries.get(p);
      if (!e || e.type !== 'blob') return null;
      if (!blobBySha.has(e.sha)) prefetchBlobs(root, [e.sha], blobBySha);
      return blobBySha.get(e.sha) || null;
    },
    sha256(p) {
      const buf = this.read(p);
      return buf ? sha256(buf) : null;
    }
  };
}

function posixNorm(p) {
  return path.posix.normalize(p.replace(/\\/g, '/'));
}

function validateRel(p) {
  if (typeof p !== 'string' || !p) return { ok: false, reason: 'empty' };
  if (p.includes('\0')) return { ok: false, reason: 'nul' };
  if (/^[A-Za-z]:[\\/]/.test(p) || p.startsWith('/') || p.startsWith('\\')) return { ok: false, reason: 'absolute' };
  const norm = posixNorm(p);
  if (norm === '..' || norm.startsWith('../')) return { ok: false, reason: 'escapes-root' };
  if (norm.startsWith('//')) return { ok: false, reason: 'unc' };
  for (const pre of EXCLUDED_PREFIXES) {
    if (norm === pre.slice(0, -1) || norm.startsWith(pre)) return { ok: false, reason: 'excluded:' + pre.slice(0, -1) };
  }
  return { ok: true, path: norm };
}

function resolveRef(ref, baseDir) {
  let raw = String(ref || '').trim();
  if (!raw) return { kind: 'skip' };
  raw = raw.replace(/&amp;/g, '&');
  if (raw.startsWith('#')) return { kind: 'skip' };
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) return { kind: 'external', ref: raw };
  let decoded = raw;
  try { decoded = decodeURIComponent(raw); } catch { /* 保留原文 */ }
  const noHash = decoded.split('#')[0].split('?')[0];
  if (!noHash) return { kind: 'skip' };
  const clean = noHash.replace(/\\/g, '/');
  if (/^[A-Za-z]:\//.test(clean) || clean.startsWith('/')) return { kind: 'invalid', ref: raw, reason: 'absolute' };
  const joined = baseDir ? posixNorm(path.posix.join(baseDir, clean)) : posixNorm(clean);
  const v = validateRel(joined);
  if (!v.ok) return { kind: 'invalid', ref: raw, reason: v.reason };
  return { kind: 'local', path: v.path };
}

function stripScripts(html) {
  return String(html)
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

function extractHtmlRefs(html) {
  const refs = [];
  const re = /\b(src|href|poster|data-src|data-href|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m;
  while ((m = re.exec(html))) {
    const attr = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : m[3];
    if (attr === 'srcset') {
      for (const part of val.split(',')) {
        const u = part.trim().split(/\s+/)[0];
        if (u) refs.push(u);
      }
    } else refs.push(val);
  }
  return refs;
}

function extractMarkdownRefs(md) {
  const refs = [];
  const text = String(md).replace(/```[\s\S]*?```/g, '');
  const re = /!?\[[^\]]*\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/g;
  let m;
  while ((m = re.exec(text))) refs.push(m[1]);
  const auto = /<((?:\.\.?\/|Quality\/|GameChecker\/|D24\w*\/|evidence\/|docs\/)[^>]+)>/g;
  while ((m = auto.exec(text))) refs.push(m[1]);
  return refs;
}

function looksLikePath(s) {
  if (!s || /\s/.test(s) || s.length > 300) return false;
  if (/^(?:evidence|Quality|GameChecker|D24\w*|M9|tools)\//.test(s)) return true;
  if (/^\.\.?\//.test(s)) return true;
  return /\.(?:jpg|jpeg|png|webp|mp4|json|jsonl|html|md|zip|css|js|cjs)$/i.test(s);
}

function walkJsonStrings(value, fn) {
  if (typeof value === 'string') { fn(value); return; }
  if (Array.isArray(value)) { for (const v of value) walkJsonStrings(v, fn); return; }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) walkJsonStrings(v, fn);
  }
}

function createRegistry() {
  const map = new Map();
  const invalid = [];
  const external = new Set();
  function add(dep) {
    if (!dep.path) return;
    const v = validateRel(dep.path);
    if (!v.ok) { invalid.push({ path: dep.path, reason: v.reason, source: dep.source }); return; }
    const p = v.path;
    const cur = map.get(p);
    if (cur) {
      if (!cur.sources.includes(dep.source)) cur.sources.push(dep.source);
      if (dep.expectedSha256 && !cur.expectedSha256) cur.expectedSha256 = dep.expectedSha256;
      if (dep.kinds) for (const k of dep.kinds) if (!cur.kinds.includes(k)) cur.kinds.push(k);
      return;
    }
    map.set(p, {
      path: p,
      layer: dep.layer || 'A',
      required: dep.required !== false,
      kind: dep.kind || 'resource',
      kinds: dep.kinds ? [...dep.kinds] : [dep.kind || 'resource'],
      module: dep.module || 'general',
      sources: [dep.source],
      expectedSha256: dep.expectedSha256 || null
    });
  }
  function addRef(ref, baseDir, meta) {
    const r = resolveRef(ref, baseDir);
    if (r.kind === 'skip') return;
    if (r.kind === 'external') { external.add(r.ref); return; }
    if (r.kind === 'invalid') { invalid.push({ path: r.ref, reason: r.reason, source: meta.source }); return; }
    add({ ...meta, path: r.path });
  }
  return { map, invalid, external, add, addRef };
}

function reportModule(reportRel) {
  const map = {
    'Quality/R6-report.html': 'R6.5-report',
    'Quality/R6.8-report.html': 'R6.8-report',
    'Quality/R6.8-round2.html': 'R6.8-round2',
    'Quality/R6.8-focus.html': 'R6.8-focus'
  };
  return map[reportRel] || path.posix.basename(reportRel);
}

function parseReportPayload(html) {
  const r6Key = 'const {series,clips,params,build,A,B,meta,alerts,longFrames}=';
  let i = html.indexOf(r6Key);
  if (i >= 0) {
    const start = i + r6Key.length;
    const end = html.indexOf(';\nconst $=', start);
    if (end > start) {
      try { return { type: 'r6', data: JSON.parse(html.slice(start, end)) }; } catch { /* 继续尝试 */ }
    }
  }
  const focusKey = 'const data=';
  i = html.indexOf(focusKey);
  if (i >= 0) {
    const start = i + focusKey.length;
    const end = html.indexOf(',q=id=>document.getElementById(id);', start);
    if (end > start) {
      try { return { type: 'focus', data: JSON.parse(html.slice(start, end)) }; } catch { /* 非数据页 */ }
    }
  }
  return null;
}

function collectReportDeps(reportRel, html, reg) {
  const baseDir = path.posix.dirname(reportRel);
  const mod = reportModule(reportRel);
  for (const ref of extractHtmlRefs(stripScripts(html))) {
    reg.addRef(ref, baseDir, { layer: 'A', module: mod, kind: 'report-static', source: `report:${reportRel}#static` });
  }
  const payload = parseReportPayload(html);
  if (!payload) return;
  const addEv = (p, kind, source, expected) => {
    const full = p.startsWith('evidence/') ? 'Quality/' + p : p;
    reg.add({ path: full, layer: 'A', required: true, module: mod, kind, source, expectedSha256: expected });
  };
  if (payload.type === 'r6') {
    const d = payload.data;
    for (const s of d.series || []) {
      for (const k of ['A', 'B']) {
        const c = s[k];
        if (!c) continue;
        if (c.metrics) addEv(c.metrics, 'report-metrics', `report:${reportRel}#series:${s.name}:${k}:metrics`);
        for (const im of c.images || []) {
          if (Array.isArray(im) && typeof im[1] === 'string') addEv(im[1], 'report-frame', `report:${reportRel}#series:${s.name}:${k}:image`);
        }
      }
    }
    for (const c of d.clips || []) {
      if (Array.isArray(c) && typeof c[1] === 'string') addEv(c[1], 'report-video', `report:${reportRel}#clips:${c[0]}`);
    }
    for (const p of d.params || []) {
      const base = `evidence/${d.B}-params/${p.name}`;
      addEv(`${base}-free.jpg`, 'report-param', `report:${reportRel}#params:${p.name}:free`);
      addEv(`${base}-aim.jpg`, 'report-param', `report:${reportRel}#params:${p.name}:aim`);
    }
    walkJsonStrings(d.meta, s => {
      for (const ref of extractHtmlRefs(s)) {
        reg.addRef(ref, baseDir, { layer: 'A', module: mod, kind: 'report-meta', source: `report:${reportRel}#meta` });
      }
      if (!/</.test(s) && looksLikePath(s)) {
        reg.addRef(s, baseDir, { layer: 'A', module: mod, kind: 'report-meta', source: `report:${reportRel}#meta` });
      }
    });
  } else {
    const d = payload.data;
    for (const p of d.pairs || []) {
      for (const pic of p.pics || []) addEv(pic, 'report-pair', `report:${reportRel}#pair:${p.label}`);
    }
    for (const r of d.rows || []) addEv(`evidence/${r.id}-phase/checks.json`, 'report-soak', `report:${reportRel}#rows:${r.label}`);
    for (const b of d.bridge || []) addEv(`evidence/${b.id}/checks.json`, 'report-bridge', `report:${reportRel}#bridge:${b.id}`);
    const cool = d.cool || {};
    for (const v of cool.cold || []) addEv(`evidence/${v.id}/checks.json`, 'report-cold', `report:${reportRel}#cool:${v.id}`);
    for (const v of cool.story || []) addEv(`evidence/${v.id}/checks.json`, 'report-cold', `report:${reportRel}#cool:${v.id}`);
    if (d.t) addEv(`evidence/${d.t}-normal/checks.json`, 'report-normal', `report:${reportRel}#normal:${d.t}`);
  }
}

function collectDocDeps(docRel, text, reg) {
  for (const ref of extractMarkdownRefs(text)) {
    reg.addRef(ref, path.posix.dirname(docRel), { layer: 'A', module: 'acceptance-doc', kind: 'doc-link', source: `doc:${docRel}` });
  }
}

function collectJsonDeps(jsonRel, obj, reg) {
  // Quality/docs 下的报告配置链接按报告所在 Quality/ 解析。
  const baseDir = jsonRel.startsWith('Quality/docs/') ? 'Quality' : path.posix.dirname(jsonRel);
  walkJsonStrings(obj, s => {
    for (const ref of extractHtmlRefs(s)) {
      reg.addRef(ref, baseDir, { layer: 'A', module: 'json', kind: 'json-html', source: `json:${jsonRel}` });
    }
    if (!/</.test(s) && looksLikePath(s)) {
      reg.addRef(s, baseDir, { layer: 'A', module: 'json', kind: 'json-path', source: `json:${jsonRel}` });
    }
  });
}

function localFile(root, rel) {
  return path.join(root, ...rel.split('/'));
}

function readText(root, tree, rel) {
  const b = tree.read(rel);
  if (b) return b.toString('utf8');
  const lp = localFile(root, rel);
  if (fs.existsSync(lp) && fs.statSync(lp).isFile()) return fs.readFileSync(lp, 'utf8');
  return null;
}

function collectCheckerDeps(root, tree, reg) {
  // 全项目回归初始化夹具：解析 r6suite.cjs 中 stage('Quality/evidence/'+n) 列表。
  const pinned = new Map();
  const pinnedSrc = readText(root, tree, CHECKER_SCRIPTS.pinned);
  if (pinnedSrc) {
    const pre = /pinned\('([^']+)','([0-9a-f]{64})'\)/g;
    let m;
    while ((m = pre.exec(pinnedSrc))) {
      if (m[1].startsWith('QF-') || m[1].startsWith('Q0-')) pinned.set('Quality/evidence/' + m[1], m[2]);
    }
  }
  const initSrc = readText(root, tree, CHECKER_SCRIPTS.init);
  if (initSrc) {
    const re = /for\(const n of \[([^\]]*)\]\)stage\('Quality\/evidence\/'\+n\)/g;
    let m;
    while ((m = re.exec(initSrc))) {
      for (const q of m[1].matchAll(/'([^']+)'/g)) {
        const p = 'Quality/evidence/' + q[1];
        reg.add({
          path: p, layer: 'B', required: true, module: 'checker-full-regression',
          kind: 'checker-fixture', source: `${CHECKER_SCRIPTS.init}#stage:${q[1]}`,
          expectedSha256: pinned.get(p) || null
        });
      }
    }
  }

  // HUD 专项：从三份脚本的 tapes 表读取试玩记录，并按 result.json 行逐图校验散列。
  const seenTape = new Set();
  for (const script of CHECKER_SCRIPTS.hud) {
    const src = readText(root, tree, script);
    if (!src) continue;
    const block = src.match(/const tapes=\{([\s\S]*?)\};/);
    if (!block) continue;
    for (const m of block[1].matchAll(/(AW\d+):\['([^']+)','([^']+)',(\d+)\]/g)) {
      const key = `${m[1]}:${m[2]}:${m[3]}:${m[4]}`;
      if (seenTape.has(key)) continue;
      seenTape.add(key);
      const dir = `GameChecker/reports/R6-20261229-${m[2]}/${m[3]}`;
      const end = Number(m[4]);
      const resultRel = `${dir}/result.json`;
      reg.add({
        path: resultRel, layer: 'B', required: true, module: 'checker-hud',
        kind: 'hud-record', source: `${script}#tapes:${m[1]}`
      });
      const text = readText(root, tree, resultRel);
      if (!text) continue;
      const result = JSON.parse(text);
      const rows = (result.rows || []).slice(1, end + 1);
      for (const row of rows) {
        if (!row.file) continue;
        reg.add({
          path: `${dir}/${row.file}`, layer: 'B', required: true, module: 'checker-hud',
          kind: 'hud-screenshot', source: `result:${resultRel}#seq:${row.seq}`,
          expectedSha256: typeof row.digest === 'string' && /^[0-9a-f]{64}$/.test(row.digest) ? row.digest : null
        });
      }
    }
  }

  // 指定输入回放：解析 r68batch.cjs 的 replay 会话表，补充 actions.jsonl。
  const batchSrc = readText(root, tree, CHECKER_SCRIPTS.batch);
  if (batchSrc) {
    const oldM = batchSrc.match(/const old='([^']+)'/);
    const rawM = batchSrc.match(/raw=old\+'-([^']+)'/);
    const arrM = batchSrc.match(/for\(const \[name,session,player,n\] of \[([\s\S]*?)\]\)\{/);
    if (oldM && rawM && arrM) {
      const rawVal = oldM[1] + '-' + rawM[1];
      for (const m of arrM[1].matchAll(/\[\s*'([^']+)'\s*,\s*(raw|'[^']*')\s*,\s*'([^']+)'\s*,\s*(\d+)\s*\]/g)) {
        const session = m[2] === 'raw' ? rawVal : m[2].slice(1, -1);
        const dir = `GameChecker/reports/${session}/${m[3]}`;
        reg.add({
          path: `${dir}/actions.jsonl`, layer: 'B', required: true, module: 'checker-replay',
          kind: 'replay-input', source: `${CHECKER_SCRIPTS.batch}#replay:${m[1]}`
        });
      }
    }
  }
}

function collectOptionalDeps(tree, reg) {
  const dirs = new Set();
  for (const dep of reg.map.values()) {
    if (!dep.required) continue;
    const dir = path.posix.dirname(dep.path);
    if (dir.startsWith('Quality/evidence/') || dir.startsWith('GameChecker/reports/')) dirs.add(dir);
  }
  for (const dir of [...dirs].sort()) {
    for (const name of OPTIONAL_COMPANIONS) {
      const p = `${dir}/${name}`;
      if (reg.map.has(p) || tree.has(p)) continue;
      reg.add({
        path: p, layer: 'C', required: false, module: 'historical-optional',
        kind: 'optional-history', source: `optional-companion:${dir}`
      });
    }
  }
}

function collectAll(root, tree, { includeOptional = true } = {}) {
  const reg = createRegistry();
  // 原始清单作为 A 类正式交付基线保留。
  const manifestText = readText(root, tree, PRIOR_MANIFEST);
  if (manifestText) {
    const prior = JSON.parse(manifestText);
    for (const [p, h] of Object.entries(prior.files || {})) {
      reg.add({ path: p, layer: 'A', required: true, module: 'prior-manifest', kind: 'delivery', source: PRIOR_MANIFEST, expectedSha256: LIVING_DOCS.has(p) ? null : h });
    }
  }
  for (const reportRel of REPORT_FILES) {
    const html = readText(root, tree, reportRel);
    if (html) collectReportDeps(reportRel, html, reg);
  }
  for (const docRel of DOC_FILES) {
    const md = readText(root, tree, docRel);
    if (md) collectDocDeps(docRel, md, reg);
  }
  // 其他顶层 JSON 元数据（如报告展示配置）中的资源路径。
  for (const jsonRel of ['Quality/docs/R6-report.json', 'Quality/docs/R6.8-report.json', 'Quality/docs/R6.8-round2.json']) {
    const txt = readText(root, tree, jsonRel);
    if (txt) {
      try { collectJsonDeps(jsonRel, JSON.parse(txt), reg); } catch { /* 忽略非 JSON */ }
    }
  }
  collectCheckerDeps(root, tree, reg);
  if (includeOptional) collectOptionalDeps(tree, reg);
  return reg;
}

function evaluate({ root = REPO_ROOT, rev = 'HEAD', staged = false, verifyHashes = true, includeOptional = true } = {}) {
  const resolved = revParse(root, rev);
  const tree = makeTreeReader(root, resolved, { staged });
  const reg = collectAll(root, tree, { includeOptional });
  const results = [];
  if (verifyHashes) {
    tree.prefetch([...reg.map.values()].filter(d => d.expectedSha256 && tree.has(d.path)).map(d => d.path));
  }
  for (const dep of reg.map.values()) {
    const local = localFile(root, dep.path);
    const localExists = fs.existsSync(local) && fs.statSync(local).isFile();
    const inTree = tree.has(dep.path);
    let status;
    if (!inTree) {
      status = localExists ? 'local-only' : 'missing';
    } else if (dep.expectedSha256 && verifyHashes) {
      const got = tree.sha256(dep.path);
      status = got === dep.expectedSha256 ? 'committed' : 'hash-mismatch';
    } else {
      status = 'committed';
    }
    results.push({ ...dep, status, localExists, inTree });
  }
  const required = results.filter(r => r.required);
  const optional = results.filter(r => !r.required);
  const summarize = list => {
    const out = { total: list.length, committed: 0, 'local-only': 0, missing: 0, 'hash-mismatch': 0 };
    for (const r of list) out[r.status] = (out[r.status] || 0) + 1;
    return out;
  };
  const requiredSummary = summarize(required);
  const optionalSummary = summarize(optional);
  const issues = required.filter(r => r.status !== 'committed');
  const byModule = {};
  for (const r of issues) {
    byModule[r.module] = byModule[r.module] || { total: 0, 'local-only': 0, missing: 0, 'hash-mismatch': 0 };
    byModule[r.module].total++;
    byModule[r.module][r.status]++;
  }
  return {
    root, rev, resolved, staged, required: requiredSummary, optional: optionalSummary,
    issues, byModule, invalid: reg.invalid, external: [...reg.external].sort(), results
  };
}

function generateManifest({ root = REPO_ROOT, rev = 'HEAD', worktree = false } = {}) {
  const ev = evaluate({ root, rev, verifyHashes: true, includeOptional: true });
  const bad = ev.issues.filter(r => r.required);
  if (bad.length) {
    throw new Error(`仍有 ${bad.length} 个必需资源未在 ${rev} 提交树中`);
  }
  const tree = makeTreeReader(root, revParse(root, rev));
  tree.prefetch(ev.results.filter(r => r.required).map(r => r.path));
  const entries = [];
  for (const r of ev.results) {
    if (r.required) {
      const lp = localFile(root, r.path);
      const buf = worktree && fs.existsSync(lp) ? fs.readFileSync(lp) : tree.read(r.path);
      if (!buf) throw new Error('读取 blob 失败: ' + r.path);
      entries.push({
        path: r.path, sha256: sha256(buf), size: buf.length,
        layer: r.layer, required: true, kind: r.kind, module: r.module,
        sources: [...r.sources].sort()
      });
    } else {
      entries.push({
        path: r.path, sha256: null, size: null,
        layer: r.layer, required: false, kind: r.kind, module: r.module,
        sources: [...r.sources].sort()
      });
    }
  }
  entries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const stats = {
    total: entries.length,
    required: entries.filter(e => e.required).length,
    optional: entries.filter(e => !e.required).length,
    byLayer: {},
    byModule: {}
  };
  for (const e of entries) {
    stats.byLayer[e.layer] = (stats.byLayer[e.layer] || 0) + 1;
    const key = e.module;
    stats.byModule[key] = (stats.byModule[key] || 0) + 1;
  }
  return {
    schema: 1,
    name: 'R6.8 验收资源清单（完整版）',
    generatedBy: 'Quality/qa/acceptance-deps.cjs manifest',
    scope: 'A 类为正式交付与报告展示必需资源，B 类为 Checker 回归与指定复测必需输入，C 类为历史实验重制可选归档。',
    defectBaseline: DEFECT_BASELINE,
    priorManifest: PRIOR_MANIFEST,
    priorEntries: 1768,
    layers: {
      A: '正式交付、验收记录与可视化报告实际展示资源',
      B: 'Checker 全项目回归初始化、HUD 专项与指定回放输入',
      C: '历史实验完整重制所需伴随记录，本轮不纳入提交'
    },
    stats,
    entries
  };
}

function whitelist({ root = REPO_ROOT, rev = DEFECT_BASELINE } = {}) {
  const ev = evaluate({ root, rev, verifyHashes: false, includeOptional: false });
  const out = [];
  for (const r of ev.issues) {
    if (!r.required) continue;
    const local = localFile(root, r.path);
    if (!fs.existsSync(local)) continue;
    const buf = fs.readFileSync(local);
    out.push({
      path: r.path,
      sha256: sha256(buf),
      size: buf.length,
      layer: r.layer,
      module: r.module,
      kind: r.kind,
      purpose: r.kind,
      sources: [...r.sources].sort(),
      status: r.status
    });
  }
  out.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const groups = {};
  for (const e of out) {
    const g = e.module === 'R6.5-report' ? 'group1-r65-report'
      : e.module.startsWith('R6.8') ? 'group2-r68-report'
      : e.module.startsWith('checker-') ? 'group3-checker-inputs' : 'other';
    groups[g] = (groups[g] || 0) + 1;
  }
  return { rev: ev.resolved, total: out.length, totalBytes: out.reduce((s, e) => s + e.size, 0), groups, files: out };
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--staged') args.staged = true;
    else if (a === '--no-hash') args.noHash = true;
    else if (a === '--worktree') args.worktree = true;
    else if (a.startsWith('--')) { args[a.slice(2)] = argv[++i]; }
    else args._.push(a);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0] || 'check';
  if (cmd === 'help' || args.help) {
    console.log('用法:\n  node Quality/qa/acceptance-deps.cjs check [--rev <rev>] [--staged] [--no-hash]\n  node Quality/qa/acceptance-deps.cjs manifest [--rev <rev>] --out <file>\n  node Quality/qa/acceptance-deps.cjs whitelist [--rev 54aa8fd] [--out <file>] [--paths-out <file>]');
    return 0;
  }
  const rev = args.rev || 'HEAD';
  if (cmd === 'check') {
    const ev = evaluate({ rev, staged: !!args.staged, verifyHashes: !args.noHash, includeOptional: true });
    const report = {
      rev: ev.rev, resolved: ev.resolved, staged: ev.staged,
      required: ev.required, optional: ev.optional,
      byModule: ev.byModule, invalid: ev.invalid, external: ev.external,
      issues: ev.issues.map(r => ({ path: r.path, status: r.status, module: r.module, kind: r.kind, sources: r.sources }))
    };
    console.log(JSON.stringify(report, null, 2));
    return ev.issues.length || ev.invalid.length ? 1 : 0;
  }
  if (cmd === 'manifest') {
    const m = generateManifest({ rev, worktree: !!args.worktree });
    const text = JSON.stringify(m, null, 2) + '\n';
    if (args.out) fs.writeFileSync(args.out, text);
    else process.stdout.write(text);
    return 0;
  }
  if (cmd === 'whitelist') {
    const w = whitelist({ rev });
    if (args.out) fs.writeFileSync(args.out, JSON.stringify(w, null, 2) + '\n');
    if (args['paths-out']) fs.writeFileSync(args['paths-out'], w.files.map(f => f.path).join('\n') + '\n');
    console.log(JSON.stringify({ rev: w.rev, total: w.total, totalBytes: w.totalBytes, groups: w.groups }, null, 2));
    return 0;
  }
  console.error('未知命令: ' + cmd);
  return 2;
}

module.exports = {
  REPO_ROOT, DEFECT_BASELINE, PRIOR_MANIFEST,
  sha256, revParse, makeTreeReader, validateRel, resolveRef,
  extractHtmlRefs, extractMarkdownRefs, parseReportPayload,
  createRegistry, collectReportDeps, collectDocDeps, collectJsonDeps,
  collectCheckerDeps, collectOptionalDeps, collectAll,
  evaluate, generateManifest, whitelist
};

if (require.main === module) process.exitCode = main();
