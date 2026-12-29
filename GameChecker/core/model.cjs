'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');

const sha = data => createHash('sha256').update(data).digest('hex');
const fileSha = filename => sha(fs.readFileSync(filename));
const put = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const validSha = v => typeof v === 'string' && /^[\da-f]{64}$/.test(v);
function slug(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id) ||
      /^(aux|nul|con|prn|com\d|lpt\d)$/i.test(id)) throw Error('无效标识 ' + id);
  return id;
}
function evidencePath(root, rel) {
  if (typeof rel !== 'string' || rel.split('/').some(p => !/^[a-z0-9_-][a-z0-9._-]*$/i.test(p))) {
    throw Error('证据路径不合法 ' + rel);
  }
  const file = path.join(root, rel);
  const relative = path.relative(fs.realpathSync(root), fs.realpathSync(file));
  if (path.isAbsolute(relative) || relative.split(path.sep).includes('..') ||
      !fs.statSync(file).isFile()) throw Error('证据越界 ' + rel);
  return file;
}

// A failing assertion on an approved old build is evidence only if the adapter
// also checked the expected signatures. Test harness errors always take priority.
function summarize(results, errors = []) {
  const ids = new Set();
  const versions = new Map();
  const stats = { current: { passed: 0, total: 0 }, history: { detected: 0, total: 0 }, invalid: 0 };
  if (!results.length) errors.push('没有执行结果');
  for (const r of results) {
    const names = new Set();
    if (!Array.isArray(r.errors)) r.errors = ['缺少测试执行状态'];
    if (!r.id || ids.has(r.id)) r.errors.push('缺失或重复结果 ID');
    ids.add(r.id);
    if (!['history','current'].includes(r.kind) || !validSha(r.sha256)) r.errors.push('未标明版本类型或构建摘要');
    if (!r.version || (versions.has(r.version) && versions.get(r.version) !== r.sha256)) {
      r.errors.push('缺少版本标识或同一版本混用不同构建');
    }
    versions.set(r.version,r.sha256);
    if (!Array.isArray(r.checks) || !r.checks.length) {
      r.errors.push('没有可用断言');
      r.checks = [];
    }
    for (const check of r.checks) {
      if (!check?.id || names.has(check.id) || typeof check.ok !== 'boolean') {
        r.errors.push('断言不完整或 ID 重复');
        break;
      }
      names.add(check.id);
    }
    if (r.kind === 'history' && !r.errors.length) {
      const failed = r.checks.filter(c => !c.ok).map(c => c.id);
      if (!failed.length || r.expected?.count !== failed.length ||
          r.expected.idsSha256 !== sha(JSON.stringify(failed))) {
        r.errors.push('历史异常签名不匹配，不能据此确认检测能力');
      }
    }
    if (r.errors.length) { stats.invalid++; continue; }
    const n = r.checks.filter(c => c.ok).length;
    stats[r.kind].total += r.checks.length;
    if (r.kind === 'history') {
      stats.history.detected += r.checks.length - n;
    } else stats.current.passed += n;
  }
  if (!stats.current.total) errors.push('缺少有效的当前版本检查');
  const status = errors.length || stats.invalid ? 'error' :
    stats.current.passed !== stats.current.total ? 'fail' : 'pass';
  const breakdown = {};
  for (const source of ['suite','capture']) {
    const rows = results.filter(r => !r.errors.length && (r.source || 'suite')===source);
    const current = rows.filter(r => r.kind==='current').flatMap(r=>r.checks);
    const past = rows.filter(r => r.kind==='history');
    breakdown[source] = {currentPassed:current.filter(c=>c.ok).length,currentTotal:current.length,
      historicalTriggers:past.flatMap(r=>r.checks).filter(c=>!c.ok).length,
      historicalExpected:past.reduce((sum,r)=>sum+r.expected.count,0)};
  }
  return { status, stats, breakdown };
}

function snapshot(dir, entries) {
  put(path.join(dir, 'manifest.json'), { format: 1, files: Object.fromEntries(
    [...new Set(entries)].sort().map(n => [n, fileSha(evidencePath(dir, n))])) });
}
function verify(dir) {
  const manifest = read(path.join(dir, 'manifest.json'));
  if (manifest.format !== 1 || !manifest.files?.['summary.json'] || !manifest.files['report.html']) {
    throw Error('清单不完整');
  }
  for (const [name, hash] of Object.entries(manifest.files)) {
    if (fileSha(evidencePath(dir, name)) !== hash) throw Error('证据已改变 ' + name);
  }
  const data = read(path.join(dir, 'summary.json'));
  if (data.schema !== 1) throw Error('不支持的报告格式');
  for (const rel of [...data.results.map(r => r.evidence), ...data.recordings.flatMap(r => [r.video,r.tape])]) {
    if (rel && !Object.hasOwn(manifest.files, rel)) throw Error('证据未登记 ' + rel);
  }
  const {status,stats,breakdown} = summarize(data.results, [...data.errors]);
  if (status !== data.status || !isDeepStrictEqual(stats,data.stats) ||
      !isDeepStrictEqual(breakdown,data.breakdown)) throw Error('汇总与断言不符');
  const pending = new Map(data.results.filter(r=>r.source==='capture').map(r=>[r.evidence,r]));
  for (const rec of data.recordings) {
    const row = pending.get(rec.tape);
    const tape = read(evidencePath(dir,rec.tape));
    const issues = row?.checks.filter(c=>!c.ok).map(c=>({id:c.id,step:c.step,message:c.message}));
    if (!row || tape.schema!==1 || row.sha256!==rec.sha256 || tape.sha256!==rec.sha256 ||
        tape.id!==rec.group+'-'+rec.version || row.id!=='capture-'+tape.id || row.kind!==rec.kind ||
        tape.driverSha256!==data.driverSha256 || row.checkerSha256!==tape.driverSha256 ||
        rec.frameCount!==tape.steps || tape.steps!==tape.samples.length ||
        tape.samples.some((v,i)=>v.step!==i+1) || !isDeepStrictEqual(issues,tape.issues)) {
      throw Error('录像、输入轨迹与结果行不匹配 ' + rec.tape);
    }
    pending.delete(rec.tape);
  }
  if (pending.size) throw Error('缺少录制索引');
  return data;
}
module.exports = {sha, fileSha, put, read, slug, evidencePath, summarize, snapshot, verify};
