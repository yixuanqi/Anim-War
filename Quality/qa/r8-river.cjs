'use strict';
// node Quality/qa/r8-river.cjs <repo-relative HTML> [--control]
// --control accepts only the frozen P4 hash and requires both original defects.
// Fresh prologue per stance. Only virtual inputs and read-only DOM / save
// probes plus geometry checks. Side photographs are for visual review.
const assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {open,candidate,advance,click,launch,fileSha,batch,put}=require('../../GameChecker/campaign/input.cjs');
const {campaignSlot,read}=require('./campaign.cjs');
const contactPath=require.resolve('../../GameChecker/v22/contact.mjs');
const contactUrl='data:text/javascript;base64,'+require('node:fs').readFileSync(contactPath).toString('base64');
const frozen='9ab544dbd17537a853e9eaa0bda261330a711910c5dd79a54e5df5a109700b67';
const report={driver:fileSha(__filename),gapLimit:.1,risks:[],
  contact:fileSha(contactPath),
  inputs:['./campaign.cjs','../../GameChecker/campaign/input.cjs'].map(name=>fileSha(require.resolve(name))),
  viewport:{width:1000,height:640},routes:[],errors:[],phase:'open'};

// Chromium read-only inspection of this test page's river frame. Query the
// existing scene instance without installing hooks in the game's render loop.
// Read the last rendered matrices without mutating or reposing anything.
async function attachGrip(p){
  const client=await p.context().newCDPSession(p);
  const send=(method,params)=>client.send(method,params);
  const {frameTree}=await send('Page.getFrameTree');
  const frames=frameTree.childFrames;
  assert.equal(frames.length,1);
  const contexts=[];
  client.on('Runtime.executionContextCreated',({context})=>contexts.push(context));
  await send('Runtime.enable');
  const contextId=contexts.find(c=>c.auxData.frameId===frames[0].frame.id&&c.auxData.isDefault)?.id;
  assert.ok(contextId,'missing river context');
  const {result}=await send('Runtime.evaluate',{contextId,expression:'THREE.Scene.prototype'});
  const {objects}=await send('Runtime.queryObjects',{prototypeObjectId:result.objectId});
  return async()=>{
    const reply=await send('Runtime.callFunctionOn',{objectId:objects.objectId,
      functionDeclaration:readGrip.toString(),arguments:[{value:contactUrl}],awaitPromise:true,returnByValue:true});
    assert.ok(!reply.exceptionDetails,reply.result.description);
    return reply.result.value;
  };
}

