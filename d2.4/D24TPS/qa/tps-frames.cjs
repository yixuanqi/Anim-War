const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core'),fs=require('fs'),crypto=require('crypto');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await b.newPage({viewport:{width:1200,height:940}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(require('url').pathToFileURL(require('path').resolve('dist/checker.html')).href);
  const rows=await p.locator('tbody tr').count(),dir='evidence/tps/offline/';
  fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:dir+'checker.jpg',quality:87});
  const ids=new Set();
  for(const button of await p.locator('nav button').all()){
   await button.click();
   const slider=p.locator('input');await slider.press('Home');
   const max=+(await slider.getAttribute('max'));
   for(let i=0;i<=max;i++){
    if(i)await slider.press('ArrowRight');
    const values=await p.locator('img').evaluateAll(async imgs=>{
     await Promise.all(imgs.map(im=>im.decode()));
     return imgs.map(im=>im.src.slice(-112))
    });
    ids.add(values.join('|'))
   }
  }
  const d={pairs:ids.size,rows,errors,sha256:crypto.createHash('sha256').update(fs.readFileSync('dist/checker.html')).digest('hex')};
  console.log(d);fs.writeFileSync(dir+'checker.json',JSON.stringify(d,null,1));
  if(errors.length||ids.size!==21||rows!==6)process.exitCode=1
 }finally{await b.close()}
})()
