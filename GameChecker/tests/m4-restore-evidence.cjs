'use strict';
// Recompute the frozen W/TPS failure signatures and validate all offline
// tables. A successful check confirms the evidence, not a successful save.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {environment}=require('../core/run.cjs');
const {verify,slug,read,evidencePath}=require('../core/model.cjs');
const {validate,versions,suites,audit,fingerprint}=require('../adapters/animwar-m4-restore/index.cjs');
const expected={
  pages:['pages/pause'],
  reload:['reload/empty-marker','reload/missing-marker','reload/broken-marker','reload/backup',
    'reload/history-data','reload/history-marker','tabs/stale','tabs/twice'],
  integrity:['water','roll','energy','bank','premature','forgotten'].map(id=>'integrity:'+id),
  witness:[]
};
const canonical=data=>JSON.parse(JSON.stringify(data));
function check(dir){
  const report=verify(dir),driver=fingerprint(),reference={};
  assert.equal(report.adapter,'animwar-m4-restore');
  assert.equal(report.status,'fail');
  assert.deepEqual(report.stats.current,{passed:72,total:102});
  assert.equal(report.stats.invalid,0);
  assert.deepEqual(report.results.map(r=>r.id),versions.flatMap(v=>Object.keys(suites).map(k=>k+'-'+v.toLowerCase())));
  for(const row of report.results){
    const {suite,version}=row,raw=read(evidencePath(dir,row.evidence));
    assert.equal(row.kind,'current');
    assert.equal(row.checkerSha256,driver);
    assert.equal(row.sha256,raw.sha256);
    validate(suite,version,raw);
    const {cases,checks,...input}=raw;
    const mod=require('../adapters/animwar-m4-restore/'+suite+'.cjs');
    assert.deepEqual(canonical(mod.analyze(structuredClone(input))),raw);
    assert.deepEqual(checks,row.checks);
    assert.deepEqual(checks.filter(c=>!c.ok).map(c=>c.id),expected[suite]);
    if(suite==='pages'){
      for(const {newer,older,again} of raw.traces){
        assert.ok(older.tick<again.tick&&again.tick<newer.tick);
        assert.ok(older.ticks.includes(newer.tick)&&!again.ticks.includes(newer.tick));
        assert.ok(older.notice.includes('安全时自动记录')&&again.notice.includes('安全时自动记录'));
      }
      continue;
    }
    if(version==='W')reference[suite]=cases;
    else assert.deepEqual(cases,reference[suite]);
    if(suite==='reload'){
      const get=id=>raw.rows.find(r=>r.id===id);
      for(const id of ['empty-marker','missing-marker','broken-marker','backup'])assert.equal(get(id).loaded,'A270');
      for(const id of ['history-marker','history-data']){
        assert.equal(get(id).after[3],'B180');
        assert.equal(get(id).loaded,'B180');
        assert.equal(get(id).history,null);
      }
      assert.deepEqual(raw.tabs[2].opened,['1','A180','A181',null]);
      const fault=structuredClone(input);
      fault.rows[0].writes=[];
      assert.throws(()=>mod.analyze(fault),/故障未按计划生效/);
    }
    if(suite==='integrity'){
      for(const r of raw.rows.filter(r=>expected.integrity.includes('integrity:'+r.id))){
        assert.equal(r.slot,1);
        assert.equal(r.pause.backupIntact,false);
        assert.equal(r.pause.pointer,'0');
        assert.deepEqual(r.pause.slots.map(s=>s.value),[r.id==='water'?-2:r.value,r.value]);
      }
    }
  }
  return canonical(audit(dir,report.results));
}
async function main(){
  const dir=path.resolve(__dirname,'../reports',slug(process.argv[2]||'M4-restore'));
  const model=check(dir),{env,chromium}=environment(),errors=[];
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true});
  try{
    const page=await browser.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('request',r=>{if(!/^(file|data):/.test(r.url()))errors.push(r.url())});
    await page.goto(pathToFileURL(path.join(dir,'report.html')).href);
    assert.deepEqual(await page.locator('#audit-data').evaluate(n=>JSON.parse(n.textContent)),model);
    assert.equal(await page.locator('.audit-tabs button').count(),4);
    for(const [i,tab] of model.tabs.entries()){
      await page.locator('.audit-tabs button').nth(i).click();
      for(const [j,t] of tab.tables.entries()){
        const part=page.locator('.audit-body article').nth(j);
        assert.equal(await part.locator('tbody tr').count(),t.rows.length);
        assert.equal(await part.locator('.audit-fail').count(),t.rows.filter(r=>!r.ok).length);
        assert.ok(t.rows.every(r=>r.cells.length===t.columns.length));
        const menu=part.locator('select');
        if(await menu.count()){
          const group=t.rows.at(-1).group;
          await menu.selectOption(group);
          assert.equal(await part.locator('tbody tr').count(),t.rows.filter(r=>r.group===group).length);
          await menu.selectOption('');
        }
      }
      for(const width of [320,390,768,1366]){
        await page.setViewportSize({width,height:850});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab.label+' 溢出 '+width);
      }
    }
    await page.locator('#filters button[value=fail]').click();
    assert.equal(await page.locator('.check').count(),30);
    await page.locator('#search').fill('pages/pause');
    assert.equal(await page.locator('.check').count(),2);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
  console.log('M4 补测证据通过。两版各 36/51，双页原始单页各复现 3/3。四个离线分区及筛选通过。');
}
main().catch(e=>{console.error(e.stack.slice(0,2000));process.exitCode=1});
