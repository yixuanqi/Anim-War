'use strict';
// Read-only acceptance of a paired W / TPS run. Separately from artifact
// integrity, re-evaluate observations, historical signatures and UI content.
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {environment}=require('../core/run.cjs');
const {read,slug,verify,evidencePath,sha,fileSha}=require('../core/model.cjs');
const {validate,drivers,audit}=require('../adapters/animwar-m4/index.cjs');
const {inspect}=require('../adapters/animwar-m4/legacy.cjs');
const {builds}=require('../adapters/animwar-m3/probe.cjs');
const canonical=value=>JSON.parse(JSON.stringify(value));

function check(label,version){
  const dir=path.resolve(__dirname,'../reports',slug(label)),data=verify(dir);
  assert.equal(data.adapter,version==='W'?'animwar-m4':'animwar-m4-tps');
  assert.equal(data.status,'fail');
  assert.equal(data.stats.invalid,0);
  assert.equal(data.results.length,10);
  assert.deepEqual(data.stats.current,{passed:354,total:355});
  assert.deepEqual(data.stats.history,{detected:2,total:2});
  const ref=path.resolve(__dirname,'../../D24TPS/evidence/routes/release05/routes.json');
  const cases={};
  for(const row of data.results){
    const raw=read(evidencePath(dir,row.evidence));
    if(row.kind==='current')assert.equal(row.sha256,builds[version][1]);
    if(!row.id.startsWith('m4-')){
      if(row.suite==='routes')assert.equal(fileSha(ref),row.referenceSha256);
      const checked={...row,checks:[],errors:[]};
      inspect(checked,raw,read(ref));
      assert.deepEqual(canonical(checked.checks),row.checks);
      if(row.kind==='history')assert.deepEqual(row.checks.filter(c=>!c.ok).map(c=>c.id),['chapter still open','fall over occupied ford']);
      if(row.suite==='transport24')cases.matrix=raw.matrix;
      if(row.suite==='routes')cases.routes=raw.routes;
      continue;
    }
    assert.equal(row.checkerSha256,sha(drivers.map(fileSha).join('\n')));
    validate(row.suite,raw,version);
    const derived=require('../adapters/animwar-m4/'+row.suite+'.cjs').analyze(structuredClone(raw));
    assert.deepEqual(canonical(derived.checks),row.checks);
    assert.deepEqual(canonical(derived.calibration),raw.calibration);
    assert.deepEqual(canonical(derived.cases),raw.cases);
    cases[row.suite]=raw.cases;
    if(row.suite==='ledger'){
      assert.deepEqual(raw.transport.actors,derived.transport.actors);
      cases.transport=raw.transport;
      cases.observations=raw.observations;
    }
    if(row.suite==='saves'){
      const {trial}=raw;
      assert.equal(raw.legacyCount,88);
      assert.deepEqual(trial.baseline.failed,['save:first-denied:commit']);
      assert.deepEqual(trial.experiment.failed,[]);
      assert.equal(trial.baseline.observed.tick,270);
      assert.equal(trial.experiment.observed.tick,null);
      assert.equal(trial.baseline.rowsSha256,sha(JSON.stringify(raw.rows)));
      assert.equal(trial.experiment.rowsSha256,sha(JSON.stringify(raw.rows.map(r=>r.id==='first-denied'?trial.experiment.observed:r))));
      assert.deepEqual(trial.unchanged,raw.rows.filter(r=>r.id!=='first-denied').map(r=>r.id));
      assert.equal(trial.checks.length,72);
      assert.ok(trial.checks.every(c=>c.ok));
      cases.trial=trial.cases;
    }
  }
  const panel=canonical(audit(dir,data.results));
  assert.deepEqual(panel.problems.map(p=>[p.id,p.step]),[['save:first-denied:commit',270]]);
  return {dir,panel,cases};
}
async function view(browser,{dir,panel}){
  const page=await browser.newPage(),errors=[];
  try{
    page.setDefaultTimeout(4500);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('request',r=>{if(!/^(file|data):/.test(r.url()))errors.push(r.url())});
    await page.goto(pathToFileURL(path.join(dir,'report.html')).href);
    assert.deepEqual(await page.locator('#audit-data').evaluate(s=>JSON.parse(s.textContent)),panel);
    assert.equal(await page.locator('.audit-tabs button').count(),7);
    assert.equal(await page.locator('.audit-issue').count(),1);
    const highlights=await page.locator('.audit-fail').allInnerTexts();
    assert.equal(highlights.length,2);
    for(const text of highlights)assert.match(text,/15:43/);
    for(const [i,tab] of panel.tabs.entries()){
      await page.locator('.audit-tabs button').nth(i).click();
      for(const [j,table] of tab.tables.entries()){
        const box=page.locator('.audit-body article').nth(j);
        assert.equal(await box.locator('tbody tr').count(),table.rows.length);
        assert.ok(table.rows.every(r=>r.cells.length===table.columns.length));
        const menu=box.locator('select');
        if(await menu.count()){
          const group=table.rows.at(-1).group;
          await menu.selectOption(group);
          assert.equal(await box.locator('tbody tr').count(),table.rows.filter(r=>r.group===group).length);
          await menu.selectOption('');
        }
      }
      for(const width of [320,390,768,1366]){
        await page.setViewportSize({width,height:840});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab.label+' 横向溢出 '+width);
      }
    }
    await page.locator('#filters button[value=fail]').click();
    assert.equal(await page.locator('.check').count(),1);
    await page.locator('#search').fill('首次提交主键');
    assert.match(await page.locator('.check').innerText(),/save:first-denied:commit/);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
async function main(){
  const w=check(process.argv[2]||'M4-W','W'),t=check(process.argv[3]||'M4','TPS');
  assert.deepEqual(w.cases,t.cases);
  const {env,chromium}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true});
  try{for(const result of [w,t])await view(browser,result)}finally{await browser.close()}
  console.log('M4 · W / TPS 原始证据重算、跨版本对照与 7 个离线页面分区通过。保留首次提交拒写失败。');
}
main().catch(e=>{console.error(String(e.stack).slice(0,1600));process.exitCode=1});
