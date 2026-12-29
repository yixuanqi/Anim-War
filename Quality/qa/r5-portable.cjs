'use strict';
// Run the existing transfer producer and its independent audit in a disposable
// work tree. The two project sources, original drivers and reports are read only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,verify,read,put,slug}=require('../../GameChecker/core/model.cjs');
const root=path.dirname(home);
const astra=path.resolve(process.argv[3]||path.join(root,'../../taptap-publisher/workspace/astra-trae/offline/ASTRA.html'));
const candidate=path.join(root,'D24R/dist/river.html');
const w='ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf';
const r='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const a='901cc0abdce60f93208f81c1729f762baa6db724a0f065d4c11caa0e5805d056';
const tree='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
const batch=slug(process.argv[2]||'R5-portable'),out=path.join(root,'Quality/evidence',batch);
const transfer='tests/m8-transfer.cjs',audit='tests/m8-audit.cjs',adapter='adapters/animwar-m8/index.cjs';
function identify(){
  assert.equal(fileSha(astra),a);
  assert.equal(fileSha(candidate),r);
  assert.equal(frozen(),tree);
}
function only(text,from,to){
  assert.equal(text.split(from).length,2,'expected one occurrence: '+from);
  return text.replace(from,()=>to);
}
// Called in the producer, outside the permission-limited child. Obtain the
// public wrapper through the kit's own run.cjs. The child inherits that whole
// environment, including the virtual input entry and its local dependency.
// Keep the original portable test's System32-only PATH (no external encoder).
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
async function execute(base){
  identify();
  fs.mkdirSync(out);
  const gc=path.join(base,'GameChecker'),reports=path.join(gc,'reports');
  const copy=(src,dst)=>fs.cpSync(src,dst,{recursive:true,force:false,errorOnExist:true});
  for(const name of ['core','cli.cjs','portable','tests/review.cjs','tests/m8-contract.test.cjs',
                     'adapters/astra','adapters/animwar-m8',audit,transfer])copy(path.join(home,name),path.join(gc,name));
  assert.equal(require(path.join(gc,'portable/check.cjs')).frozen(),tree);
  fs.mkdirSync(reports);
  const change=(name,hash,edit)=>{
    const f=path.join(gc,name);
    assert.equal(fileSha(f),hash);
    fs.writeFileSync(f,edit(fs.readFileSync(f,'utf8')));
    copy(f,path.join(out,'drivers',name));
    return {original:hash,derived:fileSha(f)};
  };
  // W is the historical compatibility key in the registered trigger list.
  // Keep it and the capture identifiers intact. Each tape carries R's digest.
  const driver=change(adapter,'3eb69e35472a480689fe3dbe56e0bde82960f392036b981998afdd865553bcc3',
    text=>only(only(text,w,r),'归途 · W 正常章存档','归途 · D24R 正常章存档（W 为适配器兼容名）'));
  const producer=change(transfer,'7908b5983008ff721c5cc5153aeecd53f6edd75d8511099f31ae44b414c02d18',text=>{
    text=only(text,"const {buildCandidate}=require('../adapters/animwar-m3/candidate.cjs');",kitEnvironment.toString());
    text=only(text,'buildCandidate(root,scratch,{wolf:true,fix:false}).output',JSON.stringify(candidate));
    const start=text.indexOf('  const env={};'),end=text.indexOf('  const flags=',start);
    assert.ok(start>0&&end>start);
    return text.slice(0,start)+"  const tmp=path.join(base,'tmp');\n  fs.mkdirSync(tmp,{recursive:true});\n  const env=kitEnvironment(base,chrome,tmp);\n"+text.slice(end);
  });
  const sourceHashes={candidate:r,astra:a,tree,driver,producer,audit:fileSha(path.join(gc,audit)),runner:fileSha(__filename)};
  put(path.join(out,'bindings.json'),sourceHashes);
  function invoke(file,args,log){
    const {env}=environment();
    const p=spawnSync(process.execPath,[path.join(gc,file),...args],
      {cwd:base,env,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024,timeout:1200000});
    fs.writeFileSync(path.join(out,log+'.log'),p.stdout||'');
    fs.writeFileSync(path.join(out,log+'.err'),p.stderr||'');
    if(p.error)throw p.error;
    assert.equal(p.status,0,(p.stderr||p.stdout).slice(-2200));
    return p.stdout;
  }
  try{
    console.log(invoke(transfer,[astra,batch],'transfer'));
    const visual=JSON.parse(invoke(audit,[batch],'audit'));
    const summary=read(path.join(reports,batch+'-transfer/transfer.json'));
    assert.equal(summary.tree,tree);
    assert.equal(summary.negative.length,2);
    assert.equal(summary.contractTests,6);
    for(const [name,digest,count,faults] of [['astra',a,24,4],['animwar-m8',r,5,1],['stars',null,3,1]]){
      const project=summary.projects[name];
      assert.ok(project.pair.matched);
      assert.equal(project.pair.frames,visual[name].total);
      assert.equal(project.checks.length,2);
      if(digest)assert.equal(project.preflight.game,digest);
      for(const {label} of project.checks){
        const data=verify(path.join(reports,label));
        assert.equal(data.status,'pass');
        assert.equal(data.environment.headless,true);
        assert.equal(data.environment.pointerLock,'virtual-v1');
        assert.equal(data.environment.input,'playwright');
        assert.equal(data.stats.invalid,0);
        assert.deepEqual(data.stats.current,{passed:count,total:count});
        assert.deepEqual(data.stats.history,{detected:faults,total:count});
        assert.equal(data.breakdown.capture.historicalExpected,faults);
        if(digest)assert.ok(data.results.every(row=>row.sha256===digest));
      }
    }
    identify();
    put(path.join(out,'checks.json'),{...sourceHashes,summary,visual});
  }finally{
    for(const name of fs.readdirSync(reports))copy(path.join(reports,name),path.join(out,name));
  }
}
withWorkspace(home,null,execute,{isolateTemp:true}).catch(e=>{console.error(e.stack);process.exitCode=2});
