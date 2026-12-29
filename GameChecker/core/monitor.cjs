'use strict';
const {isDeepStrictEqual} = require('node:util');

// Driver-neutral event stream. Feed it one input batch and one state snapshot
// per step, including steps with no input. The observers never see the live game.
function monitor({initial, scene, rules, historyLimit=240}) {
  if (!Number.isInteger(historyLimit) || historyLimit<1 || !rules.length) throw Error('缺少观察规则或历史窗口');
  const history=[], buckets=new Map();
  let previous=structuredClone(initial), last=0;
  function push({step,state,inputs=[],dt}) {
    if (step!==last+1 || !Number.isFinite(dt) || dt<=0 || !state) throw Error('采样丢失或间隔无效 '+step);
    const frame=structuredClone(state);
    const event={step,state:frame,previous,inputs:structuredClone(inputs),scene,history,dt};
    const seen=new Set(),hits=[];
    for (const judge of rules) {
      for (const check of judge(event)) {
        const {id,ok,detail,message,score} = check;
        if (!id || seen.has(id) || typeof ok!=='boolean' || (score!=null && !Number.isFinite(score))) {
          throw Error('无效或重复的观测 '+id+' @ '+step);
        }
        seen.add(id);
        if (!buckets.has(id)) buckets.set(id,{id,count:0,bad:0});
        const b=buckets.get(id);
        const item={step,detail:structuredClone(detail)};
        b.last=item;
        b.count++;
        if (score!=null && (!b.peak || score>b.peak.score)) b.peak={...item,score};
        if (!ok) {
          b.bad++;
          if (!b.first) {
            b.first={...item,message:message||id};
            hits.push(b.first);
          }
          b.lastBad=step;
        }
      }
    }
    history.push(frame);
    if (history.length>historyLimit) history.shift();
    previous=frame;
    last=step;
    return hits;
  }
  function finish(required=[]) {
    if (!last || last!==scene.steps || !buckets.size) throw Error('场景未完整执行 '+last+'/'+scene.steps);
    for (const id of required) if(!buckets.has(id)) throw Error('未覆盖预期规则 '+id);
    return [...buckets.values()].map(b=>({
      id:b.id,ok:!b.bad,step:(b.first||b.peak||b.last).step,message:b.first?.message||'',
      detail:{采样次数:b.count,异常次数:b.bad,首次异常:b.first,末次异常步:b.lastBad,峰值:b.peak,末次采样:b.last}
    }));
  }
  return {push,finish};
}

// Compare independent runs by observable state, with no numerical tolerance
// for discrete input, resource transfers, object IDs or event order.
function parity(reference, actual, step) {
  if (!reference || !actual) throw Error('缺少开关监测对照 '+step);
  const keys=new Set([...Object.keys(reference),...Object.keys(actual)]);
  const changes=[...keys].filter(k=>!isDeepStrictEqual(reference[k],actual[k]));
  if (changes.length) throw Error('开关监测首次分歧 · step '+step+' · '+changes.join(','));
}
module.exports={monitor,parity};
