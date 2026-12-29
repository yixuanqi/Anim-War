'use strict';
// Wrap the unmodified protection tool and its independent verifier. A receipt can
// also be rechecked later, explicitly marked as reused rather than a new run.
const fs = require('node:fs');
const path = require('node:path');
const {randomBytes} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {sha,fileSha,put,read,slug,summarize,snapshot,verify} = require('../../core/model.cjs');

const page = '35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a';
const namespace = 'animwar.shuangxi.d24.tps.banks.chapter.D';
const tools = {
  'qa/protect.py':'0b0aea00aebedf1bcce1847316e983331d667b1d067a61cffffa45a0e4d20e3f',
  'qa/protect_check.py':'dc0bf3050ea4ab611d15ec0da25c92b0de742760774f3dc310ce5a20e1179d7d',
  'motion/extra.js':'569311228d86b845b782143d12ddf7657d96f1ed249ca92544022a0aa4e1615c',
  'motion/check.js':'35dd5b242fa605492995c7568f30525b22b536b611294455cd4f414e4cc7a7fe',
  'M71/tests/gate.py':'b8a51bf08fe7e6a3f1972bd5cbceae4cf15566f1983a3b35a77f2f74af599659'
};
const names = ('suites inventory art clearance core smoke start routes routes-careful pose goods details gaps '+
  'perch duty lines scene body zones inject live workers matrix thresholds parity interaction-0 interaction-1 interaction-2').split(' ');
const evidence = 'raw/protection.json';
const matrixFrames = 273885;
const fingerprint = v=>sha(JSON.stringify(v));
const commands = id => [['make.py'],['qa/protect.py','river','--label',id],['qa/protect_check.py',id+'-river']];
const normalize = value=>value.replace(/\r\n/g,'\n');
const rootHere = path.resolve(__dirname,'../../..');

function assertSources(cwd) {
  for(const [name,digest] of Object.entries(tools)) assert.equal(fileSha(path.join(cwd,name)),digest,name);
  assert.equal(fileSha(path.join(cwd,'dist/river.html')),page,'TPS page mismatch');
}

