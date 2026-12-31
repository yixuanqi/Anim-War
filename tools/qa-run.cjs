'use strict';
// Run the existing, trusted QA entry points in a new independent export.
// Some resolve outputs relative to __dirname, others relative to cwd.
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {spawnSync} = require('node:child_process');

const usage = `node tools/qa-run.cjs [--keep-work] [--label ID] <仓内脚本> [参数...]
  Quality/qa/r71terrain.cjs D24R71
  Quality/qa/run.cjs R fresh save
  GameChecker/cli.cjs run canvas --label fresh
  GameChecker/v2/cli.cjs scan fresh D24R69 spatial
  GameChecker/v21/scan.cjs fresh D24R71 route support tempo
  --keep-work tools/clean-check.cjs
  tools/clean-check.cjs --p55
根目录依次取 ANIMWAR_WORK_ROOT、.m9-work/storage.json 中的 root、.m9-work。
每次新建 runs/<ID>/work。脚本参数如需文件路径，使用副本内相对路径。
成功时只回收未变的副本输入，新增及修改文件保留。失败或 --keep-work 保留完整副本。`;
const reserved = /^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i;
const unsafeName = name => reserved.test(name) || /[. ]$|[\x00-\x1f<>:"|?*]/.test(name) ||
  /^(?:\.git|M8)$/i.test(name);

function parse(argv) {
  const tokens = [...argv];
  let label = randomUUID(), keepWork = false, named = false;
  while (tokens[0] === '--label' || tokens[0] === '--keep-work') {
    if (tokens.shift() === '--keep-work') {
      if (keepWork) throw Error('重复选项 --keep-work');
      keepWork = true;
    } else {
      if (named) throw Error('重复选项 --label');
      named = true;
      label = tokens.shift();
    }
  }
  if (!label || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(label) || reserved.test(label)) {
    throw Error('复测标签须为 1–48 位字母、数字、横线或下划线，以字母或数字开头，不能使用设备名');
  }
  const script = (tokens.shift() || '').replaceAll('\\','/').replace(/^\.\//,'');
  const actions = {
    'GameChecker/cli.cjs': ['run','replay','verify'],
    'GameChecker/v2/cli.cjs': ['scan','audit'],
    'GameChecker/v21/cli.cjs': ['dev','audit','transfer-audit'],
    'GameChecker/tests/pointer-lock.cjs': ['D24TPS','D24R']
  };
  const quality = /^Quality\/(?:qa|r68qa)\/[A-Za-z0-9][A-Za-z0-9_-]*\.cjs$/.test(script);
  if (unsafeName(path.basename(script)) || !(quality || script === 'GameChecker/v21/scan.cjs' ||
        (script === 'tools/clean-check.cjs' &&
         (tokens.length === 0 || (tokens.length === 1 && tokens[0] === '--p55'))) ||
        (Object.hasOwn(actions,script) && actions[script].includes(tokens[0])))) {
    throw Error('不支持的复测入口或操作\n' + usage);
  }
  // Keep arguments as distinct tokens. No shell, drive letters, traversal,
  // absolute paths, option=value paths, alternate streams or device names.
  const args = tokens.map(arg => {
    const value = arg.replaceAll('\\','/').replace(/^\.\//,'');
    if (!value.split('/').every(n => /^[\w.-]+$/.test(n) && !unsafeName(n) && !n.includes('..'))) {
      throw Error('不安全的复测参数 ' + arg);
    }
    return value;
  });
  return {label,script,args,keepWork};
}

function directory(dir, create = false) {
  // Walk one component at a time. Never follow a junction while making parents.
  const parent = path.dirname(dir);
  if (parent !== dir) directory(parent,create);
  if (create && !fs.lstatSync(dir,{throwIfNoEntry:false})) {
    try { fs.mkdirSync(dir); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  if (!fs.lstatSync(dir).isDirectory() || path.relative(dir,fs.realpathSync.native(dir))) {
    throw Error('拒绝非目录、链接或重定向路径 ' + dir);
  }
}

function regular(file) {
  directory(path.dirname(file));
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1) throw Error('拒绝链接或特殊文件 ' + file);
}

function workRoot(repo, env) {
  const local = path.join(repo,'.m9-work');
  let value = env.ANIMWAR_WORK_ROOT;
  if (value === undefined) {
    const config = path.join(local,'storage.json');
    value = local;
    if (fs.lstatSync(local,{throwIfNoEntry:false})) {
      directory(local);
      if (fs.lstatSync(config,{throwIfNoEntry:false})) {
        regular(config);
        value = JSON.parse(fs.readFileSync(config,'utf8').replace(/^\uFEFF/,'')).root;
      }
    }
  }
  const absolute = process.platform === 'win32' ? /^[A-Za-z]:[\\/]/ : /^\/(?!\/)/;
  if (typeof value !== 'string' || !absolute.test(value) ||
      value.slice(path.parse(value).root.length).split(/[\\/]/).some(unsafeName)) {
    throw Error('工作根必须是无跳转的本地绝对路径');
  }
  const root = path.resolve(value);
  const inside = (base,p) => {
    const rel = path.relative(base,p);
    return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..'+path.sep);
  };
  if (root === path.parse(root).root || inside(root,repo) ||
      (inside(repo,root) && path.relative(local,root))) {
    throw Error('工作根只允许仓内 .m9-work 或仓外独立目录');
  }
  return root;
}

function run(argv, repo = path.resolve(__dirname,'..'), env = process.env, spawn = spawnSync) {
  const {label,script,args,keepWork} = parse(argv);
  const runs = path.join(workRoot(repo,env),'runs');
  const base = path.join(runs,label), work = path.join(base,'work'), tmp = path.join(base,'tmp');
  directory(runs,true);
  fs.mkdirSync(base); // Exclusive even after an interrupted run.
  directory(base);
  fs.mkdirSync(tmp);
  console.log('QA · ' + work);
  const info = {label,script,args,work,keepWork,started:new Date(),stage:'export',exitCode:2};
  const execute = (cmd,params,cwd,vars) => {
    const p = spawn(cmd,params,{cwd,env:{...vars,TEMP:tmp,TMP:tmp,TMPDIR:tmp},
      windowsHide:true,stdio:'inherit',shell:false});
    if (p.error) throw p.error;
    if (p.status === null) throw Error('进程中断 ' + (p.signal || cmd));
    return p.status;
  };
  try {
    const windows = process.platform === 'win32';
    const python = windows?'py':'python3', flags = [...(windows?['-3']:[]),'-I','-B','-X','utf8'];
    const code = execute(python,[...flags,
      'tools/git_delivery.py','export','--dest',work],repo,env);
    if (code) return info.exitCode = code;
    info.stage = 'isolation';
    const entry = path.join(work,script);
    const checker = path.join(work,'GameChecker/core/run.cjs');
    const browser = path.join(work,'GameChecker/core/browser.cjs');
    regular(entry);
    regular(checker);
    regular(browser);
    // Legacy runners need their scratch and evidence parents to exist.
    for (const rel of ['.m9-work','GameChecker/reports','Quality/evidence']) {
      directory(path.join(work,rel),true);
    }
    const isolated = require(checker).environment();
    if (!isolated.chromium || !isolated.env.GC_PLAYWRIGHT_MODULE || !isolated.env.CHROME_PATH ||
        isolated.env.PLAYWRIGHT_PATH !== browser) {
      throw Error('Game Checker 键鼠隔离未就绪');
    }
    info.stage = 'qa';
    if (keepWork) return info.exitCode = execute(process.execPath,[entry,...args],work,isolated.env);
    const ticket = fs.mkdtempSync(path.join(tmp,'qa-'));
    const helper = path.join(__dirname,'qa_inputs.py');
    regular(helper);
    info.exitCode = execute(python,[...flags,helper,ticket,process.execPath,entry,...args],work,isolated.env);
    const record = path.join(ticket,'summary.json');
    directory(ticket);
    if (!fs.lstatSync(record,{throwIfNoEntry:false})) {
      info.exitCode = 2;
      throw Error('输入核对进程未完成，请查看上方错误，保留本次副本');
    }
    regular(record);
    info.inputs = JSON.parse(fs.readFileSync(record,'utf8'));
    return info.exitCode;
  } catch (e) {
    info.error = e.message;
    throw e;
  } finally {
    info.finished = new Date();
    directory(base);
    fs.writeFileSync(path.join(base,'run.json'),JSON.stringify(info,null,2)+'\n',{flag:'wx'});
  }
}

if (require.main === module) {
  if (process.argv[2] === '--help') console.log(usage);
  else try { process.exitCode = run(process.argv.slice(2)); }
  catch (e) { console.error(e.message); process.exitCode = 2; }
}
module.exports = {parse,workRoot,run};
