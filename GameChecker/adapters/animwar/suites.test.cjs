'use strict';
// Parser tests only. Frozen documents here are unit-test fixtures, never run evidence.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { inspect } = require('./suites.cjs');
const d1 = require('../../../D24TPS/evidence/tps/D1-red.json');
const layers = require('../../../D24TPS/evidence/banks/layers.json');
const current = require('../../../D24TPS/evidence/tps/TPS-05.json');
const old = require('../../../D24D/evidence/bridge/c-red.json');

function check(suite, version, original, code, change = () => {}) {
  const doc = structuredClone(original);
  const row = {
    suite, version, errors: [], checks: [], exitCode: code,
    sha256: original.sha256, checkerSha256: original.checker
  };
  change(doc);
  inspect(row, doc);
  return row;
}

test('D1 requires a specific negative signature and expected exit 1', () => {
  assert.deepEqual(check('animation','D1',d1,1).errors, []);
  assert.ok(check('animation','D1',d1,2).errors.length);
  assert.ok(check('animation','D1',d1,1,d => {
    d.checks[0].ok = false;
    d.checks[1].ok = true;
    d.failures[0] = d.checks[0].id;
  }).errors.length);
  assert.ok(check('animation','D1',current,0).errors.length);
});
test('C exits 0 with two observed failures, not two passes', () => {
  const c = check('bridge','C',old,0);
  assert.deepEqual(c.errors, []);
  assert.deepEqual(c.checks.map(x => x.ok), [false, false]);
  assert.ok(check('bridge','C',old,1).errors.length);
  assert.ok(check('bridge','C',old,0,d => { d.observations = []; }).errors.length);
  assert.ok(check('bridge','C',old,0,d => { delete d.summary.occupied.solid; }).errors.length);
});
test('TPS genuine regression stays a failed check, separate from execution errors', () => {
  const row = check('animation','TPS',current,1,d => {
    d.checks[1].ok = false;
    d.failures = [d.checks[1].id];
  });
  assert.deepEqual(row.errors, []);
  assert.deepEqual(row.checks.filter(c => !c.ok).map(c => c.id), ['idle/ear-high-frequency']);
});
test('same count does not disguise missing IDs, invalid results or a different script', () => {
  for (const change of [
    d => d.checks.pop(),
    d => { d.checks[4].id = d.checks[5].id; },
    d => { d.checks[4].ok = 'true'; },
    d => { d.failures = ['hidden']; },
    d => { d.errors = ['fatal']; },
    d => { delete d.errors; },
    d => { d.pageErrors = ['error']; },
    d => { d.external = ['unexpected']; },
    d => { d.sha256 = 'another file'; },
    d => { d.checker = 'another checker'; }
  ]) assert.ok(check('animation','TPS',current,0,change).errors.length);
});
test('layers checks grouped summaries and underlying animation frames', () => {
  assert.deepEqual(check('layers','TPS',layers,0).errors, []);
  assert.ok(check('layers','TPS',layers,0,d => d.summary.animation.pass--).errors.length);
  assert.ok(check('layers','TPS',layers,0,d => d.animation.frames--).errors.length);
  assert.ok(check('layers','TPS',layers,0,d => d.animation.failed++).errors.length);
});
