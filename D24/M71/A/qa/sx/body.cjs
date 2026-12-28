// node qa/sx/body.cjs [--out=qa/sx/body] [--chrome=...] [--pw=...] [--ffmpeg=...]
// Private Q03/Q04 studio. Load the candidate HTML in memory, never instrument
// the playable artifact on disk. These clips do not measure live frame rate.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const arg=(key,def)=>process.argv.find(v=>v.startsWith('--'+key+'='))?.slice(key.length+3)||def;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const base=path.resolve(__dirname,'../..'),out=path.resolve(arg('out',path.join(__dirname,'body')));
const pw=arg('pw',process.env.PLAYWRIGHT_PATH||'playwright-core');
const chrome=arg('chrome',process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe');
const ffmpeg=arg('ffmpeg',process.env.FFMPEG_PATH||'ffmpeg');
const file=path.join(base,'dist/shuangxi.html'),html=fs.readFileSync(file,'utf8');
const seam='/* SX QA SEAM */';
if(html.split(seam).length!==2)throw Error('Missing or ambiguous QA seam in '+file);
const instrumented=html.replace(seam,()=>`window.bodyAPI={T,hero,poseSX,renderer,camera,scene,
 player,motion,sxAct,eyes,fieldKit,arms,legs,combat,muzzleSX,gun,torso};`);
const {chromium}=require(pw);
function studio(){
 const {T,hero,renderer,camera,poseSX,sxAct,motion,arms,legs,combat,gun,torso,muzzleSX}=window.bodyAPI;
 // Three cameras reuse the very same time sample. Only visible light and the
 // ground are added, no HUD, no audio, no status label or answer in the frame.
 const scene=new T.Scene();
 scene.background=new T.Color(0xcddcd6);
 const sun=new T.DirectionalLight(0xfff5e9,.73);
 sun.position.set(-3,5,3.5);
 scene.add(hero,sun,new T.HemisphereLight(0xfff9ee,0xffd8b8,.421));
 const floor=new T.Mesh(new T.PlaneGeometry(70,70),new T.MeshBasicMaterial({color:0xd4d9ac}));
 floor.rotation.x=-Math.PI/2;scene.add(floor);
 const shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({
  color:0x62431e,transparent:true,opacity:.18,depthWrite:false
 }));
 shadow.position.y=.004;shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 hero.visible=true;hero.position.set(0,0,0);hero.rotation.set(0,0,0);
 renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;
 camera.fov=31;camera.near=.05;camera.far=80;camera.zoom=1;
 camera.aspect=1;camera.updateProjectionMatrix();
 const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
 let trial,side,views,hz,metrics;
 window.startBody=name=>{
  trial=name;
  const technique=name==='motion';
  views=technique?[0,Math.PI/2,Math.PI]:[Math.PI-.28];
  side=technique?352:448;
  hz=technique?30:18;
  renderer.setSize(side*views.length,side,false);
  hero.rotation.y=0;
  Object.assign(sxAct,{yaw:null,turn:0,phase:0});
  Object.assign(motion,{t:0,p:0,run:0,move:0,aim:0,armed:0,low:0,x:0,z:0,stepping:false});
  for(const leg of legs)leg.contact352=null;
  Object.assign(combat,{weapon:0,drawU:-1,boltU:-1,reloadU:-1,kick:0});
  metrics={frames:0,maxArmError:0,maxGripError:0,maxBoreError:0};
  return {views:views.length,side,frames:technique?324:72,hz,playbackHz:technique?15:18}
 };
 window.frameBody=i=>{
  const t=i/hz,between=(a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
  const s={floor:()=>0};
  if(trial==='motion'){
   s.prone=between(.45,1.32,6.38,7.12)+between(7.94,8.25,9.49,10.31);
   s.crouch=between(6.4,6.95,7.28,7.64)+between(9.56,10.25,10.35,10.76);
   s.forward=between(1.31,1.58,2.49,2.7)-between(2.71,2.95,3.72,3.93);
   s.move=Math.abs(s.forward);s.urgency=between(7.75,7.92,8.31,8.74);
   s.aim=between(4.45,4.75,5.15,5.4);s.carry=t>=4.34&&t<5.44;
   s.pitch=.24*s.aim;s.recoil=between(4.89,4.93,4.95,5.1);
   s.wrap=t>5.45&&t<6.36?(t-5.45)/.91:0;
   s.pain=.7;s.bound=t>=6.36;
   hero.rotation.y=.57*between(3.53,4.04,4.18,4.55);
  }else if(trial!=='stable')s[trial]=1;
  poseSX(1/hz,s);hero.updateMatrixWorld(true);
  for(const arm of arms){
   const up=arm.elbow.distanceTo(arm.shoulder),down=arm.elbow.distanceTo(arm.paw.position);
   metrics.maxArmError=Math.max(metrics.maxArmError,Math.abs(up-.255),Math.abs(down-.266))
  }
  if(gun.visible){
   const grip=new T.Vector3(-.049,-.046,0).applyQuaternion(gun.quaternion).add(gun.position);
   metrics.maxGripError=Math.max(metrics.maxGripError,grip.distanceTo(arms[0].paw.position));
   if(s.aim===1&&!s.recoil){
    const bore=gun.getWorldDirection(new T.Vector3());
    const target=new T.Vector3(0,Math.sin(s.pitch),Math.cos(s.pitch)).applyQuaternion(hero.quaternion);
    metrics.maxBoreError=Math.max(metrics.maxBoreError,bore.distanceTo(target))
   }
   if(!muzzleSX().toArray().every(Number.isFinite))throw Error('Non-finite muzzle')
  }
  metrics.frames++;
  if(![metrics.maxArmError,metrics.maxGripError,metrics.maxBoreError].every(v=>v<1e-5))
    throw Error('Joint or sight error at frame '+i+' '+JSON.stringify(metrics));
  shadow.scale.set(.54+.11*(s.prone||0),.39+.71*(s.prone||0),1);
  renderer.setScissorTest(true);
  views.forEach((angle,j)=>{
   renderer.setViewport(j*side,0,side,side);renderer.setScissor(j*side,0,side,side);
   camera.position.set(6*Math.sin(angle),2.66,6*Math.cos(angle));camera.lookAt(0,1.43,0);
   renderer.render(scene,camera)
  });
  return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
 };
 window.readBody=()=>metrics
}
async function record(page,name,key){
 const meta=await page.evaluate(name=>window.startBody(name),name);
 const dest=path.join(out,key+'.mp4');
 const proc=spawn(ffmpeg,['-nostdin','-y','-loglevel','error','-f','image2pipe','-framerate',
  String(meta.playbackHz),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p',
  '-crf','16','-movflags','+faststart',dest],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const result=once(proc,'close');
 try{
  for(let i=0;i<meta.frames;i++){
   const data=Buffer.from(await page.evaluate(i=>window.frameBody(i),i),'base64');
   if(!data.length)throw Error('Missing render '+name+' frame '+i);
   if(!proc.stdin.write(data))await once(proc.stdin,'drain')
  }
 }finally{proc.stdin.end()}
 const [exit]=await result;
 if(exit)throw Error('FFmpeg failed '+exit);
 const metrics=await page.evaluate(()=>window.readBody());
 console.log(key,meta.frames+' frames',fs.statSync(dest).size+' bytes');
 return {name,key,...meta,...metrics,sha256:sha(fs.readFileSync(dest))}
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',route=>route.request().url()==='http://127.0.0.1/shuangxi.html'?
   route.fulfill({contentType:'text/html; charset=utf-8',body:instrumented}):route.abort());
  await page.goto('http://127.0.0.1/shuangxi.html');
  if(errors.length)throw Error(errors.join('\n'));
  await page.evaluate(studio);
  const trials=['stable','fatigue','cold','pain'];
  for(let i=trials.length-1;i>0;i--){
   const j=crypto.randomInt(i+1);
   [trials[i],trials[j]]=[trials[j],trials[i]]
  }
  const clips=[];
  for(const [i,name] of trials.entries())clips.push(await record(page,name,'Q04-'+String.fromCharCode(65+i)));
  clips.push(await record(page,'motion','Q03'));
  if(errors.length)throw Error(errors.join('\n'));
  fs.writeFileSync(path.join(out,'key.json'),JSON.stringify({candidate:sha(html),test:sha(fs.readFileSync(__filename)),
   browser:browser.version(),platform:process.platform,clips},null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
