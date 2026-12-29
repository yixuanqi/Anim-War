'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {sha,fileSha,slug} = require('../core/model.cjs');
const {requireSpace} = require('../core/storage.cjs');
const home=path.dirname(__dirname), baseline=require('./baseline-1.1.0.json');
const original=require('./baseline.json');
function archivedTree(){
  assert.equal(sha(JSON.stringify(original.files)),original.tree,'原版清单不完整');
  assert.equal(original.tree,baseline.previous,'原版清单已改变');
  return original.tree;
}
function frozen() {
  archivedTree();
  const files=['cli.cjs',...fs.readdirSync(path.join(home,'core')).sort().map(n=>'core/'+n)];
  const current=Object.fromEntries(files.map(f=>[f,fileSha(path.join(home,f))]));
  assert.deepEqual(current,{...original.files,...baseline.changes},'CLI 或核心文件与冻结版不符');
  assert.equal(sha(JSON.stringify(current)),baseline.tree,'冻结清单不完整');
  return baseline.tree;
}
async function check(adapter) {
  const tree=frozen();
  requireSpace(home);
  const {environment}=require('../core/run.cjs');
  const {env,chromium}=environment();
  const playwright=require(path.join(path.dirname(env.GC_PLAYWRIGHT_MODULE),'package.json')).version;
  const local=fs.realpathSync(env.GC_PLAYWRIGHT_MODULE)===path.join(home,'node_modules','playwright-core','index.js');
  const specs=require(path.join(home,'adapters',slug(adapter),'index.cjs')).scenes(path.dirname(home));
  assert.ok(specs.length>0,'没有录制场景');
  const groups=new Set();
  for(const spec of specs) {
    assert.equal(fs.realpathSync(spec.file),path.join(path.dirname(home),'game','index.html'),'请使用本套件中的游戏副本');
    require('../core/record.cjs').validateInputs(spec.inputs,spec.steps);
    groups.add(spec.group);
  }
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    const webgl2=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
    return {version:baseline.version,tree,node:process.version,playwright,local,browser:browser.version(),
      ...require('../core/browser.cjs').inputPolicy,
      webgl2,ffmpeg:!!env.FFMPEG_PATH,adapter,groups:[...groups],scenes:specs.length,game:fileSha(specs[0].file)};
  } finally { await browser.close(); }
}
if(require.main===module) require('../core/storage.cjs').withWorkspace(home,null,()=>check(process.argv[2]),{isolateTemp:true})
  .then(data=>console.log(JSON.stringify(data,null,2))).catch(e=>{console.error(e.message);process.exitCode=2;});
module.exports={frozen,archivedTree,home};
