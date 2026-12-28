// Actual file: URLs. No instrumentation in the page, actor or camera.
const fs=require('fs'),path=require('path'),url=require('url'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const file=path.resolve(process.argv[2]||'dist/river.html'),href=url.pathToFileURL(file).href,dir='evidence/banks/';
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const checks=[],errors=[],external=[];
 const ck=(name,v)=>{checks.push([name,!!v]);if(!v)errors.push(name)};
 try{
  for(const touch of [false,true]){
   const p=await b.newPage({hasTouch:touch,viewport:touch?{width:844,height:390}:{width:1366,height:768}});
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
   await p.goto(href);
   const menu=p.locator('.shoreMenu'),hold=p.locator('#sxPage'),tap=async loc=>{await loc.waitFor({state:'visible',timeout:5200});await loc.scrollIntoViewIfNeeded();const rect=await loc.boundingBox();const x=rect.x+rect.width*.5,y=rect.y+rect.height*.5;touch?await p.touchscreen.tap(x,y):await p.mouse.click(x,y)};
   await menu.waitFor({timeout:5500});ck('title'+touch,(await menu.innerText()).includes('断渠出发'));
   const goto=async id=>{
    await tap(p.locator('.shoreMenu a[href="#'+id+'"]'));
    await p.waitForFunction(id=>document.querySelector('.shoreMenu .chosen')?.textContent===id,id==='chapter'?'断渠出发':id==='shore'?'仅走两岸':'断桥试走',{timeout:5000});
    ck('mode '+id+touch,p.url().endsWith('#'+id));
   };
   for(const id of ['shore','ford','chapter']){
    await goto(id);await tap(p.locator('button[data-page="new"]'));
    await p.waitForTimeout(270);
    ck('spawn '+id+touch,(await p.locator('#sxTime').innerText()).includes(id==='chapter'?'断渠':'旧渡口'));
    if(touch){
     await tap(p.locator('[data-act=KeyZ]'));await p.waitForTimeout(730);
     ck('touch stance '+id,(await p.locator('#sxState b').innerText()).includes(id==='chapter'?'站立':'静伏'));
     if(id==='shore')await p.screenshot({path:dir+'touch.jpg',quality:87})
    }else{
     await p.keyboard.down('w');await p.waitForTimeout(430);await p.keyboard.up('w')
    }
    if(!touch&&id==='ford')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    else if(!touch)await p.keyboard.press('m');else await tap(p.locator('#sxBook'));
    await hold.waitFor({timeout:3400});ck('pause '+id+touch,await p.locator('[data-page=back]').isVisible());
    if(id==='shore'){
     await tap(p.locator('[data-page=mute]'));ck('mute '+touch,(await p.locator('[data-page=mute]').innerText()).includes('打开声音'));
     await tap(p.locator('[data-page=mute]'))
    }
   }
   const keys=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('.d24.tps.')));
   ck('save keys '+touch,['chapter','shore','ford'].every(id=>keys.some(k=>k.includes('banks.'+id+'.'))));
   await p.reload();await menu.waitFor({timeout:5300});ck('continue '+touch,await p.locator('[data-page=load]').isVisible());
   await p.close()
  }
 }catch(err){errors.push(err.message)}
 finally{
  await b.close();ck('offline',external.length===0);
  const r={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),browser:b.version(),checks,errors,external};
  fs.writeFileSync(dir+'launch.json',JSON.stringify(r,null,1));console.log(checks.length,errors);if(errors.length)process.exitCode=1
 }
})()
