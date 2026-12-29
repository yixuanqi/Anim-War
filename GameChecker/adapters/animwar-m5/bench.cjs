'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {build}=require('../animwar-m3/probe.cjs');
const {sceneSource}=require('./soak.cjs');
const {distribution,hotspots}=require('../../core/timing.cjs');

// Only the QA response has access to these bindings. The observer times the
// submitted CPU work, not the GPU's asynchronous execution of those commands.
function attach(){
  const ready=performance.now(),next=()=>new Promise(r=>requestAnimationFrame(r));
  const now=()=>performance.now(),round=n=>+n.toFixed(3);
  const step=stepSX,draw=sxRender,submit=renderer.render;
  const memory=()=>({tick:sx.tick,page:sxPage,g:renderer.info.memory.geometries,
    canvas:[renderer.domElement.width,renderer.domElement.height],
    t:renderer.info.memory.textures,actors:dutyActorsSX.size,programs:renderer.info.programs.length,
    children:scene.children.length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
  sxMute=true;
  let cpu;
  function monitor(enabled){
    const instrument=(fn,key)=>function(...args){
      const t=now();
      try{return fn.apply(this,args)}finally{cpu[key]+=now()-t}
    };
    stepSX=enabled?instrument(step,0):step;
    sxRender=enabled?instrument(draw,1):draw;
    renderer.render=enabled?instrument(submit,2):submit;
  }
  async function sample({name,duration,action,monitored=true,encode=false}){
    const requested=round(now());
    const frames=[],costs=[],ticks=[],longTasks=[];
    const ob=new PerformanceObserver(events=>{
      for(const e of events.getEntries())longTasks.push([round(e.startTime),round(e.duration)]);
    });
    if(monitored)ob.observe({type:'longtask'});
    let stream,rec,ended,bytes=0,codec='';
    if(encode){
      stream=renderer.domElement.captureStream(30);
      codec='video/webm;codecs=vp8';
      rec=new MediaRecorder(stream,{mimeType:codec,videoBitsPerSecond:4000000});
      rec.ondataavailable=e=>{bytes+=e.data.size};
      ended=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=e=>reject(e.error)});
      rec.start();
    }
    const start=await next();
    let last=start;
    cpu=[0,0,0];monitor(monitored);
    const t=now(),before=memory();
    let scene='';
    if(action==='enter')sxPanel.querySelector('button[data-page=new]').click();
    if(action==='restart'){
      inputSX('KeyM');inputSX('KeyM',false);
      if(sxPage!=='pause')throw Error('重开前未进入暂停菜单');
      sxPanel.querySelector('button[data-page=new]').click();
    }
    if(action==='scene')scene=window.resetScene();
    // A short, bounded main-thread stall, solely in the isolated calibration.
    if(action==='stall'){const until=now()+135;while(now()<until){}}
    const actionMs=round(now()-t),entered=memory();
    let hidden=false;
    do{
      const stamp=await next();
      frames.push(round(stamp-last));
      hidden||=document.hidden;
      if(monitored){
        costs.push(cpu.map(round));
        ticks.push(sx.tick);
        cpu=[0,0,0];
      }
      last=stamp;
    }while(last-start<duration);
    monitor(false);
    const end=memory();
    if(rec){
      rec.stop();await ended;
      for(const tr of stream.getTracks())tr.stop();
    }
    for(const e of ob.takeRecords())longTasks.push([round(e.startTime),round(e.duration)]);
    ob.disconnect();
    return {name,scene,action,monitored,bytes,codec,frames,costs,ticks,longTasks,hidden,
      before,entered,end,start:round(start),requested,actionMs,elapsed:round(last-start)};
  }
  async function env(){
    const stamp=await next();
    await next();
    const nav=performance.getEntriesByType('navigation')[0],gl=renderer.getContext();
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {ready:round(ready),raf:round(stamp),paint:performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]),
      load:round(nav.loadEventEnd),response:round(nav.responseEnd),dpr:devicePixelRatio,ratio:renderer.getPixelRatio(),
      viewport:[innerWidth,innerHeight],canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality,
      renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),menu:memory()};
  }
  window.m5Bench={env,sample};
}

