// Presentation only. Never serialize or advance the simulation from these functions.
let useMotionFix=true, motionObserverSX=null, motionLastSX=null;
const motionPassSX={terrain:true,hero:true,worker:true};
function setMotionVersionSX(next){
 if(useMotionFix===!!next)return;
 useMotionFix=!!next;resetMotionSX();
}
function prepareMotionSX(dt){
 if(motionLastSX && (sx!==motionLastSX.owner || sx.tick<motionLastSX.tick ||
     sx.tick-motionLastSX.tick>Math.ceil(dt/SX_STEP)+1 || dt>.25))resetMotionSX();
 motionLastSX={owner:sx,tick:sx.tick};
}
// All caches are outside serializable game state. Reset on reload, actor replacement and A/B switch.
let heroTrailSX=null,actorTrailSX=new WeakMap();
function resetMotionSX(){motionLastSX=null;heroTrailSX=null;actorTrailSX=new WeakMap()}
function chasePointSX(v,origin,step){
 if(origin)v.sub(origin).clampLength(0,step).add(origin);
 return v
}