function inspect(bundle) {
  const {record,meta,cert} = bundle;
  assert.equal(bundle.schema,1);
  assert.deepEqual(bundle.dependencies,tools);
  assert.match(record.id,/^m2[a-f0-9]{8}$/);
  assert.ok(Number.isFinite(Date.parse(record.started)) && record.elapsedMs>0);
  assert.deepEqual(record.commands,commands(record.id).map(args=>({args,exitCode:0})));
  assert.equal(meta.label,record.id+'-river');
  assert.equal(meta.file,'dist/river.html');
  assert.equal(meta.sha256,page);
  assert.equal(meta.full,true);
  assert.equal(meta.banks,false);
  assert.equal(meta.complete,true);
  assert.deepEqual(meta.failures,[]);
  assert.equal(meta.sourceUnchangedSinceStart,true);
  assert.equal(meta.expectedKey,namespace);
  assert.deepEqual(meta.plan,['raw',...names]);
  assert.deepEqual(Object.keys(meta.results),['raw-world','raw-art',...names]);
  assert.equal(cert.candidate,meta.file);
  assert.equal(cert.scope,'banks');
  assert.equal(cert.sha256,page);
  assert.equal(cert.atVerificationMatchesDist,true);
  assert.deepEqual(cert.executions,Object.fromEntries(names.map(k=>[k,0])));
  assert.equal(fingerprint(meta['raw-world']),'fb6b0967e10ff8e4dd9d5c8f0a1aeca75f931c661a09ade19542f4b5d4b44ce4');
  assert.equal(bundle.rawArtFailure,'AssertionError [ERR_ASSERTION]: private storage');
  const actual = {};
  for (const [key,info] of Object.entries(meta.results)) {
    const raw=key.startsWith('raw-');
    assert.equal(info.exit,raw?1:0,key+' unexpected exit');
    assert.equal(info.diagnosticOnly ?? false,raw,key+' unexpected scope');
    assert.ok(Number.isFinite(info.seconds) && info.seconds>=0);
    actual[key]={cmd:info.cmd.map(t=>t.replaceAll('\\','/')),cwd:info.cwd};
  }
  // Lock command arguments as well as counts. Only the Python executable path
  // and platform-specific separators are normalized.
  assert.equal(fingerprint(actual),'8b74868ef051b1c785086f0698f8227c3f9a4515a96119fb3d08e25e2ca9bbdd');
  // Compare both fixture diffs under identical LF normalization. Keep raw bytes separately.
  assert.equal(bundle.fixtureSha256,'344163f802a1695df81290bd1dfd6f86218fa68fc60e6bb227b944ee1a824826');
  assert.deepEqual(cert.nodeChecks,Object.fromEntries(Object.entries(meta['raw-world']).map(([id,r])=>[id,r.n])));
  const node = Object.values(cert.nodeChecks).reduce((a,b)=>a+b,0);
  assert.equal(node,297);
  assert.equal(cert.matrixFrames,matrixFrames);
  assert.equal(bundle.thresholdOutput,String(matrixFrames));
  assert.equal(cert.failures,0);
  assert.deepEqual(Object.values(cert.groups).map(g=>[g.frames,g.failed]),
    [[2067,0],[118512,0],[145500,0],[1326,0],[1200,0],[5280,0]]);
  assert.equal(cert.motionAsserts,220);
  assert.equal(cert.transitions,2850);
  assert.equal(cert.loops,186);
  assert.equal(cert.workers.frames,328944);
  assert.equal(cert.workers.failed,0);
  assert.deepEqual(cert.live.hz,[20,30,60,120]);
  assert.deepEqual(cert.detectedFaults,('neck.gap face.buried arm.length leg.length hand.snap pistol rifle '+
    'hip.open glove.missing tool skull.socket boot.buried arm.stretch').split(' '));
  const parity=cert.withinCandidateParity;
  assert.equal(parity.matchedSamples,24325);
  assert.deepEqual(Object.keys(parity.versions),['raw','AB-A','AB-B','AB-switch','B']);
  const variants=Object.values(parity.versions);
  assert.ok(variants.every(v=>v.namespace===namespace && /^[\da-f]{64}$/.test(v.traceSha256) &&
    v.traceSha256===variants[0].traceSha256));
  assert.deepEqual(cert.convoy.chrome,cert.convoy.node);
  const details={
    suites:{node,counts:cert.nodeChecks},clearance:{rays:cert.geometryRays},body:{frames:cert.bodyFrames},
    matrix:{frames:cert.matrixFrames,failed:cert.failures,groups:cert.groups,transitions:cert.transitions,loops:cert.loops},
    thresholds:{assertions:cert.motionAsserts,frames:bundle.thresholdOutput},
    workers:cert.workers,live:cert.live,inject:cert.detectedFaults,
    parity:{samples:parity.matchedSamples,versions:variants.length,trace:variants[0].traceSha256}
  };
  for (const [i,v] of cert.interactions.entries()) details['interaction-'+i]=v;
  return names.map(id=>({id,ok:true,detail:{seconds:meta.results[id].seconds,result:details[id]??'通过'}}));
}

function collect(work) {
  const cwd=path.join(work,'D24TPS');
  const record=read(path.join(work,'execution.json'));
  const dir=path.join(cwd,'evidence/protection',slug(record.id)+'-river');
  assertSources(cwd);
  const meta=read(path.join(dir,'summary.json'));
  const cert=read(path.join(dir,'verified.json'));
  const text=name=>fs.readFileSync(path.join(dir,name),'utf8');
  // Keep the actual command except for this machine's interpreter path.
  meta.results.thresholds.cmd[0]='<python>';
  const bundle={
    schema:1,record,dependencies:tools,meta,cert,
    fixtureSha256:sha(normalize(text('fixtures.diff'))),
    thresholdOutput:text('thresholds.log').trim(),
    rawArtFailure:text('raw-art.log').match(/AssertionError \[ERR_ASSERTION\]: private storage/)?.[0],
    rawDigests:{summary:fileSha(path.join(dir,'summary.json')),verified:fileSha(path.join(dir,'verified.json')),
      fixture:fileSha(path.join(dir,'fixtures.diff'))}
  };
  inspect(bundle);
  return bundle;
}

