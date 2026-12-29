'use strict';
// Recompute existing measurements and inspect the offline viewer. This never
// runs a game and never creates a second copy of the recorded media.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {environment}=require('../core/run.cjs');
const {verify,slug,sha}=require('../core/model.cjs');
const m5=require('../adapters/animwar-m5/index.cjs');

async function main(){
  const label=slug(process.argv[2]||'M5-final'),dir=path.resolve(__dirname,'../reports',label);
  const report=verify(dir);
  assert.equal(report.adapter,'animwar-m5');
  assert.notEqual(report.status,'error');
  assert.equal(report.stats.invalid,0);
  const model=m5.audit(dir,report.results),{av}=model;
  const file=path.join(dir,'report.html');
  const embedded=fs.readFileSync(file,'utf8').match(/<script type="application\/json" id="audit-data">([\s\S]*?)<\/script>/);
  assert.ok(embedded,'缺少视听对照数据');
  assert.equal(sha(JSON.stringify(JSON.parse(embedded[1]))),sha(JSON.stringify(model)),'原始测量与展示不符');
  const {env,chromium}=environment(),errors=[];
  const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:900}});
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
    page.on('request',q=>{if(!/^(file:|data:)/.test(q.url()))errors.push(q.url().slice(0,160))});
    await page.goto(pathToFileURL(file).href);
    const click=value=>page.locator('#av button[value="'+value+'"]').click();
    const fit=async where=>{
      const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.equal(extra,0,where+' 横向溢出 '+extra+' px');
    };
    assert.equal(await page.locator('.suite').count(),7);
    const choose=page.locator('#av select');
    let images=0,sounds=0;
    for(const version of av.versions){
      await click(version);
      for(const mode of ['events','visual']){
        await click(mode);
        const items=av[mode][version];
        assert.equal(items.length,mode==='events'?7:17);
        assert.equal(await choose.locator('option').count(),items.length);
        for(const [i,clip] of items.entries()){
          await choose.selectOption(String(i));
          const seen=await page.locator('#av img').evaluate(async img=>{
            await img.decode();
            return [img.naturalWidth,img.naturalHeight,img.alt];
          });
          const size=mode==='events'?[1024,576]:clip.title.split(' ')[0].split('×').map(Number);
          assert.deepEqual(seen,[...size,clip.title]);
          images++;
          assert.equal(await page.locator('#av .av-issue').count(),clip.issue?1:0);
          if(mode==='events'){
            const length=await page.locator('#av audio').evaluate(async player=>{
              if(player.readyState<1)await new Promise((resolve,reject)=>{
                player.onloadedmetadata=resolve;player.onerror=()=>reject(Error('音轨解码失败'));
                setTimeout(()=>reject(Error('等待音轨超时')),3000);
              });
              return player.duration*1000;
            });
            assert.ok(Math.abs(length-clip.ms)<1);
            assert.equal(clip.peaks.length,280);
            sounds++;
          }
          if(clip.crop){
            const drawn=await page.locator('.av-crop').evaluate(c=>{
              const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height);
              return pixels.data.some(n=>n!==0);
            });
            assert.ok(drawn,'遮字局部图缺失');
          }
        }
        await page.locator('#av button[aria-label="下一项"]').click();
        assert.equal(await choose.inputValue(),'0');
        await page.locator('#av .av-screen').click();
        assert.ok(await page.locator('dialog[open]').count());
        await page.locator('#zoom button').click();
      }
    }
    for(const width of [320,390,768,1366]){
      await page.setViewportSize({width,height:880});
      for(const mode of ['events','visual','trend']){
        await click(mode);
        if(mode!=='trend')await choose.selectOption(String(mode==='events'?av.start:av.visualStart));
        await fit(width+' · '+mode);
      }
      const slider=page.locator('#av input');
      assert.equal(Number(await slider.getAttribute('max'))+1,av.trend.rows.length);
      await slider.press('Home');
      assert.equal(await slider.inputValue(),'0');
      await page.getByRole('button',{name:'定位最长帧'}).click();
      assert.equal(av.trend.rows[Number(await slider.inputValue())].max,Math.max(...av.trend.rows.map(r=>r.max)));
      for(const [i,tab] of model.tabs.entries()){
        await page.locator('.audit-tabs button').nth(i).click();
        assert.equal(await page.locator('.audit-body tbody tr').count(),tab.tables.reduce((sum,t)=>sum+t.rows.length,0));
        await fit(width+' · '+tab.label);
      }
    }
    await page.locator('.audit-tabs button').first().click();
    const grid=page.locator('.audit-body article').first();
    if(await grid.locator('select').count()){
      const group=await grid.locator('select option').nth(1).textContent();
      await grid.locator('select').selectOption(group);
      assert.equal(await grid.locator('tbody tr').count(),model.tabs[0].tables[0].rows.filter(r=>r.group===group).length);
    }
    assert.deepEqual(errors,[]);
    console.log(label+' · 已复算 7 组 · '+images+' 张画面 · '+sounds+' 段 WAV · '+av.trend.rows.length+' 段帧时 · 4 种宽度 · 离线页面通过');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,1300));process.exitCode=2});
