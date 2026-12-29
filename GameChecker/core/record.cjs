'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual } = require('node:util');
const { sha, slug, put } = require('./model.cjs');

function validateInputs(events, steps) {
  if (!Array.isArray(events)) throw Error('缺少输入序列');
  let prev = 0;
  const held = new Set();
  for (const e of events) {
    if (!Number.isInteger(e.step) || e.step < prev || e.step > steps || e.step < 1) throw Error('输入步越界或逆序');
    prev = e.step;
    if (e.action === 'move') {
      if (![e.x,e.y].every(Number.isInteger)) throw Error('指针坐标无效');
      continue;
    }
    if (!['down','up'].includes(e.action)) throw Error('未知输入类型');
    if (e.button ? !['left','middle','right'].includes(e.button) :
        typeof e.code !== 'string' || !/^[A-Za-z0-9]{1,32}$/.test(e.code)) throw Error('无效按键');
    const id = e.button || e.code;
    if (held.has(id) === (e.action === 'down')) throw Error('重复按下或提前松开 ' + id);
    if (e.action === 'down') held.add(id);
    else held.delete(id);
  }
  if (held.size) throw Error('未释放输入 ' + [...held].join(','));
}

async function dispatch(page, event) {
  if (event.action === 'move') return page.mouse.move(event.x, event.y);
  if (event.button) return page.mouse[event.action]({button:event.button});
  return page.keyboard[event.action](event.code);
}

// Installed before the game binds stopImmediatePropagation handlers. Record only
// trusted events from the page's virtual input devices, never desktop input.
function observe() {
  const queue = [];
  for (const type of ['keydown','keyup','mousedown','mouseup','mousemove']) {
    window.addEventListener(type, e => {
      if (!e.isTrusted) return;
      const action = type.endsWith('down') ? 'down' : 'up';
      if (type.startsWith('key')) queue.push({action, code:e.code});
      else if (type === 'mousemove') queue.push({action:'move',x:e.clientX,y:e.clientY});
      else queue.push({action,button:['left','middle','right'][e.button]});
    }, true);
  }
  Object.defineProperty(window, '__gameCheckerDrain', {value:() => queue.splice(0)});
}

function encode(frames, fps, file, env) {
  // Constant-step sampled images, not wall-clock gameplay or a performance trace.
  const input = Buffer.concat(frames.map(f => Buffer.from(f.image.split(',')[1], 'base64')));
  const p = spawnSync(env.FFMPEG_PATH || 'ffmpeg', [
    '-v','error','-n','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',file
  ], {input, env, timeout:60000, windowsHide:true});
  if (p.error || p.status !== 0 || !fs.statSync(file).size) {
    throw Error('视频编码失败 ' + (p.error?.message || String(p.stderr).slice(-500)));
  }
}
function compareTape(before, after) {
  for (const key of ['schema','id','sha256','fps','steps','viewport','seed','fixture','driverSha256']) {
    if (!isDeepStrictEqual(before[key],after[key])) throw Error('回放前提不符 ' + key);
  }
  for (const key of ['inputs','samples','issues']) {
    if (!isDeepStrictEqual(before[key],after[key])) {
      const i = after[key].findIndex((v,j) => !isDeepStrictEqual(v,before[key]?.[j]));
      const step = after[key][i]?.step ?? before[key]?.[after[key].length]?.step;
      throw Error('回放首次分歧 ' + key + ' · step ' + (step ?? '?'));
    }
  }
}

