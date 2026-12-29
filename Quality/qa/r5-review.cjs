'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL,fileURLToPath}=require('node:url');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,slug}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const label=slug(process.argv[2]),preview=process.argv[3]==='preview',file=path.join(root,'Quality',preview?'preview-z.html':'report.html');
const out=path.join(root,'Quality/evidence',label);
const {env,chromium}=environment();
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async scratch=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
 const errors=[],links=new Set(),checks=[];
 const verify=(p,msg)=>{assert.ok(p,msg);checks.push(msg)};
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:1360,height:848}});
  await ctx.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  const capture=async name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:83});
  const parse=async()=>{
   const all=await p.evaluate(()=>[...document.querySelectorAll('a,img,video,audio')].map(n=>n.href||n.src));
   for(const item of all){
    assert.ok(item.startsWith('file:'),item);
    const f=fileURLToPath(item);links.add(f);
    if(!preview)assert.ok(fs.existsSync(f),f);
   }
  };
  await p.goto(pathToFileURL(file).href,{waitUntil:'load'});
  assert.deepEqual(errors,[]);
  verify(await p.locator('.covers button').count()===3,'overview');
  await p.waitForFunction(()=>[...document.querySelectorAll('.covers img,.covers video')].every(v=>v.tagName==='IMG'?v.naturalWidth>0:v.readyState>=2));
  await parse();await capture('overview');
  await p.locator('nav button').nth(1).click();
  verify(await p.locator('main .side button').count()===31,'31 panels');
  await p.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=2),null,{timeout:10000});
  await capture('gallery');
  for(let i=0;i<31;i++){
   await p.locator('main .side button').nth(i).click();
   await p.waitForFunction(()=>[...document.querySelectorAll('img,video,audio')].every(el=>el.tagName==='IMG'?el.complete&&el.naturalWidth>0:el.readyState>=1),null,{timeout:15000});
   if(await p.locator('video').count()){
    await p.getByRole('button',{name:'同步播放'}).click();
    await p.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.currentTime>.08),null,{timeout:5000});
    await p.getByRole('button',{name:'暂停',exact:true}).click();
    await p.getByRole('button',{name:'后一帧'}).click();
    await p.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>!v.seeking));
    verify(await p.evaluate(()=>Math.abs(videos[0].currentTime-videos[1].currentTime)<.01),'paired video '+i);
   }
   if(await p.locator('audio').count()){
    await p.evaluate(()=>Promise.all([...document.querySelectorAll('audio')].map(a=>{a.muted=true;return a.play()})));
    await p.waitForFunction(()=>[...document.querySelectorAll('audio')].every(v=>v.currentTime>.08));
    verify(true,'audio decoded');
   }
   await parse();
  }
  await p.locator('nav button').nth(2).click();verify(await p.locator('tbody tr').count()===16,'defects');
  await p.locator('tbody tr button').last().click();verify(await p.evaluate(()=>idx===30),'last link');
  for(let j=1;j<=16;j++){
   const issue='AW'+String(j).padStart(2,'0');
   await p.evaluate(link=>location.hash=link,issue);
   await p.waitForFunction(link=>sub===0&&'AW'+D.gallery[idx].id===link,issue,{timeout:4000});
  }
  verify(true,'issue links');
  await p.locator('nav button').nth(3).click();
  const size=await p.evaluate(()=>D.sessions.length);verify(size===2,'rounds');
  for(let i=0;i<size;i++)for(let j=0;j<(i===1&&!preview?2:3);j++){
   await p.evaluate(([i,j])=>change(i,j),[i,j]);
   await p.locator('main').getByRole('button',{name:'停点',exact:true}).click();
   await p.waitForFunction(()=>document.getElementById('still').naturalWidth>0);
   await parse();
  }
  await capture('players');
  await p.locator('nav button').nth(4).click();await parse();await capture('scores');
  for(let i=0;i<3;i++){
   await p.locator('.chart button').nth(i).click();
   verify(await p.locator('#trace polyline').count()===1,'curve '+i);
   await p.locator('#part').press('End');
   verify(await p.evaluate(()=>+document.querySelector('#part').value===D.perf[0].segments-1),'last segment '+i);
  }
  await p.locator('#trace').scrollIntoViewIfNeeded();await capture('chart');
  await p.locator('nav button').last().click();await parse();
  await p.setViewportSize({width:360,height:740});
  for(let i=0;i<6;i++){
   await p.evaluate(i=>go(i,0),i);
   verify(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile '+i);
   if(i===5)await capture('phone');
  }
  assert.deepEqual(errors,[]);
  const files=await p.evaluate(()=>D.sessions.flatMap(s=>s.people.flatMap(a=>a.rows.map(r=>a.base+r.file))));
  for(const name of files)assert.ok(fs.existsSync(path.resolve(path.dirname(file),name)));
  const r={hash:fileSha(file),photos:files.length,paths:links.size,checks,errors};
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(r,null,2));console.log(r);
  await ctx.close();
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
