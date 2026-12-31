'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {parse,workRoot,run} = require('./qa-run.cjs');

function fixture(t) {
  const parent = fs.realpathSync(os.tmpdir());
  const dir = fs.mkdtempSync(path.join(parent,'animwar-qa-'));
  t.after(() => {
    assert.equal(path.dirname(fs.realpathSync(dir)),parent);
    assert.ok(path.basename(dir).startsWith('animwar-qa-'));
    fs.rmSync(dir,{recursive:true});
  });
  const repo = path.join(dir,'repo'), local = path.join(repo,'.m9-work');
  fs.mkdirSync(repo);
  return {repo,local,other:path.join(dir,'outside root')};
}

const example = ['--label','outer','GameChecker/cli.cjs','run','canvas','--label','inner'];
test('accepts relative QA entries and keeps the inner label separate', () => {
  assert.deepEqual(parse(example), {label:'outer',script:example[2],args:example.slice(3),keepWork:false});
  assert.equal(parse(['--keep-work',...example]).keepWork,true);
  assert.equal(parse([...example.slice(0,2),'--keep-work',...example.slice(2)]).keepWork,true);
  assert.throws(()=>parse(['--keep-work','--keep-work',...example]));
  assert.throws(()=>parse(['--label','test',...example]));
  assert.equal(parse(['--keep-work','tools/clean-check.cjs']).keepWork,true);
  assert.deepEqual(parse(['tools/clean-check.cjs','--p55']).args,['--p55']);
  assert.throws(()=>parse(['tools/clean-check.cjs','--p55','extra']));
  assert.throws(()=>parse(['tools/clean-check.cjs','--unsafe']));
  assert.deepEqual(parse(['.\\Quality\\qa\\paired.cjs','fresh','.\\D24R\\dist\\river.html']).args,
    ['fresh','D24R/dist/river.html']);
  for (const command of [
    ['Quality/qa/run.cjs','R','fresh','save'],
    ['Quality/qa/paired.cjs','fresh','D24R/dist/river.html'],
    ['Quality/r68qa/r6.cjs','camera','--id','R6-run'],
    ['GameChecker/cli.cjs','replay','canvas','--from','source'],
    ['GameChecker/tests/pointer-lock.cjs','D24TPS'],
    ['GameChecker/v2/cli.cjs','scan','new','D24R69','spatial'],
    ['GameChecker/v21/scan.cjs','new','D24R71','route','support','tempo']
  ]) {
    assert.deepEqual(parse(command).args,command.slice(1));
    assert.notEqual(parse(command).label,parse(command).label);
  }
});

test('unsafe labels, paths and commands fail before creating any directory', t => {
  const {repo,local} = fixture(t);
  const bad = ['..','../a','a/../../b','a\\..\\b','C:dir','C:\\dir','\\\\host\\share','/tmp',
    'NUL','LPT1.txt','e:stream','m8','a.','foo|bar','--out=../../q','.git/HEAD'];
  for (const value of bad) {
    assert.throws(()=>run([...example,value],repo,{}),/参数/);
    if (value !== 'm8') assert.throws(()=>run(['--label',value,...example.slice(2)],repo,{}),/标签/);
  }
  for (const cmd of [['-e','x'],['Quality/qa/../bad.cjs'],['GameChecker/cli.cjs','storage','--clean'],
    ['GameChecker/v21/cli.cjs','lock'],['D24TPS/qa/inputs.cjs'],['toString']]) {
    assert.throws(()=>run(cmd,repo,{}),/入口/);
  }
  assert.equal(fs.existsSync(local),false);
});

test('root precedence, malformed settings and overlapping workspaces', t => {
  const {repo,local,other} = fixture(t);
  assert.equal(workRoot(repo,{}),local);
  fs.mkdirSync(local);
  const config = path.join(local,'storage.json');
  fs.writeFileSync(config,'\uFEFF'+JSON.stringify({root:other}));
  assert.equal(workRoot(repo,{}),other);
  assert.equal(workRoot(repo,{ANIMWAR_WORK_ROOT:local}),local);
  fs.writeFileSync(config,'{}');
  assert.throws(()=>workRoot(repo,{}),/工作根/);
  for (const value of ['','relative',path.parse(repo).root,path.dirname(repo),repo,
    path.join(repo,'Quality'),path.join(repo,'M8'),path.join(repo,'.git'),other+'/../else']) {
    assert.throws(()=>workRoot(repo,{ANIMWAR_WORK_ROOT:value}),/工作根/);
  }
});

