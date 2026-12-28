'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {sum}=require('./check.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'evidence/perf');
const opts=process.argv.slice(2).join('')||'AB';
const errors=[];
function adapter(){
 function capture(){
  const info=renderer.info, counts={nodes:0,meshes:0};
  scene.traverse(el=>{counts.nodes++;if(el.isMesh)counts.meshes++});
  return {...counts,geometries:info.memory.geometries,textures:info.memory.textures,programs:info.programs.length,
    timelines:typeof gsap==='undefined'?null:gsap.globalTimeline.getChildren(true,true,true).length,
    lost:renderer.getContext().isContextLost(),saves:window.localStorage.length};
 }
 function step(n){
   for(let j=0;j<n;j++)stepSX();
   sxRender(1/30);
 }
 function interact(i){
   const d=freshSX();
   Object.assign(d.player,{x:2.62,z:13.10,view:0,yaw:0,stance:0,prone:0});
   beginSX(d);inputSX('KeyF');inputSX('KeyF',false);step(9);
   if(!m6Job||m6Job.id!=='parts')throw Error('Box action not started');
   const closing=i%3;
   if(closing===0){
     inputSX('KeyA');step(2);inputSX('KeyA',false);
     if(m6Job||sx.bag.flask)throw Error('Incomplete action committed');
     return 'cancel';
   }
   step(20);inputSX('KeyF');inputSX('KeyF',false);step(12);
   if(!m6Job||m6Job.id!=='partssearch')throw Error('Search not started');
   if(closing===1){
      panelSX('pause');return 'restart';
   }
   step(50);
   if(m6Job||!sx.bag.flask||sx.bag.water!==2)throw Error('Search did not give exactly one item');
   return 'complete';
 }
 window.__stress6=i=>{
  sxMute=true;
  const job=typeof m6Tick==='function'?interact(i):null;
  beginSX(freshSX());
  if(job&&(m6Job||sx.bag.flask||sx.bag.water!==1))throw Error('Cross-run state');
  const times=[80,480,1070,1800,3000,5300,5610,6000,6300,6510,6900,7500,8900,9950,10800,11050,11340];
  const results=[];
  for(let t of times){
    step(t-sx.tick);
    if(sx.tick!==t||sxPage||sxHold)throw Error('Unable to complete schedule');
    results.push([sx.tick,sx.door.phase,sx.truck.phase,sx.truck.loaded,sx.units[5].job]);
  }
  const rec={job,results,events:sxLog.filter(e=>['hammer','doorOff','patientLift','patientSafe','depart','yardExit'].includes(e.type)).map(e=>[e.type,e.tick]),
      hp:sx.player.hp,loaded:sx.truck.loaded,truck:sx.truck.phase,door:sx.door.phase,crew:sx.units.filter(e=>e.gone).map(e=>e.id)};
  panelSX('pause');
  rec.resources=capture();
  return rec;
 };
}
async function execute(browser,k){
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
 const bytes=fs.readFileSync(path.join(root,k,'dist/shuangxi.html'));
 const rec={k,sha256:sum(bytes),browser:browser.version(),cycles:[],errors:[]};
 try{
   const modified=bytes.toString().replace('/* SX QA SEAM */',()=>';('+adapter.toString()+')();');
   page.on('pageerror',err=>rec.errors.push(err.message));
   await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:modified}));
   await page.goto('https://local-stability.invalid/');
   const client=await page.context().newCDPSession(page);
   await client.send('Performance.enable');
   for(let i=0;i<10;i++){
     const row=await page.evaluate(n=>window.__stress6(n),i);
     await client.send('HeapProfiler.collectGarbage');
     const metrics=Object.fromEntries((await client.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
     row.heap=metrics.JSHeapUsedSize;row.listeners=metrics.JSEventListeners;
     rec.cycles.push(row);
     assert.equal(row.hp,52);assert.equal(row.loaded,12);
     assert.equal(row.truck,'gone');assert.equal(row.door,'bed');assert.equal(row.resources.lost,false);
     assert(Number.isInteger(row.resources.saves)&&row.resources.saves<=3&&row.resources.saves>0);assert.equal(row.events.length,6);assert.deepEqual(row.events,rec.cycles[0].events);assert.deepEqual(row.crew,['driver','oak']);
     if(k==='B'){assert.equal(row.resources.timelines,0);assert(row.job)}
   }
   const compare=rec.cycles.slice(2);
   for(const key of ['geometries','textures','meshes','nodes','programs','timelines','saves']){
     const all=compare.map(row=>row.resources[key]);
     assert.equal(new Set(all).size,1,'Non-stabilized '+key+' '+all.join(','));
   }
   assert.equal(new Set(compare.map(r=>r.listeners)).size,1);
   assert.equal(rec.errors.length,0);
   const f=compare[0],l=compare.at(-1);
   rec.summary={steps:113400,heapFirst:f.heap,heapLast:l.heap,heapDelta:l.heap-f.heap,resources:l.resources,listeners:l.listeners};
   rec.ok=true;
   console.log(k,rec.summary);
 }catch(err){
   rec.errors.push(err.message);throw err;
 }finally{
   fs.writeFileSync(path.join(out,'stability-'+k+'.json'),JSON.stringify(rec,null,1));
   await page.close();
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-precise-memory-info','--enable-gpu']});
 try{for(const k of opts)await execute(browser,k)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});