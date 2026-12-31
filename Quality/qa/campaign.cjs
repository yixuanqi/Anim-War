'use strict';
// node Quality/qa/campaign.cjs <generated HTML relative to repository root>
// --baseline runs just the reference routes. No game writes or injected state.
const assert = require('node:assert/strict');
const path = require('node:path');
const {root,fileSha,open,click,candidate,launch,advance}=require('../../GameChecker/campaign/input.cjs');
const original = path.join(root, 'D24R71/dist/river.html');
const originalKey = 'animwar.shuangxi.d24.r71.banks.chapter.D';
const report = {driver: fileSha(__filename), inputs:fileSha(require.resolve('../../GameChecker/campaign/input.cjs')),
  original: fileSha(original), routes: [], errors: []};
const prefix = ['c', ['ArrowRight',70], ['',920], ['s',4070], ['a',11200], ['a',16900],
  ['w',14900], 'z', ['',900], ['w',22100], ['w',12600]];
const routes = [
  {by:'timber', tick:4228, steps:[['d',1130], ['w',14350], ['w',16700], ['d',480], ['w',5450],
    'z', ['',840], ['w',2630], ['d',5100], ['w',720], ['d',9900], 'f'],
    actions:['readRoster','post','carry','radio','culvert','home'], ending:'home'},
  {by:'ford', tick:4665, steps:[['a',3600], ['w',15700], ['w',700], 'z', ['',900], ['d',2700],
    ['w',5930], ['a',2580], 'y', ['w',3800], 'z', ['',850], ['w',7600], ['d',890], ['w',8230],
    'z', ['',850], ['d',6750], ['w',680], ['d',10100], 'f'],
    actions:['alley','trace','dark','ridge','stay'], ending:'reply'}
];
const hidden = ['fold','alley','echo','carry','watch','dark','culvert','align','turn'];

// Read only this temporary context's saves. No writes from page.evaluate.
const read = (dom, prefix) => dom.locator('body').evaluate((_, key) => Object.fromEntries(
  Object.entries(localStorage).filter(([name]) => name.startsWith(key))
), prefix);

// The prefix is included in both bank contents and the checksum. Check raw
// bytes with the matching independent reader; never relabel recorded saves.
async function campaignSlot(p) {
  const version=await p.locator('html').getAttribute('data-build');
  assert.ok([null,'r8','r82','r83','p5','p55'].includes(version),'unknown campaign build '+version);
  const prefix='animwar.'+(version??'campaign')+'.';
  const checkOther=async()=>{
    for(const other of ['animwar.campaign.','animwar.r8.','animwar.r82.','animwar.r83.','animwar.p5.','animwar.p55.'])
      if(other!==prefix)assert.deepEqual(await read(p,other),{},'wrote into '+other);
  };
  await checkOther();
  let reader='../../Campaign/core/store.mjs';
  if(version){
    const code=require('node:fs').readFileSync(require.resolve(reader),'utf8');
    assert.equal(code.split('animwar.campaign.').length,2,'review storage namespace');
    reader='data:text/javascript;base64,'+Buffer.from(code.replace('animwar.campaign.',prefix)).toString('base64');
  }
  const {openStore}=await import(reader);
  return {prefix,openStore,checkOther};
}

async function cross(p, route, embedded, sink=report, intro=null) {
  const name = embedded ? 'campaign' : 'R7.1';
  const slot=embedded?await campaignSlot(p):null;
  sink.phase = [route.by, name, 'start'];
  let dom = p;
  if (embedded) {
    await click(p, '#journey');
    await p.locator('#cutSkip:visible, #river:visible').last().waitFor({state:'visible'});
    if(intro){
      intro.ms=0;
      while(await p.locator('#cutSkip').isVisible()&&intro.ms<60000){
        await advance(p,200);intro.ms+=200;
      }
      assert(intro.ms>0&&intro.ms<60000,'intro did not play');
    }else if(await p.locator('#cutSkip').isVisible())await click(p,'#cutSkip');
    dom = p.frameLocator('#river');
  }
  await dom.locator('[data-page=new]').waitFor({state:'visible'});
  await p.clock.runFor(192);
  await click(p, '[data-page=new]', dom);
  await advance(p,160,160);
  for (const [index, op] of [...(route.approach??prefix), ...route.steps].entries()) {
    sink.phase = [route.by, name, index, op];
    if (typeof op === 'string') await p.keyboard.press(op);
    else {
      const [key, ms] = op;
      if (key) await p.keyboard.down(key);
      await advance(p,ms,160);
      if (key) await p.keyboard.up(key);
    }
    const panel = dom.locator('#sxPage');
    if (op !== 'f' && await panel.isVisible()) assert.fail((await panel.innerText()).slice(0,180));
  }
  const title = dom.locator('#sxPage h2');
  assert.ok(await title.isVisible(), await dom.locator('#sxTime').innerText());
  assert.equal(await title.innerText(), '白石教堂外');
  const key = embedded ? slot.prefix+'prologue.banks.chapter.D' : originalKey;
  if(embedded)await slot.checkOther();
  const saves = await read(dom,key);
  const state = JSON.parse(saves[key + '.' + saves[key]]);
  assert.equal(state.tick,route.tick);
  assert.equal(state.river.finish,state.tick);
  assert.equal(state.river.journey.at(-1).by,route.by);
  assert.equal(state.units.length,18);
  assert.equal(state.player.hp,52);
  assert.equal(state.player.ammo,4);
  assert.equal(state.bag.water,route.by === 'ford' ? 0 : 1);
  return {state,dom,slot};
}

