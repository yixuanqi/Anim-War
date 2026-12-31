'use strict';
// Read the shipped scene in the isolated offline context. No game changes,
// save access, real pointer input or fallback to the user's browser.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {parseArgs}=require('node:util');
const {launch,candidate,open,fileSha,put,batch}=require('../campaign/input.cjs');
const {frozen}=require('../v22/scan.cjs');
const adapter=require.resolve('../v22/animwar.mjs');
const sources=()=>({adapter:fileSha(adapter),fabric:fileSha(require.resolve('./fabric.mjs')),scan:fileSha(__filename)});

async function capture(url){
  const {tableau}=await import(url);
  const stage=await tableau(document.createElement('canvas'));
  try{
    const {T,duration,parts:{cover}}=stage,frames=[];
    const g=cover.geometry,pos=g.attributes.position;
    if(duration!==9||!pos.count)throw Error('incomplete lift or cover');
    for(let i=0;i<=duration*2;i++){
      const time=i/2;
      stage.pose(time);
      for(let node=cover;node;node=node.parent)if(!node.visible)throw Error('hidden cover at '+time);
      const points=Array.from({length:pos.count},(_,j)=>
        new T.Vector3().fromBufferAttribute(pos,j).applyMatrix4(cover.matrixWorld).toArray());
      frames.push({time,points});
    }
    return {indices:g.index?Array.from(g.index.array):null,frames};
  }finally{stage.close()}
}

async function scan(file){
  const report={version:'2.4',sha:fileSha(file),modules:sources(),errors:[],intent:'draped'};
  const {fabric,fabricLimits}=await import('./fabric.mjs');
  report.limits=fabricLimits;
  const url='data:text/javascript;base64,'+fs.readFileSync(adapter).toString('base64');
  const browser=await launch();
  try{
    const ctx=await browser.newContext({offline:true,serviceWorkers:'block'});
    const page=await open(ctx,file,report);
    await page.locator('#hike').waitFor({state:'visible'});
    const {indices,frames}=await page.evaluate(capture,url);
    await ctx.close();
    assert.deepEqual(report.errors,[]);
    assert.equal(frames.length,19);
    report.frames=frames.map(({time,points},i)=>{
      assert.equal(time,i/2);
      const input={points,indices,intent:report.intent};
      const result=fabric(input);
      if(result.status!=='pass')report.first??={time,input,reason:result.reason};
      return {time,...result};
    });
    report.risks=report.frames.filter(r=>r.status==='risk').length;
    report.unknown=report.frames.filter(r=>r.status==='unknown').length;
    report.status=report.unknown?'unknown':report.risks?'risk':'pass';
    report.pass=report.status==='pass';
    assert.equal(fileSha(file),report.sha);
    assert.deepEqual(sources(),report.modules);
    return report;
  }finally{await browser.close()}
}

function catchesOriginal(report){
  assert.equal(report.sha,frozen,'expected the original P4 control');
  assert.equal(report.status,'risk');
  assert.ok(report.frames.every(r=>r.status==='risk'&&
    r.metrics.deepFraction>=report.limits.deepFraction&&r.metrics.meanGap>report.limits.meanGap),
    'bulky cover not reproduced throughout lift');
}

async function main(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{
    control:{type:'boolean'},report:{type:'boolean'}
  }});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]),out=values.report?batch('fabric'):null;
  const report={out,sha:fileSha(file),modules:sources(),control:!!values.control,exitCode:2};
  try{
    if(report.control)assert.equal(report.sha,frozen,'expected the original P4 control');
    const result=await scan(file);
    assert.equal(result.sha,report.sha);
    assert.deepEqual(result.modules,report.modules);
    Object.assign(report,result);
    if(report.control)catchesOriginal(report);
    report.exitCode=report.status==='unknown'?2:report.control||report.pass?0:1;
  }catch(e){report.failure=String(e.stack||e).slice(0,1200)}
  const digest=out?put(out,'result.json',JSON.stringify(report,null,2)+'\n'):null;
  const {sha,status,pass,risks,unknown,first,frames,exitCode,failure}=report;
  console.log(JSON.stringify({out,digest,sha,status,pass,risks,unknown,first:first?.time,
    frames:frames?.length,exitCode,failure}));
  process.exitCode=exitCode;
}
module.exports={scan,catchesOriginal,frozen};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
