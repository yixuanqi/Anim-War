'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,slug}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker'),classic=process.argv[4]==='classic',entry=path.resolve(__dirname,classic?'../dist/classic.html':'../dist/compare.html');
const label=slug(process.argv[2]);
assert.match(label,/^R6-[\w-]+$/);
const out=path.join(root,'Quality/evidence',label);
const {env,chromium}=environment(),errors=[];
Object.assign(process.env,env);
const baseline=fileSha(path.join(root,classic?'D24R/dist/river.html':'D24R6/dist/river.html'));
const candidate=fileSha(path.join(root,'D24R68/dist/river.html'));
assert.equal(frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
assert.equal(baseline,classic?'9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe':'1d203ee1c013127ad042b0d89ab8ef0834b9924bd2f3e6f17e788ac653d106d8');
assert.notEqual(candidate,baseline);
assert.equal(process.argv[3],candidate,'Provide the expected B SHA-256');
requireSpace(home);
fs.mkdirSync(out);
const report={label,baseline,candidate,digest:fileSha(entry),driver:fileSha(__filename),errors};
fs.writeFileSync(path.join(out,'config.json'),JSON.stringify(report,null,2),{flag:'wx'});
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:1220,height:726}});
  const p=await ctx.newPage();
  report.browser=browser.version();
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const snap=key=>p.screenshot({path:path.join(out,key+'.jpg'),quality:85});
  const click=id=>p.locator(id).click({timeout:4500});
  const ready=async v=>{
   await p.waitForFunction(v=>document.querySelector('#mode').textContent.startsWith(v==='R6'?'B · R6.8':'A · R')&&!document.querySelector('#swap').disabled&&document.querySelector('iframe')?.collect,v,{timeout:10000});
  };
  const snapshot=()=>p.evaluate(()=>JSON.parse(document.querySelector('iframe').collect().snapshot).state);
  const si=async v=>{
   let d=await snapshot();console.log(v,d.tick,d.player.x,d.player.z,d.player.ammo);
   return {tick:d.tick,run:d.run24,x:d.player.x,z:d.player.z,yaw:d.player.yaw,view:d.player.view,pitch:d.player.pitch,
    stance:d.player.stance,time:d.time,hp:d.player.hp,ammo:d.player.ammo,seed:d.seed,river:d.river,bag:d.bag,
    units:d.units.map(u=>[u.id,u.x,u.z,u.mode,u.hp]),story:d.story}
  };
  const key=k=>p.keyboard.press(k);
  await p.addInitScript(()=>{
   if(top===window){
    window.abLog=[];
    window.sentinels=['tps.banks.chapter.D','tps.banks.chapter.D.0','qr5.R.story.banks.chapter.D',
      'r6.banks.chapter.D','r6.camera.v1','r68.banks.chapter.D','r68.camera.v1','qr6.R6.story.banks.chapter.D'].map(k=>'animwar.shuangxi.d24.'+k);
    for(const k of sentinels)localStorage.setItem(k,'sentinel');
    window.sentinelsUnchanged=Storage.prototype.getItem.bind(localStorage);
   }
   for(const k of ['getItem','setItem','removeItem','clear']){
    const f=Storage.prototype[k];
    Storage.prototype[k]=function(...a){window.top.abLog.push([k,a[0]]);return f.apply(this,a)}
   }
  });
  await p.goto(pathToFileURL(entry).href);
  await snap('home');
  await click('#play');await ready('R6');
  const game=p.frameLocator('iframe');
  await game.locator('[data-page=new]').click();
  await p.keyboard.down('w');await p.waitForTimeout(600);await p.keyboard.up('w');
  await key('m');
  const before=await si('R6');assert.ok(before.tick>0);assert.ok(before.z!==34);
  await key('j');await ready('R');let after=await si('R');assert.deepEqual(after,before);
  await snap('switch-R');
  await click('#swap');await ready('R6');assert.deepEqual(await si('R6'),before);
  await snap('switch-R6');
  report.sameRun={before,after};
  await p.mouse.click(600,390);await p.waitForTimeout(200);
  assert.equal((await si('mouse capture')).ammo,4);
  await p.mouse.down({button:'right'});await p.waitForTimeout(550);await p.mouse.click(600,390);await p.mouse.up({button:'right'});
  await p.waitForTimeout(350);
  const shot=await si('fired');assert.equal(shot.ammo,3);report.shot=shot;
  report.pointer=await p.evaluate(()=>!!document.querySelector('iframe').contentDocument.pointerLockElement);
  assert.ok(report.pointer);
  await key('j');await ready('R');
  const live=await si('live');assert.ok(live.tick>=shot.tick);
  assert.equal(live.run,shot.run);assert.equal(live.ammo,shot.ammo);
  assert.equal(await p.evaluate(()=>document.querySelector('iframe').contentDocument.pointerLockElement),null);
  await key('j');await ready('R6');
  assert.deepEqual(await si('live back'),live);report.live=live;
  await key('m');await p.waitForTimeout(120);
  await click('#exit');
  for(const scene of ['ditch','desk','yard','board','window']){
   await click('[data-scene='+scene+']');await click('#old');await ready('R');
   let A=await si('R');await snap(scene+'-R');
   await click('#swap');await ready('R6');let B=await si('R6');await snap(scene+'-R6');
   assert.deepEqual(B,A);report[scene]=B;
   assert.equal(await p.evaluate(()=>document.querySelector('iframe').contentDocument.pointerLockElement),null);
   if(scene==='board'){
    await click('#demo');
    await p.waitForFunction(()=>document.querySelector('#info').textContent.includes('55 / 55'),null,{timeout:15000});
    await snap('replay-R6');await key('j');await ready('R');
    assert.equal(await p.evaluate(()=>document.querySelector('iframe').collect().replay),55);
    await snap('replay-R');
   }
   if(scene==='window'){
    await key('f');
    await p.waitForFunction(()=>document.querySelector('iframe').collect().refuse?.includes('翻窗'),null,{timeout:2000});
    await key('j');await snap('window-in-flight');
    assert.match(await p.locator('#notice').textContent(),/翻窗/);
    await p.waitForFunction(()=>!!document.querySelector('iframe').collect().snapshot,null,{timeout:5000});
    const landing=await si('landed');assert.ok(landing.x>-22);
    await key('j');await ready('R');
    const landed=await si('landed-A');assert.equal(landed.x,landing.x);
    assert.equal(landed.view,landing.view);report.landing=landed;
   }
   await click('#exit')
  }
  await p.setViewportSize({width:320,height:640});await snap('mobile');
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  report.storage=await p.evaluate(()=>abLog);assert.ok(report.storage.length);
  assert.ok(report.storage.every(([k,v])=>/^animwar\.shuangxi\.d24\.qr68\.(R65|R6|R)\.(story|ditch|desk|yard|board|window)\./.test(v)),JSON.stringify(report.storage.slice(0,15)));
  assert.ok(report.storage.some(([k])=>k==='setItem'));
  report.sentinels=await p.evaluate(()=>sentinels.map(k=>[k,sentinelsUnchanged(k)]));
  assert.ok(report.sentinels.every(([,v])=>v==='sentinel'));
  assert.deepEqual(errors,[]);
  assert.equal(fileSha(entry),report.digest);assert.equal(candidate,fileSha(path.join(root,'D24R68/dist/river.html')));
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2),{flag:'wx'});
  const files=Object.fromEntries(fs.readdirSync(out).map(name=>[name,fileSha(path.join(out,name))]));
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({label,files},null,2),{flag:'wx'});
  console.log(report.digest,report.storage.length,'storage calls isolated');
  await ctx.close()
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);report.failure=e.stack;
 fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify(report,null,2),{flag:'wx'});process.exitCode=1})
