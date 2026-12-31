import test from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../core/store.mjs';

// Inject one failure into an otherwise ordinary synchronous Storage.
class Storage {
  data = new Map();
  getItem(key) { return this.data.get(key) ?? null; }
  removeItem(key) { this.data.delete(key); }
  setItem(key, value) {
    if (key === this.fail) {
      this.fail = null;
      if (this.silent) return;
      throw new Error('quota');
    }
    this.data.set(key, value);
  }
}
const sample = (chapter = 1, runId = 'night', mode = 'play') =>
  ({chapter, runId, mode, bag: {roll: 1}});
const validate = s => Number.isInteger(s.chapter) && s.chapter >= 1 && s.chapter <= 5;
const open = (s, options) => openStore(s, {validate, ...options});
const throws = (fn, code) => assert.throws(fn, {code});

test('fresh slot, detached data and same-run chapter handoff', () => {
  const s = new Storage(), a = open(s);
  assert.equal(a.load(), null);
  assert.equal(a.revision, 0);
  const state = sample();
  assert.equal(a.save(state), 1);
  state.bag.roll = 0;
  assert.deepEqual(a.load(), sample());
  const second = a.load();
  second.chapter = 2;
  assert.equal(open(s).load().chapter, 1);
  assert.equal(a.save(second), 2);
  const b = open(s);
  assert.deepEqual(b.load(), second);
  assert.equal(b.revision, 2);
  assert.equal(b.recovered, false);
});

test('fixture, different slots and R7.1 never share progress', () => {
  const s = new Storage(), p = open(s), f = open(s, {mode: 'fixture'});
  const old = 'animwar.shuangxi.d24.r71.banks.chapter.D';
  s.setItem(old, 'protected');
  p.save(sample());
  f.save(sample(3, 'demo', 'fixture'));
  assert.equal(p.load().chapter, 1);
  assert.equal(f.load().chapter, 3);
  throws(() => p.save(f.load()), 'INVALID');
  assert.equal(open(s, {slot: 'other'}).load(), null);
  throws(() => open(s, {slot: 'main.0'}), 'CONFIG');
  throws(() => open(s, {mode: 'practice'}), 'CONFIG');
  assert.equal(s.getItem(old), 'protected');
  // Even copying all keys across namespaces cannot promote a fixture.
  const other = open(s, {slot: 'other'});
  for (const [i, key] of [p.keys.head, ...p.keys.banks].entries()) {
    const raw = s.getItem(key);
    if (raw !== null) s.setItem([other.keys.head, ...other.keys.banks][i], raw);
  }
  throws(() => other.load(), 'CORRUPT');
});

test('reject loss during JSON serialization and require affirmative validation', () => {
  const s = new Storage(), a = open(s);
  const cyclic = sample();
  cyclic.loop = cyclic;
  for (const value of [undefined, Infinity, NaN, 1n, Symbol(), new Set(), new Date(),
    () => {}, cyclic, Array(1), {toJSON: () => 1}]) {
    throws(() => a.save({...sample(), value}), 'INVALID');
  }
  for (const bad of [null, sample(8), sample(2, ''), sample(1, 4), sample(1, 'x', 'fixture')]) {
    throws(() => a.save(bad), 'INVALID');
  }
  throws(() => openStore(s), 'CONFIG');
  for (const check of [() => undefined, () => { throw new Error('invalid'); }, () => 1]) {
    throws(() => open(s, {validate: check}).save(sample()), 'INVALID');
  }
  assert.equal(s.data.size, 0);
});

test('damage including a valid JSON edit recovers only committed prior bank and repairs safely', () => {
  const s = new Storage(), a = open(s);
  a.save(sample());
  a.save(sample(2));
  const [previous, active] = a.keys.banks;
  s.setItem(active, s.getItem(active).replace('"chapter":2', '"chapter":4'));
  const b = open(s);
  assert.equal(b.load().chapter, 1);
  assert.equal(b.recovered, true);
  assert.equal(b.save(sample(3)), 3);
  assert.equal(b.recovered, false);
  assert.equal(open(s).load().chapter, 3);
  s.setItem(active, '{');
  assert.equal(b.load().chapter, 1);
  s.removeItem(previous);
  throws(() => b.load(), 'CORRUPT');
  throws(() => b.save(sample()), 'CORRUPT');
});

test('stale or unread pages cannot rewind progress or silently recreate a deleted slot', () => {
  const s = new Storage(), a = open(s), b = open(s);
  a.load();
  b.save(sample(1));
  throws(() => a.save(sample(1)), 'STALE');
  throws(() => open(s).save(sample(1)), 'STALE');
  a.load();
  b.save(sample(2));
  throws(() => a.save(sample(3)), 'STALE');
  assert.equal(a.load().chapter, 2);
  s.data.clear();
  throws(() => a.save(sample(3)), 'STALE');
});

