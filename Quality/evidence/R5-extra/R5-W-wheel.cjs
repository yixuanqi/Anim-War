'use strict';
// node Quality/qa/wheel-candidate.cjs wheel-<new-label>
// AW12 geometry diagnostic. A forced departure exercises the relay route only.
// Check unmodified candidate poses, hub and collision centres, and chassis clearance.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../../GameChecker/core/run.cjs');
const {requireSpace,withWorkspace}=require('../../../GameChecker/core/storage.cjs');
const {sha,fileSha,put,slug}=require('../../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../../..'),home=path.join(root,'GameChecker');
const label=slug(process.argv[2]),out=path.join(root,'Quality/evidence',label);
assert.equal(label,'R5-W-wheel');assert.ok(!fs.existsSync(out));
const entry=path.join(root,'Quality/evidence/Q0-wolf/river.html');
const digest='ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf';
assert.equal(fileSha(entry),digest);
function mount(){
 window.probeWheels=()=>{
  sxMute=true;beginSX(freshSX());
  const r=sx.haul.relay,car=dutyPropsSX.relay;
  const wheels=car.children.filter(m=>m.userData.axle24);
  const g=terrainMeshSX,rows=[];
  // Barycentric interpolation of the indexed terrain plane. Outside the
  // terrain bounds only logical heights exist, so omit those vertices.
  function floor(x,z){
   const u=(x-g.x)*g.ix,v=(z-g.z)*g.iz,i=Math.floor(u),j=Math.floor(v);
   if(i<0||j<0||i>=g.n||j>=g.m)return Infinity;
   const w=g.n+1,k=j*w+i;
   const a=(x-g.b.getX(k))/(g.b.getX(k+1)-g.b.getX(k));
   const b=(z-g.b.getZ(k))/(g.b.getZ(k+w)-g.b.getZ(k));
   return a+b<=1?g.b.getY(k)*(1-a-b)+g.b.getY(k+1)*a+g.b.getY(k+w)*b:
    g.b.getY(k+w+1)*(a+b-1)+g.b.getY(k+1)*(1-b)+g.b.getY(k+w)*(1-a);
  }
  const rnd=n=>Number.isFinite(n)?+n.toFixed(6):null;
  function sample(){
   if(r.yaw||r.steer24||r.z!==-79)throw Error('Expected straight path');
   convoyPose24(car,r);car.updateMatrixWorld(true);
   const f=convoyFrame24(r);
   const mark=transientSX.length;
   convoyBoxes24(r,'relay-');
   const boxes=transientSX.splice(mark).filter(b=>b.id==='relay-wheel');
   if(boxes.length!==4)throw Error('Expected four collision boxes');
   const toLocal=car.matrixWorld.clone().invert();
   return wheels.map(w=>{
    const index=w.userData.axle24-1,h=f.hubs[index].p,box=boxes[index];
    const axleError=w.getWorldPosition(V()).distanceTo(h),boxError=h.distanceTo(V(box.x,box.y,box.z));
    let vertices=0,inBounds=0,gap=Infinity,top=-Infinity,logicalGap=Infinity;
    w.traverseVisible(m=>{
     if(!m.isMesh||m.material===outline||m.material===contourMat)return;
     const p=m.geometry.attributes.position;
     for(let i=0;i<p.count;i++){
      const a=V().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
      const ground=floor(a.x,a.z);
      vertices++;
      if(Number.isFinite(ground)){
       inBounds++;
       gap=Math.min(gap,a.y-ground);
      }
      logicalGap=Math.min(logicalGap,a.y-heightSX(a.x,a.z));
      top=Math.max(top,a.applyMatrix4(toLocal).y);
     }
    });
    return {vertices,inBounds,gap:rnd(gap),top:rnd(top),logicalGap:rnd(logicalGap),axleError,boxError};
   });
  }
  for(let i=0;i<500&&r.phase!=='gone';i++){
   rows.push({i,x:rnd(r.x),wheels:sample()});
   r.phase='depart';relayStep24(sx,SX_STEP);
  }
  return {phase:r.phase,rows,terrainXmax:g.x+g.n/g.ix};
 };
}
const {env,chromium}=environment();
requireSpace(home);
withWorkspace(home,path.join(root,'.m9-work'),async work=>{
 const local=path.join(work,'river.html');fs.copyFileSync(entry,local,fs.constants.COPYFILE_EXCL);
 const source=fs.readFileSync(local,'utf8'),seam='/* SX QA SEAM */';
 assert.equal(sha(source),digest);assert.equal(source.split(seam).length,2);
 const html=source.replace(seam,()=>';('+mount.toString()+')();');
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block'}),errors=[],url='http://play.invalid/index.html';
  try{
   await ctx.route('**/*',r=>{
    if(r.request().isNavigationRequest()&&r.request().url()===url)return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
    errors.push(r.request().url());return r.abort();
   });
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});await page.goto(url);
   assert.ok(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length));
   const data=await page.evaluate(()=>window.probeWheels());
   assert.deepEqual(errors,[]);assert.equal(data.phase,'gone');assert.ok(data.rows.length>350);
   assert.ok(data.rows.every(r=>r.wheels.length===4&&r.wheels.every(w=>w.vertices===652)));
   const all=data.rows.flatMap(r=>r.wheels);
   const full=all.filter(w=>w.inBounds===w.vertices);
   const summary={
    full:full.length,partial:all.filter(w=>w.inBounds&&w.inBounds<w.vertices).length,
    outside:all.filter(w=>!w.inBounds).length,
    min:Math.min(...full.map(w=>w.gap)),max:Math.max(...full.map(w=>w.gap)),
    minLogical:Math.min(...all.map(w=>w.logicalGap)),maxLogical:Math.max(...all.map(w=>w.logicalGap)),
    maxTop:Math.max(...all.map(w=>w.top)),maxAxleError:Math.max(...all.map(w=>w.axleError)),
    maxBoxError:Math.max(...all.map(w=>w.boxError)),initial:data.rows[0].wheels.map(w=>w.gap)
   };
   const checks={
    samples:data.rows.length===387&&full.length===1468,
    ground:summary.min>-.012&&summary.max<.012,
    logical:summary.minLogical>-.012&&summary.maxLogical<.012,
    clearance:summary.maxTop<1.485,
    centres:summary.maxAxleError<.001&&summary.maxBoxError<.001
   };
   requireSpace(home);fs.mkdirSync(out);
   put(path.join(out,'wheel.json'),{sha256:digest,driver:fileSha(__filename),instrumented:sha(html),browser:browser.version(),
    diagnostic:'Forced pass24 departure. Actual meshes. Metres. Ground range uses only fully on-map tyres. top = maximum chassis-local wheel vertex Y.',checks,summary,...data,errors});
   console.log(data.rows.length,data.terrainXmax,JSON.stringify(summary),checks);
   if(!Object.values(checks).every(Boolean))process.exitCode=1;
  }finally{await ctx.close()}
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
