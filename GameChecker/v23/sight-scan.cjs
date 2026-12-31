'use strict';
// node GameChecker/v23/sight-scan.cjs <relative HTML> [--control] [--report]
const fs=require('node:fs'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {candidate,batch,put,open,launch,advance,click,fileSha}=require('../campaign/input.cjs');
const frozen='17d2a7f73ef45abcd5322182500ca6e8f59262cdbf68caf07928e278ce5a2f11';
const sources=[__filename,require.resolve('./sight.mjs'),require.resolve('../v22/contact.mjs'),require.resolve('../campaign/input.cjs')];
const data=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64');

// Resolve the existing renderer's camera and scene in the isolated child frame.
// Read last-rendered matrixWorld values. Never call updateMatrixWorld or alter a pose.
async function attach(page){
  const c=await page.context().newCDPSession(page);
  const {frameTree}=await c.send('Page.getFrameTree');
  assert.equal(frameTree.childFrames.length,1);
  const contexts=[];
  c.on('Runtime.executionContextCreated',({context})=>contexts.push(context));
  await c.send('Runtime.enable');
  const contextId=contexts.find(a=>a.auxData.frameId===frameTree.childFrames[0].frame.id&&a.auxData.isDefault)?.id;
  assert.ok(contextId,'missing river context');
  async function query(expression){
    const {result}=await c.send('Runtime.evaluate',{contextId,expression});
    return (await c.send('Runtime.queryObjects',{prototypeObjectId:result.objectId})).objects;
  }
  const scenes=await query('THREE.Scene.prototype'),cameras=await query('THREE.PerspectiveCamera.prototype');
  const contact=data(fs.readFileSync(sources[2]));
  const sight=data(fs.readFileSync(sources[1],'utf8').replace('../v22/contact.mjs',contact));
  return async()=>{
    const reply=await c.send('Runtime.callFunctionOn',{objectId:scenes.objectId,
      functionDeclaration:sample.toString(),arguments:[{objectId:cameras.objectId},{value:sight},{value:contact}],
      awaitPromise:true,returnByValue:true});
    assert.ok(!reply.exceptionDetails,reply.exceptionDetails?.exception?.description?.slice(0,450));
    return reply.result.value;
  };
}

async function sample(cameras,sightUrl,contactUrl){
  const {sight}=await import(sightUrl),{intersect}=await import(contactUrl);
  const camera=cameras.filter(c=>c.isPerspectiveCamera&&c.far===350&&Math.abs(c.aspect-innerWidth/innerHeight)<1e-4);
  if(camera.length!==1||!document.pointerLockElement)throw Error('missing active camera or virtual lock');
  const cam=camera[0],matrix=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).toArray();
  const gun=this.map(s=>s.getObjectByName('胡桃木短枪')).find(Boolean);
  const torso=gun.parent.parent,hero=torso.parent;
  const parts=parent=>{
    for(let o=parent;o;o=o.parent)if(!o.visible)throw Error('hidden '+o.name);
    const list=[];
    parent.traverseVisible(o=>{if(o.isMesh&&o.material.side!==THREE.BackSide)list.push(o)});
    return list;
  };
  const pistol=parts(gun),head=parts(torso.children[0]);
  if(pistol.length!==3||head[0]!==torso.children[0].children[0])throw Error('unexpected mesh topology');
  function triangles(o,tip=false){
    const {index,attributes:{position:p}}=o.geometry;
    const vertex=i=>index?index.getX(i):i;
    const points=Array.from({length:p.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray());
    const result=[];
    for(let i=0;i<(index?.count??p.count);i+=3){
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
      // armory.js ends the stationary barrel with a short dark front ring.
      if(!tip||Math.min(p.getZ(a),p.getZ(b),p.getZ(c))>.413)result.push([points[a],points[b],points[c]]);
    }
    return result;
  }
  const hits=[];
  for(const [i,a] of pistol.entries())for(const [j,b] of head.entries()){
    const r=intersect(a,b);
    if(r.hit)hits.push({i,j,...r});
  }
  const face=triangles(head[0]),weapon=pistol.flatMap(o=>triangles(o)),muzzle=triangles(pistol[0],true);
  const result=sight({face,weapon,muzzle,matrix,width:innerWidth,height:innerHeight});
  const hud=document.querySelector('#sxState b').innerText;
  const ammo=Number(/手枪\s*(\d+)\s*\/\s*0/.exec(document.body.innerText)?.[1]);
  const aim=document.querySelector('#sxRet').classList.contains('aim');
  const dir=cam.matrixWorld.elements,angle=Math.atan2(-dir[8],-dir[10])-hero.rotation.y;
  const side=Math.sin(angle);
  return {...result,hits,pairs:pistol.length*head.length,hud,aim,ammo,side,time:performance.now(),
    position:hero.position.toArray(),matrix,faceCenter:head[0].matrixWorld.elements.slice(12,15),
    muzzleCenter:new THREE.Vector3(0,.133,.421).applyMatrix4(gun.matrixWorld).toArray()};
}

async function exercise(page,report,out){
  await click(page,'#journey');
  await click(page,'#cutSkip');
  const dom=page.frameLocator('#river');
  await dom.locator('[data-page=new]').waitFor({state:'visible'});
  await page.clock.runFor(192);
  await click(page,'[data-page=new]',dom);
  await advance(page,500);
  const measure=await attach(page);
  async function take(label,photo=false){
    report.phase=label;
    const row={label,...await measure()};
    report.frames.push(row);
    if(out&&photo)row.photo=put(out,label+'.jpg',await page.screenshot({type:'jpeg',quality:94}));
    if(row.hits.length||row.status!=='pass')report.risks.push({label,reason:row.hits.length?'intersection':row.reason});
    assert.ok(Number.isInteger(row.ammo),'missing ammunition counter');
    return row;
  }
  async function turn(key,ms){
    await page.keyboard.down(key);
    await advance(page,ms);
    await page.keyboard.up(key);
  }
  for(const [key,stance,text] of [[null,'prone','静伏'],['c','crouch','蹲行'],['c','stand','站立']]){
    if(key){
      await page.keyboard.press(key);
      for(const ms of [160,320,480,640,800]){
        await advance(page,160);
        await take(stance+'-switch-'+ms);
      }
      await advance(page,400);
    }
    await page.mouse.down({button:'right'});
    await advance(page,1000);
    await page.mouse.up({button:'right'});
    await advance(page,320);
    await turn('ArrowLeft',840);
    const left=await take(stance+'-left',true);
    assert.ok(left.hud.includes(text)&&left.side>.95,'left '+stance);
    await turn('ArrowRight',1680);
    const right=await take(stance+'-right',true);
    assert.ok(right.hud.includes(text)&&right.side<-.95,'right '+stance);
    await turn('ArrowLeft',840);
    await page.mouse.down({button:'right'});
    await advance(page,1000);
    const aim=await take(stance+'-aim');
    assert.ok(aim.aim&&aim.hud.includes(text),'aim '+stance);
    await page.mouse.down({button:'left'});
    await advance(page,60);
    await page.mouse.up({button:'left'});
    const fired=await take(stance+'-fire',true);
    assert.equal(fired.ammo,aim.ammo-1);
    await advance(page,300);
    await page.mouse.up({button:'right'});
    await advance(page,320);
  }
  // Leave the flat bottom of the ditch by walking forward. Confirm an actual
  // rise at the feet from consecutive positions, independent of camera pitch.
  await page.keyboard.down('w');
  await advance(page,1350);
  const a=await take('walk-up');
  await advance(page,310);
  await page.keyboard.up('w');
  await advance(page,320);
  const b=await take('rise-stand',true);
  const [x,y,z]=a.position,[u,v,w]=b.position;
  report.grade=(v-y)/Math.hypot(x-u,z-w);
  assert.ok(Number.isFinite(report.grade)&&report.grade>.1,'no uphill movement');
  await page.keyboard.press('z');
  for(const ms of [160,320,480,640,800]){
    await advance(page,160);
    await take('rise-switch-'+ms);
  }
  await advance(page,400);
  await turn('ArrowLeft',840);
  const side=await take('rise-prone-left',true);
  assert.ok(side.hud.includes('静伏')&&side.side>.95,'missing uphill side');
  await turn('ArrowRight',1680);
  const other=await take('rise-prone-right',true);
  assert.ok(other.hud.includes('静伏')&&other.side<-.95,'missing uphill reverse');
}

async function main(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{control:{type:'boolean'},report:{type:'boolean'}}});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]),out=values.report?batch('sight'):null;
  const report={sha:fileSha(file),sources:sources.map(fileSha),control:!!values.control,errors:[],frames:[],risks:[],
    viewport:{width:1000,height:640},phase:'open'};
  try{
    if(values.control)assert.equal(report.sha,frozen,'wrong control');
    const browser=await launch();
    try{
      report.browser=browser.version();
      const ctx=await browser.newContext({viewport:report.viewport,serviceWorkers:'block'});
      try{await exercise(await open(ctx,file,report),report,out)}finally{await ctx.close()}
    }finally{await browser.close()}
    assert.equal(fileSha(file),report.sha);
    assert.deepEqual(sources.map(fileSha),report.sources);
    assert.deepEqual(report.errors,[]);
    assert.equal(report.frames.length,31,'missing samples');
    assert.ok(report.frames.every((f,i,a)=>!i||f.time>a[i-1].time),'frozen clock');
    report.firstFailure=report.risks[0]??null;
    report.pairs=report.frames.reduce((n,f)=>n+f.pairs,0);
    report.pass=report.risks.length===0;
    if(values.control){
      const byName=label=>report.frames.find(f=>f.label===label);
      assert.ok(report.frames.every(f=>f.status!=='unknown'&&!f.intersects&&!f.hits.length),'unexpected geometry or missing frame');
      for(const label of ['prone-left','prone-right','rise-prone-left','rise-prone-right']){
        assert.equal(byName(label).reason,'silhouette','missed R8 silhouette '+label);
      }
      for(const label of ['stand-left','stand-right','crouch-left','crouch-right']){
        assert.equal(byName(label).status,'pass','false positive '+label);
      }
      assert.ok(byName('prone-left').occlusion>0&&byName('prone-right').occlusion===0,'depth order');
    }
    report.exitCode=values.control||report.pass?0:1;
  }catch(e){
    report.failure=String(e.stack||e).slice(0,900);
    report.exitCode=2;
    console.error(report.failure);
  }finally{
    if(out)report.reportHash=put(out,'sight.json',JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({...report,frames:report.frames.length,out}));
    process.exitCode=report.exitCode;
  }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
