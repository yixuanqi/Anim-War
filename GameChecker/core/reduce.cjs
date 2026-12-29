'use strict';
const {isDeepStrictEqual}=require('node:util');

// All changes refer to the last accepted sequence. Only the caller can check
// the game's trigger conditions and the identity of the original finding.
async function reduce(actions,reproduces,{limit=128}={}){
  if(!Number.isSafeInteger(limit)||limit<1)throw Error('复现次数上限必须为正整数');
  if(!Array.isArray(actions)||!actions.length||typeof reproduces!=='function')
    throw Error('需要非空的动作数组和复现判据');
  for(const action of actions){
    if(!action||typeof action!=='object'||Array.isArray(action))throw Error('动作必须为对象');
    if(Object.hasOwn(action,'frames')&&(!Number.isSafeInteger(action.frames)||action.frames<1))
      throw Error('持续帧数必须为正整数');
  }
  let current=JSON.parse(JSON.stringify(actions));
  if(!isDeepStrictEqual(current,actions))throw Error('动作必须能无损保存为 JSON');

  const trace=[];
  let attempts=0;
  const result=limited=>({actions:current,attempts,limited,trace});
  async function attempt(candidate,edit){
    attempts++;
    const ok=await reproduces(structuredClone(candidate));
    if(typeof ok!=='boolean')throw Error('复现判据必须返回布尔值');
    if(ok){
      current=candidate;
      trace.push({attempt:attempts,...edit});
    }
    return ok;
  }
  if(!await attempt(current,{op:'baseline',count:current.length}))throw Error('原始输入未复现目标异常');

  // Coarse-to-fine contiguous deletions, including every single action.
  // A shorter hold can unlock a previously impossible deletion and vice versa.
  outer: for(;;){
    const n=current.length;
    for(let width=Math.ceil(n/2);width<n;width=Math.ceil(width/2)){
      for(let index=0;index+width<=n;index+=width){
        if(attempts>=limit)return result(true);
        const candidate=current.slice(0,index).concat(current.slice(index+width));
        if(await attempt(candidate,{op:'delete',index,count:width}))continue outer;
      }
      if(width===1)break;
    }
    const tried=new Map();
    const shorten=(index,to)=>{
      const candidate=current.slice(),from=current[index].frames;
      candidate[index]={...current[index],frames:to};
      return attempt(candidate,{op:'frames',index,from,to});
    };
    let changed=false;
    // Try one tick, then bisect long waits. Failure here does not prove that
    // other, shorter durations fail: event windows can be discontinuous.
    for(let index=0;index<n;index++){
      if(!(current[index].frames>1))continue;
      const probes=new Set();
      tried.set(index,probes);
      let lo=0;
      while(current[index].frames-lo>1){
        if(attempts>=limit)return result(true);
        const to=lo===0?1:lo+Math.floor((current[index].frames-lo)/2);
        probes.add(to);
        if(await shorten(index,to))changed=true;
        else lo=to;
      }
    }
    if(changed)continue;
    // No change in this pass. Check all remaining single-duration alternatives
    // in round-robin order before stopping. No claim of global minimality.
    for(let to=2;tried.size;to++){
      for(const [index,probes] of tried){
        if(to>=current[index].frames){tried.delete(index);continue}
        if(probes.has(to))continue;
        if(attempts>=limit)return result(true);
        if(await shorten(index,to))continue outer;
      }
    }
    return result(false);
  }
}

function groupFindings(items){
  const groups=new Map();
  for(const item of items){
    const {rule,entity,cause,step,severity}=item;
    if(![rule,entity,cause].every(k=>typeof k==='string'?k.length>0:Number.isSafeInteger(k))||
      !Number.isSafeInteger(step)||step<0||!Number.isFinite(severity))throw Error('异常缺少身份、步号或严重度');
    const key=JSON.stringify([rule,entity,cause]);
    if(!groups.has(key))groups.set(key,{rule,entity,cause,count:0,first:item,worst:item});
    const group=groups.get(key);
    group.count++;
    if(severity>group.worst.severity)group.worst=item;
  }
  return [...groups.values()];
}
module.exports={reduce,groupFindings};
