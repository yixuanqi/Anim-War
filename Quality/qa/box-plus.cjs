'use strict';
// New cross-build test. Keep the historic verifier (which asserts the bug is
// present) intact. Run precisely the same three input tapes against both pages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {sha,fileSha,slug}=require('../../GameChecker/core/model.cjs');
const {execute,parse}=require('../../GameChecker/core/play.cjs');
const {sequence}=require('../../GameChecker/adapters/animwar-m7/box.cjs');
const {contradiction}=require('../../GameChecker/adapters/animwar-m7/box.test.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const driver=path.join(home,'adapters/animwar-m7/box.cjs');
const original=fs.readFileSync(driver,'utf8');
const origin=path.join(home,'reports/M7-blind/A');
const ref=path.join(origin,'result.json'),input=require(ref);
assert.equal(input.sha256,require('../../GameChecker/adapters/animwar-m3/probe.cjs').builds.W[1]);
for(const r of input.rows.slice(0,19))assert.equal(r.digest,fileSha(path.join(origin,r.file)));
const [tag,entry]=process.argv.slice(2),out=path.join(root,'Quality/evidence',slug(tag));
const {env,chromium}=environment(),source=fs.readFileSync(entry,'utf8'),checks=[];
const fixture={sha256:fileSha(entry),driver:fileSha(__filename),baseDriver:fileSha(driver),reference:fileSha(ref),
 warmup:input.warmup,offset:4,release:[],trials:[],checks};
async function align(page){
 const start=await page.evaluate(()=>performance.now());
 await page.clock.runFor(input.warmup+fixture.offset-start);
 assert.equal(await page.evaluate(()=>performance.now()),input.warmup+fixture.offset);
}
async function release(browser,name){
 const ctx=await browser.newContext({viewport:input.viewport,deviceScaleFactor:1,serviceWorkers:'block'});
 const errors=[],shots=[],url='http://play.invalid/index.html';
 try{
  await ctx.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({contentType:'text/html; charset=utf-8',body:source}):r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  assert.equal(sha(await(await p.goto(url)).body()),fixture.sha256);
  assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
  await align(p);let ms=0;
  for(const {seq,ops} of sequence(input.rows,name))for(const op of ops){
   await execute(p,[op]);ms+=op.ms;
   if((seq===16&&op.ms===360)||seq===17){
    const file=name+'-'+ms+'.jpg';
    const digest=sha(await p.screenshot({path:path.join(out,file),type:'jpeg',quality:85}));
    const [state,tip,cmd]=await p.evaluate(()=>['#sxState b','#sxTip','#sxCmd'].map(q=>{
     const e=document.querySelector(q);return e?.getClientRects().length?e.innerText:'';
    }));
    shots.push({seq,ms,file,digest,state,tip,cmd});
   }
  }
  assert.deepEqual(errors,[]);
  assert.equal(shots.length,3);assert.equal(shots[1].ms,41216);
  assert.match(shots[0].cmd,/掀开急救箱/);assert.match(shots[1].cmd,/掀开箱盖\s*9%/);
  assert.match(shots[2].cmd,/搜索急救箱/);assert.match(shots[2].tip,/箱盖已打开/);
  assert.ok(shots.every(s=>s.state.includes('蹲行')));
  return {name,shots,errors};
 }finally{await ctx.close()}
}
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async scratch=>{
 // Only extract the measurement, with the warm-up clock origin recorded and fixed.
 const begin=original.indexOf('function inspect()'),end=original.indexOf('async function collect(');
 assert.ok(begin>0&&end>begin);
 const body=original.slice(begin,end);
 assert.equal(body.split('await page.clock.runFor(source.warmup);').length,2);
 const trial=Function('assert','sequence','execute','sha','fs','path','align','"use strict";'+
  body.replace('await page.clock.runFor(source.warmup);','await align(page);')+';return trial;')(assert,sequence,execute,sha,fs,path,align);
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 const save=()=>fs.writeFileSync(path.join(out,'box.json'),JSON.stringify(fixture));
 try{
  for(const name of ['retry','clean']){fixture.release.push(await release(browser,name));save()}
  for(const round of [1,2,3]){
   const matched=[];
   for(const name of ['original','retry','clean']){
    requireSpace(home);
    const record=await trial({browser,out,source},input,round,name);fixture.trials.push(record);save();
    const {ticks,rows,events}=record;
    const seq=sequence(input.rows,name);assert.deepEqual(rows.map(r=>r.input),seq.map(r=>r.input));
    for(let i=1;i<ticks.length;i++)assert.equal(ticks[i].tick,ticks[i-1].tick+1);
    assert.equal(rows[15].steps[0].before.tick,1188);
    if(name!=='clean')for(const n of [14,15,16]){
     const p=rows[n].steps.find(s=>s.op.keys.includes('KeyF'));
     assert.ok(p.before.prone>.48);assert.equal(p.after.job,'');assert.match(p.after.tip,/伏得太低/);
    }
    const {before,after}=rows[17].steps.find(s=>s.op.keys.includes('KeyF')),k=name==='original'?1279:1231;
    assert.deepEqual([before.tick,before.job,before.prone,after.tick,after.job],[k,'',0,k+2,'meds']);
    assert.match(after.cmd,/掀开箱盖\s*9%/);
    for(const [event,t] of [['objectStart',k],['objectEnd',k+21]])
     assert.deepEqual(events.filter(e=>e.type===event&&e.detail.id==='meds'&&!e.detail.npc).map(e=>e.tick),[t]);
    assert.equal(rows[17].steps.at(-1).after.lid,1);
    if(name==='original'){
     assert.deepEqual(events.filter(e=>e.type==='objectStart'&&e.detail.id==='medssearch').map(e=>e.tick),[1311]);
     assert.deepEqual(events.filter(e=>e.type==='take'&&e.detail==='gauze').map(e=>e.tick),[1363]);
     assert.equal(rows[18].steps.at(-1).after.gauze,true);
    }else matched.push([rows[13].steps[0].before,before,after].map(s=>[s.tick,s.x,s.z,s.stance,s.prone,s.crouch,s.job,s.lid,s.cmd]));
    const conflicts=ticks.filter(contradiction).map(s=>s.tick);
    record.conflicts=conflicts;console.log(round,name,before.tick,before.z,conflicts.length);save();
   }
   assert.deepEqual(matched[0],matched[1]);
  }
  for(const name of ['original','retry','clean']){
   const rows=fixture.trials.filter(t=>t.name===name);
   const hud=fixture.release.find(r=>r.name===name)?.shots[1];
   checks.push({id:'meds-'+name,ok:rows.length===3&&rows.every(t=>!t.conflicts.length)&&!hud?.tip.includes('伏得太低'),
    conflicts:rows.map(r=>r.conflicts),hud});
  }
  save();if(checks.some(c=>!c.ok))process.exitCode=1;
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});

