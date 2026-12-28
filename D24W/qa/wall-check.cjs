// Run against either single page. Inspect the baked geometry, not the build parameters.
// node wall-check.cjs <river.html> <results.json> [baseline.json]
// Optional WALL_SHOTS=<fresh directory> captures matched diagnostic camera views.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const [file,out,previous]=process.argv.slice(2);
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
function wallView({eye,target,fov}){
 document.querySelector('#sx').style.display='none';
 camera.position.set(...eye);camera.lookAt(...target);camera.fov=fov;camera.updateProjectionMatrix();
 sun.target.position.set(...target);sun.position.set(target[0]-23,36,target[2]+18);
 renderer.render(scene,camera)
}
function audit(){
 const round=x=>+x.toFixed(5), fail=[], measured=[], shapes=[];
 // A merged opaque mesh retains the index range of each source primitive.
 for(const mesh of world.children){
  if(!mesh.userData.parts353)continue;
  const {attributes:{position:p},index}=mesh.geometry;
  for(const {start,count} of mesh.userData.parts353){
   if(count!==36&&count!==144)continue;
   const box=new T.Box3(),v=V();
   for(let i=start;i<start+count;i++)box.expandByPoint(v.fromBufferAttribute(p,index.getX(i)));
   shapes.push({l:box.min.x,r:box.max.x,b:box.min.y,t:box.max.y,f:box.min.z,k:box.max.z})
  }
 }
 const {n,x:x0,z:z0,ix,iz,b:pos}=terrainMeshSX;
 // Interpolate the actual rendered triangle independently from the walkable surface.
 function floor(x,z){
  const u=(x-x0)*ix,v=(z-z0)*iz,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  const w=n+1,k=j*w+i;
  return a+b<=1?pos.getY(k)*(1-a-b)+pos.getY(k+1)*a+pos.getY(k+w)*b:
    pos.getY(k+w+1)*(a+b-1)+pos.getY(k+1)*(1-b)+pos.getY(k+w)*(1-a)
 }
 const close=(a,b)=>Math.abs(a-b)<.001;
 const probes=solidsSX.filter(s=>s.id==='stone'&&s.k-s.f<7&&(s.k<=-60||s.f<=-18||Math.abs(s.x)>38)
   ||s.id==='wall'&&(s.x===-39&&s.z===-65.9||s.x===76&&s.z===-29.6)
   ||s.id==='crate'&&s.z<-18);
 const structure=solidsSX.map(s=>({...s}));
 for(const s of probes){
  const name=s.x+','+s.z,deck=band24(s.z);
  const well=s.x===76&&s.z===-64,stone=!well&&s.id==='stone';
  const blocks=shapes.filter(a=>close(a.f,s.f+(well?.04:0))&&close(a.k,s.k-(well?.04:0))&&a.l>s.l-.001&&a.r<s.r+.001);
  const min=Math.min(...blocks.map(a=>a.b)),base=blocks.filter(a=>close(a.b,min));
  let worst=-Infinity,peak=-Infinity,samples=0,point,rayHoles=0,firstRay;
  for(const m of base){
   const edge=well?Array.from({length:12},(_,i)=>[s.x+1.56*sin(i*PI/6),s.z+1.56*cos(i*PI/6)]):
     [[m.l,m.f],[m.r,m.f],[m.r,m.k],[m.l,m.k]];
   for(let j=0;j<edge.length;j++){
    const [x1,z1]=edge[j],[x2,z2]=edge[(j+1)%edge.length];
    const steps=Math.ceil(Math.hypot(x2-x1,z2-z1)/.04);
    for(let i=0;i<=steps;i++){
     const x=mix(x1,x2,i/steps),z=mix(z1,z2,i/steps);
     const y=deck?0:floor(x,z),gap=m.b-y;
     if(gap>worst){worst=gap;point=[x,z].map(round)}
     peak=Math.max(peak,y-s.t);samples++
    }
   }
  }
  const coverage=base.reduce((w,a)=>w+a.r-a.l+(stone?.018:0),0);
  if(!samples||!close(coverage,s.r-s.l-(well?.08:0)))fail.push(name+'/missing-base');
  if(worst>(stone?.003:.01))fail.push(name+'/floating');
  if(peak>0)fail.push(name+'/buried-top');
  const top=Math.max(...blocks.map(m=>m.t));
  if(!close(top,s.t-(stone?.0065:well?.085:0)))fail.push(name+'/cover-height');
  if(!close((s.t+s.b)/2,s.y)||Math.abs(min-s.b)>(well?.056:.005))fail.push(name+'/skewed-base');
  // Cast local rays through both axes. Test only this box, so an adjacent
  // prop cannot mask a missing collider. Include the standing surface.
  for(const cross of [true,false]){
   const a=cross?s.l:s.f,b=cross?s.r:s.k,c=cross?s.f:s.l,d=cross?s.k:s.r;
   for(let u=a+.04;u<b;u+=.08){
    let y=deck?0:-Infinity;
    if(!deck)for(let i=0,n=Math.ceil((d-c+.04)/.04);i<=n;i++){
     const v=mix(c-.02,d+.02,i/n),x=cross?u:v,z=cross?v:u;
     y=Math.max(y,heightSX(x,z),floor(x,z))
    }
    function open(h){
     const p=v=>cross?V(u,h,v):V(v,h,u);
     return traceSX(p(c-.02),p(d+.02),0,[[s]]).f===1
    }
    if(open(y+.025)&&y+.025<s.t){
     rayHoles++;firstRay??=[cross?'z':'x',round(u),round(y+.025)]
    }
    if(!open(s.t+.025))fail.push(name+'/blocked-above')
   }
  }
  if(rayHoles)fail.push(name+'/low-ray');
  measured.push({name,kind:well?'well':s.id,base:base.length,samples,gap:round(worst),where:point,above:round(-peak),
    top:round(top),bottom:round(s.b),rayHoles,firstRay});
  // Only the bottom (and hence the midpoint) of an undercut land box
  // may change. The top and the four horizontal bounds remain exact.
  if(!deck){
   const copy=structure[solidsSX.indexOf(s)];
   delete copy.y;delete copy.b
  }
 }
 if(measured.filter(a=>a.kind==='stone').length!==35||measured.length!==49)fail.push('wall-count');
 // The projecting windmill door threshold is a rotated visual on the tower.
 // Verify its original lip independently from the added stone base.
 const cs=cos(.872),sn=sin(.872),cx=-62+sn*3.785*1.16,cz=-4+cs*3.785*1.16;
 const centered=shapes.filter(m=>close((m.l+m.r)/2,cx)&&close((m.f+m.k)/2,cz));
 const lip=heightSX(-62,-4)+(.009-.295/2)*1.16,cap=centered.find(m=>close(m.b,lip));
 const support=centered.find(m=>close(m.t,lip));
 const threshold={supported:!!support,peakGap:-Infinity,samples:0};
 if(!cap||!close(cap.t,lip+.295*1.16))fail.push('mill/tread');
 if(!support||support.r-support.l<2.3||support.k-support.f<2.4)fail.push('mill/support');
 for(const side of [-1,1])for(let j=0;j<=64;j++){
  const a=1.16*1.12*(j/32-1),b=1.16*.41*side;
  const y=floor(cx+cs*a+sn*b,cz-sn*a+cs*b);
  threshold.peakGap=Math.max(threshold.peakGap,(support?.b??lip)-y);threshold.samples++
 }
 threshold.peakGap=round(threshold.peakGap);
 if(threshold.peakGap>.003)fail.push('mill/floating');
 if(threshold.peakGap<-.25)fail.push('mill/excess-depth');
 return {measured,threshold,fail,solids:JSON.stringify(structure)}
}
(async()=>{
 const source=fs.readFileSync(file,'utf8'),seam='/* SX QA SEAM */',errors=[];
 if(source.split(seam).length!==2)throw Error('missing unique QA seam');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace(seam,()=>`window.wallAudit=${audit};window.wallView=${wallView};`)}));
  await page.goto('http://isolated.local/');
  const {solids,measured,threshold,fail}=await page.evaluate(()=>window.wallAudit());
  const hash=sha(solids);
  if(previous){
   const old=JSON.parse(fs.readFileSync(previous,'utf8'));
   if(hash!==old.solids)fail.push('static-collision-changed');
   for(const row of measured){
    const baseline=old.measured.find(a=>a.name===row.name);
    if(!baseline||row.top!==baseline.top||row.bottom>baseline.bottom||
       row.bottom!==baseline.bottom&&baseline.gap<=.003)fail.push(row.name+'/unrelated-change')
   }
  }
  const report={sha256:sha(source),chrome:browser.version(),solids:hash,measured,threshold,fail,errors};
  if(process.env.WALL_SHOTS){
   const dir=process.env.WALL_SHOTS;fs.mkdirSync(dir,{recursive:true});
   report.shots=[];
   for(const [name,eye,target,fov] of [
    ['mill',[-24,1.38,-19],[-55,8.5,.5],17],
    ['tread',[-54.7,9.4,4.1],[-58.62,10.5,-1],36],
    ['lip',[-20.5,1,-18.8],[-13,1.7,-21],28],
    ['hut',[-34,1.35,-62.8],[-39,2.08,-65.9],41]
   ]){
    const view={eye,target,fov};await page.evaluate(data=>window.wallView(data),view);
    const image=await page.screenshot({path:path.join(dir,name+'.jpg'),quality:93});
    report.shots.push({name,...view,sha256:sha(image)})
   }
  }
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,JSON.stringify(report,null,1)+'\n');
  console.log(out,measured.length,measured.reduce((n,w)=>n+w.samples,0),fail,errors);
  if(fail.length||errors.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
