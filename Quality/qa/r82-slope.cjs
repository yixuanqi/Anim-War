'use strict';
// node Quality/qa/r82-slope.cjs <relative HTML> [--control] [--report]
const fs=require('node:fs'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {candidate,batch,put,open,launch,advance,click,fileSha}=require('../../GameChecker/campaign/input.cjs');
const frozen='17d2a7f73ef45abcd5322182500ca6e8f59262cdbf68caf07928e278ce5a2f11';
const sources=[__filename,require.resolve('../../GameChecker/v23/sight.mjs'),require.resolve('../../GameChecker/v22/contact.mjs'),require.resolve('../../GameChecker/campaign/input.cjs')];
const data=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64');

// Same read-only extraction as v23/sight-scan.cjs, which has no public
// capture API. Both geometric tests run directly from the frozen modules.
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
  // Record the limb study in hero space. Grip delta is diagnostic only.
  const inv=hero.matrixWorld.clone().invert(),rig=gun.parent;
  const vec=v=>v.toArray().slice(0,3).map(x=>+x.toFixed(4));
  const xyz=(o,...p)=>vec(new THREE.Vector3(...p).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
  const pose={hero:vec(hero.scale),torso:vec(torso.position),
    angle:vec(new THREE.Euler().setFromQuaternion(torso.quaternion,'YXZ')),
    head:xyz(torso.children[0]),neck:xyz(torso,0,.829,0),grip:xyz(rig,-.126,-.05,-.008),muzzle:xyz(rig,0,.133,.421)};
  for(const part of ['palm','upper','cuff','fore'])for(const side of [-1,1]){
    const key=part+side;
    pose[key]=xyz(torso.getObjectByName(key));
  }
  pose.gripDelta=Math.hypot(...pose.grip.map((x,i)=>x-pose['palm-1'][i]));
  return {...result,...pose,hits,pairs:pistol.length*head.length,hud,aim,ammo,side,time:performance.now(),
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
  const wait=ms=>advance(page,ms);
  await wait(500);
  const read=await attach(page);
  async function photo(name){
    if(out)report.captures[name]=put(out,name+'.jpg',await page.screenshot({type:'jpeg',quality:94}));
  }
  async function sequence(label,count,step=40){
    for(let i=0;i<count;i++){
      const name=report.phase=label+'-'+i;
      await wait(step);
      const row={index:report.frames.length,name,ms:(i+1)*step,...await read()};
      const last=report.frames.at(-1);
      report.frames.push(row);
      assert.ok(!last||row.time-last.time===step,'missing or stale frame '+name);
      assert.ok(row.status==='pass'||row.status==='risk','unknown frame '+name+' '+row.reason);
      assert.ok(row.pairs===54&&Number.isInteger(row.ammo),'incomplete capture '+name);
      if(row.hits.length||row.status==='risk'){
        const reason=row.hits.length?'intersection':row.reason;
        report.risks.push({name,index:row.index,ms:row.ms,reason});
        if(report.risks.length===1)await photo('first');
      }
    }
    return report.frames.at(-1);
  }
  async function pan(key,label,count){
    await page.keyboard.down(key);
    const last=await sequence(label,count,60);
    await page.keyboard.up(key);
    return last;
  }
  await page.mouse.down({button:'right'});await wait(1000);
  await page.mouse.up({button:'right'});await wait(320);
  await page.keyboard.press('z');await wait(1200);
  await page.keyboard.down('w');
  // Preserve the original 100 ms slices of the 1660 ms walk.
  await wait(1300);
  const [x,y,z]=(await read()).position;
  await wait(360);
  await page.keyboard.up('w');await wait(320);
  await page.keyboard.press('z');
  const drop=await sequence('drop',22);
  const [u,v,w]=drop.position;
  report.grade=(v-y)/Math.hypot(x-u,z-w);
  assert.ok(drop.hud.includes('静伏')&&Number.isFinite(report.grade)&&report.grade>.1,'missing uphill prone pose');
  const left=await pan('ArrowLeft','slope-up-left',16);await photo('slopeLeft');
  const right=await pan('ArrowRight','slope-right',32);await photo('slopeRight');
  const center=await pan('ArrowLeft','slope-center',16);
  assert.ok(left.side>.9&&right.side<-.9&&Math.abs(center.side)<.15,'incomplete orbit');
  await page.mouse.down({button:'right'});
  const aim=await sequence('slopeRaise',10);await photo('slopeRaise');
  await page.mouse.down({button:'left'});await page.mouse.up({button:'left'});
  const shot=await sequence('slopeShoot',8);
  await page.mouse.up({button:'right'});
  const lower=await sequence('slopeLower',10);await photo('slopeLower');
  assert.ok(aim.aim&&shot.ammo===aim.ammo-1&&!lower.aim,'missing shot or release');
}

function summarize(report){
  const {frames,risks}=report;
  const count=test=>frames.filter(test).length;
  const contact=f=>f.hits.length>0||f.intersects;
  const primary={intersection:0,silhouette:0,muzzle:0};
  for(const row of risks)primary[row.reason]++;
  const contacts=frames.filter(contact);
  // Independent counts can overlap. In particular, v2.3 gives silhouette
  // priority over muzzle, even when both projected thresholds are crossed.
  return {pairs:frames.reduce((sum,f)=>sum+f.pairs,0),primary,
    intersections:contacts.map(f=>f.name),firstRisk:risks[0]??null,
    projection:{riskFrames:primary.silhouette+primary.muzzle,
      independentMuzzle:count(f=>f.muzzlePixels>=4&&f.muzzleOverlap>=.25),
      foreground:count(f=>f.occlusion>0),
      foregroundRisk:count(f=>f.occlusion>0&&(f.status==='risk'||contact(f)))}};
}

async function main(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{control:{type:'boolean'},report:{type:'boolean'}}});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]),out=values.report?batch('slope'):null;
  const report={sha:fileSha(file),sources:sources.map(fileSha),control:!!values.control,errors:[],frames:[],risks:[],
    viewport:{width:1000,height:640},captures:{},phase:'open'};
  try{
    if(values.control)assert.equal(report.sha,frozen,'wrong R8 control');
    const hashes=require('../../GameChecker/v23/frozen.json');
    assert.equal(report.sources[1],hashes['sight.mjs']);
    assert.equal(report.sources[2],hashes['../v22/contact.mjs']);
    const browser=await launch();
    try{
      report.browser=browser.version();
      const ctx=await browser.newContext({viewport:report.viewport,serviceWorkers:'block'});
      try{await exercise(await open(ctx,file,report),report,out)}finally{await ctx.close()}
    }finally{await browser.close()}
    assert.equal(fileSha(file),report.sha);
    assert.deepEqual(sources.map(fileSha),report.sources);
    assert.deepEqual(report.errors,[]);
    assert.equal(report.frames.length,114,'missing samples');
    const summary=report.summary=summarize(report);
    if(values.control){
      assert.deepEqual(summary.intersections,['drop-10','drop-11'],'R8 intersection regression');
      for(const i of [10,11])assert.ok(report.frames[i].hits.some(h=>h.i===1&&h.j===0),'missing slide/face contact');
    }
    // Exit status covers capture integrity and the 3D regression only.
    report.geometry=summary.intersections.length?'intersection':'clear';
    report.projection=summary.projection.riskFrames?'review':'clear';
    report.exitCode=values.control||!summary.intersections.length?0:1;
  }catch(e){
    report.failure=String(e.stack||e).slice(0,900);
    report.exitCode=2;
  }finally{
    if(out)report.reportHash=put(out,'slope.json',JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({...report,frames:report.frames.length,risks:report.risks.length,out}));
    process.exitCode=report.exitCode;
  }
}
main().catch(e=>{console.error(e);process.exitCode=2});
