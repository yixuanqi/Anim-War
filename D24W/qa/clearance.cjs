// node clearance.cjs <river.html> <out.json> [ticks=1800]
// Replay an untouched new game at 30 Hz with two 60 Hz poses per tick.
// No camera/GPU or player saves. The only injected code is the QA probe.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const [file,out,n='1800']=process.argv.slice(2),ticks=Number(n);
if(!file||!out||!Number.isSafeInteger(ticks)||ticks<1||!out.endsWith('.json'))
 throw Error('node clearance.cjs <river.html> <out.json> [positive ticks]');
const source=fs.readFileSync(file,'utf8'), seam='/* SX QA SEAM */';
if(source.split(seam).length!==2)throw Error('expected one QA seam');
function clearance(limit){
 const walls=solidsSX.filter(w=>w.id==='wall'||w.id==='sill');
 const hits={},observed={},nearPairs={},meshCache=new WeakMap(),v=V(),failures=[];
 const patient={};
 // Use all distinct solid mesh vertices, excluding expanded ink silhouettes.
 function vertices(m){
  let points=meshCache.get(m.geometry);
  if(points)return points;
  const attr=m.geometry.attributes.position,seen=new Set();points=[];
  for(let i=0;i<attr.count;i++){
   const p=V().fromBufferAttribute(attr,i),key=p.toArray().join(',');
   if(!seen.has(key)){seen.add(key);points.push(p)}
  }
  meshCache.set(m.geometry,points);return points
 }
 function scan(node,visit){
  node.traverseVisible(m=>{
   if(m.isMesh&&m.material!==outline)for(const p of vertices(m))
    visit(v.copy(p).applyMatrix4(m.matrixWorld),m.parent.name)
  })
 }
 function asleep(a,frame){
  // The ground pad and the moving stretcher have different support heights.
  if(sx.door.onBoard)return;
  for(const [part,node] of [['tail',a.body.getObjectByName('tail')],['head',a.head]]){
   if(!node?.visible)continue;
   let lo=Infinity,point;
   scan(node,p=>{
    const dy=p.y-heightSX(p.x,p.z);
    if(dy<lo){lo=dy;point=p.toArray()}
   });
   if(!Number.isFinite(lo))continue;
   const s=patient[part]??={minGround:Infinity,belowGroundFrames:0};
   if(lo<s.minGround)Object.assign(s,{minGround:lo,point,frame,tick:sx.tick});
   if(lo<0)s.belowGroundFrames++
  }
 }
 function testActor(e,a,center,frame){
  // Include the weapon and carried objects as well as the helmet.
  const nearby=walls.filter(b=>b.l<center.x+1.65&&b.r>center.x-1.65&&b.f<center.z+1.65&&
   b.k>center.z-1.65&&b.b<center.y+1&&b.t>center.y-2.5);
  if(!nearby.length)return;
  scan(a.root,(p,mesh)=>{
   for(const b of nearby){
    const amount=Math.min(p.x-b.l,b.r-p.x,p.y-b.b,b.t-p.y,p.z-b.f,b.k-p.z);
    if(amount<=1e-6)continue;
    const h=hits[e.id]??={firstTick:sx.tick,firstFrame:frame,frames:0,maxDepth:0};
    if(h.lastFrame!==frame){h.frames++;h.lastFrame=frame}
    if(amount>h.maxDepth)Object.assign(h,{maxDepth:amount,tick:sx.tick,frame,mesh,
     vertex:p.toArray(),head:center.toArray(),root:a.root.position.toArray(),wall:b})
   }
  })
 }
 renderer.render=()=>{};sxMute=true;
 beginSX(freshSX());
 let frame=0;
 while(sx.tick<limit&&!sxPage&&!sxHold){
  stepSX();
  for(let sub=0;sub<2;sub++){
   frame++;sxAcc=sub/60;prepareMotionSX(1/60);drawDutySX(sx,1/60);
   const others=[];
   for(const e of sx.units){
    const a=dutyActorsSX.get(e.id);
    if(!a?.root.visible||e.riding||e.gone)continue;
    a.root.updateWorldMatrix(true,true);
    const center=a.head.getWorldPosition(V());
    observed[e.id]=(observed[e.id]||0)+1;
    if(e.id==='patient')asleep(a,frame);
    testActor(e,a,center,frame);
    // A proximity diagnostic only. Helmet centres are not solid spheres.
    for(const other of others){
     const gap=center.distanceTo(other.center),key=other.id+'/'+e.id;
     if(gap<1.35&&(!nearPairs[key]||nearPairs[key].gap>gap))
      nearPairs[key]={gap,tick:sx.tick,frame}
    }
    others.push({id:e.id,center})
   }
  }
 }
 if(sx.tick!==limit||frame!==2*limit)failures.push('incomplete-replay');
 if(!walls.length||['check24','west24','clerk','patient'].some(k=>!observed[k]))
  failures.push('missing-scene');
 for(const id of Object.keys(hits))failures.push('wall/'+id);
 if(!patient.tail||!patient.head||patient.tail.belowGroundFrames||patient.head.belowGroundFrames)failures.push('cot');
 // The two porters meet at the tailgate in the first minute.
 if(limit>=600&&nearPairs['man/oak']?.gap<1.22)failures.push('porter-pass');
 return {ticks:sx.tick,frames:frame,wallCount:walls.length,observed,hits,patient,nearPairs,failures}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:720}}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date(2026,11,28,1)});
  await p.clock.pauseAt(new Date(2026,11,28,1,1));
  const body=source.replace(seam,()=> 'window.runClearance='+clearance+';');
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body}));
  await p.goto('http://isolated.local/');
  const result=await p.evaluate(t=>window.runClearance(t),ticks);
  const data={sha256:crypto.createHash('sha256').update(source).digest('hex'),chrome:browser.version(),errors,...result};
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,JSON.stringify(data,null,2)+'\n');
  console.log(out,result.frames,result.failures,errors);
  if(errors.length||result.failures.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
