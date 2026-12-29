'use strict';
// Producer-side qualification, separate from the standalone checker distributed to users.
// node GameChecker/tests/m8-transfer.cjs <ASTRA.html> <new-label>
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {pack}=require('../portable/pack.cjs'),{home,frozen}=require('../portable/check.cjs');
const {withWorkspace}=require('../core/storage.cjs'),{environment}=require('../core/run.cjs');
const {fileSha,put,slug,verify,snapshot}=require('../core/model.cjs');
function kitEnvironment(base,chrome,tmp){
  const backup={...process.env};
  try{
    process.env.PATH=path.join(process.env.SystemRoot,'System32');
    delete process.env.FFMPEG_PATH;
    process.env.TEMP=process.env.TMP=process.env.TMPDIR=tmp;
    if(!chrome)return environment().env; // evidence-only CLI, no child permission
    process.env.CHROME_PATH=chrome;
    const kit=path.join(base,'GameChecker');
    process.env.GC_PLAYWRIGHT_MODULE=require.resolve(path.join(kit,'node_modules','playwright-core'));
    const {env}=require(path.join(kit,'core/run.cjs')).environment();
    assert.equal(env.PLAYWRIGHT_PATH,path.join(kit,'core/browser.cjs'));
    return env;
  }finally{
    for(const key of Object.keys(process.env))if(!Object.hasOwn(backup,key))delete process.env[key];
    Object.assign(process.env,backup);
  }
}
const root=path.dirname(home);
const expected={
  astra:{'voyage-v0302':[],'voyage-shifted':[['anchor-stable',21],['resume-position',28]],
    'thrust-v0302':[],'thrust-lost-key':[['engine',10],['displacement',11]]},
  'animwar-m8':{'chapter-W':[],'chapter-W-loss':[['progress',8]]},
  stars:{'stars-normal':[],'stars-drop-enter':[['enter',4]]}
};
function copy(src,dst) { fs.cpSync(src,dst,{recursive:true,force:false,errorOnExist:true}); }
function invoke(bin,args,options={},status=0) {
  const started=Date.now();
  const p=spawnSync(bin,args,{encoding:'utf8',windowsHide:true,timeout:240000,...options});
  if (p.error) throw p.error;
  assert.equal(p.status,status,(p.stderr||p.stdout).slice(-2400));
  return {ms:Date.now()-started,stdout:p.stdout,stderr:p.stderr};
}
// Restrict the Node host to this kit. Browser pages also use the core's offline route.
// Child process permission is required to start stock Chrome, not an OS-level sandbox.
function command(base,chrome,args,code=0) {
  const tmp=path.join(base,'tmp');
  fs.mkdirSync(tmp,{recursive:true});
  const env=kitEnvironment(base,chrome,tmp);
  const flags=['--permission','--allow-fs-read='+base,'--allow-fs-write='+base];
  if (chrome) flags.push('--allow-child-process','--allow-fs-read='+chrome);
  return invoke(process.execPath,[...flags,...args],{cwd:base,env},code);
}
function contents(base) {
  const files={};
  function visit(dir) {
    for(const name of fs.readdirSync(dir).sort()) {
      const f=path.join(dir,name),stat=fs.lstatSync(f);
      assert.ok(!stat.isSymbolicLink());
      if (stat.isDirectory()) visit(f);
      else files[path.relative(base,f).split(path.sep).join('/')]=fileSha(f);
    }
  }
  visit(base);
  return files;
}
function distribute(source,zip,base) {
  const code=[
    'from pathlib import Path','import zipfile,sys',
    'source,archive,dest=map(Path,sys.argv[1:])',
    'with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED) as z:',
    ' for f in sorted((source/"GameChecker").rglob("*")):',
    '  if f.is_file(): z.write(f,f.relative_to(source).as_posix())',
    ' z.write(source/"GameChecker"/"portable"/"README.md","README.md")',
    'with zipfile.ZipFile(archive) as z:',
    ' assert z.testzip() is None',
    ' z.extractall(dest)'
  ].join('\n');
  const {ms}=invoke('py',['-3','-I','-B','-X','utf8','-c',code,source,zip,base]);
  const unpacked=contents(path.join(base,'GameChecker'));
  assert.deepEqual(unpacked,contents(path.join(source,'GameChecker')));
  assert.deepEqual(fs.readdirSync(base).sort(),['GameChecker','README.md']);
  for(const key of Object.keys(unpacked)) {
    if (key.startsWith('node_modules/')) continue;
    const text=fs.readFileSync(path.join(base,'GameChecker',key),'utf8');
    assert.doesNotMatch(text,/animwar|D24TPS|D24W|shuangxi|归途|[a-z]:[\\/]Users[\\/]/i,key);
  }
  copy(path.join(source,'game'),path.join(base,'game'));
  return {zip:path.basename(zip),ms,sha256:fileSha(zip),bytes:fs.statSync(zip).size,files:Object.keys(unpacked).length+1};
}
function qualify(base,adapter,label,source,tool,proof) {
  const run=(...args)=>command(base,tool.CHROME_PATH,args);
  const h=path.join(base,'GameChecker');
  assert.deepEqual(fs.readdirSync(path.join(h,'adapters')),[adapter]);
  const probe=run('-e','console.log(JSON.stringify(process.argv.slice(1).map(f=>process.permission.has("fs.read",f))))',
    home,source,tool.GC_PLAYWRIGHT_MODULE,path.join(h,'cli.cjs'));
  const permission=JSON.parse(probe.stdout);
  assert.deepEqual(permission,[false,false,false,true]);
  const pre=run('GameChecker/portable/check.cjs',adapter),info=JSON.parse(pre.stdout);
  assert.ok(info.local && !info.ffmpeg && info.tree===frozen());
  if(adapter!=='stars') assert.ok(info.webgl2);
  assert.equal(info.game,fileSha(source));
  console.log(adapter,'preflight',info.browser,info.playwright);
  const first=label, second=label+'-replay', cli='GameChecker/cli.cjs';
  const record=run(cli,'run',adapter,'--label',first);
  console.log(record.stdout.split('pass {')[0].trim());
  const replay=run(cli,'replay',adapter,'--from',first,'--label',second);
  const pair=run('GameChecker/portable/pair.cjs',adapter,first,second);
  const result=JSON.parse(pair.stdout);
  assert.deepEqual(result.triggers,expected[adapter]);
  const checks=[];
  for(const token of [first,second]) {
    const report=path.join(h,'reports',token),data=verify(report);
    const check=run(cli,'verify','--from',token);
    const ui=run('GameChecker/tests/review.cjs',token);
    const offsite=path.join(proof,'GameChecker','reports',token);
    copy(report,offsite);
    const offline=command(proof,'',[cli,'verify','--from',token]);
    assert.equal(fileSha(path.join(report,'manifest.json')),fileSha(path.join(offsite,'manifest.json')));
    const bytes=Object.keys(contents(report)).reduce((sum,f)=>sum+fs.statSync(path.join(report,f)).size,0);
    checks.push({label:token,stats:data.breakdown.capture,verifyMs:check.ms,reviewMs:ui.ms,offlineMs:offline.ms,
      reportSha256:fileSha(path.join(report,'report.html')),manifestSha256:fileSha(path.join(report,'manifest.json')),bytes});
  }
  const plugin=path.join(h,'adapters',adapter,'index.cjs');
  const lines=fs.readFileSync(plugin,'utf8').trimEnd().split(/\r?\n/);
  assert.equal(info.game,fileSha(path.join(base,'game','index.html')));
  assert.equal(info.game,fileSha(source));
  console.log(adapter,record.ms,replay.ms,'ms',JSON.stringify(checks[0].stats));
  return {preflight:info,permissions:{originalChecker:permission[0],sourceHtml:permission[1],
    referencePlaywright:permission[2],kitCli:permission[3]},adapter:{lines:lines.length,
    nonBlank:lines.filter(l=>l.trim()).length,bytes:fs.statSync(plugin).size,sha256:fileSha(plugin)},
    preflightMs:pre.ms,runMs:record.ms,replayMs:replay.ms,pairMs:pair.ms,pair:result,checks};
}
async function transfer(scratch,source,label) {
  assert.equal(process.platform,'win32');
  const started=Date.now(),tree=frozen(),tool=environment().env;
  const prefix=slug(label),out=path.join(home,'reports',prefix+'-transfer');
  const variants=[['astra','ASTRA'],['animwar-m8','W'],['stars','template']];
  for(const [,tag] of variants) for (const suffix of ['','-replay'])
    assert.ok(!fs.existsSync(path.join(home,'reports',prefix+'-'+tag+suffix)),'复测须使用新标签');
  const proof=path.join(process.env.TEMP,'verify-only');
  assert.ok(!path.resolve(process.env.TEMP).toLowerCase().startsWith(root.toLowerCase()+path.sep));
  fs.mkdirSync(out);
  for(const part of ['cli.cjs','core'])copy(path.join(home,part),path.join(proof,'GameChecker',part));
  const record={started:new Date(started).toISOString(),tree,platform:os.platform()+' '+os.release()+' '+os.arch(),
    isolation:'Separate temp roots. Bundled Playwright. Restricted Node reads. Offline browser routes. Verification with only cli + core + reports.',
    projects:{},negative:[]};
  const kit={};
  for(const [adapter,tag] of variants) {
    const input=adapter==='astra'?source:adapter==='stars'?path.join(home,'portable','template','example.html'):
      "E:\\0qyx\\dev\\0Idea\\0Game\\AnimWar\\D24R\\dist\\river.html";
    const base=kit[adapter]=path.join(process.env.TEMP,tag);
    const stage=adapter==='astra'?path.join(scratch,'package'):base;
    const before=Date.now();
    pack(adapter,stage,input);
    const packMs=Date.now()-before;
    if(adapter==='astra') record.distribution=distribute(stage,path.join(out,'GameChecker-M8-ASTRA.zip'),base);
    const pre=qualify(base,adapter,prefix+'-'+tag,input,tool,proof);
    record.projects[adapter]={packMs,...pre};
    if (adapter==='astra') {
      const test=command(base,tool.CHROME_PATH,['--test','--test-isolation=none','GameChecker/tests/m8-contract.test.cjs']);
      assert.match(test.stdout,/pass 6/);
      record.contractTests=6;
    }
  }
  // Put only foreign evidence into each completed test directory, never its game or adapter.
  for (const [adapter,tag] of [['astra','W'],['animwar-m8','ASTRA']]) {
    const from=prefix+'-'+tag;
    const base=kit[adapter];
    copy(path.join(proof,'GameChecker','reports',from),path.join(base,'GameChecker','reports',from));
    const attempt=command(base,tool.CHROME_PATH,['GameChecker/cli.cjs','replay',adapter,'--from',from,'--label','foreign'],2);
    assert.match(attempt.stderr,/适配器不一致/);
    assert.ok(!fs.existsSync(path.join(base,'GameChecker','reports','foreign')));
    record.negative.push({adapter,from,exitCode:2,reason:'适配器不一致',noOutput:true});
  }
  assert.deepEqual(fs.readdirSync(path.join(proof,'GameChecker')).sort(),['cli.cjs','core','reports']);
  for(const name of fs.readdirSync(path.join(proof,'GameChecker','reports'))) {
    const dst=path.join(home,'reports',name);
    copy(path.join(proof,'GameChecker','reports',name),dst);
    assert.equal(verify(dst).status,'pass');
  }
  assert.equal(tree,frozen());
  record.finished=new Date().toISOString();
  record.durationMs=Date.now()-started;
  put(path.join(out,'transfer.json'),record);
  snapshot(out,['transfer.json',record.distribution.zip]);
  console.log('M8 OK',record.durationMs,'ms',record.distribution.sha256);
}
if(require.main===module)withWorkspace(home,null,scratch=>transfer(scratch,path.resolve(process.argv[2]),process.argv[3]),
  {isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2;});
