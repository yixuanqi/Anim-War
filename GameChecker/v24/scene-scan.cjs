'use strict';
// node GameChecker/v24/scene-scan.cjs <relative HTML> [--control] [--report]
const fs=require('node:fs'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {candidate,batch,put,open,launch,advance,click,fileSha}=require('../campaign/input.cjs');
const controlSha='52727a153dce223566571fec5105c4737ae73cc227b66c6ee56353f2761a89c5';
const sources=[__filename,require.resolve('./visibility.mjs'),require.resolve('../campaign/input.cjs')];

// The game swaps materials only for the draw and then restores them. Read
// existing closure bindings through the isolated frame's CDP object handles.
// No hooks, rerender, matrix updates, game mutations or global variables.
async function attach(page){
  const c=await page.context().newCDPSession(page);
  const {frameTree}=await c.send('Page.getFrameTree');
  assert.equal(frameTree.childFrames.length,1);
  let contextId;
  c.on('Runtime.executionContextCreated',({context})=>{
    if(context.auxData.frameId===frameTree.childFrames[0].frame.id&&context.auxData.isDefault)contextId=context.id;
  });
  await c.send('Runtime.enable');
  assert.ok(contextId,'missing game frame');
  const {result}=await c.send('Runtime.evaluate',{contextId,includeCommandLineAPI:true,
    expression:'[...getEventListeners(window).keydown||[],...getEventListeners(document).keydown||[]].map(e=>e.listener)'});
  const props=({objectId})=>c.send('Runtime.getProperties',{objectId,ownProperties:true});
  const url='data:text/javascript;base64,'+fs.readFileSync(sources[1]).toString('base64');
  const call=async(obj,fn,args=[],returnByValue=true)=>{
    const x=await c.send('Runtime.callFunctionOn',{objectId:obj.objectId,functionDeclaration:fn.toString(),
      arguments:args,returnByValue,awaitPromise:true});
    assert.ok(!x.exceptionDetails,x.exceptionDetails?.exception?.description?.slice(0,400));
    return returnByValue?x.result.value:x.result;
  };
  for(const {value} of (await props(result)).result){
    if(value.type!=='function')continue;
    const scopes=(await props(value)).internalProperties?.find(a=>a.name==='[[Scopes]]');
    if(!scopes)continue;
    for(const {value:scope} of (await props(scopes.value)).result){
      if(!scope.description?.startsWith('Closure'))continue;
      const vars=new Map((await props(scope)).result.map(a=>[a.name,a.value?.objectId]));
      const names=['scene','hero','camera','tpsRig','r6Opacity'];
      if(!names.every(k=>vars.get(k)))continue;
      const handles=names.map(k=>({objectId:vars.get(k)}));
      const sampler=await call(handles[0],makeSampler,[...handles.slice(1),{value:url}],false);
      return ()=>call(sampler,function(){return this.read()});
    }
  }
  throw Error('missing live scene/camera');
}

async function makeSampler(hero,cam,rig,uniform,url){
  const {visibility}=await import(url);
  const scene=this,T=THREE;
  const eye=new T.Vector3(),point=new T.Vector3(),box=new T.Box3(),local=new T.Box3();
  const inv=new T.Matrix4(),blocks=new WeakMap();
  // Local-space blocks bound consecutive triangles, including the 316,624
  // indexed triangles of the landscape. Reject blocks outside the convex
  // hull's bounding box (eye and target). Never omit near-plane crossings.
  function geometry(g){
    const {index,attributes:{position:p},drawRange}=g;
    const list=[],vertex=i=>index?index.getX(i):i;
    const end=Math.min(index?.count??p.count,drawRange.start+drawRange.count);
    for(let i=drawRange.start;i<end;i+=192){
      const bound=new T.Box3(),stop=Math.min(i+192,end);
      for(let j=i;j<stop;j++)bound.expandByPoint(point.fromBufferAttribute(p,vertex(j)));
      list.push({start:i,stop,bound});
    }
    return {list,vertex,p,version:p.version};
  }
  function sample(){
    if(!document.pointerLockElement||!cam.isPerspectiveCamera||cam.far!==350||
       Math.abs(cam.aspect-innerWidth/innerHeight)>1e-4)throw Error('inactive view or virtual lock');
    eye.setFromMatrixPosition(cam.matrixWorld);
    if(eye.distanceTo(rig.eye)>1e-6||hero.visible!==rig.visible)throw Error('stale camera state');
    const matrix=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).toArray();
    const target=[],occluders=[],own=new Set();
    let terrainMeshes=0,terrainTriangles=0,otherMeshes=0,terrainY=-Infinity;
    box.makeEmpty().expandByPoint(eye);
    // Intersect the vertical through the lens with actual terrain triangles,
    // separately from the projected visibility test (metres above surface).
    function underEye(a,b,c){
      const dx=eye.x-c.x,dz=eye.z-c.z;
      const det=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
      if(Math.abs(det)<1e-9)return;
      const u=((b.z-c.z)*dx+(c.x-b.x)*dz)/det,v=((c.z-a.z)*dx+(a.x-c.x)*dz)/det;
      if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001)terrainY=Math.max(terrainY,u*a.y+v*b.y+(1-u-v)*c.y);
    }
    const ab=new T.Vector3(),ac=new T.Vector3(),toEye=new T.Vector3();
    function extract(o,subject){
      if(!o.isMesh||!o.layers.test(cam.layers))return;
      const g=o.geometry,m=o.material;
      if(Array.isArray(m)||o.isInstancedMesh||o.isSkinnedMesh)throw Error('unsupported mesh '+o.name);
      if(!m.visible||m.transparent||m.side===T.BackSide||!m.colorWrite)return;
      const terrain=g.type==='PlaneGeometry'&&g.attributes.position.count>100000;
      if(terrain)terrainMeshes++;
      if(!subject){
        local.copy(box).applyMatrix4(inv.copy(o.matrixWorld).invert());
        // Keep the ground below the lens even if it cannot cover the actor.
        if(terrain)local.min.y=-Infinity;
        if(g.boundingSphere&&!local.intersectsSphere(g.boundingSphere))return;
      }
      let info=blocks.get(g);
      if(!info||info.version!==g.attributes.position.version){
        info=geometry(g);
        blocks.set(g,info);
      }
      const {p,list,vertex}=info,cache=new Map(),values=new Map();
      const world=i=>{
        const id=vertex(i);
        if(!cache.has(id)){
          const a=new T.Vector3().fromBufferAttribute(p,id).applyMatrix4(o.matrixWorld);
          cache.set(id,a);
          values.set(a,a.toArray());
          if(subject)box.expandByPoint(a);
        }
        return cache.get(id);
      };
      const dest=subject?target:occluders,startCount=dest.length,flip=o.matrixWorld.determinant()<0?-1:1;
      for(const {bound,start,stop} of list){
        if(!subject&&!bound.intersectsBox(local))continue;
        for(let i=start;i<stop;i+=3){
          const a=world(i),b=world(i+1),c=world(i+2);
          if(terrain)underEye(a,b,c);
          if(m.side===T.FrontSide&&ab.subVectors(b,a).cross(ac.subVectors(c,a)).dot(toEye.subVectors(eye,a))*flip<=0)continue;
          dest.push([values.get(a),values.get(b),values.get(c)]);
        }
      }
      if(terrain)terrainTriangles+=dest.length-startCount;
      else if(!subject&&dest.length>startCount)otherMeshes++;
    }
    hero.traverseVisible(o=>{own.add(o);extract(o,true)});
    scene.traverseVisible(o=>{if(!own.has(o))extract(o,false)});
    if(terrainMeshes!==1||!Number.isFinite(terrainY)||!terrainTriangles)
      throw Error('missing terrain '+[terrainMeshes,terrainTriangles,terrainY].join('/'));
    const view=visibility({target,occluders,matrix,width:innerWidth,height:innerHeight});
    const opacity=hero.visible?(rig.cover<.999?uniform.value:1):0;
    if(hero.visible&&rig.cover<.999&&Math.abs(rig.cover-opacity)>1e-5)throw Error('missing fade uniform');
    const aim=document.querySelector('#sxRet').classList.contains('aim'),d=cam.matrixWorld.elements;
    return {view,matrix,position:hero.position.toArray(),time:performance.now(),aim,side:Math.sin(Math.atan2(-d[8],-d[10])-hero.rotation.y),
      hud:document.querySelector('#sxState b').innerText,ammo:Number(/手枪\s*(\d+)\s*\/\s*0/.exec(document.body.innerText)?.[1]),
      eye:eye.toArray(),anchor:rig.anchor.toArray(),arm:rig.arm,opacity,hit:rig.hit||null,sight:rig.sight,
      terrainClearance:eye.y-terrainY,terrainTriangles,otherMeshes,targetTriangles:target.length,opaqueTriangles:occluders.length};
  }
  return {read:sample};
}

