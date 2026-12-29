'use strict';
// Run one experiment in an isolated profile for development. No report is reused.
const {environment}=require('../core/run.cjs');
const {withWorkspace}=require('../core/storage.cjs');
const {validate}=require('../adapters/animwar-m4/index.cjs');
const {probe}=require('../adapters/animwar-m3/probe.cjs');
const {buildCandidate}=require('../adapters/animwar-m3/candidate.cjs');
const path=require('node:path');
const home=path.resolve(__dirname,'..'),root=path.dirname(home);
async function main(folder){
 const [name,variant='TPS',extra]=process.argv.slice(2);
 if(!['W','TPS'].includes(variant))throw Error('仅允许 W / TPS');
 if(!['ledger','world','saves'].includes(name))throw Error('请指定 ledger、world 或 saves');
 const mod=require('../adapters/animwar-m4/'+name+'.cjs');
 const {env,chromium}=environment();
 const project=variant==='W'?buildCandidate(root,folder,{wolf:true,fix:false}).base:root;
 const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
   const r=await probe(browser,project,variant,mod);
   validate(name,r,variant);
   console.log(variant,name,r.checks.length,'checks',r.cases.length,'cases');
   console.log(JSON.stringify(r.checks?.filter(c=>!c.ok)).slice(0,1800));
   console.log(JSON.stringify(r.calibration||[]).slice(0,900));
   if(extra)console.log(JSON.stringify(r[extra])?.slice(0,2000));
   if(r.checks?.some(c=>!c.ok))process.exitCode=1;
 }finally{await browser.close();}
}
withWorkspace(home,path.join(root,'.m9-work'),main,{isolateTemp:true})
 .catch(e=>{console.error(e);process.exitCode=2;});
