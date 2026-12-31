import assert from 'node:assert/strict';
import * as campaign from '../../Campaign/core/campaign.mjs';
import { openStore } from '../../Campaign/core/store.mjs';
import { scene } from '../../Campaign/core/scene.mjs';
import { explore, MemoryStorage } from './engine.mjs';

// Independent acceptance criteria. Don't read the game's option table here:
// deleting a chapter, gate or ending in the runtime must fail this check.
const chapters = ['c1','c2','c3','c4','c5'];
const exits = [['alley','post'],['carry','trace'],['radio','dark'],['culvert','ridge']];
const searches = [['readRoster','fold'],['echo'],['watch'],[]];
const clues = ['fold','echo','watch'];
const endings = {home:368,reply:276,vigil:92,truth:48};
const stages = ['open','warning','broken'];
const arrivals = {alley:'laundry',post:'postal',carry:'stretcher',trace:'tracks',
  radio:'signal',dark:'unlit',culvert:'shelter',ridge:'line'};
const minutes = {readRoster:1,fold:1,alley:10,post:25,echo:1,carry:75,trace:45,
  watch:1,radio:40,dark:70,culvert:65,ridge:35,home:1,stay:1,align:1,turn:1};

// These checks concern the off-map, empty-bridge clock. On the live river,
// the damaged span remains until a player or a stretcher has safely left.
function checkClock(world, tick) {
  assert.equal(world.tick,tick,'world.tick');
  assert.equal(world.westFight,tick >= 15300,'west skirmish');
  assert.equal(world.bridge,tick >= 18900 ? 'broken' : tick >= 18720 ? 'warning' : 'open','world.bridge');
}

function predict(path) {
  const has = id => path.includes(id);
  const i = exits.findIndex(pair => !pair.some(has));
  if (i >= 0) return {
    chapter:chapters[i], ending:null,
    choices:[...searches[i].filter(id=>!has(id)),...exits[i]]
  };
  let ending = null;
  if (has('home')) ending = 'home';
  if (has('stay')) ending = has('radio') || has('ridge') ? 'reply' : 'vigil';
  if (has('turn')) ending = 'truth';
  const choices = ['home','stay'];
  if (clues.every(has)) choices.push(has('align') ? 'turn' : 'align');
  return {chapter:'c5', ending, choices:ending ? [] : choices};
}

function checkState(s, previous, path) {
  const has = id => path.includes(id);
  assert.ok(s.hero.hp > 0 && s.hero.hp <= s.hero.max, 'hero.hp');
  assert.ok(s.hero.energy >= 0 && s.hero.energy <= 100, 'hero.energy');
  assert.ok(Number.isSafeInteger(s.world.tick) && s.world.tick >= 0, 'world.tick');
  checkClock(s.world,previous ? previous.world.tick+minutes[path.at(-1)]*90 : 4228);
  for (const [group,key] of [['hero','hp'],['hero','max'],['hero','ammo'],
    ['bag','water'],['bag','roll'],['bag','coat'],['bag','road'],['bag','letter']]) {
    if (previous) assert.equal(s[group][key],previous[group][key],group+'.'+key);
  }
  if (previous) {
    assert.ok(stages.indexOf(s.world.bridge) >= stages.indexOf(previous.world.bridge),'bridge reverted');
    assert.deepEqual(s.origin,previous.origin,'changed origin');
  }
  for (const key of ['proof','known']) {
    assert.equal(new Set(s[key]).size,s[key].length,'duplicate '+key);
    for (const id of previous?.[key] ?? []) assert.ok(s[key].includes(id),'lost '+key+' '+id);
  }
  assert.equal(s.proof.includes('roster'),has('readRoster'),'roster without evidence or missing roster');
  for (const clue of clues) assert.equal(s.known.includes(clue),has(clue),'knowledge mismatch: '+clue);
  assert.equal(s.known.includes('receipt'),has('post') && has('readRoster'),'unconfirmed receipt');
  assert.equal(s.people.xiaohuai,has('carry')?'kiln':'unknown','unconfirmed rescue');
  assert.equal(s.people.laobai,has('trace')?'message':'unknown','unconfirmed message');
  const via = path.findLast(id=>Object.hasOwn(arrivals,id));
  assert.equal(s.entry,via ? arrivals[via] : 'fork','entry mismatch');
  assert.equal(s.world.contact,has('radio') || has('ridge'),'unconfirmed contact');
  assert.equal(s.world.escort,has('culvert'),'unconfirmed escort');
  for (const [fact,seen] of Object.entries({roster:has('readRoster'),kiln:has('carry'),
    message:has('trace'),answer:s.world.contact,escort:s.world.escort,aligned:has('align')})) {
    assert.equal(s.known.includes(fact),seen,'knowledge mismatch: '+fact);
  }
}

// A story projection can be reopened or skipped. Calling it must never
// consume another event or leak the hidden cut through a regular ending.
export function checkProjection(s,project=scene) {
  const copy = structuredClone(s);
  const first = structuredClone(project(s));
  assert.deepEqual(s,copy,'scene mutation');
  assert.deepEqual(project(s),first,'scene replay drift');
  assert.deepEqual(s,copy,'replay mutation');
  assert.ok(Array.isArray(first.lines) && first.lines.length > 0 &&
    [first.name,first.place,...first.lines].every(x=>typeof x === 'string' && x.trim()),'empty scene');
  if (s.ending==='truth') {
    assert.equal(first.name,'纸的背面','hidden scene missing');
    assert.equal(first.place,'断渠','hidden scene location');
  } else {
    assert.ok(first.place!=='断渠' && !/纸的背面|濒死|断渠里，车轴响到第三下/.test(JSON.stringify(first)),
      'premature reveal');
  }
}

