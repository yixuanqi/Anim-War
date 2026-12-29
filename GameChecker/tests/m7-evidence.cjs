'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {environment}=require('../core/run.cjs');
const {verify,slug,sha}=require('../core/model.cjs');
const adapter=require('../adapters/animwar-m7/index.cjs');
async function main(){
  const label=slug(process.argv[2]||'M7-final'),dir=path.resolve(__dirname,'../reports',label);
  const report=verify(dir);assert.equal(report.adapter,'animwar-m7');assert.notEqual(report.status,'error');assert.equal(report.stats.invalid,0);
  const model=adapter.audit(dir,report.results),d=model.playtest;
  const file=path.join(dir,'report.html');
  const raw=fs.readFileSync(file,'utf8').match(/<script type="application\/json" id="audit-data">([\s\S]*?)<\/script>/);
  assert.ok(raw);assert.equal(sha(JSON.stringify(JSON.parse(raw[1]))),sha(JSON.stringify(model)));
  const {env,chromium}=environment(),errors=[];
  const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:890},offline:true});
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
    page.on('request',q=>{if(!/^(file:|data:)/.test(q.url()))errors.push(q.url().slice(0,100))});
    await page.goto(pathToFileURL(file).href);
    const section=page.locator('#playtest');
    const click=name=>section.getByRole('button',{name,exact:true}).click();
    const fit=async label=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,label);
    let images=0,clips=0;
    const checkImage=async (pos,src)=>{
      const img=section.locator('img').nth(pos);
      const size=await img.evaluate(async e=>{await e.decode();return [e.naturalWidth,e.naturalHeight]});
      assert.deepEqual(size,[1024,576]);assert.equal(sha(await img.getAttribute('src')),sha(src));images++;
    };
    for(const m of d.comparisons){
      await click(m.label);
      if(m.ms){
        await click('同时播放');
        await page.waitForFunction(()=>[...document.querySelectorAll('#playtest video')].every(v=>v.currentTime>.12&&v.videoWidth>0));
        await click('暂停');await click('末帧');
        const ends=await section.locator('video').evaluateAll(nodes=>nodes.map(v=>[v.currentTime,v.videoWidth,v.videoHeight,v.duration]));
        assert.equal(ends.length,2);
        for(const [t,w,h,len] of ends){
          assert.ok(Math.abs(t-m.ms/1000)<.11&&Math.abs(len-m.ms/1000)<.2);assert.deepEqual([w,h],[1024,576]);clips++;
        }
      }else for(const [i,v] of m.views.entries())await checkImage(i,v.image);
    }
    await click('自由试玩');
    for(const g of d.guests){
      await click('试玩 '+g.id);
      const slider=section.locator('input');
      for(const [i,r] of g.rows.entries()){
        await slider.evaluate((s,i)=>{s.value=i;s.dispatchEvent(new Event('input'))},i);
        await checkImage(0,r.src);
        if(i)assert.ok((await section.locator('.pt-detail').innerText()).includes(r.reason));
      }
      assert.ok((await section.locator('.pt-detail').innerText()).includes(g.stop));
      for(const [i,label] of g.marks){
        await click(label);
        assert.equal(Number(await slider.inputValue()),i);
      }
    }
    await section.locator('.pt-img').first().click();assert.ok(await page.isVisible('#zoom[open]'));await page.locator('#zoom button').click();
    await click('预判与结果');
    for(const card of d.cards){
      await click(card.label);
      for(const [i,p] of card.people.entries()){
        await click('试玩 '+d.guests[i].id);await click('操作前');await checkImage(0,card.image);
        await click('操作后');await checkImage(0,p.image);
        assert.ok((await section.locator('.pt-detail').innerText()).includes(p.note));
      }
    }
    assert.equal(await page.locator('.suite').count(),report.results.length);
    for(const width of [320,390,768,1366]){
      await page.setViewportSize({width,height:850});
      for(const mode of ['自由试玩','预判与结果','同场对照']){
        await click(mode);await fit(width+' '+mode);
        if(mode==='同场对照')for(const c of d.comparisons){await click(c.label);await fit(width+' '+c.label)}
      }
      for(const [i,tab] of model.tabs.entries()){
        await page.locator('.audit-tabs button').nth(i).click();
        assert.equal(await page.locator('.audit-body tbody tr').count(),tab.tables.reduce((sum,t)=>sum+t.rows.length,0));
        await fit(width+' '+tab.label);
      }
    }
    assert.deepEqual(errors,[]);
    console.log(label+' · '+report.results.length+' 组 · '+images+' 次图像核对 · '+clips+' 段视频 · 4 种宽度 · 离线浏览通过');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,900));process.exitCode=2});
