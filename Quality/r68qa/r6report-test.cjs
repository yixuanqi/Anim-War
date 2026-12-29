'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs'),{fileSha}=require('../../GameChecker/core/model.cjs');
const {folder}=require('./r6.cjs');
async function main(){
 const dir=folder(process.argv[2]);fs.mkdirSync(dir);
 const file=path.resolve(__dirname,process.argv[3]==='round2'?'../R6.8-round2.html':'../R6.8-report.html');
 const {env,chromium}=environment();
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
 const marks={sha:fileSha(file),views:[],errors:[]};
 try{
  for(const [width,height] of [[1440,1040],[390,844]]){
   const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
   const page=await ctx.newPage();
   page.setDefaultTimeout(6000);page.on('pageerror',e=>marks.errors.push(e.stack));
   await page.goto(pathToFileURL(file).href);
   const snap=tag=>page.screenshot({path:path.join(dir,width+'-'+tag+'.jpg'),quality:88});
   await page.locator('#frameA img').waitFor();await snap('top');
   await page.locator('#narrow').click();await page.locator('#next').click();
   assert.match(await page.locator('#readout').innerText(),/#75/);
   await page.locator('#trajectory').evaluate(e=>e.scrollIntoView());await snap('trace');
   const cases=await page.locator('#pick option').count();
   for(let k=0;k<cases;k++){
    await page.selectOption('#pick',String(k));await page.locator('#fail').click();
    if(width>600)await page.locator('#spike').click();
    await page.evaluate(async()=>{for(const img of document.querySelectorAll('.pair figure:not([hidden]) img'))await img.decode()})
   }
   const links=page.locator('#warnings button');
   const alerts=await links.count();
   assert.ok(alerts>0);
   await page.locator('#warningTitle').click();
   for(const k of [0,Math.floor(alerts/2),alerts-1]){
    await links.nth(k).click();
    await page.evaluate(async()=>{for(const img of document.querySelectorAll('.pair figure:not([hidden]) img'))await img.decode()})
   }
   const params=await page.locator('#mode option').count();
   for(let k=0;k<params;k++){
    await page.selectOption('#mode',String(k));
    await page.evaluate(async()=>{for(const img of document.querySelectorAll('#pair img'))await img.decode()})
   }
   const clips=await page.locator('#filmbar button').count(),dur=[];
   for(let k=0;k<clips;k++){
    await page.locator('#filmbar button').nth(k).click();
    await page.waitForFunction(()=>document.querySelector('video').readyState>=1);
    const [s,idle]=await page.locator('video').evaluate(v=>[v.duration,v.paused]);assert.ok(s>1&&idle);dur.push(s)
   }
   const live=await page.locator('#livePick option').count();
   if(live){
    await page.locator('#live').evaluate(el=>el.scrollIntoView());
    await snap('live');
    for(let k=0;k<live;k++){
     await page.selectOption('#livePick',String(k));
     const now=()=>page.locator('#liveLine').innerText();
     const selected=await now();
     const label=await page.locator('#livePick option:checked').innerText();
     const firstCell=await page.locator('#liveTable td').first().innerText();
     assert.ok(label.includes('· '+firstCell+' ms'));
     await page.locator('#liveNext').click();
     assert.notEqual(await now(),selected);
     await page.locator('#liveReset').click();
     assert.equal(await now(),selected)
    }
   }
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   marks.views.push({width,height,cases,params,dur,overflow,alerts,live});
   assert.ok(overflow<=1);
   await ctx.close()
  }
  assert.deepEqual(marks.errors,[])
 }finally{
  await browser.close();fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify(marks,null,2));console.log(marks)
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
