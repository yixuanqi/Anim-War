import {stepBody,HZ} from './simulation.mjs';
import {requireState,natural} from './entry.mjs';
// Run lengths are counted in simulation ticks. Pauses and fixed shots never enter the log.
export function recordStep(log,kind){
  const last=log.at(-1);
  if(last?.[0]===kind)last[1]++;
  else log.push([kind,1]);
}
export function walkTime(log){
  requireState(Array.isArray(log),'motion log');
  let total=0;
  for(const seg of log){
    requireState(Array.isArray(seg)&&seg.length===2&&natural(seg[1])&&
      (['dress','pad'].includes(seg[0])?seg[1]===0:
        ['rest','walk','run','carry','low'].includes(seg[0])&&seg[1]>0),'motion segment');
    total+=seg[1];
  }
  requireState(natural(total,1e8),'elapsed time');
  return total;
}
export function applyStride(body,bag,kind,n=1){
  if(kind==='dress'){
    requireState(n===0&&!body.bound&&body.hp<body.max&&bag.roll>0,'bandage unavailable');
    body.bound=true;body.hp=Math.min(body.max,body.hp+13);body.pain=.08;
    bag.roll--;bag.clean=false;
    return;
  }
  if(kind==='pad'){
    requireState(n===0&&!bag.padding,'already padded');
    bag.padding=true;return;
  }
  const dt=n/HZ;
  if(kind==='run')requireState(body.energy+1e-6>=dt*10,'sprint depleted');
  const initial=body.energy;
  stepBody(body,bag,dt,{run:kind==='run',moved:kind!=='rest',wet:false});
  if(kind==='carry')body.energy=Math.max(0,initial-(bag.padding?.30:.70)*dt);
}
export function follow(body,bag,log){
  const ticks=walkTime(log);
  for(const [kind,n] of log)applyStride(body,bag,kind,n);
  return ticks;
}
