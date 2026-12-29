'use strict';
// Normal chapter, fresh isolated storage. Only hitch replays replace frame scheduling.
// No fixture, teleports, scenario loads, state writes or simulated time in the soak.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,sha,put}=require('../../GameChecker/core/model.cjs');
const {distribution}=require('../../GameChecker/core/timing.cjs');
const [target,hash,id,mode]=process.argv.slice(2);
const root=path.dirname(home),j=path.join,dir=j(root,'Quality/evidence',id);
assert.match(id,/^R6-[\w-]+$/);assert.ok(['D24R6','D24R68'].includes(target));
assert.ok(['hitch','31','1200'].includes(mode));
const source=j(root,target,'dist/river.html'),hitch=mode==='hitch';
assert.equal(fileSha(source),hash);const seam='/* SX QA SEAM */',html=fs.readFileSync(source,'utf8');
assert.equal(html.split(seam).length,2);
const tree=frozen();assert.equal(tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
function observe(hitch){
 const pending=[],dir=V(),original=frameSX;
 let prev;
 frameSX=function(t){
   const start=performance.now();
   original(t);
   if(!sx.run24)return;
   camera.getWorldDirection(dir);
   const p=sx.player,off=Math.atan2(dir.x,dir.z)-p.view,c=camera.position;
   pending.push([t,prev==null?0:t-prev,performance.now()-start,sx.tick,sx.run24,sxPage||'',!!document.hidden,
     p.hp,p.view,Math.atan2(Math.sin(off),Math.cos(off)),p.pitch+Math.asin(dir.y),
     tpsRig.sight,camera.fov,c.x,c.y,c.z,tpsRig.hit||'',hero.visible,renderer.info.memory.geometries,
     renderer.info.memory.textures,p.bound,!!document.pointerLockElement,p.x,p.z,performance.memory?.usedJSHeapSize||0]);
   prev=t;
 };
 window.read68=()=>pending.splice(0);
 if(!hitch)return;
 let frame;
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=cb=>{
  if(cb!==frameSX)return raf.call(window,cb);
  if(frame)throw Error('Duplicate frame');
  frame=cb;return -1;
 };
 window.pump68=()=>{const f=frame;frame=null;f(performance.now());return window.read68()};
 window.look68=dx=>{
  if(!document.pointerLockElement)throw Error('Expected virtual lock');
  document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:dx,movementY:0}));
 };
}
const variant=process.argv[6];
assert.ok(['skip','hold','hud','ink','svg','dot','plain','inspect'].includes(variant)&&mode==='31');
function split68(variant){
 const fade=r6NearHero;
 const before=hudSX;
 if(variant==='skip')r6NearHero=function(){if(tpsRig.cover>=.999)return;return fade()};
 if(variant==='hold')r6NearHero=function(){if(tpsRig.cover>=.999&&tpsRig.focus<.001)return fade(true);return fade()};
 if(variant==='hud')document.head.append(Object.assign(document.createElement('style'),{textContent:'#sxHud.r68Reading::before,#sxHud.r68Reading::after,#sxHud.r68Reading *::before,#sxHud.r68Reading *::after{display:none!important}'}));
 if(variant==='ink')document.head.append(Object.assign(document.createElement('style'),{textContent:'#sxHud.r68Reading::before{filter:none!important}'}));
 if(variant==='svg')document.head.append(Object.assign(document.createElement('style'),{textContent:`#sxHud.r68Reading::before{filter:none!important;background:center/100% 100% no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 310 195' preserveAspectRatio='none'%3E%3Cpath fill='none' stroke='%23251d12' stroke-width='4' vector-effect='non-scaling-stroke' d='M2 17V2H17M293 2H308V17M308 178V193H293M17 193H2V178'/%3E%3Cpath fill='none' stroke='%23ffdf98' stroke-width='2' vector-effect='non-scaling-stroke' d='M2 17V2H17M293 2H308V17M308 178V193H293M17 193H2V178'/%3E%3C/svg%3E")!important}`}));
 if(['dot','plain'].includes(variant)){
  sxHud.insertAdjacentHTML('beforeend','<span class="r68Edges" aria-hidden="true"><i></i><i></i><i></i><i></i></span>');
  document.head.append(Object.assign(document.createElement('style'),{textContent:`#sxHud.r68Reading::before{display:none!important}
#sxHud.r68Reading>.r68Edges{position:absolute;pointer-events:none;left:50%;top:50%;transform:translate(-50%,-50%);width:clamp(130px,40vmin,310px);height:clamp(85px,25vmin,195px)}
.r68Edges>i{display:none}
.r68Reading>.r68Edges>i{display:block;position:absolute;width:15px;height:15px;border:2px solid #ffdf98}
.r68Edges>i:nth-child(1){left:0;top:0;border-width:2px 0 0 2px}
.r68Edges>i:nth-child(2){right:0;top:0;border-width:2px 2px 0 0}
.r68Edges>i:nth-child(3){right:0;bottom:0;border-width:0 2px 2px 0}
.r68Edges>i:nth-child(4){left:0;bottom:0;border-width:0 0 2px 2px}`+(variant==='dot'?`#sxRet:not(.blocked){box-shadow:none!important;border-radius:0!important}
#sxRet.aim:not(.blocked):before,#sxRet.aim:not(.blocked):after{content:"";display:block;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:21px;height:5px;border:solid white;border-width:0 5px}
#sxRet.aim:not(.blocked):after{transform:translate(-50%,-50%) rotate(90deg)}`:'')}));
 }
 const stats=[];
 window.stats68=stats;
 let last='',first;
 const r=sxRender;
 sxRender=function(dt){
  const now=performance.now(),start=first??=now;
  r(dt);
  const key=[hero.visible,tpsRig.focus>=.001,tpsRig.sight>.001,renderer.info.programs.length,tpsRig.cover<.999].join('-');
  if(key!==last||dt>.079)stats.push([now-start,sx.tick,key,dt,performance.now()-now,renderer.info.render.calls]);
  last=key;
 };
 stats.push(['launch',hero.visible,renderer.info.programs.length,renderer.info.render.calls]);
}
const body=html.replace(seam,()=>';('+observe.toString()+')('+hitch+');('+split68.toString()+')('+JSON.stringify(variant)+');');
const meta={id,mode,target,tree,sha256:hash,probe:sha(body),driver:fileSha(__filename),...inputPolicy,
 columns:'time dt cpu tick run page hidden hp view yawError pitchError sight fov x y z hit visible geometries textures bound locked playerX playerZ heap',errors:[]};
