'use strict';
// Supplemental coverage of conflicts across two unmodified normal chapters,
// plus a fixed-step, real-frame movie of the M6 keyboard sequence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {slug,fileSha,sha}=require('../../GameChecker/core/model.cjs');
const {plans,inspect}=require('../../GameChecker/adapters/animwar-m6/confirm.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [tag,entry]=process.argv.slice(2),out=path.join(root,'Quality/evidence',slug(tag));
const source=fs.readFileSync(entry,'utf8'),url='http://checker.invalid/index.html';
const {env,chromium}=environment(),checks=[];
function check(id,ok,detail){checks.push({id,ok,detail});console.log(id,ok)}
async function safe(browser,html,fn,viewport={width:900,height:620}){
 const ctx=await browser.newContext({serviceWorkers:'block',viewport});
 const errors=[];
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 await ctx.route('**/*',r=>r.request().isNavigationRequest()&&r.request().url()===url?
  r.fulfill({contentType:'text/html; charset=utf-8',body:html}):(errors.push(r.request().url()),r.abort()));
 try{await fn(ctx);assert.deepEqual(errors,[])}finally{await ctx.close()}
}
async function dual(browser,scenario){
 await safe(browser,source,async ctx=>{
  const a=await ctx.newPage();
  await a.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await a.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  const open=async p=>assert.equal(sha(await (await p.goto(url)).body()),sha(source));
  const act=(p,n)=>p.locator('button[data-page="'+n+'"]').click({timeout:5000});
  const read=async p=>p.evaluate(()=>{
   const k='animwar.shuangxi.d24.tps.banks.chapter.D',head=localStorage.getItem(k);
   const data=[head,...['.0','.1','.history'].map(s=>localStorage.getItem(k+s))];
   const items=data.slice(1).map(j=>JSON.parse(j));
   const live=items[+head];
   return {data,head,run:live?.run24,tick:live?.tick,ticks:items.map(s=>s?.tick??null),note:document.querySelector('#sxPage aside')?.innerText};
  });
  async function advance(p,n){
   for(let i=0;i<n;i++)await p.clock.fastForward(200);
   await p.keyboard.press('m');
   assert.ok(await p.locator('button[data-page=back]').isVisible());
   const {data,...r}=await read(p);return {...r,hash:sha(JSON.stringify(data))};
  }
  await open(a);assert.ok(await a.evaluate(()=>!localStorage.length));
  await act(a,'new');const start=await advance(a,4);
  const b=await ctx.newPage();await open(b);await act(b,'load');
  const shared=await advance(b,0);
  assert.equal(shared.tick,start.tick);
  await act(a,scenario==='another'?'new':'back');
  const next=await advance(a,9);
  assert.ok(start.tick>0&&next.tick>start.tick&&(next.run===start.run)===(scenario!=='another'));
  await act(b,'back');
  const prior=await advance(b,scenario==='earlier'?2:16);
  await b.screenshot({path:path.join(out,scenario+'.jpg'),quality:88});
  await act(b,'back');
  const retry=await advance(b,4);
  check('conflict/'+scenario,[prior,retry].every(s=>s.hash===next.hash&&s.note&&s.note!==start.note),{start,next,prior,retry});
 });
}
function place(){
 sxMute=true;
 const d=freshSX(),p=d.player;
 Object.assign(p,{x:16,z:-30.95,yaw:Math.PI,view:Math.PI,stance:0,crouch:0,prone:0});
 beginSX(d);
 window.tickShot=move=>{
  if(move){stepSX();sxRender(SX_STEP)}
  const obstacle=bodyBlockedSX(p,p.x,p.z);
  return {step:sx.tick,x:p.x,z:p.z,stance:p.stance,prone:p.prone,crouch:p.crouch,layer:p.layer,
   blocked:obstacle===true?'edge':obstacle?.id||'',yaw:p.yaw,view:p.view,keys:[...sxKeys],
   calls:renderer.info.render.calls,hud:!sxHud.hidden,page:sxPage};
 };
}
async function film(browser,tmp){
 const seam='/* SX QA SEAM */';assert.equal(source.split(seam).length,2);
 const html=source.replace(seam,()=>';('+place.toString()+')();');
 const plan=plans[1],frames=[];
 await safe(browser,html,async ctx=>{
  const p=await ctx.newPage();await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(url);
  for(let i=0;i<=plan.end;i++){
   frames.push(await p.evaluate(on=>window.tickShot(on),i!==0));
   const jpg=await p.screenshot({type:'jpeg',quality:89});
   fs.writeFileSync(path.join(tmp,'frame'+i+'.jpg'),jpg);
   if([0,26,55].includes(i))fs.writeFileSync(path.join(out,'board-'+i+'.jpg'),jpg);
   for(const [step,op,key] of plan.script)if(i===step)await p.keyboard[op](key);
  }
 },{width:1024,height:576});
 fs.writeFileSync(path.join(out,'board.json'),JSON.stringify({plan,frames}));
 const result=inspect(plan,frames);
 check('board/late',result.ok,result);
 const run=spawnSync(env.FFMPEG_PATH,['-v','error','-framerate','15','-i',path.join(tmp,'frame%d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',path.join(out,'board.mp4')],{windowsHide:true,encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
}
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async tmp=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  for(const scenario of ['earlier','later','another'])await dual(browser,scenario);
  await film(browser,tmp);
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({sha256:fileSha(entry),driver:fileSha(__filename),browser:browser.version(),checks},null,2));
  if(checks.some(c=>!c.ok))process.exitCode=1;
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});