function observe(summary,s,path) {
  checkProjection(s);
  summary.projections=(summary.projections??0)+1;
  if (s.chapter !== 'c5' || s.ending || path.includes('align')) return;
  summary.missing ??= {fold:0,echo:0,watch:0};
  const missing = clues.filter(id=>!path.includes(id));
  if (missing.length === 1) summary.missing[missing[0]]++;
}

function checkCoverage(report,{chapter,prefix}) {
  // Keep distinct player histories even when two routes lead to the same UI.
  const entries = [1,10,40,160,320];
  for (const [key,stats] of Object.entries(report.chapters)) {
    const i = chapters.indexOf(key);
    assert.equal(stats.entries, prefix ? 1 : entries[i], 'entry coverage '+key);
    if (i < 4) assert.equal(stats.exits,stats.entries*(entries[i+1]/entries[i]),'exit coverage '+key);
  }
  if (!prefix && (!chapter || chapter === 'c5')) {
    assert.deepEqual({...report.endings},endings,'ending distribution');
    assert.deepEqual(report.missing,{fold:32,echo:48,watch:48},'missing one clue');
  }
}

export const contract = {
  chapters, predict, checkState, observe, checkCoverage,
  actions:[...searches.flat(),...exits.flat(),'home','stay','align','turn']
};

// Keep hostile inputs distinct from legal-story route counts. These probes
// exercise the actual store and validator, including interrupted transitions.
function challenge() {
  const storage = new MemoryStorage();
  const open = () => openStore(storage,{slot:'fault',mode:'fixture',validate:campaign.validate});
  const a = open(), b = open();
  const s = campaign.newCampaign({runId:'check-02',mode:'fixture'});
  const clockProbes = [15299,15300,15301,18719,18720,18721,18899,18900,18901];
  for (const t of clockProbes) {
    const x = campaign.act(s,'alley',{ticks:t-s.world.tick-minutes.alley*90});
    checkClock(x.world,t);
  }
  const cost = {ticks:19000,ammo:2,water:1,roll:1,damage:7,effort:4};
  const moved = campaign.act(s,'alley',cost);
  a.save(s);
  assert.deepEqual(b.load(),s);
  storage.setItem = function(key,value) {
    if (key === a.keys.head) throw Error('simulated quota failure');
    MemoryStorage.prototype.setItem.call(this,key,value);
  };
  assert.throws(()=>a.save(moved),{code:'IO'});
  delete storage.setItem;
  const c = open();
  assert.deepEqual(c.load(),s,'partial save leaked across chapter boundary');
  c.save(moved);
  assert.throws(()=>b.save(s),{code:'STALE'});
  assert.throws(()=>c.save(campaign.newCampaign({runId:'other',mode:'fixture'})),{code:'RUN_MISMATCH'});
  assert.deepEqual(open().load(),moved);
  assert.equal(openStore(storage,{slot:'fault',mode:'play',validate:campaign.validate}).load(),null);
  const copy = new MemoryStorage(storage);
  storage.setItem(c.keys.banks[1],'{');
  const fallback = open();
  assert.deepEqual(fallback.load(),s);
  assert.equal(fallback.recovered,true);
  storage.setItem(c.keys.banks[0],'{');
  assert.throws(()=>open().load(),{code:'CORRUPT'});
  const resume = () => openStore(copy,{slot:'fault',mode:'fixture',validate:campaign.validate});
  let restored = resume().load();
  assert.throws(()=>campaign.act(restored,'carry',{water:1}));
  for (const id of ['trace','dark','culvert','home']) {
    const next = campaign.act(restored,id);
    const writer = resume();
    writer.load();
    writer.save(next);
    restored = resume().load();
    assert.deepEqual(restored,next);
    assert.equal(restored.hero.ammo,s.hero.ammo-2);
    assert.equal(restored.hero.hp,s.hero.hp-7);
    assert.equal(restored.hero.energy,s.hero.energy-4);
    assert.equal(restored.bag.water,0);
    assert.equal(restored.bag.roll,0);
    assert.equal(restored.world.bridge,'broken');
  }
  assert.equal(restored.ending,'home');
  const corrupt = {
    reordered:x=>x.history.reverse(), premature:x=>x.ending='truth',
    clue:x=>x.known.push('echo'), resource:x=>x.bag.water++,
    spoof:x=>x.mode='play', time:x=>x.world.tick--
  };
  for (const [name,mutate] of Object.entries(corrupt)) {
    const bad = structuredClone(restored);
    mutate(bad);
    assert.throws(()=>campaign.validate(bad),'validator accepted '+name);
    const w = resume();
    w.load();
    assert.throws(()=>w.save(bad),{code:'INVALID'});
    assert.deepEqual(resume().load(),restored,'fault propagated: '+name);
  }
  return {rejectedEdits:Object.keys(corrupt), isolated:true, staleRejected:true, clockProbes,
    recovered:true, partialWriteRejected:true, bothDamagedRejected:true,
    depletedRoute:restored.history};
}

export function audit(options={}) {
  const report = explore(campaign,contract,openStore,options);
  if (!options.chapter) report.challenges=challenge();
  return report;
}
