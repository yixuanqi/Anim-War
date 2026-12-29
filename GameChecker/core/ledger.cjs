'use strict';
// Observations and expected transaction amounts come from separate sources.
// A point can have several events, including multiple actions on the same tick.
function balances(rows,initial){
  const keys=Object.keys(initial);
  if(!rows.length || !keys.length)throw Error('缺少数量或基准');
  const expected={...initial},seen=new Set(),issues=[];
  let step=-1;
  for(const r of rows){
    const fail=(id,detail)=>issues.push({id,step:r.step,source:r.source,...detail});
    if(!Number.isSafeInteger(r.step)||r.step<step)fail('order',{previous:step});
    step=r.step;
    if(!r.source||!r.values||!r.delta)throw Error('账目缺少来源或数值');
    if(r.once){
      if(seen.has(r.once))fail('duplicate',{key:r.once});
      seen.add(r.once);
    }
    for(const [key,n] of Object.entries(r.delta)){
      if(!Object.hasOwn(expected,key)||!Number.isSafeInteger(n))throw Error('未知资源或增减量无效');
      expected[key]+=n;
    }
    for(const key of keys){
      const actual=r.values[key];
      if(!Number.isSafeInteger(actual)||actual<0||actual!==expected[key])
        fail('balance/'+key,{key,expected:expected[key],actual});
    }
  }
  return issues;
}

// A transfer is valid only from the last known holder. Physical counts may
// include different objects, so reconcile them independently of the event list.
function ownership(initial,frames){
  const owners=new Map(initial.map(r=>[r.id,r.owner])),used=new Set(),issues=[];
  if(!frames.length||!initial.length||owners.size!==initial.length||initial.some(r=>!r.id||!r.owner))
    throw Error('需要唯一的初始身份与归属');
  let prev=-1;
  for(const frame of frames){
    const {step,moves=[],claims,counts}=frame;
    const fail=(id,detail)=>issues.push({id,step,...detail});
    if(!Number.isSafeInteger(step)||step<prev)fail('order',{previous:prev});
    prev=step;
    for(const {id,from,to,event} of moves){
      if(!id||!from||!to||!event)throw Error('流转缺少来源、目标或凭据');
      if(used.has(event))fail('duplicate',{event});
      used.add(event);
      if(!owners.has(id)||owners.get(id)!==from||from===to)
        fail('source',{item:id,from,to,expected:owners.get(id)});
      else owners.set(id,to);
    }
    if(claims){
      const ids=new Set();
      for(const {id,owner} of claims){
        if(ids.has(id))fail('multiple',{item:id,owner});
        ids.add(id);
        if(!owners.has(id)||owners.get(id)!==owner)fail('owner',{item:id,owner,expected:owners.get(id)});
      }
      for(const id of owners.keys())if(!ids.has(id))fail('missing',{item:id});
    }
    if(counts){
      const byOwner=new Map();
      for(const owner of owners.values())byOwner.set(owner,(byOwner.get(owner)||0)+1);
      for(const key of new Set([...Object.keys(counts),...byOwner.keys()])){
        const expected=byOwner.get(key)||0;
        if(counts[key]!==expected)fail('count',{owner:key,expected,actual:counts[key]});
      }
    }
  }
  return issues;
}

// Only evidence for this observer and fact, acquired at or before recall, counts.
function provenance(memories,evidence){
  return memories.filter(m=>!evidence.some(e=>e.allowed===true&&e.source&&e.observer===m.observer&&
    e.fact===m.fact&&Number.isSafeInteger(e.step)&&e.step>=0&&Number.isSafeInteger(m.step)&&e.step<=m.step))
    .map(m=>({id:'unwitnessed',...m}));
}
module.exports={balances,ownership,provenance};
