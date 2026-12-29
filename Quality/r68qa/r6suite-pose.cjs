'use strict';
// Matched controls isolate look input from the normal crawl-to-idle animation.
// The original M71 pose assertions and their failures are separate artifacts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {fileSha,sha,read,put}=require('../../GameChecker/core/model.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const [hash,rawID,option]=process.argv.slice(2);
assert.match(hash,/^[a-f0-9]{64}$/);assert.match(rawID,/^R6-\d{14}-[a-f0-9]{8}-suite(?:Pose|Guard)Raw$/);
const {env,chromium}=environment(),root=path.dirname(home),j=path.join,e=j(root,'Quality/evidence');
const dir=j(e,rawID,rawID.endsWith('GuardRaw')?'game/qa/sx':'');
const raw=j(dir,'pose.json'),src=j(dir,'pose.cjs');
const candidate=process.argv[5]?fs.realpathSync(path.resolve(root,process.argv[5])):j(root,'D24R68/dist/river.html');
if(process.argv[5])assert.ok(candidate.startsWith(fs.realpathSync(j(root,'.m9-work'))+path.sep)&&path.basename(candidate)==='river.html');
const original=read(raw);assert.equal(original.sha256,hash);assert.equal(original.motions.length,12);
assert.deepEqual(original.errors,[]);
const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suitePose'+(option==='smoke'?'Smoke':''));
fs.mkdirSync(out);console.log(out);
const a='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
assert.equal(frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
function mount(){
 const ground=heightSX,render=renderer.render.bind(renderer);
 let draw=false;
 renderer.render=(...args)=>{if(draw)return render(...args)};
 window.startPose=([name,x,z,yaw,wound])=>{
  heightSX=ground;
  if(name==='step')heightSX=(u,v)=>ground(u,v)+(u< -26?(v>5.5?.32:v>4.15?.16:0):0);
  sx=freshSX();sxPage='';sxLast=sxWait=sxStamp=0;sxMute=true;
  sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;sxLog.length=0;sxTape.length=0;
  for(const e of sx.units)e.hp=0;
  const p=sx.player;
  Object.assign(p,{x,z,yaw,view:yaw,stance:0,prone:0,pain:wound?.6:0,hp:wound?52:76,health:wound?60:100,bound:!wound});
  dynamicSX(sx);
 };
 window.nextPose=([n,capture])=>{
   const frames=[];
   for(let i=0;i<n;i++){
    stepSX();sxAcc=SX_STEP;draw=capture&&i===n-1;sxRender(SX_STEP);draw=false;sxAcc=0;
    hero.updateWorldMatrix(true,true);
    const p=sx.player,dir=camera.getWorldDirection(V()),pose=[];
    // All local transforms, excluding the separately observed world root.
    hero.traverse(node=>{
      if(node===hero)return;
      for(const v of [...node.position.toArray(),...node.quaternion.toArray(),...node.scale.toArray()])pose.push(Math.round(v*1e7));
    });
    frames.push({tick:sx.tick,keys:[...sxKeys],x:p.x,z:p.z,yaw:p.yaw,view:p.view,pitch:p.pitch,stance:p.stance,
      prone:p.prone,move:p.move,blocked:!!bodyBlockedSX(p,p.x,p.z),hp:p.hp,visible:hero.visible,
      model:hero.position.toArray(),rotation:hero.quaternion.toArray(),nodes:pose.length/10,
      optical:Math.atan2(dir.x,dir.z),opticalPitch:Math.asin(-dir.y),camera:camera.position.toArray(),fov:camera.fov,
      pose:sx.tick>=68?pose:null});
   }
   return frames;
 };
}
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x)),max=(r,f)=>Math.max(...r.map(x=>Math.abs(f(x))));
const delta=(a,b)=>Math.hypot(...a.map((v,i)=>b[i]-v));
const docs={hash,baseline:a,tree:frozen(),policy:inputPolicy,driver:fileSha(__filename),legacy:{rawID,script:fileSha(src),result:fileSha(raw),failures:original.failures},trials:[]};
async function trial(browser,version,observe,fixtures){
 const html=fs.readFileSync(version==='B'?candidate:j(root,'D24R/dist/river.html'),'utf8');
 assert.equal(sha(html),version==='B'?hash:a);
 const url='http://pose-review.invalid/',body=html.replace('/* SX QA SEAM */',()=>';('+mount.toString()+')();');
 const ctx=await browser.newContext({viewport:{width:640,height:400},serviceWorkers:'block'}),errors=[];
 const page=await ctx.newPage(),rows=[];
 try{
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html;charset=utf-8',body}):r.abort());
  await page.goto(url);
  for(const f of fixtures){
   const [name,health]=f.id.split('/'),[,,x,z,,,,,yaw]=f.points[0],frames=[],screens=[];
   const snap=observe&&health==='healthy'&&(name==='window'||name==='truck');
   await page.evaluate(init=>startPose(init),[name,x,z,yaw,health==='wound']);
   const play=async(n,code,label)=>{
    if(code)await page.keyboard.down(code);
    for(const frame of await page.evaluate(data=>nextPose(data),[n,!!(snap&&label)])){
      if(frame.pose){frame.poseSHA=sha(JSON.stringify(frame.pose));delete frame.pose}
      frames.push(frame);
    }
    if(code)await page.keyboard.up(code);
    if(label&&snap){
      const file=version+'-'+name+'-'+label+'.jpg';
      const bytes=await page.screenshot({path:j(out,file),type:'jpeg',quality:89});
      screens.push({file,sha256:sha(bytes),tick:frames.at(-1).tick});
    }
   };
   await page.keyboard.press('KeyZ');await play(28);await play(20,'KeyW','forward');await play(20,'KeyS','back');
   await play(13,observe?'ArrowRight':null,'look');await play(30,null,'settled');
   assert.equal(frames.length,111);assert.equal(frames.at(-1).tick,111);assert.equal(frames[27].prone,1);
   rows.push({id:f.id,frames,screens});
  }
  assert.deepEqual(errors,[]);
  const file=version+(observe?'-look':'-control')+'.json';
  put(j(out,file),{version,observe,candidate:sha(html),instrumented:sha(body),errors,rows});
  return rows;
 }finally{await ctx.close()}
}
function summarize(look,ctrl,f){
 const rows=look.frames,still=ctrl.frames,w=rows.slice(28,48),s=rows.slice(48,68),start=rows[27],fw=w.at(-1),back=s.at(-1);
 const right=rows.slice(68,81),post=rows.slice(81),tail=rows.slice(68),end=right.at(-1);
 const obs=x=>x.view-back.view;
 const slope=1.94/30,expected=-13*slope;
 const stats={forward:Math.hypot(fw.x-start.x,fw.z-start.z),roundTrip:Math.hypot(back.x-start.x,back.z-start.z),
   backwards:(back.x-fw.x)*Math.sin(back.view)+(back.z-fw.z)*Math.cos(back.view),
   forwardYaw:max(w,r=>angle(r.yaw-start.yaw)),reverseYaw:max(s,r=>angle(r.yaw-fw.yaw)),
   observed:obs(end),expected,integrationError:max(right,r=>obs(r)+(r.tick-68)*slope),
   opticalYaw:angle(end.optical-back.optical),opticalError:max(tail,r=>angle(r.optical-r.view)),
   position:max(tail,r=>Math.hypot(r.x-back.x,r.z-back.z)),bodyYaw:max(tail,r=>angle(r.yaw-back.yaw)),
   modelPosition:max(tail,r=>delta(r.model,back.model)),modelRotation:max(tail,r=>delta(r.rotation,back.rotation)),
   stableLook:max(post,r=>angle(r.view-end.view)),stableOptical:max(post,r=>angle(r.optical-end.optical)),
   postCameraDrift:max(post,r=>delta(r.camera,end.camera)),postFov:max(post,r=>r.fov-end.fov),
   postPeakStep:max(post,r=>delta(r.camera,rows[r.tick-2].camera)),
   finalStep:delta(post.at(-1).camera,post.at(-2).camera),
   finalFiveSteps:max(post.slice(-5),r=>delta(r.camera,rows[r.tick-2].camera)),
   modelNodes:back.nodes,poseDifferences:tail.filter(t=>t.poseSHA!==still[t.tick-1].poseSHA).map(t=>t.tick),
   blocked:rows.filter(t=>t.blocked).map(t=>t.tick),legacyTurn:Math.abs(end.yaw-start.yaw)>.55,
   legacyB:f.points.filter(x=>['back','turn'].includes(x[0])).map(r=>[r[0],r[1],r[2],r[3],r[8]])};
 const z=stats;
 const checks={reverse:z.forward>.55&&z.roundTrip<.08&&z.backwards<-.55&&z.reverseYaw<1e-7&&s.every(t=>t.keys.includes('KeyS')),
   hold:tail.every(t=>t.prone===1&&t.stance===2)&&!z.blocked.length&&z.position<1e-7&&z.bodyYaw<1e-7,
   integrated:right.every(t=>t.keys.includes('ArrowRight'))&&z.integrationError<1e-7&&z.opticalError<1e-7,
   model:z.modelPosition<1e-7&&z.modelRotation<1e-7&&z.modelNodes>0&&z.poseDifferences.length===0,
   stable:post.every(t=>!t.keys.length)&&z.stableLook<1e-7&&z.stableOptical<1e-7&&z.postFov<1e-7};
 return {id:f.id,stats,checks};
}
withWorkspace(home,j(root,'.m9-work'),async()=>{
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 docs.browser=b.version();
 try{
  const fixtures=option==='smoke'?original.motions.slice(0,1):original.motions;
  for(const version of ['B','A']){
   const look=await trial(b,version,true,fixtures),control=await trial(b,version,false,fixtures);
   for(const [i,r] of look.entries()){
     const trial={version,...summarize(r,control[i],fixtures[i])};docs.trials.push(trial);
     if(option==='smoke'||version==='B'&&!Object.values(trial.checks).every(Boolean))console.log(JSON.stringify(trial));
   }
  }
 }finally{await b.close()}
 put(j(out,'checks.json'),docs);
 fs.copyFileSync(__filename,j(out,'driver.cjs'));
 put(j(out,'manifest.json'),Object.fromEntries(fs.readdirSync(out).map(n=>[n,fileSha(j(out,n))])));
 const t=docs.trials.filter(r=>r.version==='B'),ok=t.filter(r=>Object.values(r.checks).every(Boolean));
 console.log(ok.length+'/'+t.length);if(ok.length!==t.length)process.exitCode=1;
},{isolateTemp:true}).catch(e=>{console.error(e.stack);process.exitCode=2});

