'use strict';
// Real Chromium keyboard dispatch. Only the game's RAF clock is stepped.
// Run from the project root. See README.md for the two-build and audit commands.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const sha = bytes => require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const root = path.resolve(__dirname, '../../..');
const L8 = 'f0135e73b7f6b121127087b0aee21e5e910ee26cc05050a32960ebf892cd6b7c';
const driver = sha(fs.readFileSync(__filename));
const vv = {width:800, height:500};
const cases = [30,15].flatMap(fps => [0,-1,1].flatMap(offset =>
  [false,true].map(paused => ({fps,offset,paused}))));

// Installed inside the release closure in the in-memory response only.
// Never set last, combat, player, panel, pointer lock or any other game state.
function observe() {
  const nativeRAF = window.requestAnimationFrame.bind(window);
  const gl = renderer.getContext();
  let next, frame, stamp, events, rendered;
  window.requestAnimationFrame = cb => {
    if (cb !== game) return nativeRAF(cb);
    if (next) throw Error('Duplicate game RAF');
    next = cb;
    return -1;
  };
  for (const type of ['keydown','keyup']) window.addEventListener(type, e => {
    if (events) events.push([frame,type,e.code,e.isTrusted,e.repeat]);
  }, true);
  function read() {
    if (gl.isContextLost() || document.hidden) throw Error('WebGL or visibility lost');
    const c = combat;
    return {t:ridge41.elapsed, clock:c.elapsed, panel:panel || '', draw:c.drawU,
      shots:ridge41.shots, weapon:c.weapon, wait:c.wait, queued:!!c.queued,
      rounds:c.rounds.map(a => [...a]), hud:c.slots[2].rounds.textContent};
  }
  window.edgeWeb = {
    ready: () => !!next && readied && panel === 'intro41' && !last,
    begin() {
      if (!this.ready()) throw Error('Expected a new round in the intro menu');
      events = [];
      frame = stamp = 0;
      rendered = renderer.info.render.frame;
      return gl.getParameter(gl.VERSION);
    },
    step(n,fps) {
      for (let i=0; i<n; i++) {
        if (!next) throw Error('No game RAF to advance');
        const cb = next;
        next = null;
        stamp += 1000/fps;
        frame++;
        cb(stamp);
        if (last !== stamp || !next) throw Error('Game did not consume its RAF');
      }
      return read();
    },
    finish() {
      const result = {events,frame,stamp,renders:renderer.info.render.frame-rendered};
      events = null;
      return result;
    }
  };
}

function target(filename) {
  const file = path.resolve(root, filename);
  const bytes = fs.readFileSync(file);
  const build = sha(bytes);
  const manifest = JSON.parse(fs.readFileSync(path.join(path.dirname(file),'ridge-build.json')));
  assert.equal(build, manifest.sha256);
  assert.equal(bytes.length, manifest.size);
  const html = bytes.toString('utf8'), idx = html.lastIndexOf('})( (()=>{');
  assert(idx > 0, 'Release closure not found');
  const body = html.slice(0,idx) + ';(' + observe.toString() + ')();\n' + html.slice(idx);
  const folder = path.join(__dirname,build.slice(0,12));
  return {file,build,body,folder,output:path.join(folder,'edge.json')};
}

async function launch() {
  const tmp = path.join(__dirname,'.tmp');
  fs.mkdirSync(tmp,{recursive:true});
  process.env.TMPDIR = process.env.TEMP = process.env.TMP = tmp;
  let pw = process.env.PLAYWRIGHT_PATH;
  const links = path.join(process.env.LOCALAPPDATA || '','ms-playwright','.links');
  if (!pw && fs.existsSync(links)) pw = fs.readdirSync(links)
    .map(n => fs.readFileSync(path.join(links,n),'utf8').trim()).find(n => fs.existsSync(n));
  if (!pw) for (const id of ['playwright','playwright-core']) {
    try { pw = require.resolve(id); break; } catch {}
  }
  assert(pw,'Set PLAYWRIGHT_PATH to the local Playwright module');
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  return require(pw).chromium.launch({
    executablePath:process.env.CHROME_PATH || (fs.existsSync(chrome) ? chrome : undefined),
    headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio',
      '--disable-background-networking','--disable-extensions','--disable-sync',
      '--host-resolver-rules=MAP * ~NOTFOUND']
  });
}