// Test proximity, not penetration depth. Sample the lower rear of the fixed
// pistol shell, excluding the muzzle, barrel and moving slide. Measure each
// side's closest approach in units of shell width. P4 had one spherical paw.
async function readGrip(url){
  const gun=this.map(s=>s.getObjectByName('胡桃木短枪')).find(Boolean);
  const torso=gun.parent.parent;
  const palm=torso.getObjectByName('palm-1')||torso.children.filter(o=>o.isMesh)[3];
  const fingers=palm.getObjectByName('curl-1');
  const shell=gun.children.find(o=>o.isMesh&&o.material.side===THREE.FrontSide);
  const objects=[palm,shell];
  for(const o of objects) {
    if(!o)throw Error('missing grip mesh');
    for(let a=o;a;a=a.parent)if(!a.visible)throw Error('hidden '+o.name);
  }
  const gp=shell.geometry.attributes.position,index=shell.geometry.index;
  const span=new THREE.Box3().setFromBufferAttribute(gp).getSize(new THREE.Vector3());
  const faces=[];
  for(let i=0;i<(index?.count??gp.count);i+=3){
    const point=j=>new THREE.Vector3().fromBufferAttribute(gp,index?index.getX(j):j);
    const face=new THREE.Triangle(point(i),point(i+1),point(i+2));
    const mid=face.getMidpoint(new THREE.Vector3());
    if(mid.y<0&&mid.z<span.z/5)faces.push(face);
  }
  let left=Infinity,right=Infinity;
  const v=new THREE.Vector3(),nearest=v.clone();
  for(const o of [palm,fingers].filter(o=>o?.visible)){
    const points=o.geometry.attributes.position;
    const transform=shell.matrixWorld.clone().invert().multiply(o.matrixWorld);
    for(let i=0;i<points.count;i++){
      v.fromBufferAttribute(points,i).applyMatrix4(transform);
      for(const f of faces){
        f.closestPointToPoint(v,nearest);
        const d=v.distanceTo(nearest)/span.x;
        if(nearest.x<-.25*span.x)left=Math.min(left,d);
        if(nearest.x>.25*span.x)right=Math.min(right,d);
      }
    }
  }
  // Independently test all visible rigid pistol parts against the entire
  // head. Exclude decorative back-face ink. Use only matrices computed by
  // the renderer. grip().gap exposes contact.mjs's triangle surfaceGap.
  const contact=await import(url);
  const parts=parent=>{
    const pieces=[];
    parent.traverseVisible(o=>{
      if(o.isMesh&&o.material.side!==THREE.BackSide)pieces.push(o);
    });
    return pieces;
  };
  const pistol=parts(gun),head=parts(torso.children[0]);
  if(pistol.length!==3||!head.length||head[0]!==torso.children[0].children[0])
    throw Error('review pistol or head topology');
  const headContact={pairs:0,parts:[],hits:[]};
  for(const [i,a] of pistol.entries()){
    const part=['body','slide','magazine'][i];
    for(const [j,b] of head.entries()){
      const hit=contact.intersect(a,b);
      headContact.pairs++;
      if(hit.hit)headContact.hits.push({part,mesh:j?'head-'+j:'face',...hit});
    }
    headContact.parts.push({part,faceGap:contact.grip(a,head[0]).gap});
  }
  return {left,right,fingers:!!fingers?.visible,headContact};
}

async function exercise(p,stance) {
  const {prefix,checkOther}=await campaignSlot(p);
  const row={stance,namespace:prefix,screens:[],grips:[]};
  report.routes.push(row);
  const phase=op=>{report.phase=[stance,op]};
  phase('new chapter');
  await click(p,'#journey');
  await click(p,'#cutSkip');
  const dom=p.frameLocator('#river');
  await dom.locator('[data-page=new]').waitFor({state:'visible'});
  await p.clock.runFor(192);
  await click(p,'[data-page=new]',dom);
  await advance(p,500);
  if(stance==='standing') {
    phase('Z');
    await p.keyboard.press('z');
    await advance(p,1200);
  }
  phase('read pistol geometry');
  const measure=await attachGrip(p);
  async function check(aim,ammo=4) {
    const hud=await dom.locator('body').evaluate(()=>{
      const ret=document.querySelector('#sxRet');
      return {text:document.body.innerText,locked:!!document.pointerLockElement,
        hidden:ret.hidden,aim:ret.classList.contains('aim'),blocked:ret.classList.contains('blocked')};
    });
    assert.ok(hud.locked,'missing virtual lock');
    assert.equal(hud.aim,aim);
    assert.equal(hud.hidden,!aim);
    if(aim)assert.ok(!hud.blocked,'blocked reticle');
    assert.match(hud.text,stance==='prone'?/静伏/:/站立/);
    assert.equal(Number(/手枪\s*(\d+)\s*\/\s*0/.exec(hud.text)?.[1]),ammo,hud.text);
    await checkOther();
  }
  async function shot(view) {
    const file=stance+'-'+view+'.jpg';
    const hash=put(report.output,file,await p.screenshot({type:'jpeg',quality:94}));
    row.screens.push({file,hash});
    const grip=await measure();
    assert.ok([grip.left,grip.right].every(Number.isFinite),'missing grip surfaces');
    assert.ok(grip.headContact.parts.every(part=>Number.isFinite(part.faceGap)),'missing face gap');
    const gap=Math.max(grip.left,grip.right);
    const reasons=[];
    if(gap>=report.gapLimit)reasons.push('grip gap');
    if(grip.headContact.hits.length)reasons.push('pistol intersects head');
    const risk=reasons.length>0;
    row.grips.push({view,...grip,gap,risk,reasons});
    if(risk)report.risks.push({stance,view,gap,file,reasons});
  }
  phase('aim');
  await check(false);
  await p.mouse.down({button:'right'});
  await advance(p,1000);
  await check(true);
  await shot('aim');
  phase('rotate left');
  await p.mouse.up({button:'right'});
  await advance(p,320);
  await p.keyboard.down('ArrowLeft');
  await advance(p,840);
  await p.keyboard.up('ArrowLeft');
  await check(false);
  await shot('side');

  // Opening the letter commits the current real pose and camera heading.
  phase('M save');
  await p.keyboard.press('m');
  await advance(p,200);
  const key=prefix+'prologue.banks.chapter.D';
  const bytes=await read(dom,key);
  assert.ok(['0','1'].includes(bytes[key]),'missing chapter slot');
  const {player,units}=JSON.parse(bytes[key+'.'+bytes[key]]);
  const {armed,hp,ammo,yaw,view}=player;
  row.saved={armed,hp,ammo,yaw,view,stance:player.stance,units:units.length};
  assert.equal(armed,true);
  assert.equal(player.stance,stance==='prone'?2:0);
  assert.equal(ammo,4);
  assert.equal(hp,52);
  assert.equal(units.length,18);
  assert.ok(Math.abs(Math.cos(view-yaw))<.2,'missing side angle');
  await checkOther();
  assert.deepEqual(await read(p,'animwar.shuangxi.'),{});

  phase('resume and fire');
  await p.keyboard.press('m');
  await advance(p,320);
  await p.mouse.down({button:'right'});
  await advance(p,1000);
  await check(true);
  await p.mouse.down({button:'left'});
  await advance(p,60);
  await p.mouse.up({button:'left'});
  await advance(p,300);
  await check(true,3);
  await shot('fired');
  await p.mouse.up({button:'right'});
  await advance(p,320);
  await check(false,3);
  row.fired=true;
}

