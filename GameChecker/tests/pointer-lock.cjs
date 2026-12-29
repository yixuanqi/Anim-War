'use strict';
// Exercise the original, hash-checked 32-case input suite in a private copy.
// The historic "native" case now tests successful *virtual* acquisition only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {environment}=require('../core/run.cjs');
const {inputPolicy,chromium}=require('../core/browser.cjs');
const {withWorkspace}=require('../core/storage.cjs');
const {fileSha,read}=require('../core/model.cjs');
const {inspect}=require('../adapters/animwar/suites.cjs');
const home=path.dirname(__dirname),root=path.dirname(home);

async function run(version='D24TPS') {
  assert.ok(['D24TPS','D24R'].includes(version),'请选择 D24TPS 或 D24R');
  const {env}=environment();
  assert.equal(require(env.PLAYWRIGHT_PATH).chromium,chromium);
  const script=path.join(root,'D24TPS/qa/tps-input.cjs');
  const checkerSha256='a1231d2f7cae42820ee2274556870988b9291eaec5693520c08f92e5723ac0d8';
  assert.equal(fileSha(script),checkerSha256);
  const source=path.join(root,version,'dist/river.html'),sha256=fileSha(source);
  return withWorkspace(home,null,async cwd=>{
    fs.mkdirSync(path.join(cwd,'dist'));
    fs.copyFileSync(source,path.join(cwd,'dist/river.html'));
    const job=spawnSync(process.execPath,[script],{cwd,env,windowsHide:true,encoding:'utf8',timeout:120000});
    if(job.error) throw job.error;
    const doc=read(path.join(cwd,'evidence/tps/inputs.json'));
    const row={suite:'input',version,checkerSha256,sha256,errors:[],exitCode:job.status};
    inspect(row,doc);
    assert.equal(fileSha(source),sha256);
    assert.deepEqual(row.errors,[],job.stderr+job.stdout+JSON.stringify(row.errors));
    assert.equal(job.status,0,job.stderr+job.stdout);
    assert.deepEqual(doc.failures,[]);
    return {version,sha256,checkerSha256,...inputPolicy,chrome:doc.chrome,
      cases:row.checks.length,passed:row.checks.filter(c=>c.ok).length,
      groups:[...new Set(row.checks.map(c=>c.id.split('/')[0]))],
      nativeSystemLockTested:false};
  },{isolateTemp:true});
}
if(require.main===module)run(process.argv[2]).then(x=>console.log(JSON.stringify(x,null,2)))
  .catch(e=>{console.error(e);process.exitCode=1});
module.exports={run};
