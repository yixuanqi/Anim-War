'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../core/run.cjs');
const {withWorkspace,requireSpace}=require('../../core/storage.cjs');
const {slug,sha}=require('../../core/model.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const {install}=require('./scenes.cjs');
const home=path.resolve(__dirname,'../..'),root=path.dirname(home);
async function host(label,task){
  const {env,chromium}=environment();
  await withWorkspace(home,path.join(root,'.m9-work'),async scratch=>{
    const {output,digest}=buildCandidate(root,scratch,{wolf:true,fix:false}),source=fs.readFileSync(output,'utf8');
    const out=path.join(home,'reports',slug(label));
    fs.mkdirSync(out);
    const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
    try{
      await task({out,source,digest,scratch,browser,env,space:()=>requireSpace(home)});
    }finally{await browser.close()}
  },{isolateTemp:true});
}
async function scene(server,name,fn){
  const {browser,source}=server;
  const url='http://play.invalid/index.html',seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')();');
  const ctx=await browser.newContext({viewport:{width:1024,height:576},serviceWorkers:'block',deviceScaleFactor:1});
  try{
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await ctx.route('**/*',r=>{
      if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push(r.request().url());return r.abort();
    });
    await page.goto(url);
    await page.clock.runFor(192);
    const start=await page.evaluate(name=>window.caseM7.prepare(name),name);
    const tape=await page.evaluate(()=>window.caseM7.tape());
    const result=await fn({page,start,tape,state:()=>page.evaluate(()=>window.caseM7.state()),
      action:tag=>page.evaluate(k=>window.caseM7.action(k),tag)});
    assert.deepEqual(errors,[]);
    return result;
  }finally{await ctx.close()}
}
if(require.main===module)host(process.argv[2],async srv=>{
  for(const [name,tags] of Object.entries({early:['walk'],late:['inspect','walk'],wet:['still'],dry:['still'],back:['inspect','return']})){
    try{await scene(srv,name,async ({page,start,tape,action})=>{
      const log=x=>console.log(name,x.tick,x.x,x.z,x.layer,x.side,x.wet,x.energy,x.phase,x.page,x.finish,x.status,x.hint,x.tip,x.valid);
      log(start);
      await page.screenshot({path:path.join(srv.out,name+'.jpg'),quality:82});
      for(const tag of tags){const d=await action(tag);log(d);if(d.panel)console.log(d.panel.slice(0,105))}
    })}catch(e){console.error(String(e).slice(0,380));process.exitCode=2}
  }
}).catch(e=>{console.error(e);process.exitCode=2});
module.exports={host,scene,home,root};