// Profile a second pass. Sampling and tracing overhead must not affect
// the clean or throttled frame distributions attributed to the game.
async function profile(cdp,sample){
  const trace={},traceInfo={events:0,decode:0,decodeTimed:0};
  cdp.on('Tracing.dataCollected',({value})=>{
    for(const e of value){
      traceInfo.events++;
      if(!/decode|rastertask|paintimage|compilescript|v8\.compile|FireAnimationFrame|FunctionCall/i.test(e.name))continue;
      if(/decode/i.test(e.name)&&e.ph!=='E')traceInfo.decode++;
      if(e.ph!=='X'||!Number.isFinite(e.dur))continue;
      if(/decode/i.test(e.name))traceInfo.decodeTimed++;
      const key=e.name,slot=trace[key]??={count:0,totalUs:0,peakUs:0};
      slot.count++;slot.totalUs+=e.dur;slot.peakUs=Math.max(slot.peakUs,e.dur);
    }
  });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval',{interval:1000});
  await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing',transferMode:'ReportEvents'});
  await cdp.send('Profiler.start');
  const scene=await sample('profile',2200,'scene');
  const {profile:p}=await cdp.send('Profiler.stop');
  const done=once(cdp,'Tracing.tracingComplete');
  await cdp.send('Tracing.end');
  await done;
  await cdp.send('Profiler.disable');
  const input={startTime:p.startTime,endTime:p.endTime,samples:p.samples,timeDeltas:p.timeDeltas,
    nodes:p.nodes.map(({id,callFrame})=>({id,callFrame}))};
  return {scene,trace,traceInfo,input,hot:hotspots(input)};
}
async function collect(browser,root,version,log=()=>{},smoke=false){
  const {source,sha256}=build(root,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  // W is a minimal rebuild in a disposable folder, without the TPS QA tree.
  const scenes=sceneSource(require('node:path').resolve(__dirname,'../../..'));
  const html=source.replace(seam,()=>';window.prepareScenes='+scenes+';('+attach.toString()+')();');
  const url='http://checker.invalid/index.html';
  const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
  const errors=[],runs=[];
  try{
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('crash',()=>errors.push('页面崩溃'));
    await ctx.route('**/*',r=>{
      if(r.request().isNavigationRequest()&&r.request().url()===url)
        return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push(r.request().url());
      return r.abort();
    });
    const cdp=await ctx.newCDPSession(page);
    const started=new Date().toISOString();
    await page.goto(url);
    const environment=await page.evaluate(()=>window.m5Bench.env());
    const sample=(name,duration,action='idle',monitored=true,encode=false)=>
      page.evaluate(spec=>window.m5Bench.sample(spec),{name,duration:smoke?Math.min(duration,480):duration,action,monitored,encode});
    const take=async(...args)=>{const r=await sample(...args);runs.push(r);return r};
    log(version+' · 首次进入与稳态');
    await take('first',2200,'enter');
    await take('steady',6000);
    log(version+' · 十次重开');
    for(let i=0;i<(smoke?2:10);i++)await take('restart',700,'restart');
    // Balanced order: the page stays in the same idle area for these runs.
    log(version+' · 仅计帧、增加计时、额外编码分别采集');
    for(const mode of ['plain','monitor','encode','encode','monitor','plain'])
      await take(mode,2400,'idle',mode!=='plain',mode==='encode');
    await take('calibration',800,'stall');
    environment.paint=await page.evaluate(()=>performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]));
    await page.evaluate(()=>window.prepareScenes());
    const n=smoke?1:6;
    for(let i=0;i<n;i++)await take('native',1600,'scene');
    const beforeThrottle=await page.evaluate(()=>performance.now());
    log(version+' · 页面就绪后 CPU 4 倍降速');
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    let prof,throttleReady;
    try{
      throttleReady=await page.evaluate(()=>performance.now());
      for(let i=0;i<n;i++)await take('throttle',1600,'scene');
      // Measure a fresh pass of the worst throttled scene. Scene setup is the
      // original ordered cycle, so advance to its predecessor before tracing.
      const slowed=runs.filter(r=>r.name==='throttle');
      const peaks=slowed.map(r=>Math.max(...r.frames));
      const position=peaks.indexOf(Math.max(...peaks));
      if(!smoke&&position)await page.evaluate(n=>{
        for(let i=0;i<n;i++)window.resetScene();
      },position);
      prof=await profile(cdp,sample);
    }finally{await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})}
    assert.deepEqual(errors,[]);
    return {version,sha256,browser:browser.version(),started,finished:new Date().toISOString(),environment,
      runs,profile:prof,beforeThrottle,throttleReady,throttle:4,smoke,errors};
  }finally{await ctx.close()}
}

function describeRun(run){
  const stats=distribution(run.frames);
  const largest=stats.peak,peak=run.costs[largest];
  const nonnegative=value=>Number.isFinite(value)&&value>=0;
  assert.ok(run.elapsed>0&&Math.abs(stats.durationMs-run.elapsed)<1);
  assert.ok(!run.hidden&&run.frames.length>1);
  assert.equal(run.costs.length,run.monitored?stats.n:0);
  assert.equal(run.ticks.length,run.costs.length);
  assert.ok(run.costs.every(c=>c.length===3&&c.every(nonnegative)));
  const maxCost=run.costs.reduce((max,[update,draw])=>Math.max(max,update+draw),0);
  return {name:run.name,scene:run.scene,actionMs:run.actionMs,...stats,peakCost:peak??null,
    previousCost:run.costs[largest-1]??null,maxCost:+maxCost.toFixed(3),
    tick:run.ticks[largest]??null,taskCount:run.longTasks.length,geometries:run.end.g,textures:run.end.t};
}
module.exports={collect,describeRun};