async function main(){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{control:{type:'boolean'}}});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]);
  report.candidate=fileSha(file);
  report.output=batch('river');
  report.control=!!values.control;
  if(report.control)assert.equal(report.candidate,frozen,'wrong control');
  const browser=await launch();
  try{
    report.browser=browser.version();
    for(const stance of ['prone','standing']){
      report.phase=[stance,'open'];
      const ctx=await browser.newContext({viewport:report.viewport,serviceWorkers:'block'});
      try{
        const p=await open(ctx,file,report);
        try{
          await exercise(p,stance);
          assert.deepEqual(report.errors,[]);
        }catch(e){
          const image=await p.screenshot({type:'jpeg',quality:94}).catch(()=>null);
          if(image)report.failureHash=put(report.output,'failure.jpg',image);
          throw e;
        }
      }finally{await ctx.close()}
    }
    assert.equal(fileSha(file),report.candidate);
    assert.equal(fileSha(contactPath),report.contact);
    report.phase='pistol';
    report.pass=report.risks.length===0;
    if(report.control){
      assert.equal(report.risks.filter(r=>r.reasons.includes('grip gap')).length,6,'missed original grip gap');
      assert.ok(report.risks.some(r=>r.file==='prone-side.jpg'&&r.reasons.includes('pistol intersects head')),
        'missed original prone pistol contact');
    }else if(!report.pass){
      const first=report.risks[0];
      assert.fail(first.reasons.join(', ')+' at '+first.file);
    }
    report.phase='complete';
  }finally{await browser.close()}
}
module.exports={attachGrip};
if(require.main===module)main().catch(e=>{
  report.firstFailure={phase:report.phase,message:e.message};
  report.errors.push(String(e.stack||e));
}).finally(()=>{
  report.ok=!report.errors.length;
  report.exitCode=report.ok?0:1;
  const result=JSON.stringify(report,null,2)+'\n';
  if(report.output)put(report.output,'river.json',result);
  console.log(result);
  process.exitCode=report.exitCode;
});
