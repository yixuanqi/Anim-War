import test from 'node:test';
import assert from 'node:assert/strict';
import { explore } from './engine.mjs';
import { contract, audit, checkProjection } from './animwar.mjs';
import * as runtime from '../../Campaign/core/campaign.mjs';
import { openStore } from '../../Campaign/core/store.mjs';
import { checkField, checkLanding, checkCheckpoint } from './field.mjs';

test('field checker detects swapped alley and post, fabricated receipt, clues and double time',()=>{
  const start=runtime.newCampaign({runId:'qa-post'});
  const s=runtime.act(start,'post',{walk:[['walk',90]]});
  const field={chapter:'c2',entry:'postal',x:6,z:16,s};
  checkLanding(field,'post');
  checkField(s,start.origin,['post']);
  assert.throws(()=>checkLanding({...field,entry:'laundry'},'post'),/entry/);
  assert.throws(()=>checkLanding({...field,x:-6},'post'),/spawn/);
  assert.throws(()=>checkField({...s,known:['receipt']},start.origin,['post']),/receipt/);
  assert.throws(()=>checkField({...s,known:['watch']},start.origin,['post']),/watch/);
  const shifted=structuredClone(s);
  shifted.world.tick+=25*90;
  assert.throws(()=>checkField(shifted,start.origin,['post']),/tick/);
});

test('field checker rejects changed local checkpoint, false rescue and lost progress',()=>{
  const start=runtime.newCampaign({runId:'qa-litter'});
  const s=runtime.act(start,'alley',{walk:[['walk',80]]});
  const before={s,x:-6,z:-10,yaw:0,d:{stowed:true},carrying:false,tick:s.world.tick+130};
  const after=structuredClone(before);
  checkCheckpoint(before,after);
  assert.throws(()=>checkCheckpoint(before,{...after,carrying:true}),/carrying/);
  assert.throws(()=>checkCheckpoint(before,{...after,d:{stowed:false}}),/chapter data/);
  assert.throws(()=>checkCheckpoint(before,{...after,s:start}),/campaign/);
  const bad=structuredClone(s);
  bad.people.xiaohuai='kiln';
  assert.throws(()=>checkField(bad,start.origin,['alley']),/xiaohuai/);
});

// A second, unrelated graph keeps the walker independent of the chapter names,
// party model, resource fields and ending rules in the AnimWar adapter.
const tiny = {
  chapters: ['port', 'sea'],
  actions: ['launch', 'land'],
  predict: path => [
    {chapter:'port', ending:null, choices:['launch']},
    {chapter:'sea', ending:null, choices:['land']},
    {chapter:'sea', ending:'shore', choices:[]}
  ][path.length],
};
const voyage = {
  newCampaign: options => ({...options, chapter:'port', ending:null, history:[]}),
  validate: () => true,
  available: s => tiny.predict(s.history).choices,
  act(s, id) {
    if (!voyage.available(s).includes(id)) throw Error('Invalid');
    const history = [...s.history, id];
    const {chapter, ending} = tiny.predict(history);
    return {...s, chapter, ending, history};
  }
};
const run = (changes={}, spec=tiny, store=openStore) =>
  explore({...voyage,...changes}, spec, store);

test('independent two-chapter graph and transitions reopened from real storage', () => {
  const r = run();
  assert.equal(r.endings.shore, 1);
  assert.equal(r.restores, 3);
  assert.equal(r.chapters.sea.entries, 1);
  assert.equal(r.chapters.port.exits, 1);
});

test('dead end, undeclared action, invalid bypass, mutated parent, skipped chapter', () => {
  assert.throws(() => run({available:()=>[]}), /dead-end/);
  assert.throws(() => run({available:()=>['teleport']}), /choices/);
  assert.throws(() => run({act:s=>s}), /bypass/);
  assert.throws(() => run({act(s,id){s.hacked=true; return voyage.act(s,id)}}), /mutation/);
  assert.throws(() => run({act(s,id){return {...voyage.act(s,id),chapter:'port'}}}),
    e=>e.path.join('.')==='launch' && /chapter/.test(e.message));
});

test('round-trip drift is caught before the next action', () => {
  const damaged = (...args) => {
    const store = openStore(...args);
    return {...store, load() {
      const s = store.load();
      return s?.chapter === 'sea' ? {...s, progressLost:true} : s;
    }};
  };
  assert.throws(() => run({},tiny,damaged), /restore/);
});

test('all routes, every ending, explicit opt-in and missing clues', () => {
  const r = audit();
  assert.deepEqual(Object.values(r.chapters).map(c=>c.entries), [1,10,40,160,320]);
  assert.deepEqual({...r.endings}, {home:368,reply:276,vigil:92,truth:48});
  assert.equal(r.missing.fold > 0 && r.missing.echo > 0 && r.missing.watch > 0, true);
  assert.ok(r.restores > 1000);
  assert.equal(r.projections,r.restores);
  assert.equal(r.challenges.clockProbes.length,9);
  assert.match(r.traceSha256, /^[a-f0-9]{64}$/);
});

test('scene replay must be repeatable and cannot apply costs or expose hidden text', () => {
  const start=()=>runtime.newCampaign({runId:'projection',mode:'fixture'});
  const normal={name:'ordinary',place:'room',lines:['hello']};
  assert.throws(()=>checkProjection(start(),s=>{s.bag.water--;return normal}),/scene mutation/);
  let i=0;
  assert.throws(()=>checkProjection(start(),()=>({...normal,lines:[String(i++)]})),/scene replay drift/);
  assert.throws(()=>checkProjection(start(),()=>({...normal,name:'纸的背面'})),/premature reveal/);
});

test('one chapter supports every entry or one real preceding sequence', () => {
  const r = audit({chapter:'c2'});
  assert.deepEqual(Object.keys(r.chapters),['c2']);
  assert.equal(r.chapters.c2.entries,10);
  assert.equal(r.chapters.c2.exits,40);
  const opts = {chapter:'c2', prefix:['fold','alley']};
  const f = audit(opts);
  assert.equal(f.chapters.c2.entries,1);
  assert.equal(f.chapters.c2.exits,4);
  assert.equal(f.traceSha256,audit(opts).traceSha256);
  assert.throws(()=>audit({chapter:'c2',prefix:['alley','echo']}), /prefix/);
  assert.throws(()=>audit({chapter:'c2',prefix:['echo','post']}), /prefix/);
  assert.throws(()=>audit({chapter:'c6'}), /chapter/);
});

test('an illegal hidden command can fail the scan even when absent from the UI', () => {
  const backdoor = {...runtime, act(s,id) {
    if (id === 'turn' && s.chapter === 'c5' && !s.history.includes('align')) return s;
    return runtime.act(s,id);
  }};
  assert.throws(() => explore(backdoor,contract,openStore,{
    chapter:'c5',prefix:['alley','trace','dark','culvert']
  }), e=>/bypass/.test(e.message) && e.path.at(-1)==='turn');
});

test('validator-independent rules detect ammo gain, reversed time and lost proof', () => {
  for (const [mutate,pattern] of [
    [s=>s.hero.ammo++, /hero.ammo/],
    [s=>s.world.tick=0, /tick/],
    [s=>s.proof=[], /roster/],
  ]) {
    const wrong = {...runtime, act(s,id) {
      const next=structuredClone(runtime.act(s,id));
      if(id==='readRoster') mutate(next);
      return next;
    }};
    assert.throws(() => explore(wrong,contract,openStore,{chapter:'c1'}),pattern);
  }
});
