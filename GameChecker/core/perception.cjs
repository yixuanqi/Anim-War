'use strict';

// Track independent sight opportunities, without consulting the recognition
// result to decide whether the actor was expected to recognise the target.
// The adapter declares the eligible exposure window, role and gameplay budget.
function opportunity(frames, {eligible,recognised,budget}) {
  if(!Number.isSafeInteger(budget)||budget<=0)throw Error('无效观察期限');
  let streak=0, first=null, due=null, seen=null, longest=0;
  for(const f of frames){
    if(eligible(f)){
      streak++;
      if(streak>longest)longest=streak;
      if(streak===1&&due==null)first=f.step;
      if(streak===budget&&due==null)due=f.step;
      if(recognised(f)&&seen==null)seen=f.step;
    }else{
      // Confirmation on an earlier glimpse cannot satisfy a later window.
      if(due==null)seen=null;
      streak=0;
    }
  }
  if(due==null) throw Error('观察窗口不足，无法判定漏检');
  return {first,due,seen,longest,ok:seen!==null&&seen<=due};
}

// First violating sample only, even if several adjacent frames are affected.
function compare(frames){
  if(!frames.length||frames.some((f,i)=>f.step!==i+1))throw Error('感知采样序列不完整');
  const checks=[];
  const at=(id,step,ok,message,detail)=>{
    if(checks.some(r=>r.id===id)||typeof ok!=='boolean'||!frames[step-1])throw Error('无效感知规则 '+id);
    checks.push({id,step,ok,message,detail});
  };
  const forbid=(id,predicate,message)=>{
    const bad=frames.filter(predicate);
    const hit=bad[0];
    at(id,(hit||frames.at(-1)).step,!hit,message,{count:bad.length,first:hit||null});
  };
  return {at,forbid,checks};
}
module.exports={opportunity,compare};
