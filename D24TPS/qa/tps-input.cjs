// Run from D24TPS with node qa/tps-input.cjs. No persistent browser profile.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const file='dist/river.html',out='evidence/tps/inputs.json';
const hash=data=>createHash('sha256').update(data).digest('hex');
const source=fs.readFileSync(file,'utf8');
const report={file,sha256:hash(source),test:hash(fs.readFileSync(__filename)),checks:[],failures:[],errors:[]};

async function run(browser,mode){
 const touch=mode==='touch',drag=mode==='absent'||mode==='denied';
 const context=await browser.newContext({viewport:{width:1080,height:660},hasTouch:touch,isMobile:touch});
 const p=await context.newPage();
 p.setDefaultTimeout(8500);
 p.on('pageerror',err=>report.errors.push([mode,err.message]));
 const check=(name,ok,data)=>{
  const id=mode+'/'+name;
  report.checks.push({id,ok:!!ok,data});if(!ok)report.failures.push(id)
 };
 const read=()=>p.evaluate(()=>{
  const $=s=>document.querySelector(s),ret=$('#sxRet');
  return {
   locked:document.pointerLockElement===$('#field'),menu:!$('#sxPage').hidden,
   drag:$('#sxHud').classList.contains('tps-drag'),aim:ret.classList.contains('aim')&&!ret.hidden,
   cursor:getComputedStyle($('#field')).cursor,ammo:Number($('#sxAmmo').textContent.match(/\d+/)?.[0]),
   yaw:window.readInputYaw?.()
  }
 });
 async function tap(selector){
  const b=await p.locator(selector).boundingBox();
  await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 }
 const menu=async reason=>{
  await p.waitForFunction(()=>!document.querySelector('#sxPage').hidden&&!document.pointerLockElement);
  const s=await read();check(reason,s.menu&&!s.locked&&s.cursor!=='none',s)
 };
 const play=async reason=>{
  await p.waitForFunction(mode=>{
   const hud=document.querySelector('#sxHud');
   return !hud.hidden&&(mode==='native'?!!document.pointerLockElement:
    mode==='touch'?!document.pointerLockElement:hud.classList.contains('tps-drag'))
  },mode);
  const s=await read();check(reason,!s.menu&&s.locked===(mode==='native')&&s.drag===drag,s)
 };
 try{
  if(drag){
   // Only these two contexts inject a read-only yaw probe at the QA seam.
   // Native, touch and late-grant cases navigate to the original file URL.
   await p.addInitScript(mode=>{
    Element.prototype.requestPointerLock=mode==='absent'?undefined:
     ()=>Promise.reject(new DOMException('QA rejection','NotAllowedError'))
   },mode);
   await p.route('http://isolated.local/',route=>route.fulfill({contentType:'text/html',
    body:source.replace('/* SX QA SEAM */','window.readInputYaw=()=>sx.player.view;')}));
  }
  if(mode==='late')await p.addInitScript(()=>{
   const original=Element.prototype.requestPointerLock;
   Element.prototype.requestPointerLock=function(){window.grantLock=()=>original.call(this)};
   window.lockChanges=[];
   document.addEventListener('pointerlockchange',()=>window.lockChanges.push(!!document.pointerLockElement))
  });
  await p.goto(drag?'http://isolated.local/':pathToFileURL(path.resolve(file)).href);
  const start=p.locator('#sxPage button').first();
  if(touch)await start.tap();else await start.click();
  if(mode==='late'){
   await p.keyboard.press('m');await menu('paused-before-grant');
   await p.evaluate(()=>window.grantLock());
   await p.waitForFunction(()=>window.lockChanges.length>=2);
   const changes=await p.evaluate(()=>window.lockChanges);
   check('late-grant-released',changes[0]&&!changes[1],changes);
   await menu('still-paused');return
  }
  await play('entry');
  if(touch){
   const before=await read();
   await tap('#sxTouch [data-act=KeyX]');
   await p.waitForSelector('#sxRet.aim');
   await tap('#sxTouch [data-act=Space]');
   await p.waitForFunction(n=>Number(document.querySelector('#sxAmmo').textContent.match(/\d+/)[0])===n,before.ammo-1);
   const s=await read();check('touch-fire',s.aim&&!s.locked&&s.ammo===before.ammo-1,s);
   await tap('#sxBook');await menu('journal');return
  }
  if(drag){
   const before=await read();
   await p.mouse.move(500,320);await p.mouse.down();await p.mouse.move(603,330,{steps:3});await p.mouse.up();
   const after=await read();check('drag-turn-no-shot',Math.abs(after.yaw-before.yaw)>.05&&after.ammo===before.ammo,{before,after});
   await p.mouse.down({button:'right'});await p.waitForSelector('#sxRet.aim');
   const aim=await read();check('single-sight',aim.aim&&aim.cursor==='none',aim);
   await p.mouse.down({button:'left'});await p.mouse.up({button:'right'});await p.mouse.up({button:'left'});
   await p.waitForSelector('#sxRet',{state:'hidden'});
   const shot=await read();check('fire-release',shot.ammo===before.ammo-1&&!shot.aim,shot)
  }else{
   await p.evaluate(()=>document.exitPointerLock());await menu('browser-release');
   await p.keyboard.press('m');await play('reclaim')
  }
  await p.keyboard.press('Escape');await menu('escape');
  await p.keyboard.press('m');await play('resume');
  await p.mouse.move(535,320);await p.mouse.down({button:'right'});await p.waitForSelector('#sxRet.aim');
  // Deliver blur directly. Headless tabs can all report hasFocus() at once.
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await menu('synthetic-window-blur');
  await p.mouse.up({button:'right'});await p.keyboard.press('m');await play('resume-after-blur');
  await p.waitForSelector('#sxRet',{state:'hidden'});
  const final=await read();check('aim-cleared',!final.aim,final)
 }catch(err){report.errors.push([mode,err.message]);report.failures.push(mode+'/exception')}
 finally{await context.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 report.chrome=browser.version();
 try{for(const mode of ['native','absent','denied','late','touch'])await run(browser,mode)}
 finally{await browser.close()}
 if(hash(fs.readFileSync(file))!==report.sha256)report.failures.push('page-changed-during-run');
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,JSON.stringify(report,null,1)+'\n');
 console.log(out,report.sha256,report.checks.length,report.failures,report.errors);
 if(report.errors.length||report.failures.length)process.exitCode=1
})().catch(err=>{console.error(err);process.exitCode=2})
