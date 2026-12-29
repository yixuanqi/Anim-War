'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,slug}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker'),entry=path.resolve(__dirname,'../dist/compare.html');
const out=path.join(__dirname,slug(process.argv[2]));
const {env,chromium}=environment(),errors=[];
requireSpace(home);
fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:1220,height:726}});
  const p=await ctx.newPage();
  const report={digest:fileSha(entry),driver:fileSha(__filename),browser:browser.version(),errors};
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const snap=key=>p.screenshot({path:path.join(out,key+'.jpg'),quality:85});
  const click=id=>p.locator(id).click({timeout:4500});
  const ready=async v=>{
   await p.waitForFunction(v=>document.querySelector('#mode').textContent.endsWith(v)&&!document.querySelector('#swap').disabled&&document.querySelector('iframe')?.collect,v,{timeout:10000});
  };
  const snapshot=()=>p.evaluate(()=>JSON.parse(document.querySelector('iframe').collect().snapshot).state);
  const si=async v=>{
   let d=await snapshot();console.log(v,d.tick,d.player.x,d.player.z,d.player.ammo);
   return {tick:d.tick,run:d.run24,x:d.player.x,z:d.player.z,time:d.time,hp:d.player.hp,ammo:d.player.ammo,seed:d.seed,river:d.river,bag:d.bag,units:d.units.map(u=>[u.id,u.x,u.z,u.mode])}
  };
  const key=k=>p.keyboard.press(k);
  await p.addInitScript(()=>{
   window.abLog=[];
   for(const k of ['getItem','setItem','removeItem','clear']){
    const f=Storage.prototype[k];
    Storage.prototype[k]=function(...a){window.top.abLog.push([k,a[0]]);return f.apply(this,a)}
   }
  });
  await p.goto(pathToFileURL(entry).href);
  await snap('home');
  await click('#play');await ready('R');
  const game=p.frameLocator('iframe');
  await game.locator('[data-page=new]').click();
  await p.keyboard.down('w');await p.waitForTimeout(600);await p.keyboard.up('w');
  await key('m');
  const before=await si('R');assert.ok(before.tick>0);assert.ok(before.z!==34);
  await key('j');await ready('W');let after=await si('W');assert.deepEqual(after,before);
  await snap('switch-W');
  await click('#swap');await ready('R');assert.deepEqual(await si('R'),before);
  await snap('switch-R');
  report.sameRun={before,after};
  await p.mouse.click(600,390);await p.waitForTimeout(200);
  assert.equal((await si('mouse capture')).ammo,4);
  await p.mouse.down({button:'right'});await p.waitForTimeout(550);await p.mouse.click(600,390);await p.mouse.up({button:'right'});
  await p.waitForTimeout(350);
  const shot=await si('fired');assert.equal(shot.ammo,3);report.shot=shot;
  report.pointer=await p.evaluate(()=>!!document.querySelector('iframe').contentDocument.pointerLockElement);
  await key('j');await ready('W');
  const live=await si('live');assert.ok(live.tick>=shot.tick);
  assert.equal(live.run,shot.run);assert.equal(live.ammo,shot.ammo);
  assert.equal(await p.evaluate(()=>document.querySelector('iframe').contentDocument.pointerLockElement),null);
  await key('j');await ready('R');
  assert.deepEqual(await si('live back'),live);report.live=live;
  await key('m');await p.waitForTimeout(120);
  await click('#exit');
  for(const scene of ['desk','yard','board']){
   await click('[data-scene='+scene+']');await click('#old');await ready('W');
   let W=await si('W');await snap(scene+'-W');
   await click('#swap');await ready('R');let R=await si('R');await snap(scene+'-R');
   assert.deepEqual(R,W);report[scene]=R;
   if(scene==='board'){
    await click('#demo');
    await p.waitForFunction(()=>document.querySelector('#info').textContent.includes('55 / 55'),null,{timeout:15000});
    await snap('replay-R');await key('j');await ready('W');
    assert.equal(await p.evaluate(()=>document.querySelector('iframe').collect().replay),55);
    await snap('replay-W');
   }
   await click('#exit')
  }
  await p.setViewportSize({width:320,height:640});await snap('mobile');
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  report.storage=await p.evaluate(()=>abLog);assert.ok(report.storage.length);
  assert.ok(report.storage.every(([k,v])=>v?.startsWith('animwar.shuangxi.d24.qr5.')),JSON.stringify(report.storage.slice(0,15)));
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));
  console.log(report.digest,report.storage.length,'storage calls isolated');
  await ctx.close()
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=1})