async function explore(p, route, river, result) {
  const {openStore,prefix,checkOther}=river.slot;
  result.namespace=prefix;
  const {act,validate,available} = await import('../../Campaign/core/campaign.mjs');
  const {fromRiver} = await import('../../Campaign/adapters/river.mjs');
  const bytes = async mode => {
    await checkOther();
    return read(p,prefix + mode + '.main.');
  };
  async function load(mode) {
    const data = await bytes(mode);
    const store = openStore({getItem:k=>data[k]??null, setItem(){assert.fail('unexpected write')}},
      {mode,slot:'main',validate});
    const state = store.load();
    assert.ok(state && !store.recovered, 'expected current committed ' + mode);
    return state;
  }
  async function resume(mode, expected) {
    report.phase = [route.by,mode,'reload',expected.chapter];
    await p.reload();
    await click(p, '#resume-' + mode);
    await p.clock.runFor(96);
    assert.deepEqual(await load(mode),expected);
  }
  async function play(start, actions, ending) {
    const mode = start.mode;
    let state = start, resumed = false;
    for (const id of actions) {
      report.phase = [route.by,mode,id];
      const choices = available(state);
      assert.ok(choices.includes(id));
      for (const extra of ['turn','align']) {
        if (!choices.includes(extra)) assert.equal(await p.locator('[data-action='+extra+']').isVisible(),false);
      }
      await click(p, '[data-action=' + id + ']');
      if(['home','turn','stay'].includes(id))await click(p,'#ask button[value=yes]');
      await p.clock.runFor(96);
      // navigator.locks runs outside the synthetic clock. Wait for the first
      // visible frame of the cut rather than assuming a fixed write latency.
      await p.locator('#skip, #status.warn').waitFor({state:'visible'});
      assert.ok(await p.locator('#skip').isVisible(), await p.locator('#status').innerText());
      state = act(state,id);
      assert.deepEqual(await load(mode),state, 'commit before cutscene ' + id);
      await click(p,'#skip');
      await p.clock.runFor(96);
      if (state.chapter === 'c2' && !resumed) {
        await resume(mode,state);
        resumed = true;
      }
    }
    assert.ok(resumed);
    assert.equal(state.ending,ending);
    const panel = p.locator('#ending');
    assert.ok(await panel.isVisible() && (await panel.innerText()).trim());
    assert.deepEqual(await load(mode),state);
    result[mode] = {actions, ending, resumed:'c2', tick:state.world.tick};
    return state;
  }
  report.phase = [route.by,'handoff'];
  assert.deepEqual(await bytes('play'),{});
  assert.deepEqual(await bytes('fixture'),{});
  await click(p, await river.dom.locator('#rehearse').isVisible()?'#rehearse':'#handoff',river.dom);
  await p.clock.runFor(192);
  await p.locator('[data-action=alley]').waitFor({state:'visible'});
  const start = await load('play');
  assert.deepEqual(start,fromRiver(river.state,'chapter'));
  const end = await play(start, route.actions, route.ending);
  assert.deepEqual(await bytes('fixture'),{});
  if (route.by === 'timber') {
    const untouched = await bytes('play');
    await click(p,'#menu');
    await click(p,'#desk');
    await p.clock.runFor(192);
    await p.locator('[data-action=alley]').waitFor({state:'visible'});
    const fixture = await load('fixture');
    assert.equal(fixture.mode,'fixture');
    assert.equal(fixture.origin.source,'desk');
    await play(fixture, hidden, 'truth');
    assert.deepEqual(await bytes('play'),untouched);
    await resume('play',end);
    assert.ok(await p.locator('#ending').isVisible());
  }
}

async function main() {
  const file = process.argv[2] === '--baseline' ? null : candidate(process.argv[2]);
  assert.equal(report.original,require('../../D24R71/build.json').hash);
  if (file) report.candidate = fileSha(file);
  const browser = await launch();
  try {
    report.browser = browser.version();
    for (const route of routes) {
      const ctx = await browser.newContext({viewport:{width:840,height:520},serviceWorkers:'block'});
      try {
        const ref = await open(ctx,original,report);
        const {state:before} = await cross(ref,route,false);
        const saved = await read(ref,originalKey);
        const result = {by:route.by, tick:before.tick, units:before.units.length,
          hp:before.player.hp, ammo:before.player.ammo, energy:before.player.energy, water:before.bag.water};
        report.routes.push(result);
        if (!file) continue;
        const p = await open(ctx,file,report);
        const river = await cross(p,route,true);
        // Run IDs include wall time/randomness. Compare every other saved field.
        assert.notEqual(river.state.run24,before.run24);
        assert.deepEqual({...river.state,run24:null},{...before,run24:null});
        result.sameRiver = true;
        await explore(p, route, river, result);
        assert.deepEqual(await read(ref,originalKey),saved);
        result.referenceUntouched = true;
      } finally { await ctx.close(); }
    }
    assert.equal(fileSha(original),report.original);
    if (file) assert.equal(fileSha(file),report.candidate);
    report.phase = 'complete';
  } finally { await browser.close(); }
}

module.exports={cross,routes,read,campaignSlot};
if(require.main===module)main().catch(error => report.errors.push(String(error.stack || error))).finally(() => {
  console.log(JSON.stringify(report,null,2));
  if (report.errors.length) process.exitCode = 1;
});
