// Run with no arguments for reproducibility JSON. --strict additionally
// requires exact labels. --report .m9-work/runs/<new-batch>/holdout.json
// writes the per-case evidence including the complete first failing input.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const locked = '09aaf88c1e4a6776d232264d0d403b4aaf7588d43ed202eac87cb1e79099d830';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = name => hash(fs.readFileSync(new URL(name,import.meta.url)));
const repo = fileURLToPath(new URL('../../',import.meta.url));

function checkDirectory(dir,create=false) {
  const parent = path.dirname(dir);
  if (parent!==dir) checkDirectory(parent,create);
  if (create && !fs.lstatSync(dir,{throwIfNoEntry:false})) fs.mkdirSync(dir);
  assert(fs.lstatSync(dir).isDirectory() && !path.relative(dir,fs.realpathSync.native(dir)),
    'refusing directory link or redirect');
}

function allocateReport(dest) {
  const file = path.resolve(dest), batch = path.dirname(file), runs = path.dirname(batch);
  const roots = [path.join(repo,'.m9-work')];
  if (process.env.ANIMWAR_WORK_ROOT && path.relative(path.join(roots[0],'runs'),runs)) {
    const root = process.env.ANIMWAR_WORK_ROOT;
    assert(path.isAbsolute(root) && !/^[\\/]{2}/.test(root), 'expected local absolute work root');
    const rel = path.relative(repo,root);
    assert(path.isAbsolute(rel) || rel.startsWith('..'+path.sep), 'external root must be outside repository');
    roots.push(root);
  }
  assert(roots.some(root => path.relative(path.join(root,'runs'),runs)===''),
    'expected --report <work-root>/runs/<new-batch>/<file>.json');
  for (const name of [path.basename(batch),path.basename(file,'.json')]) {
    assert(/^[a-z0-9][a-z0-9_-]{0,47}$/i.test(name) && !/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name),
      'invalid batch or file name');
  }
  assert.equal(path.extname(file),'.json');
  checkDirectory(runs,true);
  fs.mkdirSync(batch); // Exclusive batch, including on failed previous runs.
  checkDirectory(batch);
  return file;
}

function tally(records) {
  const result = {n:records.length,tp:0,tn:0,fp:0,fn:0,unknown:0,error:0};
  for (const row of records) result[row.key]++;
  return result;
}

async function main() {
  const {values:{strict=false,report}} = parseArgs({
    options:{strict:{type:'boolean'},report:{type:'string'}}
  });
  const output = report===undefined ? null : allocateReport(report);
  const casesSha256 = digest('holdout.cases.mjs');
  assert.equal(casesSha256,locked,'holdout inputs changed');
  const {cases,sources} = await import('./holdout.cases.mjs');
  const tests = [...cases()];
  assert.equal(tests.length,90);
  assert.equal(new Set(tests.map(c=>c.id)).size,tests.length);
  const detectors = {fabric:digest('fabric.mjs'),visibility:digest('visibility.mjs')};
  const {fabric} = await import('./fabric.mjs');
  const {visibility} = await import('./visibility.mjs');
  const results = [];
  let firstInput;
  for (const {group,id,source,expected,input,oracle} of tests) {
    const inputSha256 = hash(JSON.stringify(input));
    let actual, reason, metrics;
    try {
      const result = (group==='fabric'?fabric:visibility)(structuredClone(input));
      assert(['pass','risk','unknown'].includes(result?.status),'invalid detector status');
      ({status:actual,reason,metrics} = result);
    } catch (err) {
      actual = 'error';
      reason = String(err);
    }
    const key = actual==='pass' ? (expected==='pass'?'tn':'fn')
      : actual==='risk' ? (expected==='risk'?'tp':'fp') : actual;
    if (expected!==actual) firstInput ??= input;
    results.push({group,id,source,expected,actual,key,inputSha256,oracle,reason,metrics});
  }
  assert.equal(digest('holdout.cases.mjs'),casesSha256);
  for (const key of Object.keys(detectors)) assert.equal(digest(key+'.mjs'),detectors[key]);
  const mismatches = results.filter(r => r.actual!==r.expected)
    .map(({group,id,key,source,expected,actual,reason,inputSha256}) =>
      ({group,id,key,source,expected,actual,reason,inputSha256}));
  const groups = Object.fromEntries(Object.keys(detectors).map(key =>
    [key,tally(results.filter(row=>row.group===key))]));
  const bySource = Object.fromEntries([...Object.keys(sources),'synthetic'].map(key =>
    [key,tally(results.filter(row=>row.source===key))]));
  const completed = results.every(r => r.key!=='error');
  const matched = mismatches.length===0;
  const exitCode = !completed ? 2 : strict && !matched ? 1 : 0;
  const summary = {
    completed,matched,strict,exitCode,total:results.length,correct:results.length-mismatches.length,
    groups,bySource,firstFailure:mismatches[0]??null,mismatches,
    casesSha256,scorerSha256:digest('holdout.mjs'),detectors
  };
  if (output) {
    const bytes = JSON.stringify({...summary,sources,results,firstInput:firstInput??null},null,2)+'\n';
    checkDirectory(path.dirname(output));
    fs.writeFileSync(output,bytes,{flag:'wx'});
    summary.report = {file:output,sha256:hash(bytes)};
  }
  console.log(JSON.stringify(summary));
  process.exitCode = exitCode;
}

main().catch(err => {
  console.error(String(err));
  process.exitCode = 2;
});
