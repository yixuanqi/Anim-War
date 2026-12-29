'use strict';
// Independent confirmation with an unmodified response and real browser
// input. The clock is controlled, storage is only read by the observer.
const assert=require('node:assert/strict');
const {build}=require('../animwar-m3/probe.cjs');
const {sha}=require('../../core/model.cjs');

async function sample(browser,source,sha256){
  const ctx=await browser.newContext({viewport:{width:840,height:620},serviceWorkers:'block'});
  const url='http://checker.invalid/index.html',errors=[],responses=[];
  const state=async page=>page.evaluate(()=>{
    const db=window.localStorage,key='animwar.shuangxi.d24.tps.banks.chapter.D';
    const slots=[0,1].map(i=>JSON.parse(db.getItem(key+'.'+i)));
    const head=db.getItem(key),live=slots[Number(head)];
    return {head,ticks:slots.map(s=>s?.tick??null),tick:head===null?null:live?.tick,
      same:!!live?.run24&&slots.every(s=>!s||s.run24===live.run24),
      pause:!!document.querySelector('button[data-page=back]'),
      notice:document.querySelector('#sxPage aside')?.textContent??''};
  });
  try{
    await ctx.route('**/*',r=>{
      if(r.request().url()===url&&r.request().isNavigationRequest())
        return r.fulfill({contentType:'text/html; charset=utf-8',body:source});
      errors.push(r.request().url());
      return r.abort();
    });
    const open=async page=>{
      page.on('pageerror',e=>errors.push(e.message));
      const res=await page.goto(url);
      responses.push(sha(await res.body()));
    };
    const advance=async(page,n)=>{
      for(let i=0;i<n;i++)await page.clock.fastForward(200);
    };
    const pause=async page=>{
      await page.keyboard.press('m');
      const row=await state(page);
      assert.ok(row.pause&&row.same,'未得到同一局暂停记录 '+JSON.stringify(row));
      return row;
    };
    const a=await ctx.newPage();
    await a.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await a.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await open(a);
    assert.deepEqual((await state(a)).ticks,[null,null]);
    await a.locator('button[data-page=new]').click();
    await advance(a,3);
    const start=await pause(a);
    const b=await ctx.newPage();
    await open(b);
    await b.locator('button[data-page=load]').click();
    const shared=await pause(b);
    const play=async(page,n)=>{
      await page.locator('button[data-page=back]').click();
      await advance(page,n);
      return pause(page);
    };
    const newer=await play(a,9);
    const older=await play(b,2);
    const again=await play(b,2);
    const last=await state(a);
    assert.deepEqual([last.head,last.ticks],[again.head,again.ticks],'两个页面存储内容不同');
    assert.deepEqual(responses,[sha256,sha256]);
    assert.deepEqual(errors,[]);
    return {start,shared,newer,older,again,responses};
  }finally{await ctx.close()}
}
function analyze(raw){
  assert.equal(raw.traces.length,3,'缺少双页复验');
  const results=raw.traces.map(({start,shared,newer,older,again,responses})=>{
    assert.deepEqual(responses,[raw.sha256,raw.sha256]);
    assert.ok([start,shared,newer,older,again].every(r=>r.pause&&r.same&&r.notice&&Number.isInteger(r.tick)&&
      ['0','1'].includes(r.head)&&r.tick===r.ticks[Number(r.head)]));
    assert.ok(start.tick>0&&start.tick===shared.tick&&newer.tick>start.tick+24,'双页未按预期错开进度');
    return [older,again].every(r=>r.tick===newer.tick&&r.ticks.includes(newer.tick));
  });
  const ok=results.every(Boolean),failed=results.filter(r=>!r).length;
  const {newer,older,again}=raw.traces[ok?0:results.indexOf(false)];
  const title='双页键鼠复验 · 旧页两次暂停后保留较新进度';
  const expected='继续第 '+newer.tick+' 步',actual=failed+'/3 异常 · 第 '+older.tick+' 步 → 第 '+again.tick+' 步，双槽 '+again.ticks.join(' / ');
  return {...raw,cases:[{id:'pages',step:newer.tick,title,expected,actual,ok}],
    checks:[{id:'pages/pause',step:newer.tick,message:title+'，应'+expected+'，实际'+actual,ok,detail:raw.traces}]};
}
async function collect(browser,root,version){
  const {source,sha256}=build(root,version);
  const traces=[];
  for(let i=0;i<3;i++)traces.push(await sample(browser,source,sha256));
  return analyze({version,sha256,browser:browser.version(),traces});
}
module.exports={analyze,collect};
