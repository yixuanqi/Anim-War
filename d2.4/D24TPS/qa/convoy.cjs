// Run from D24C. Example: node qa/convoy.cjs dist/river.html rc1
// Passing ../D24/dist/river.html reproduces the B disappearance at x > 34.
const fs=require('node:fs'),probe=require('./probe.cjs');
const file=process.argv[2]||'dist/river.html',label=process.argv[3]||String(Date.now());
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('Use a fresh alphanumeric label');
const output='evidence/convoy/'+label+'.json';
if(fs.existsSync(output))throw Error('Existing report: '+output);
function run(){
 const checks=[],failures=[],events=[],samples=[],contacts=[],poseSamples=[];
 function check(name,pass,detail){
  checks.push({name,pass:!!pass,detail});if(!pass)failures.push(name)
 }
 const rounded=x=>Math.round(100000*x)/100000;
 const pose=t=>[sx.tick,timeSX(),t.phase,rounded(t.x),rounded(t.z),rounded(t.yaw),t.layer,t.loaded,t.blocked24];
 sxMute=true;beginSX(freshSX());
 let t=sx.truck,prev=t.phase,prevX=t.x,prevZ=t.z,prevYaw=t.yaw;
 let firstExit=false,roadSteps=0,up=0,down=0,deck=0,maxStep=0,maxTurn=0;
 let worstWheel=0,worstModel=0,worstSeat=0,worstCargo=0,tyreSamples=0;
 let checkpoint,bridge,returning,onRoad;
 // Independent SAT check against every nearby scenery box, including doors,
 // rails and the relay's proxy. The slab may support tyres but not intersect.
 const world=[V(1,0,0),V(0,1,0),V(0,0,1)];
 function intersects(a,b){
  const axes=o=>o.axes24?[o.axes24.i,o.axes24.j,o.axes24.k]:world;
  const ext=o=>o.local?[o.local.r,o.local.t,o.local.k]:[(o.r-o.l)/2,(o.t-o.b)/2,(o.k-o.f)/2];
  const A=axes(a),B=axes(b),ex=ext(a),ey=ext(b),diff=V(a.x-b.x,a.y-b.y,a.z-b.z);
  for(const k of [...A,...B,...A.flatMap(u=>B.map(v=>u.clone().cross(v)))]){
   if(k.lengthSq()<1e-12)continue;
   k.normalize();let width=0;
   for(let i=0;i<3;i++)width+=Math.abs(k.dot(A[i]))*ex[i]+Math.abs(k.dot(B[i]))*ey[i];
   if(Math.abs(diff.dot(k))>=width-1e-6)return false
  }
  return true
 }
 for(let frame=0;frame<42000&&!sxPage;frame++){
  stepSX();
  if(t.phase!==prev){events.push(pose(t));prev=t.phase}
  if(!firstExit&&t.x>34){
   firstExit=true;
   check('first lorry survives the yard boundary',t.phase!=='gone'&&t.loaded===12&&
    ['driver','oak'].every(id=>sx.units.some(e=>e.id===id&&e.riding&&!e.gone)),pose(t));
   if(t.phase==='gone')break
  }
  if(t.phase==='gone')break;
  const step=Math.hypot(t.x-prevX,t.z-prevZ),turn=Math.abs(vAngle(t.yaw-prevYaw));
  prevX=t.x;prevZ=t.z;prevYaw=t.yaw;
  if(t.phase==='check'&&!checkpoint)checkpoint=JSON.stringify(sx);
  if(t.phase==='crossing'&&t.z<-39&&!bridge)bridge=JSON.stringify(sx);
  if(t.phase==='return'&&t.z>-51&&t.z<-42&&t.layer==='stone'&&!returning)returning=JSON.stringify(sx);
  if(t.phase==='approach'&&t.x>39&&!onRoad)onRoad=JSON.stringify(sx);
  if(step<1e-7||typeof convoyFrame24!=='function')continue;
  if(t.route24){
   maxStep=Math.max(step,maxStep);maxTurn=Math.max(turn,maxTurn);
   roadSteps++;
   if(t.layer==='stone')deck++;
  }
  const f=convoyFrame24(t);
  if(f.pitch>.16)up++;
  if(f.pitch<-.16)down++;
  if(sx.tick%30===0)samples.push(pose(t));
  for(const a of f.boxes)for(const set of [solidsSX,transientSX])for(const b of set){
   if(a.l>=b.r||a.r<=b.l||a.f>=b.k||a.k<=b.f||a.t<=b.b||a.b>=b.t||
      b.axes24&&!b.id.startsWith('relay-'))continue;
   if(contacts.length<8&&intersects(a,b))contacts.push([pose(t),a.id,b.id,b.x,b.z])
  }
  if(sx.tick%4===0)for(const wheel of f.hubs){
   let gap=Infinity;
   for(let n=-24;n<=24;n++){
    const u=.025*n,x=wheel.p.x+wheel.i.x*u,z=wheel.p.z+wheel.i.z*u;
    const plane=band24(z)&&Math.abs(x-67)<4.86?0:heightSX(x,z);
    gap=Math.min(gap,wheel.p.y-Math.sqrt(.75*.75-u*u)-plane)
   }
   worstWheel=Math.max(worstWheel,Math.abs(gap));tyreSamples++
  }
  if(sx.tick%60!==0)continue;
  sxRender(SX_STEP);
  truckSX.updateMatrixWorld(true);dutyPropsSX.cargo.updateMatrixWorld(true);
  for(const wheel of truckSX.children.filter(n=>n.userData.axle24)){
   const hub=f.hubs[wheel.userData.axle24-1];
   worstModel=Math.max(worstModel,wheel.getWorldPosition(V()).distanceTo(hub.p));
  }
  for(const [id,x,z] of [['driver',1.9,.54],['oak',-2.9,.35],['north24',1.9,-.54],['man',-2.9,.68]]){
   const e=sx.units.find(u=>u.id===id);
   if(e?.riding&&!e.gone){
    const expected=truckSX.localToWorld(V(x,1.85,z));
    worstSeat=Math.max(worstSeat,expected.distanceTo(V(e.x,e.seatHeight24??floorAtSX(e)+1.85,e.z)))
   }
  }
  for(const bag of dutyPropsSX.sacks)if(bag.visible){
   const same=truckSX.localToWorld(bag.position.clone());
   worstCargo=Math.max(worstCargo,same.distanceTo(bag.getWorldPosition(V())))
  }
  poseSamples.push([sx.tick,rounded(f.pitch),rounded(f.roll),rounded(f.y),rounded(t.meters24)]);
 }
 if(!firstExit)check('departure completed',false,pose(t));
 if(typeof convoyStep24!=='function'||!bridge)return {summary:{events,firstExit},checks,failures:[...failures,'no bridge traversal']};
 const ledger=sx.haul.ledger.map(e=>e.what);
 const order=['depart','yardExit','queue','check','clear','ontoBridge','tailClear','well','receipt','return','returnBridge','returnClear','yard','south','gone'];
 check('all stages once in order',order.every((k,i)=>ledger.filter(s=>s===k).length===1&&(!i||ledger.indexOf(k)>ledger.indexOf(order[i-1]))),ledger);
 check('one vehicle, 12 bags transferred',sx.haul.delivered===12&&t.loaded===0&&sx.freight.left===6&&t.phase==='gone',pose(t));
 check('bidirectional stone deck',!!returning&&deck>750&&up>0&&down>0,{up,down,deck});
 check('fixed-step road movement',roadSteps>4000&&maxStep<=3.45/30+1e-6&&maxTurn<.04,{maxStep,maxTurn,roadSteps});
 check('swept samples avoid all hard scenery',!contacts.length,contacts);
 check('independent tyre support',tyreSamples>4000&&worstWheel<.012,{tyreSamples,worstWheel});
 check('shared rigid transform',poseSamples.length>70&&worstSeat<.001&&worstCargo<.001&&worstModel<.001,{worstModel,worstSeat,worstCargo});
 // Isolate motion from work and combat to exercise obstruction and release.
 const restore=s=>{beginSX(JSON.parse(s));t=sx.truck;dynamicSX(sx)};
 const advance=n=>{for(let i=0;i<n;i++){sx.tick++;sx.sec=sx.tick/30;sx.time=940+sx.tick/90;convoyStep24(sx,SX_STEP);dynamicSX(sx)}};
 restore(checkpoint);
 const stop=pose(t);advance(480);
 check('checkpoint holds without an officer',t.phase==='check'&&t.z===stop[4]&&!t.cleared24,pose(t));
 for(const [key,dir] of [[bridge,-1],[returning,1]]){
  if(!key)continue;
  restore(key);
  const a=convoyPoint24(t,-1.2,2.25,-3),b=convoyPoint24(t,-1.2,2.25,3);
  const hit=traceSX(a,b),p=sx.player;
  check('body occludes on deck '+dir,hit.id==='truck'&&hit.f>0&&hit.f<1,{hit:hit.id,f:hit.f});
  Object.assign(p,{layer:'stone',x:67,z:t.z+dir*7,stance:0,prone:0,crouch:0});
  const lit=convoyLit24(sx,p);
  const fog=solidSX(67,1.2,t.z+dir*5.4,2,2.4,.35,'opaque-test');
  solidsSX.push(fog);const shadow=!convoyLit24(sx,p);solidsSX.pop();
  check('headlamp occlusion '+dir,lit&&shadow,{lit,shadow});
  advance(170);const at=t.z;advance(40);
  check('yield before pedestrian '+dir,t.z===at&&t.blocked24==='player'&&Math.abs(t.z-p.z)>=4,{at,z:t.z,who:t.blocked24});
  p.x=64.9;advance(120);
  check('recover when pedestrian leaves '+dir,(t.z-at)*dir>2.5&&t.blocked24==='',pose(t));
 }
 restore(onRoad);
 const sx0=t.x;t.broken=true;advance(60);
 check('damaged vehicle stays put',t.x===sx0);
 t.broken=false;sx.units[1].hp=0;advance(60);
 check('no driver, no movement',t.x===sx0);
 restore(onRoad);
 const obstruction=solidSX(t.x+5,1.3,t.z,1,2.6,1,'roadblock-test');
 solidsSX.push(obstruction);advance(100);
 const held=t.x,blocked=t.blocked24;solidsSX.pop();advance(90);
 check('hard stop and restart',blocked===obstruction.id&&held<sx0+1.1&&t.x>held+2,{blocked,held,x:t.x});
 return {summary:{tests:checks.length,roadSteps,up,down,deck,tyreSamples,worstWheel,events},checks,samples,poseSamples,failures}
}
probe(file,run,output).catch(e=>{console.error(e);process.exitCode=1});
