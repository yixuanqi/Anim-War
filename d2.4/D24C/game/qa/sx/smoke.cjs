const fs=require("fs"),path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1000,height:620}});let errors=[];
 page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,190))});
 await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/shuangxi.html')).href);
 if(errors.length)throw Error(errors[0]);
 async function snap(n){await page.screenshot({path:'qa/sx/'+n+'.jpg',quality:86});console.log(n,await page.locator('#sxHud').innerText())}
 await snap('title');await page.locator('[data-page=new]').click({timeout:3000});await snap('wake');
 await page.keyboard.press('z');await page.keyboard.down('w');await page.waitForTimeout(2800);await page.keyboard.up('w');await snap('walk');await page.keyboard.press('m');await snap('note');
 if(errors.length)throw Error(errors[0])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
