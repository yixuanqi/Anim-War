'use strict';
// Uninstrumented HTML, Playwright clock, actual operations from the sealed B tape.
// Sampling slices only the clock advancement. Events are never retriggered.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {requireSpace,withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {sha,fileSha,put,slug,read}=require('../../GameChecker/core/model.cjs');
const {parse,execute}=require('../../GameChecker/core/play.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [tag,entry]=process.argv.slice(2),out=path.join(root,'Quality/evidence',slug(tag));
const ref=path.join(home,'reports/QY-blind/B/result.json'),tape=read(ref);
const source=fs.readFileSync(entry),url='http://play.invalid/index.html';
const doc={sha256:sha(source),reference:fileSha(ref),driver:fileSha(__filename),phase:4,errors:[],frames:[],interval:50,fps:10};
const {env,chromium}=environment();requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async temp=>{
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await b.newContext({viewport:tape.viewport,serviceWorkers:'block',deviceScaleFactor:1});
  const p=await ctx.newPage();
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html;charset=utf-8',body:source}):r.abort());
  p.on('pageerror',e=>doc.errors.push(e.message));
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  assert.equal(sha(await(await p.goto(url)).body()),doc.sha256);
  assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
  const target=tape.warmup+doc.phase;
  await p.clock.runFor(target-await p.evaluate(()=>performance.now()));
  assert.equal(await p.evaluate(()=>performance.now()),target);
  let time=0,next=50;
  for(const row of tape.rows.slice(1,20)){
   assert.deepEqual(row.ops,parse(row.input));
   if(row.seq<=15){await execute(p,row.ops);continue}
   for(const op of row.ops){
    assert.ok(op.keys);for(const k of op.keys)await p.keyboard.down(k);
    let end=time+op.ms;
    while(time<end){
     const inc=Math.min(next-time,end-time);
     await p.clock.runFor(inc);time+=inc;
     if(time===next){
      const f=doc.frames.length;
      const bytes=await p.screenshot({type:'jpeg',quality:91,path:path.join(temp,'f'+f+'.jpg')});
      const status=await p.evaluate(()=>[performance.now(),...['#sxTip','#sxCmd'].map(k=>document.querySelector(k).innerText)]);
      doc.frames.push({seq:row.seq,f,time,status,hash:sha(bytes)});
      next+=50
     }
    }
    for(const k of op.keys.slice().reverse())await p.keyboard.up(k);
   }
   assert.equal(await p.evaluate(()=>performance.now()),target+row.ms);
  }
  assert.deepEqual(doc.errors,[]);
  assert.ok(doc.frames.some(r=>r.seq===16&&r.status[2].includes('翻抄')));
  assert.ok(doc.frames.some(r=>r.seq===17&&r.status[1].includes('抄进了家书')));
  await ctx.close()
 }finally{await b.close()}
 requireSpace(home);
 const dst=path.join(out,'bag.mp4');
 const result=spawnSync(env.FFMPEG_PATH,['-loglevel','error','-framerate','10','-i',path.join(temp,'f%d.jpg'),'-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',dst],{encoding:'utf8',windowsHide:true});
 assert.equal(result.status,0,result.stderr);
 doc.mp4=fileSha(dst);put(path.join(out,'result.json'),doc);
 console.log(doc.sha256,doc.frames.length,doc.mp4);
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
