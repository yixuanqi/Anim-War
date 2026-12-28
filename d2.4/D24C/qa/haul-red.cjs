const probe=require('./probe.cjs');
function verify(){
 sxMute=true;beginSX(freshSX());
 const d=sx,t=d.truck;
 for(let i=0;i<14200&&!sxPage&&t.x<=34;i++)stepSX();
 const summary={tick:d.tick,clock:timeSX(),x:t.x,z:t.z,phase:t.phase,loaded:t.loaded,people:d.units.filter(e=>e.riding).map(e=>[e.id,e.gone])};
 const ok=t.x>34&&t.phase!=='gone'&&t.loaded===12&&['driver','oak'].every(id=>d.units.some(e=>e.id===id&&!e.gone&&e.riding));
 return {summary,failures:ok?[]:['same truck and both crew past x=34']};
}
probe(process.argv[2]||'dist/river.html',verify,'evidence/haul/'+(process.argv[3]||'continuation')+'.json').catch(e=>{console.error(e);process.exitCode=1});