async function trial(page,{fps,offset,paused}) {
  const first = fps === 30 ? 13 : 6, second = fps*.8-first+offset;
  const gl = await page.evaluate(() => window.edgeWeb.begin());
  const r = {fps,offset,paused,gl,first,second};
  const key = code => page.keyboard.press(code);
  const tick = n => page.evaluate(([n,f]) => window.edgeWeb.step(n,f), [n,fps]);
  await key('Enter');
  r.origin = await tick(4);
  await key('Digit3');
  r.split = await tick(first);
  if (paused) {
    await key('KeyM');
    r.map = await tick(Math.ceil(.4*fps));
    await key('KeyM');
    r.resume = await tick(1); // hideMap41 resets last. The next RAF supplies the new anchor.
  }
  r.edge = await tick(second);
  await key('Space');
  r.trigger = await tick(0);
  r.settled = await tick(Math.ceil(.5*fps));
  r.end = await tick(Math.ceil(.6*fps));
  r.spent = r.origin.rounds[2][0]-r.end.rounds[2][0];
  return Object.assign(r, await page.evaluate(() => window.edgeWeb.finish()));
}

async function run(browser,t) {
  const url = pathToFileURL(t.file).href;
  fs.mkdirSync(t.folder,{recursive:true});
  const progress = path.join(t.folder,'progress.json');
  const save = () => fs.writeFileSync(progress,JSON.stringify(doc));
  const doc = {build:t.build,driver,response:sha(t.body),browser:browser.version(),
    viewport:vv,errors:[],rows:[]};
  const page = await browser.newPage({viewport:vv,offline:true,serviceWorkers:'block',acceptDownloads:false});
  page.on('pageerror',e => doc.errors.push(e.message));
  page.on('crash',() => doc.errors.push('Chromium page crashed'));
  try {
    await page.route('**/*',route => route.request().url() === url
      ? route.fulfill({contentType:'text/html; charset=utf-8',body:t.body}) : route.abort());
    await page.goto(url,{timeout:90000});
    for (const spec of cases) {
      if (doc.rows.length) {
        // Reset with visible UI between rounds, outside the recorded keyboard sequence.
        await page.keyboard.press('KeyM');
        await page.waitForFunction(() => !document.pointerLockElement,undefined,{polling:50});
        await page.locator('#choose41').click();
      }
      await page.waitForFunction(() => window.edgeWeb?.ready(),undefined,{polling:50,timeout:90000});
      const r = await trial(page,spec);
      doc.rows.push(r);
      save();
      console.log(t.build.slice(0,12),r.fps,r.paused?'M':'plain',r.offset,r.edge.draw,r.spent,r.end.hud);
    }
    doc.complete = true;
  } catch (e) {
    doc.errors.push(String(e));
    throw e;
  } finally {
    await page.close();
    save();
  }
  audit(t,doc);
  fs.renameSync(progress,t.output);
  return doc;
}

