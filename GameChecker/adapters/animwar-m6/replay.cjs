'use strict';
// Replay a recorded M6 input, never a fresh draw from the search policy.
const assert=require('node:assert/strict'),path=require('node:path');
const {slug,verify}=require('../../core/model.cjs');
const {withWorkspace}=require('../../core/storage.cjs');
const {groupFindings}=require('../../core/reduce.cjs');
const {environment}=require('../../core/run.cjs');
const {buildCandidate}=require('../animwar-m3/candidate.cjs');
const {home,root,versions}=require('./acquire.cjs');
const {load}=require('./index.cjs');
const {session}=require('./engine.cjs');
const {fingerprint,match}=require('./study.cjs');
const {collect:confirm}=require('./confirm.cjs');
const faults=require('./faults.cjs');
function compact({hits,frames,...data}){
  return {...data,groups:groupFindings(hits),hitCount:hits.length};
}
async function play(browser,base,version,data,mode,which='1',variant='fault',repeat='1'){
  if(mode==='fault'){
    const r=await faults.replay(browser,base,version,data.faults,which,variant,+repeat);
    console.log(version,which,variant,'#'+repeat,'实测',r.rules.join(',')||'无报警','首处',r.first?.step??'—');
    assert.ok(r.ok);
    return;
  }
  if(mode==='confirm'){
    const r=await confirm(browser,base,version);
    assert.ok(data.confirm.trials.some(t=>fingerprint(t.frames)===fingerprint(r.frames)&&
      fingerprint(t.observations)===fingerprint(r.observations)),'真实键盘轨迹有变化');
    for(const o of r.observations)console.log(version,o.actual);
    return;
  }
  const i=Number(which)-1;
  assert.ok(Number.isSafeInteger(i)&&i>=0,'序号从 1 开始');
  const s=await session(browser,base,version);
  try{
    if(mode==='reduced'||mode==='original'){
      const e=data.study.replays[i];
      assert.ok(e,'异常序号不存在');
      const spec=mode==='original'?e.spec:e.minimal;
      const observed=await s.run(spec,true),hit=match(e.target,observed);
      assert.ok(hit,'未复现相同条件的异常');
      const ref=mode==='original'?[e.original]:e.trials;
      assert.ok(ref.some(r=>fingerprint(r)===fingerprint(observed)),'轨迹与已归档输入不同');
      console.log(version,mode,'#'+which,JSON.stringify(spec.actions),hit.entity,'首次重叠步',hit.step);
    }else{
      const arm=data.study.arms.find(a=>a.kind===mode);
      assert.ok(arm&&arm.rows[i],'未知模式或超出归档范围');
      const {spec,result}=arm.rows[i];
      const actual=compact(await s.run(spec,true));
      assert.equal(fingerprint(actual),fingerprint(result),'观测摘要、事件、命中或覆盖与原件不同');
      console.log(version,mode,'#'+which,actual.steps+' 步',actual.hitCount+' 次异常命中');
    }
  }finally{await s.close()}
}
async function main(){
  const [label,v,mode,...args]=process.argv.slice(2);
  const dir=path.join(home,'reports',slug(label)),data=verify(dir);
  assert.equal(data.adapter,'animwar-m6');
  assert.notEqual(data.status,'error');
  assert.ok(versions.includes(v)||v==='both','版本应为 W、TPS 或 both');
  const observations=load(dir,data.results);
  const {env,chromium}=environment();
  await withWorkspace(home,path.join(root,'.m9-work'),async scratch=>{
    for(const version of v==='both'?versions:[v]){
      const base=version==='W'?buildCandidate(root,scratch,{wolf:true,fix:false}).base:root;
      const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
      try{
        const raw=observations[version];
        if(mode==='check'){
          for(let i=1;i<=raw.study.replays.length;i++)for(const type of ['original','reduced'])
            await play(browser,base,version,raw,type,String(i));
          for(const name of ['fixed','auto','holdout'])await play(browser,base,version,raw,name,'1');
          await play(browser,base,version,raw,'confirm');
          for(const f of raw.faults.specification.fixtures)await play(browser,base,version,raw,'fault',f.id);
        }else await play(browser,base,version,raw,mode,...args);
      }finally{await browser.close()}
    }
  },{isolateTemp:true});
}
if(require.main===module)main().catch(e=>{console.error(e.stack?.slice(0,1200));process.exitCode=2});
module.exports={play,compact};
