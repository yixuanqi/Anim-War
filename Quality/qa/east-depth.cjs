'use strict';
// node Quality/qa/east-depth.cjs <new-label> <normal-chapter.html>
// Diagnostic reconstruction of B's eastern crossing, not an additional blind play.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {sha,fileSha,read,put,slug,evidencePath}=require('../../GameChecker/core/model.cjs');
const {parse}=require('../../GameChecker/core/play.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [label,entry]=process.argv.slice(2),out=path.join(root,'Quality/evidence',slug(label));
const dir=path.join(home,'reports/Q5-blind/B'),reference=path.join(dir,'result.json');
const ref=read(reference),source=fs.readFileSync(entry,'utf8'),seam='/* SX QA SEAM */';
assert.equal(source.split(seam).length,2);
assert.equal(ref.id,'B');assert.deepEqual(ref.errors,[]);assert.ok(ref.empty);
assert.ok(!fs.existsSync(out),'Use a new label');
const {env,chromium}=environment();
const url='http://play.invalid/index.html',phaseMs=4;
function mount(){
  sxMute=true;
  let ms=0,submit=false;
  const render=renderer.render.bind(renderer);
  renderer.render=(...args)=>{if(submit)render(...args)};
  const round=n=>+n.toFixed(6),vec=p=>p.toArray().map(round);
  const terrain=scene.children.find(m=>m.isMesh&&m.geometry.attributes.position===terrainMeshSX.b);
  if(!terrain)throw Error('No rendered ground');
  const ground=terrain.geometry,pos=ground.attributes.position;
  const down=V(0,-1,0);
  // Intersect the actual two indexed triangles below each visible vertex.
  function floor(x,z){
    const {n,x:x0,z:z0,ix,iz}=terrainMeshSX;
    const col=Math.floor((x-x0)*ix),row=Math.floor((z-z0)*iz);
    const ray=new T.Ray(V(x,30,z),down),at=i=>V().fromBufferAttribute(pos,ground.index.getX(i));
    for(const delta of [0,1,-1,n,-n,n+1,n-1,-n+1,-n-1]){
      for(const k of [0,3]){
        const i=6*(row*n+col+delta)+k,hit=ray.intersectTriangle(at(i),at(i+1),at(i+2),false,V());
        if(hit)return hit.y;
      }
    }
    throw Error('Missing terrain triangle');
  }
  function project(p){
    const q=p.clone().project(camera),c=p.clone().applyMatrix4(camera.matrixWorldInverse);
    return {world:vec(p),pixel:[round(innerWidth*(q.x+1)/2),round(innerHeight*(1-q.y)/2)],depth:round(-c.z)};
  }
  function fit(node){
    let best=Infinity,foot,total=0;
    node.traverseVisible(m=>{
      if(!m.isMesh||m.material===outline||m.material===contourMat)return;
      const p=m.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=V().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
        const gap=v.y-floor(v.x,v.z);total++;
        if(gap<best){best=gap;foot=v}
      }
    });
    if(!foot)throw Error('No visible mesh');
    const rendered=floor(foot.x,foot.z),logical=heightSX(foot.x,foot.z);
    // Independently verify the minimum with Three.js on the whole ground mesh.
    const hit=new T.Raycaster(V(foot.x,30,foot.z),down).intersectObject(terrain)[0];
    if(!hit||Math.abs(hit.point.y-rendered)>1e-5)throw Error('Inconsistent ground depth');
    return {...project(foot),vertices:total,ground:round(rendered),simulation:round(logical),
      gap:round(best),simulationGap:round(foot.y-logical)};
  }
  function beam(){
    const cast=new T.Raycaster(V(76,20,-64),down);
    const hit=cast.intersectObject(world,true).find(i=>i.object.userData.parts353);
    const m=hit.object,g=m.geometry;
    const part=m.userData.parts353.find(s=>s.start<=hit.faceIndex*3&&s.start+s.count>hit.faceIndex*3);
    const bounds=new T.Box3();
    for(let i=part.start;i<part.start+part.count;i++)
      bounds.expandByPoint(V().fromBufferAttribute(g.attributes.position,g.index.getX(i)).applyMatrix4(m.matrixWorld));
    const {min,max}=bounds;
    return {min:vec(min),max:vec(max),left:project(V(min.x,max.y,-64)),right:project(V(max.x,max.y,-64)),
      center:project(hit.point)};
  }
  function unit(id){
    const e=sx.units.find(u=>u.id===id),node=dutyActorsSX.get(id).root;
    return {id,name:e.name,role:e.role,x:e.x,z:e.z,visible:node.visible,root:project(node.getWorldPosition(V())),
      boots:node.children.filter(m=>m.name==='boot').map(fit)};
  }
  function sample(){
    const t=sx.haul.relay,node=dutyPropsSX.relay;
    const patient=unit('north24'),well=beam(),wheels=node.children.filter(m=>m.userData.axle24).map(fit);
    if(!patient.visible||patient.boots.length!==2||!node.visible||wheels.length!==4)throw Error('Expected visible models');
    return {player:project(hero.getWorldPosition(V())),camera:vec(camera.position),fov:camera.fov,
      patient,receiver:unit('receive24'),well,behindWell:round(patient.root.depth-well.center.depth),
      relay:{id:t.id,name:node.name,phase:t.phase,root:project(node.getWorldPosition(V())),wheels},
      firstTruck:{id:sx.truck.id,phase:sx.truck.phase,root:project(truckSX.getWorldPosition(V()))}};
  }
  window.advanceEast=({offset,duration,capture})=>{
    if(offset!==undefined)ms=offset;
    const start=Math.floor(ms/16),end=Math.floor((ms+=duration)/16);
    for(let i=start+1;i<=end;i++){
      submit=capture&&i===end;
      frameSX(1000+i*16);
    }
    submit=false;
    const p=sx.player;
    return {tick:sx.tick,time:timeSX(),x:round(p.x),z:round(p.z),layer:p.layer,page:sxPage,
      ...(capture?sample():{})};
  };
}
const html=source.replace(seam,()=>';('+mount.toString()+')();');
requireSpace(home);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
  const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const ctx=await browser.newContext({viewport:ref.viewport,serviceWorkers:'block',deviceScaleFactor:1});
    const errors=[],images={},rows=[];
    try{
      await ctx.route('**/*',r=>{
        if(r.request().isNavigationRequest()&&r.request().url()===url)
          return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
        errors.push(r.request().url());return r.abort();
      });
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
      await page.goto(url);
      assert.ok(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length));
      const go=opts=>page.evaluate(o=>window.advanceEast(o),opts);
      await go({duration:ref.warmup,offset:phaseMs});
      for(const row of ref.rows.slice(1,55)){
        assert.equal(row.seq,rows.length+1);
        assert.deepEqual(parse(row.input),row.ops);
        let state;
        for(const op of row.ops){
          for(const k of op.keys)await page.keyboard.down(k);
          state=await go({duration:op.ms,capture:row.seq>=52&&op===row.ops.at(-1)});
          for(const k of op.keys.slice().reverse())await page.keyboard.up(k);
        }
        if(row.seq>=52){
          assert.equal(fileSha(evidencePath(dir,row.file)),row.digest);
          const bytes=await page.screenshot({type:'jpeg',quality:82}),file='B-'+row.seq+'.jpg';
          images[file]=bytes;state.image={file,digest:sha(bytes),reference:row.digest,exact:sha(bytes)===row.digest};
          console.log(row.seq,state.time,state.layer,state.patient.root,state.behindWell,state.patient.boots.map(b=>b.gap),state.relay.wheels.map(w=>w.gap));
        }
        rows.push({seq:row.seq,input:row.input,...state});
      }
      assert.deepEqual(errors,[]);
      assert.deepEqual(rows.slice(51).map(s=>s.time),['17:47','17:48','17:51']);
      requireSpace(home);fs.mkdirSync(out);
      for(const [file,bytes] of Object.entries(images))fs.writeFileSync(path.join(out,file),bytes,{flag:'wx'});
      put(path.join(out,'east.json'),{sha256:sha(source),driver:fileSha(__filename),instrumented:sha(html),
        browser:browser.version(),viewport:ref.viewport,reference:fileSha(reference),referenceChapter:ref.sha256,
        frameMs:16,phaseMs,units:'world metres, camera depth metres, top-left pixels, gap = vertex y minus terrain triangle y',
        rows,errors});
    }finally{await ctx.close()}
  }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
