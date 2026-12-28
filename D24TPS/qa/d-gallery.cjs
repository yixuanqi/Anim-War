const fs=require('fs'),path=require('path'),url=require('url'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const errors=[],runs=[];
 try{
  for(const width of [1440,390]){
   const p=await browser.newPage({viewport:{width,height:920}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
   await p.goto(url.pathToFileURL(path.resolve('QA.html')).href);
   const links=await p.locator('a').evaluateAll(a=>a.map(v=>v.href));
   if(!links.every(href=>fs.existsSync(url.fileURLToPath(href))))errors.push('link');
   const opts=await p.locator('#topics button').all();
   if(opts.length!==5)errors.push('topic count');
   for(const b of opts){
    await b.click();
    await p.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())));
    if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push('width');
    runs.push({width,view:await b.innerText()});
   }
   await opts[0].click();await p.evaluate(()=>window.scrollTo(0,0));
   await p.screenshot({path:'evidence/bridge/QA-'+width+'.jpg',quality:84});
   await p.close()
  }
 }finally{await browser.close()}
 fs.writeFileSync('evidence/bridge/gallery.json',JSON.stringify({runs,errors},null,1));
 console.log(runs.length,errors);if(errors.length)process.exitCode=1
})()