test('rejects linked parents before creating subdirectories', t => {
  const {repo,local,other} = fixture(t);
  fs.mkdirSync(other);
  fs.symlinkSync(other,local,process.platform==='win32'?'junction':'dir');
  assert.throws(()=>run(example,repo,{}),/链接/);
  assert.throws(()=>run(example,repo,{ANIMWAR_WORK_ROOT:local}),/链接/);
  assert.deepEqual(fs.readdirSync(other),[]);
});

// Tiny, browser-free stand-ins for a repo export and its environment() module.
function fakeExport(work) {
  assert.equal(fs.existsSync(work),false);
  const core = path.join(work,'GameChecker','core');
  fs.mkdirSync(core,{recursive:true});
  fs.writeFileSync(path.join(core,'browser.cjs'),'');
  fs.writeFileSync(path.join(core,'run.cjs'),`
    exports.environment = () => ({chromium:{},env:{...process.env,
      PLAYWRIGHT_PATH:require('node:path').join(__dirname,'browser.cjs'),
      GC_PLAYWRIGHT_MODULE:'guarded', CHROME_PATH:'dummy', EXTRA_SENTINEL:'inherited'}});
  `);
  fs.writeFileSync(path.join(work,'GameChecker/cli.cjs'),`
    require('node:fs').writeFileSync('GameChecker/reports/test.json',JSON.stringify({
      argv:process.argv.slice(2), cwd:process.cwd(), temp:process.env.TMPDIR,
      sentinel:process.env.EXTRA_SENTINEL, entry:process.env.PLAYWRIGHT_PATH
    }));
    process.exitCode = 1;
  `);
}

test('new export, scoped temp and inherited environment, preserve child exit and first evidence', t => {
  const {repo,other} = fixture(t);
  const base = path.join(other,'runs','outer'), work = path.join(base,'work');
  const env = {...process.env, ANIMWAR_WORK_ROOT:other};
  let exports = 0;
  const spawn = (exe,args,opts) => {
    assert.equal(opts.shell,false);
    assert.equal(opts.windowsHide,true);
    if (!args.includes('tools/git_delivery.py')) return spawnSync(exe,args,opts);
    assert.equal(opts.cwd,repo);
    assert.deepEqual(args.slice(-4),['tools/git_delivery.py','export','--dest',work]);
    exports++;
    fakeExport(work);
    return {status:0};
  };
  assert.equal(run(example,repo,env,spawn),1);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(work,'GameChecker/reports/test.json'))),{
    argv:example.slice(3),cwd:work,temp:path.join(base,'tmp'),sentinel:'inherited',
    entry:path.join(work,'GameChecker/core/browser.cjs')
  });
  assert.equal(JSON.parse(fs.readFileSync(path.join(base,'run.json'))).exitCode,1);
  assert.ok(fs.existsSync(path.join(work,'GameChecker/cli.cjs')));
  assert.throws(()=>run(example,repo,env,spawn),{code:'EEXIST'});
  assert.equal(exports,1);
  assert.deepEqual(fs.readdirSync(repo),[]);
});

test('export or environment failure stops before QA; no desktop fallback', t => {
  const {repo,local} = fixture(t);
  assert.equal(run(example,repo,{},()=>({status:7})),7);
  const receipt = label => JSON.parse(fs.readFileSync(path.join(local,'runs',label,'run.json')));
  assert.equal(receipt('outer').stage,'export');
  let calls = 0;
  assert.throws(()=>run(['--label','new',...example.slice(2)],repo,{},(_,args)=>{
    calls++;
    const work = args.at(-1);
    fakeExport(work);
    fs.writeFileSync(path.join(work,'GameChecker/core/run.cjs'),'exports.environment=()=>({})');
    return {status:0};
  }),/键鼠隔离/);
  assert.equal(calls,1);
  assert.equal(receipt('new').stage,'isolation');
});

test('a redirected reports directory in an export cannot point back to the repository', t => {
  const {repo} = fixture(t);
  const evidence = path.join(repo,'GameChecker','reports');
  fs.mkdirSync(evidence,{recursive:true});
  fs.writeFileSync(path.join(evidence,'test.json'),'original');
  let calls = 0;
  assert.throws(()=>run(example,repo,{},(_,args)=>{
    calls++;
    const work = args.at(-1);
    fakeExport(work);
    fs.symlinkSync(evidence,path.join(work,'GameChecker/reports'),process.platform==='win32'?'junction':'dir');
    return {status:0};
  }),/链接/);
  assert.equal(calls,1);
  assert.equal(fs.readFileSync(path.join(evidence,'test.json'),'utf8'),'original');
});

