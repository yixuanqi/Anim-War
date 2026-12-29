'use strict';
// Isolate the warning with a stationary new chapter. Only press the existing
// bandage / wait keys. Whole-world events, camera and drawing are not skipped.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,sha,put}=require('../../GameChecker/core/model.cjs');
const j=path.join,root=path.dirname(home);
const [target,hash,id]=process.argv.slice(2);
assert.ok(['D24R6','D24R68'].includes(target));assert.match(id,/^R6-[a-zA-Z0-9-]+$/);
const dir=j(root,'Quality/evidence',id),source=j(root,target,'dist/river.html');
assert.equal(fileSha(source),hash);
const tree=frozen();assert.equal(tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
function probe(){
 const time=()=>performance.now();
 const frames=[],now=frameSX;
 let active;
 const wrap=(fn,key)=>function(...args){
   if(!active)return fn.apply(this,args);
   const t=time();
   try{return fn.apply(this,args)}finally{active[key]=(active[key]||0)+time()-t}
 };
 stepSX=wrap(stepSX,'world');r6Camera=wrap(r6Camera,'camera');
 breachView24=wrap(breachView24,'breach');hudSX=wrap(hudSX,'hud');
 renderer.render=wrap(renderer.render,'draw');
 const gl=renderer.getContext();
 const watch=['compileShader','createProgram','linkProgram','getProgramParameter','getUniformLocation','drawElementsInstanced','drawArraysInstanced'];
 for(const key of watch)if(typeof gl[key]==='function'){
   const fn=gl[key];
   gl[key]=function(...args){
     if(!active||sx.tick<18500)return fn.apply(this,args);
     const t=time();
     try{return fn.apply(this,args)}finally{
       const v=active.gl[key]??={calls:0,ms:0};v.calls++;v.ms+=time()-t;
     }
   }
 }
 frameSX=function(t){
   const t0=time();
   active={t,from:sx.tick,phase:sx.river.phase,wait:!!sxWait,programs:renderer.info.programs.length,gl:{}};
   try{return now(t)}finally{
    const row=active;active=null;
    Object.assign(row,{ms:time()-t0,tick:sx.tick,after:sx.river.phase,compiled:renderer.info.programs.length,
       geometries:renderer.info.memory.geometries,calls:renderer.info.render.calls,view:sx.player.view,xyz:camera.position.toArray(),
       eye:sx.player.pitch,px:sx.player.x,pz:sx.player.z,hp:sx.player.hp,menu:sxPage||'',pointer:!!document.pointerLockElement});
    frames.push(row)
   }
 };
 window.status68=()=>({tick:sx.tick,phase:sx.river.phase,waiting:!!sxWait,bound:sx.player.bound,hp:sx.player.hp,
   warn:sx.river.warnAt,run:sx.run24,hold:sxHold,page:sxPage||'',hidden:document.hidden});
 window.info68=()=>frames
}
const sourceText=fs.readFileSync(source,'utf8'),seam='/* SX QA SEAM */';
assert.equal(sourceText.split(seam).length,2);
const body=sourceText.replace(seam,()=>';('+probe.toString()+')();');
const doc={id,hash,tree,driver:fileSha(__filename),probe:sha(body),...inputPolicy,errors:[],input:[]};
async function run(){
 fs.mkdirSync(dir);
 const {env,chromium}=environment();
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
  p.on('pageerror',e=>doc.errors.push(e.message));p.on('crash',()=>doc.errors.push('crash'));
  const url='http://checker.invalid/index.html';
  await p.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto(url);
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
  await p.locator('[data-page=new]').click();
  const status=()=>p.evaluate(()=>status68());
  async function press(code){
    const state=await status();assert.ok(!state.page&&!state.hidden&&!state.hold,JSON.stringify(state));
    doc.input.push({code,state});await p.keyboard.press(code)
  }
  await press('KeyB');await p.waitForFunction(()=>status68().bound,null,{timeout:12000});
  const first=await status();
  for(let i=0;i<7;i++){
   await press('KeyT');
   await p.waitForFunction(()=>status68().waiting,null,{timeout:2500});
   if(i!==6)await p.waitForFunction(()=>!status68().waiting,null,{timeout:30000});
   else{
    await p.waitForFunction(()=>status68().tick>=18400,null,{timeout:30000});
    await press('KeyT');
   }
   console.log(i,(await status()).tick)
  }
  const pre=await status();assert.ok(!pre.waiting&&pre.tick<18680,JSON.stringify(pre));
  await p.waitForFunction(()=>status68().tick>=18935,null,{timeout:23000});
  const end=await status();
  const frames=await p.evaluate(()=>info68());put(j(dir,'frames.json'),frames);
  const k=frames.findIndex(f=>f.after==='warning'),f=frames[k];
  assert.ok(f);assert.equal(end.run,first.run);assert.equal(end.warn,18720);assert.equal(end.phase,'broken');
  assert.ok(f.from<18720&&f.tick>=18720&&!f.wait);
  const focus=frames.filter(s=>s.tick>=18600&&s.tick<18935);
  assert.ok(focus.every(r=>!r.wait&&r.pointer&&!r.menu&&r.view===f.view&&r.eye===f.eye&&r.px===f.px&&r.pz===f.pz));
  assert.deepEqual(doc.errors,[]);
  Object.assign(doc,{first,pre,end,peak:focus.reduce((u,v)=>v.ms>u.ms?v:u),warning:f,adjacentMs:frames[k+1].t-f.t,
   distance:Math.hypot(...f.xyz.map((v,i)=>v-frames[k-1].xyz[i])),count:focus.length});
  assert.equal(fileSha(source),hash);assert.equal(frozen(),tree);
  console.log(f,doc.adjacentMs,doc.distance);
  await p.context().close()
 }catch(e){doc.errors.push(e.stack);throw e}
 finally{await browser.close();put(j(dir,'checks.json'),doc);put(j(dir,'manifest.json'),Object.fromEntries(fs.readdirSync(dir).map(n=>[n,fileSha(j(dir,n))])))}
}
withWorkspace(home,j(root,'.m9-work'),run,{isolateTemp:true}).catch(err=>{console.error(err);process.exitCode=1});
