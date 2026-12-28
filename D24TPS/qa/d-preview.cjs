// Unmodified offline page. Use the visible controls, clock and rendered HUD.
const fs=require('node:fs'),path=require('node:path'),url=require('node:url'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const file=path.resolve('dist/bridge.html'),href=url.pathToFileURL(file).href,dir='evidence/bridge/preview';
 fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const shots=[],checks=[],errors=[],external=[];
 const check=(name,ok)=>{checks.push([name,!!ok]);if(!ok)errors.push(name)};
 try{
  for(const touch of [false,true]){
   const p=await b.newPage({hasTouch:touch,viewport:touch?{width:844,height:390}:{width:760,height:480}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
   const date=new Date('2026-12-28T08:00:00Z');
   await p.clock.install({time:date});await p.clock.pauseAt(new Date(+date+60000));
   async function advance(ms){while(ms>0){let n=Math.min(150,ms);await p.clock.fastForward(n);ms-=n}}
   const tap=async sel=>{
    const el=p.locator(sel).first();await el.scrollIntoViewIfNeeded({timeout:4500});
    const r=await el.boundingBox();
    if(touch)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    else await p.mouse.click(r.x+r.width/2,r.y+r.height/2);
    await advance(90)
   };
   async function snap(name){
    const f=(touch?'touch-':'')+name;
    await p.screenshot({path:dir+'/'+f+'.jpg',quality:89,timeout:8000});
    const hud=await p.locator('#sxHud').innerText();shots.push([f,hud]);return hud
   }
   await p.goto(href);await advance(200);await snap('menu');
   await tap('[data-sample=view]');check('shore'+touch,(await snap('shore')).includes('19:06'));
   await advance(6200);check('warning'+touch,(await snap('warning')).includes('桥'));
   await advance(4600);check('broken'+touch,(await snap('splash')).includes('木梁'));
   if(touch)await tap('#sxBook');else{await p.keyboard.press('m');await advance(90)}await tap('[data-sample=on]');
   check('on'+touch,(await snap('on')).includes('19:07'));
   if(touch)await tap('[data-act=KeyT]');else await p.keyboard.press('t');
   await advance(460);
   check('wake'+touch,(await snap('wake')).includes('桥板'));
   await advance(6300);check('hold'+touch,(await snap('held')).includes('沿桥'));
   if(!touch){
    await p.keyboard.down('s');await advance(11500);await p.keyboard.up('s');
    check('retreated',(await snap('retreat')).includes('木梁'))
   }
   if(touch)await tap('#sxBook');else{await p.keyboard.press('m');await advance(90)}await tap('[data-sample=fight]');await advance(2500);
   check('fight'+touch,(await snap('fight')).includes('18:30'));
   if(touch)await tap('#sxBook');else{await p.keyboard.press('m');await advance(90)}
   const keys=await p.evaluate(()=>Object.keys(localStorage));
   check('separate saves'+touch,keys.length&&keys.every(k=>k.includes('.d24.tps.preview.')));
   await p.close()
  }
 }catch(e){errors.push(e.message)}
 finally{
  check('offline',external.length===0);
  const sha256=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  fs.writeFileSync(dir+'/report.json',JSON.stringify({sha256,checks,errors,external,shots},null,1));
  console.log(sha256,checks.length,errors);await b.close();if(errors.length)process.exitCode=1
 }
})()
