'use strict';
// Shared by the independent field driver and the observation-only play console.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {pathToFileURL} = require('node:url');
const {environment} = require('../core/run.cjs');
const {fileSha} = require('../core/model.cjs');
const {workRoot} = require('../../tools/qa-run.cjs');
const {chromium,env} = environment();
Object.assign(process.env,env);
const root = path.resolve(__dirname,'../..');

function candidate(arg) {
  assert.ok(arg && !path.isAbsolute(arg) && !arg.split(/[\\/]/).includes('..') &&
    arg.endsWith('.html'), 'expected a relative path to generated HTML');
  const file = path.resolve(root,arg);
  assert.ok(file.startsWith(root + path.sep) && !path.relative(file, fs.realpathSync.native(file)));
  assert.ok(fs.lstatSync(file).isFile() && file !== path.resolve(root,'D24R71/dist/river.html'));
  return file;
}

function batch(kind) {
  assert.match(kind,/^[a-z]+$/);
  function ensure(dir) {
    const parent = path.dirname(dir);
    if (dir!==parent) ensure(parent);
    if (!fs.lstatSync(dir,{throwIfNoEntry:false})) fs.mkdirSync(dir);
    assert.ok(fs.lstatSync(dir).isDirectory() && !path.relative(dir,fs.realpathSync.native(dir)),dir);
  }
  const runs = path.join(workRoot(root,process.env),'runs');
  ensure(runs);
  const out = path.join(runs,kind+'-'+randomUUID());
  fs.mkdirSync(out);
  ensure(out);
  return out;
}

function put(dir,name,data) {
  assert.match(name,/^[a-zA-Z0-9_-]+\.(json|jpg)$/);
  assert.ok(fs.lstatSync(dir).isDirectory() && !path.relative(dir,fs.realpathSync.native(dir)));
  const out=path.join(dir,name);
  fs.writeFileSync(out,data,{flag:'wx'});
  return fileSha(out);
}
function launch() {
  return chromium.launch({headless:true,executablePath:env.CHROME_PATH,
    args:['--enable-unsafe-swiftshader']});
}
async function open(ctx,file,report) {
  const p=await ctx.newPage();
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>report.errors.push(String(e.stack||e)));
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await p.goto(pathToFileURL(file).href);
  return p;
}
async function advance(p,ms,slice=100) {
  assert.ok(Number.isInteger(ms)&&ms>=0&&ms<=60000);
  while(ms>0) {
    const delta=Math.min(ms,slice);
    await p.clock.fastForward(delta);
    ms-=delta;
  }
}
async function click(p,selector,dom=p) {
  const item=dom.locator(selector);
  await item.waitFor({state:'visible'});
  await item.scrollIntoViewIfNeeded();
  const box=await item.boundingBox();
  assert.ok(box&&box.width>0&&box.height>0,selector);
  const {width,height}=p.viewportSize(), x=box.x+box.width/2, y=box.y+box.height/2;
  assert.ok(x>0&&x<width&&y>0&&y<height,selector+' outside viewport');
  await p.mouse.click(x,y);
}
module.exports={root,candidate,batch,put,launch,open,advance,click,fileSha};
