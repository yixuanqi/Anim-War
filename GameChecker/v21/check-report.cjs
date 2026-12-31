'use strict';
const {open}=require('../v2/core/harness.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
async function run(){
 const b=await open();
 try{
  for(const width of [1366,390]){
   const c=await b.newContext({viewport:{width,height:880},serviceWorkers:'block',acceptDownloads:false});
   try{
    const p=await c.newPage(),errs=[];
    p.on('pageerror',e=>errs.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errs.push(r.url())});
    p.setDefaultTimeout(6000);
    await p.goto(pathToFileURL(path.join(__dirname,'GameChecker-2.1.html')).href);
    assert.deepEqual(errs,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await p.locator('#cases tr').count(),16);
    if(process.env.GC21_PREVIEW)await p.screenshot({path:path.join(process.env.GC21_PREVIEW,'gc21-'+width+'.png')});
    await p.click('#ab summary');await p.selectOption('#filter','loss');assert.equal(await p.locator('#cases tr').count(),5);
    await p.selectOption('#filter','all');assert.equal(await p.locator('#cases tr').count(),320);
    await p.selectOption('#kind','motion');assert.equal(await p.locator('#cases tr').count(),80);
    assert.equal(await p.locator('#cards button').count(),32);
    await p.click('#shot');await p.locator('#large').evaluate(n=>n.decode());await p.keyboard.press('Escape');
    await p.locator('#groups button').last().click();assert.equal(await p.locator('#cards button').count(),28);
    await p.click('#next');await p.click('#prev');assert.match(await p.innerText('#rtitle'),/X11/);
    await p.locator('#offsets button').last().click();assert.match(await p.innerText('#distance'),/3.65/);
    for(const k of [0,1]){
     await p.locator('#actors button').nth(k).click();await p.waitForFunction(()=>movie.videoWidth===960&&movie.readyState>=2);
     await p.click('#jump');await p.waitForFunction(()=>!movie.paused&&movie.currentTime>5);await p.click('#hold');
     await p.click('#frame');await p.waitForFunction(()=>movie.paused&&!movie.seeking);
     assert.match(await p.innerText('#stamp'),/朝向/)
    }
    assert.equal(await p.locator('#support option').count(),14);await p.selectOption('#support','0');
    assert.equal(await p.locator('#sea option').count(),32);await p.selectOption('#sea','5');
    if(width>1000)await p.evaluate(async()=>{
     for(const src of [...d.panel.rows,...d.additional.rows,...d.static,...d.board].map(x=>x.image).concat(d.external.flatMap(x=>x.images))){
      const i=new Image();i.src=src;await i.decode();if(!i.naturalWidth)throw Error('picture')
     }
    });
    assert.deepEqual(errs,[]);console.log('PASS offline report',width)
   }finally{await c.close()}
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
