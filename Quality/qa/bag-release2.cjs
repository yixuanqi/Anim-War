'use strict';
// Repeat B's screen loss against the actual unmodified chapter. Measure the
// centre of the captured PNG in an independent image decoder, outside the game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {requireSpace,withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {sha,fileSha,put,slug,read}=require('../../GameChecker/core/model.cjs');
const {parse,execute}=require('../../GameChecker/core/play.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [tag,entry]=process.argv.slice(2),out=path.join(root,'Quality/evidence',slug(tag));
const ref=path.join(home,'reports/QY-blind/B/result.json'),tape=read(ref);
const source=fs.readFileSync(entry),url='http://play.invalid/index.html';
const doc={sha256:sha(source),reference:fileSha(ref),driver:fileSha(__filename),phase:4,errors:[],frames:[],checks:[]};
const {env,chromium}=environment();requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await b.newContext({viewport:tape.viewport,serviceWorkers:'block',deviceScaleFactor:1});
  const p=await ctx.newPage(),decode=await b.newPage();
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html;charset=utf-8',body:source}):r.abort());
  p.on('pageerror',e=>doc.errors.push(e.message));
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  assert.equal(sha(await(await p.goto(url)).body()),doc.sha256);
  assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
  const target=tape.warmup+doc.phase;
  await p.clock.runFor(target-await p.evaluate(()=>performance.now()));
  assert.equal(await p.evaluate(()=>performance.now()),target);
  for(const r of tape.rows.slice(1,37)){
   assert.deepEqual(r.ops,parse(r.input));
   await execute(p,r.ops);
   if(![16,17,19,34,35,36].includes(r.seq))continue;
   const file='B-'+r.seq+'.png',bytes=await p.screenshot({path:path.join(out,file)});
   const value=await decode.evaluate(async base=>{
    const img=new Image();img.src='data:image/png;base64,'+base;await img.decode();
    const cv=document.createElement('canvas');cv.width=80;cv.height=40;
    const c=cv.getContext('2d');c.drawImage(img,0,0,80,40);
    // Exclude the bottom HUD as well as top and side text. Require both regions.
    const measure=h=>{
    const data=c.getImageData(12,8,56,h).data,colors=new Set(),l=[];
    for(let i=0;i<data.length;i+=4){
     colors.add((data[i]>>3)*1024+(data[i+1]>>3)*32+(data[i+2]>>3));
     l.push((data[i]+data[i+1]+data[i+2])/3)
    }
    return {colors:colors.size,range:Math.max(...l)-Math.min(...l)};
    };
    return {...measure(24),noHUD:measure(18)};
   },bytes.toString('base64'));
   const hud=await p.evaluate(()=>['#sxTime','#sxTip','#sxCmd','#sxPage'].map(q=>document.querySelector(q)?.innerText.slice(0,160)));
   const frame={seq:r.seq,file,digest:sha(bytes),clock:await p.evaluate(()=>performance.now()),...value,hud};
   doc.frames.push(frame);console.log(r.seq,hud[0],hud[1],value);
   if([17,35].includes(r.seq))doc.checks.push({id:'release/'+r.seq,ok:value.colors>=12&&value.range>30&&value.noHUD.colors>=12&&value.noHUD.range>30});
  }
  put(path.join(out,'result.json'),doc);
  assert.deepEqual(doc.errors,[]);assert.match(doc.frames[1].hud[1],/路单抄进了家书/);
  assert.match(doc.frames[4].hud[1],/回到 15:52/);assert.ok(doc.frames[3].hud[3].includes('失联')||doc.frames[3].hud[3].includes('回到'));
  assert.equal(doc.checks.length,2);if(!doc.checks.every(c=>c.ok))process.exitCode=1;
  await ctx.close()
 }finally{await b.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
