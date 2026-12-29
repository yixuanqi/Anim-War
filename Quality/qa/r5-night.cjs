'use strict';
// R5 additional check of a suspected sky/clock discrepancy. Neither page
// instrumentation nor custom time is required. Compare pixels at the same view.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha,put,slug,sha}=require('../../GameChecker/core/model.cjs');
const root=path.dirname(home),out=path.join(root,'Quality/evidence',slug(process.argv[2]||'R5-night'));
const tree=frozen(),url='http://r5.invalid/';
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const {env,chromium}=environment(),errors=[],cases=[];
 const sharp=require(require.resolve('sharp',{paths:[env.GC_PLAYWRIGHT_MODULE]}));
 const b=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 for(const [version,rel] of [['R','D24R/dist/river.html'],['W','Quality/evidence/Q0-wolf/river.html']]){
  const file=path.join(root,rel),sha256=fileSha(file),rows=[];
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'});
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({body:fs.readFileSync(file),contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto(url);
  assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
  const start=Date.now();
  const readClock=()=>p.locator('#sxTime b').innerText({timeout:3000});
  async function shot(input){
   const time=await readClock(),image=version+'-'+rows.length+'.png';
   const buffer=await p.screenshot({path:path.join(out,image)}),digest=sha(buffer);
   const {data,info}=await sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(info.width,1280);assert.equal(info.channels,3);
   const rgb=(x,y)=>[...data.subarray((1280*y+x)*3,(1280*y+x)*3+3)];
   const samples=[];
   for(let y=2;y<25;y++)for(let x=960;x<1110;x++)samples.push(...rgb(x,y));
   rows.push({input,ms:Date.now()-start,image,digest,time,sky:rgb(710,15),disc:rgb(1038,12),patch:sha(Buffer.from(samples))});
   fs.appendFileSync(path.join(out,'log.jsonl'),JSON.stringify(rows.at(-1))+'\n');
   console.log(version,time,rows.at(-1).disc);
  }
  await p.locator('[data-page=new]').click();await p.waitForTimeout(550);await shot('new');
  await p.keyboard.press('KeyB');await p.waitForTimeout(4300);await shot('B');
  for(let i=0;i<26&&!rows.at(-1).time.startsWith('00:');i++){
   await p.keyboard.press('KeyT');await p.waitForTimeout(4700);
   await shot('T');
  }
  const day=rows[1],night=rows.at(-1);
  assert.ok(day.time.startsWith('15:')&&night.time.startsWith('00:'),'未达跨日观察点');
  cases.push({version,sha256,rows,unchanged:day.patch===night.patch&&day.sky.join()===night.sky.join()});
  await p.context().close();
 }
 const checks=[{id:'night/sky',step:cases[0].rows.length-1,ok:!cases[0].unchanged,message:'同一机位，午夜的太阳区域与下午天空采样应有变化'}];
 put(path.join(out,'checks.json'),{sha256:cases[0].sha256,tree,driver:fileSha(__filename),browser:b.version(),...inputPolicy,cases,checks,errors});
 assert.deepEqual(errors,[]);if(!checks[0].ok)process.exitCode=1;
 }finally{await b.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
