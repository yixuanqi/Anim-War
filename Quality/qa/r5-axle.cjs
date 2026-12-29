'use strict';
// Visual assembly probe. Never changes the scene, vehicle, clock rate or camera used for play.
// All mesh heights use the chassis local up axis. A positive separation places ALL
// non-wheel geometry above the entire modelled hub disk, even on a banked road.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,slug,sha,put}=require('../../GameChecker/core/model.cjs');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const root=path.dirname(home),out=path.join(root,'Quality/evidence',slug(process.argv[2]||'R5-axle'));
const tree=frozen(),driver=fileSha(__filename),url='http://axle.invalid/';
assert.equal(tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const pages={R:'D24R/dist/river.html',W:'Quality/evidence/Q0-wolf/river.html'};
function observe(capture){
 const snap={tick:sx.tick,time:timeSX(),phase:sx.truck.phase};
 if(!capture)return snap;
 const round=n=>+n.toFixed(6);
 const vehicles=[truckSX,dutyPropsSX.relay].map(node=>{
  if(!node.visible)throw Error('Vehicle is not drawn');
  const frame=node.matrixWorld.clone().invert();
  const wheels=node.children.filter(x=>x.userData.axle24);
  let bodyLow=Infinity,bodyCount=0;
  for(const part of node.children.filter(x=>!x.userData.axle24)){
   part.traverseVisible(m=>{
    if(!m.isMesh||m.material===outline||m.material===contourMat)return;
    const pos=m.geometry.attributes.position,M=frame.clone().multiply(m.matrixWorld);
    for(let n=0;n<pos.count;n++){
     const p=V().fromBufferAttribute(pos,n).applyMatrix4(M);
     bodyLow=Math.min(bodyLow,p.y);bodyCount++;
    }
   });
  }
  const samples=wheels.map(w=>{
   let lo=Infinity,hi=-Infinity,n=0;
   w.traverseVisible(m=>{
    if(!m.isMesh||m.material===outline||m.material===contourMat)return;
    const pos=m.geometry.attributes.position,M=frame.clone().multiply(m.matrixWorld);
    for(let k=0;k<pos.count;k++){
     const v=V().fromBufferAttribute(pos,k).applyMatrix4(M);
     lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);n++;
    }
   });
   // Hub cap radius .37, furthest outer hub detail .321 from wheel centre.
   // A sphere of radius hypot(.37,.321) contains the whole hub at every tilt.
   return {index:w.userData.axle24,vertices:n,hub:w.position.toArray().map(round),low:round(lo),top:round(hi),
    bodyAboveHubCentre:round(bodyLow-w.position.y),bodyAboveHubSphere:round(bodyLow-w.position.y-Math.hypot(.37,.321))};
  });
  return {name:node.name,bodyLow:round(bodyLow),bodyCount,samples};
 });
 // Secondary diagnostic camera for this capture only. Keep the player's camera intact.
 const node=dutyPropsSX.relay;
 const cam=new T.PerspectiveCamera(38,innerWidth/innerHeight,.1,180);
 const point=(x,y,z)=>V(x,y,z).applyMatrix4(node.matrixWorld);
 cam.position.copy(point(-10,1.24,1.45));cam.lookAt(point(-1,1.42,0));
 renderer.render(scene,cam);
 return {...snap,vehicles,image:renderer.domElement.toDataURL('image/png')};
}
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const {env,chromium}=environment(),cases=[],errors=[];
 const b=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  for(const [version,entry] of Object.entries(pages)){
   const ctx=await b.newContext({viewport:{width:1024,height:576},deviceScaleFactor:1,serviceWorkers:'block'});
   const source=fs.readFileSync(path.join(root,entry),'utf8'),mark='/* SX QA SEAM */';
   assert.equal(source.split(mark).length,2);
   const body=source.replace(mark,()=>';window.axleProbe='+observe.toString()+';');
   const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>r.request().url()===url&&r.request().isNavigationRequest()?r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
   await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
   await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
   await p.goto(url);assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
   await p.clock.runFor(192);await p.mouse.click(129,308);
   const rows=[];
   for(const key of ['new','b',...Array(14).fill('t')]){
    if(key!=='new')await p.keyboard.press(key);
    await p.clock.runFor(key==='new'?650:4600);
    const r=await p.evaluate(()=>window.axleProbe(false));rows.push({key,...r});
    if(r.phase==='well')break;
   }
   console.log(version,rows.map(r=>r.time+' '+r.phase));assert.equal(rows.at(-1).phase,'well');
   const {image,...snapshot}=await p.evaluate(()=>window.axleProbe(true));
   const file=version+'.png',bytes=Buffer.from(image.split(',')[1],'base64');
   assert.ok(bytes.length>12000);fs.writeFileSync(path.join(out,file),bytes,{flag:'wx'});
   for(const v of snapshot.vehicles){
    assert.ok(v.bodyCount&&v.samples.length===4&&v.samples.every(r=>r.vertices));
    console.log(v.name,v.bodyLow,v.samples.map(s=>s.bodyAboveHubSphere));
   }
   cases.push({version,sha256:sha(source),observed:sha(body),file,digest:sha(bytes),rows,...snapshot});
   await ctx.close();
  }
  assert.deepEqual(errors,[]);
  const checks=[{id:'axle/body-reaches-hubs',ok:cases[0].vehicles.every(v=>v.samples.every(w=>w.bodyAboveHubSphere<=0)),message:'非车轮网格至少应延伸到轮毂包围球的高度。正间隙证实缺少接到轮毂的结构。'}];
  put(path.join(out,'checks.json'),{sha256:cases[0].sha256,driver,tree,...inputPolicy,errors,cases,checks});
  if(!checks[0].ok)process.exitCode=1;
 }finally{await b.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
