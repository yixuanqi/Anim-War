'use strict';
// Short feedback loop between stages. The complete suites are separate.
const path=require('node:path'),assert=require('node:assert/strict');
const [gc,out,job]=process.argv.slice(2),root=path.dirname(gc);
const {environment}=require(path.join(gc,'core/run.cjs'));
const {put,fileSha}=require(path.join(gc,'core/model.cjs'));
const {probe,builds}=require(path.join(gc,'adapters/animwar-m3/probe.cjs'));
const suites={
 save:[['m4','saves',72],['m4-restore','integrity',11],['m4-restore','pages',1],['m4-restore','reload',17],['m4-restore','witness',22]],
 collision:[['m3','rise',7],['m3','side',36],['m6','confirm',1]],
 av:[['m5','visual',40],['m5','audio',16]]
};
async function run(){
 const {chromium,env}=environment(),checks=[];
 for(const [group,name,n] of suites[job]){
  const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
   const mod=require(path.join(gc,'adapters/animwar-'+group,name+'.cjs'));
   const raw=mod.collect?await mod.collect(browser,root,'W',console.log):await probe(browser,root,'W',mod);
   put(path.join(out,name+'.json'),raw);
   assert.equal(raw.sha256,builds.W[1]);assert.deepEqual(raw.errors||[],[]);
   const list=group==='m3'?require(path.join(gc,'adapters/animwar-m3/index.cjs')).evaluate(name,raw):raw.checks;
   assert.equal(list.length,n);
   if(group==='m4')require(path.join(gc,'adapters/animwar-m4/index.cjs')).validate(name,raw,'W');
   checks.push(...list);
   console.log(name,list.filter(c=>c.ok).length+'/'+n,list.filter(c=>!c.ok).map(c=>c.id));
  }finally{await browser.close()}
 }
 put(path.join(out,'checks.json'),{sha256:builds.W[1],driver:fileSha(__filename),checks});
 if(checks.some(c=>!c.ok))process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=2});

