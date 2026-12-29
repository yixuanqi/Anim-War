'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {host,home}=require('./session.cjs');
const {parse,execute,put}=require('../../core/play.cjs');
const {sha,fileSha,slug,read,evidencePath}=require('../../core/model.cjs');

// Reuse the chapter and the blind player's keyboard timings. The clean control
// replaces four F presses with equal waits, including A13's out-of-range one.
const branches={
  original:{},
  retry:{17:'f;wait 1000'},
  clean:{13:'w+a 1150;wait 80',14:'w 1220;wait 80',15:'c;wait 80',16:'wait 900;wait 360',17:'f;wait 1000'}
};
function sequence(rows,name){
  assert.ok(Object.hasOwn(branches,name));
  const end=name==='original'?18:17;
  assert.ok(rows.length>end);
  return rows.slice(0,end+1).map((r,seq)=>{
    assert.equal(seq,r.seq);
    if(seq)assert.deepEqual(parse(r.input),r.ops);
    const input=branches[name][seq]??r.input;
    return {seq,input,ops:seq?parse(input):[]};
  });
}
// Installed only at the existing in-memory QA seam. Capture state after the
// game's own animation callback. Do not change controls, clock, state or HUD.
function inspect(){
  const ticks=[];
  const vis=sel=>{
    const el=document.querySelector(sel);
    return el?.getClientRects().length?el.innerText:'';
  };
  function state(){
    const p=sx.player;
    return {tick:sx.tick,x:p.x,z:p.z,stance:p.stance,prone:+p.prone.toFixed(6),crouch:+p.crouch.toFixed(6),
      tipTime:+sxTipTime.toFixed(4),job:m6Job?.id||'',lid:sx.m6.meds,gauze:!!sx.bag.gauze,
      state:vis('#sxState b'),tip:vis('#sxTip'),cmd:vis('#sxCmd')};
  }
  function collect(){
    if(ticks.at(-1)?.tick!==sx.tick)ticks.push(state());
    requestAnimationFrame(collect);
  }
  window.boxM7={state,start:collect,read:()=>({ticks,events:sxLog.filter(e=>
    ['objectStart','objectEnd','interruptedObject','take'].includes(e.type))})};
}
async function trial(srv,source,round,name){
  const {browser,out}=srv,url='http://play.invalid/index.html',seam='/* SX QA SEAM */';
  const ctx=await browser.newContext({viewport:source.viewport,deviceScaleFactor:1,serviceWorkers:'block'});
  const rows=[],errors=[],images=[];
  try{
    assert.equal(srv.source.split(seam).length,2);
    const html=srv.source.replace(seam,()=>';('+inspect.toString()+')();');
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',r=>{
      if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push(r.request().url());return r.abort();
    });
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await page.goto(url);
    const empty=await page.evaluate(()=>!localStorage.length&&!sessionStorage.length);
    assert.ok(empty);
    await page.clock.runFor(source.warmup);
    const state=()=>page.evaluate(()=>window.boxM7.state());
    const capture=async(file)=>{
      const bytes=await page.screenshot({type:'jpeg',quality:82});
      const digest=sha(bytes);
      if(file&&round===1){
        fs.writeFileSync(path.join(out,file),bytes,{flag:'wx'});
        images.push({file,digest});
      }
      return digest;
    };
    let ms=0;
    for(const {seq,input,ops} of sequence(source.rows,name)){
      if(seq===14)await page.evaluate(()=>window.boxM7.start());
      const steps=[];
      for(const op of ops){
        const before=seq>=13?await state():null;
        await execute(page,[op]);ms+=op.ms;
        if(seq>=13){
          const after=await state();
          const frame=name!=='original'&&seq===17&&op.keys.includes('KeyF')?await capture(name+'-start.jpg'):undefined;
          steps.push({op,before,after,frame});
        }
      }
      const frame=await capture(name!=='original'&&seq>=16?name+'-'+seq+'.jpg':null);
      rows.push({seq,input,ms,frame,same:frame===source.rows[seq].digest,steps});
    }
    const {ticks,events}=await page.evaluate(()=>window.boxM7.read());
    assert.deepEqual(errors,[]);
    return {round,name,empty,rows,ticks,events,images,errors};
  }finally{await ctx.close()}
}
async function collect(srv,from){
  const dir=path.join(home,'reports',slug(from),'A'),file=evidencePath(dir,'result.json'),source=read(file);
  assert.equal(source.id,'A');assert.equal(source.version,'W');assert.equal(source.sha256,srv.digest);
  assert.deepEqual(source.errors,[]);assert.ok(source.empty);
  for(const r of source.rows.slice(0,19))assert.equal(fileSha(evidencePath(dir,r.file)),r.digest);
  const result={version:'W',sha256:srv.digest,driver:fileSha(__filename),reference:fileSha(file),from,
    browser:srv.browser.version(),viewport:source.viewport,warmup:source.warmup,started:new Date().toISOString(),trials:[]};
  for(let round=1;round<=3;round++)for(const name of Object.keys(branches)){
    srv.space();
    const t=await trial(srv,source,round,name);
    result.trials.push(t);
    console.log(round,name,'frames equal',t.rows.filter(r=>r.same).length,'/',t.rows.length);
    for(const r of t.rows.slice(14))for(const s of r.steps){
      const {tick,prone}=s.before;
      console.log(r.seq,s.op.keys.join('+'),tick,prone,'->',s.after.tick,s.after.tip,s.after.cmd);
    }
  }
  result.ended=new Date().toISOString();
  put(srv.out,'box.json',result);
}
if(require.main===module){
  const [out,from='M7-blind']=process.argv.slice(2);
  assert.match(slug(out),/^M7-box/);
  host(out,srv=>collect(srv,from)).catch(e=>{console.error(e.stack?.slice(0,900));process.exitCode=2});
}
module.exports={sequence,collect};
