// Synchronous Storage (e.g. localStorage). Only the head commits a bank.
// The snapshot check rejects an old tab after another writer has committed.
// Storage has no multi-key compare-and-swap. If tabs may save concurrently,
// serialize ALL writers with a Web Lock named store.keys.head in the host.
function fail(code, cause) {
  throw Object.assign(new Error('Campaign store ' + code, {cause}), {code});
}

// Detect accidental damage, including an edit that still parses as JSON.
// This is a consistency check, not authentication.
function checksum(text) {
  let n = 2166136261;
  for (let i = 0; i < text.length; ++i) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return n >>> 0;
}

const positive = n => Number.isSafeInteger(n) && n > 0;
const run = id => typeof id === 'string' && id.trim().length > 0;
function hasIdentity(state, mode, runId) {
  return state !== null && typeof state === 'object' && !Array.isArray(state) &&
    state.mode === mode && run(state.runId) && state.runId === runId;
}

// Compare detached JSON trees. A producer may reorder object keys, but
// array order (e.g. resource spending per step) is part of the replay.
function sameJSON(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length &&
    keys.every(k => Object.hasOwn(b, k) && sameJSON(a[k], b[k]));
}

function continues(previous, next) {
  if (!Array.isArray(previous?.history)) return true;
  const prefix = (a, b) => Array.isArray(b) && b.length >= a.length &&
    a.every((entry, i) => sameJSON(entry, b[i]));
  if (!sameJSON(previous.origin, next.origin) || !prefix(previous.history, next.history)) return false;
  if (previous.costs === undefined) return next.costs === undefined;
  return Array.isArray(previous.costs) && previous.costs.length === previous.history.length &&
    prefix(previous.costs, next.costs) && next.costs.length === next.history.length;
}

// JSON.stringify silently drops undefined, functions, sparse entries and
// custom types. Refuse lossy input before touching the previous checkpoint.
function assertJSON(x, parents = new Set()) {
  if (x === null || typeof x === 'string' || typeof x === 'boolean' || Number.isFinite(x)) return;
  if (typeof x !== 'object' || parents.has(x)) fail('INVALID');
  const array = Array.isArray(x);
  if (!array && ![Object.prototype, null].includes(Object.getPrototypeOf(x))) fail('INVALID');
  const keys = Object.keys(x);
  if (Reflect.ownKeys(x).length !== keys.length + Number(array) ||
      (array && keys.length !== x.length)) fail('INVALID');
  parents.add(x);
  for (const [i, key] of keys.entries()) {
    if (array && key !== String(i)) fail('INVALID');
    assertJSON(Object.getOwnPropertyDescriptor(x, key).value, parents);
  }
  parents.delete(x);
}

/**
 * Open a single campaign. validate(data) must return true for the current
 * schema. load() returns detached data or null (empty only). An existing
 * campaign must be loaded before save(). To start a different run, call
 * replace(newState, {confirmRunId: oldState.runId}) after user confirmation.
 * migrate() explicitly applies migrations[n](old) from version n to n+1.
 * Custom migrations must validate their own source formats and stay pure.
 */
