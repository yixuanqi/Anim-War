// Chapter, player inputs only. No item grants, shortcuts, scripted sightings or enemy overrides.
const probe=require('./probe.cjs'),fs=require('fs');
function exercise(){
 sxMute=true;const rows=[],failures=[];
 const run=(name,route,x,z,hold=0,lane=64.6)=>{
  beginSX(freshSX());
  // The world removes the uncollected half-loaf after a worker eats it.
  // foodGone is an availability flag. Explicitly keep both availability states.
  const inventory=()=>{const {foodGone,wrapping,...held}=sx.bag;return JSON.stringify(held)};
  const p=sx.player,path=[],shots={},start=inventory();let stall=null,meters=0,waits=0;
  const tap=key=>{inputSX(key);inputSX(key,false)};
  const face=(x,z)=>lookSX(vAngle(p.view-Math.atan2(x-p.x,z-p.z))/.0045,0);
  function step(n=1){
   for(let i=0;i<n&&!sxPage;i++){
    if(sxHold)tap('KeyT');
    const x=p.x,z=p.z;
    stepSX();meters+=Math.hypot(p.x-x,p.z-z);
    if(sx.tick%15===0)hudSX(.5);
   }
  }
  const pose=k=>{if(p.stance!==k){tap('KeyZ');step(25)}};
  const pos=()=>[sx.tick,timeSX(),+p.x.toFixed(2),+p.z.toFixed(2),p.layer,Math.ceil(p.hp),p.stance,sx.truck.phase];
  function go(x,z,run){
   if(stall||sxPage)return;
   face(x,z);inputSX('KeyW');if(run)inputSX('ShiftLeft');
   let best=Infinity,n=0;
   for(let j=0;j<3100&&!sxPage;j++){
    const r=gapSX(p,{x,z});if(r<.17)break;
    if(r<best-.006){best=r;n=0}else if(++n>35){stall=[x,z,...pos()];break}
    if(j%6===0)face(x,z);step()
   }
   inputSX('KeyW',false);inputSX('ShiftLeft',false);path.push(pos())
  }
  function waitUntil(n,photo){
   while(sx.tick<n&&!sxPage&&!stall){
    if(!sxWait&&!sxHold&&!dangerSX()){tap('KeyT');if(sxWait)waits++}
    step(Math.min(90,n-sx.tick))
   }
   if(photo&&capture&&sx.tick===n){
    for(let j=0;j<5;j++)sxRender(.08);
    shots[photo]=canvas.toDataURL('image/jpeg',.91).split(',')[1]
   }
   path.push(pos())
  }
  pose(0);
  if(route==='arrival'){
   go(37.73,34);go(64,34);go(65,-20);pose(2);
   go(65.4,-25);go(66,-31.3);go(65.7,-35);go(66,-46);pose(0);go(66,-68,true);
   go(56,-68);go(x,z);pose(2);face(72.5,-73.6);tap('KeyE');
   waitUntil(14200,'before');waitUntil(14580,'arrive');waitUntil(15120,'bag');
   waitUntil(18335,'relay');waitUntil(19030,'help');waitUntil(19280,'cab');
   if(sxWait)tap('KeyT');
   if(sxFocus)tap('KeyE');
   go(56,-68);pose(0);go(40,-68);go(22,-68);go(10,-68);go(2,-74);tap('KeyF')
  }else if(route==='yard'||route==='follow'){
   go(x,34);pose(2);go(x,z);face(8,6.2);tap('KeyE');
   waitUntil(route==='follow'?10980:10870,'start');face(23,6.2);waitUntil(11048,'turn');
   if(route==='yard')waitUntil(11400,'road');
   else{
    if(sxWait)tap('KeyT');
    if(sxFocus)tap('KeyE');
    pose(0);go(64,14,true);go(64,-1,true);pose(2);go(63,-18);face(67,-25);
    waitUntil(Math.max(sx.tick,hold),'queue');
    if(sxWait)tap('KeyT');
    go(60,-25.7);go(65.4,-26.6);go(lane,-31.3);go(65.75,-34);go(66,-46);
    if(capture)waitUntil(sx.tick,'bridge');
    go(65.45,-58);pose(0);go(65,-68,true);go(56,-68);go(54,-81);pose(2);face(72.5,-73.6);tap('KeyE');
    waitUntil(14910,'again');waitUntil(15550,'exchange');waitUntil(19030,'support');
   }
  }
  const row={name,route,hold,lane,at:[x,z],path,waits,meters,stall,end:pos(),sameBag:start===inventory(),held:sx.bag,ammo:p.ammo,story:sx.story,
    departure:sx.observedDeparture,turned:sx.observedTruck,known:sx.haul.known,finish:!!sx.river.finish,journey:sx.river.journey,
    alerts:sxLog.filter(a=>['confirm','witness','hurt'].includes(a.type)),tape:sxTape.slice(),shots};
  rows.push(row);
  if(capture&&(stall||p.hp<=0||!row.sameBag||row.ammo!==4||(route==='arrival'?
   !row.finish||!row.known.well||!row.known.hand||!row.known.help||row.journey[0]?.tick>=10800:!row.departure||!row.turned||route==='follow'&&(!row.known.well||!row.known.hand||!row.known.help))))failures.push(name)
 };
 for(const [i,p] of places.entries())run('run'+i,...p);
 return {summary:rows.map(r=>[r.name,r.at,r.end,r.stall,r.finish,r.sameBag,r.departure,r.turned,r.known]),rows,failures}
}
const all=[['arrival',54,-75],['arrival',56,-76],['arrival',54,-81],['arrival',57,-79],['yard',14,23],['yard',12,23],['yard',19,22],['yard',13,17]];
const capture=process.argv.includes('--capture');
const isFollow=process.argv.includes('--follow');
const places=isFollow?(capture?[['follow',40,14,11700,64.6]]:[11700,12000,12300,12500,12800,13100].map(t=>['follow',40,14,t,64.6])):capture?[all[2],['yard',7.25,25]]:[5.8,7.25,9,12.5,15.5,20,23,27,32,36,40].map(x=>['yard',x,x>23?14:25]);
const file='evidence/haul/'+(isFollow?(capture?'follow':'follow-search'):(capture?'witness':'yard-locations'))+'.json';
probe('dist/river.html',exercise,file,'const places='+JSON.stringify(places)+',capture='+capture+';').then(()=>{
 if(!capture)return;
 const report=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const row of report.rows)for(const [k,base] of Object.entries(row.shots)){
  const path=(isFollow?'follow-':'')+k+'.jpg';
  fs.writeFileSync('evidence/haul/'+path,Buffer.from(base,'base64'));row.shots[k]=path
 }
 fs.writeFileSync(file,JSON.stringify(report,null,1))
}).catch(e=>{console.error(e);process.exitCode=1})
