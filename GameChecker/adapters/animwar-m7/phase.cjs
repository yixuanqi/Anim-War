'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {host,home}=require('./session.cjs');
const {execute,parse,put}=require('../../core/play.cjs');
const {fileSha,sha,read,evidencePath,slug}=require('../../core/model.cjs');
async function diff(a,b,sharp){
  const [x,y]=await Promise.all([a,b].map(input=>sharp(input).removeAlpha().raw().toBuffer()));
  assert.equal(x.length,y.length);
  let error=0,n=0;
  for(let i=0;i<x.length;i++){
    const d=Math.abs(x[i]-y[i]);error+=d;
    if(d>8)n++;
  }
  return {mae:error/x.length,above8:n/x.length};
}
async function sample(srv,id,offset,last=9){
  assert.ok(Number.isInteger(offset)&&offset>=0&&offset<16);
  const sharp=require(require.resolve('sharp',{paths:[srv.env.GC_PLAYWRIGHT_MODULE]}));
  const dir=path.join(home,'reports','M7-blind',id);
  const source=read(evidencePath(dir,'result.json'));
  assert.equal(source.id,id);assert.equal(source.sha256,srv.digest);assert.deepEqual(source.errors,[]);
  const ctx=await srv.browser.newContext({viewport:source.viewport,serviceWorkers:'block',deviceScaleFactor:1});
  const url='http://play.invalid/index.html',errors=[],samples=[];
  try{
    await ctx.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({contentType:'text/html; charset=utf-8',body:srv.source}):r.abort());
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await page.goto(url);
    const start=await page.evaluate(()=>[performance.now(),Date.now(),localStorage.length,sessionStorage.length]);
    assert.deepEqual(start.slice(2),[0,0]);
    await page.clock.runFor(source.warmup+offset-start[0]);
    for(const r of source.rows.slice(0,last+1)){
      assert.equal(r.seq,samples.length);assert.equal(fileSha(evidencePath(dir,r.file)),r.digest);
      if(r.seq){assert.deepEqual(parse(r.input),r.ops);await execute(page,r.ops)}
      const bytes=await page.screenshot({type:'jpeg',quality:82}),frame=sha(bytes);
      const clock=await page.evaluate(()=>performance.now());
      assert.equal(clock,source.warmup+offset+r.ms);
      const delta=await diff(bytes,fs.readFileSync(evidencePath(dir,r.file)),sharp);
      samples.push({seq:r.seq,frame,same:r.digest===frame,clock,...delta});
      if(last===Infinity){
        fs.writeFileSync(path.join(srv.out,r.file),bytes,{flag:'wx'});
        console.log(id,r.seq,frame.slice(0,8),delta.mae.toFixed(4));
      }
    }
    assert.deepEqual(errors,[]);
    console.log(id,offset,start[0],samples.map(s=>s.same?'yes':s.mae.toFixed(3)).join(' '));
    const visible=last===Infinity?await page.locator('body').innerText():undefined;
    return {id,offset,start,samples,errors,visible};
  }finally{await ctx.close()}
}
function rank(scan){
  assert.deepEqual(scan.runs.map(r=>r.offset),[0,2,4,6,8,10,12,14]);
  return scan.runs.map(r=>{
    assert.deepEqual(r.errors,[]);
    assert.deepEqual(r.samples.map(s=>s.seq),[0,1,2,3,4,5,6,7,8,9]);
    return {offset:r.offset,mae:r.samples.reduce((t,s)=>t+s.mae,0)/10};
  }).sort((a,b)=>a.mae-b.mae||a.offset-b.offset);
}
if(require.main===module){
  const [label,id,...offsets]=process.argv.slice(2);
  assert.match(label,/^M7-phase[\w-]*$/);assert.match(id,/^[ABC]$/);
  host(label,async srv=>{
    const runs=[],driver=fileSha(__filename);
    const meta={sha256:srv.digest,driver,browser:srv.browser.version(),
      reference:fileSha(path.join(home,'reports','M7-blind',id,'result.json'))};
    if(offsets[0]==='--validate'){
      const filename=evidencePath(path.join(home,'reports',slug(offsets[1])),id+'.json');
      const scan=read(filename);
      assert.equal(scan.sha256,srv.digest);assert.equal(scan.browser,meta.browser);
      const ranking=rank(scan),choice=ranking[0].offset;
      const plan={...meta,calibration:fileSha(filename),ranking,choice,training:[0,9],holdoutFrom:10};
      put(srv.out,'plan.json',plan);
      console.log('预先锁定相位',choice);
      const result=await sample(srv,id,choice,Infinity);
      const tail=result.samples.slice(10);
      const holdout={count:tail.length,exact:tail.filter(s=>s.same).length,
        mae:tail.reduce((t,s)=>t+s.mae,0)/tail.length,max:Math.max(...tail.map(s=>s.mae))};
      put(srv.out,id+'.json',{...plan,...result,holdout});
      console.log(holdout,result.visible.slice(0,400));
      return;
    }
    for(const n of offsets)runs.push(await sample(srv,id,Number(n)));
    put(srv.out,id+'.json',{...meta,runs});
  }).catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=2});
}
