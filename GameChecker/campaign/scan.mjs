import { parseArgs } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import integrity from '../v2/core/integrity.cjs';
import runner from '../../tools/qa-run.cjs';

const {root,tree,walk} = integrity;
const inputs = () => tree(['Campaign/core','Campaign/chapters','GameChecker/campaign']
  .flatMap(dir=>walk(path.join(root,dir))).filter(f=>f.endsWith('.mjs'))).tree;

// Stdout-only by default. Optional reports use the same permitted work root
// as qa-run. Never create parent directories through junctions or symlinks.
function ensureDirectory(dir) {
  const before = path.dirname(dir);
  if (before !== dir) ensureDirectory(before);
  if (!fs.lstatSync(dir,{throwIfNoEntry:false})) fs.mkdirSync(dir);
  if (!fs.lstatSync(dir).isDirectory() || path.relative(dir,fs.realpathSync.native(dir))) {
    throw Error('unsafe output directory: '+dir);
  }
}
function destination(id) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(id)) throw Error('invalid report label');
  const runs = path.join(runner.workRoot(root,process.env),'runs');
  ensureDirectory(runs);
  const dir = path.join(runs,'campaign-'+id);
  fs.mkdirSync(dir);
  ensureDirectory(dir);
  return path.join(dir,'scan.json');
}

const report = {schema:1, checker:'campaign', mode:'fixture', ok:false, exitCode:2};
let output;
try {
  const {values} = parseArgs({options:{chapter:{type:'string'},prefix:{type:'string'},report:{type:'string'}}});
  report.chapter = values.chapter ?? null;
  report.prefix = values.prefix?.split('.') ?? null;
  if (values.report !== undefined) {
    output = destination(values.report === 'fresh' ? randomUUID() : values.report);
    report.output = output;
  }
  report.sourceSha256 = inputs();
  // Read the source stamp before loading any editable campaign module.
  const {audit} = await import('./animwar.mjs');
  report.exitCode = 1;
  report.coverage = audit({chapter:report.chapter,prefix:report.prefix});
  if (report.sourceSha256 !== inputs()) throw Error('source changed during run');
  report.exitCode = 0;
  report.ok = true;
} catch (err) {
  report.firstFailure = {path:err.path ?? null, reason:err.message};
}
try {
  if (output) fs.writeFileSync(output, JSON.stringify(report,null,2)+'\n',{flag:'wx'});
} catch (err) {
  report.ok = false;
  report.exitCode = 2;
  report.outputError = err.message;
}
console.log(JSON.stringify(report,null,2));
process.exitCode = report.exitCode;
