'use strict';
// Page source is served as-is. Only DOM text, document.title and unmodified screenshots.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha,put,slug}=require('../../GameChecker/core/model.cjs');
const root=path.dirname(home),out=path.join(root,'Quality/evidence',slug(process.argv[2]||'R5-title'));
const tree=frozen(),target='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const cases=[['D1','D24D/dist/river.html'],['TPS','D24TPS/dist/river.html'],['W','Quality/evidence/Q0-wolf/river.html'],['R','D24R/dist/river.html']];
const url='http://r5.invalid/chapter';
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const {env,chromium}=environment(),rows=[],errors=[];
 const b=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  for(const [version,f] of cases){
   const file=path.join(root,f),sha256=fileSha(file);
   if(version==='R')assert.equal(sha256,target);
   for(let round=1;round<=(version==='R'?3:1);round++){
    const ctx=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'});
    try{
     const p=await ctx.newPage();
     p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
     await ctx.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({body:fs.readFileSync(file),contentType:'text/html; charset=utf-8'}):r.abort());
     await p.goto(url);
     await p.locator('[data-page="new"]').waitFor({state:'visible',timeout:12000});
     assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
     const title=await p.title(),menu=await p.locator('#sxPage aside').innerText(),image=version+'-'+round+'.png';
     await p.screenshot({path:path.join(out,image)});
     const marker=menu.match(/D2\.4-[A-Z0-9]+/)?.[0];
     assert.ok(marker&&title.includes('归途'));
     rows.push({version,sha256,round,step:0,input:'load',title,menu,marker,image,digest:fileSha(path.join(out,image)),consistent:title.includes(marker),duplicate:/归途\s*·\s*归途/.test(title)});
    }finally{await ctx.close()}
   }
   assert.equal(fileSha(file),sha256);
  }
  assert.deepEqual(errors,[]);
  const checks=[{id:'title/menu',step:0,ok:rows.filter(r=>r.version==='R').every(r=>r.consistent&&!r.duplicate),message:'普通章文档标题不重复游戏名，并包含菜单的版本号'}];
  put(path.join(out,'checks.json'),{tree,sha256:target,driver:fileSha(__filename),...inputPolicy,browser:b.version(),rows,errors,checks});
  console.table(rows.map(({version,round,title,marker,consistent,duplicate})=>({version,round,title,marker,consistent,duplicate})));
  if(!checks[0].ok)process.exitCode=1;
 }finally{await b.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
