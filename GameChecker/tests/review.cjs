'use strict';
// Check a saved interactive report from disk without starting a game.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {environment} = require('../core/run.cjs');
const {verify,slug} = require('../core/model.cjs');
const {spawnSync} = require('node:child_process');

async function main() {
  const label=slug(process.argv[2]);
  const dir=path.resolve(__dirname,'../reports',label);
  const data=verify(dir);
  const {env,chromium}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    page.setDefaultTimeout(6000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('request',r=>{if (!/^(file:|data:)/.test(r.url())) errors.push(r.url());});
    await page.goto(pathToFileURL(path.join(dir,'report.html')).href);
    const groups = new Set(data.recordings.map(r=>r.group));
    assert.equal(await page.locator('.suite').count(),data.results.length);
    assert.equal(await page.locator('#groups button').count(),groups.size);
    assert.equal(await page.locator('#cases .example').count(),data.highlights?.length||0);
    let idx=0;
    for (const group of groups) {
      const recordings = data.recordings.filter(r=>r.group===group);
      await page.locator('#groups button').nth(idx++).click();
      assert.equal(await page.locator('#screens img').count(),recordings.length);
      const slider=page.locator('#transport input');
      assert.equal(Number(await slider.getAttribute('max'))+1, Math.max(...recordings.map(r=>r.frameCount)));
      await page.evaluate(async()=>Promise.all([...document.querySelectorAll('#screens img')].map(i=>i.decode())));
      await page.locator('#screens .image').first().click();
      assert.equal(await page.locator('dialog[open]').count(),1);
      await page.keyboard.press('Escape');
      const start=Number(await slider.inputValue());
      await page.keyboard.press(start?'ArrowLeft':'ArrowRight');
      assert.equal(Number(await slider.inputValue()),start?start-1:start+1);
      await page.locator('#inspect summary').click();
      await page.locator('#state tbody tr').first().waitFor({state:'visible'});
      await page.locator('#inspect summary').click();
      // All failed rules on one step share a single timeline destination.
      const targets=recordings.map(r=>{
        const row=data.results.find(x=>x.evidence===r.tape);
        return [...new Set(row.checks.filter(c=>!c.ok).map(c=>c.step-1))].sort((a,b)=>a-b);
      }).filter(steps=>steps.length>1);
      const menus=page.locator('#findings select');
      assert.equal(await menus.count(),targets.length);
      for(const [i,steps] of targets.entries()){
        const menu=menus.nth(i);
        assert.equal(await menu.locator('option').count(),steps.length+1);
        for (const step of steps){
          await menu.selectOption(String(step));
          assert.equal(Number(await slider.inputValue()),step);
          assert.equal(await menu.inputValue(),'');
        }
      }
      for (const r of recordings) {
        if (!r.video) continue;
        const ff = spawnSync(env.FFMPEG_PATH,['-v','error','-xerror','-i',path.join(dir,r.video),
          '-progress','pipe:1','-f','null','-'],{encoding:'utf8',windowsHide:true,timeout:30000});
        assert.equal(ff.status,0,ff.stderr);
        assert.equal(Number([...ff.stdout.matchAll(/^frame=(\d+)/gm)].at(-1)[1]),r.frameCount);
      }
    }
    for (const [i,ex] of (data.highlights||[]).entries()) {
      await page.locator('#cases button').nth(i).click();
      assert.equal(await page.locator('#search').inputValue(),ex.id);
      assert.equal(await page.locator('.check[open] .comparison div').count(),2);
      if (ex.group) {
        const clip=data.recordings.find(r=>r.group===ex.group && r.kind==='history');
        const row=data.results.find(r=>r.evidence===clip.tape);
        const check=row.checks.find(c=>c.id===ex.id);
        await page.locator('.check[open] .comparison button').first().click();
        assert.equal(await page.locator('#groups button[aria-pressed=true]').innerText(),clip.title);
        assert.equal(Number(await page.locator('#transport input').inputValue()),check.step-1);
      }
    }
    await page.locator('#search').fill('');
    await page.locator('#filters button[value="past"]').click();
    assert.equal(await page.locator('.check').count(),data.stats.history.detected);
    await page.locator('#filters button[value="all"]').click();
    for (const width of [1366,768,390,320]) {
      await page.setViewportSize({width,height:850});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), '横向溢出 '+width);
    }
    assert.deepEqual(errors,[]);
    console.log(label,'OK',groups.size,'组',data.recordings.reduce((n,r)=>n+r.frameCount,0),'帧');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
