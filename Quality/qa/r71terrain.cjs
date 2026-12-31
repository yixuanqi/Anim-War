'use strict';
// Probe the in-memory page only. All starts are diagnostic fixtures. The keyboard
// segment and the support-surface / river unit checks are reported separately.
const {environment}=require('../../GameChecker/core/run.cjs');
const {chromium,env}=environment();
Object.assign(process.env,env);
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),target=process.argv[2]||'D24R71';
assert.ok(['D24R69','D24R71','.m9-work/r71-terrain'].includes(target));
const file=path.join(root,target,'dist/river.html'),hash=fileSha(file);
assert.equal(hash,require(path.join(root,target,'build.json')).hash);
const id='R71-'+hash.slice(0,8)+'-terrain-'+Date.now(),dir=path.join(root,'Quality/evidence',id);
const out={id,target,hash,driver:fileSha(__filename),checks:[],errors:[],walks:[]};
fs.mkdirSync(dir);
const check=(name,ok)=>out.checks.push({name,ok:!!ok});
function probe(){
 window.at71=([x,z,view,pitch=.13])=>{
  const s=freshSX(),p=s.player;
  Object.assign(p,{x,z,view,yaw:view,pitch,stance:0,prone:0,crouch:0,layer:'land'});
  beginSX(s);
  return {blocked:bodyBlockedSX(p,x,z)?.id,valid:validSX(s)}
 };
 window.walk71=steps=>{
  const p=sx.player;let caution=0;
  for(let i=0;i<steps;i++){stepSX();if(bodyBlockedSX(p,p.x,p.z)||!validSX(sx))caution++}
  sxRender(.016);
  const saved=saveSX(),loaded=readSX()?.d?.player;
  return {x:p.x,z:p.z,tick:sx.tick,edge:sx.river.edge,caution,saved,restored:saved&&loaded.x===p.x&&loaded.z===p.z,
   eye:camera.position.toArray(),hit:tpsRig.hit,visible:hero.visible,
   obstacle:bodyBlockedSX(p,p.x+.096*sin(p.view),p.z+.096*cos(p.view))?.id,
   place:$('#sxTime').textContent,cmd:$('#sxCmd').textContent}
 };
 window.continue71=count=>{
  const p=sx.player;let collisions=0;
  for(let i=0;i<count;i++){
   stepSX();
   if(bodyBlockedSX(p,p.x,p.z)||!validSX(sx))collisions++;
  }
  sxRender(.016);return {x:p.x,z:p.z,collisions}
 };
 window.survey71=()=>{
  beginSX(freshSX());
  const p=sx.player;
  const trunks=solidsSX.filter(b=>b.id==='trunk'),outer=b=>Math.abs(b.x)>83||b.z>44||b.z< -91;
  const newTrees=trunks.filter(outer),treeErrors=[];
  for(const b of newTrees){
   const y=heightSX(b.x,b.z);
   if(!blockSX(b.x,b.z,2,.4)||!canopyArmSX.some(t=>t.x===b.x&&t.z===b.z&&t.leaves.length)||
    traceSX(V(b.x-.8,y+1.3,b.z),V(b.x+.8,y+1.3,b.z),0,[[b]]).id!=='trunk')treeErrors.push([b.x,b.z])
  }
  // One-metre flood on each side separately, at the standing footprint.
  const flood=(x0,z0)=>{
   const queue=[[x0,z0]],seen=new Set([x0*1000+z0]),points={west:0,east:0,south:0,north:0};
   let leaks=0;
   for(let n=0;n<queue.length;n++){
    const [x,z]=queue[n];
    if(x< -84)points.west++;if(x>88)points.east++;
    if(z>44)points.south++;if(z< -91)points.north++;
    for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
     if(band24(b))continue;
     const k=a*1000+b;if(seen.has(k))continue;seen.add(k);
     if(bodyBlockedSX(p,a,b,0,0,0,'land'))continue;
     if(riverLane24(a,b,'land',sx.river)!=='land'){leaks++;continue}
     queue.push([a,b])
    }
   }
   return {reachable:queue.length,leaks,...points}
  };
  const south=flood(15,43),north=flood(15,-90);
  const walk=(x,z,route,phase='open')=>{
   const a={...p,x,z,yaw:PI,prone:0,crouch:0,stance:0,layer:'land'};
   sx.river.phase=phase;sx.river.side='south';sx.river.journey=[];dynamicSX(sx);
   for(const [tx,tz] of route){
    // Water scales the displacement. Advance to each bend before the next turn.
    for(let j=0;j<850;j++){
     const dx=tx-a.x,dz=tz-a.z,r=Math.hypot(dx,dz);
     if(r<.016)break;
     const u=Math.min(1,.08/r),x=a.x,z=a.z;
     riverMove24(a,dx*u,dz*u);
     if(x===a.x&&z===a.z)break
    }
   }
   return {x:a.x,z:a.z,layer:a.layer,journey:sx.river.journey.map(j=>j.by)}
  };
  const east=walk(67,-31,[[67,-61],[67,-31]],'broken');
  const west=walk(-44,-31,[[ -44,-61],[-44,-31]]);
  const broken=walk(-44,-31,[[-44,-61]],'broken');
  const ford=walk(-49,-31,[[-49,-40.5],[-44,-40.5],[-44,-51.5],[-49,-51.5],[-49,-61]],'broken');
  const gates=[walk(-9.1,43,[[-9.1,66]]),walk(86,-79,[[105,-79]])];
  const bypass=[];
  for(let x=-99;x<=99;x+=.25)if(riverLane24(x,-46,'land',{phase:'broken'})&&!fordPath24(x,-46)&&Math.abs(x-67)>=4.18)bypass.push(x);
  const bad=freshSX();bad.player.z=81;
  const trails=[];
  if(typeof paths71!=='undefined')for(const line of paths71){
   let length=0,hit=null;
   for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[x,z]=line[i],m=Math.hypot(x-a,z-b);length+=m;
    for(let u=0;u<=1;u+=.08/m){
     const xx=mix(a,x,u),zz=mix(b,z,u),obj=blockSX(xx,zz,2.45,.5);
     if(obj&&!hit)hit={id:obj.id,x:xx,z:zz,block:[obj.x,obj.z]}
    }
   }
   trails.push({length,hit})
  }
  const departures=[];
  if(typeof shutters71!=='undefined')for(const gate of shutters71){
   const s=freshSX(),east=gate.east,t=east?s.haul.relay:s.truck;
   const driver=s.units[east?11:1];driver.riding=true;
   if(east){t.phase='depart';t.x=84}
   else{
    const road=convoyRoads24.south;
    Object.assign(t,{route24:true,phase:'south',leg24:'south',distance24:road.at(-1).s-15,speed24:2.25,x:-9.1,z:39,yaw:-PI/2});
    driver.x=t.x;driver.z=t.z
   }
   beginSX(s);
   let opened=false,blocker='',firstOpen=null;
   for(let i=0;i<700&&t.phase!=='gone';i++){
    if(east)relayStep24(s,1/30);else convoyStep24(s,1/30);
    dynamicSX(s);
    if(!gate.mesh.visible){opened=true;firstOpen??=[t.x,t.z]}
    if(t.blocked24)blocker=t.blocked24
   }
   departures.push({east,opened,firstOpen,blocker,x:t.x,z:t.z,exit:t.phase==='gone',closed:gate.mesh.visible&&gate.mesh.scale.y>.99})
  }
  return {south,north,trunks:trunks.length,outerTrees:newTrees.length,treeErrors,east,west,broken,ford,gates,bypass,bad:validSX(bad),trails,departures}
 };
}
async function run(){
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await b.newContext({viewport:{width:1120,height:630},serviceWorkers:'block'}),p=await ctx.newPage();
  p.on('pageerror',e=>out.errors.push(e.message));
  const text=fs.readFileSync(file,'utf8'),marker='/* SX QA SEAM */';assert.equal(text.split(marker).length,2);
  const url='https://animwar.invalid/river.html';
  await p.route('**/*',route=>route.request().url()===url?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:text.replace(marker,()=> '('+probe.toString()+')();')}):route.abort());
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await p.goto(url);await p.clock.runFor(160);
  for(const [name,x,z,view,n] of [['south',15,43,0,145],['woodland',19,43,0,97],['west',-82,20,-Math.PI/2,110],['east',87,8,Math.PI/2,75],['north',15,-90,Math.PI,130]]){
   const start=await p.evaluate(a=>at71(a),[x,z,view]);
   await p.keyboard.down('w');const end=await p.evaluate(k=>walk71(k),n);await p.keyboard.up('w');
   await p.clock.runFor(72);await p.screenshot({path:path.join(dir,name+'.jpg'),quality:90});
   const travelled=Math.hypot(end.x-x,end.z-z);
   out.walks.push({name,x,z,view,n,start,end,travelled});
   const crossed=name==='south'?travelled>3.5&&end.obstacle==='trunk':travelled>n*.094;
   check(name+' keyboard traverses previous cap',!start.blocked&&start.valid&&crossed&&!end.caution&&end.visible&&!end.edge);
   check(name+' location and instructions',!end.cmd.includes('院区边界')&&!end.place.includes('断渠'));
   check(name+' save and restore',end.restored)
   if(name==='south'){
    const detour=out.detour=[];
    for(const [key,ticks] of [['a',36],['w',86]]){
     await p.keyboard.down(key);detour.push(await p.evaluate(k=>continue71(k),ticks));await p.keyboard.up(key)
    }
    await p.clock.runFor(72);await p.screenshot({path:path.join(dir,'detour.jpg'),quality:90});
    check('turn around the actual trunk and resume on foot',detour[0].x>18&&detour[1].z>55&&detour.every(d=>!d.collisions))
   }
  }
  const s=out.survey=await p.evaluate(()=>survey71());
  check('trunks share collision, rays and canopy',s.outerTrees>=42&&!s.treeErrors.length);
  check('approachable perimeter closes before numerical safety margin',!s.north.leaks&&!s.south.leaks);
  check('northern hillside and southern woodland open',s.south.south>2550&&s.north.north>2100&&s.south.west>510&&s.south.east>330);
  check('both bridges support round trips',s.west.journey.join()==='timber,timber'&&s.east.journey.join()==='stone,stone');
  check('breach and current block bypass',!s.bypass.length&&!s.broken.journey.length&&s.broken.z>=-42.45);
  check('ford still usable after breach',s.ford.journey.join()==='ford');
  check('corrupt out-of-map position rejected',!s.bad);
  check('five continuous trails',s.trails.length===5&&s.trails.every(t=>!t.hit));
  check('freight doors and both real outbound routes',s.departures.length===2&&s.departures.every(t=>t.exit&&t.closed&&t.opened&&!t.blocker));
  for(const [name,x,z,a,pitch] of [['trail',-28,50.45,-1.56,.09],['woods',21.2,52.45,1.21,.08],['shed',-9.1,39,0,-.12],['rim',-85,9,-1.66,.08]]){
   await p.evaluate(start=>at71(start),[x,z,a,pitch]);await p.clock.runFor(84);
   await p.screenshot({path:path.join(dir,name+'.jpg'),quality:90})
  }
  await ctx.close()
 }finally{await b.close()}
}
run().catch(e=>out.errors.push(e.stack)).finally(()=>{
 check('delivery unchanged',hash===fileSha(file));const fail=out.checks.filter(x=>!x.ok);
 console.log(id,out.walks,out.survey,fail,out.errors);
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(out,null,2));
 if(fail.length||out.errors.length)process.exitCode=1
})
