'use strict';
// The adaptive policy has a wall-clock budget. Replay every accepted W input
// separately, including the minimized counterexample, regardless of throughput.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const [gc,out]=process.argv.slice(2);
const {session}=require(path.join(gc,'adapters/animwar-m6/engine.cjs'));
const {compact}=require(path.join(gc,'adapters/animwar-m6/replay.cjs'));
const {environment}=require(path.join(gc,'core/run.cjs'));
const {sha,fileSha,verify}=require(path.join(gc,'core/model.cjs'));
const base=path.dirname(gc),prev=path.resolve(__dirname,'../../GameChecker/reports/Q0-m6');
const rec=verify(prev);assert.equal(rec.adapter,'animwar-m6');assert.equal(rec.status,'fail');
const source=path.join(prev,'raw/study-W.json'),data=require(source).raw;
const stamp=v=>sha(JSON.stringify(v));
async function scan(){
 const {env,chromium}=environment();
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 const results=[],trials=[],target=fileSha(path.join(base,'D24W/dist/river.html'));
 try{
  for(const arm of data.arms){
   const s=await session(browser,base,'W');
   assert.equal(s.sha256,target);
   try{
    for(const device of ['keyboard','touch'])await s.run({location:'ditch',actions:[{op:'idle',frames:12}],device});
    let red=0,initial=0,exact=0,changed=0;
    const issues=[],changes=[];
    for(const [index,{spec,result}] of arm.rows.entries()){
     const curr=compact(await s.run(spec));
     if(result.hitCount)red++;
     if(stamp(curr.initial)===stamp(result.initial))initial++;
     if(stamp(result)===stamp(curr))exact++;
     else if(!result.hitCount){changed++;if(changes.length<6)changes.push({index,spec,before:result,after:curr})}
     if(curr.hitCount)issues.push({index,groups:curr.groups});
    }
    results.push({kind:arm.kind,count:arm.rows.length,red,initial,exact,changed,issues,changes});
    console.log(arm.kind,arm.rows.length,red,issues.length,initial,exact,changed);
   }finally{await s.close()}
  }
  for(const [index,e] of data.replays.entries())for(let round=1;round<=3;round++){
   const s=await session(browser,base,'W');
   try{
    const trial=await s.run(e.minimal,true);
    assert.equal(stamp(trial.initial),stamp(e.trials[0].initial));
    trials.push({index,round,spec:e.minimal,trial});console.log('minimal',index,round,trial.hits.length);
   }finally{await s.close()}
  }
 }finally{await browser.close()}
 const same=data.sha256===target;
 const ok=results.every(r=>r.initial===r.count&&!r.issues.length)&&trials.every(t=>!t.trial.hits.length);
 if(same)assert.ok(results.every(r=>r.exact===r.count));
 fs.writeFileSync(path.join(out,'retest.json'),JSON.stringify({source:fileSha(source),target,results,trials,ok}));
 if(!ok)process.exitCode=1;
}
scan().catch(e=>{console.error(e);process.exitCode=2});

