'use strict';
// Run from game/. Identical fixed eye, actor, optics for all four masks.
const fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const src=fs.readFileSync(process.argv[2]||'dist/shuangxi.html','utf8');
const sha=crypto.createHash('sha256').update(src).digest('hex');
function checkLines(){
 const errors=[],controlled=[],natural=[],shots=[],views=[];
 const check=(v,id,obj)=>{if(!v)errors.push({id,obj})};
 function reset(){
  sx=freshSX();sxPage='';sxWait=0;sxStamp=0;sxMute=true;sxLog.length=0;sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;
  dynamicSX(sx);
 }
 const target=()=>({...sx.player,x:-13.45,z:0,prone:0,crouch:0,stance:0,pitch:0,view:Math.PI/2,yaw:Math.PI/2});
 function probe(shut,park,photos){
  const p=target(),e={...sx.units.find(u=>u.id==='clerk'),mode:'duty',x:15,z:0,yaw:-Math.PI/2};
  const a=eyeSX(e),q=targetSX(p),ray=traceSX(a,q),chest=traceSX(a,targetSX(p,false));
  const visible=seeSX(e,p),back=seeSX({...e,yaw:Math.PI/2},p),logs=seeSX(e,{...p,x:-20.6,z:3.6});
  const door=blockSX(-12,0,2.4)?.id,truck=blockSX(0,0,2.4)?.id;
  const optics=traceSX(q,a,.13),bullet=traceSX(q,a);
  const m=V(14.65,.66,0),s=firePathSX(a,q.clone().sub(a).normalize(),m);
  const r={tick:sx.tick,shut,park,eye:a.toArray(),target:q.toArray(),ray:ray.id,torso:chest.id,visible,door:door||'',truck:truck||'',back,logs,camera:optics.id,bullet:bullet.id,sill:{line:s.aim.id,hit:s.hit.id,warning:s.near}};
  check(ray.id===(park?'truck':shut?'door':''),'sight',r);
  check(!!visible===(!shut&&!park)&&!back&&!logs,'recognition',r);
  check((door==='door')===shut&&(truck==='truck')===park,'collision',r);
  check(optics.id===(shut?'door':park?'truck':'')&&bullet.id===optics.id,'camera & bullet',r);
  check(s.hit.id==='scale-window'&&s.near,'sill blocks muzzle',r);
  if(photos){
   sxRender(.016);hero.visible=false;
   // The four optical controls include only the observer, eliminating bystander silhouettes.
   dutyPropsSX.visible=false;
   for(const [id,actor] of dutyActorsSX)actor.root.visible=id==='clerk';
   camera.position.set(-16.8,1.65,0);camera.lookAt(15,1.65,0);camera.fov=42;camera.updateProjectionMatrix();
   renderer.render(scene,camera);views.push({name:'mask-'+Number(shut)+Number(park)+'.jpg',url:canvas.toDataURL('image/jpeg',.90)});
   r.drawn={door:doorSX.position.toArray(),truck:truckSX.visible};
   check(truckSX.visible===park&&(doorSX.position.x===-12)===shut,'render',r)
  }
  return r
 }
 for(const shut of [true,false])for(const park of [true,false]){
  reset();
  if(!shut)Object.assign(sx.door,{phase:'bed',x:2.6,z:11.6,y:.56,tilt:Math.PI/2});
  if(!park)Object.assign(sx.truck,{x:34,z:6.2,phase:'gone'});
  dynamicSX(sx);controlled.push(probe(shut,park,true))
 }
 reset();
 for(const [t,shut,park] of [[172,true,true],[228,false,true],[380,false,false]]){
  for(let i=sx.tick;i<t*30;i++)stepSX();
  let r=probe(shut,park,false);r.actual=[sx.door.phase,sx.truck.phase];
  const clerk=sx.units.find(e=>e.id==='clerk');
  r.actualClerk=[clerk.x,clerk.z,clerk.yaw,seeSX(clerk,target())];
  check(sx.tick===t*30&&(sx.door.phase==='shut')===shut&&(sx.truck.phase==='parked')===park,'natural schedule',r);
  if(!park){
   check(r.actualClerk[3]>0,'natural clerk returns',r);
   Object.assign(sx.player,target());
   // Only place the player after the natural transport finishes. No heat or confirmation is injected.
   for(let i=1;i<=120;i++){
    stepSX();
    if(clerk.mode==='contact'){r.confirmFrames=i;break}
   }
   check(!!r.confirmFrames,'clerk confirms at real window',r)
  }
  natural.push(r)
 }
 // A synthetic range replaces only the physical props. Aim, animated pistol, collision,
 // trigger, warning and hit handling all use the same code as the candidate.
 const scenery=solidsSX.slice();
 for(const stance of [0,1,2])for(const [name,depth] of [['window',1.4],['wall',2.7],['truck-side',4],['far-top',8.3]])for(const distance of [13,21])for(const off of [-.04,.04,.6]){
  reset();const p=sx.player;
  Object.assign(p,{x:0,z:0,view:Math.PI,yaw:Math.PI,pitch:0,aim:1,armed:true,stance,prone:+(stance===2),crouch:+(stance===1)});
  hero.position.set(0,0,0);hero.rotation.y=p.yaw;hero.visible=true;
  sxAct.yaw=p.yaw;sxAct.turn=0;motion.t=0;
  for(let k=0;k<45;k++)poseSX(1/30,{...p,carry:true,pitch:0,recoil:0,floor:heightSX});
  poseSX(0,{...p,carry:true,pitch:0,recoil:0,floor:heightSX});
  const m=muzzleSX(),cam=m.clone().add(V(.45,.65,2.2)),q=m.clone().add(V(0,0,-distance));
  camera.position.copy(cam);camera.lookAt(q);camera.updateMatrixWorld();
  for(const e of sx.units)e.gone=true;
  const enemy=sx.units[0];Object.assign(enemy,{x:m.x,z:q.z+.92,gone:false});
  solidsSX.length=0;transientSX.length=0;
  solidsSX.push(solidSX(m.x,m.y,q.z-.05,5,5,.1,'backstop'));
  if(name==='truck-side')solidsSX.push(solidSX(m.x-off-1,m.y,m.z-depth,2,3,.13,name));
  else {
   solidsSX.push(solidSX(m.x,m.y-off-1.5,m.z-depth,4,3,.13,name));
   if(name==='window')solidsSX.push(solidSX(m.x,m.y+2.7,m.z-depth,4,3,.13,'lintel'));
  }
  const fp=firePathSX(cam,camera.getWorldDirection(V()),m),hp=enemy.hp;
  shotSX();const entry=sxLog.find(u=>u.type==='pistol')?.detail;
  const row={stance,name,distance,offset:off,cam:cam.toArray(),intersection:fp.aim.point.toArray(),...entry,damage:hp-enemy.hp,tip:sxTip};
  const blocked=off<0;
  check(entry&&entry.aim==='backstop'&&entry.hit===(blocked?name:enemy.id)&&entry.near===blocked&&row.damage===(blocked?0:53)&&sxTip.includes('枪口受阻')===blocked,'shot',row);
  shots.push(row)
 }
 solidsSX.splice(0,solidsSX.length,...scenery);sxPage='start';return {controlled,natural,shots,errors,views}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:450}});
  const pageErrors=[];page.on('pageerror',e=>{console.error(e.message);pageErrors.push(e.message)});
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:src.replace('/* SX QA SEAM */',()=>('window.checkLines='+checkLines.toString()+';'))}));
  await page.goto('http://sx-lines.test/');
  const {views,...res}=await page.evaluate(()=>window.checkLines());
  for(const {name,url} of views)fs.writeFileSync('qa/sx/'+name,Buffer.from(url.split(',')[1],'base64'));
  fs.writeFileSync('qa/sx/lines.json',JSON.stringify({sha256:sha,browser:browser.version(),pageErrors,...res},null,1));
  console.log({sha256:sha,controlled:res.controlled.length,natural:res.natural.length,shots:res.shots.length,errors:res.errors.length});
  if(pageErrors.length||res.errors.length){process.exitCode=1;console.log(JSON.stringify(res.errors).slice(0,2600))}
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
