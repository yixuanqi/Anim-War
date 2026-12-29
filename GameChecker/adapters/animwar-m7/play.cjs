'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../core/run.cjs');
const {withWorkspace,requireSpace}=require('../../core/storage.cjs');
const {play}=require('../../core/play.cjs');
const {slug}=require('../../core/model.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const home=path.resolve(__dirname,'../..'),root=path.dirname(home);
async function main(){
  const label=slug(process.argv[2]),ids=process.argv.slice(3);
  assert.ok(ids.length&&ids.length<=3&&new Set(ids).size===ids.length&&ids.every(id=>/^[A-Z]$/.test(id)));
  const {env,chromium}=environment();
  await withWorkspace(home,path.join(root,'.m9-work'),async scratch=>{
    const {output}=buildCandidate(root,scratch,{wolf:true,fix:false}),source=fs.readFileSync(output,'utf8');
    const out=path.join(home,'reports',label);
    fs.mkdirSync(out);
    const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
    try{
      const results=await Promise.allSettled(ids.map(id=>play({browser,id,source,version:'W',dir:path.join(out,id),space:()=>requireSpace(home)})));
      for(const r of results)if(r.status==='rejected')throw r.reason;
    }finally{await browser.close()}
  },{isolateTemp:true});
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
