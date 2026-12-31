import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// A fork copies the serialized bytes, never an in-memory player's object.
// Every branch gets the exact committed parent and its fallback bank.
export class MemoryStorage extends Map {
  get length() { return this.size }
  key(i) { return [...this.keys()][i] ?? null }
  getItem(k) { return this.get(String(k)) ?? null }
  setItem(k,v) { this.set(String(k),String(v)) }
  removeItem(k) { this.delete(String(k)) }
}

// The oracle predicts from the command trace only. It must not derive its list
// of legal commands, next chapter, or ending from the observed runtime.
export function explore(api, spec, openStore, {chapter=null, prefix=null}={}) {
  const target = spec.chapters.indexOf(chapter);
  if (chapter !== null) assert.ok(target >= 0, 'unknown chapter');
  if (prefix !== null) assert.ok(target >= 0 && Array.isArray(prefix), 'prefix requires chapter');
  const chapters = Object.fromEntries((chapter ? [chapter] : spec.chapters).map(k =>
    [k, {entries:0, states:0, transitions:0, exits:0}]));
  const summary = {chapters, endings:Object.create(null), restores:0, rejected:0, witnesses:{}};
  const digest = createHash('sha256');
  const settings = {slot:'check', mode:'fixture', validate:api.validate};
  const initial = {mode:settings.mode, runId:'check-01'};
  let current = [], visited = 0;

  function persist(bytes, parent, next) {
    const fork = new MemoryStorage(bytes);
    const store = openStore(fork, settings);
    assert.deepEqual(store.load(), parent, 'previous checkpoint restore drift');
    const before = structuredClone(next);
    store.save(next);
    assert.deepEqual(next, before, 'mutation on save');
    const restored = openStore(fork,settings).load();
    assert.deepEqual(restored, before, 'restore drift');
    summary.restores++;
    return {bytes:fork,state:restored};
  }

  function walk(path, state, previous, bytes) {
    current = path;
    // Fail closed on branching cycles or runaway adapters. Never truncate and
    // print partial coverage as a passing result.
    assert.ok(path.length <= 100 && ++visited <= 100000, 'traversal budget exceeded');
    const expected = spec.predict(path);
    const {chapter:key, ending, choices} = expected;
    const index = spec.chapters.indexOf(key);
    const boundary = !previous || previous.chapter !== key;
    assert.ok(index >= 0, 'unknown model chapter');
    assert.equal(state.chapter,key,'chapter mismatch');
    assert.equal(state.ending,ending,'ending mismatch');
    assert.equal(state.mode,initial.mode,'mode changed');
    assert.equal(state.runId,initial.runId,'runId changed');
    assert.deepEqual(state.history,path,'command history mismatch');
    spec.checkState?.(state,previous,path);
    assert.equal(api.validate(state),true,'invalid state');
    const saved = persist(bytes, previous, state);
    const s = saved.state;
    const actual = api.available(s);
    assert.deepEqual(s,state,'mutation by available');
    assert.ok(Array.isArray(actual),'choices must be an array');
    if (ending === null) assert.ok(actual.length,'dead-end');
    else assert.equal(actual.length,0,'actions available after ending');
    assert.deepEqual([...actual].sort(), [...choices].sort(), 'choices mismatch');
    // A chapter-only scan still verifies the successor's saved entry state
    // and menu, but executes no commands in that successor.
    if (target >= 0 && index > target) return;
    const active = target < 0 || index === target;
    let selected = choices;
    if (!active && prefix !== null) {
      const id = prefix[path.length];
      if (id !== undefined) current = [...path,id];
      assert.ok(choices.includes(id),'invalid or incomplete entry prefix');
      selected = [id];
    }
    if (active) {
      if (boundary && prefix !== null) assert.deepEqual(path,prefix,'prefix must stop at chapter entry');
      const stats = chapters[key];
      stats.states++;
      if (boundary) stats.entries++;
      digest.update(JSON.stringify([path,s,actual])+'\n');
      if (ending !== null) {
        summary.endings[ending] = (summary.endings[ending] ?? 0)+1;
        if (!Object.hasOwn(summary.witnesses,ending)) summary.witnesses[ending] = path;
      }
      spec.observe?.(summary,s,path);
      // Hiding an option in the UI cannot replace domain-layer rejection.
      for (const id of [...spec.actions,'__unknown__']) {
        if (choices.includes(id)) continue;
        current = [...path,id];
        assert.throws(()=>api.act(s,id), 'illegal action bypass: '+id);
        assert.deepEqual(s,state,'mutation on rejected action');
        summary.rejected++;
      }
    }
    for (const id of selected) {
      current = [...path,id];
      const next = api.act(s,id);
      assert.deepEqual(s,state,'mutation of parent state');
      if (active) {
        chapters[key].transitions++;
        if (next.chapter !== key || next.ending !== null) chapters[key].exits++;
      }
      walk(current,next,state,saved.bytes);
    }
  }
  try {
    walk([],api.newCampaign({...initial}),null,new MemoryStorage());
    current = [];
    for (const c of Object.values(chapters)) assert.ok(c.entries && c.exits,'unreachable chapter or no exit');
    spec.checkCoverage?.(summary,{chapter,prefix});
    return {...summary, traceSha256:digest.digest('hex')};
  } catch (err) {
    throw Object.assign(new Error(err.message,{cause:err}), {path:current});
  }
}
