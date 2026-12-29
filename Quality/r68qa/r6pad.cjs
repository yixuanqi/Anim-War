'use strict';
/**
 * Host one or more fresh normal chapters. Requests use the frozen GameChecker/pad.cjs
 * protocol. A version sequence is assigned by the host and withheld from players.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {environment} = require('../../GameChecker/core/run.cjs');
const {play, put} = require('../../GameChecker/core/play.cjs');
const {fileSha, sha} = require('../../GameChecker/core/model.cjs');
const {requireSpace, withWorkspace} = require('../../GameChecker/core/storage.cjs');
const {frozen} = require('../../GameChecker/portable/check.cjs');
const root = path.resolve(__dirname, '../..');
const home = path.join(root, 'GameChecker');
const a = '9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const freeze = 'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
async function main() {
  const [label, candidate, ...assignments] = process.argv.slice(2);
  if (!label || label === '--help') {
    console.log('node Quality/qa/r6pad.cjs R6-<time>-<sha>-<tag> <full-B-sha256> A:R6 B:R6 C:R6');
    console.log('node GameChecker/pad.cjs A show "" <label>');
    console.log('node GameChecker/pad.cjs A "w 450;wait 150" "打算" <label>');
    console.log('node GameChecker/pad.cjs A end "停点理由" <label>');
    return;
  }
  assert.match(label, /^R6-[\w-]{5,45}$/);
  assert.match(candidate, /^[a-f0-9]{64}$/);
  assert.notEqual(candidate, a);
  assert.equal(frozen(), freeze);
  const seen = new Set();
  assert.ok(assignments.length && assignments.length <= 6);
  const jobs = assignments.map(row => {
    assert.match(row, /^[A-Z]:R6?$/);
    const [id, version] = row.split(':');
    assert.ok(!seen.has(id)); seen.add(id);
    const file = path.join(require('../../GameChecker/adapters/animwar-r68/driver.cjs').sourceDir('D24'+version), 'dist/river.html');
    const source = fs.readFileSync(file, 'utf8');
    const digest = sha(source);
    assert.equal(digest, version === 'R' ? a : candidate);
    return {id, version, digest, source};
  });
  const out = path.join(home, 'reports', label);
  const evidence = path.join(root, 'Quality/evidence', label);
  const {env, chromium} = environment();
  Object.assign(process.env, env);
  requireSpace(home);
  assert.ok(!fs.existsSync(out) && !fs.existsSync(evidence), '标签已存在');
  fs.mkdirSync(evidence);
  fs.mkdirSync(out);
  const config = {
    label, frozen:freeze, host:fileSha(__filename),
    pad:fileSha(path.join(home, 'pad.cjs')), play:fileSha(path.join(home, 'core/play.cjs')),
    source:jobs.map(({id,version,digest})=>({id,version,digest})),
    raw:path.relative(evidence, out).split(path.sep).join('/'),
    startedAt:new Date().toISOString()
  };
  put(evidence, 'config.json', config);
  await withWorkspace(home, path.join(root, '.m9-work'), async () => {
    const browser = await chromium.launch({headless:true, executablePath:env.CHROME_PATH, args:['--enable-unsafe-swiftshader']});
    try {
      const results = await Promise.allSettled(jobs.map(async ({id, version, digest, source}) => {
        const dir = path.join(out, id);
        await play({browser, dir, source, id, version, space:()=>requireSpace(home)});
        const result = path.join(dir, 'result.json');
        const r = JSON.parse(fs.readFileSync(result, 'utf8'));
        assert.equal(r.sha256, digest); assert.ok(r.empty);
        assert.deepEqual(r.errors, []);
        assert.deepEqual(r.rows, fs.readFileSync(path.join(dir,'actions.jsonl'),'utf8').trim().split('\n').map(s => JSON.parse(s)));
        for (const row of r.rows) assert.equal(fileSha(path.join(dir,row.file)),row.digest);
        const summary = {id, version, sha256:digest, stop:r.stop, activeMs:r.ms,
          wallMs: Date.parse(r.ended)-Date.parse(r.started), groups:r.rows.length-1, files:r.rows.length,
          result:fileSha(result), actions:fileSha(path.join(dir,'actions.jsonl'))};
        put(evidence, id + '.json', summary);
        return summary;
      }));
      const failures = results.filter(r=>r.status==='rejected').map(r=>String(r.reason));
      put(evidence,'manifest.json',{...config, finishedAt:new Date().toISOString(),
        results:results.map(r=>r.value||null), failures});
      assert.deepEqual(failures, []);
    } finally { await browser.close(); }
  }, {isolateTemp:true});
}
main().catch(e=>{console.error(e);process.exitCode=2});
