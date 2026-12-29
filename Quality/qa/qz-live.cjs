'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const home=path.resolve(__dirname,'../../GameChecker'),root=path.dirname(home);
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {play}=require('../../GameChecker/core/play.cjs');
require('../../GameChecker/portable/check.cjs').frozen();
const source=fs.readFileSync(path.join(root,'D24R/dist/river.html'),'utf8');
const out=path.join(home,'reports/QZ-blind');
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async scratch=>{
 const {env,chromium}=environment();
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const r=await Promise.allSettled(['A','B','C'].map(id=>play({browser,id,version:'R',source,dir:path.join(out,id),space:()=>requireSpace(home)})));
  for(const e of r)if(e.status==='rejected')throw e.reason;
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});





