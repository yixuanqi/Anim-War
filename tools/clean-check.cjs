'use strict';
// Run only in a fresh git_delivery export. Keep this independent of Git history.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {spawnSync} = require('node:child_process');

const root = path.dirname(__dirname);
process.chdir(root);
assert(!fs.existsSync('.git'), '请使用 node tools/qa-run.cjs tools/clean-check.cjs');
const {env,chromium} = require('../GameChecker/core/run.cjs').environment();
assert(chromium && env.GC_PLAYWRIGHT_MODULE && env.PLAYWRIGHT_PATH === require.resolve('../GameChecker/core/browser.cjs'));
const load = file => JSON.parse(fs.readFileSync(file,'utf8'));
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const scratch = '.m9-work/git5';
fs.mkdirSync('.m9-work',{recursive:true});
fs.mkdirSync(scratch);
const proof = {node:process.version,steps:[],ok:false};
function command(cmd,args){
  console.log('>',path.basename(cmd),...args);
  const p = spawnSync(cmd,args,{cwd:root,env,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});
  if(p.error)throw p.error;
  const log = (p.stdout||'')+(p.stderr||'');
  const file = String(proof.steps.length+1).padStart(2,'0')+'.log';
  fs.writeFileSync(scratch+'/'+file,log,{flag:'wx'});
  proof.steps.push({args,file,code:p.status});
  if(p.status!==0)throw Error(log.slice(-2400)||p.signal||'检查失败');
  console.log(log.trim().slice(-340));
  return log;
}
const node = (...args)=>command(process.execPath,args);
const python = (...args)=>command(process.platform==='win32'?'py':'python3',
   [...(process.platform==='win32'?['-3']:[]),'-I','-B','-X','utf8',...args]);
