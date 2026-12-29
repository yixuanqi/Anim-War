'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {verify,slug,read}=require('../core/model.cjs');
const {environment}=require('../core/run.cjs');
const {evaluate,mapChecks,spatial}=require('../adapters/animwar-m3/index.cjs');
const root=tag=>path.resolve(__dirname,'../reports',slug(tag));
const [orig='M3',fix='M3-fix']=process.argv.slice(2);
function audit(tag,baseline){
  const dir=root(tag),doc=verify(dir);
  const isW=doc.results.some(r=>['W','WRise'].includes(r.version));
  assert.equal(doc.adapter,'animwar-m3'+(isW?'-w':'')+(baseline?'':'-fix'));
  assert.equal(doc.status,baseline?'fail':'pass');
  assert.equal(doc.stats.invalid,0);
  assert.equal(doc.stats.history.detected,37);
  assert.equal(doc.stats.current.total,416);
  assert.equal(doc.stats.current.passed,baseline?381:416);
  const data={};
  for(const row of doc.results){
    const raw=read(path.join(dir,row.evidence));
    assert.equal(raw.sha256,row.sha256);
    if(!row.id.startsWith('m3-'))continue;
    data[row.suite]=raw;
    const checks=row.suite==='map'?mapChecks(raw):evaluate(row.suite,raw);
    assert.deepEqual(checks,row.checks);
  }
  const {map,side,vision,paths,rise,edges}=data;
  assert.deepEqual(map.corners.map(q=>q.first),[12,null]);
  assert.equal(map.pocket.length,32);
  assert.ok(map.pocket.every(q=>!q.start&&q.distance<1));
  assert.equal(edges.rows.length,78);
  assert.equal(edges.skipped.length,258);
  assert.equal(paths.review[0].blocked,'board');
  assert.equal(paths.cases.filter(q=>q.kind==='current').reduce((s,q)=>s+q.frames.length-1,0),5996);
  assert.equal(vision.cases.reduce((s,q)=>s+q.frames.length,0),1520);
  const east=vision.cases.find(q=>q.id==='east-loss').frames;
  assert.equal(east.find(f=>f.visible===0).step,54);
  assert.equal(east[136].source,'report');
  assert.ok(east.slice(53).every(f=>!f.visible&&!f.fire));
  assert.deepEqual([paths,vision].flatMap(group=>group.cases.filter(c=>c.kind==='injected')
    .map(c=>c.checks.find(r=>!r.ok).step)),[15,85,29,60,1,100]);
  assert.equal(side.stuck,baseline?22:0);
  assert.equal(side.summary.filter(c=>c.first).length,baseline?33:0);
  const board=rise.cases[0].frames;
  assert.equal(board.find(f=>f.blocked)?.step,baseline?32:undefined);
  assert.ok(Math.abs(board[81].z-board[51].z-(baseline?0:1.536))<1e-8);
  if(baseline)assert.ok(board[97].blocked&&!board[98].blocked);
  return {data,panel:spatial(dir,doc.results),dir};
}
async function review(browser,record){
  const {dir,panel}=record;
  const p=await browser.newPage({viewport:{width:1370,height:945}});
  p.setDefaultTimeout(4500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  p.on('request',r=>{if(!/^(file:|data:)/.test(r.url()))errors.push(r.url());});
  await p.goto(pathToFileURL(path.join(dir,'report.html')).href);
  const geo=p.locator('#geo'),tabs=geo.locator('.geo-tabs button');
  const phase=geo.locator('select').nth(0),layer=geo.locator('select').nth(1);
  for(const [i,state] of panel.phases.entries()){
    await phase.selectOption({index:i});
    for(const [j] of panel.planes.entries()){
      await layer.selectOption({index:j});
      assert.ok((await geo.innerText()).includes(state.counts.both.toLocaleString('zh-CN')));
      await geo.locator('canvas').click();
    }
  }
  await geo.locator('.geo-info button').first().click();
  await geo.getByText('复位',{exact:true}).click();
  const slider=geo.locator('input[type=range]');
  let visited=0;
  for (const [i,group] of panel.groups.entries()){
    await tabs.nth(i+1).click();
    for(const [j,t] of group.tracks.entries()){
      await geo.locator('select').selectOption({index:j});
      const current=()=>slider.evaluate(r=>Number(r.value));
      assert.equal(await current(),t.focus-t.frames[0].step,t.title);
      const body=await geo.innerText();
      assert.doesNotMatch(body,/undefined|NaN|null/);
      assert.ok(body.includes(t.note));
      if(t.ref)assert.ok(body.includes(t.ref+' 对照'));
      const jump=geo.locator('.geo-jumps button').last();
      if(await jump.count()){
        await jump.click();
        assert.equal(await current(),t.jumps.at(-1).step-t.frames[0].step);
      }
      await slider.press('Home');
      await geo.getByText('›',{exact:true}).click();
      assert.equal(await current(),1);
      visited++;
    }
    for(const width of [1366,768,390,320]){
      await p.setViewportSize({width,height:850});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'横向溢出 '+width);
    }
  }
  assert.equal(visited,40);assert.deepEqual(errors,[]);
  await p.close();
  console.log(path.basename(dir),'核对 6 张图层及 '+visited+' 组诊断，异常跳转与时间轴一致');
}
async function main(){
  const a=audit(orig,true),b=audit(fix,false);
  assert.deepEqual(a.data.rise,b.data.rise.reference);
  assert.deepEqual(a.data.side,b.data.side.reference);
  for(const key of ['paths','vision','edges','map']){
    const omit=({version,sha256,corners,...rest})=>rest;
    assert.deepEqual(omit(a.data[key]),omit(b.data[key]),key+' 轨迹应完全一致');
  }
  const {chromium,env}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH});
  try{await review(browser,a);await review(browser,b);}
  finally{await browser.close();}
}
main().catch(e=>{console.error(e.message.slice(0,1000),e.stack.split('\n').filter(l=>l.includes('m3-evidence')).join(' '));process.exitCode=1;});
