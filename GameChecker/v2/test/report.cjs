'use strict';
// Exercises the offline artifact through the shared headless input policy only.
const {open}=require('../core/harness.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
async function main(){
 const b=await open();
 try{
  for(const width of [1366,390]){
   const c=await b.newContext({viewport:{width,height:900},serviceWorkers:'block',acceptDownloads:false});
   try{
    const page=await c.newPage(),errors=[],external=[];
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
    const html=path.resolve(__dirname,'../GameChecker-2.0.html');
    await page.goto(pathToFileURL(html).href);
    assert.deepEqual(errors,[]);
    assert.equal(await page.locator('#rows tr').count(),23);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if(process.env.GC2_PREVIEW_DIR)await page.screenshot({path:path.join(process.env.GC2_PREVIEW_DIR,'checker-'+width+'.png')});
    await page.selectOption('#vfilter','FN');await page.selectOption('#kfilter','encounter');assert.equal(await page.locator('#rows tr').count(),9);
    await page.selectOption('#vfilter','FP');assert.ok((await page.locator('#tally').innerText()).startsWith('0 /'));
    await page.selectOption('#vfilter','');await page.selectOption('#kfilter','');assert.equal(await page.locator('#rows tr').count(),144);
    await page.locator('#topics button').nth(3).click();await page.locator('#frames button').last().click();await page.locator('#casePhoto').evaluate(im=>im.decode());
    await page.click('#casePhoto');await page.locator('#fullPhoto').evaluate(im=>im.decode());await page.keyboard.press('Escape');assert.equal(await page.locator('#zoom').isVisible(),false);
    await page.click('#next');assert.equal(await page.locator('#reviews button').count(),24);
    await page.locator('#groups button').first().click();await page.click('#prev');assert.equal(await page.locator('#reviews button').count(),20);
    assert.ok((await page.locator('#reviewTitle').innerText()).startsWith('P20'));
    await page.click('#extra summary');await page.click('#prevRoute');assert.equal(await page.locator('#archive option').count(),71);
    await page.locator('#archivePhoto').evaluate(im=>im.decode());
    await page.click('#play');
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('video')).every(v=>v.currentTime>.1&&v.videoWidth===832));
    await page.click('#pause');await page.click('#advance');
    assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('video')).length===2&&players.every(v=>v.paused&&v.duration>8)),true);
    if(width>1000)await page.evaluate(async()=>{
     for(const im of [...cases.flatMap(c=>c[5]),...panels.flat().map(r=>r.image),...routes.map(r=>r.image)]){
      const x=new Image();x.src=im;await x.decode();if(!x.naturalWidth)throw Error('invalid image')
     }
    });
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log(width,'px offline report PASS')
   }finally{await c.close()}
  }
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
