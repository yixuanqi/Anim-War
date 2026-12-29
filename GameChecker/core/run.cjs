'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { sha, fileSha, put, read, slug, summarize, snapshot, verify, evidencePath } = require('./model.cjs');
const { capture } = require('./record.cjs');
const { render } = require('./report.cjs');
const { withWorkspace, requireSpace } = require('./storage.cjs');
const { chromium, modulePath, inputPolicy } = require('./browser.cjs');

function environment() {
  const env = {...process.env};
  env.GC_PLAYWRIGHT_MODULE = modulePath();
  env.PLAYWRIGHT_PATH = require.resolve('./browser.cjs');
  env.CHROME_PATH ||= [
    path.join(env.ProgramFiles || 'C:/Program Files','Google/Chrome/Application/chrome.exe'),
    '/usr/bin/google-chrome','/usr/bin/chromium',chromium.executablePath()
  ].find(p => fs.existsSync(p)) || '';
  if (!fs.existsSync(env.CHROME_PATH)) throw Error('找不到 Chrome，请设置 CHROME_PATH');
  if (!env.FFMPEG_PATH && spawnSync('ffmpeg',['-version'],{windowsHide:true,timeout:5000}).status===0) {
    env.FFMPEG_PATH = 'ffmpeg';
  }
  return {env, chromium};
}

function driverDigest(entry, plugin) {
  return sha([entry,require.resolve('./record.cjs'),require.resolve('./browser.cjs'),...(plugin.drivers||[])]
    .map(fileSha).join('\n'));
}

function replaySources(dir, adapter) {
  const saved = verify(dir);
  if (saved.adapter !== adapter || !saved.recordings.length || saved.status === 'error') {
    throw Error('录制不完整、适配器不一致或原运行存在执行错误');
  }
  const prior = new Map();
  for (const r of saved.recordings) {
    const tape = read(evidencePath(dir,r.tape));
    if (tape.sha256 !== r.sha256 || tape.id !== r.group + '-' + r.version || prior.has(tape.id)) {
      throw Error('录制索引与输入文件不符');
    }
    prior.set(tape.id,tape);
  }
  return prior;
}

async function run(options) {
  const {home,adapter,isolateTemp} = options;
  const root = path.dirname(home);
  const entry = path.join(home,'adapters',slug(adapter),'index.cjs');
  const plugin = require(entry);
  return withWorkspace(home,plugin.workParent?.(root),
    scratch => runChecked(options,{root,entry,plugin,scratch}),{isolateTemp});
}

async function runChecked({home,adapter,label,from,log = console.log},{root,entry,plugin,scratch}) {
  const {env,chromium} = environment();
  const prior = from ? replaySources(from,adapter) : null;
  const parent = path.join(home,'reports');
  fs.mkdirSync(parent,{recursive:true});
  const out = path.join(parent,slug(label));
  fs.mkdirSync(out); // Exclusive, including after a previous interrupted execution.
  const results = [], errors = [], recordings = [];
  const prefix = 'node ' + path.basename(home) + '/cli.cjs ';
  const driverSha256 = driverDigest(entry,plugin);
  const data = {
    schema:1,adapter,label,createdAt:new Date().toISOString(),name:plugin.name,
    mode:prior?'replay':'run',source:from ? path.basename(from) : undefined,
    environment:{node:process.version,platform:os.platform() + ' ' + os.release() + ' ' + os.arch(),browser:'未启动',...inputPolicy},
    runCommand:prefix + 'run ' + adapter,
    replayCommand:prefix + 'replay ' + adapter + ' --from ' + label,
    driverSha256,errors,results,recordings,
    limitations:[...(plugin.limitations||[]),'本次浏览器执行使用无头模式、页内虚拟输入和虚拟指针锁。未验证系统原生锁定。历史证据沿用原测试环境。','固定步进的图像采样不能用于测定实机帧率。'],
    caption:prior ? '仅核对本次重放的输入、所采状态和异常位置。未重跑专项套件。' : plugin.caption
  };
  if (!env.FFMPEG_PATH) data.limitations.push('未发现 FFmpeg，已保留可逐帧查看的内嵌图像序列。');
  if (!prior && plugin.runSuites) {
    try {
      const rows = await plugin.runSuites({root,scratch,out,env,log});
      if (!rows.length) throw Error('专项套件返回空结果');
      for (const row of rows) {
        row.invocation = row.command;
        row.command = data.runCommand;
      }
      results.push(...rows);
    } catch(e) { errors.push('专项执行异常 · ' + e.message); }
  }
  let browser;
  try {
    const specs = plugin.scenes(root);
    const ids = specs.map(s => slug(s.group)+'-'+slug(s.version));
    if (new Set(ids).size !== ids.length) throw Error('录制场景 ID 重复');
    if (prior && (ids.length!==prior.size || ids.some(id=>!prior.has(id)))) throw Error('录制场景集合改变');
    if (specs.length) {
      requireSpace(home);
      browser = await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
      data.environment.browser = 'Chrome ' + browser.version();
    }
    for (const [i,spec] of specs.entries()) {
      requireSpace(home);
      try {
        const {recording,result} = await capture(spec,{browser,out,env,driverSha256,prior:prior?.get(ids[i]),log});
        result.command = data.replayCommand;
        recordings.push(recording);
        results.push(result);
      } catch(e) { errors.push(ids[i] + ' · ' + e.message); }
    }
    if (prior && !errors.length && !results.some(r=>r.errors.length)) {
      data.caption += ' 已逐步匹配 ' + recordings.reduce((n,r)=>n+r.frames.length,0) + ' 帧，未比较像素。';
    }
  } catch(e) { errors.push('录制执行异常 · ' + e.message); }
  finally { if (browser) await browser.close(); }
  Object.assign(data,summarize(results,errors));
  if (!prior && !errors.length && !data.stats.invalid && plugin.highlights) {
    try { data.highlights = plugin.highlights(results); }
    catch (e) { errors.push('案例汇总失败 · '+e.message); data.status='error'; }
  }
  data.finishedAt = new Date().toISOString();
  if (!recordings.length) data.replayCommand = '';
  let spatial;
  if (!prior && !data.errors.length && !data.stats.invalid && plugin.spatial) {
    try {
      spatial=plugin.spatial(out,results);
      data.environment.browser='Chrome '+spatial.browser;
    } catch(e) { data.errors.push('空间诊断不完整 · '+e.message); data.status='error'; }
  }
  let audit;
  if (!prior && !data.errors.length && !data.stats.invalid && plugin.audit) {
    try {
      audit=plugin.audit(out,results);
      if (audit.browser) data.environment.browser='Chrome '+audit.browser;
    } catch(e) { data.errors.push('对照表不完整 · '+e.message); data.status='error'; }
  }
  fs.writeFileSync(path.join(out,'report.html'),render(data,spatial,audit),{flag:'wx'});
  const files = ['report.html','summary.json'];
  for (const r of results) if (r.evidence) files.push(r.evidence);
  for (const r of recordings) {
    if (r.video) files.push(r.video);
    r.frameCount = r.frames.length;
    delete r.frames;
  }
  put(path.join(out,'summary.json'),data);
  snapshot(out,files);
  return verify(out);
}
module.exports = {environment,run,replaySources,driverDigest};
