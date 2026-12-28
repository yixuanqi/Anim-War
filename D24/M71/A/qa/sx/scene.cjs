// Same camera for the transport sequence. Recreate a tight parapet/shoulder camera on both builds.
const fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
function expose(which){
 $('#sx').hidden=true;sxMute=true;sxPage='';sxStamp=99999;sx=freshSX();dynamicSX(sx);
 let p=sx.player;
 if(which==='wall'){
  Object.assign(p,{x:3,z:14.1,prone:0,stance:0,view:Math.PI,yaw:Math.PI,pitch:.1});
  sxRender(.02);let dist=camera.position.distanceTo(hero.position.clone().add(V(0,1.89,0)));
  sxPage='start';return {dist,visible:hero.visible,occludes:hero.visible&&dist<2.3}
 }
 if(which==='pose'){
  Object.assign(p,{x:11,z:16.83,prone:0,stance:0,view:Math.PI,yaw:Math.PI,pitch:.1});
  actionSX('KeyQ');for(let i=0;i<31;i++)stepSX();
  sxRender(.02);sxPage='start';return {dropped:p.prone===1,position:[p.x,p.z]}
 }
 sxPage='start';
 window.atMark=n=>{
  sxPage='';while(sx.tick<n)stepSX();sxRender(.02);
  hero.visible=false;camera.position.set(-7.8,4.48,10);camera.fov=56;camera.lookAt(-4.5,1,.15);
  camera.updateProjectionMatrix();renderer.render(scene,camera);sxPage='start';
  return {tick:sx.tick,clock:timeSX(),door:sx.door.phase,truck:sx.truck.phase,loaded:sx.truck.loaded,crew:sx.units.map(e=>[e.id,e.job,e.gone])}
 }
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const evidence=[],errors=[];
 try{
  for(const [which,file] of [['before',process.argv[2]||'../D23-blind.html'],['after','dist/shuangxi.html']]){
   const pg=await b.newPage({viewport:{width:920,height:530}});
   pg.on('pageerror',e=>errors.push(e.message));
   const raw=fs.readFileSync(file,'utf8'),hash=crypto.createHash('sha256').update(raw).digest('hex');
   await pg.route('**/*',r=>r.fulfill({contentType:'text/html',body:raw.replace('/* SX QA SEAM */',()=>('window.poseCheck='+expose.toString()+';'))}));
   await pg.goto('http://sx-camera.test/');
   const shot=k=>pg.screenshot({path:'qa/sx/'+k+'.jpg',quality:87});
   const wall=await pg.evaluate(()=>window.poseCheck('wall'));await shot('wall-'+which);
   const pose=await pg.evaluate(()=>window.poseCheck('pose'));await shot('drop-'+which);
   const marks=[];
   if(which==='after'){
    await pg.evaluate(()=>window.poseCheck('transport'));
    for(let n of [360,5500,5690,6070,6582,10836,11340]){
     marks.push(await pg.evaluate(t=>window.atMark(t),n));await shot('yard-'+n)
    }
    if(!pose.dropped||wall.occludes||marks.at(-1).truck!=='gone')errors.push('scene check failed')
   }
   evidence.push({which,hash,wall,pose,marks});console.log({which,wall,pose});
   await pg.close()
  }
 }finally{
  fs.writeFileSync('qa/sx/scene.json',JSON.stringify({evidence,errors},null,2));await b.close()
 }
 if(errors.length){console.log(errors);process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1})
