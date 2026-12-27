// node ridge-overlook.cjs [--release --file=dist/index.html]
// Static geometric screen, followed by isolated production shot fixtures.
// No estimates of real-player performance. No changes to game files.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const file=process.argv.find(s=>s.startsWith('--file='))?.slice(7)||path.join(__dirname,'dist/index.html');
if(!process.argv.includes('--release'))process.argv.push('--release');
if(!process.argv.some(s=>s.startsWith('--file=')))process.argv.push('--file='+file);
const {context,code}=require('./p3test.cjs');
async function inspect(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 startRidge41('C',0,72);
 const rnd=n=>+n.toFixed(2);
 const key=(x,z)=>x*1000+z;
 const queueGrid=[[player.x,player.z]],visited=new Set([key(player.x,player.z)]);
 function free(x,z){
  const [u,v]=displace(x,z,blocks,false);
  return Math.hypot(u-x,v-z)<1e-5
 }
 for(const [x,z] of queueGrid){
  for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
   const u=x+dx,v=z+dz;
   if(Math.abs(u)>85||v< -82||v> -23||visited.has(key(u,v)))continue;
   if(!free(u,v)||!free(x+dx*.5,z+dz*.5))continue;
   visited.add(key(u,v));queueGrid.push([u,v])
  }
 }
 const points=queueGrid.filter(([x,z])=>(x%3===0&&z%3===0)||(z===-26&&Math.abs(x)<=16)||(z===-46&&Math.abs(x)<=16));
 const results=[],examples=[[],[]];
 for(const phase of [0,13,26,39,52,65]){
  startRidge41('C',phase,72);
  const guards=alive41();assert.equal(guards.length,6);
  const row={phase,posts:guards.map(e=>[guardInfo41(e).id,e.x,e.z]),outsideReach:0,guardBins:{},sectorBins:{},
   mostTargets:null,mostSectors:null,beyondEyes:0,mostBeyondEyes:null,fromStart:null,sideStep:null,rifleBeyond40:null,scopeBeyond65:null};
  const source=[];
  for(const [x,z] of points){
   const y=floorAt(x,z);
   const beyond=guards.every(e=>!e.duty41.reach||Math.hypot(x-e.x,z-e.z)>e.duty41.reach);
   if(!beyond)continue;
   row.outsideReach++;
   Object.assign(player,{x,y,z});
   renderField31(0);
   const hits=[];
   for(const e of guards){
    if(!front31.actors[e.id].actor.root.visible)continue;
    for(const dy of [1.94,1.28]){
     const target=V(e.x,e.y+dy,e.z),shoulder=V(x,y+1.13,z),muzzle=readyMuzzle353(x,y,z,target);
     if(!vision353(V(x,y+2.1,z),target)||!segmentClear353(shoulder,muzzle))continue;
     const line=target.clone().sub(muzzle),distance=line.length();
     const hit=trace3(muzzle,line.normalize(),distance+.4);
     if(hit.enemy!==e)continue;
     const rec={id:guardInfo41(e).id,m:rnd(hit.d),head:hit.head};
     if(!phase)for(const i of [0,1])if(hit.d>gunBook[i+1].range+1.6&&examples[i].length<20)
      examples[i].push({x,z,id:e.id,dy});
     hits.push(rec);
     if(hit.d>40&&(!row.rifleBeyond40||hit.d<row.rifleBeyond40.m))row.rifleBeyond40={x,z,...rec};
     if(hit.d>65&&(!row.scopeBeyond65||hit.d<row.scopeBeyond65.m))row.scopeBeyond65={x,z,...rec};
     break
    }
   }
   const sectors=[...new Set(hits.map(h=>h.id[0]))],sample={x,z,y:rnd(y),hits,sectors};
   if(guards.every(e=>Math.hypot(x-e.x,z-e.z)>e.duty41.eye)){
    row.beyondEyes++;
    if(!row.mostBeyondEyes||row.mostBeyondEyes.hits.length<hits.length)row.mostBeyondEyes=sample;
   }
   if(x===-3&&z===-26)row.fromStart=sample;
   if(z===-26)source.push(sample);
   if(!row.mostTargets||row.mostTargets.hits.length<hits.length)row.mostTargets=sample;
   if(!row.mostSectors||row.mostSectors.sectors.length<sectors.length)row.mostSectors=sample;
   row.guardBins[hits.length]=(row.guardBins[hits.length]||0)+1;
   row.sectorBins[sectors.length]=(row.sectorBins[sectors.length]||0)+1
  }
  if(row.fromStart){
   row.sideStep=source.sort((a,b)=>Math.abs(a.x+3)-Math.abs(b.x+3)).find(p=>{
    for(let s=Math.min(p.x,-3);s<=Math.max(p.x,-3);s+=.5)if(!free(s,-26))return false;
    return p.hits.some(h=>!row.fromStart.hits.some(a=>a.id===h.id))
   })||null
  }
  results.push(row);
 }
 function probe({x,z,id,dy},weapon){
  startRidge41('C',0,72);
  const e=front31.ai.units[id],target=V(e.x,e.y+dy,e.z),dt=1/fps;
  const yaw=Math.atan2(x-target.x,z-target.z),d=Math.hypot(x-target.x,z-target.z);
  Object.assign(player,{x,z,y:floorAt(x,z),heading:PI+yaw});
  hero.position.set(x,player.y,z);hero.rotation.y=player.heading;
  rig.rot=rig.targetRot=yaw;
  rig.pitch=rig.targetPitch=Math.atan2(player.y+sightHeight-target.y,d);
  resetGunTimers();combat.weapon=weapon;combat.aim=combat.steady=true;combat.zoom=1;combat.focusDepth=d;
  for(let i=0;i<Math.ceil(fps*1.16);i++){updateGuns(dt);playerFrame(dt)}
  gunCamera(dt,true);renderField31(0);scene.updateMatrixWorld(true);
  requestShot();assert(combat.queued,'unavailable shot fixture');
  releaseShot();
  const hit=combat.lastShot;
  return {x,z,weapon:gunBook[weapon].name,target:guardInfo41(e).id,hitTarget:hit.enemy===id,
   dist:rnd(hit.dist),head:hit.head,damage:hit.damage,blocked:hit.blocked,remaining:e.hp}
 }
 const fixtures=examples.map((items,i)=>{
  let attempt=0,shot;
  for(const item of items){
   shot=probe(item,i+1);attempt++;
   if(shot.hitTarget&&shot.dist>gunBook[i+1].range)break
  }
  return {attempt,shot}
 });
 return {reachableGrid:visited.size,samplesPerPhase:points.length,results,fixtures}
}
async function main(){
 const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
 const math=Object.create(Math);let n=123;
 math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const api={...context(),Math:math,location:{search:''}};
 const body=await Function(...Object.keys(api),code+'\nreturn ('+inspect.toString()+')()')(...Object.values(api));
 const report={htmlSha256:sha(fs.readFileSync(file)),gameSourceSha256:sha(code),mode:'C',
  method:'Standing on the start side. Flood from spawn on 1m grid, midpoint checked, X +/-85 and Z -82..-23. Sample every 3m plus 1m intervals on two central rows. Only points outside all living guard weapon ranges count. Shoulder +1.13 to estimated raised barrel, eye +2.1 to head/torso, trace3 to displayed guard mesh (80m cull). W/N/E sectors. Examples use barrel-to-mesh distance.',
  limits:'Six starting snapshots. Reachability means static collision only. Eye and muzzle proxies do not resolve reticle parallax or animation. Static sweep excludes pursuit, aim error and alert reactions. Unsampled locations can differ. BeyondEyes additionally excludes all nominal visual ranges, not adjusted for modifiers.',
  fixturesNote:'Isolated phase 0 shots with real gunCamera, requestShot, releaseShot, gun poses and guard meshes. Positions and aim set directly, AI frozen. First successful examples from at most 20 candidate points each, not hit rates.',...body};
 const output=path.join(__dirname,'qa/41/ridge-overlook.json');
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
 console.log(body.reachableGrid,body.samplesPerPhase,JSON.stringify(body.results.map(r=>[r.phase,r.outsideReach,r.mostTargets.hits.length,r.mostSectors.sectors,r.mostBeyondEyes?.hits.length])),body.fixtures)
}
main().catch(e=>{console.error(e);process.exitCode=1});
