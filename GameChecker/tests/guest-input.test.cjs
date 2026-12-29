'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {randomUUID}=require('node:crypto');
const {environment}=require('../core/run.cjs');
const {isIsolated}=require('../core/browser.cjs');
const {play,put,delay}=require('../core/play.cjs');
const {read,fileSha}=require('../core/model.cjs');

// No game internals. Both pages use the guest origin and the same input handlers.
const source=`<!doctype html><canvas tabindex="0"></canvas><script>
  const field=document.querySelector('canvas');
  window.log=[];
  field.onclick=e=>{
    log.push([e.type,e.isTrusted,e.clientX,e.clientY]);
    localStorage.setItem('guest','playing');
    field.requestPointerLock();
  };
  document.onpointerlockchange=()=>{
    const active=document.pointerLockElement===field;
    log.push(active?'locked':'released');
    field.style.background=active?'green':'blue';
  };
  field.onkeydown=field.onkeyup=e=>{
    log.push([e.type,e.isTrusted,e.code]);
    if(e.type==='keydown'&&e.code==='KeyM')document.exitPointerLock();
  };
</script>`;

test('独立试玩协议只在本局响应虚拟点击、按键和锁鼠，截图可复核',async t=>{
  const {env,chromium}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  assert.equal(isIsolated(browser),true);
  const other=await browser.newContext({serviceWorkers:'block'});
  await other.route('**/*',r=>r.fulfill({contentType:'text/html',body:source}));
  const witness=await other.newPage();
  await witness.goto('http://play.invalid/index.html');
  await witness.evaluate(()=>localStorage.setItem('guest','untouched'));

  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'checker-guest-')),dir=path.join(tmp,'A');
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const request=path.join(dir,'request.json');
  let finished=false;
  const task=play({browser,dir,source,id:'A',version:'fixture',space:()=>{},timeout:10000});
  task.then(()=>{finished=true},()=>{finished=true});
  async function receive(name){
    const file=path.join(dir,name),until=Date.now()+15000;
    while(!fs.existsSync(file)){
      if(finished){await task;assert.fail('试玩提前结束 '+name)}
      assert.ok(Date.now()<until,'等待超时 '+name);
      await delay(20);
    }
    return read(file);
  }
  async function send(input){
    const nonce=randomUUID();
    put(dir,'request.json',{input,nonce,reason:'测试虚拟输入'});
    const reply=await receive(nonce+'.json');
    assert.ifError(reply.error);
  }
  try{
    assert.equal((await receive('ready.json')).empty,true);
    const [guest]=browser.contexts().find(ctx=>ctx!==other).pages();
    await send('click 80 60;w 96');
    assert.deepEqual(await guest.evaluate(()=>[document.activeElement===field,
      document.pointerLockElement===field,window.log]),[true,true,[
      ['click',true,80,60],'locked',['keydown',true,'KeyW'],['keyup',true,'KeyW']
    ]]);
    assert.deepEqual(await witness.evaluate(()=>[localStorage.guest,document.pointerLockElement,window.log]),
      ['untouched',null,[]]);
    await send('m 96;wait 48');
    assert.deepEqual(await guest.evaluate(()=>[document.pointerLockElement,log.includes('released')]),[null,true]);
  }finally{
    if(!finished&&!fs.existsSync(request))put(dir,'request.json',{input:'end',reason:'测试完成',nonce:randomUUID()});
    await task;
  }
  const result=read(path.join(dir,'result.json'));
  assert.equal(result.stop,'测试完成');
  assert.deepEqual(result.inputPolicy,{headless:true,input:'playwright',pointerLock:'virtual-v1'});
  assert.equal(result.browserDriver,fileSha(require.resolve('../core/browser.cjs')));
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.rows.map(r=>r.input),['','click 80 60;w 96','m 96;wait 48']);
  assert.equal(new Set(result.rows.map(r=>r.digest)).size,3);
  for(const r of result.rows)assert.equal(fileSha(path.join(dir,r.file)),r.digest);
  assert.deepEqual(browser.contexts(),[other]);
});