export function openStore(storage, {
  slot = 'main', mode = 'play', validate, version = 1, migrations = {}
} = {}) {
  if (!['play', 'fixture'].includes(mode) || typeof slot !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(slot) || !positive(version) ||
      typeof validate !== 'function' || typeof storage?.getItem !== 'function' ||
      typeof storage.setItem !== 'function') fail('CONFIG');
  const prefix = 'animwar.campaign.' + mode + '.' + slot;
  const keys = Object.freeze({
    head: prefix + '.head', banks: Object.freeze([prefix + '.0', prefix + '.1'])
  });
  let base = null;

  function read(key) {
    try { return storage.getItem(key) ?? null; }
    catch (error) { fail('IO', error); }
  }
  function snapshot() {
    const raw = read(keys.head);
    const banks = keys.banks.map(read);
    if (raw === null) {
      if (banks.some(b => b !== null)) fail('CORRUPT');
      return {raw, banks, head: null, selected: null, state: null};
    }
    let head;
    try { head = JSON.parse(raw); } catch (error) { fail('CORRUPT', error); }
    if (head?.wire > 1 || head?.version > version) fail('FUTURE');
    if (head?.wire !== 1 || head.prefix !== prefix || !positive(head.version) ||
        !run(head.runId) || !positive(head.current?.revision)) fail('CORRUPT');
    const {seal, ...fields} = head;
    if (seal !== checksum(JSON.stringify(fields))) fail('CORRUPT');
    // Never infer a committed revision from the largest bank number. A
    // staged save may have been interrupted before it updated the head.
    for (const selected of [head.current, head.previous]) {
      if (!selected || ![0, 1].includes(selected.bank)) continue;
      const text = banks[selected.bank];
      if (typeof text !== 'string' || selected.digest !== checksum(text)) continue;
      try {
        const record = JSON.parse(text);
        if (record.prefix !== prefix || record.revision !== selected.revision ||
            record.version !== head.version || !hasIdentity(record.state, mode, head.runId)) continue;
        if (head.version === version && validate(record.state) !== true) continue;
        return {raw, banks, head, selected, state: record.state};
      } catch { /* invalid data or a rejecting validator, try the same run's backup */ }
    }
    fail('CORRUPT');
  }

  function load() {
    const view = snapshot();
    if (view.head && view.head.version < version) fail('MIGRATION_REQUIRED');
    base = view;
    return view.state;
  }

  function write(view, state, keepPrevious) {
    const revision = (view.head?.current.revision ?? 0) + 1;
    if (!positive(revision)) fail('OVERFLOW');
    const bank = view.selected ? 1 - view.selected.bank : 0;
    const target = keys.banks[bank];
    let text, copy;
    try {
      assertJSON(state);
      text = JSON.stringify({prefix, revision, version, state});
      copy = JSON.parse(text).state;
      if (!hasIdentity(copy, mode, state.runId) || validate(copy) !== true) fail('INVALID');
    } catch (error) { fail('INVALID', error); }
    if (keepPrevious && !continues(view.state, copy)) fail('DIVERGED');
    const current = {revision, bank, digest: checksum(text)};
    const head = {
      wire: 1, prefix, version, runId: copy.runId, current,
      previous: keepPrevious ? view.selected : null
    };
    const raw = JSON.stringify({...head, seal: checksum(JSON.stringify(head))});
    const banks = view.banks.slice();
    banks[bank] = text;
    if (read(keys.head) !== view.raw || keys.banks.some((k, i) => read(k) !== view.banks[i])) fail('STALE');
    try {
      storage.setItem(target, text);
      if (read(target) !== text) fail('IO');
      if (read(keys.head) !== view.raw || read(keys.banks[1 - bank]) !== banks[1 - bank]) fail('STALE');
      storage.setItem(keys.head, raw);
      if (read(keys.head) !== raw || read(target) !== text) fail('IO');
    } catch (error) {
      // Roll back our own staging bytes only if no other commit won.
      // The last selected good bank was never written, even in recovery.
      try {
        if (read(keys.head) === view.raw && read(target) === text) {
          if (view.banks[bank] === null) storage.removeItem(target);
          else storage.setItem(target, view.banks[bank]);
        }
      } catch { /* storage unavailable, leave the last committed bank alone */ }
      if (error.code === 'STALE') throw error;
      fail('IO', error);
    }
    base = {raw, banks, head, selected: current};
    return revision;
  }

  function save(state, replace = false, confirmRunId) {
    const view = snapshot();
    if (view.head && view.head.version < version) fail('MIGRATION_REQUIRED');
    if (base ? view.raw !== base.raw || view.banks.some((text, i) => text !== base.banks[i])
      : view.head !== null) fail('STALE');
    if (!hasIdentity(state, mode, state?.runId)) fail('INVALID');
    if (replace) {
      if (!view.head || confirmRunId !== view.head.runId || state?.runId === confirmRunId) fail('CONFIRM');
    } else if (view.head && state?.runId !== view.head.runId) fail('RUN_MISMATCH');
    return write(view, state, !replace);
  }

  function migrate() {
    const view = snapshot();
    if (!view.head || view.head.version === version) return load();
    let state = view.state;
    for (let n = view.head.version; n < version; n++) {
      if (typeof migrations[n] !== 'function') fail('MIGRATION_REQUIRED');
      try { state = migrations[n](state); } catch (error) { fail('INVALID', error); }
      if (!hasIdentity(state, mode, view.head.runId)) fail('INVALID');
    }
    write(view, state, false);
    return state;
  }

  return Object.freeze({
    keys, load, migrate,
    save: state => save(state),
    replace: (state, {confirmRunId} = {}) => save(state, true, confirmRunId),
    get revision() { return base?.selected?.revision ?? 0; },
    get recovered() { return !!base?.head && base.selected !== base.head.current; }
  });
}
