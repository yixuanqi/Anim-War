'use strict';
// Play the exact file. Read back only the temporary context's own saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {environment}=require('../../GameChecker/core/run.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {chromium,env}=environment();
Object.assign(process.env,env);
const root=path.resolve(__dirname,'../..');
const file=path.join(root,'D24R71/dist/river.html'),hash=fileSha(file);
assert.equal(hash,require(path.join(root,'D24R71/build.json')).hash);
const id='R71-'+hash.slice(0,8)+'-play-'+Date.now();
const dir=path.join(root,'Quality/evidence',id);
fs.mkdirSync(dir);console.log(id);
const out={id,hash,driver:fileSha(__filename),checks:[],errors:[],slots:{}};
const check=(name,ok)=>out.checks.push({name,ok:!!ok});
async function run(){
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:720},serviceWorkers:'block'});
  const page=await ctx.newPage();
  page.on('pageerror',e=>out.errors.push(e.message));
  const wait=n=>page.clock.runFor(n);
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  const capture=async name=>page.screenshot({path:path.join(dir,name+'.jpg'),quality:92});
  async function click(selector){
   const b=await page.locator(selector).first().boundingBox({timeout:5000});
   assert.ok(b&&b.y>=0&&b.height>0&&b.y+b.height<=720,selector);
   await page.mouse.click(b.x+b.width/2,b.y+b.height/2);await wait(240)
  }
  const checkpoint=async key=>page.evaluate(id=>{
   const k='animwar.shuangxi.d24.r71.banks.'+id+'.D',n=localStorage.getItem(k);
   const d=JSON.parse(localStorage.getItem(k+'.'+n));
   if(!d)return null;
   return {run:d.run24,tick:d.tick,x:d.player.x,z:d.player.z,hp:d.player.hp,roster:d.units.length,
    watch:d.camp7.watch,order:d.column71.phase}
  },key);
  await page.goto(pathToFileURL(file).href);await wait(240);
  const old='animwar.shuangxi.d24.r69.banks.chapter.D';
  await page.evaluate(k=>localStorage.setItem(k,'legacy'),old);
  await capture('title');
  check('menu has four independent starts',await page.locator('.shoreMenu a').count()===4);
  await click('[data-page=new]');await page.keyboard.press('z');await wait(800);
  await page.keyboard.down('w');await wait(900);await page.keyboard.up('w');
  await page.mouse.down({button:'right'});await wait(350);await capture('aim');await page.mouse.up({button:'right'});
  await wait(160);await page.keyboard.press('m');await wait(176);
  const a=out.slots.chapter=await checkpoint('chapter');
  check('normal chapter leaves ditch and records 18 identities',a&&a.roster===18&&a.z<33&&a.hp===52);
  // Click the actual menu, including its hash reload, instead of preloading a fixture.
  const box=await page.locator('a[href="#forest"]').boundingBox({timeout:3500});
  await Promise.all([page.waitForEvent('load',{timeout:8000}),page.mouse.click(box.x+6,box.y+5)]);
  await wait(320);await capture('forest-menu');
  check('forest start selected',page.url().endsWith('#forest')&&(await page.locator('#sxPage h2').innerText()).includes('南坡'));
  await click('[data-page=new]');await wait(180);await capture('trail');
  await page.keyboard.down('w');await wait(1600);await page.keyboard.up('w');await wait(100);
  await page.keyboard.press('m');await wait(180);
  const b=out.slots.forest=await checkpoint('forest');
  check('forest forward movement and separate save',a&&b&&a.run!==b.run&&b.x<-31.7&&b.z>49&&b.roster===18);
  await page.reload();await wait(288);await click('[data-page=load]');await wait(228);
  await capture('restored');await page.keyboard.press('m');await wait(250);
  const c=out.slots.again=await checkpoint('forest');
  check('forest save returns to position and resumes clock',b&&c&&b.run===c.run&&c.tick>b.tick&&Math.hypot(c.x-b.x,c.z-b.z)<.04);
  check('normal and older chapter keys untouched',await page.evaluate(k=>localStorage.getItem(k)==='legacy',old)&&JSON.stringify(await checkpoint('chapter'))===JSON.stringify(a));
  for(const [width,height] of [[360,740],[740,360]]){
   await page.setViewportSize({width,height});await page.goto(pathToFileURL(file).href);await page.reload();await wait(300);
   await capture('menu-'+width);
   check('forest menu accessible '+width,await page.evaluate(()=>{const r=document.querySelector('a[href="#forest"]').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.width>0}))
  }
  await ctx.close()
 }finally{await browser.close()}
}
run().catch(e=>out.errors.push(e.stack)).finally(()=>{
 check('unchanged',fileSha(file)===hash);
 console.log(out);fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(out,null,2));
 if(out.errors.length||out.checks.some(c=>!c.ok))process.exitCode=1
})
