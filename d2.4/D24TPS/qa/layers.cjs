// D2.4-TPS / Q08. Execute from project root with node qa/layers.cjs [dist/river.html].
// The QA seam is injected in the Playwright response only. Never modify the distribution.
const fs=require('node:fs'),probe=require('./probe.cjs');
const checks=fs.readFileSync('motion/face.js','utf8').split('function motionClipsSX')[0]+'\n'+fs.readFileSync('motion/check.js','utf8');
function run(){
 if(!D24BANK||!useMotionFix)throw Error('D2.4-TPS motion build required');
 const groups={},failures=[],r=n=>+n.toFixed(5);
 function check(section,name,ok,detail={}){
  const rec={name,pass:!!ok,...detail};
  (groups[section]??=[]).push(rec);
  if(!ok)failures.push({section,name})
 }
 const directions=[-1,1],dir=s=>s<0?'north':'south',start=s=>s<0?-31.8:-60.2;
 const all=()=>[...transientSX,...solidsSX],slab=(x=-44,z=-46)=>traceSX(V(x,1.4,z),V(x,-2.2,z)).id;
 sxMute=true;
 function seed(x,z,layer='land',sign=-1,phase='open'){
  const d=freshSX(),a=sign<0?PI:0;
  Object.assign(d.player,{x,z,yaw:a,view:a,pitch:0,layer,prone:0,stance:0,crouch:0});
  Object.assign(d.river,{side:dir(-sign),phase});
  beginSX(d);
  return sx.player
 }
 function advance(n=1){
  for(let i=0;i<n;i++){sx.tick++;sx.sec=sx.tick/30;sx.time=940+sx.tick/90;{westClock24(sx);releaseSpan24(sx,false)}riverStep24()}
 }
 // Shift only fixture time. Use the same scheduled transitions as the game.
 function toWarning(){
  sx.tick=westWarn24-1;advance()
 }
 // Only the geometric and wetness subsystems advance. Full-input routes run separately.
 function walk(x,z){
  const p=sx.player;
  for(let n=0;n<1300;n++){
   const a=p.x,b=p.z,d=Math.hypot(x-a,z-b);
   if(d<.001)return true;
   const k=Math.min(.085/d,1);
   moveSX(p,(x-a)*k,(z-b)*k);advance();
   if(Math.hypot(p.x-a,p.z-b)<.00001)return false
  }
  return false
 }
 for(const state of ['open','warning','broken'])for(const s of directions)for(const occupied of [false,true]){
  const p=seed(-44,start(s),'land',s),w=sx.river;
  const entered=!occupied||walk(-44,-46)&&p.layer==='timber';
  if(state!=='open')toWarning();
  const warningDenies=state==='open'||!riverLane24(-44,start(s)+s*.5,'land',w);
  if(state==='broken'||occupied&&state==='warning')advance(180);
  const before=w.phase,wasSolid=slab()==='slab';
  // Occupied at damage time is not an impossible save with an actor inside a hole.
  // Finish in the warning case and reverse in the late damage case.
  const pullBack=occupied&&state==='broken';
  const reached=walk(-44,start(pullBack?s:-s)),stopZ=r(p.z);
  const expectThrough=state==='open'||state==='warning'&&occupied;
  let exitOK=pullBack?reached&&!w.journey.length&&sxLog.some(e=>e.type==='retreat24'):
    reached===expectThrough&&w.journey.length===+expectThrough&&(!expectThrough||w.side===dir(s)&&w.journey[0].by==='timber');
  if(!reached)exitOK=exitOK&&walk(-44,start(s));
  if(state!=='open')advance(Math.max(1,westHit24+1-sx.tick));
  const phaseOK=state==='open'?before==='open'&&wasSolid&&w.phase==='open':
    before===(occupied?'warning':state)&&wasSolid===(occupied||state==='warning')&&w.phase==='broken'&&!slab();
  const shore=p.z;
  const reentry=walk(-44,start(w.side==='north'?-1:1)),secondStop=r(p.z);
  const recovered=reentry||walk(-44,shore);
  check('Q08_07',state+'/'+dir(s)+'/'+(occupied?'occupied':'free'),
    entered&&warningDenies&&exitOK&&phaseOK&&reentry===(state==='open')&&recovered&&p.layer==='land'&&!w.wet&&
    w.journey.length===(state==='open'?2:+expectThrough),
    {before,wasSolid,warningDenies,reached,stopZ,pullBack,phase:w.phase,reentry,secondStop,recovered,journey:w.journey})
 }
 // Both banks. Repeat the shallow route even with the 07 middle slab removed.
 for(const s of directions){
  const p=seed(67,start(s),'land',s);
  const crossed=walk(67,start(-s)),returned=walk(67,start(s));
  check('crossings','09/'+dir(s),crossed&&returned&&p.layer==='land'&&!sx.river.wet&&sx.river.journey.length===2&&
    sx.river.journey.every(a=>a.by==='stone'&&!a.wet),{journey:sx.river.journey});
  for(const phase of ['open','broken'])for(const coat of [false,true]){
   const p=seed(-49,start(s),'land',s,phase),w=sx.river;
   sx.bag.coat=coat;p.move=1;
   const a=-46-s*5.45,b=-46+s*5.45;
   const route=[[-49,a],[-44,a],[-44,-46],[-44,b],[-49,b],[-49,start(-s)]];
   const points=route.map(([x,z])=>({ok:walk(x,z),layer:p.layer,x:r(p.x),z:r(p.z),energy:r(p.energy),wet:w.wet,footY:r(floorAtSX(p))}));
   check('crossings','07/ford/'+phase+'/'+dir(s)+'/'+(coat?'coat':'shirt'),points.every(q=>q.ok)&&
    points[2].layer==='ford'&&points[2].footY<water24&&points[2].wet&&p.layer==='land'&&w.journey.length===1&&
    w.journey[0].by==='ford'&&w.journey[0].wet&&p.cold>=.68&&p.energy<68&&sxLog.filter(e=>e.type==='wet24').length===1,
    {points,cold:r(p.cold),journey:w.journey})
  }
  const q=seed(18.9,start(s),'land',s);
  let hint=nearActionSX()?.[0];if(s<0)useSX();
  const stopped=!walk(q.x,start(-s)),identified=s>0||hint==='ferry24'&&sx.story.some(v=>v.includes('船'));
  let bypass=0;
  for(let i=0;i<=48;i++)for(const load of ['walk','vehicle','stretcher']){
   if(riverLane24(12+i*.25,-46,'land',sx.river,load))bypass++
  }
  check('crossings','08/'+dir(s),stopped&&identified&&!bypass&&q.layer==='land'&&!sx.river.journey.length,
    {hint,story:sx.story,bypass,stopZ:r(q.z)})
 }
 // Sweep existing truck collision sections at the exact cardinal orientations.
 // The stretcher uses a conservative box enclosing the 2.36 m blue door + two bearers.
 for(const s of directions)for(const [x,load] of [[67,'vehicle'],[67,'stretcher'],[-43.2,'stretcher']]){
  seed(x,start(s),'land',s);
  const blocked=[],step=.05;let clearance=Infinity,midline=Infinity,samples=0,parts=0,from='land';
  for(let i=0;i<=568;i++){
   const z=start(s)+s*i*step;
   const next=riverLane24(x,z,from,sx.river,load);
   if(!next){blocked.push({z:r(z),object:'lane'});break}
   from=next;samples++;
   const truck=load==='vehicle';
   if(truck){Object.assign(sx.truck,{x,z,yaw:-s*PI/2});dynamicSX(sx)}
   const pieces=truck?transientSX.filter(b=>['truck','cab','wheel'].includes(b.id)):[solidSX(x,1.1,z,1.6,2.2,4.2,'bearers')];
   parts=pieces.length;
   const env=all().filter(b=>!pieces.includes(b));
   for(const a of pieces)for(const b of env){
    if(a.k<=b.f||a.f>=b.k||a.b>=b.t||a.t<=b.b)continue;
    const gap=Math.max(b.l-a.r,a.l-b.r);clearance=Math.min(clearance,gap);
    if(x<0)midline=Math.min(midline,Math.max(b.l+44-.8,-44-.8-b.r));
    if(gap<0&&blocked.length<3)blocked.push({z:r(z),part:a.id,object:[b.id,b.x,b.z],gap:r(gap)})
   }
  }
  check('clearance',(x===67?'09':'07')+'/'+load+'/'+dir(s),!blocked.length&&samples===569&&parts===(load==='vehicle'?8:1)&&from==='land',
   {x,samples,step,parts,minSideMargin:r(clearance),centerlineMargin:x<0?r(midline):r(clearance),blocked})
 }
 for(const s of directions){
  seed(-49,start(s),'land',s);
  for(const load of ['vehicle','stretcher']){
   const entry=start(s)+s*.5,allowsFord=riverLane24(-49,entry,'land',sx.river,load),
    allowsMid=riverLane24(-44,-46,'ford',sx.river,load),allowsDeck=riverLane24(-44,entry,'land',sx.river,load);
   check('clearance','07/reject/'+load+'/'+dir(s),!allowsFord&&!allowsMid&&!!allowsDeck===(load==='stretcher'),{allowsFord,allowsMid,allowsDeck})
  }
 }

 // Rays are against the actual authored geometry, in both directions.
 for(const phase of ['open','warning','broken']){
  const p=seed(-44,phase==='broken'?-40.6:-46,'ford',-1);
  if(phase!=='open'){toWarning();advance(phase==='warning'?1:180)}
  riverHud24(p);
  const solid=phase!=='broken',gap=slab(),adjacent=[slab(-44,-41),slab(-44,-51)];
  check('layers',phase+'/mesh',breakMeshes24.length>0&&breakMeshes24.every(g=>g.visible===solid)&&gap===(solid?'slab':'')&&adjacent.every(a=>a==='slab'),
   {gap,adjacent,visible:breakMeshes24.map(g=>g.visible),braces:braces24.filter(b=>transientSX.includes(b)).length});
  for(const x of [-44,67])for(const s of directions){
   const a=V(x,1.24,-44),b=V(x,-2.07,-48),[o,q]=s<0?[a,b]:[b,a],hit=traceSX(o,q),cam=traceSX(o,q,.19);
   const want=solid||x===67?'slab':'';
   check('layers',phase+'/'+(x===67?'09':'07')+(s<0?'/down':'/up'),hit.id===want&&cam.id===want,
    {hit:hit.id,point:hit.point.toArray().map(r),camera:cam.id})
  }
 }
 for(const guardOn of ['ford','timber'])for(const same of [true,false]){
  const pl=same?guardOn:guardOn==='ford'?'timber':'ford';
  const p=seed(-44,-47.95,pl,1),e=sx.units.find(e=>e.id==='west24');
  Object.assign(e,{x:-44,z:-44.05,layer:guardOn,yaw:PI,mode:'contact'});
  const before=p.hp,eye=eyeSX(e),barrel=muzzleGuardSX(e),los=seeSX(e,p),id=traceSX(barrel,targetSX(p,false)).id,fired=guardShotSX(e,p);
  check('layers','watch/'+guardOn+'→'+pl,(los>0)===same&&!!fired===same&&(same?!id:id==='slab'&&p.hp===before),
   {eye:eye.toArray(),barrel:barrel.toArray(),los:r(los),hit:id,fired,hpLoss:before-p.hp})
 }
 // Low and high lines at a real wall and at a real stone-bridge parapet.
 seed(67,-46,'stone');
 for(const [id,x,z,axis] of [['bank',47,-29,'z'],['parapet',62.245,-44,'x']]){
  const wall=solidsSX.find(b=>b.id==='stone'&&Math.abs(b.x-x)<.01&&Math.abs(b.z-z)<Math.max(axis==='z'?.01:3,0));
  if(!wall){check('walls',id+'/geometry',false,{x,z});continue}
  const point=(offset,h)=>V(x+(axis==='x'?offset:0),wall.t+h,z+(axis==='z'?offset:0));
  const v=point(-1,0).sub(point(0,0)).normalize();
  for(const [label,cam,muzzle,expectAim,expectBlock] of [
   ['both above',.25,.22,false,false],['aim into stone',-.21,-.24,true,false],['muzzle below',.34,-.51,false,true]
  ]){
   const {aim,hit,near}=firePathSX(point(3,cam),v,point(1.15,muzzle));
   check('walls',id+'/'+label,(aim.box===wall)===expectAim&&near===expectBlock&&(!expectBlock||hit.box===wall),
    {top:r(wall.t),aim:aim.id,hit:hit.id,near,source:point(1.15,muzzle).toArray().map(r)})
  }
 }
 // Reload via the game's real two-slot storage. Force an opposite mesh state before restoring.
 for(const [layer,x,z,phase] of [
  ['timber',-44,-46,'open'],['stone',67,-46,'open'],['ford',-44,-46,'open'],['timber',-44,-46,'warning'],
  ['ford',-44,-46,'warning'],['ford',-44,-46,'broken'],['timber',-44,-40,'broken'],['stone',67,-46,'broken']
 ]){
  const stub=phase==='broken'&&layer==='timber';
  const below=layer==='ford'&&phase==='broken';
  seed(below?-49:x,stub?start(-1):below?-40.6:z,stub?'land':layer);
  if(phase!=='open')toWarning();
  advance(phase==='broken'?191:phase==='warning'?155:8);
  if(below&&(!walk(-44,-40.6)||!walk(-44,-46)))throw Error('Could not enter ford AFTER break');
  if(stub&&!walk(x,z))throw Error('Could not reach surviving section');
  const saved=saveSX(),before=JSON.stringify([sx.player,sx.river]),run=sx.run24;
  seed(0,0,'land',-1,phase==='broken'?'open':'broken');
  const rec=readSX(run);
  if(!saved||!rec){check('saves',layer+'/'+phase,false,{saved,error:sxLoadError});continue}
  beginSX(rec.d);
  const equal=before===JSON.stringify([sx.player,sx.river]),visual=breakMeshes24.every(g=>g.visible===(phase!=='broken')),
    supports=Math.abs(hero.position.y-floorAtSX(sx.player))<1e-5,physical=slab()===(phase==='broken'?'':'slab');
  if(phase==='warning')advance(26);
  const expected=phase; // Both the occupied deck and the centre below must hold.
  check('saves',layer+'/'+phase,equal&&visual&&physical&&supports&&sx.river.phase===expected,
   {equal,visual,physical,supports,resumed:sx.river.phase,saved,wet:sx.river.wet})
 }
 for(const [name,x,z,layer,phase] of [
  ['air',2,-81,'timber','open'],['hole',-44,-46,'timber','broken'],['edge',-44,-42.58,'timber','broken'],
  ['water',18,-46,'land','open'],['outside timber',-46.19,-46,'timber','open'],['outside stone',62.5,-46,'stone','open'],
  ['current',46,-46,'ford','open'],['unknown layer',-44,-46,'pit','open']
 ]){
  const d=freshSX();Object.assign(d.player,{x,z,layer});d.river.phase=phase;
  if(phase==='broken'){
   Object.assign(d,{tick:18900,sec:630,time:1150});
   Object.assign(d.river,{fightAt:15300,warnAt:18720,hitAt:18900,closedAt:18900})
  }
  check('badSaves',name,!validSX(d),{x,z,layer,phase})
 }

 // Actual draw and fire, without moving the camera by hand. Keep ballistic and rig heights separate.
 for(const [layer,x] of [['timber',-44],['stone',67],['ford',-44]])for(const stance of [0,1,2]){
  const p=seed(x,-46,layer),e=sx.units.find(a=>a.id===(layer==='stone'?'east24':'west24'));
  Object.assign(p,{stance,crouch:+(stance===1),prone:+(stance===2),aim:1,armed:true});
  Object.assign(e,{x,z:-49.4,yaw:0,layer});
  sxAim=true;resetMotionSX();advance(20);sxRender(SX_STEP);
  const actor=dutyActorsSX.get(e.id),m=muzzleSX(),y=layer==='ford'?heightSX(x,-46):0;
  const rig=r(m.y-y),guardFoot=r(actor.root.position.y),root=r(hero.position.y),eye=r(eyeSX(e).y-y),target=r(targetSX(p).y-y);
  const cameraY=r(camera.position.y-y),barrelY=r(muzzleGuardSX(e).y-y);
  const hud=$('#sxListen').textContent;
  inputSX('Space',true,false);inputSX('Space',false,false);
  const shot=sxLog.find(a=>a.type==='pistol')?.detail,gunY=r((shot?.muzzle[1]??-100)-y);
  check('muzzle',layer+'/'+['stand','crouch','prone'][stance],
   !!shot&&p.ammo===3&&root===r(y)&&guardFoot===r(y)&&barrelY===1.24&&eye===1.7&&target>.2&&target<2&&
   gunY>.025&&gunY<2.4&&Math.abs(gunY-rig)<.01&&rig>.025&&rig<2.4&&cameraY>0&&cameraY<2.96&&
   shot.near===hud.includes('枪口受阻'),
   {floor:r(y),root,guardFoot,eye,barrelY,target,rig,gunY,cameraY,hud,shot})
 }
 // Run the M7.1 Animation Checker via the same animation observer as live rendering.
 // Only skip GPU submissions inside the high-volume pose loop. Geometry, skeleton, HUD and camera still update.
 const draw=renderer.render,frames=90;
 try{
  renderer.render=()=>{};
  for(const [tag,layer,x,z,s] of [
    ['timber-N','timber',-44,-44,-1],['timber-S','timber',-44,-48,1],
    ['stone-N','stone',67,-44,-1],['stone-S','stone',67,-48,1],
    ['ford-N','ford',-44,-44,-1],['ford-S','ford',-44,-48,1],
    ['south-down','ford',-49,-34,-1],['south-up','ford',-49,-39,1],
    ['north-down','ford',-49,-58,1],['north-up','ford',-49,-53,-1],
    ['ridge-N','land',6,-70,-1],['ridge-S','land',6,-75,1]
  ]){
   const p=seed(x,z,layer,s);
   // Isolate the hero's control and terrain samples from incidental guard damage.
   for(const e of sx.units)if(e.watch24)e.gone=true;
   seriesQA('riverHero','hero',tag);
   let poses=new Set(),maxDrift=0,samples=0;
   motionObserverSX=()=>{
    heroQA(p);samples++;
    const expected=inDeck24(p.layer)?0:heightSX(p.x,p.z);
    maxDrift=Math.max(maxDrift,Math.abs(hero.position.y-expected));
    if(p.prone>.98)poses.add('prone');else if(p.crouch>.98)poses.add('crouch');else if(p.prone<.02&&p.crouch<.02)poses.add('stand')
   };
   for(let i=0;i<frames;i++){
    const key=({0:'KeyC',14:'KeyQ',34:'KeyX',47:'KeyX',58:'KeyZ'})[i];
    if(key){inputSX(key,true,false);inputSX(key,false,false)}
    if(i===24)inputSX('KeyW',true,false);
    if(i===56)inputSX('KeyW',false,false);
    stepSX();sxRender(SX_STEP)
   }
   motionObserverSX=null;
   const rec=resultQA.cases.riverHero['hero/'+tag];
   check('animation',tag,rec.frames===frames&&!rec.failed&&poses.size===3&&maxDrift<.001&&Math.abs(p.z-z)>.3,
    {poses:[...poses],maxDrift:r(maxDrift),startZ:z,endZ:r(p.z),samples,failed:rec.failed})
  }
  // The two sentries normally stay on shore. Deliberately place their rigs on each layer.
  for(const id of watchNames24)for(const [layer,x,z] of [['timber',-44,-46],['stone',67,-46],['ford',-44,-46],['ford',-49,-36.2],['land',38,-24]]){
   seed(0,0);const e=sx.units.find(a=>a.id===id),a=dutyActorsSX.get(id),tag=layer+'/'+x+'/'+z;
   Object.assign(e,{x,z,yaw:0,layer,mode:'duty',pose:'watch'});Object.assign(a,{x,z,yaw:0});
   resetMotionSX();seriesQA('riverGuard',id,tag);
   let drift=0,minBoot=Infinity;
   for(let i=0;i<48;i++){
    e.z=z+.65*sin(i*.095);e.mode=i<15?'duty':i<28?'notice':'contact';e.yaw=sin(i*.09)*.34;
    advance();drawDutySX(sx,SX_STEP);
    const support=(x,z)=>inDeck24(layer)?0:heightSX(x,z);
    drift=Math.max(drift,Math.abs(a.root.position.y-support(x,e.z)));
    dutyQA(e,a);
    for(const part of a.root.children.filter(n=>n.name==='boot'))for(const X of [-.115,.115])for(const Z of [-.135,.25]){
     const w=part.localToWorld(V(X,.016,Z));
     minBoot=Math.min(minBoot,w.y-support(w.x,w.z))
    }
   }
   const rec=resultQA.cases.riverGuard[id+'/'+tag];
   check('animation',id+'/'+tag,rec.frames===48&&!rec.failed&&drift<.001&&minBoot>=-.025,
    {maxDrift:r(drift),minBoot:r(minBoot),samples:rec.frames,failed:rec.failed})
  }
 }finally{motionObserverSX=null;renderer.render=draw}

 // Controlled shoulder-parallax fixtures. Put the guard at the reticle, not the player's root.
 // Look through the real camera and fire via controls, without changing either ray or the damage model.
 for(const [layer,x,z,id] of [
  ['timber',-44.7,-44,'west24'],['stone',66.3,-44,'east24'],['ford',-44.7,-44,'west24'],['land',-11.7,-7,'guard']
 ])for(const stance of [0,1,2]){
  const p=seed(x,z,layer),e=sx.units.find(a=>a.id===id);
  Object.assign(p,{stance,crouch:+(stance===1),prone:+(stance===2),aim:1,armed:true,pitch:.035});
  sxAim=true;resetMotionSX();sxRender(SX_STEP);
  const c=camera.position.clone(),v=camera.getWorldDirection(V()),q=c.clone().addScaledVector(v,(z-4.9-c.z)/v.z);
  Object.assign(e,{x:q.x,z:q.z,yaw:0,layer});
  sxRender(SX_STEP);
  const aim=traceSX(c,q),m=muzzleSX(),line=traceSX(m,q),hp=e.hp,localY=r(q.y-floorAtSX(e));
  const hud=$('#sxListen').textContent;
  inputSX('Space',true,false);inputSX('Space',false,false);
  const shot=sxLog.find(a=>a.type==='pistol')?.detail;
  check('reticle',layer+'/'+['stand','crouch','prone'][stance],
    !aim.id&&!line.id&&localY>0&&localY<1.94&&shot?.hit===id&&!shot.near&&hp-e.hp===53&&!hud.includes('枪口受阻'),
    {x,z,reticle:q.toArray().map(r),localY,aimBlock:aim.id,muzzleBlock:line.id,shot,hpLoss:hp-e.hp,hud})
 }
 // A real crate on 09 is between the gun and a visible target. A lower eye line must be stopped too.
 for(const stance of [0,2]){
  const p=seed(65.1,-39.85,'stone',1),e=sx.units.find(a=>a.id==='east24');
  Object.assign(p,{stance,prone:+(stance===2),aim:1,armed:true,pitch:.035});
  sxAim=true;resetMotionSX();sxRender(SX_STEP);
  const c=camera.position.clone(),v=camera.getWorldDirection(V()),q=c.clone().addScaledVector(v,(-34.95-c.z)/v.z);
  Object.assign(e,{x:q.x,z:q.z,yaw:PI,layer:'stone'});
  sxRender(SX_STEP);
  const hp=e.hp,aimBlock=traceSX(c,q).id,muzzleBlock=traceSX(muzzleSX(),q).id,hud=$('#sxListen').textContent;
  inputSX('Space',true,false);inputSX('Space',false,false);
  const shot=sxLog.find(a=>a.type==='pistol')?.detail;
  check('reticle',stance?'crate/hidden':'crate/muzzle',
   aimBlock===(stance?'crate':'')&&muzzleBlock==='crate'&&e.hp===hp&&shot?.hit==='crate'&&
   shot.near===hud.includes('枪口受阻')&&(stance||shot.near),
   {reticle:q.toArray().map(r),aimBlock,muzzleBlock,shot,hpLoss:hp-e.hp,hud})
 }

 const summary=Object.fromEntries(Object.entries(groups).map(([key,rows])=>[key,{pass:rows.filter(a=>a.pass).length,total:rows.length}]));
 summary.animationFrames=resultQA.frames;summary.animationFailed=resultQA.failed;
 return {summary,groups,animation:resultQA,failures}
}
probe(process.argv[2]||'dist/river.html',run,'evidence/banks/layers.json',checks).catch(e=>{console.error(e);process.exitCode=1});

