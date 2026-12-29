'use strict';
// node Quality/qa/wheel-review.cjs wheel-<new-label>
// AW12 geometry diagnostic. A forced departure exercises the relay route only.
// Alternative hub poses are calculated on vectors, never applied to the game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {requireSpace,withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {sha,fileSha,put,slug}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const label=slug(process.argv[2]),out=path.join(root,'Quality/evidence',label);
assert.match(label,/^wheel-/);assert.ok(!fs.existsSync(out));
const entry=path.join(root,'Quality/evidence/QY-build/dist/river.html');
const digest='56cac59e11761fd428f5c9e5d38ade22ad8744824e0cec2a349b9e187aaf8864';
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
   return wheels.map(w=>{
    const h=f.hubs[w.userData.axle24-1].p;
    const c=cos(f.roll),s=sin(f.roll);
    let wide=-Infinity,tilted=-Infinity;
    for(let j=-4;j<=4;j++)for(const v of [-.2,0,.2]){
     const q=j*.125,d=Math.sqrt(.75*.75-q*q);
     wide=Math.max(wide,heightSX(h.x+q,h.z+v)+d);
     tilted=Math.max(tilted,heightSX(h.x+q,h.z+c*v-s*d)+s*v+c*d);
    }
    const modes=[h.y,wide,tilted].map(y=>({lift:rnd(y-h.y),gap:Infinity,top:-Infinity}));
    let vertices=0,inBounds=0;
    w.traverseVisible(m=>{
     if(!m.isMesh||m.material===outline||m.material===contourMat)return;
     const p=m.geometry.attributes.position;
     for(let i=0;i<p.count;i++){
      const a=V().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
      const y=a.y-h.y,z=a.z-h.z;
      vertices++;
      if(Number.isFinite(floor(a.x,a.z)))inBounds++;
      for(const [k,b] of modes.entries()){
       const yy=k===2?tilted+c*y-s*z:k===1?wide+y:a.y;
       const zz=k===2?h.z+s*y+c*z:a.z,ground=floor(a.x,zz);
       if(Number.isFinite(ground))b.gap=Math.min(b.gap,yy-ground);
       b.top=Math.max(b.top,(a.x-f.x)*f.j.x+(yy-f.y)*f.j.y+(zz-f.z)*f.j.z);
      }
     }
    });
    return {vertices,inBounds,modes:modes.map(b=>({lift:b.lift,gap:rnd(b.gap),top:rnd(b.top)}))};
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
   assert.deepEqual(data.rows[0].wheels.map(w=>w.modes[0].gap),[-.088301,-.087151,-.096993,-.095797]);
   const summary=['original','width','roll'].map((name,i)=>{
    const a=data.rows.flatMap(r=>r.wheels.filter(w=>w.inBounds===w.vertices).map(w=>w.modes[i]));
    const gaps=a.map(b=>b.gap).filter(Number.isFinite);
    return {name,count:gaps.length,min:Math.min(...gaps),max:Math.max(...gaps),
     maxTop:Math.max(...a.map(b=>b.top)),initial:data.rows[0].wheels.map(w=>w.modes[i])};
   });
   requireSpace(home);fs.mkdirSync(out);
   put(path.join(out,'wheel.json'),{sha256:digest,driver:fileSha(__filename),instrumented:sha(html),browser:browser.version(),
    diagnostic:'Forced pass24 departure. Vector-only alternatives. Metres. top = maximum chassis-local wheel vertex Y.',summary,...data,errors});
   console.log(data.rows.length,data.terrainXmax,JSON.stringify(summary));
  }finally{await ctx.close()}
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
