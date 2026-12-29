'use strict';
// Verify the archived studies, then exercise the offline viewer without running the game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {environment}=require('../core/run.cjs');
const {verify,slug,sha}=require('../core/model.cjs');
const m6=require('../adapters/animwar-m6/index.cjs');
const {display}=require('../adapters/animwar-m6/display.cjs');

async function main(){
  const label=slug(process.argv[2]||'M6-final'),dir=path.resolve(__dirname,'../reports',label);
  const report=verify(dir);
  assert.equal(report.adapter,'animwar-m6');
  assert.notEqual(report.status,'error');
  assert.equal(report.stats.invalid,0);
  const data=m6.load(dir,report.results),model=display(data);
  const file=path.join(dir,'report.html');
  const embedded=fs.readFileSync(file,'utf8').match(/<script type="application\/json" id="audit-data">([\s\S]*?)<\/script>/);
  assert.ok(embedded,'缺少探索证据');
  assert.equal(sha(JSON.stringify(JSON.parse(embedded[1]))),sha(JSON.stringify(model)),'原始测量与离线展示不符');
  const {env,chromium}=environment(),errors=[];
  const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:900},offline:true});
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
    page.on('request',q=>{if(!/^(file:|data:)/.test(q.url()))errors.push(q.url().slice(0,160))});
    await page.goto(pathToFileURL(file).href);
    const click=value=>page.locator('#explore button[value="'+value+'"]').click();
    const fit=async where=>{
      const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.equal(extra,0,where+' 横向溢出 '+extra+' px');
    };
    assert.equal(await page.locator('.suite').count(),report.results.length);
    assert.deepEqual(model.exploration.versions,['W','TPS']);
    let images=0,charts=0;
    for(const version of model.exploration.versions){
      await click(version);
      const {routes,lines,comparison}=model.exploration.byVersion[version];
      for(const mode of ['early','late']){
        await click(mode);
        const {media}=routes[mode];
        assert.equal(media.length,3);
        for(const [i,item] of media.entries()){
          await page.locator('#explore .ex-shots button').nth(i).click();
          const seen=await page.locator('#explore img').evaluate(async img=>{
            await img.decode();
            return [img.naturalWidth,img.naturalHeight,img.alt,img.src];
          });
          assert.equal(sha(seen.pop()),sha(item.image));
          assert.deepEqual(seen,[1024,576,item.title]);
          images++;
        }
        await page.locator('#explore .ex-image').click();
        assert.equal(await page.locator('#zoom[open]').count(),1);
        assert.equal(sha(await page.locator('#zoom img').getAttribute('src')),sha(media.at(-1).image));
        await page.locator('#zoom button').click();
      }
      await click('chart');
      for(const key of ['states','edges','paths','orders']){
        await click(key);
        const totals=await page.locator('#explore .ex-pair b').allTextContents();
        const {common,extra,lost}=comparison[key];
        assert.deepEqual(totals.map(Number),[lines[0].counts[key],lines[1].counts[key],common,extra,lost]);
        const drawn=await page.locator('#explore canvas').evaluate(c=>{
          const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          const has=(r,g,b)=>pixels.some((n,i)=>i%4===0&&n===r&&pixels[i+1]===g&&pixels[i+2]===b);
          return has(255,205,118)&&has(123,229,210);
        });
        assert.ok(drawn,version+' '+key+' 对照曲线缺失');
        charts++;
      }
    }
    assert.equal(await page.locator('.audit-tabs button').count(),model.tabs.length);
    for(const width of [320,390,768,1366]){
      await page.setViewportSize({width,height:880});
      for(const mode of ['early','late','chart']){
        await click(mode);
        await fit(width+' · '+mode);
      }
      for(const [i,tab] of model.tabs.entries()){
        await page.locator('.audit-tabs button').nth(i).click();
        assert.equal(await page.locator('.audit-body tbody tr').count(),tab.tables.reduce((sum,t)=>sum+t.rows.length,0));
        await fit(width+' · '+tab.label);
      }
    }
    await page.locator('.audit-tabs button').first().click();
    const grid=page.locator('.audit-body article').first();
    for(const group of model.exploration.versions){
      await grid.locator('select').selectOption(group);
      assert.equal(await grid.locator('tbody tr').count(),model.tabs[0].tables[0].rows.filter(r=>r.group===group).length);
    }
    assert.deepEqual(errors,[]);
    console.log(label+' · 复算 '+report.results.length+' 组 · '+images+' 张现场图 · '+charts+' 组曲线 · '+model.tabs.length+' 个页签 · 4 种宽度 · 离线页面通过');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,1200));process.exitCode=2});
