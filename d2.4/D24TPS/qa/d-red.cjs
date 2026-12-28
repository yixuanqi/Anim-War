// Repeat the two C failures against the unchanged page and the D candidate.
const probe=require('./probe.cjs');
function run(){
 sxMute=true;
 beginSX(freshSX());
 for(let i=0;i<19020&&!sxPage;i++)stepSX();
 const normal={tick:sx.tick,phase:sx.river.phase,hit:sx.river.hitAt,closed:sx.river.closedAt,north:sx.haul.north,ammo:sx.player.ammo,hp:sx.player.hp};
 const old=SX_KEY.includes('.d24.c.');
 const d=freshSX();Object.assign(d.player,{x:-44,z:-46,layer:'ford'});
 beginSX(d);
 // Reproduce the original 90-step fixture. D proceeds all the way to impact.
 if(old)bridgeStress24(sx.river);
 for(let n=0;n<(old?90:18990);n++){
  sx.tick++;sx.sec=sx.tick/30;sx.time=940+sx.tick/90;if(!old){westClock24(sx);releaseSpan24(sx,false)}riverStep24()
 }
 const occupied={tick:sx.tick,phase:sx.river.phase,solid:traceSX(V(-44,1,-46),V(-44,-2,-46)).id==='slab'};
 const failed=[];
 if(normal.phase!=='broken'||normal.tick!==19020)failed.push('chapter still open');
 if(!occupied.solid||occupied.phase!=='warning')failed.push('fall over occupied ford');
 return {summary:{normal,occupied},observations:failed,failures:old?(failed.length===2?[]:['C baseline changed']):failed}
}
const old=process.argv.includes('--c');
probe(old?'../D24C/dist/river.html':'dist/river.html',run,'evidence/bridge/'+(old?'c-red':'d-repeat')+'.json')
