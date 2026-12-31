'use strict';
// Run on D24R69 first. Follow with D24R71 or the motion trial build.
// Two QA positions only. Use the normal input, combat, animation and patrol clocks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs'),{inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {chromium,env}=environment();
Object.assign(process.env,env);
const task=process.argv[2];
assert.ok(['D24R69','D24R71','trial'].includes(task));
assert.deepEqual(inputPolicy,{headless:true,input:'playwright',pointerLock:'virtual-v1'});
const root=path.resolve(__dirname,'../..'),base=path.join(root,task==='trial'?'.m9-work/r71-motion':task);
const file=path.join(base,'dist/river.html'),hash=fileSha(file);
assert.equal(hash,JSON.parse(fs.readFileSync(path.join(base,'build.json'))).hash);
const id='R71-'+hash.slice(0,8)+'-motion-'+Date.now(),dir=path.join(root,'Quality/evidence',id);
fs.mkdirSync(dir);console.log(id);
const out={id,hash,driver:fileSha(__filename),inputPolicy,checks:[],errors:[],cases:{}};
function test(label,ok){out.checks.push({label,ok:!!ok})}
function fixture(){
 const q=x=>+x.toFixed(5);
 const unit=id=>sx.units.find(e=>e.id===id);
 const get=e=>dutyActorsSX.get(e.id);
 const visibleMesh=g=>{let found=false;g?.traverseVisible(m=>{if(m.isMesh)found=true});return found};
 let subject,rows;
 // The old (78,18) fixture now has two trees across its view. Retain it
 // as a cover control and measure the same ranges on level ground and on
 // the hillside. A raised boot on the uphill side isn't necessarily airborne.
 window.startGuardTest=(id,x=81)=>{
  const d=freshSX(),p=d.player,support=id==='man';
  subject=d.units.find(e=>e.id===id);rows=[];
  const z=x===78?18:15;
  Object.assign(p,{x,z,yaw:PI,view:PI,pitch:.37,stance:support?0:2,prone:support?0:1,crouch:0});
  Object.assign(subject,{x,z:z-(support?11:27),yaw:0});
  if([p,subject].some(e=>blockSX(e.x,e.z,2,.57)))throw Error('Blocked start');
  motionObserverSX=dt=>{
   const e=subject,a=get(e),r=a.rifle;
   const dir=V(0,0,1).applyQuaternion(r.quaternion);
   const stock=V(0,-.047,-.324).applyQuaternion(r.quaternion).add(r.position);
   const socket=V(-.346,.565,.106).applyQuaternion(a.body.quaternion).add(a.body.position);
   const head=a.head.getWorldPosition(V()),roll=new T.Euler().setFromQuaternion(a.head.getWorldQuaternion(new T.Quaternion()),'YXZ').z;
   const grip=a.arms.map(({s,paw})=>(s<0?V(-.026,-.058,0):V(.045,-.065,.363)).applyQuaternion(r.quaternion).add(r.position).distanceTo(paw.position));
   const boots=a.arms.map(({bootSX:shoe})=>{
    const gaps=[];
    for(const x of [-.115,.115])for(const z of [-.135,.25]){
     const pt=shoe.localToWorld(V(x,.016,z));
     gaps.push(q(pt.y-riverFloor24(e)(pt.x,pt.z)))
    }
    return [q(shoe.position.y),...shoe.getWorldPosition(V()).toArray().map(q),Math.min(...gaps),Math.max(...gaps)]
   });
   rows.push({tick:d.tick,t:q(d.sec),mode:e.mode,speed:e.speed,yaw:q(a.root.rotation.y),range:q(gapSX(e,p)),
    gun:a.root.visible&&visibleMesh(r),direction:dir.toArray().map(q),error:q(Math.max(...grip)),boots,
    stock:q(stock.distanceTo(socket)),headX:q(head.x-a.root.position.x),roll:q(roll),shoulderRoll:q(a.body.rotation.z),shot:e.shots||0})
  };
  beginSX(d);return {range:gapSX(subject,p),x,z,obstruction:traceSX(eyeSX(subject),targetSX(p)).id}
 };
 window.stopGuardTest=()=>({rows,ammo:sx.player.ammo,events:sxLog.filter(e=>['hear','confirm','notice','shot'].includes(e.type))});
 // The legacy walk assumes the original solo guard starts a fixed loop at
 // second nine. Keep it separate from the new shared post, and check an
 // actual uninterrupted 3 s stride at the same thresholds on both rosters.
 window.strideTest=hz=>{
  motionObserverSX=null;
  beginSX(freshSX());
  const patrol=sx.column71?'officer7':'guard',e=unit(patrol),a=get(e);
  const from=sx.column71?15:10,points=[],changes=[];
  let before,peak=0,prevPose;
  for(let n=1;n<=hz*(from+3);n++){
   const step=Math.floor(n*30/hz);
   while(sx.tick<step&&!sxPage&&!sxHold)stepSX();
   sxAcc=(n*30/hz-step)*SX_STEP;
   prepareMotionSX(1/hz);drawDutySX(sx,1/hz);
   const guard=get(sx.units[0]);
   if(n/hz>=9&&n/hz<=14){
    const u=sx.units[0],r=guard.root.position;
    const v=before?q(Math.hypot(r.x-before.x,r.z-before.z)*hz):0;
    if(prevPose!==u.job||v>peak+.05)changes.push([n/hz,u.job,q(u.speed),v]);
    peak=Math.max(peak,v);prevPose=u.job;before=r.clone()
   }
   if(n<from*hz)continue;
   const r=a.root.position,h=a.head.getWorldPosition(V()),b=a.arms.map(arm=>arm.bootSX.getWorldPosition(V()));
   points.push({x:r.x,z:r.z,height:h.y-r.y,b,speed:e.speed,job:e.job})
  }
  const speeds=[],jerk=[],stance=[],lift=[];
  for(let i=1;i<points.length;i++){
   const p=points[i],prev=points[i-1];
   speeds.push(Math.hypot(p.x-prev.x,p.z-prev.z)*hz);
   if(i>=2)jerk.push((p.height-2*prev.height+points[i-2].height)**2);
   const slip=p.b.map((v,j)=>Math.hypot(v.x-prev.b[j].x,v.z-prev.b[j].z)*hz);
   stance.push(Math.min(...slip)<.16);
   lift.push(Math.max(...p.b.map((v,j)=>Math.abs(v.y-prev.b[j].y)*hz)))
  }
  const head=a.head.getWorldPosition(V());drawDutySX(sx,0);
  return {hz,from,patrol,samples:points.length,job:[...new Set(points.map(p=>p.job))],
   speed:points[0].speed,range:[q(Math.min(...speeds)),q(Math.max(...speeds))],
   headJitter:q(Math.sqrt(jerk.reduce((s,v)=>s+v,0)/jerk.length)),
   stance:q(stance.filter(Boolean).length/stance.length),lift:q(Math.max(...lift)),
   drift:q(head.distanceTo(a.head.getWorldPosition(V()))),handover:changes}
 };
 // A second fresh start, without moving the hero. Tick only the real simulation,
 // no preassigned poses. Check every guard's weapon during the first meal break.
 window.offDutyTest=()=>{
  motionObserverSX=null;
  beginSX(freshSX());
  const seen={},bad=[],held={},slung={},prev={},motion={},wobble=[];let ticks=0;
  for(;ticks<2400;ticks++){
   const t=sx.tick;stepSX();if(t===sx.tick)break;
   drawDutySX(sx,SX_STEP);
   for(const e of sx.units){
    if(!presentDutySX(e)||e.role==='patient')continue;
    const actor=get(e),last=prev[e.id],yaw=actor.root.rotation.y;
    const turn=last?vAngle(yaw-last.yaw):0;
    const stats=motion[e.id]??={ticks:0,peakTurn:0,peakStep:0,peakWrist:0};
    stats.ticks++;
    if(last&&last.tick+1===sx.tick){
     stats.peakTurn=Math.max(q(Math.abs(turn)),stats.peakTurn);
     stats.peakStep=Math.max(q(actor.root.position.distanceTo(last.pos)),stats.peakStep);
     stats.peakWrist=Math.max(stats.peakWrist,...actor.arms.map((arm,i)=>q(arm.paw.position.distanceTo(last.hands[i]))));
     // A single correction after a turn is normal. Flag a left-right-left
     // or right-left-right reversal over three successive simulation ticks.
     if(wobble.length<12&&turn*last.turn<0&&last.turn*last.before<0&&
        Math.min(Math.abs(turn),Math.abs(last.turn),Math.abs(last.before))>.035)
      wobble.push([sx.tick,e.id,e.job,q(last.before),q(last.turn),q(turn)])
    }
    prev[e.id]={yaw,tick:sx.tick,turn,before:last?.turn||0,pos:actor.root.position.clone(),hands:actor.arms.map(arm=>arm.paw.position.clone())};
    if(e.role!=='guard'||!presentDutySX(e))continue;
    const a=get(e),hand=visibleMesh(a.rifle),back=visibleMesh(a.sling71);
    const off=e.mode==='duty'&&['eat7','rest7','dice7','hammer','tie','bear'].includes(e.pose);
    const key=e.id+'-'+e.pose;
    if((!a.root.visible||back===hand||hand===off||back!==off)&&bad.length<10)
     bad.push([sx.tick,key,hand,back]);
    const fields=off?slung:held;fields[e.id]=(fields[e.id]||0)+1;
    if(off&&!seen[e.pose])seen[e.pose]={id:e.id,tick:sx.tick};
   }
   if(seen.dice7&&sx.tick===seen.dice7.tick+30){
    subject=unit(seen.dice7.id);window.slingFrame=window.photoGuardTest(Math.PI/2+.24)
   }
  }
  return {ticks,seen,bad,held,slung,motion,wobble}
 };
 window.photoGuardTest=angle=>{
  const a=get(subject),at=a.root.position.clone(),cam=new T.PerspectiveCamera(38,canvas.width/canvas.height,camera.near,camera.far);
  cam.position.copy(at).add(V(5.65*sin(angle),1.5,5.65*cos(angle)));
  cam.lookAt(at.add(V(0,1.39,0)));
  // The normal page uses a transparent canvas on top of a CSS sky.
  const sky=scene.background;
  try{
   if(!sky)scene.background=new T.Color(0xafddf5);
   renderer.render(scene,cam);
   return canvas.toDataURL('image/jpeg',.9).split(',')[1]
  }finally{scene.background=sky;renderer.render(scene,camera)}
 }
}
const seam='/* SX QA SEAM */',page=fs.readFileSync(file,'utf8');assert.equal(page.split(seam).length,2);
const body=page.replace(seam,()=> '('+fixture.toString()+')()');
function judge(id,data){
 const {rows,events,range,ammo}=data;
 test(id+' heard the shot and confirmed the rabbit',ammo===3&&events.some(e=>e.type==='hear'&&e.detail?.who===id)&&events.some(e=>e.type==='confirm'&&e.detail===id));
 const min=arr=>Math.min(...arr),max=arr=>Math.max(...arr),span=arr=>max(arr)-min(arr);
 if(id==='man'){
  const closure=range-min(rows.map(r=>r.range)),retreat=rows.at(-1).range-range;
  data.metrics={closure,retreat};
  test('porter reports and retreats, never pursues or fires',closure<=.33&&retreat>=1&&rows.every(r=>!r.gun&&!r.shot));
  console.log(id,data.metrics);return
 }
 const trail=rows.filter(r=>r.mode==='search'&&r.speed>2.6);
 const walking=trail.filter(r=>r.tick>=trail[0]?.tick+10);
 const contact=rows.filter(r=>r.mode==='contact'),aim=contact.filter(r=>r.tick>=contact[0]?.tick+12);
 const z=data.metrics={
  samples:walking.length,aim:aim.length,shots:rows.at(-1).shot,
  peakGripError:max(rows.map(r=>r.error)),
  shoulderStockError:max(aim.map(r=>r.stock)),
  searchMinGunX:min(walking.map(r=>r.direction[0])),
  aimMaxError:max(aim.map(r=>Math.acos(Math.min(1,Math.max(-1,r.direction[2]))))),
  dualAirFraction:walking.filter(r=>r.boots.every(b=>b[0]>.02)).length/Math.max(walking.length,1),
  headLateralRange:span(walking.map(r=>r.headX)),
  shoulderRollRange:span(walking.map(r=>r.shoulderRoll)),
  headRollRange:span(walking.map(r=>r.roll)),
  lift:[0,1].map(i=>max(walking.map(r=>r.boots[i][0]))),
  plants:[0,1].map(i=>walking.filter((r,j)=>{
   const b=r.boots[i],k=walking[j-1]?.boots[i];
   return k&&b[0]<.02&&k[0]<.02&&Math.hypot(b[1]-k[1],b[3]-k[3])<.0045
  }).length),
  alternation:walking.map(r=>r.boots[0][0]>.08?'L':r.boots[1][0]>.08?'R':'').join('').replace(/(.)\1+/g,'$1')
 };
 console.log(id,z);
 test('guard searches and fires',walking.length>=80&&aim.length>20&&z.shots>0);
 test('guard carries a visible rifle throughout the alert',rows.every(r=>r.gun));
 test('both wrists within 5 mm',z.peakGripError<=.005);
 test('readable cross-body low ready',z.searchMinGunX>=.68);
 test('settled aim within .16 radians',aim.length>0&&z.aimMaxError<.16);
 test('butt stays within 6 cm of the shoulder during aim and recoil',aim.length>0&&z.shoulderStockError<.06);
 test('footfall alternation, rise and level stance',min(z.lift)>.08&&min(z.plants)>=5&&z.alternation.length>=5);
 test('no sustained floating at 2.72 m/s',z.dualAirFraction<.05);
 test('stable head and shoulders in a straight approach',z.headLateralRange<.045&&z.headRollRange<.045&&z.shoulderRollRange<.08)
}
async function main(){
 let b;
 try{
  b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  const ctx=await b.newContext({viewport:{width:768,height:432},deviceScaleFactor:1,serviceWorkers:'block'}),p=await ctx.newPage();
  const url='https://animwar.invalid/river.html',wait=n=>p.clock.runFor(n);
  p.on('pageerror',e=>out.errors.push(e.message));
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body}):r.abort());
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await p.goto(url);await wait(128);
  const button=await p.locator('[data-page=new]').first().boundingBox();
  await p.mouse.click(button.x+button.width/2,button.y+button.height/2);await wait(240);
  const photo=async(name,angle)=>fs.writeFileSync(path.join(dir,name+'.jpg'),Buffer.from(await p.evaluate(a=>photoGuardTest(a),angle),'base64'));
  for(const id of ['man','guard']){
   const start=await p.evaluate(id=>startGuardTest(id),id);
   test(id+' starts in a clear lane',!start.obstruction);
   await p.keyboard.press('Space');
   let elapsed=0;
   for(const time of id==='guard'?[192,1024,1280,1792,2304,3456,4224,5184,6144]:[1024,3072,3968]){
    await wait(time-elapsed);elapsed=time;
    if(id==='guard'&&time===2304)await p.keyboard.press('z');
    await photo(id+'-'+time,time===1792||time===4224?1.48:-.09)
   }
   const data=out.cases[id]={...start,...await p.evaluate(()=>stopGuardTest())};
   judge(id,data)
  }
  const control=out.cover=await p.evaluate(()=>startGuardTest('guard',78));
  await p.keyboard.press('Space');await wait(2304);await p.keyboard.press('z');await wait(3840);
  control.events=await p.evaluate(()=>stopGuardTest().events);
  const shot=control.events.some(e=>e.type==='shot'&&e.detail.who==='guard');
  test('same shot in former lane respects cover',control.events.some(e=>e.type==='hear')&&(control.obstruction==='trunk'?!shot:!control.obstruction&&shot));
  out.slope=await p.evaluate(()=>startGuardTest('guard',66));
  await p.keyboard.press('Space');await wait(2304);
  const slope=await p.evaluate(()=>stopGuardTest().rows.filter(r=>r.mode==='search'&&r.speed>2.6&&r.tick>=30));
  out.slope.frames=slope.length;
  out.slope.plants=[0,1].map(i=>slope.filter((r,j)=>{
   const a=r.boots[i],b=slope[j-1]?.boots[i];
   return b&&a[4]>=-.001&&a[5]<.023&&Math.hypot(a[1]-b[1],a[3]-b[3])<.0045
  }).length);
  test('both feet plant on the inclined lane',slope.length>55&&Math.min(...out.slope.plants)>5);
  out.rest=await p.evaluate(()=>offDutyTest());
  console.log(out.rest);
  test('uninterrupted guard weapon, including off-duty sling',out.rest.bad.length===0&&['eat7','rest7','dice7'].every(k=>out.rest.seen[k])&&Object.keys(out.rest.held).length>=2);
  test('80 seconds of full-roster movement without rapid yaw reversals',out.rest.ticks===2400&&out.rest.wobble.length===0);
  if(out.rest.seen.dice7)fs.writeFileSync(path.join(dir,'sling.jpg'),Buffer.from(await p.evaluate(()=>window.slingFrame),'base64'));
  out.stride=[];
  for(const hz of [30,60,120]){
   const s=await p.evaluate(hz=>strideTest(hz),hz);out.stride.push(s);console.log(s);
   test('patrol velocity and cadence '+hz,s.speed>1.4&&s.range[0]>s.speed-.07&&s.range[1]<s.speed+.07&&s.stance>.74&&s.lift<2.9);
   test('patrol head jitter and paused redraw '+hz,s.headJitter<.009*(30/hz)**1.6&&s.drift<1e-6)
  }
  await ctx.close()
 }catch(e){out.errors.push(e.stack)}
 finally{if(b)await b.close()}
 test('source unchanged',fileSha(file)===hash);
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(out,null,2));
 const bad=out.checks.filter(c=>!c.ok);console.log(id,bad,out.errors);
 if(bad.length||out.errors.length)process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=2})
