'use strict';
// Copy the selected plugin, its offline page and an actual Playwright distribution.
// Never clone the source tree, reports, local profiles or package-manager links.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {frozen,home}=require('./check.cjs');
const {fileSha,slug}=require('../core/model.cjs');
const {requireSpace}=require('../core/storage.cjs');

function pack(adapter,destination,source) {
  const tree=frozen(), name=slug(adapter);
  const base=path.resolve(destination), target=path.join(base,'GameChecker');
  const plugin=name==='stars'?path.join(__dirname,'template'):path.join(home,'adapters',name);
  const game=source?path.resolve(source):path.join(plugin,'example.html');
  const digest=fileSha(game);
  const {env}=require('../core/run.cjs').environment();
  const pw=path.dirname(fs.realpathSync(env.GC_PLAYWRIGHT_MODULE));
  assert.equal(require(path.join(pw,'package.json')).name,'playwright-core');
  assert.ok(fs.statSync(path.join(plugin,'index.cjs')).isFile());
  requireSpace(home);
  requireSpace(path.dirname(base));
  fs.mkdirSync(base); // exclusive, including after an interrupted copy
  function copy(src,dst) {
    assert.ok(!fs.lstatSync(src).isSymbolicLink(),'禁止通过链接引入外部路径');
    if (fs.statSync(src).isDirectory()) {
      fs.mkdirSync(dst,{recursive:true});
      for (const item of fs.readdirSync(src)) copy(path.join(src,item),path.join(dst,item));
    } else {
      fs.mkdirSync(path.dirname(dst),{recursive:true});
      fs.copyFileSync(src,dst,fs.constants.COPYFILE_EXCL);
    }
  }
  for(const rel of ['cli.cjs','core','portable','tests/m8-contract.test.cjs','tests/review.cjs'])
    copy(path.join(home,rel),path.join(target,rel));
  copy(plugin,path.join(target,'adapters',name));
  copy(pw,path.join(target,'node_modules','playwright-core'));
  const index=path.join(base,'game','index.html');
  copy(game,index);
  assert.equal(fileSha(index),digest);
  return {adapter:name,tree,game:digest};
}
if(require.main===module) {
  try {
    if (![4,5].includes(process.argv.length) || (!process.argv[4] && process.argv[2]!=='stars'))
      throw Error('node GameChecker/portable/pack.cjs <adapter> <new-directory> <single-page.html>');
    console.log(JSON.stringify(pack(...process.argv.slice(2))));
  } catch(e) { console.error(e.message);process.exitCode=2; }
}
module.exports={pack};