function audit(t,doc) {
  assert.equal(sha(fs.readFileSync(t.file)),t.build);
  assert.equal(doc.build,t.build);
  assert.equal(doc.driver,driver);
  assert.equal(doc.response,sha(t.body));
  assert.deepEqual(doc.viewport,vv);
  assert(doc.complete && doc.browser);
  assert.deepEqual(doc.errors,[]);
  assert.deepEqual(doc.rows.map(({fps,offset,paused})=>({fps,offset,paused})),cases);
  const near = (a,b) => assert(Math.abs(a-b)<1e-10, a+' != '+b);
  for (const r of doc.rows) {
    const {fps:f,offset,paused} = r;
    assert.match(r.gl,/^WebGL/);
    const first = f===30?13:6, second = .8*f-first+offset;
    assert.deepEqual([r.first,r.second],[first,second]);
    const split = 4+first, afterMap = split+(paused?Math.ceil(.4*f)+1:0), edge = afterMap+second;
    const keys = [[0,'Enter'],[4,'Digit3'],...(paused?[[split,'KeyM'],[afterMap-1,'KeyM']]:[]),[edge,'Space']];
    assert.deepEqual(r.events,keys.flatMap(([n,k]) => ['keydown','keyup'].map(type=>[n,type,k,true,false])));
    assert.equal(r.frame,edge+Math.ceil(.5*f)+Math.ceil(.6*f));
    near(r.stamp,r.frame*1000/f);
    assert(r.renders >= r.frame);
    assert.equal(r.origin.weapon,1);
    near(r.origin.t,3/f);
    near(r.origin.clock,3/f);
    if (paused) {
      assert.deepEqual(r.map,{...r.split,panel:'review41'});
      assert.deepEqual(r.resume,r.split);
    } else assert(!r.map && !r.resume);
    for (const k of ['t','clock']) {
      near(r.split[k]-r.origin[k],first/f);
      near(r.edge[k]-r.origin[k],(first+second)/f);
      near(r.settled[k]-r.trigger[k],Math.ceil(.5*f)/f);
      near(r.end[k]-r.settled[k],Math.ceil(.6*f)/f);
    }
    // Preserve L8's observed misses. No allowances for these cases in later builds.
    const miss = t.build===L8 && offset===0 && (f===30?paused:!paused);
    const fired = offset>=0 && !miss;
    for (const s of [r.origin,r.split,r.edge]) {
      assert(!s.panel && !s.wait && !s.queued);
      assert.equal(s.shots,0);
      assert.deepEqual(s.rounds,[[8,16],[10,20],[5,5]]);
      assert.equal(s.hud,'5 / 5');
    }
    assert.equal(r.edge.weapon,2);
    assert.equal(r.edge.draw<0,fired);
    if (!fired) near(r.edge.draw,(first+second)/(.8*f));
    assert.deepEqual(r.trigger,{...r.edge,queued:fired});
    assert.equal(r.spent,+fired);
    for (const s of [r.settled,r.end]) {
      assert(!s.panel && !s.queued && s.draw<0);
      assert.equal(s.weapon,2);
      assert.equal(s.shots,r.spent);
      assert.deepEqual(s.rounds,[[8,16],[10,20],[5-r.spent,5]]);
      assert.equal(s.hud,(5-r.spent)+' / 5');
    }
  }
  const misses = doc.rows.filter(r=>!r.offset && !r.spent).map(r=>[r.fps,r.paused]);
  console.log('PASS',t.build.slice(0,12),doc.rows.length,'cases, boundary misses',JSON.stringify(misses));
}

async function main() {
  const args = process.argv.slice(2), check = args.includes('--check');
  assert(args.every(a => a==='--check' || a.startsWith('--file=')));
  const files = args.filter(a => a.startsWith('--file=')).map(a=>a.slice(7));
  if (!files.length) files.push('dist/index.html');
  assert(files.length<=2,'At most two builds per run');
  const targets = files.map(target);
  assert.equal(new Set(targets.map(t=>t.build)).size,targets.length,'Duplicate builds');
  const browser = check?null:await launch();
  try {
    const docs = [];
    for (const t of targets) {
      if (check) {
        const doc = JSON.parse(fs.readFileSync(t.output));
        audit(t,doc);
        docs.push(doc);
      } else docs.push(await run(browser,t));
    }
    if (docs.length===2) {
      const inputs = d => d.rows.map(r=>[r.events,r.frame,r.stamp]);
      assert.deepEqual(inputs(docs[0]),inputs(docs[1]));
      console.log('PASS 12 matched Chromium keyboard and RAF sequences');
    }
  } finally { if (browser) await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
