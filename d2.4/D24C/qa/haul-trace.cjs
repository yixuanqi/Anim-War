const probe=require('./probe.cjs');
function run(){
 sxMute=true;
 const d=freshSX();beginSX(d);
 const summary=[],failures=[];let last='',hi=0;
 for(let i=0;i<41000&&!sxPage;i++){
  stepSX();
  const h=d.haul,t=d.truck;
  const key=[t.phase,t.blocked24,h.delivered,h.north,h.bed,h.relay.phase].join('/');
  if(i%900===0||key!==last){
   if(!validSX(d)) failures.push(['invalid',i,key]);
   summary.push([i,timeSX(),key,...[t,...[3,10,2,9].map(j=>d.units[j])].map(v=>[+v.x.toFixed(2),+v.z.toFixed(2),v.job||v.loaded]),d.door.phase]);
   last=key;
  }
  if(i%120===0)sxRender(.034);
  if(t.phase==='gone')break
 }
 if(d.truck.phase!=='gone')failures.push(['unfinished',d.truck.phase]);
 return {summary,failures,ledger:d.haul.ledger,rows:d.units,haul:d.haul,truck:d.truck}
}
probe(process.argv[2]||'dist/river.html',run,'evidence/haul/'+(process.argv[3]||'trace')+'.json').catch(e=>{console.error(e);process.exitCode=1})
