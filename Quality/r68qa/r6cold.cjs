'use strict';
// Diagnose first-use render stalls in an isolated copy. Never combine with
// the required uninterrupted real-time soak or change the delivered page.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {env,chromium}=require('../../GameChecker/core/run.cjs').environment();
const {sceneSource}=require('../../GameChecker/adapters/animwar-m5/soak.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {bind,folder}=require('./r6.cjs');
const [id,...modes]=process.argv.slice(2),out=folder(id),root=path.resolve(__dirname,'../..');
const hash=bind('D24R6'),file=path.join(root,'D24R68/dist/river.html');
const html=fs.readFileSync(file,'utf8');assert.equal(fileSha(file),hash);
fs.mkdirSync(out);
function probe(mode){
 window.records=[];
 const frame=renderer.render.bind(renderer);
 renderer.render=function(s,c){
  if(c!==camera||!tpsRig)return frame(s,c);
  const count=renderer.info.programs.length,t=performance.now();
  const r=frame(s,c);
  window.records.push({t,ms:performance.now()-t,tick:sx.tick,visible:hero.visible,cover:tpsRig.cover,intro:tpsRig.intro,pre:count,post:renderer.info.programs.length});
  return r;
 };
 window.startScenes=()=>{
  renderer.render(scene,camera);
  if(mode==='warm'&&hero.visible&&tpsRig){
   const saved=tpsRig.cover;tpsRig.cover=.997;
   const undo=r6NearHero();
   try{renderer.render(scene,camera)}finally{if(undo)undo();tpsRig.cover=saved}
  }
  window.setupM5();
 };
}
async function test(mode,n){
 assert.ok(['plain','warm'].includes(mode));
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
  page.on('pageerror',e=>errors.push(e.message));
  const url='http://checker.invalid/index.html';
  const body=html.replace('/* SX QA SEAM */',()=>';window.setupM5='+sceneSource(root)+';('+probe.toString()+')('+JSON.stringify(mode)+');');
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body}):r.abort());
  await page.goto(url);await page.waitForFunction(()=>!!window.startScenes);
  await page.evaluate(()=>startScenes());
  await page.exposeFunction('key',down=>page.keyboard[down?'down':'up']('ArrowRight'));
  const rows=await page.evaluate(async()=>{
   const next=()=>new Promise(r=>requestAnimationFrame(r));
   const sets=[];
   for(const until of [5500,3600]){
    const name=window.resetScene(),start=await next(),from=window.records.length;let t=start,down=false;
    while(t-start<until){
     t=await next();
     if(!down&&t-start>=650){await window.key(true);down=true}
     if(down&&t-start>=4350&&down!==2){await window.key(false);down=2}
    }
    if(down!==2)await window.key(false);
    sets.push({name,from,to:window.records.length})
   }
   return {sets,frames:window.records}
  });
  assert.deepEqual(errors,[]);
  const scene=rows.sets[1],f=rows.frames;
  const ix=f.findIndex((x,i)=>i>=scene.from&&x.visible&&!f[i-1].visible);
  assert.ok(ix>0);
  const summary={mode,ix,ms:f[ix].ms,delta:f[ix+1].t-f[ix].t,programs:[f[ix].pre,f[ix].post],peak:Math.max(...f.slice(scene.from).map(s=>s.ms)),start:[f[0].visible,f[0].cover,f[0].intro]};
  fs.writeFileSync(path.join(out,n+'-'+mode+'.json'),JSON.stringify(rows));
  console.log(JSON.stringify(summary));return summary
 }finally{await browser.close()}
}
(async()=>{
 const results=[];
 for(const [i,mode] of modes.entries())results.push(await test(mode,i));
 fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({hash,driver:fileSha(__filename),results},null,2))
})().catch(e=>{console.error(e);process.exitCode=2});
