const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const file=path.resolve('dist/Anim-War-M6-AB.html'),out=process.argv[2]||'evidence/ui';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const errors=[],checks=[];
 function check(name,ok,value){checks.push({name,ok:!!ok,value});if(!ok)console.log(name,value)}
 async function run(touch){
  const page=await b.newPage(touch?{isMobile:true,hasTouch:true,viewport:{width:844,height:390}}:{viewport:{width:1280,height:720}});
  const capture=f=>page.screenshot({path:out+'/'+(touch?'touch-':'')+f+'.jpg',quality:88});
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.stack)});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('online '+r.url())});
  const click=sel=>page.locator(sel)[touch?'tap':'click']({timeout:3500});
  const state=()=>page.evaluate(()=>document.querySelector('#game').contentWindow.deck.state());
  const press=key=>page.keyboard.press(key);
  const wait=ms=>page.waitForTimeout(ms);
  const loaded=i=>page.waitForFunction(i=>document.querySelector('#game')?.contentWindow.deck?.edition===i,i,{timeout:5500});
  await page.goto(pathToFileURL(file).href);await page.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:9000});
  await capture('menu');await loaded('B');check('default B',await page.locator('#b').getAttribute('aria-pressed')==='true');
  await click('#a');await loaded('A');await capture('old');
  if(!touch){
   for(let i=0;i<6;i++){
    await click('[data-lens="'+i+'"]');await wait(90);await capture('A'+i);
    await press('j');await loaded('B');await wait(90);await capture('B'+i);await press('j');await loaded('A')
   }
   await click('#test');await page.waitForSelector('#desc table',{timeout:24000});const dims=await page.evaluate(()=>Array.from(document.querySelectorAll('iframe'),f=>{let c=f.contentDocument.querySelector('#field');return [c.width,c.height]}));check('same real size both buffers',dims.length===2&&dims.every(d=>d[0]===dims[0][0]&&d[1]===dims[0][1]&&d[0]>600&&d[1]>300),dims);check('live bench',await page.locator('tbody tr').count()===2);await capture('bench');await click('#close');
  }
  await click('#b');await loaded('B');await click('#tour');await wait(130);await capture('entry');
  check('closed first',(await state())[10]===0,await state());
  if(!touch){
   await press('f');await wait(250);await press('j');await wait(50);
   check('busy refusal',await page.locator('#b').getAttribute('aria-pressed')==='true'&&await page.locator('#toast').isVisible(),await state());
   await wait(1090);check('opened',(await state())[10]===1,await state());
   await press('w');await page.keyboard.down('w');await wait(2080);await page.keyboard.up('w');await wait(120);await capture('walk');
   check('walk through gate',(await state())[5]<.62,await state());
   await press('f');await wait(885);await press('f');await wait(2070);check('actual search',(await state())[6]===2,await state());
   await press('2');await wait(150);check('work site',Math.abs((await state())[4]-2.62)<.01,await state());
   await press('3');await wait(150);check('blue door still there',(await state())[4]===-9.4);
   await press('4');await wait(150);check('water tower',(await state())[4]===7.1,await state());
   for(let j=0;j<3;j++){await press('j');await loaded('A');await press('j');await loaded('B')}
   check('repeat swap preserves loot and position',(await state())[6]===2&&(await state())[4]===7.1,await state());
   await press('j');await loaded('A');await press('5');await wait(70);await page.keyboard.down('w');await wait(500);await page.keyboard.up('w');await wait(150);await press('j');await wait(90);
   check('cannot switch into chest',await page.locator('#a').getAttribute('aria-pressed')==='true'&&await page.locator('#toast').isVisible(),await state());
   await press('1');await wait(100);await press('j');await loaded('B')
  }
  await click('#home');check('tour writes nothing',await page.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith('yard.'))));
  await click('#normal');await wait(110);await capture('normal');
  check('new start',(await state())[0]==='normal'&&(await state())[5]===34,await state());
  if(!touch){
   const before=await state();await press('j');await loaded('A');const after=await state();
   check('unchanged position/time',before[4]===after[4]&&before[5]===after[5]&&Math.abs(after[3]-before[3])<15,after);
   await press('j');await loaded('B');
   await press('2');await wait(80);check('no jumps in mission',(await state())[4]===6.42);
   await press('m')
  }else {const r=await page.frameLocator('#game').locator('#sxBook').boundingBox();await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)}
  await wait(120);check('pause',(await state())[1]==='pause',await state());
  await click('#home');await wait(120);check('B save',await page.locator('#resume').isVisible());
  await click('#a');await loaded('A');check('A separate',!await page.locator('#resume').isVisible());
  await click('#b');await loaded('B');await click('#resume');await wait(120);check('restore B',(await state())[0]==='normal',await state());
  if(!touch){
   await press('z');await wait(900);await page.keyboard.down('w');await wait(4600);await page.keyboard.up('w');await press('Space');await wait(730);await page.waitForFunction(()=>document.querySelector('#game').contentWindow.deck.blocked().includes('敌人'),null,{timeout:3000});await press('j');await wait(120);
   check('hazard refusal',await page.locator('#b').getAttribute('aria-pressed')==='true'&&await page.locator('#toast').isVisible(),await state())
  }
  await page.close()
 }
 try{await run(false);await run(true)}catch(e){errors.push(String(e));console.log(e.message)}
 finally{
  await b.close();const bad=checks.filter(c=>!c.ok);console.log(checks.length,bad.length,errors.length);fs.writeFileSync(out+'/results.json',JSON.stringify({sha:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors,checks},null,1));if(errors.length||bad.length)process.exitCode=1
 }
})()