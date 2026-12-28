// Q05. Simulated input, clock and real localStorage, isolated in probe.cjs.
// Capture actual world states before injecting faults, never synthesize an arrival.
const probe=require('./probe.cjs');
function run(){
 sxMute=true;
 const snapshots={},matrix=[],failures=[],checks=[],clone=d=>JSON.parse(JSON.stringify(d));
 function check(name,ok,details){checks.push({name,ok:!!ok,details});if(!ok)failures.push(name)}
 function advance(n){
  const end=sx.tick+n;
  while(sx.tick<end&&!sxPage&&!sxHold)stepSX();
  return sx.tick===end
 }
 function saveRead(){
  const t=sx.tick;
  if(!saveSX())return false;
  const r=readSX(sx.run24);
  if(!r||r.d.tick!==t)return false;
  beginSX(r.d);return validSX(sx)
 }
 const sample=d=>({
  tick:d.tick,seed:d.seed,truck:d.truck,units:d.units,freight:d.freight,haul:d.haul,
  river:d.river,door:d.door,bag:d.bag,player:d.player
 });
 for(const plan of ['normal','delayed','noDriver']){
  let base=[];
  for(const mode of ['walk','wait','split','resume']){
   beginSX(freshSX());
   if(plan==='noDriver')sx.units[1].gone=true;
   if(plan==='delayed')sx.truck.broken=true;
   const points=[],saves=[],missed=[],row={plan,mode,startedWaits:0,cancelled:0,waitSteps:0,saves,missed};
   let unequal=0,maxDist=0,nextCancel=0;
   while(!sxPage&&!sxHold&&sx.tick<36000){
    if(plan==='delayed'&&sx.tick===11880)sx.truck.broken=false;
    if(mode==='wait'||mode==='split'){
     if(!sxWait&&sx.tick>=nextCancel){actionSX('KeyT');if(sxWait){row.startedWaits++;nextCancel=sx.tick+377}}
     if(mode==='split'&&sxWait&&sx.tick>=nextCancel){actionSX('KeyT');row.cancelled++;nextCancel=sx.tick+61}
    }
    if(sxWait)row.waitSteps++;
    stepSX();
    const d=sx,t=d.truck,h=d.haul;
    const bridge=t.layer==='stone'&&(t.phase==='crossing'||t.phase==='return');
    const id=bridge?t.phase:h.pack?.by==='oak'?'pack':h.north==='help'?'help':
     h.bed==='load'&&h.slide>.4?'slide':h.bed==='load'&&h.carry>.36?'bed':
     d.tick===7200?'before':d.tick===35100?'after':null;
    if(id&&mode==='resume'&&!saves.some(a=>a.id===id)){
     const ok=saveRead();saves.push({id,tick:d.tick,ok});if(!ok)missed.push(id)
    }
    if(mode==='walk'&&plan==='normal'){
     if(id&&!snapshots[id])snapshots[id]=clone(d);
     for(const [name,tick] of Object.entries({queued:12000,well:14410,returning:30001,yard:31515,late:35500}))
      if(d.tick===tick)snapshots[name]=clone(d)
    }
    if(sx.tick%450===0||id&&id!==row.last){
     const a=sample(sx),i=points.length;
     if(mode==='walk')base.push(clone(a));
     else{
      const b=base[i];
      if(!b||JSON.stringify(a)!==JSON.stringify(b)){
       if(!unequal)row.first={at:a.tick,vs:b?.tick,keys:Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b?.[k]))};
       unequal++;
      }
      if(b)for(const [j,u] of [a.truck,a.haul.relay,a.door,...a.units].entries()){
       const ref=[b.truck,b.haul.relay,b.door,...b.units][j];maxDist=Math.max(maxDist,Math.hypot(ref.x-u.x,ref.z-u.z))
      }
     }
     points.push(a.tick);
     if(!validSX(sx))missed.push(sx.tick)
    }
    row.last=id
   }
   Object.assign(row,{tick:sx.tick,points:points.length,unequal,maxDist,phase:sx.truck.phase,delivered:sx.haul.delivered,
    outcome:sx.haul.ledger.filter(e=>!e.bag).map(e=>[e.tick,e.what]),hp:sx.player.hp});
   const ids=plan==='noDriver'?['before','after']:['before','crossing','pack','help','return','bed','slide','after'];
   check(plan+' '+mode,row.tick===36000&&row.points===base.length&&!unequal&&!missed.length&&
    (mode!=='resume'||ids.every(id=>saves.some(s=>s.id===id&&s.ok)))&&
    (mode!=='split'||row.cancelled>30)&&(mode!=='wait'||row.waitSteps>30000)&&
    (plan==='noDriver'?row.phase==='parked'&&!row.delivered:row.phase==='gone'&&row.delivered===12));
   matrix.push(row)
  }
 }
 const load=name=>beginSX(clone(snapshots[name]));
 const events=key=>sx.haul.ledger.filter(a=>a.what===key);
 const alarm=(e,duration)=>{e.mode='search';e.fact={x:e.x,z:e.z,at:sx.sec,until:sx.sec+duration,why:'noise'};e.scan=0};
 load('well');sx.units[9].gone=true;advance(2600);
 check('no receiver, no exchange',sx.truck.phase==='well'&&sx.truck.loaded===12&&!sx.haul.delivered);
 sx.units[9].gone=false;advance(5600);
 check('receiver resumes and signs once',sx.haul.delivered===12&&events('receipt').length===1);
 load('well');sx.units[3].gone=true;advance(3300);
 check('porter absent',sx.truck.loaded===12&&!sx.haul.delivered);
 load('pack');const pos={x:sx.units[3].x,z:sx.units[3].z};alarm(sx.units[3],3);advance(9);
 check('bag put down at carrier',sx.haul.pack?.by==='ground'&&gapSX(sx.haul.pack,pos)<.06&&validSX(sx),sx.haul.pack);
 check('resume at ground',saveRead());advance(6900);
 check('no extra sack after alarm',events('received').length===12&&events('drop').length===1&&validSX(sx));
 load('pack');alarm(sx.units[9],6);advance(5);
 check('receiver interrupted',sx.haul.pack?.by==='ground'&&sx.haul.delivered===0);
 advance(5000);check('receiver back after alarm',sx.haul.delivered===12);
 load('queued');sx.units[8].gone=true;advance(3200);
 check('relief actually checks',sx.river.posts.officer==='east24'&&sx.river.posts.cleared>0&&sx.truck.phase==='well');
 load('crossing');sx.truck.broken=true;
 const mid=clone(sx.truck);advance(700);
 check('broken on deck',gapSX(mid,sx.truck)===0&&sx.truck.layer==='stone'&&saveRead());
 sx.truck.broken=false;advance(1800);check('repair and finish bridge',sx.truck.phase==='well');
 load('crossing');const savedPlayer=clone(sx.player),at=clone(sx.truck);
 Object.assign(sx.player,{x:67,z:at.z-4.05,layer:'stone'});
 // Isolate mechanical yield for this test only. Q06 tests use the active sentries.
 for(const e of sx.units)if(e.watch24)e.gone=true;
 advance(150);
 check('player stops bridge crossing',sx.truck.blocked24==='player'&&gapSX(at,sx.truck)<.45&&sx.truck.layer==='stone',[at.z,sx.truck.z]);
 sx.player=savedPlayer;advance(700);check('clears when player moves',gapSX(at,sx.truck)>8);
 load('yard');sx.units[5].transferred=true;sx.units[5].gone=true;advance(3000);
 check('prior evacuation never respawns',sx.haul.bed==='missed'&&events('noPickup').length===1&&!events('loadedDoor').length&&sx.truck.phase==='gone'&&!sx.units[5].riding);
 load('yard');sx.units[2].gone=true;advance(1650);
 check('missing second bearer',sx.truck.phase==='yard'&&sx.haul.bed==='shelter'&&sx.door.phase==='bed');
 for(const k of ['bed','slide']){
  load(k);const drop=clone(sx.door);alarm(sx.units[2],3);advance(6);
  const threat=dangerSX(),distance=gapSX(drop,sx.door),patient=gapSX(sx.door,sx.units[5]),phase=sx.door.phase;
  const legal=threat?!saveSX():saveRead();
  check(k+' interrupted',phase==='returnDown'&&distance<.01&&patient<.01&&validSX(sx)&&legal,{distance,patient,phase,threat,legal});
  if(threat){
   advance(90);check(k+' safe resumption',!dangerSX()&&saveRead())
  }
  advance(2500);
  check(k+' restored',events('bedDown').length===1&&events('loadedDoor').length===1&&sx.truck.phase==='gone'&&validSX(sx))
 }
 load('late');const before=clone(sx.haul.ledger);
 for(const [name,tick] of [['midnight',45900],['second night',160200]]){
  advance(tick-sx.tick);
  check(name,sx.tick===tick&&saveRead()&&JSON.stringify(before)===JSON.stringify(sx.haul.ledger)&&sx.freight.left===6,{at:timeSX(),tick:sx.tick})
 }
 for(const [name,fixture,damage] of [
  ['duplicate receipt','late',d=>d.haul.ledger.push(clone(d.haul.ledger.find(r=>r.what==='receipt')))],
  ['wrong layer','crossing',d=>d.truck.layer='land'],
  ['second owner','pack',d=>d.truck.loaded++],
  ['lost pack','pack',d=>d.units[3].relayBag=false],
  ['repeated bag','return',d=>d.haul.ledger.find(r=>r.what==='received').bag=1],
  ['wrong passenger','return',d=>d.units[10].riding=false],
  ['wrong vehicle','return',d=>d.haul.relay.id=d.truck.id]
 ]){
  const bad=clone(snapshots[fixture]);damage(bad);check('reject '+name,!validSX(bad))
 }
 return {summary:{matrix:matrix.length,checks:checks.length,failed:failures.length},matrix,checks,failures}
}
probe('dist/river.html',run,'evidence/haul/transport.json').catch(e=>{console.error(e);process.exitCode=1})
