'use strict';
// node Quality/qa/sight-probe.cjs <new-label> <normal-chapter.html>
// Reconstruct C 1–33 with browser input and a fixed 16 ms frame clock.
// The observer samples actual AI calls before the patrol moves again.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,sha,slug,read,put,evidencePath}=require('../../GameChecker/core/model.cjs');
const {parse}=require('../../GameChecker/core/play.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [tag,entry]=process.argv.slice(2),out=path.join(root,'Quality/evidence',slug(tag));
const dir=path.join(home,'reports/Q0-blind/C'),reference=path.join(dir,'result.json');
const ref=read(reference),source=fs.readFileSync(entry,'utf8'),seam='/* SX QA SEAM */';
assert.equal(source.split(seam).length,2);
assert.equal(ref.id,'C');assert.deepEqual(ref.errors,[]);assert.ok(ref.empty);
assert.ok(!fs.existsSync(out),'Use a new evidence label');
const {env,chromium}=environment();
function observe(){
  const render=renderer.render.bind(renderer),see=seeSX,fire=guardShotSX;
  let submit=false,ms=0,seq=0,visible=false;
  const rays=[],round=n=>+n.toFixed(5),vec=p=>p.toArray().map(round);
  sxMute=true;
  renderer.render=(...args)=>{if(submit)render(...args)};
  // Test ordinary static scenery, the removable span and triangulated terrain.
  // Exclude cartoon outline shells, actors and effects from the mesh check.
  const land=scene.children.find(m=>m.isMesh&&m.geometry?.parameters?.heightSegments===514);
  if(!land)throw Error('No chapter ground mesh');
  const roots=[world,...breakMeshes24,land],meshes=[];
  scene.updateMatrixWorld(true);
  for(const group of roots)group.traverse(m=>{
    if(m.isMesh&&m.material!==contourMat&&m.material.visible)meshes.push(m);
  });
  const slab=solidsSX.find(b=>b.id==='slab'&&b.x<0&&b.z< -50);
  const deck={edgeX:slab.r,bottomY:slab.b};
  function line(a,b){
    const d=b.clone().sub(a),u=(deck.edgeX-a.x)/d.x;
    const side=u>=0&&u<=1?a.clone().addScaledVector(d,u):null;
    const check=traceSX(a,b),cast=new T.Raycaster(a,d.clone().normalize(),0,d.length());
    const hit=cast.intersectObjects(meshes.filter(m=>{
      for(let n=m;n;n=n.parent)if(!n.visible)return false;
      return true;
    }),false)[0];
    let mesh=null;
    if(hit){
      const g=hit.object.geometry;
      mesh={point:vec(hit.point),terrain:hit.object===land};
      const part=hit.object.userData.parts353?.find(s=>s.start<=hit.faceIndex*3&&s.start+s.count>hit.faceIndex*3);
      if(part){
        const box=new T.Box3();
        for(let i=part.start;i<part.start+part.count;i++)
          box.expandByPoint(V().fromBufferAttribute(g.attributes.position,g.index.getX(i)));
        mesh.bounds=[vec(box.min),vec(box.max)];
      }
    }
    return {from:vec(a),to:vec(b),block:check.id,mesh,side:side&&vec(side),
      belowEdge:side&&round(deck.bottomY-side.y)};
  }
  function record(e,p,type,fields){
    rays.push({seq,tick:sx.tick,type,x:round(p.x),z:round(p.z),mode:e.mode,layer:p.layer,...fields});
  }
  let pending;
  seeSX=(e,p)=>{
    const strength=see(e,p);
    if(e.id==='west24'&&seq>=30&&p.layer==='ford'){
      pending={e,p,strength,at:eyeSX(e)};
    }
    return strength;
  };
  guardShotSX=(e,p)=>{
    const a=muzzleGuardSX(e),b=targetSX(p,!!e.highShot);
    const ok=fire(e,p);
    if(seq>=30&&ok&&e.id==='west24')record(e,p,'shot',{gun:line(a,b)});
    return ok;
  };
  window.advanceSight=({duration,row,capture})=>{
    const start=Math.floor(ms/16),end=Math.floor((ms+=duration)/16);
    seq=row;
    for(let i=start+1;i<=end;i++){
      pending=null;submit=capture&&i===end;
      const previous=sxPage;
      frameSX(1000+i*16);
      if(!submit&&seq>=30&&!previous&&sxPage==='dead')render(scene,camera);
      if(pending){
        const {e,p,strength,at}=pending;
        const events=sxLog.filter(v=>v.tick===sx.tick&&(v.detail==='west24'||v.detail?.who==='west24'));
        if(visible!==(strength>0)||events.length||submit){
          record(e,p,'sight',{strength:round(strength),events:events.map(v=>v.type),
            high:line(at,targetSX(p)),low:line(at,targetSX(p,false))});
        }
        visible=strength>0;
      }
    }
    submit=false;
    const p=sx.player,e=sx.units.find(u=>u.id==='west24');
    if(capture&&!pending&&!sxPage){
      record(e,p,'sample',{strength:round(see(e,p)),events:[],
        high:line(eyeSX(e),targetSX(p)),low:line(eyeSX(e),targetSX(p,false))});
    }
    return {tick:sx.tick,x:round(p.x),z:round(p.z),layer:p.layer,stance:p.stance,hp:round(p.hp),page:sxPage,
      sense:$('#sxSense').textContent,tip:$('#sxTip').textContent,panel:sxPage?sxPanel.innerText:'',
      ...(capture?{camera:line(camera.position,eyeSX(e)),mode:e.mode,view:round(p.view)}:{})};
  };
  window.readSight=()=>({deck,rays,events:sxLog.filter(v=>v.detail==='west24'||
    v.detail?.who==='west24'||v.detail?.from==='west24')});
}
const url='http://play.invalid/index.html',html=source.replace(seam,()=>';('+observe.toString()+')();');
async function run(browser){
  const ctx=await browser.newContext({viewport:ref.viewport,serviceWorkers:'block',deviceScaleFactor:1});
  const errors=[],rows=[],images={};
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
    for(const row of ref.rows.slice(1,34)){
      assert.equal(row.seq,rows.length+1);
      assert.deepEqual(parse(row.input),row.ops);
      assert.equal(fileSha(evidencePath(dir,row.file)),row.digest);
      let state;
      for(const op of row.ops){
        if(op.x!==undefined)await page.mouse.click(op.x,op.y);
        for(const k of op.keys||[])await page.keyboard.down(k);
        state=await page.evaluate(o=>window.advanceSight(o),{
          row:row.seq,duration:op.ms,capture:row.seq>=30&&op===row.ops.at(-1)});
        for(const k of (op.keys||[]).slice().reverse())await page.keyboard.up(k);
      }
      if(row.seq>=30){
        const bytes=await page.screenshot({type:'jpeg',quality:82}),file='C-'+row.seq+'.jpg';
        images[file]=bytes;state.image={file,digest:sha(bytes),reference:row.digest,exact:sha(bytes)===row.digest};
        console.log(row.seq,state.tick,state.layer,state.mode,state.hp,state.sense,state.image.exact);
      }
      rows.push({seq:row.seq,input:row.input,...state});
    }
    const result=await page.evaluate(()=>window.readSight());
    assert.deepEqual(errors,[]);
    const rays=result.rays,shots=rays.filter(r=>r.type==='shot');
    const clear=l=>!l.block&&!l.mesh&&l.belowEdge>0;
    const seen=rays.filter(r=>r.strength>0);
    const confirmation=seen.find(r=>r.events.includes('confirm'));
    const checks=[
      {id:'covered-at-entry',ok:rays.some(r=>r.seq===30&&[r.high,r.low].every(l=>l?.block==='slab'&&l.mesh))},
      {id:'sight-below-edge',ok:!!confirmation&&[seen[0],confirmation].every(r=>clear(r.high)||clear(r.low))},
      {id:'shots-below-edge',ok:shots.length===3&&shots.every(r=>clear(r.gun))},
      {id:'camera-occlusion',ok:rows.slice(30,32).every(r=>r.camera.block==='slab'&&r.camera.mesh)},
      {id:'outcome',ok:rows[30].mode==='contact'&&rows[32].page==='dead'&&rows[32].hp===0}
    ];
    const report={sha256:sha(source),driver:fileSha(__filename),instrumented:sha(html),
      reference:fileSha(reference),referenceChapter:ref.sha256,viewport:ref.viewport,browser:browser.version(),
      frameMs:16,phaseMs:0,rows,...result,checks,errors};
    requireSpace(home);fs.mkdirSync(out);
    for(const [name,bytes] of Object.entries(images))fs.writeFileSync(path.join(out,name),bytes,{flag:'wx'});
    put(path.join(out,'sight.json'),report);
    console.log(checks);
    if(checks.some(c=>!c.ok))process.exitCode=1;
  }finally{await ctx.close()}
}
requireSpace(home);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
  const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{await run(browser)}finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
