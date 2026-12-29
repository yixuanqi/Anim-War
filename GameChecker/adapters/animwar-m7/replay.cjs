'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {host,home}=require('./session.cjs');
const {parse,execute,put}=require('../../core/play.cjs');
const {sha,slug,read,fileSha,evidencePath}=require('../../core/model.cjs');
function observe(){
  const p=sx.player,w=sx.river,vis=q=>{const el=document.querySelector(q);return el?.getClientRects().length?el.innerText:''};
  return {tick:sx.tick,time:timeSX(),x:+p.x.toFixed(3),z:+p.z.toFixed(3),hp:Math.ceil(p.hp),
    energy:+p.energy.toFixed(2),bleed:!!p.bleed,wet:w.wet,inWater:riverWet24(p),layer:p.layer,side:w.side,phase:w.phase,
    finish:w.finish||0,journey:w.journey.map(j=>[j.by,j.to,j.tick]),ammo:p.ammo,page:sxPage,
    area:vis('#sxTime'),state:vis('#sxState'),tip:vis('#sxTip'),cmd:vis('#sxCmd'),panel:vis('#sxPage'),sense:vis('#sxSense'),
    events:sxLog.filter(e=>['wet24','pistol','hurt','cross24','fork24','bridgeWarn','bridgeHit','bridgeClosed','take','retreat24'].includes(e.type))
      .map(e=>[e.tick,e.type])};
}
async function replay(srv,dir,id){
  const source=read(evidencePath(dir,'result.json'));
  assert.equal(source.id,id);assert.equal(source.sha256,srv.digest);assert.deepEqual(source.errors,[]);
  const ctx=await srv.browser.newContext({viewport:source.viewport,serviceWorkers:'block',deviceScaleFactor:1});
  const url='http://play.invalid/index.html',seam='/* SX QA SEAM */';
  const html=srv.source.replace(seam,()=>';window.seeM7='+observe.toString()+';');
  const samples=[],errors=[];
  try{
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort());
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await page.goto(url);await page.clock.runFor(source.warmup);
    for(const r of source.rows){
      assert.equal(r.seq,samples.length);assert.equal(fileSha(evidencePath(dir,r.file)),r.digest);
      if(r.seq){
        assert.deepEqual(parse(r.input),r.ops);await execute(page,r.ops);
      }
      const frame=sha(await page.screenshot({type:'jpeg',quality:82}));
      const state=r.seq?await page.evaluate(()=>window.seeM7()):null;
      samples.push({seq:r.seq,frame,same:r.digest===frame,state});
      if(!r.seq||r.seq%10===0)console.log(id,r.seq,state?.tick,samples.filter(s=>s.same).length);
    }
    assert.deepEqual(errors,[]);
    put(srv.out,id+'.json',{id,version:'W',sha256:srv.digest,driver:fileSha(__filename),
      reference:fileSha(path.join(dir,'result.json')),browser:srv.browser.version(),samples,errors});
    console.log(id,'逐图一致',samples.filter(s=>s.same).length,'/',samples.length);
  }finally{await ctx.close()}
}
if(require.main===module){
  const [out,from,...ids]=process.argv.slice(2);
  host(out,async srv=>{
    for(const id of ids){
      assert.match(id,/^[A-Z]$/);
      const dir=path.join(home,'reports',slug(from),id);
      await replay(srv,dir,id);
    }
  }).catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=2});
}
module.exports={replay};
