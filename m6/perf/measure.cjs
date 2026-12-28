'use strict';
// Run from the M6 package root. Never reads or modifies a user's profile.
// Fresh temporary browser, no --no-sandbox customization, user profile or network dependency.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sum,check}=require('./check.cjs');
const places=[
 ['过秤房',[19.65,4.45,16.95],[15.95,2.92,3.1],47],
 ['晒谷院',[12.7,12.9,22.2],[-2,1.4,0],54],
 ['修车棚',[-3.18,3.6,4.17],[3.1,2,13],54],
 ['柴房',[-4.12,5.33,4.62],[-12.85,2.24,.12],56],
 ['箱与路单',[15.89,2.64,2.28],[18.88,.9,-1.99],59],
 ['水塔与粮车',[-9.89,5.07,6.95],[7,2.6,-2.5],49]
];
const viewport={width:960,height:540},calibration=process.argv.includes('--baseline');
const root=path.resolve(__dirname,'..'),out=path.join(root,'evidence/perf'); fs.mkdirSync(out,{recursive:true});
const smoke=process.argv.includes('--quick');
const files={A:'A/dist/shuangxi.html',B:'B/dist/shuangxi.html',AB:'dist/Anim-War-M6-AB.html'};
const keys=calibration?['A']:['A','B','AB'],editions=keys.filter(k=>k!=='AB');
const outname=path.join(out,smoke?'timing-quick.json':calibration?'calibration.json':'measurements.json');
const chrome=process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const args=['--enable-precise-memory-info','--enable-gpu',...(os.platform()==='win32'?['--use-angle=d3d11']:[])];
const source={},data={
 calibration,views:places,artifacts:{},errors:[],viewport,
 machine:{platform:os.platform(),release:os.release(),architecture:os.arch(),cpu:os.cpus()[0].model,logicalCPUs:os.cpus().length,ramBytes:os.totalmem(),node:process.version,args},
 loads:[],staticInfo:[],staticSamples:[],dynamic:[],samplesPerView:4,seqs:calibration?1:3
};
for(const k of keys){
 const file=files[k],bytes=fs.readFileSync(path.join(root,file));source[k]=bytes.toString('utf8');
 data.artifacts[k]={file,bytes:bytes.length,sha256:sum(bytes)};
}
if(!calibration)assert.notEqual(data.artifacts.A.sha256,data.artifacts.B.sha256,'B is not yet built');
function observeLoad(comparison){
 if(window===window.top){
   const observer=new MutationObserver(()=>{
     if(comparison?document.body?.dataset.ready==='1':document.getElementById('loading')?.hidden){
       window.__m6Ready=performance.now();observer.disconnect();
     }
   });
   observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-ready']});
 }
 const epochNow=()=>performance.timeOrigin+performance.now();
 const old=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...args){
   const gl=old.call(this,type,...args);
   if(type.startsWith('webgl')&&gl&&!window.__m6Seen){
      window.__m6Seen=true;
      HTMLCanvasElement.prototype.getContext=old;
      const draws=['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'].filter(k=>typeof gl[k]==='function');
      for(const k of draws){
        let real=gl[k];
        gl[k]=function(...argv){
          const result=real.apply(this,argv);
          window.__firstGLBuffer??=[gl.drawingBufferWidth,gl.drawingBufferHeight];
          if(gl.drawingBufferWidth!==960||gl.drawingBufferHeight!==540)return result;
          for(const name of draws)delete gl[name];
          const firstWebGL=epochNow();
          requestAnimationFrame(()=>{
            const frame={firstWebGL,initialBuffer:window.__firstGLBuffer,firstRaf:epochNow(),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
                         frameHeap:performance.memory?.usedJSHeapSize||null};
            if(window===window.top)window.__m6Measured=frame;
            else window.top.postMessage({m6StartupSample:frame},'*');
          });
          return result;
        };
      }
   }
   return gl;
 };
 if(window===window.top)window.addEventListener('message',event=>{
   if(!window.__m6Measured&&event.data?.m6StartupSample)window.__m6Measured=event.data.m6StartupSample;
 });
}
function bench(views){
 const gl=renderer.getContext();
 const gpu=gl.getExtension('WEBGL_debug_renderer_info'),adapter=gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL)||gl.getParameter(gl.RENDERER);
 const size=()=>[gl.drawingBufferWidth,gl.drawingBufferHeight];
 function env(){
   return {renderer:adapter,software:/swiftshader|llvmpipe|software|warp|basic render/i.test(adapter),glVersion:gl.getParameter(gl.VERSION),ratio:renderer.getPixelRatio(),size:size(),shadow:sun.shadow.mapSize.toArray(),seed:sx.seed};
 }
 function ensure(){if(document.hidden||size().join()!=='960,540'||gl.isContextLost())throw Error('Page not visible or invalid WebGL canvas: '+size().join())}
 function work(v){
   ensure();
   const [name,eye,at,fov]=views[v];
   camera.position.set(...eye);camera.lookAt(...at);camera.fov=fov;camera.updateProjectionMatrix();
   hero.visible=false;sun.target.position.set(at[0],0,at[2]);sun.position.set(at[0]-23,36,at[2]+18);
   for(const fn of moving)fn(0,0);
   const pixel=new Uint8Array(4);
   const start=performance.now();
   renderer.render(scene,camera);
   gl.readPixels(480,270,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   const ms=performance.now()-start;
   return {view:v,ms,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,color:Array.from(pixel)};
 }
 let run=null;
 const frame0=frameSX,step0=stepSX;
 stepSX=function(){
   if(run){
     const k=sx.tick;
     const tap=code=>{inputSX(code);inputSX(code,false)};
     if(k===0)inputSX('KeyW');
     if(k===171){inputSX('KeyW',false);tap('KeyE')}
     if(k===180)lookSX(-123,0);
     if(k===231)lookSX(123,0);
     if(k===255){tap('KeyE');tap('KeyZ')}
     if(k===282)inputSX('KeyW');
     if(k===339){inputSX('KeyW',false);tap('KeyC')}
     if(k%30===0&&k<=360){
       const p=sx.player;
       run.trace.push({at:k,x:+p.x.toFixed(4),z:+p.z.toFixed(4),focus:sxFocus,stance:p.stance,hp:p.hp,
         units:sx.units.map(e=>[e.id,+e.x.toFixed(2),+e.z.toFixed(2),e.mode])});
     }
   }
   step0();
 };
 // Actual game loop and 30 Hz production simulation. Count only new render submissions.
 frameSX=function(t){
   let start=performance.now(),prev=renderer.info.render.frame;
   frame0(t);
   if(!run)return;
   const now=performance.now();
   if(document.hidden||sxPage||sxHold||gl.isContextLost()){
     const fail=run.fail;run=null;fail(Error('Frame interrupted: '+sxPage));return;
   }
   if(sx.tick>=60&&renderer.info.render.frame!==prev){
     const info=renderer.info.render;
     run.frames.push({at:sx.tick,t,wall:now,cpu:now-start,calls:info.calls,tris:info.triangles});
   }
   if(sx.tick>=361){
      const {finish,trace,frames,heap0}=run;run=null;
      const memory={heapBefore:heap0,heapAfter:performance.memory?.usedJSHeapSize||null,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries};
      const info={...env(),memory,frames,trace,status:sxPage,events:sxLog.map(e=>[e.tick,e.type])};
      panelSX('pause');finish(info);
   }
 };
 window.__bench6={work,env,start:()=>new Promise((finish,fail)=>{
   ensure();beginSX(freshSX());run={finish,fail,trace:[],frames:[],heap0:performance.memory?.usedJSHeapSize||null};
 })};
}
async function open(browser,k){
 const page=await browser.newPage({viewport,deviceScaleFactor:1});
 page.on('pageerror',e=>data.errors.push({k,message:e.message}));
 return page;
}
async function startup(browser,k,round){
 const p=await open(browser,k);
 try{
   await p.addInitScript(observeLoad,k==='AB');
   p.on('request',r=>{if(/^https?:/.test(r.url()))data.errors.push({k,message:'Unexpected network dependency during file startup'})});
   await p.goto(pathToFileURL(path.join(root,files[k])).href,{waitUntil:'load',timeout:30000});
   await p.waitForFunction(()=>window.__m6Measured&&window.__m6Ready,null,{timeout:16000});
   const rec=await p.evaluate(()=>{
      const rec=window.__m6Measured,nav=performance.getEntriesByType('navigation')[0];
      const paint=performance.getEntriesByType('paint');
      return {...rec,ready:window.__m6Ready,firstWebGL:rec.firstWebGL-performance.timeOrigin,firstRaf:rec.firstRaf-performance.timeOrigin,
       firstContentfulPaint:paint.find(e=>e.name==='first-contentful-paint')?.startTime??null,
       navigation:{loadEventEnd:nav.loadEventEnd,domComplete:nav.domComplete,domInteractive:nav.domInteractive}};
   });
   const cd=await p.context().newCDPSession(p);await cd.send('Performance.enable');
   const metrics=Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
   await cd.send('HeapProfiler.collectGarbage');
   const collected=Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
   data.loads.push({k,round,...rec,topFrameHeap:metrics.JSHeapUsedSize||null,heapAfterGC:collected.JSHeapUsedSize||null});
   console.log(k,round,'first rAF after WebGL draw',rec.firstRaf.toFixed(1),'ms');
   if(k==='AB'){
     const sw=[];
     for(let i=0;i<10;i++){
       const edition=i%2?'B':'A';
       const latency=await p.evaluate(async ed=>{
         const start=performance.now();
         document.getElementById(ed.toLowerCase()).click();
         do{
            await new Promise(resolve=>requestAnimationFrame(resolve));
            if(performance.now()-start>8000)throw Error('A/B switch timeout');
         }while(document.querySelector('#game')?.contentWindow?.deck?.edition!==ed);
         return performance.now()-start;
       },edition);
       sw.push({edition,latency});
     }
     await cd.send('HeapProfiler.collectGarbage');
     const stats=Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
     const buffers=await p.evaluate(()=>Array.from(document.querySelectorAll('iframe'),q=>{
       const c=q.contentDocument.querySelector('#field');
       return [q.id,c.width,c.height];
     }));
     const active=buffers.length;
     assert.equal(active,2);
     data.loads.at(-1).toggle={sw,heapAfterGC:stats.JSHeapUsedSize||null,active,buffers};
   }
 }finally{await p.close()}
}
async function approach(browser,k,round){
 const p=await open(browser,k),tag='/* SX QA SEAM */';
 assert.equal(source[k].split(tag).length,2);
 const payload=source[k].replace(tag,()=>';('+bench.toString()+')('+JSON.stringify(places)+');');
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:payload}));
 await p.goto('https://local-perf.invalid/');
 await p.waitForFunction(()=>typeof window.__bench6==='object',null,{timeout:12000});
 const env=await p.evaluate(()=>window.__bench6.env()); data.staticInfo.push({k,round,...env});
 console.log('WebGL',k,round,env.renderer,env.size,env.shadow);
 return p;
}
async function paired(browser,round){
 const pages={};
 const order=round%2?editions.slice().reverse():editions;
 try{
   for(const k of order)pages[k]=await approach(browser,k,round);
   const draw=(k,view)=>pages[k].evaluate(i=>window.__bench6.work(i),view);
   for(let v=0;v<places.length;v++)for(const k of order)await draw(k,v);
   for(let view=0;view<places.length;view++){
     const schedule=calibration?[0,0,0,0]:[0,1,1,0,1,0,0,1];
     for(const flip of schedule){
       const k=order[(flip+view)%order.length];
       const rec=await draw(k,view); data.staticSamples.push({k,round,...rec});
     }
   }
   for(const k of order){
     const p=pages[k];
     const run=await p.evaluate(()=>window.__bench6.start());
     data.dynamic.push({k,round,...run});
     const n=run.frames.length,ms=run.frames[n-1].t-run.frames[0].t;
     console.log(k,round,'rAF',n,ms.toFixed(1),((n-1)*1000/ms).toFixed(2),'fps');
   }
 }finally{for(const page of Object.values(pages))await page.close()}
}
async function main(){
 const b=await chromium.launch({executablePath:chrome,headless:true,args});
 data.machine.browser=b.version();
 try{
    if(smoke){await startup(b,'AB',0);return}
    for(let i=0;i<data.seqs;i++){
       const order=keys.slice(i).concat(keys.slice(0,i));
       for(const k of order)await startup(b,k,i);
       await paired(b,i);
    }
    data.ok=check(data,root);
 }finally{
   await b.close();
   fs.writeFileSync(outname,JSON.stringify(data,null,1));
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});