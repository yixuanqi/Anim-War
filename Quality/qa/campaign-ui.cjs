'use strict';
// node Quality/qa/campaign-ui.cjs <repository-relative generated HTML>
// Fixture-only. Drive the live buttons, read the temporary tabs, emit JSON to stdout.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {environment} = require('../../GameChecker/core/run.cjs');
const {fileSha} = require('../../GameChecker/core/model.cjs');
const {pathToFileURL} = require('node:url');
const {campaignSlot}=require('./campaign.cjs');
const {env,chromium} = environment();
Object.assign(process.env,env);

const viewport = {width:390,height:844};
const report = {driver:fileSha(__filename),reader:fileSha(require.resolve('./campaign.cjs')),viewport,routes:[],errors:[]};
const scenarios = [
  {ending:'vigil', actions:['alley','carry','dark','culvert','stay']},
  {ending:'home', actions:['fold','post','echo','trace','watch','radio','ridge','align','home']}
];
const action = id => '[data-action="' + id + '"]';
const bytes = p => p.evaluate(() => Object.fromEntries(
  Object.entries(localStorage).filter(([key]) => key.startsWith('animwar.'))
));

async function run(ctx,url,plan) {
  const {newCampaign,act,available} = await import('../../Campaign/core/campaign.mjs');
  const {scene} = await import('../../Campaign/core/scene.mjs');
  // Derive the current secret scene title from its legal path. It must
  // never appear as a menu item, trophy list, subtitle or ordinary ending.
  const secret = scene([...scenarios[1].actions.slice(0,-1),'turn'].reduce(
    (s,id) => act(s,id), newCampaign({runId:'ui-title',mode:'fixture'})));
  const row = {ending:plan.ending, next:0, skips:0, replays:0, resumes:0,
    checkedScreens:0, staleRejected:false, confirmation:false, committedActions:[]};
  report.routes.push(row);

  async function inspect(p) {
    const visible = await p.evaluate(() => ({
      text:document.body.innerText,
      width:document.documentElement.scrollWidth,
      viewport:document.documentElement.clientWidth,
      offscreen:[...document.querySelectorAll('button,summary')].filter(item => {
        const b = item.getBoundingClientRect();
        return b.width > 0 && (b.left < -1 || b.right > document.documentElement.clientWidth + 1);
      }).map(b => b.id || b.textContent),
      river:!!document.querySelector('#river')
    }));
    assert.equal(visible.river,false,'desk entered live world');
    assert.ok(visible.width <= visible.viewport+1,'horizontal page overflow '+visible.width);
    assert.deepEqual(visible.offscreen,[]);
    assert.ok(!visible.text.includes(secret.name),'hidden scene title exposed');
    assert.doesNotMatch(visible.text,/结局列表|全部结局|隐藏结局|真结局|濒死|临终幻想/);
    row.checkedScreens++;
  }
  async function tab() {
    const p = await ctx.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>report.errors.push(String(e.stack || e)));
    await p.goto(url);
    await p.locator('#desk').waitFor();
    await inspect(p);
    return p;
  }
  const p = await tab();
  const {openStore,prefix}=await campaignSlot(p);
  row.namespace=prefix;
  const click = selector => p.locator(selector).click();
  // The UI can be exercised against earlier builds with other survival
  // fields. Check its visible progress and byte-level persistence here.
  // campaign.cjs separately checks the full current-schema state.
  const ledger = ({runId,mode,chapter,entry,history,costs,known,proof,ending}) =>
    ({runId,mode,chapter,entry,history,costs,known,proof,ending});
  function snapshot(raw) {
    assert.ok(Object.keys(raw).every(k=>k.startsWith(prefix+'fixture.main.')),
      'desk wrote outside its slot');
    const store = openStore({getItem:k=>raw[k]??null,setItem(){assert.fail('unexpected write')}},
      {mode:'fixture',validate:s=>s.origin?.source==='desk' && s.origin.runId===s.runId &&
        Array.isArray(s.history) && s.history.length===s.costs?.length});
    const state = store.load();
    assert.ok(state && !store.recovered);
    assert.equal(store.revision,1 + state.history.length,'unexpected extra save');
    return ledger(state);
  }
  await click('#desk');
  await p.locator(action('alley')).waitFor();
  let committed = await bytes(p);
  let state = newCampaign({mode:'fixture',runId:snapshot(committed).runId});
  assert.deepEqual(snapshot(committed),ledger(state));

  async function unchanged() {
    assert.deepEqual(await bytes(p),committed,'presentation changed committed bytes');
    await inspect(p);
  }
  async function panel() {
    await p.locator(state.ending ? '#ending' : '[data-action]').first().waitFor();
    const ids = await p.locator('[data-action]:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.action));
    assert.deepEqual(ids.sort(),available(state).sort());
    if (state.ending) {
      assert.equal(state.ending,plan.ending);
      assert.equal(await p.locator('#view').getAttribute('data-ending'),state.ending);
      assert.ok((await p.locator('#ending').innerText()).trim());
    }
    await unchanged();
  }
  async function resume() {
    await p.reload();
    await p.locator('#resume-fixture').waitFor();
    await unchanged();
    await click('#resume-fixture');
    await panel();
    row.resumes++;
  }
  async function cut(skip) {
    await p.locator('#film').waitFor();
    let frames = 0;
    while (await p.locator('#film').isVisible()) {
      assert.ok(++frames <= 100,'cutscene did not terminate');
      await unchanged();
      assert.ok((await p.locator('#film').innerText()).trim());
      if (skip) { await click('#skip'); row.skips++; break; }
      await click('#next');
      row.next++;
    }
    await panel();
  }

  await panel();
  // Both tabs explicitly read the same revision. The old one must lose
  // cleanly even when its alternative command was legal in the old state.
  const stale = await tab();
  await stale.locator('#resume-fixture').click();
  await stale.locator(action('post')).waitFor();
  assert.deepEqual(await bytes(stale),committed);
  for (const [index,id] of plan.actions.entries()) {
    report.phase = [plan.ending,id];
    await click(action(id));
    if (['home','stay','turn'].includes(id)) {
      await p.locator('#ask[open], #film').first().waitFor();
      if (await p.locator('#ask').isVisible()) {
        await unchanged();
        await click('#ask button[value=cancel]');
        await panel();
        await click(action(id));
        await click('#ask button[value=yes]');
        row.confirmation = true;
      }
    }
    await p.locator('#film').waitFor();
    state = act(state,id);
    committed = await bytes(p);
    assert.deepEqual(snapshot(committed),ledger(state));
    row.committedActions.push(id);
    if (index === 0) {
      await stale.locator(action('post')).click();
      await stale.locator('#status.warn').waitFor();
      assert.ok((await stale.locator('#status.warn').innerText()).trim());
      assert.equal(await stale.locator('#film').isVisible(),false);
      await inspect(stale);
      assert.deepEqual(await bytes(stale),committed);
      await stale.close();
      row.staleRejected = true;
    }
    if (index === 1) {
      // Reload during a cut. The decision was already saved exactly once.
      await unchanged();
      await resume();
    } else await cut(index % 2 === 0 && !state.ending);
  }
  report.phase = [plan.ending,'replay'];
  for (const skip of [false,true]) {
    await click('#replay');
    await cut(skip);
    row.replays++;
  }
  await resume();
  assert.ok(row.next && row.skips && row.staleRejected && row.replays === 2 && row.resumes === 2);
}

async function main() {
  const arg = process.argv[2], root = path.resolve(__dirname,'../..');
  assert.ok(arg && !path.isAbsolute(arg) && !arg.split(/[\\/]/).includes('..') &&
    arg.endsWith('.html'),'expected relative generated HTML path');
  const file = path.resolve(root,arg);
  assert.ok(file.startsWith(root + path.sep) && !path.relative(file,fs.realpathSync.native(file)));
  assert.ok(fs.lstatSync(file).isFile());
  report.candidate = fileSha(file);
  const browser = await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
  try {
    report.browser = browser.version();
    for (const plan of scenarios) {
      report.phase = [plan.ending,'desk'];
      const ctx = await browser.newContext({viewport,serviceWorkers:'block'});
      try { await run(ctx,pathToFileURL(file).href,plan); }
      finally { await ctx.close(); }
    }
    assert.equal(fileSha(file),report.candidate);
    report.phase = 'complete';
  } finally { await browser.close(); }
}
main().catch(e=>report.errors.push(String(e.stack || e))).finally(()=>{
  console.log(JSON.stringify(report,null,2));
  if (report.errors.length) process.exitCode=1;
});