// Only the git export is faked. Exercise the actual Python helper -> Node
// process and filesystem operations within a newly-created temporary fixture.
function retentionRun(t, body, keepWork = false) {
  const {repo,local,other} = fixture(t);
  const batch = path.join(local,'runs','outer');
  const work = path.join(batch,'work');
  fs.mkdirSync(other);
  fs.writeFileSync(path.join(other,'input.bin'),'unchanged');
  const spawn = (exe,args,opts) => {
    if (!args.includes('tools/git_delivery.py')) return spawnSync(exe,args,opts);
    fakeExport(work);
    fs.mkdirSync(path.join(work,'assets'));
    fs.writeFileSync(path.join(work,'assets/input.bin'),'unchanged');
    fs.writeFileSync(path.join(work,'existing.txt'),'old');
    fs.writeFileSync(path.join(work,'GameChecker/cli.cjs'),`
      const fs = require('node:fs'), other = ${JSON.stringify(other)};
      fs.writeFileSync('GameChecker/reports/result.json','{}');
      ${body}
    `);
    return {status:0};
  };
  assert.equal(run(keepWork ? ['--keep-work',...example] : example,repo,{},spawn),0);
  assert.equal(fs.readFileSync(path.join(other,'input.bin'),'utf8'),'unchanged');
  assert.equal(fs.readFileSync(path.join(work,'GameChecker/reports/result.json'),'utf8'),'{}');
  return {work,info:JSON.parse(fs.readFileSync(path.join(batch,'run.json')))};
}

test('success reclaims unchanged inputs only, preserving new files and same-size edits', t => {
  const {work,info} = retentionRun(t,"fs.writeFileSync('existing.txt','new');");
  assert.equal(fs.readFileSync(path.join(work,'existing.txt'),'utf8'),'new');
  assert.equal(fs.existsSync(path.join(work,'assets/input.bin')),false);
  assert.equal(fs.existsSync(path.join(work,'GameChecker/cli.cjs')),false);
  assert.equal(info.inputs.inputFiles,5);
  assert.equal(info.inputs.removedFiles,4);
  assert.ok(info.inputs.removedBytes > 0);
  assert.equal(info.inputs.warning,undefined);
});

test('--keep-work bypasses reclamation even after a successful child', t => {
  const {work,info} = retentionRun(t,'',true);
  assert.equal(info.keepWork,true);
  assert.ok(fs.existsSync(path.join(work,'assets/input.bin')));
  assert.ok(fs.existsSync(path.join(work,'GameChecker/cli.cjs')));
});

test('a junction introduced by QA stops all cleanup before unlinking files', t => {
  const {work,info} = retentionRun(t,`
    fs.renameSync('assets','original');
    fs.symlinkSync(other,'assets',process.platform==='win32'?'junction':'dir');
  `);
  assert.match(info.inputs.warning,/link|reparse/);
  assert.equal(info.inputs.removedFiles,0);
  assert.ok(fs.existsSync(path.join(work,'original/input.bin')));
  assert.ok(fs.existsSync(path.join(work,'GameChecker/cli.cjs')));
});

test('a same-name replacement directory also stops cleanup', t => {
  const {work,info} = retentionRun(t,`
    fs.renameSync('assets','original');
    fs.mkdirSync('assets');
    fs.writeFileSync('assets/input.bin','unchanged');
  `);
  assert.match(info.inputs.warning,/directory replaced/);
  assert.equal(info.inputs.removedFiles,0);
  assert.ok(fs.existsSync(path.join(work,'assets/input.bin')));
  assert.ok(fs.existsSync(path.join(work,'GameChecker/cli.cjs')));
});

test('a hard-linked replacement blocks cleanup without affecting another file', t => {
  const {work,info} = retentionRun(t,`
    fs.renameSync('assets/input.bin','assets/prior.bin');
    fs.linkSync(require('node:path').join(other,'input.bin'),'assets/input.bin');
  `);
  assert.match(info.inputs.warning,/link/);
  assert.equal(info.inputs.removedFiles,0);
  assert.ok(fs.existsSync(path.join(work,'assets/prior.bin')));
  assert.ok(fs.existsSync(path.join(work,'GameChecker/cli.cjs')));
});
