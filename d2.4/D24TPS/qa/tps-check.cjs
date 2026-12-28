// Usage from D24TPS: node qa/tps-check.cjs <page> <label>. A failed criterion returns 1.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const [file='dist/river.html',label='candidate']=process.argv.slice(2);
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error(label);
const out='evidence/tps/'+label+'.json',source=fs.readFileSync(file,'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const checks=fs.readFileSync('motion/check-tps.js','utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const errors=[],ctx=await browser.newContext({viewport:{width:1280,height:720}}),p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date(2026,11,28,1)});await p.clock.pauseAt(new Date(2026,11,28,1,1));
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace('/* SX QA SEAM */',()=>checks+';window.checkTPS=controlCheckSX;')}));
  await p.goto('http://isolated.local/');
  const data=await p.evaluate(()=>window.checkTPS());
  const result={file,sha256:sha(source),checker:sha(checks),chrome:browser.version(),errors,...data};
  await ctx.close();
  function assert(id,ok,value){result.checks.push({id,ok,value});if(!ok)result.failures.push(id)}
  for(const order of ['left','right']){
   const context=await browser.newContext({viewport:{width:1120,height:680}}),tab=await context.newPage();
   tab.on('pageerror',e=>errors.push(e.message));
   await tab.goto(require('node:url').pathToFileURL(path.resolve(file)).href);
   await tab.locator('#sxPage button').first().click();
   await tab.keyboard.press('z');await tab.waitForTimeout(1100);
   const state=()=>tab.evaluate(()=>{const ret=document.querySelector('#sxRet');return {ammo:Number(document.querySelector('#sxAmmo').textContent.match(/\d+/)[0]),ret:!ret.hidden,aim:ret.classList.contains('aim'),locked:!!document.pointerLockElement,cursor:getComputedStyle(document.querySelector('#field')).cursor}});
   await tab.mouse.move(830,212);await tab.mouse.down({button:'right'});
   await tab.waitForFunction(()=>document.querySelector('#sxRet').classList.contains('aim'),null,{timeout:6500});
   const aim=await state();
   assert('mouse/single-sight/'+order,aim.ret&&(aim.locked||aim.cursor==='none'),aim);
   await tab.mouse.down({button:'left'});await tab.mouse.up({button:order});
   await tab.mouse.up({button:order==='right'?'left':'right'});
   await tab.waitForTimeout(1100);const released=await state();
   assert('mouse/fire/'+order,released.ammo===aim.ammo-1,released);
   assert('mouse/release/'+order,!released.aim&&!released.ret,released);
   if(order==='left'){
    await tab.keyboard.press('x');await tab.waitForTimeout(600);await tab.mouse.click(630,220);await tab.waitForTimeout(600);
    const x=await state();assert('mouse/X+fire',x.ammo===released.ammo-1,x);
    await tab.keyboard.press('m');await tab.waitForTimeout(300);assert('mouse/menu-free',!(await state()).locked,await state())
   }
   await context.close()
  }
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,1)+'\n');
  console.log(out,result.sha256,result.checks.length,result.failures,errors);
  if(result.failures.length||errors.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=2})
