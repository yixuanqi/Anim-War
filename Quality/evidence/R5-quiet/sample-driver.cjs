'use strict';
// The original scene setup is reused verbatim from the pinned TPS QA script.
// The observer records each real requestAnimationFrame interval, including
// transitions. No clock control, frame capture, profiling or video encoding.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict');
const {sha,slug,fileSha,put}=require('../../core/model.cjs');
const {withWorkspace,requireSpace}=require('../../core/storage.cjs');
const {environment}=require('../../core/run.cjs');
const {build}=require('../animwar-m3/probe.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const scenesSha='08c24224b0007ffcf3fa5e1b9c0937bd432f1771fb7dbbc356f768a5a9886aec';
function sceneSource(root){
  const source=fs.readFileSync(path.join(root,'D24TPS/qa/soak.cjs'),'utf8');
  assert.equal(sha(source),scenesSha);
  const setup=source.match(/function measureScene\(\)\{[\s\S]*?^\}/m)?.[0];
  assert.ok(setup?.includes('window.recordScene='));
  return setup;
}
async function measure(seconds){
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const t0=await next();
  let t=t0,from=t0;
  while(t-t0<seconds*1000){
    const name=window.resetScene(),first=window.recordScene(),frames=[];
    let last=first;
    const before=window.readR5(), moving=name==='bed' && seconds===1200;
    let down=false,up=false;
    do{
      const now=await next();
      frames.push(+(now-t).toFixed(3));
      last=window.recordScene();
      if(moving&&!down&&now-from>=650){down=true;await window.r5Walk(true)}
      if(moving&&!up&&now-from>=2850){up=true;await window.r5Walk(false)}
      t=now;
    }while(t-from<5500&&!last[1]);
    if(down&&!up)await window.r5Walk(false);
    window.m5Row({name,before,after:window.readR5(),moving,first,last,frames,elapsed:+(t-t0).toFixed(3),hidden:document.hidden});
    from=t;
  }
  await window.m5Row(null);
  return t-t0;
}
async function run(root,scratch,out,version,seconds,log=console.log){
  const base=version==='W'?buildCandidate(root,scratch,{wolf:true,fix:false}).base:root;
  const {source,sha256}=build(base,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';window.readR5=()=>({time:sx.time,clock:timeSX(),fog:scene.fog?.density,sun:sun.intensity,x:sx.player.x,z:sx.player.z,hp:sx.player.hp,heap:performance.memory?.usedJSHeapSize,guards:sx.units.map(u=>[u.id,u.x,u.z,u.mode]),events:sxLog.slice(-5)});window.setupM5='+sceneSource(root)+';window.m5Env=()=>({quality,ratio:renderer.getPixelRatio()});');
  const {env,chromium}=environment();
  const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  const data={version,sha256,scenesSha,driver:fileSha(__filename),browser:browser.version(),
    seconds,headless:true,platform:os.platform()+' '+os.release(),cpu:os.cpus()[0].model,
    logicalCores:os.cpus().length,ramGiB:Math.round(os.totalmem()/2**30),rows:[],errors:[]};
  const url='http://checker.invalid/index.html';
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
    page.on('pageerror',e=>data.errors.push(e.message));
    await page.route('**/*',r=>{
      if(r.request().url()===url&&r.request().isNavigationRequest())
        return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      data.errors.push('额外请求 '+r.request().url());
      return r.abort();
    });
    await page.goto(url);
    data.environment=await page.evaluate(()=>{
      window.setupM5();
      const gl=document.querySelector('#field').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {...window.m5Env(),renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio};
    });
    log(JSON.stringify(data.environment));
    const persist=(name,r)=>fs.appendFileSync(path.join("E:\\0qyx\\dev\\0Idea\\0Game\\AnimWar\\Quality\\evidence\\R5-quiet",name),JSON.stringify(r)+'\n');
    page.on('crash',()=>{data.errors.push('crash');persist('events.jsonl',{crash:true,time:Date.now()})});
    page.on('pageerror',e=>persist('events.jsonl',{error:e.message,time:Date.now()}));
    await page.exposeFunction('r5Walk',async down=>{
       await page.keyboard[down?'down':'up']('KeyW');
       persist('keys.jsonl',{time:Date.now(),key:'KeyW',down});
    });
    await page.exposeFunction('m5Row',row=>{
      if(!row)return;
      data.rows.push(row);fs.appendFileSync("E:\\0qyx\\dev\\0Idea\\0Game\\AnimWar\\Quality\\evidence\\R5-quiet\\segments.jsonl",JSON.stringify(row)+'\n');
      if(data.rows.length%6===0||data.rows.length===1){
        const intervals=row.frames.slice().sort((a,b)=>a-b);
        log(Math.round(row.elapsed/1000)+' s · '+row.name+' · '+intervals.length+' 帧 · P95 '+intervals[Math.ceil(.95*intervals.length)-1]+' ms');
        fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify({started:data.started,elapsed:row.elapsed,rows:data.rows.length,errors:data.errors}));
      }
    });
    data.started=new Date().toISOString();
    data.elapsedMs=await page.evaluate(measure,seconds);
    data.finished=new Date().toISOString();
    assert.ok(data.elapsedMs>=seconds*1000&&data.rows.length);
    assert.deepEqual(data.errors,[]);
    assert.equal(data.driver,fileSha(__filename));
    put(path.join(out,'soak.json'),data);
    put(path.join(out,'manifest.json'),{sha256:fileSha(path.join(out,'soak.json'))});
    log('OK '+data.rows.length+' 段 · '+data.rows.reduce((n,r)=>n+r.frames.length,0)+' 帧 · '+out);
  }finally{await browser.close()}
}
if(require.main===module){
  const home=path.resolve(__dirname,'../..'),root=path.dirname(home);
  const [label,version='W',duration='1200']=process.argv.slice(2);
  const seconds=Number(duration);
  if(!['W','TPS'].includes(version)||!Number.isInteger(seconds)||seconds<5||seconds>7200)throw Error('版本或时间无效');
  requireSpace(home);
  const out=path.join(home,'reports',slug(label));
  fs.mkdirSync(out);
  withWorkspace(home,path.join(root,'.m9-work'),s=>run(root,s,out,version,seconds),{isolateTemp:true})
    .catch(e=>{console.error(e);process.exitCode=2});
}
module.exports={run,sceneSource,scenesSha};
