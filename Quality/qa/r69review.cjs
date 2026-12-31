'use strict';
// Exercise the delivered A/B shell without inserting test code into either page.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,env}=require('../../GameChecker/core/run.cjs').environment();
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),id=process.argv[2];
assert.match(id,/^R69-[\w-]+$/);
const out=path.join(root,'Quality/evidence',id),entry=path.join(root,'D24R69/dist/compare.html');
fs.mkdirSync(out);
const data={source:fileSha(entry),build:require('../../D24R69/build.json'),errors:[],states:[]};
assert.equal(data.source,data.build.compare);
assert.equal(data.build.baseline,fileSha(path.join(root,'D24R68/dist/river.html')));
assert.equal(data.build.hash,fileSha(path.join(root,'D24R69/dist/river.html')));
async function inspect(){
 const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1440,height:945},serviceWorkers:'block'});
  const p=await ctx.newPage();
  p.on('pageerror',e=>data.errors.push(e.message));
  p.on('request',r=>{if(r.url().startsWith('http'))data.errors.push(r.url().slice(0,90))});
  p.setDefaultTimeout(8000);
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await p.goto(pathToFileURL(entry).href);
  const wait=ms=>p.clock.runFor(ms),key=k=>p.keyboard.press(k);
  const click=async q=>{const b=await p.locator(q).boundingBox();assert.ok(b,q);await p.mouse.click(b.x+b.width/2,b.y+b.height/2)};
  const ready=async v=>{
   for(let n=0;n<150;n++){
    if(await p.evaluate(v=>document.querySelector('#mode').textContent===v&&!document.querySelector('#swap').disabled&&!!document.querySelector('iframe')?.collect,v==='B'?'B · R6.9':'A · R6.8'))return;
    await wait(32)
   }
   throw Error(await p.locator('body').innerText());
  };
  const snap=async name=>{await p.screenshot({type:'jpeg',quality:91,path:path.join(out,name+'.jpg')})};
  const state=async title=>{
   const s=await p.evaluate(()=>{
    const d=JSON.parse(document.querySelector('iframe').collect().snapshot).state;
    const {x,z,view,hp,ammo}=d.player;
    return {tick:d.tick,run:d.run24,x,z,view,hp,ammo,guard:d.units[0].hp,fallenAt:d.units[0].fallenAt,looted:d.units[0].looted}
   });
   console.log(title,s.tick,s.ammo,s.guard);data.states.push({title,...s});return s
  };
  await wait(96);await snap('menu');
  for(const scene of ['grove','guard','yard','window','board']){
   await click('[data-scene='+scene+']');await click('#play');await ready('B');
   const first=await state(scene+'-B');await snap(scene+'-B');
   await key('j');await ready('A');assert.deepEqual(await state(scene+'-A'),first);await snap(scene+'-A');
   await click('#swap');await ready('B');assert.deepEqual(await state(scene+'-B2'),first);
   if(scene==='guard'){
    await p.mouse.click(660,500);await wait(304);await p.mouse.down({button:'right'});await wait(384);
    await key('Space');await wait(544);await key('Space');await wait(320);await snap('down');await wait(1008);
    const dead=await state('drop');await snap('drop');assert.equal(dead.ammo,2);assert.equal(dead.guard,0);
    await p.mouse.up({button:'right'});await wait(256);await key('m');const pause=await state('pause');
    await key('j');await ready('A');assert.deepEqual(await state('dropped-A'),pause);await snap('dropped-A');
    await key('j');await ready('B');assert.deepEqual(await state('dropped-B'),pause);await snap('dropped-B')
   }
   await click('#exit')
  }
  await click('[data-scene=story]');await click('#play');await ready('B');
  const frame=p.frames().at(-1);assert.ok(await frame.locator('[data-page=new]').isVisible());
  await snap('chapter');assert.deepEqual(data.errors,[]);
  await ctx.close()
 }finally{await browser.close()}
}
withWorkspace(path.join(root,'GameChecker'),path.join(root,'.m9-work'),inspect,{isolateTemp:true})
 .catch(e=>{data.errors.push(e.message);console.error(e.stack);process.exitCode=1})
 .finally(()=>fs.writeFileSync(path.join(out,'review.json'),JSON.stringify(data,null,2)));