async function capture(spec, {browser, out, env, driverSha256, prior, log}) {
  const {group, title, version, kind, steps, fps, viewport, seed, fixture} = spec;
  const id = slug(group) + '-' + slug(version);
  if (!Number.isInteger(steps) || steps < 1 || !Number.isInteger(fps) || fps < 1) throw Error('采样时间表无效');
  const html = fs.readFileSync(spec.file), sha256 = sha(html);
  const plan = prior ? prior.inputs : spec.inputs;
  validateInputs(plan, steps);
  const header = {schema:1,id,sha256,driverSha256,fps,steps,viewport,seed,fixture};
  if (prior) compareTape({...prior,inputs:[],samples:[],issues:[]},{...header,inputs:[],samples:[],issues:[]});
  if (!require('./browser.cjs').isIsolated(browser)) throw Error('录制和回放只允许受控无头浏览器');
  const started = Date.now();
  const errors = new Set(), inputs = [], samples = [], frames = [];
  const ctx = await browser.newContext({viewport,deviceScaleFactor:1,serviceWorkers:'block'});
  try {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.add(e.message));
    page.on('crash', () => errors.add('浏览器页面崩溃'));
    await page.addInitScript(observe);
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    const url = 'http://replay.invalid/index.html';
    const body = spec.prepare ? spec.prepare(html.toString('utf8')) : html;
    await ctx.route('**/*', route => {
      if (route.request().url() === url && route.request().isNavigationRequest()) {
        return route.fulfill({contentType:'text/html; charset=utf-8', body});
      }
      errors.add('离线场景发生额外请求 ' + route.request().url().split('?')[0]);
      return route.abort();
    });
    await page.goto(url);
    if (errors.size) throw Error([...errors].join(' / '));
    await spec.setup(page,header);
    await page.evaluate(() => window.__gameCheckerDrain());
    let cursor = 0;
    for (let step = 1; step <= steps; step++) {
      const sent = [];
      while (plan[cursor]?.step === step) {
        const e = plan[cursor++];
        await dispatch(page, e);
        sent.push(e);
      }
      const observed = (await page.evaluate(() => window.__gameCheckerDrain())).map(e => ({step,...e}));
      if (!isDeepStrictEqual(sent,observed)) throw Error('第 ' + step + ' 步实际输入不符 ' + JSON.stringify({sent,observed}));
      inputs.push(...observed);
      const ms = Math.round(step*1000/fps);
      if (spec.advance) await spec.advance(page,step);
      else await page.clock.runFor(ms - Math.round((step-1)*1000/fps));
      const state = await spec.sample(page,step);
      if (!state || typeof state !== 'object') throw Error('状态采样失败 ' + step);
      JSON.stringify(state, (_,value) => {
        if (typeof value === 'number' && !Number.isFinite(value)) throw Error('状态含非有限数值 ' + step);
        return value;
      });
      samples.push({step,state});
      const jpeg = await page.screenshot({type:'jpeg', quality:81,timeout:15000});
      frames.push({t:ms,label:spec.label(step),state,issues:[],image:'data:image/jpeg;base64,' + jpeg.toString('base64')});
    }
  } finally { await ctx.close(); }

  const checks = spec.assess(samples);
  const issues = checks.filter(c => !c.ok).map(c => ({id:c.id,step:c.step,message:c.message}));
  for (const issue of issues) {
    if (!frames[issue.step-1]) throw Error('异常帧越界 ' + issue.id);
    frames[issue.step-1].issues.push(issue.message || issue.id);
  }
  const expected = kind === 'history' ?
    {count:spec.expected.length,idsSha256:sha(JSON.stringify(spec.expected))} : undefined;
  const tape = {...header,inputs,samples,issues};
  if (prior) {
    try { compareTape(prior,tape); }
    catch (e) { errors.add(e.message); }
  }
  const evidence = 'tapes/' + id + '.json';
  fs.mkdirSync(path.join(out,'tapes'),{recursive:true});
  put(path.join(out,evidence),tape);
  let video;
  if (env.FFMPEG_PATH) {
    fs.mkdirSync(path.join(out,'movies'),{recursive:true});
    const name = 'movies/' + id + '.mp4';
    try { encode(frames,fps,path.join(out,name),env); video = name; }
    catch (e) { errors.add(e.message); }
  }
  log(id + ' · ' + steps + ' 帧 · ' + inputs.length + ' 条输入 · ' + issues.length + ' 项触发');
  return {
    recording: {group,title,version,kind,sha256,frames,video,tape:evidence,notes:spec.notes},
    result: {id:'capture-' + id,title:'录像核对 · ' + title,version,kind,sha256,suite:'capture-' + group,expected,
      source:'capture',
      checks,errors:[...errors],evidence,durationMs:Date.now()-started,checkerSha256:driverSha256,
      command:prior?'replay':'record',exitCode:errors.size?2:0}
  };
}
module.exports = {capture, compareTape, validateInputs};