test('new run needs confirmation and must not fall back to another run', () => {
  const s = new Storage(), a = open(s);
  a.save(sample(4));
  const next = sample(1, 'morning');
  throws(() => a.save(next), 'RUN_MISMATCH');
  throws(() => a.replace(next), 'CONFIRM');
  throws(() => a.replace(next, {confirmRunId: 'other'}), 'CONFIRM');
  assert.equal(a.replace(next, {confirmRunId: 'night'}), 2);
  assert.deepEqual(open(s).load(), next);
  s.removeItem(a.keys.banks[1]);
  throws(() => open(s).load(), 'CORRUPT');
});

test('a valid same-run save must extend the committed journey and its exact costs', () => {
  const s = new Storage(), a = open(s);
  const start = {...sample(), history: [], costs: [], origin: {mode:'play', hero:{hp:52, ammo:4}}};
  const north = {...start, history:['post'], costs:[{ammo:2, roll:1}]};
  const done = {...north, history:['post','trace'], costs:[{roll:1, ammo:2}, {ticks:500}],
    origin:{hero:{ammo:4, hp:52}, mode:'play'}};
  a.save(start);
  a.save(north);
  assert.equal(a.save(done), 3);
  const reopened = open(s);
  reopened.load();
  const next = {...done, history:[...done.history,'dark'], costs:[...done.costs,{}]};
  for (const wrong of [start, north, sample(), {...next, history:['post','carry','dark']},
    {...next, costs:[{roll:1, ammo:1}, {ticks:500}, {}]},
    {...next, costs:[...done.costs]}, {...next, origin:{...done.origin, hero:{ammo:1, hp:52}}}]) {
    throws(() => reopened.save(wrong), 'DIVERGED');
    assert.deepEqual(open(s).load(), done);
  }
  assert.equal(reopened.save(next), 4);
  assert.equal(reopened.replace({...start, runId:'morning'}, {confirmRunId:'night'}), 5);
});

test('history without resource accounting is still append-only', () => {
  const s = new Storage(), a = open(s);
  a.save({...sample(), history:['post']});
  throws(() => a.save({...sample(), history:['alley']}), 'DIVERGED');
  assert.equal(a.save({...sample(), history:['post','carry']}), 2);
});

test('incomplete metadata cannot be guessed from uncommitted banks', () => {
  const s = new Storage(), a = open(s);
  a.save(sample());
  s.setItem(a.keys.head, '{');
  throws(() => open(s).load(), 'CORRUPT');
  s.removeItem(a.keys.head);
  throws(() => open(s).load(), 'CORRUPT');
});

test('storage errors do not look like an empty slot', () => {
  const s = new Storage();
  s.getItem = () => { throw new Error('access denied'); };
  throws(() => open(s).load(), 'IO');
  throws(() => open(s).save(sample()), 'IO');
});

for (const silent of [true, false]) {
  for (const bank of [true, false]) {
    test(`failed ${bank ? 'bank' : 'commit'} write, ${silent ? 'silent' : 'exception'}`, () => {
      const s = new Storage(), a = open(s);
      s.silent = silent;
      for (let n = 1; n <= 3; n++) {
        const snapshot = new Map(s.data);
        s.fail = bank ? a.keys.banks[(n - 1) % 2] : a.keys.head;
        throws(() => a.save(sample(n)), 'IO');
        assert.deepEqual(s.data, snapshot);
        assert.deepEqual(open(s).load(), n === 1 ? null : sample(n - 1));
        assert.equal(a.save(sample(n)), n);
      }
    });
  }
}

test('future version locked, explicit chained migration, wrong run and interrupted commit', () => {
  const s = new Storage(), old = open(s);
  old.save(sample());
  const v3 = (migrations = {}) => open(s, {version: 3, migrations});
  throws(() => v3().load(), 'MIGRATION_REQUIRED');
  throws(() => v3().migrate(), 'MIGRATION_REQUIRED');
  throws(() => v3({1: x => ({...x, runId: 'other'}), 2: x => x}).migrate(), 'INVALID');
  const a = v3({1: x => ({...x, step: 2}), 2: x => ({...x, step: x.step + 1})});
  s.fail = a.keys.head;
  throws(() => a.migrate(), 'IO');
  assert.deepEqual(old.load(), sample());
  assert.deepEqual(a.migrate(), {...sample(), step: 3});
  assert.equal(a.revision, 2);
  assert.equal(a.load().step, 3);
  throws(() => old.load(), 'FUTURE');
  throws(() => old.save(sample()), 'FUTURE');
  throws(() => old.migrate(), 'FUTURE');
  assert.equal(v3().load().step, 3);
});
