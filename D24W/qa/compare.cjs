// Smoke the packaged file through visible UI only, with isolated storage.
const fs=require('node:fs'),url=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const [file,out]=process.argv.slice(2),doc={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),visits:[],errors:[],external:[]};
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1100,height:665}}),p=await ctx.newPage();
  p.on('request',r=>{if(/^https?:/.test(r.url()))doc.external.push(r.url())});
  p.on('pageerror',e=>{console.error(e.message);doc.errors.push(e.message)});
  p.setDefaultTimeout(16000);
  await p.goto(url.pathToFileURL(path.resolve(file)).href);
  const shot=async name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:88});
  const loaded=async()=>{await p.locator('#frame iframe').waitFor({state:'visible'});await p.locator('#swap:enabled').waitFor()};
  const frame=()=>p.locator('#frame iframe').getAttribute('data-frame');
  const inner=p.frameLocator('#frame iframe');
  await shot('home');
  const scenes=await p.locator('[data-scene]').evaluateAll(bs=>bs.map(b=>b.dataset.scene));
  assert.equal(scenes.length,8);
  for(const name of scenes){
   await p.locator('[data-scene="'+name+'"]').click();
   const live=['yard','story'].includes(name),animated=!live&&name!=='mill';
   let at;
   for(const version of ['new','old']){
    await p.locator(version==='new'?'#play':'#swap').click();await loaded();
    assert.ok((await p.locator('#mode').innerText()).includes(version==='new'?'新版':'原版'));
    if(animated&&version==='new'){
     const goal={patrol:111,alert:51,pass:77,cot:50,clerk:80}[name];
     await p.waitForFunction(n=>+document.querySelector('iframe').dataset.frame>=n,goal);
     await p.locator('#toggle').click();
     await p.locator('#speed').click();assert.equal(await p.locator('#speed').innerText(),'0.5×');
     const n=Number(await frame());await p.locator('#step').click();
     at=Number(await frame());assert.equal(at,n+1)
    }else if(animated)assert.equal(Number(await frame()),at);
    if(live){
     if(name==='story')await inner.locator('#sxPage button').first().click();
     await inner.locator('#sxTime').waitFor({state:'visible'});
     await p.keyboard.press(name==='story'?'z':'v');
     await p.keyboard.down('w');await p.waitForTimeout(320);await p.keyboard.up('w');
     await p.keyboard.press('m');
     await inner.locator('#sxPage button').first().waitFor({state:'visible'});
     await shot(version+'-menu-'+name);
     await p.keyboard.press('m');await inner.locator('#sxPage button').first().waitFor({state:'hidden'})
    }
    await shot(version+'-'+name);
    if(live){await p.keyboard.press('m');await inner.locator('#sxPage button').first().waitFor({state:'visible'})}
    doc.visits.push({name,version,at});console.log(name,version,at)
   }
   await p.locator('#exit').click()
  }
  assert.deepEqual(doc.external,[]);assert.deepEqual(doc.errors,[])
 }finally{fs.writeFileSync(path.join(out,'compare.json'),JSON.stringify(doc,null,1));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
