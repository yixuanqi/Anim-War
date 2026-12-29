'use strict';
// Run from the repository root. Every visitor has a new context. All children
// receive the full controlled environment, including Python -> Node chains.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,read,slug}=require('../../GameChecker/core/model.cjs');
const {play}=require('../../GameChecker/core/play.cjs');
const root=path.dirname(home),dir=path.join(root,'Quality'),reports=path.join(home,'reports');
const {env,chromium}=environment(),target=path.join(root,'D24R/dist/river.html');
const hash='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const tree='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
const jobs={
  motion:['W-motion m2','W-m1 m1','W-m8 m8','wolf wolf'],
  world:['m4-restore m4-restore','m4 m4','m3-w m3-w','m6 m6','sweep sweep'],
  study:['cards study cards','meter study meter','proof study proof'],
  baseline:['W-av av','W-pages m4-restore','W-world m4','W-map m3-w','W-explore m6'],
  replay:['replay study replay'], phase:['phase phase'], score:['score score'],
  phaseA:['phase-A phase A'], phaseC:['phase-C phase C']
};
function gate(){
  assert.equal(frozen(),tree);assert.equal(fileSha(target),hash);
  assert.equal(require(env.PLAYWRIGHT_PATH).chromium,chromium);requireSpace(home);
  for(const x of ['R','TPS']){
    const a=JSON.parse(fs.readFileSync(path.join(dir,'evidence/R5-env',x+'.json'),'utf8').replace(/^\uFEFF/,''));
    assert.ok(a.headless&&a.pointerLock==='virtual-v1'&&a.cases===32&&a.passed===32&&!a.nativeSystemLockTested);
  }
}
async function visitors(group){
 const ids=group==='blind'?['A','B','C']:['F','G'];
 const out=path.join(reports,'R5-'+group);fs.mkdirSync(out);
 const source=fs.readFileSync(target,'utf8');
 await withWorkspace(home,path.join(root,'.m9-work'),async()=>{
   const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
   try{
    const all=await Promise.allSettled(ids.map(id=>play({browser:b,id,version:'R',source,dir:path.join(out,id),space:()=>requireSpace(home)})));
    for(const r of all)if(r.status==='rejected')throw r.reason;
    for(const id of ids){
     const data=read(path.join(out,id,'result.json'));
     assert.ok(data.sha256===hash&&data.empty&&!data.errors.length&&!['error','timeout'].includes(data.stop));
    }
   }finally{await b.close()}
 },{isolateTemp:true});
}
function child(args,log){
 const fd=log?fs.openSync(log,'wx'):null;
 try{
  const run=spawnSync(process.execPath,args,{cwd:root,env:{...env,GC_STUDY:'R5-cards'},windowsHide:true,stdio:log?['ignore',fd,fd]:'inherit'});
  if(run.error)throw run.error;
  return run.status??2;
 }finally{if(fd!==null)fs.closeSync(fd)}
}
async function main(task,...args){
 gate();
 if(['blind','long'].includes(task))return visitors(task);
 if(task==='vote'){
   const [id,action]=args;
   assert.ok(/^[ABC]$/.test(id)&&['1','2','3','after','play'].includes(action));
   assert.ok(fs.existsSync(path.join(reports,'R5-blind',id,'result.json')));
   if(action==='play')return batch(['vote-'+id+' study '+id],'R');
   process.exitCode=child(['GameChecker/choice.cjs',...args]);return;
 }
 if(task==='pad'){
   const [id,input='show',reason='']=args;
   assert.match(id,/^[ABCFG]$/);
   process.exitCode=child(['GameChecker/pad.cjs',id,input,reason,/[ABC]/.test(id)?'R5-blind':'R5-long']);return;
 }
 assert.ok(Object.hasOwn(jobs,task));
 batch(jobs[task],task==='baseline'?'W':'R');
}
function batch(lines,stage){
 let ret=0;
 for(const line of lines){
   gate();const [label,...args]=line.split(' '),tag=slug('R5-'+label);
   const log=path.join(dir,'logs',tag+'.log'),start=new Date();
   console.log(tag,start.toISOString());
   const code=child(['Quality/qa/run.cjs',stage,tag,...args],log);
   const row={tag,stage,tree,start,finished:new Date(),code,output:fileSha(log)};
   fs.writeFileSync(log+'.json',JSON.stringify(row,null,2),{flag:'wx'});
   console.log(row.tag,code,row.finished.toISOString());ret=Math.max(ret,code);
   if(code>1)console.error(fs.readFileSync(log,'utf8').slice(-1300));
   if(code===3)break;
 }
 process.exitCode=ret;
}
main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=2});
