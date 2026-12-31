'use strict';
const path=require('node:path'), fs=require('node:fs'),assert=require('node:assert/strict');
const {home,root,hash,digest,read,save}=require('./integrity.cjs');
const {environment}=require('../../core/run.cjs'),{inputPolicy,isIsolated}=require('../../core/browser.cjs');
const {env,chromium}=environment();Object.assign(process.env,env);
assert.deepEqual(inputPolicy,{headless:true,input:'playwright',pointerLock:'virtual-v1'});
const open=async()=>{const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});assert.ok(isIsolated(b));return b};
async function session(b,file,probe,fn,opt={}){
 assert.ok(isIsolated(b));
 const ctx=await b.newContext({viewport:opt.viewport||{width:800,height:450},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false});
 const errors=[],requests=[],before=digest(file);
 try{
  const page=await ctx.newPage(),url='https://offline.invalid/level.html';
  page.on('pageerror',e=>errors.push(e.stack||String(e)));page.setDefaultTimeout(8000);
  const seam='/* SX QA SEAM */';
  let html=fs.readFileSync(file,'utf8');
  if(probe){assert.equal(html.split(seam).length,2,'No supported observation seam');html=html.replace(seam,()=>';('+probe.toString()+')();\n'+seam)}
  await page.route('**/*',r=>{if(r.request().url()===url)return r.fulfill({contentType:'text/html; charset=utf-8',body:html});requests.push(r.request().url());return r.abort()});
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await page.goto(url);await page.clock.runFor(160);
  if(!opt.external){
   const box=await page.locator('[data-page=new]').first().boundingBox({timeout:3200});
   if(!box)throw Error('Start button not visible');
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2);await page.clock.runFor(192);
  }
  const data=await fn(page);
  assert.equal(digest(file),before);
  if(errors.length)throw Error(errors.join('\n'));
  return {data,environment:{browser:b.version(),...inputPolicy,source:before,inMemory:hash(Buffer.from(html)),errors,blockedExternal:requests,context:'temporary',viewport:page.viewportSize()}};
 }catch(e){throw Error([e.stack,...errors].join('\n'))}finally{await ctx.close()}
}
const fileFor=n=>{assert.match(n,/^D24(?:[A-Z]\d*|TPS)?$/);const rel=n+'/dist/river.html',f=path.join(root,rel);assert.equal(digest(f),read(path.join(home,'results/baseline.json')).files[rel]);return f};
module.exports={open,session,fileFor,env,inputPolicy};

