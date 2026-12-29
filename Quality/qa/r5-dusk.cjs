'use strict';
// Supplement the six fixed M5 snapshots with a normal new chapter using
// only page keys and the game's own wait command. No clock or weather overrides.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha,put,slug,sha}=require('../../GameChecker/core/model.cjs');
const root=path.dirname(home),out=path.join(root,'Quality/evidence',slug(process.argv[2]||'R5-dusk'));
const file=path.join(root,'D24R/dist/river.html'),sha256=fileSha(file),tree=frozen(),url='http://r5.invalid/';
assert.equal(sha256,'9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe');
function peek(){
 const w=sx.river;
 return {tick:sx.tick,time:timeSX(),page:sxPage,hold:sxHold,wait:sxWait,why:sxTip,
  hp:sx.player.hp,energy:sx.player.energy,x:sx.player.x,z:sx.player.z,
  fog:scene.fog.density,sun:sun.intensity,sky:sky.intensity,truck:sx.truck.phase,
  phase:w.phase,fight:w.fightAt,warn:w.warnAt,impact:w.hitAt,closed:w.closedAt,
  events:sxLog.filter(x=>['bridgeWarn','bridgeHit','bridgeClosed','westFight'].includes(x.type))};
}
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const {env,chromium}=environment(),rows=[],errors=[];
 const text=fs.readFileSync(file,'utf8'),mark='/* SX QA SEAM */';
 assert.equal(text.split(mark).length,2);
 const body=text.replace(mark,()=>';window.peekR5='+peek.toString()+';');
 const b=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'});
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto(url);
  assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
  const start=Date.now();
  async function shot(input){
   const state=await p.evaluate(()=>window.peekR5());
   const image='day-'+rows.length+'.jpg';
   const digest=sha(await p.screenshot({path:path.join(out,image),quality:85}));
   rows.push({input,ms:Date.now()-start,image,digest,...state});
   fs.appendFileSync(path.join(out,'log.jsonl'),JSON.stringify(rows.at(-1))+'\n');
   console.log(state.time,state.tick,state.phase,state.fog,state.why);
  }
  await p.locator('[data-page=new]').click();
  await p.waitForTimeout(400);
  await shot('new');
  await p.keyboard.down('KeyW');await p.waitForTimeout(950);await p.keyboard.up('KeyW');
  await shot('W 950');
  await p.keyboard.press('KeyB');await p.waitForTimeout(4400);await shot('B');
  for(let i=0;i<13&&rows.at(-1).tick<21700&&!rows.at(-1).page;i++){
   await p.keyboard.press('KeyT');
   await p.waitForTimeout(240);
   await p.waitForFunction(()=>!window.peekR5().wait,null,{timeout:30000});
   await p.waitForTimeout(180);await shot('T');
  }
  const end=rows.at(-1);
  const checks=[
   {id:'walk',ok:Math.hypot(rows[1].x-rows[0].x,rows[1].z-rows[0].z)>0.2},
   {id:'dusk',ok:rows[0].sun>end.sun&&rows[0].fog<end.fog&&rows[0].sky>end.sky&&end.tick>=19800},
   {id:'bridge',ok:end.fight===15300&&end.warn===18720&&end.impact===18900&&end.closed===18900&&end.phase==='broken'}
  ];
  put(path.join(out,'checks.json'),{sha256,tree,driver:fileSha(__filename),instrumented:sha(body),browser:b.version(),...inputPolicy,rows,checks,errors});
  assert.deepEqual(errors,[]);if(checks.some(c=>!c.ok))process.exitCode=1;
 }finally{await b.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