function emit(out,bundle,imported=false) {
  const checks=inspect(bundle);
  fs.mkdirSync(path.join(out,'raw'),{recursive:true});
  put(path.join(out,evidence),bundle);
  return [{
    id:'protection-tps',title:imported?'完整保护 · 独立实测证据复核':'完整保护 · 本次执行',
    version:'TPS',kind:'current',suite:'protection',sha256:page,
    checkerSha256:tools['qa/protect_check.py'],evidence,checks,errors:[],exitCode:0,
    command:imported?'复核独立实测 '+bundle.meta.label:'qa/protect.py river + qa/protect_check.py',
    origin:imported?'verified-import':'fresh-run',durationMs:imported?0:bundle.record.elapsedMs,
    runLabel:bundle.meta.label,originalDurationMs:bundle.record.elapsedMs
  }];
}
function importVerified(dir,out) {
  const summary=verify(dir);
  assert.equal(summary.adapter,'protection');
  assert.equal(summary.status,'pass');
  assert.equal(summary.results.length,1);
  const row=summary.results[0];
  assert.equal(row.origin,'fresh-run');
  assert.equal(row.evidence,evidence);
  const bundle=read(path.join(dir,evidence));
  assert.equal(row.runLabel,bundle.meta.label);
  assert.equal(row.sha256,page);
  assert.deepEqual(inspect(bundle),row.checks);
  assertSources(path.join(rootHere,'D24TPS'));
  return emit(out,bundle,true);
}

async function run({root,scratch,out,env,log=console.log}) {
  const src=path.join(root,'D24TPS');
  assertSources(src);
  const work=fs.mkdtempSync(path.join(scratch,'guard-'));
  const cwd=path.join(work,'D24TPS');
  const record={id:'m2'+randomBytes(4).toString('hex'),started:new Date().toISOString(),commands:[]};
  const start=Date.now();
  for(const k of ['game','motion','review','tests','M71','design','qa','make.py','baseline.json']) {
    fs.cpSync(path.join(src,k),path.join(cwd,k),{recursive:true,errorOnExist:true,force:false});
  }
  for(const k of ['D24C','D24D']) fs.cpSync(path.join(root,k),path.join(work,k),{recursive:true});
  const windows=process.platform==='win32';
  for(const args of commands(record.id)) {
    log('TPS · '+args.join(' '));
    const p=spawnSync(windows?'py':'python3',[...(windows?['-3']:[]),'-B','-X','utf8',...args],
      {env,cwd,windowsHide:true,encoding:'utf8',timeout:1800000});
    if(p.error) throw p.error;
    record.commands.push({args,exitCode:p.status});
    record.elapsedMs=Date.now()-start;
    if(p.status!==0) {
      const summary=path.join(cwd,'evidence/protection',record.id+'-river','summary.json');
      const failures=fs.existsSync(summary)?read(summary).failures:undefined;
      put(path.join(out,'protection-interrupted.json'),{record,failures});
      throw Error('完整保护无法签发证书 · '+args[0]+' · '+(failures?.join(',') || p.status));
    }
    assertSources(cwd);
  }
  put(path.join(work,'execution.json'),record);
  return emit(out,collect(work));
}

function publish(out,results) {
  const bundle=read(path.join(out,evidence));
  const data={schema:1,adapter:'protection',mode:'run',label:path.basename(out),createdAt:bundle.record.started,
    finishedAt:new Date(Date.parse(bundle.record.started)+bundle.record.elapsedMs).toISOString(),
    environment:{node:bundle.meta.node,platform:process.platform,browser:'Chrome '+bundle.cert.browser},
    name:'两岸版 · 完整保护',errors:[],recordings:[],results,...summarize(results),
    limitations:['未筛选的 28 个正式命令。两项旧版原样诊断按预期退出 1，独立核对，不作为通过项。',
      '动作矩阵与五路一致性属于既有保护，不能替代新监测开关的干扰测试。'],
    runCommand:'node GameChecker/adapters/animwar-m2/protect.cjs'};
  data.results[0].command=data.runCommand;
  put(path.join(out,'summary.json'),data);
  fs.writeFileSync(path.join(out,'report.html'),require('../../core/report.cjs').render(data),{flag:'wx'});
  snapshot(out,[evidence,'summary.json','report.html']);
  return verify(out);
}
if(require.main===module) {
  (async()=>{
    const label=slug(process.argv[2]||'run-protect-'+Date.now());
    const out=path.join(rootHere,'GameChecker/reports',label);
    const {withWorkspace}=require('../../core/storage.cjs');
    await withWorkspace(path.join(rootHere,'GameChecker'),path.join(rootHere,'.m9-work'),async scratch=>{
      fs.mkdirSync(path.dirname(out),{recursive:true});
      fs.mkdirSync(out);
      const {env}=require('../../core/run.cjs').environment();
      const rows=await run({root:rootHere,scratch,out,env});
      console.log(publish(out,rows).status,label);
    },{isolateTemp:true});
  })().catch(e=>{console.error(e.message);process.exitCode=2;});
}
module.exports=Object.assign(run,{collect,emit,publish,inspect,importVerified});
