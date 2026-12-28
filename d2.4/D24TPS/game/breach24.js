// One battle on the first day. A hit doesn't remove the surface under an actor.
// All clients use these absolute ticks, including the 25x wait loop and reloads.
const westFight24=15300,westHit24=18900,westWarn24=westHit24-180;
function validBreach24(d){
 const w=d.river,t=d.tick;
 if(study24==='ford')return w.phase==='broken'&&[w.fightAt,w.shutAt,w.warnAt,w.hitAt,w.closedAt].every(n=>n===-1);
 if(w.fightAt!==(t>=westFight24?westFight24:-1)||w.warnAt!==(t>=westWarn24?westWarn24:-1)||
    w.hitAt!==(t>=westHit24?westHit24:-1))return false;
 if(w.shutAt!==-1&&!(Number.isSafeInteger(w.shutAt)&&w.shutAt>=westFight24&&w.shutAt<=Math.min(westHit24,t)))return false;
 if(w.phase==='broken')return Number.isSafeInteger(w.closedAt)&&w.closedAt>=westHit24&&w.closedAt<=t&&
  !d.units.some(u=>!u.gone&&!u.riding&&u.layer==='timber'&&Math.abs(u.z+46)<3.55);
 return w.closedAt===-1&&w.phase===(t<westWarn24?'open':'warning')
}
function nearBreach24(p){
 return p.layer==='timber'||p.layer==='ford'||Math.abs(p.x+44)<12&&Math.abs(p.z+46)<23
}
function warningLine24(p){
 if(p.layer==='timber')return '桥板在裂！沿桥走到岸上，或原路退回';
 if(p.layer==='ford')return '头顶在掉木屑！沿浅水离开桥底';
 return '木桥在晃，先退开桥头'
}
// The removable slab is 5.06 x 6 m. Reserve a full prone footprint through
// turns, including tuck/dive. The ends of a carried door and its bearers extend
// farther. Small fixed-step moves cannot cross this envelope in one step.
function underFall24(x,z,pad=1.28){
 return Math.abs(x+44)<=2.53+pad&&Math.abs(z+46)<=3+pad
}
function occupiesBreach24(d){
 const inside=a=>a.layer==='timber'||underFall24(a.x,a.z);
 if(inside(d.player)||d.units.some(u=>!u.gone&&!u.riding&&inside(u)))return true;
 const b=d.door;
 // Blue door used for transport, including a dropped load. No virtual passengers.
 return b.phase!=='aboard'&&underFall24(b.x,b.z,2.1)
}
function westClock24(d){
 const w=d.river,p=d.player,t=d.tick;
 if(study24==='ford'||w.phase==='broken'||t<westFight24)return;
 if(w.fightAt===-1){
  w.fightAt=westFight24;eventSX('westFight',w.fightAt);
  if(gapSX(p,{x:-44,z:-54})<56){
   soundSX('skirmish');
   if(!sxWait&&!dangerSX())noteSX('河西传来几声连响。隔了一会儿，北岸也响了。',4)
  }
 }
 if(w.shutAt===-1&&t<=westHit24){
  const u=d.units.find(e=>e.id==='west24');
  if(freeDutySX(u)&&gapSX(u,{x:-39,z:-63})<1.55&&cos(u.yaw+.25)>.35){
   w.shutAt=t;eventSX('westShut',u.id)
  }
 }
 if(t<westWarn24)return;
 if(w.phase==='open'){
  w.phase='warning';w.warnAt=westWarn24;eventSX('bridgeWarn',w.warnAt);
  if(nearBreach24(p)){
   if(sxWait){sxWait=0;eventSX('wakeBridge',p.layer)}
   noteSX(warningLine24(p),5.8);soundSX('strain')
  }
 }
 if(t>=westHit24&&w.hitAt===-1){
  w.hitAt=westHit24;eventSX('bridgeHit',w.hitAt);
  if(gapSX(p,{x:-44,z:-46})<62)soundSX('far')
 }
}
function releaseSpan24(d,occupiedBefore){
 const w=d.river;
 if(w.phase!=='warning'||w.hitAt<0||occupiedBefore||occupiesBreach24(d))return;
 w.phase='broken';w.closedAt=d.tick;
 seenBreak24='broken';
 for(const g of breakMeshes24)g.visible=false;
 dynamicSX(d);
 eventSX('bridgeClosed',d.tick);
 if(nearBreach24(d.player)){
  soundSX('splash');
  const north=w.side==='north';
  w.tracks['gap'+w.side]=d.tick;
  noteSX(north?'身后木梁落水。已经到了北岸，教堂在坡上。':
   d.player.layer==='ford'?'木梁落水了，沿浅色水面走。':'木梁掉进水里了。沿布桩能下水，想保干得绕东桥。',5)
 }
}
