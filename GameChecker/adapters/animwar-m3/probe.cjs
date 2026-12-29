'use strict';
const path=require('node:path');
const fs=require('node:fs');
const {sha}=require('../../core/model.cjs');
const builds={
  W:['D24W','ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf'],
  WRise:['D24W','35c9340ce1a41ecd0f6c0b306146eada3ad84ed96daa4d1d3b1643358345ff46'],
  Rise:['D24TPS','8a445a8785102cc59ecfb9d5153313a48f94ad5e4da2b85b273703b6543a03b3'],
  TPS:['D24TPS','35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a'],
  B:['D24','f73ac9ec3ea08632e023293fcf691300446699a95feaa67b6b8c0e82ba434f3d']
};
function build(root,version) {
  const [folder,sha256]=builds[version];
  const source=fs.readFileSync(path.join(root,folder,'dist','river.html'),'utf8');
  if(sha(source)!==sha256)throw Error('单页版本不匹配 '+version);
  return {source,sha256};
}
async function probe(browser,root,version,experiment) {
  const {source,sha256}=build(root,version);
  const seam='/* SX QA SEAM */', url='http://checker.invalid/index.html';
  if(source.split(seam).length!==2)throw Error('观察入口变化');
  const html=source.replace(seam,()=>';window.gcRun=('+experiment.run.toString()+');');
  const ctx=await browser.newContext({viewport:{width:1120,height:680},serviceWorkers:'block'});
  try{
    const page=await ctx.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await ctx.route('**/*',r=>{
      if(r.request().url()===url && r.request().isNavigationRequest())
        return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push('额外请求 '+r.request().url());
      return r.abort();
    });
    await page.goto(url);
    const raw=await page.evaluate(()=>window.gcRun());
    if(errors.length)throw Error(errors.join('\n'));
    const data=experiment.analyze?experiment.analyze(raw):raw;
    return {...data,version,sha256,browser:browser.version()};
  }finally{await ctx.close();}
}
module.exports={probe,build,builds};
