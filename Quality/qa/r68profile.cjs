'use strict';
// Separate real-time soak. Use only the six SHA-pinned M5 snapshots and the
// original game clock. The QA seam adds passive frame and scene observers.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {sha,fileSha,read,put,slug}=require('../../GameChecker/core/model.cjs');
const {sceneSource,scenesSha}=require('../../GameChecker/adapters/animwar-m5/soak.cjs');
const {memoryTrend,scenes}=require('../../GameChecker/adapters/animwar-m5/performance.cjs');
const {distribution,groupFrames}=require('../../GameChecker/core/timing.cjs');
const j=path.join,root=path.dirname(home),folder=j(root,'Quality/evidence');
const A='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const TREE='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
const starts=[11935,12424,14800,18850,31800,12424];
const observerSha=fileSha(__filename);
function timers(){
 const now=()=>performance.now(),round=v=>Math.round(v*100)/100;
 let info=[],active=null,reset=0,bridge=0;
 const task=[];
 const collect=type=>{
  if(!PerformanceObserver.supportedEntryTypes.includes(type))return;
  new PerformanceObserver(list=>{
    for(const e of list.getEntries())task.push({type,start:e.startTime,duration:e.duration,blocking:e.blockingDuration,
      render:e.renderStart,script:e.scripts?.map(s=>[s.invoker,s.duration,s.forcedStyleAndLayoutDuration])});
  }).observe({type})
 };
 collect('longtask');collect('long-animation-frame');
 const wrap=(fn,i)=>function(...args){
   if(!active)return fn.apply(this,args);
   const t=now();
   try{return fn.apply(this,args)}finally{active[i]+=now()-t}
 };
 const before=frameSX;
 frameSX=function(t){
   const at=now();
   active=[t,at,0,0,0,0,0,0,0,0,reset,bridge,0,0,0,0];
   reset=bridge=0;
   try{return before(t)}finally{
     active[2]=now()-at;
     active[12]=renderer.info.programs.length;
     active[13]=renderer.info.render.calls;
     active[14]=sx?.tick||0;
     active[15]=performance.memory?.usedJSHeapSize||0;
     info.push(active.map(round)); active=null;
   }
 };
 stepSX=wrap(stepSX,3);
 tickDutySX=wrap(tickDutySX,4);
 sxRender=wrap(sxRender,5);
 renderer.render=wrap(renderer.render,7);
 hudSX=wrap(hudSX,8);
 drawDutySX=wrap(drawDutySX,9);
 window.timingCam=(t)=>{if(active)active[6]+=now()-t};
 window.resetCost=(ms)=>reset+=ms;
 window.bridgeCost=(ms)=>bridge+=ms;
 window.timingRead=()=>{const v=info;info=[];return {info:v,tasks:task.splice(0)}};
}
function profile(src,seam){
 // Delimit the complete camera block in either frozen renderer.
 const start=src.includes('const lens=tpsLens(p,dt,intro);')?'const lens=tpsLens(p,dt,intro);':'const {anchor,end,h}=r6Camera(p,dt,intro);';
 const end='for(let fn of moving)fn(clock,dt);';
 const idx=src.indexOf(start),last=src.indexOf(end,idx);
 assert.ok(idx>0&&last>idx&&last-idx<5000);
 return src.slice(0,idx)+'const marker68=performance.now();'+src.slice(idx,last)+'window.timingCam?.(marker68);'+src.slice(last)
}
function instrument(){
 const round=n=>+n.toFixed(5),dir=V();
 const short=v=>Math.atan2(Math.sin(v),Math.cos(v));
 window.worldR6=()=>({tick:sx.tick,time:timeSX(),fog:scene.fog?.density,sun:sun.intensity,x:sx.player.x,z:sx.player.z,
   hp:sx.player.hp,heap:performance.memory?.usedJSHeapSize,guards:sx.units.map(u=>[u.id,u.x,u.z,u.mode]),events:sxLog.slice(-5)});
 window.viewR6=()=>{
   const p=sx.player,q=camera.position;
   camera.getWorldDirection(dir);
   const yaw=Math.atan2(dir.x,dir.z),pitch=-Math.asin(Math.min(1,Math.max(-1,dir.y)));
   return [sx.tick,round(p.x),round(p.z),round(p.view),round(yaw),round(pitch),round(camera.fov),
     round(q.x),round(q.y),round(q.z),hero.visible?1:0,tpsRig?.hit||'',
     round(q.distanceTo(tpsRig?.anchor||hero.position)),performance.memory?.usedJSHeapSize||0,
     round(short(yaw-p.view)),document.hidden?1:0];
 };
}
async function measure(seconds){
 const next=()=>new Promise(r=>requestAnimationFrame(r));
 const t0=await next();window.timingRead();
 let t=t0,from=t0,index=0;
 while(t-t0<seconds*1000){
   const tReset=performance.now();const name=window.resetScene(),first=window.recordScene(),before=window.worldR6(),initial=window.viewR6();
   window.resetCost(performance.now()-tReset);const key=name==='bed'?'KeyW':name==='contact'?null:(Math.floor(index/6)%2?'ArrowLeft':'ArrowRight');
   const frames=[],camera=[],actions=[];
   let last=first,down=false,up=false;
   const send=async pressed=>{
     await window.keyR6({key,pressed,name,index,elapsed:t-t0});
     const k=window.r6Keys.at(-1);
     if(!k||k.key!==key||k.pressed!==pressed)throw Error('Missing virtual input '+key);
     actions.push({...k,frame:camera.length,delay:null});
   };
   do{
     const now=await next();
     frames.push(+(now-t).toFixed(3));t=now;
     last=window.recordScene();
     const view=window.viewR6();camera.push(view);
     const a=actions[0];
     const movement=Math.hypot(view[1]-initial[1],view[2]-initial[2])>.001&&
       Math.hypot(view[7]-initial[7],view[9]-initial[9])>.001;
     const turn=Math.abs(view[3]-initial[3])>.0001&&Math.abs(view[4]-initial[4])>.0001;
     if(a&&a.delay===null&&(name==='bed'?movement:turn)){
       a.delay=+(performance.now()-a.at).toFixed(3);a.applied=camera.length;
     }
     if(key&&!last[1]){
       if(!down&&now-from>=650){down=true;await send(true)}
       if(down&&!up&&now-from>=(name==='bed'?2850:4350)){up=true;await send(false)}
     }
   }while(t-from<5500&&!last[1]);
   if(down&&!up)await send(false);
   const tRow=performance.now();await window.rowR6({profile:window.timingRead(),index,name,first,last,frames,camera,initial,before,after:window.worldR6(),actions,
      elapsed:+(t-t0).toFixed(3),hidden:document.hidden});
   window.bridgeCost(performance.now()-tRow);index++;from=t;
 }
 return t-t0;
}
function analyze(raw){
 assert.equal(raw.tree,TREE);assert.equal(raw.scenesSha,scenesSha);assert.equal(raw.headless,true);
 assert.equal(raw.pointerLock,'virtual-v1');assert.deepEqual(raw.errors,[]);
 assert.equal(raw.environment.dpr,1);assert.ok(raw.environment.renderer);
 for(const v of ['canvas','viewport'])assert.deepEqual(raw.environment[v],[1920,1080]);
 const {rows}=raw;let previous=0;
 const short=v=>Math.atan2(Math.sin(v),Math.cos(v)),degree=180/Math.PI;
 const peaks={},contacts={},latencies=[],missing=[],bad=[],heap=[];
 let hits=0,movement=0,combat=0,disappear=0;
 for(const [i,r] of rows.entries()){
   assert.equal(r.index,i);assert.equal(r.name,scenes[i%scenes.length]);assert.equal(r.first[0],starts[i%starts.length]);
   const d=distribution(r.frames);
   assert.equal(r.frames.length,r.camera.length);
   assert.ok(Math.abs(d.durationMs-(r.elapsed-previous))<1,'missing frame');
   assert.ok(d.durationMs-r.frames.at(-1)<5500.01&&(d.durationMs>=5499.99||r.last[1]));
   assert.ok([r.first,r.last].every(v=>v.length===8&&Number.isSafeInteger(v[0])&&v[5]>0&&v[6]>0));
   if(r.hidden||r.first[1]||r.last[0]<=r.first[0]||(r.last[1]&&(r.last[1]!=='dead'||r.last[4]>0)))bad.push(i);
   if(r.name==='bed'&&Math.hypot(r.before.x-r.after.x,r.before.z-r.after.z)>.01)movement++;
   if(r.before.hp>r.after.hp)combat++;
   for(const a of r.actions.filter(a=>a.pressed)){
     if(a.delay===null)missing.push({i,key:a.key});else latencies.push(a.delay);
   }
   let last=r.initial;
   for(const [n,c] of r.camera.entries()){
     assert.equal(c.length,16);assert.ok(c.slice(0,11).every(Number.isFinite));
     if(c[15])bad.push(i);
     if(c[11]){hits++;contacts[c[11]]=(contacts[c[11]]||0)+1}
     if(last[10]&&!c[10])disappear++;
     heap.push(c[13]);
     const fields={translationM:Math.hypot(c[7]-last[7],c[8]-last[8],c[9]-last[9]),
       yawDeg:Math.abs(short(c[4]-last[4]))*degree,pitchDeg:Math.abs(c[5]-last[5])*degree,
       residualYawDeg:Math.abs(short(c[14]-last[14]))*degree,fovDeg:Math.abs(c[6]-last[6]),armM:Math.abs(c[12]-last[12])};
     for(const [k,value] of Object.entries(fields))if(!peaks[k]||peaks[k].value<value)peaks[k]={value:+value.toFixed(5),segment:i,frame:n+1,scene:r.name,tick:c[0],dt:r.frames[n],obstacle:c[11]};
     last=c;
   }
   previous=r.elapsed;
 }
 assert.ok(raw.elapsedMs>=raw.seconds*1000&&Math.abs(previous-raw.elapsedMs)<.01);
 const ms=Date.parse(raw.finished)-Date.parse(raw.started);
 assert.ok(ms>=raw.seconds*1000-1000);
 if(raw.seconds===1200)assert.ok(raw.elapsedMs<1210000);
 const frames=rows.flatMap(r=>r.frames),total=distribution(frames);
 const memory=raw.seconds===1200?memoryTrend(rows):null;
 const checks=[{id:'elapsed',ok:raw.elapsedMs>=raw.seconds*1000},{id:'scenes',ok:!bad.length},
   {id:'motion',ok:movement>0},{id:'combat',ok:combat>0},{id:'response',ok:!missing.length&&latencies.length>0}];
 if(memory)checks.push({id:'growth',ok:!memory.geometry.growing&&!memory.texture.growing});
 const summary=values=>({start:values[0],end:values.at(-1),growth:values.at(-1)-values[0],peak:values.reduce((a,b)=>Math.max(a,b),0)});
 return {target:raw.target,sha256:raw.sha256,seconds:raw.seconds,elapsedMs:raw.elapsedMs,wallMs:ms,
   frameTime:{...total,meanMs:total.durationMs/total.n},scenes:groupFrames(rows,r=>r.name),memory,
   heapBytes:summary(heap),input:{samples:latencies.length,ms:latencies.length?distribution(latencies):null,missing},
   camera:{peaks,contacts,hits,disappear},movement,combat,bad,checks,errors:raw.errors};
}
async function run(target,hash,secs,tag){
 const seconds=Number(secs);
 assert.ok(['D24R','D24R6','D24R68'].includes(target));assert.ok([31,90,1200].includes(seconds));
 assert.match(hash,/^[a-f0-9]{64}$/);assert.match(tag,/^[a-zA-Z0-9_-]{1,16}$/);
 assert.equal(target==='D24R',hash===A);assert.equal(frozen(),TREE);
 const url='http://checker.invalid/index.html',sourceFile=j(root,target,'dist/river.html');
 const source=fs.readFileSync(sourceFile,'utf8');assert.equal(sha(source),hash);
 const seam='/* SX QA SEAM */';assert.equal(source.split(seam).length,2);
 const body=profile(source,seam).replace(seam,()=>';window.setupM5='+sceneSource(root)+';('+instrument.toString()+')();('+timers.toString()+')();');
 const id=slug('R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-profile'+tag);
 const out=j(folder,id);fs.mkdirSync(out);console.log(id);
 const data={id,target,sha256:hash,diagnosticSha:sha(body),tree:TREE,seconds,scenesSha,driver:observerSha,...inputPolicy,
   instrumented:true,profileColumns:'rafMs startMs gameMs stepMs aiDutyMs renderTotalMs camMs submitMs hudMs drawDutyMs resetMs bridgeMs programs draws tick heap',sampleColumns:'tick x z view yaw pitch fov cx cy cz visible hit distance heap yawError hidden',cpu:os.cpus()[0].model,
   logicalCores:os.cpus().length,ramGiB:Math.round(os.totalmem()/2**30),platform:os.platform()+' '+os.release(),errors:[],rows:[]};
 fs.copyFileSync(__filename,j(out,'driver.cjs'));
 const append=(name,row)=>fs.appendFileSync(j(out,name+'.jsonl'),JSON.stringify(row)+'\n');
 await withWorkspace(home,j(root,'.m9-work'),async()=>{
   const {env,chromium}=environment();
   const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
   try{
     data.browser=browser.version();
     const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
     const error=message=>{data.errors.push(message);append('events',{time:new Date(),message})};
     page.on('pageerror',e=>error(e.message));page.on('crash',()=>error('crash'));
     await page.addInitScript(()=>{
       window.r6Keys=[];
       for(const type of ['keydown','keyup'])window.addEventListener(type,e=>window.r6Keys.push({at:performance.now(),key:e.code,pressed:type==='keydown'}),true);
     });
     await page.route('**/*',r=>{
       if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body});
       error('unexpected request '+r.request().url());return r.abort();
     });
     await page.goto(url);
     data.environment=await page.evaluate(()=>{
       if(localStorage.length||sessionStorage.length)throw Error('non-empty context');
       window.setupM5();
       const gl=document.querySelector('#field').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
       return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],
         viewport:[innerWidth,innerHeight],dpr:devicePixelRatio};
     });
     let delivered=0;
     await page.exposeFunction('keyR6',async msg=>{
       await page.keyboard[msg.pressed?'down':'up'](msg.key);
       append('inputs',{...msg,at:new Date()});
     });
     await page.exposeFunction('rowR6',row=>{
       assert.equal(row.index,data.rows.length);data.rows.push(row);
       append('segments',row);
       if(row.elapsed-delivered>=55000||row.elapsed>=seconds*1000||!delivered){
         const progress={started:data.started,at:new Date(),elapsed:row.elapsed,segments:data.rows.length,
           fps:distribution(row.frames).fps,heap:row.after.heap,errors:data.errors};
         append('progress',progress);console.log(JSON.stringify(progress));delivered=row.elapsed;
         if(fileSha(sourceFile)!==hash)error('page changed during capture');
       }
     });
     data.started=new Date().toISOString();
     put(j(out,'config.json'),data);
     data.elapsedMs=await page.evaluate(measure,seconds);
     data.finished=new Date().toISOString();
     assert.equal(fileSha(sourceFile),hash);assert.equal(frozen(),TREE);
     put(j(out,'soak.json'),data);
     assert.ok(data.rows.every(r=>r.profile.info.length>0));const stats=analyze(data);put(j(out,'checks.json'),stats);
     put(j(out,'manifest.json'),Object.fromEntries(fs.readdirSync(out).map(n=>[n,fileSha(j(out,n))])));
     console.log(JSON.stringify(stats));if(stats.checks.some(c=>!c.ok))process.exitCode=1;
   }finally{await browser.close()}
 },{isolateTemp:true});
}
function verify(id){
 assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-profile[a-zA-Z0-9_-]+$/);
 const out=j(folder,id),manifest=read(j(out,'manifest.json'));
 for(const [name,digest] of Object.entries(manifest)){
   assert.match(name,/^[a-zA-Z0-9-]+\.(?:cjs|jsonl?)$/);assert.equal(fileSha(j(out,name)),digest);
 }
 const raw=read(j(out,'soak.json'));assert.equal(raw.id,id);assert.equal(raw.driver,manifest['driver.cjs']);
 const segments=fs.readFileSync(j(out,'segments.jsonl'),'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
 assert.deepEqual(raw.rows,segments);assert.deepEqual(analyze(raw),read(j(out,'checks.json')));
 console.log('verified',id,raw.elapsedMs);
}
const [mode,...args]=process.argv.slice(2);
if(mode==='run')run(...args).catch(e=>{console.error(e);process.exitCode=2});
else if(mode==='verify')verify(...args);
else console.log('run D24R|D24R6 SHA256 31|90|1200 suffix | verify id');