function run(){
  python('tools/test_git_delivery.py');
  python('D24R71/make.py','--baseline');
  python('D24R71/make.py','--trial','git5');
  python('D24R71/observe.py','--trial','git5');
  const expected = load('D24R71/build.json');
  proof.build = {};
  for(const [page,field] of [['river','hash'],['camp','observe']]){
    const file = 'dist/'+page+'.html';
    proof.build[page] = hash('.m9-work/r71-git5/'+file);
    assert.equal(proof.build[page],expected[field]);
    assert.equal(hash('D24R71/'+file),expected[field]);
  }
  proof.legacy = require('../GameChecker/portable/check.cjs').frozen();
  assert.equal(proof.legacy,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
  node('GameChecker/v2/verify.cjs');
  node('GameChecker/v2/cli.cjs','audit');
  node('GameChecker/v21/verify.cjs');
  const dirs = ['v2/test','v2/spatial','v21/test','v21/route','v21/support','v21/tempo'];
  const tests = dirs.flatMap(d=>fs.readdirSync('GameChecker/'+d)
    .filter(s=>s.endsWith('.test.cjs')).map(s=>'GameChecker/'+d+'/'+s));
  const log=node('--test','--test-reporter=tap',...tests,'tools/qa-run.test.cjs');
  proof.tests = Number(log.match(/^# pass (\d+)/m)?.[1]);
  assert(proof.tests>=68 && /^# fail 0\s*$/m.test(log));
  const compat = require('../Quality/qa/r68compat.cjs');
  const prior = compat.inspect(compat.load(compat.refs.review,'D24R6/dist/river.html'));
  assert(prior.ok && prior.current.totals.passed===43);
  // R6.8-acceptance.md records a missing R5-access3 group. Do not issue a
  // certificate or suppress missing files. All bindings must load first.
  const legacy = compat.load('R6-20261229131304-12deae50-suiteReview','D24R68/dist/river.html');
  assert.throws(()=>compat.inspect(legacy),{message:'ledger/groups'});
  proof.history={r6Compatibility:prior.current.totals,r68KnownFailure:'ledger/groups',certificate:false};
  node('GameChecker/cli.cjs','run','canvas','--label','g5canvas');
  node('GameChecker/cli.cjs','verify','--from','g5canvas');
  const play=node('Quality/qa/r71play.cjs','D24R71').match(/^R71-[a-f0-9]+-play-\d+/m);
  assert(play);
  const report=load('Quality/evidence/'+play[0]+'/checks.json');
  assert.equal(report.hash,expected.hash);
  assert(report.checks.length && report.checks.every(c=>c.ok) && !report.errors.length);
  proof.play={id:play[0],passed:report.checks.length};
  node('GameChecker/v21/scan.cjs','git5','D24R71','route','support','tempo');
  const base='GameChecker/v21/results/field/regression',fresh='.m9-work/gc21-scan-git5';
  const scan=load(fresh+'/run.json'),reference=load(base+'/run.json');
  assert.equal(scan.source,expected.hash);
  assert.deepEqual(scan.errors,[]);
  proof.scan={};
  for(const name of ['route','support','tempo']){
    const m=scan.modules[name], e=m.environment;
    assert(e.headless && e.pointerLock==='virtual-v1' && e.context==='temporary' && !e.errors.length);
    assert(m.count>0 && m.observations===hash(fresh+'/'+name+'/samples.json.gz'));
    assert.equal(m.observations,reference.modules[name].observations,name+' observations');
    assert.equal(hash(fresh+'/'+name+'/review.json'),hash(base+'/'+name+'/review.json'),name+' verdicts');
    proof.scan[name]={count:m.count,observations:m.observations,positives:m.positives};
  }
  const unit = node('--test','--test-reporter=tap',...fs.readdirSync('Campaign/tests')
    .filter(s=>s.endsWith('.test.mjs')).map(s=>'Campaign/tests/'+s),'GameChecker/campaign/scan.test.mjs');
  const count = Number(unit.match(/^# pass (\d+)/m)?.[1]);
  assert(count>=50 && /^# fail 0\s*$/m.test(unit));
  const story = JSON.parse(node('GameChecker/campaign/scan.mjs'));
  assert(story.ok);
  python('Campaign/build.py','--label','clean','--work-root',path.resolve('.m9-work'));
  const book = '.m9-work/runs/campaign-clean/Homeward.html';
  const full = JSON.parse(node('Quality/qa/campaign.cjs',book));
  const ui = JSON.parse(node('Quality/qa/campaign-ui.cjs',book));
  assert.equal(full.original,expected.hash);
  assert.equal(full.candidate,hash(book));
  assert.equal(ui.candidate,full.candidate);
  assert(full.routes.length===2 && full.routes.every(r=>r.sameRiver && r.referenceUntouched));
  assert(ui.routes.length===2 && ui.routes.every(r=>r.staleRejected && r.confirmation));
  const ends = [...full.routes.flatMap(r=>[r.play,r.fixture].filter(Boolean)),...ui.routes].map(s=>s.ending);
  assert.deepEqual([...new Set(ends)].sort(),Object.keys(story.coverage.endings).sort());
  proof.campaign = {hash:full.candidate,tests:count,source:story.sourceSha256,
    trace:story.coverage.traceSha256,restores:story.coverage.restores,endings:story.coverage.endings,
    river:full.routes.map(r=>[r.by,r.tick]),screens:ui.routes.reduce((n,r)=>n+r.checkedScreens,0)};
  const field=JSON.parse(node('Quality/qa/campaign-field.cjs',book));
  assert(field.ok && !field.practice && !field.errors.length);
  assert.equal(field.candidate,full.candidate);
  assert.deepEqual(field.routes.map(r=>r.exit+'-'+r.action).sort(),
    ['alley-carry','alley-trace','post-carry','post-trace']);
  proof.campaign.fields=field.routes.map(r=>{
    assert(r.resumed && r.riverTicks>0 && r.chapter2Seconds>0);
    assert.equal(r.endingEntry,r.action==='carry'?'stretcher':'tracks');
    assert.equal(r.entry,r.exit==='post'?'postal':'laundry');
    return {exit:r.exit,action:r.action,seconds:r.seconds,restores:r.checkpoints.length};
  });
  // Rebuild both editions independently. Control mode only accepts the
  // recorded P4 bytes and fails if detection regresses.
  const geo=node('--test','--test-reporter=tap','GameChecker/v22/contact.test.mjs','GameChecker/v22/form.test.mjs');
  const geoTests=Number(geo.match(/^# pass (\d+)/m)?.[1]);
  assert(geoTests>=9 && /^# fail 0\s*$/m.test(geo));
  const blind=JSON.parse(node('GameChecker/v22/holdout.mjs'));
  assert(blind.completed && Object.values(blind.groups).reduce((s,g)=>s+g.n,0)===60);
  assert(blind.mismatches.every(m=>m.group==='cover'&&m.id==='c02'&&m.key==='fn'));
  python('Campaign/build.py','--r8','--label','r8','--work-root',path.resolve('.m9-work'));
  const dir='.m9-work/runs/campaign-r8/',newGame=dir+'Homeward.html',duo=dir+'compare.html';
  assert.equal(hash(dir+'P4.html'),full.candidate);
  const old=JSON.parse(node('GameChecker/v22/scan.cjs',book,'--control','--fast'));
  const after=JSON.parse(node('GameChecker/v22/scan.cjs',newGame,'--fast'));
  assert(!old.pass&&after.pass&&old.frames===316&&after.frames===old.frames);
  assert.equal(after.sha,hash(newGame));
  const grip0=JSON.parse(node('Quality/qa/r8-river.cjs',book,'--control'));
  const grip=JSON.parse(node('Quality/qa/r8-river.cjs',newGame));
  assert(!grip0.pass&&grip.pass&&grip.routes.every(r=>r.fired));
  const pair=JSON.parse(node('Quality/qa/r8-compare.cjs',duo));
  assert(pair.ok);assert.deepEqual(pair.games.map(g=>g.sha),[full.candidate,after.sha]);
  const routes8=JSON.parse(node('Quality/qa/campaign.cjs',newGame));
  const ui8=JSON.parse(node('Quality/qa/campaign-ui.cjs',newGame));
  const field8=JSON.parse(node('Quality/qa/campaign-field.cjs',newGame));
  assert(routes8.routes.every(r=>r.sameRiver&&r.referenceUntouched));
  assert(ui8.routes.every(r=>r.staleRejected&&r.confirmation));
  assert(field8.ok&&!field8.practice&&field8.routes.length===4);
  assert.deepEqual(field8.routes.map(r=>[r.exit,r.action,r.entry,r.endingEntry,r.resumed]).sort(),
    field.routes.map(r=>[r.exit,r.action,r.entry,r.endingEntry,r.resumed]).sort());
  proof.r8={geoTests,blind:blind.groups,misses:blind.mismatches,old,after,comparison:hash(duo),
    gun:[grip0.risks.length,grip.risks.length],screens:ui8.routes.reduce((n,r)=>n+r.checkedScreens,0),
    fields:field8.routes.map(r=>[r.exit,r.action,r.resumed])};
  const unit23=node('--test','--test-reporter=tap',...['gait','drape','sight'].map(k=>'GameChecker/v23/'+k+'.test.mjs'));
  const tests23=Number(unit23.match(/^# pass (\d+)/m)?.[1]);
  assert(tests23>=16&&/^# fail 0\s*$/m.test(unit23));
  const atlas=JSON.parse(node('GameChecker/v23/holdout.mjs'));
  assert(atlas.completed&&Object.values(atlas.groups).reduce((n,g)=>n+g.n,0)===110);
  // This regression reproduces the published misses. Record a failed blind
  // score separately from a reproducible build. Do not remap these labels.
  assert.deepEqual(atlas.mismatches.map(m=>[m.group,m.id,m.key]),
    ['d06','d07','d08','d09'].map(id=>['drape',id,'fn']));
  python('Campaign/build.py','--r82','--label','r82','--work-root',path.resolve('.m9-work'));
  const home='.m9-work/runs/campaign-r82/',current=home+'Homeward.html';
  assert.equal(hash(home+'R8.html'),hash(newGame));assert.equal(hash(home+'P4.html'),hash(book));
  const control=JSON.parse(node('GameChecker/v23/scan.cjs',home+'R8.html','--control'));
  const result=JSON.parse(node('GameChecker/v23/scan.cjs',current));
  assert(!control.pass&&result.pass&&result.sha===hash(current));
  const team=JSON.parse(node('Quality/qa/r82-load.cjs',current,'--fast'));
  const motion=JSON.parse(node('Quality/qa/r82-motion.cjs',current));
  assert(team.pass&&team.frames===232&&motion.count===253&&!motion.risks);
  const comparison=JSON.parse(node('Quality/qa/r8-compare.cjs',home+'compare.html'));
  assert(comparison.ok);assert.deepEqual(comparison.games.map(g=>g.sha),[control.sha,result.sha]);
  const field82=JSON.parse(node('Quality/qa/campaign-field.cjs',current));
  assert(field82.ok&&!field82.practice&&field82.routes.length===4);
  assert.deepEqual(field82.routes.map(r=>[r.exit,r.action,r.entry,r.endingEntry,r.resumed]).sort(),
    field.routes.map(r=>[r.exit,r.action,r.entry,r.endingEntry,r.resumed]).sort());
  proof.r82={tests23,blindMatched:atlas.matched,blind:atlas.groups,misses:atlas.mismatches,
    control,result,team,motion,comparison:comparison.sha,fields:field82.routes.map(r=>[r.exit,r.action,r.resumed])};
  const unit24=node('--test','--test-reporter=tap',...['fabric','movement','visibility'].map(k=>'GameChecker/v24/'+k+'.test.mjs'));
  const tests24=Number(unit24.match(/^# pass (\d+)/m)?.[1]);
  assert(tests24>=18&&/^# fail 0\s*$/m.test(unit24));
  const unseen=JSON.parse(node('GameChecker/v24/holdout.mjs','--strict'));
  assert(unseen.completed&&unseen.matched&&unseen.total===90);
  const cloth=JSON.parse(node('GameChecker/v24/fabric-scan.cjs',book,'--control'));
  assert.equal(cloth.frames,19);assert.equal(cloth.risks,19);
  const hill=JSON.parse(node('GameChecker/v24/scene-scan.cjs',current,'--control'));
  assert(hill.summary.compressed>0&&hill.summary.faded>0);
  python('Campaign/build.py','--r83','--label','r83','--work-root',path.resolve('.m9-work'));
  const next='.m9-work/runs/campaign-r83/',updated=next+'Homeward.html';
  assert.equal(hash(next+'R82.html'),hash(current));
  const dual=JSON.parse(node('Quality/qa/r8-compare.cjs',next+'compare.html'));
  assert(dual.ok);assert.deepEqual(dual.games.map(g=>g.sha),[hash(current),hash(updated)]);
  const sweep=JSON.parse(node('GameChecker/v24/scan.cjs',updated));
  assert.equal(sweep.sha,hash(updated));
  assert(['clear','review'].includes(sweep.status));
  const field83=JSON.parse(node('Quality/qa/campaign-field.cjs',updated));
  assert(field83.ok&&!field83.practice&&field83.routes.length===4);
  assert.deepEqual(field83.routes.map(r=>[r.exit,r.action,r.entry,r.endingEntry,r.resumed]).sort(),
    field.routes.map(r=>[r.exit,r.action,r.entry,r.endingEntry,r.resumed]).sort());
  proof.r83={tests24,unseen,cloth,hill,comparison:dual.sha,sweep,
    fields:field83.routes.map(r=>[r.exit,r.action,r.resumed])};
  python('Campaign/p5/test_platform.py');
  python('Campaign/p5/build.py','--label','clean-five','--work-root',path.resolve('.m9-work'));
  const p5='.m9-work/runs/campaign-clean-five/';
  assert.equal(hash(p5+'R83.html'),hash(updated));
  const five=JSON.parse(node('Quality/qa/campaign-field.cjs',p5+'Homeward.html'));
  assert(five.ok&&!five.practice&&five.routes.length===4);
  assert.deepEqual(five.routes.map(r=>r.ending).sort(),['home','reply','truth','vigil']);
  assert(five.routes.every(r=>r.endingReadOnly&&r.playSeconds.length===5));
  node('Quality/qa/p5-camera.cjs',p5+'Homeward.html');
  const aisle=JSON.parse(node('Quality/qa/campaign-field.cjs',p5+'Homeward.html','--east','--skip'));
  assert(aisle.ok&&!aisle.practice&&aisle.routes[0].ending==='reply');
  proof.p5={sha:hash(p5+'Homeward.html'),control:hash(updated),station:true,aisle:aisle.routes[0].ending,
    fields:five.routes.map(r=>[r.exit,r.action,r.ending,r.worldTick])};
  depth(hash(p5+'Homeward.html'));
  proof.ok=true;
}
function depth(control){
  python('Campaign/p55/build.py','--label','clean-depth','--work-root',path.resolve('.m9-work'));
  const depthPath='.m9-work/runs/campaign-clean-depth/';
  assert.equal(hash(depthPath+'P5.html'),control);
  const file=depthPath+'Homeward.html';
  node('--test',...['scout','patrol','pass','expedition'].map(name=>'Campaign/p55/'+name+'.test.mjs'));
  node('Quality/qa/p55-crossing.cjs',file);
  node('Quality/qa/p55-station.cjs',file);
  proof.p55={sha:hash(file),control,station:true,crossing:true};
}
try {
  if(process.argv[2]==='--p55'){
    proof.scope='P5.5';
    depth('f00cfc532fb4343cc63e39eec825c31001afa054dd1c29b5985cc693d813e26c');
    proof.ok=true;
    console.log('P5.5 PASS',JSON.stringify(proof.p55));
  }else{run();console.log('GIT5 PASS',JSON.stringify(proof.scan))}
}
finally {fs.writeFileSync(scratch+'/proof.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});}
