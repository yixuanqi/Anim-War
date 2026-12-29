'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {sequence}=require('./box.cjs');
const {home,host}=require('./session.cjs');
const {execute,put}=require('../../core/play.cjs');
const {read,evidencePath,fileSha,slug,sha}=require('../../core/model.cjs');
const reports=path.join(home,'reports');
const low='伏得太低 · 按 C 蹲起再操作';
const contradiction=s=>s.stance===1&&s.prone===0&&s.crouch===1&&s.state.includes('蹲行')&&
  s.tip===low&&s.job==='meds'&&s.lid>0&&s.lid<1&&/掀开箱盖\s*\d+%/.test(s.cmd);
function verify(label='M7-box'){
  const dir=path.join(reports,slug(label)),data=read(evidencePath(dir,'box.json'));
  const blind=path.join(reports,slug(data.from),'A'),file=evidencePath(blind,'result.json'),ref=read(file);
  assert.equal(data.driver,fileSha(require.resolve('./box.cjs')));
  assert.equal(data.reference,fileSha(file));
  assert.equal(data.version,'W');assert.equal(data.sha256,ref.sha256);
  assert.deepEqual(data.viewport,ref.viewport);assert.equal(data.warmup,ref.warmup);
  assert.equal(ref.id,'A');assert.equal(ref.empty,true);assert.deepEqual(ref.errors,[]);
  for(const r of ref.rows.slice(0,19))assert.equal(fileSha(evidencePath(blind,r.file)),r.digest);
  const out=[];
  assert.equal(data.trials.length,9);
  for(const round of [1,2,3]){
    const group=data.trials.filter(t=>t.round===round);
    assert.deepEqual(group.map(t=>t.name),['original','retry','clean']);
    for(const t of group){
      const {rows,ticks,events,name}=t;
      assert.equal(t.empty,true);assert.deepEqual(t.errors,[]);
      const original=name==='original',clean=name==='clean';
      const plan=sequence(ref.rows,name);
      assert.equal(rows.length,plan.length);
      let ms=0;
      for(const {seq,input,ops} of plan){
        const r=rows[seq];
        ms+=ops.reduce((n,o)=>n+o.ms,0);
        assert.deepEqual([r.seq,r.input,r.ms],[seq,input,ms]);
        if(seq<=16||original)assert.equal(ms,ref.rows[seq].ms);
        if(seq>=13)assert.deepEqual(r.steps.map(s=>s.op),ops);
        assert.equal(r.same,r.frame===ref.rows[seq].digest);
      }
      for(let i=1;i<ticks.length;i++)assert.equal(ticks[i].tick,ticks[i-1].tick+1);
      const at=k=>ticks.find(s=>s.tick===k);
      const C=rows[15].steps[0].before.tick;
      assert.equal(C,1188);
      assert.deepEqual([at(C+11).prone,at(C+12).prone,at(C+23).prone],[.505,.46,0]);
      if(!clean){
        for(const seq of [14,15,16]){
          const press=rows[seq].steps.find(s=>s.op.keys.includes('KeyF'));
          assert.ok(press.before.prone>.48);
          assert.equal(press.after.tip,low);assert.equal(press.after.job,'');
        }
      }
      const press=rows[17].steps.find(s=>s.op.keys.includes('KeyF'));
      const k=original?1279:1231;
      assert.equal(press.before.tick,k);
      assert.equal(press.before.job,'');assert.equal(press.before.prone,0);
      assert.equal(press.before.tip,clean?'':low);
      assert.equal(press.after.tick,k+2);assert.equal(press.after.job,'meds');
      assert.match(press.after.cmd,/掀开箱盖\s*9%/);
      assert.equal(contradiction(press.after),!clean);
      const start=events.filter(e=>e.type==='objectStart'&&e.detail.id==='meds'&&!e.detail.npc);
      const end=events.filter(e=>e.type==='objectEnd'&&e.detail.id==='meds'&&!e.detail.npc);
      assert.deepEqual(start.map(e=>e.tick),[k]);assert.deepEqual(end.map(e=>e.tick),[k+21]);
      assert.equal(rows[17].steps.at(-1).after.lid,1);
      if(original){
        assert.deepEqual(events.filter(e=>e.type==='objectStart'&&e.detail.id==='medssearch').map(e=>e.tick),[1311]);
        assert.deepEqual(events.filter(e=>e.type==='take'&&e.detail==='gauze').map(e=>e.tick),[1363]);
        assert.equal(rows[18].steps.at(-1).after.gauze,true);
      }
      const matching=ticks.filter(contradiction);
      const count=clean?0:original?4:20;
      assert.deepEqual(matching.map(s=>s.tick),Array.from({length:count},(_,i)=>k+1+i));
      const frames=round===1&&!original?{
        [name+'-16.jpg']:rows[16].frame,[name+'-start.jpg']:press.frame,[name+'-17.jpg']:rows[17].frame
      }:{};
      assert.deepEqual(Object.fromEntries(t.images.map(s=>[s.file,s.digest])),frames);
      for(const [key,digest] of Object.entries(frames))assert.equal(fileSha(evidencePath(dir,key)),digest);
      out.push({round,name,start:k,end:k+21,first:matching[0]?.tick,last:matching.at(-1)?.tick,
        contradictorySteps:matching.length,identical:rows.filter(r=>r.same).length});
    }
  }
  // More than one approach path can occur before A13. Pair by both approach
  // and final coordinates across all rounds without rounding either position.
  const profiles=name=>new Set(data.trials.filter(t=>t.name===name).map(t=>{
    const p=t.rows[13].steps[0].before;
    const stable=s=>[s.tick,s.x,s.z,s.stance,s.prone,s.crouch,s.job,s.lid,s.cmd];
    const {before,after}=t.rows[17].steps[0];
    return JSON.stringify([p.x,p.z,stable(before),stable(after)]);
  }));
  assert.deepEqual(profiles('retry'),profiles('clean'));
  return out;
}
// Serve the unmodified release bytes and read only the visible HUD. This
// independent cross-check does not install the in-game observer or read ticks.
async function release(srv,from){
  const dir=path.join(reports,slug(from),'A'),file=evidencePath(dir,'result.json'),ref=read(file);
  assert.equal(ref.sha256,srv.digest);assert.equal(ref.version,'W');assert.equal(ref.id,'A');
  const trials=[],url='http://play.invalid/index.html';
  for(const name of ['retry','clean']){
    srv.space();
    const ctx=await srv.browser.newContext({viewport:ref.viewport,deviceScaleFactor:1,serviceWorkers:'block'});
    const errors=[],shots=[];
    try{
      await ctx.route('**/*',r=>{
        if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body:srv.source});
        errors.push(r.request().url());return r.abort();
      });
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
      await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
      const response=await page.goto(url),sha256=sha(await response.body());
      assert.equal(sha256,ref.sha256);
      const empty=await page.evaluate(()=>!localStorage.length&&!sessionStorage.length);
      assert.ok(empty);
      await page.clock.runFor(ref.warmup);
      let ms=0;
      const plan=sequence(ref.rows,name);
      for(const {seq,ops} of plan)for(const op of ops){
        await execute(page,[op]);ms+=op.ms;
        if((seq===16&&op.ms===360)||seq===17){
          const file=name+'-'+ms+'.jpg';
          const digest=sha(await page.screenshot({path:path.join(srv.out,file),type:'jpeg',quality:82}));
          const [state,tip,cmd]=await page.evaluate(()=>['#sxState b','#sxTip','#sxCmd'].map(q=>{
            const e=document.querySelector(q);
            return e?.getClientRects().length?e.innerText:'';
          }));
          shots.push({seq,ms,file,digest,state,tip,cmd});
        }
      }
      assert.deepEqual(errors,[]);
      trials.push({name,sha256,empty,errors,plan,shots});
      console.log(name,shots);
    }finally{await ctx.close()}
  }
  put(srv.out,'release.json',{from,reference:fileSha(file),driver:sha(release.toString()),
    browser:srv.browser.version(),viewport:ref.viewport,warmup:ref.warmup,trials});
}
function verifyRelease(label='M7-box-release'){
  const dir=path.join(reports,slug(label)),r=read(evidencePath(dir,'release.json'));
  const file=evidencePath(path.join(reports,slug(r.from),'A'),'result.json'),ref=read(file);
  assert.equal(fileSha(file),r.reference);assert.equal(r.driver,sha(release.toString()));
  assert.deepEqual(r.trials.map(t=>t.name),['retry','clean']);
  for(const t of r.trials){
    assert.deepEqual(sequence(ref.rows,t.name),t.plan);
    assert.equal(t.empty,true);assert.equal(t.sha256,ref.sha256);assert.deepEqual(t.errors,[]);
    assert.deepEqual(t.shots.map(s=>s.ms),[41136,41216,42216]);
    for(const s of t.shots){
      assert.equal(fileSha(evidencePath(dir,s.file)),s.digest);
      assert.match(s.state,/蹲行/);
    }
    const [before,during,after]=t.shots;
    assert.match(before.cmd,/掀开急救箱/);assert.match(during.cmd,/掀开箱盖\s*9%/);
    assert.match(after.cmd,/搜索急救箱/);assert.match(after.tip,/箱盖已打开/);
    for(const s of [before,during])assert.equal(s.tip,t.name==='retry'?low:'');
  }
  return r.trials.map(t=>t.shots[1]);
}
if(require.main===module){
  const test=require('node:test');
  test('只有完全蹲稳、确实开箱、旧提示同时可见才算冲突',()=>{
    const s={stance:1,prone:0,crouch:1,state:'蹲行',job:'meds',lid:.1,cmd:'F　掀开箱盖　9%',tip:low};
    assert.equal(contradiction(s),true);
    for(const delta of [{prone:.91},{crouch:.7},{state:'静伏'},{job:''},{lid:0},{cmd:'F　掀开急救箱'},{tip:''}])
      assert.equal(contradiction({...s,...delta}),false);
  });
  const [mode,label,from='M7-blind']=process.argv.slice(2);
  if(mode==='--release'){
    assert.match(slug(label),/^M7-box/);
    test('未注入页面的两组新档实测',async()=>{
      await host(label,srv=>release(srv,from));
      verifyRelease(label);
    });
  }else if(mode){
    test('盲玩原档、立即重试与等时对照，各三轮',()=>console.table(verify(mode)));
    if(label)test('未注入页面的两组新档归档复核',()=>console.table(verifyRelease(label)));
  }
}
module.exports={verify,verifyRelease,contradiction};