async function exercise(page,report,out,reverse){
  const {cameraMotion}=await import('./visibility.mjs');
  const wait=ms=>advance(page,ms);
  await click(page,'#journey');
  await click(page,'#cutSkip');
  const dom=page.frameLocator('#river');
  await dom.locator('[data-page=new]').waitFor({state:'visible'});
  await page.clock.runFor(192);
  await click(page,'[data-page=new]',dom);
  await wait(500);
  async function turn(key,ms){
    await page.keyboard.down(key);await wait(ms);await page.keyboard.up(key);
  }
  async function photo(name){
    if(out)report.captures[name]=put(out,name+'.jpg',await page.screenshot({type:'jpeg',quality:94}));
  }
  // Keep v23/sight-scan's independent rise-prone replay separate from the
  // continuous Quality/qa/r82-slope replay. Their approach and orbit differ.
  for(let i=0;i<(reverse?3:1);i++){
    if(i){
      await page.keyboard.press('c');
      for(let j=0;j<5;j++)await wait(160);
      await wait(400);
    }
    if(reverse){
      await page.mouse.down({button:'right'});await wait(1000);
      await page.mouse.up({button:'right'});await wait(320);
      await turn('ArrowLeft',840);await turn('ArrowRight',1680);await turn('ArrowLeft',840);
    }
    await page.mouse.down({button:'right'});await wait(1000);
    if(reverse){
      await page.mouse.down({button:'left'});await wait(60);await page.mouse.up({button:'left'});await wait(300);
    }
    await page.mouse.up({button:'right'});await wait(320);
  }
  if(!reverse){await page.keyboard.press('z');await wait(1200)}
  const read=await attach(page);
  const frames=reverse?report.reverse:report.frames;
  async function take(name,ms,step){
    report.phase=name;
    const row={name,index:frames.length,ms,...await read()};
    const prev=step&&frames.length?frames.at(-1):null;
    if(prev)assert.equal(row.time-prev.time,step,'stale frame '+name);
    assert.ok(Number.isInteger(row.ammo),'missing ammo '+name);
    row.motion=cameraMotion({...row,aim:row.aim||row.sight>.01},prev);
    row.flags=[...(row.view.status==='risk'?[row.view.reason]:[]),...row.motion.metrics.flags??[]];
    frames.push(row);
    assert.ok(row.view.status!=='unknown'&&row.motion.status!=='unknown','missing view '+name+' '+row.view.reason);
    if(row.flags.length){
      report.risks.push({name,index:row.index,ms,flags:row.flags});
      if(!report.firstFailure){
        report.firstFailure=report.risks.at(-1);
        await photo('first');
      }
    }
    return row;
  }
  async function sequence(label,count,step=40){
    for(let i=0;i<count;i++){
      await wait(step);
      await take(label+'-'+i,(i+1)*step,step);
    }
    return frames.at(-1);
  }
  async function pan(key,label,count){
    await page.keyboard.down(key);
    const last=await sequence(label,count,60);
    await page.keyboard.up(key);
    return last;
  }
  await page.keyboard.down('w');
  await wait(reverse?1350:1300);
  const [x,y,z]=(await read()).position;
  await wait(reverse?310:360);
  await page.keyboard.up('w');await wait(320);
  await page.keyboard.press('z');
  if(reverse){
    for(let j=0;j<5;j++)await wait(160);
    await wait(400);
    await turn('ArrowLeft',840);
    const left=await take('rise-prone-left',840);
    await photo(left.name);
    await turn('ArrowRight',1680);
    const right=await take('rise-prone-right',1680);
    await photo(right.name);
    const [u,v,w]=right.position;
    report.reverseGrade=(v-y)/Math.hypot(x-u,z-w);
    assert.ok(Number.isFinite(report.reverseGrade)&&report.reverseGrade>.1&&left.hud.includes('静伏')&&
      right.hud.includes('静伏')&&left.side>.95&&right.side<-.95,'missing reverse samples');
    return;
  }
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

function summarize(frames){
  const flags=['occluded','compressed','faded','jump'];
  const count=flag=>frames.filter(f=>f.flags.includes(flag)).length;
  return {riskFrames:frames.filter(f=>f.flags.length).length,
    ...Object.fromEntries(flags.map(k=>[k,count(k)])),
    minDistance:Math.min(...frames.map(f=>f.motion.metrics.distance)),
    minOpacity:Math.min(...frames.map(f=>f.opacity)),
    minTerrainClearance:Math.min(...frames.map(f=>f.terrainClearance)),
    maxJump:Math.max(...frames.map(f=>f.motion.metrics.jump)),
    maxOcclusion:Math.max(...frames.map(f=>f.view.metrics.occlusion)),
    maxCoverage:Math.max(...frames.map(f=>f.view.metrics.coverage))};
}

async function main(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{control:{type:'boolean'},report:{type:'boolean'}}});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]),out=values.report?batch('scene'):null;
  const report={sha:fileSha(file),sources:sources.map(fileSha),control:!!values.control,errors:[],frames:[],reverse:[],
    risks:[],firstFailure:null,viewport:{width:1000,height:640},captures:{},phase:'open'};
  try{
    if(values.control)assert.equal(report.sha,controlSha,'expected frozen R8.2 control');
    const browser=await launch();
    try{
      report.browser=browser.version();
      for(const reverse of [false,true]){
        const ctx=await browser.newContext({viewport:report.viewport,serviceWorkers:'block'});
        try{await exercise(await open(ctx,file,report),report,out,reverse)}finally{await ctx.close()}
      }
    }finally{await browser.close()}
    assert.equal(fileSha(file),report.sha);
    assert.deepEqual(sources.map(fileSha),report.sources);
    assert.deepEqual(report.errors,[]);
    assert.equal(report.frames.length,114,'missing continuous samples');
    assert.equal(report.reverse.length,2,'missing independent reverse samples');
    report.summary=summarize(report.frames);
    report.pass=report.risks.length===0;
    if(values.control){
      assert.ok(report.summary.compressed&&report.summary.faded,'missed baseline compression');
      assert.ok(report.reverse[1].flags.length&&!report.reverse[0].flags.length,'missed reverse or false positive');
    }
    report.exitCode=values.control||report.pass?0:1;
  }catch(e){
    report.failure=String(e.stack||e).slice(0,900);
    report.exitCode=2;
  }finally{
    if(out)report.reportHash=put(out,'scene.json',JSON.stringify(report,null,2)+'\n');
    const reverse=report.reverse.map(f=>({name:f.name,flags:f.flags,distance:f.motion.metrics.distance,opacity:f.opacity,
      occlusion:f.view.metrics.occlusion,coverage:f.view.metrics.coverage}));
    console.log(JSON.stringify({...report,frames:report.frames.length,reverse,risks:report.risks.length,out}));
    process.exitCode=report.exitCode;
  }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
