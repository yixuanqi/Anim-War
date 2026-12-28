// Point BASE3 / BASE4 at read-only HTML copies. Every browser profile is disposable.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core'),{pathToFileURL}=require('url'),fs=require('fs'),path=require('path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 let result=[],errors=[];
 try {
  for(let base of [3,4]){
   const file=pathToFileURL(path.resolve(process.env['BASE'+base]||'../base'+base+'/dist/index.html')).href;
   const pg=await b.newPage({viewport:{width:864,height:500}});
   pg.on('pageerror',e=>errors.push(e.message));
   for(let q of base===4?['A','B','C'].flatMap(m=>[72,34].map(h=>'?mode='+m+'&hp='+h)):['','?studio=1','']){
    await pg.goto(file+q);await pg.locator('#loading').waitFor({state:'hidden',timeout:18000});
    if(base===4){await pg.locator('#enter41').click({timeout:6500});await pg.waitForTimeout(350)}
    const text=(await pg.locator('body').innerText()).replace(/\s+/g,' ').trim().slice(0,200);
    let r={base,q,text,ok:text.length>0&&(base!==4||text.includes(q.slice(-2)))};
    if(base===3)r.saves=await pg.evaluate(()=>Object.keys(localStorage));
    console.log(r);result.push(r)
   }
   await pg.close()
  }
 }finally{
  fs.writeFileSync('qa/sx/history.json',JSON.stringify({browser:b.version(),errors,result},null,2));await b.close()
 }
 if(errors.length||result.some(x=>!x.ok))process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
