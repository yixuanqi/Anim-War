'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {environment}=require('../core/run.cjs');
const {chromium,isIsolated}=require('../core/browser.cjs');
const {play}=require('../core/play.cjs');
const {frozen,archivedTree}=require('../portable/check.cjs');

test('拒绝有头、调试、远程连接、用户配置和未隔离的试玩',async()=>{
  assert.equal(typeof chromium.launchPersistentContext,'undefined');
  assert.equal(typeof chromium.connectOverCDP,'undefined');
  assert.equal(typeof chromium.connect,'undefined');
  for(const options of [{headless:false},{devtools:true},{ignoreDefaultArgs:true},
      {args:['--user-data-dir=profile']},{args:['--remote-debugging-port=9222']}]){
    await assert.rejects(chromium.launch(options),/无头浏览器/);
  }
  for(const key of ['PWDEBUG','npm_config_pwdebug','npm_package_config_pwdebug','SELENIUM_REMOTE_URL']){
    const prev=process.env[key];
    try{
      process.env[key]='1';
      await assert.rejects(chromium.launch(),/环境变量/);
    }finally{
      if(prev===undefined)delete process.env[key];else process.env[key]=prev;
    }
  }
  await assert.rejects(play({browser:{}}),/受控无头浏览器/);
});

test('适配器与旧保护套件的 Node 子进程继承同一个受控入口',()=>{
  const {env}=environment();
  assert.equal(require(env.PLAYWRIGHT_PATH).chromium,chromium);
  assert.notEqual(env.GC_PLAYWRIGHT_MODULE,env.PLAYWRIGHT_PATH);
  const code=`
    const assert=require('node:assert/strict');
    const api=require(process.env.PLAYWRIGHT_PATH);
    assert.equal(api.chromium,require('./GameChecker/core/run.cjs').environment().chromium);
    assert.equal(api.modulePath(),process.env.GC_PLAYWRIGHT_MODULE);
    assert.equal(api.inputPolicy.pointerLock,'virtual-v1');
    assert.equal(typeof api.chromium.launchPersistentContext,'undefined');`;
  const windows=process.platform==='win32';
  const p=spawnSync(windows?'py':'python3',[...(windows?['-3']:[]),'-I','-B','-c',
    'import subprocess,sys;sys.exit(subprocess.call(sys.argv[1:]))',process.execPath,'-e',code],
    {env,cwd:path.resolve(__dirname,'../..'),encoding:'utf8',windowsHide:true,timeout:15000});
  assert.ifError(p.error);assert.equal(p.status,0,p.stderr);
  assert.notEqual(frozen(),archivedTree());
});

test('检测器与复扫脚本不得绕过统一入口连接个人浏览器或调用系统输入',()=>{
  const root=path.resolve(__dirname,'../..');
  const scan=dir=>{
    for(const item of fs.readdirSync(dir,{withFileTypes:true})){
      const f=path.join(dir,item.name);
      if(item.isDirectory()){scan(f);continue}
      if(!/\.(?:[cm]?js|py|ps1)$/.test(item.name)||f===__filename||f===require.resolve('../core/browser.cjs'))continue;
      const body=fs.readFileSync(f,'utf8');
      assert.doesNotMatch(body,/\b(?:SetCursorPos|ClipCursor|SendInput|mouse_event|keybd_event|pyautogui|robotjs|launchPersistentContext|connectOverCDP)\b|headless\s*[:=]\s*false|require\(\s*['"]playwright(?:-core)?['"]\s*\)|require\(\s*[\w.]*GC_PLAYWRIGHT_MODULE\s*\)/i,f);
    }
  };
  for(const name of ['GameChecker/core','GameChecker/adapters','GameChecker/tests','GameChecker/portable','Quality/qa'])
    scan(path.join(root,name));
});

test('新页、重载、子框架、弹窗和回取的浏览器均在脚本前隔离指针锁',async t=>{
  const {env,chromium}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH});
  t.after(()=>browser.close());
  assert.ok(isIsolated(browser));
  const page=await browser.newPage(),ctx=page.context();
  const url='http://input.invalid/';
  // Read descriptors first. Never attempt to acquire an unguarded native lock.
  const html=`<canvas></canvas><script>
    window.early = !Object.getOwnPropertyDescriptor(Element.prototype,'requestPointerLock').configurable &&
      !Object.getOwnPropertyDescriptor(Document.prototype,'pointerLockElement').configurable;
  </script>`;
  await ctx.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto(url);
  assert.match(await page.evaluate(()=>navigator.userAgent),/HeadlessChrome/);
  assert.equal(await page.evaluate(()=>window.early),true);
  const transitions=await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas'),events=[];
    document.addEventListener('pointerlockchange',()=>events.push(document.pointerLockElement===canvas));
    await canvas.requestPointerLock({unadjustedMovement:true});
    window.dispatchEvent(new Event('blur'));
    await Promise.resolve();
    return events;
  });
  assert.deepEqual(transitions,[true,false]);
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>[window.early,document.pointerLockElement]),[true,null]);
  await page.evaluate(()=>{const f=document.createElement('iframe');f.src='/frame';document.body.append(f)});
  await page.frameLocator('iframe').locator('canvas').waitFor();
  assert.equal(await page.frames()[1].evaluate(()=>window.early),true);
  const popup=page.waitForEvent('popup');
  await page.evaluate(()=>{window.open('/popup')});
  const tab=await popup;
  await tab.waitForLoadState();
  assert.equal(await tab.evaluate(()=>window.early),true);
  const other=await ctx.browser().newContext(),second=await other.newPage();
  assert.equal(await second.evaluate(()=>Object.getOwnPropertyDescriptor(Element.prototype,'requestPointerLock').configurable),false);
  await other.close();
});