const rows=[],inputs=[];
const append=(name,x)=>fs.appendFileSync(j(dir,name+'.jsonl'),JSON.stringify(x)+'\n');
const snap=async(p,n)=>p.screenshot({path:j(dir,n+'.jpg'),quality:88});
async function hitchReplay(p,press){
 const step=async dt=>{
  await p.clock.runFor(dt);
  const v=await p.evaluate(()=>pump68());assert.equal(v.length,1);
  rows.push(v[0]);return v[0];
 };
 const checks=[];
 for(let i=0;i<25;i++)await step(16);
 for(const ms of [16,50,83,150,200,400]){
  for(const aim of [true,false]){
   const start=rows.at(-1);
   await press('press','KeyX');
   await p.evaluate(dx=>look68(dx),aim?24:-24);
   const f=await step(ms),tag=(aim?'raise':'lower')+'-'+ms;
   if(ms===200)await snap(p,tag+'-first');
   for(let i=0;i<37;i++)await step(16);
   const last=rows.at(-1);
   if(ms===200)await snap(p,tag+'-settled');
   const advance=(f[11]-start[11])/(Number(aim)-start[11]);
   const expected=1-Math.pow(.05,Math.min(ms,50)/(aim?220:240));
   const ok=Math.abs(advance-expected)<1e-6&&Math.abs(f[8]-start[8])>.01&&Math.abs(last[11]-Number(aim))<.002&&Math.abs(f[8]-last[8])<1e-6&&f[1]===ms;
   checks.push({tag,advance,expected,start:start[11],first:f[11],end:last[11],yaw:f[8]-start[8],ok});
  }
 }
 append('frames',rows);return checks;
}
async function continuous(p,press){
 const start=Date.now(),seconds=Number(mode);
 let pulse=0,mark=0,first;
 const sample=async()=>{
  const data=await p.evaluate(()=>read68());if(!data.length)return;
  rows.push(...data);append('frames',data);
  first??=data[0][0];
  const f=data.at(-1),ms=f[0]-first;
  if(ms>=mark){
   const progress={ms,tick:f[3],frames:rows.length,hp:f[7],menu:f[5],run:f[4],bound:f[20]};
   append('progress',progress);console.log(progress);mark+=60000;
  }
  if(f[5]||f[6]||f[4]!==rows[0][4])throw Error('Chapter interrupted '+JSON.stringify(f));
 };
 await press('press','KeyB');
 const schedule=[[3800,'down','ArrowRight'],[7550,'up','ArrowRight'],[8500,'press','KeyX'],[10400,'press','KeyX'],
 [11700,'down','ArrowLeft'],[15450,'up','ArrowLeft'],[18000,'press','KeyE'],[19500,'press','KeyE']];
 do{
  const [ms,event,key]=schedule[pulse%schedule.length],at=ms+20000*Math.floor(pulse/schedule.length);
  const elapsed=Date.now()-start;
  if(elapsed>=at){await press(event,key);pulse++}
  await p.waitForTimeout(Math.max(1,Math.min(900,at-elapsed)));
  await sample();
  if(Date.now()-start>seconds*1000+10000)throw Error('Frame clock stalled');
 }while(!rows.length||rows.at(-1)[0]-first<seconds*1000);
 const dur=rows.at(-1)[0]-first,wall=Date.now()-start;
 const gaps=rows.slice(1).map(f=>f[1]);
 meta.duration=dur;meta.wall=wall;meta.frameTime=distribution(gaps);
 meta.slow=rows.filter(f=>f[1]>=80).map(f=>f.slice(0,4));
 for(const [key,i] of [['geometry',18],['textures',19],['heap',24],['cpu',2]]){
  const v=rows.map(f=>f[i]);meta[key]={first:v[0],last:v.at(-1),max:v.reduce((a,b)=>Math.max(a,b)),middle:v[Math.floor(v.length/2)]};
 }
 return [{tag:'elapsed',ok:dur>=seconds*1000&&wall>=seconds*1000-200},
 {tag:'continuous',ok:rows.every((f,i)=>!f[5]&&!f[6]&&f[4]===rows[0][4]&&(!i||f[3]>=rows[i-1][3]))},
 {tag:'active',ok:rows.at(-1)[3]>seconds*25&&rows.at(-1)[20]&&rows.some(f=>f[11]>.98)&&rows.some(f=>Math.abs(f[8]-rows[0][8])>2)},
 {tag:'storage',ok:meta.geometry.last<=meta.geometry.middle+10&&meta.textures.last<=meta.textures.middle+5}];
}
async function main(){
 fs.mkdirSync(dir);
 await withWorkspace(home,j(root,'.m9-work'),async()=>{
  const {env,chromium}=environment(),browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
   const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
   p.on('pageerror',e=>meta.errors.push(e.message));p.on('crash',()=>meta.errors.push('crash'));
   const url='http://checker.invalid/index.html';
   if(hitch){
    await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
   }
   await p.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
   await p.goto(url);
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
   const b=await p.locator('[data-page="new"]').boundingBox();
   await p.mouse.click(b.x+b.width/2,b.y+b.height/2);
   const press=async(event,key)=>{
    const msg={event,key,wall:Date.now(),sample:rows.length};
    await p.keyboard[event](key);inputs.push(msg);append('inputs',msg);
   };
   meta.started=new Date();put(j(dir,'config.json'),meta);
   const checks=await (hitch?hitchReplay(p,press):continuous(p,press));
   meta.finished=new Date();
   for(const [k,i] of [['yawResidual',9],['pitchResidual',10]])meta[k]=rows.reduce((a,b)=>Math.max(a,Math.abs(b[i])),0);
   meta.variant=variant;meta.passes=await p.evaluate(()=>stats68);meta.frames=rows.length;meta.last=rows.at(-1);
   checks.push({tag:'orientation',ok:meta.yawResidual<1e-5&&meta.pitchResidual<1e-5},
   {tag:'foreground',ok:rows.every(f=>!f[6]&&f[21])},{tag:'errors',ok:!meta.errors.length});
   assert.equal(fileSha(source),hash);assert.equal(frozen(),tree);
   put(j(dir,'checks.json'),{...meta,checks});
   put(j(dir,'manifest.json'),Object.fromEntries(fs.readdirSync(dir).map(n=>[n,fileSha(j(dir,n))])));
   console.log(id,checks.length,checks.filter(x=>!x.ok).map(x=>x.tag));
   if(checks.some(x=>!x.ok))process.exitCode=1;
  }finally{await browser.close()}
 },{isolateTemp:true})
}
main().catch(e=>{console.error(e);process.exitCode=2});
