const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core'),crypto=require('crypto');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||'../reports');
 const errors=[],cases=[];
 try{
  for(let mobile of [false,true]){
   const p=await browser.newPage(mobile?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   await p.goto(pathToFileURL(file).href);
   const fr=p.frameLocator('#game');
   const choose=i=>fr.locator('nav.comparison button').nth(i);
   const hit=async el=>{if(!mobile)return el.click({timeout:6000});await el.scrollIntoViewIfNeeded();let b=await el.boundingBox();await p.touchscreen.tap(b.x+b.width*.5,b.y+b.height*.5)};
   for(let index of [0,1,0]){
    await fr.locator('nav button[aria-pressed=true]').filter({hasText:index?'原版':'新版'}).waitFor({timeout:10000});
    const resume=await fr.locator('[data-page="load"]').count();
    const expected=c=>{if(!c)errors.push(['check',index,mobile,c])};
    expected(!!resume===(cases.length%3===2));
    const key=mobile?'touch':'desktop';
    if(cases.length%3===0)await p.screenshot({path:path.join(out,key+'-menu.jpg')});
    await hit(fr.locator(resume?'[data-page=load]':'[data-page=new]'));
    await fr.locator('#sxTime:visible').waitFor({timeout:5000});
    if(mobile)await hit(fr.locator('[data-act=KeyC]'));else await p.keyboard.press('c');
    await p.waitForTimeout(510);
    expected((await fr.locator('#sxState').innerText()).includes(resume?'站立':'蹲'));
    if(!index){
     if(mobile)await hit(fr.locator('[data-act=KeyE]'));else await p.keyboard.press('e');
     await p.waitForTimeout(350);expected((await fr.locator('#sxListen').innerText()).includes('细看'));
    }
    if(mobile)await hit(fr.locator('#sxBook'));else await p.keyboard.press('m');
    await fr.locator('[data-page=back]').waitFor({timeout:5000});
    cases.push({mobile,index,resume,elapsed:await fr.locator('#sxTime').textContent()});
    if(cases.length%3)await hit(choose(1-index));
   }
   await p.close()
  }
 }finally{
  await browser.close();
  fs.writeFileSync(path.join(out,'switch.json'),JSON.stringify({sha:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),cases,errors},null,1));console.log({cases,errors});
  if(errors.length)process.exitCode=1
 }
})().catch(e=>{console.error(e);process.exitCode=1})