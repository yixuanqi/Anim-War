'use strict';
// node Quality/qa/r71film.cjs --trial
// node Quality/qa/r71film.cjs <exact SHA256 of D24R71/dist/river.html>
// A trial lives in its own evidence directory. Never overwrite a release movie.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {chromium,env}=environment();Object.assign(process.env,env);
assert.deepEqual(inputPolicy,{headless:true,input:'playwright',pointerLock:'virtual-v1'});
const root=path.resolve(__dirname,'../..'),argument=process.argv[2],trial=argument==='--trial';
const files=['D24R69',trial?'.m9-work/r71-sim':'D24R71'].map(d=>path.join(root,d,'dist/river.html'));
const hashes=files.map(file=>fileSha(file));
assert.equal(hashes[0],'6fe08a5c1f584a311ffad22e5fb79589dea84e3874bab92451f4e27ed3bbca0e');
if(!trial)assert.equal(hashes[1],argument,'Check the build hash before exporting');
for(const [i,file] of files.entries())assert.equal(JSON.parse(fs.readFileSync(path.resolve(file,'../../build.json'))).hash,hashes[i]);
const id='R71-'+hashes[1].slice(0,8)+'-film-'+Date.now(),dir=path.join(root,'Quality/evidence',id);
const video=path.join(dir,'patrol.mp4'),target=path.join(root,'D24R71/dist/patrol.mp4');
if(!trial)assert.ok(!fs.existsSync(target),'The release movie already exists');
fs.mkdirSync(dir);console.log(id);
const rate=trial?64:16,record={id,hashes,trial,inputPolicy,driver:fileSha(__filename),sampleMs:rate,errors:[],frames:[],chapters:[]};
const frameWidth=776,frameHeight=644;
// Two spawn positions. Combat and perception stay on the normal game camera;
// the second lens only repaints an already simulated pose, in world axes.
function observe(){
 const lens=new T.PerspectiveCamera(38,1,camera.near,camera.far);
 let wolf;
 window.filmStart=who=>{
  const d=freshSX(),p=d.player,porter=who==='man';
  wolf=d.units.find(e=>e.id===who);
  Object.assign(p,{x:81,z:15,yaw:PI,view:PI,pitch:.37,stance:porter?0:2,prone:porter?0:1,crouch:0});
  Object.assign(wolf,{x:81,z:porter?4:-12,yaw:0});
  beginSX(d);
  if([p,wolf].some(e=>blockSX(e.x,e.z,2,.57))||traceSX(eyeSX(wolf),targetSX(p)).id)
   throw Error('These observation points no longer form a clear sight line');
  return {who,start:[wolf.x,wolf.z],player:[p.x,p.z],role:wolf.role,range:gapSX(wolf,p)}
 };
 window.filmFrame=angle=>{
  const actor=dutyActorsSX.get(wolf.id),center=actor.root.position.clone();
  lens.aspect=canvas.width/canvas.height;lens.updateProjectionMatrix();
  lens.position.copy(center).add(V(5.45*sin(angle),1.5,5.45*cos(angle)));
  lens.lookAt(center.add(V(0,1.37,0)));
  const old=scene.background;
  try{
   // Keep the CSS sky's blue behind transparent fragments when writing JPEG.
   if(!old)scene.background=new T.Color(0xafddf5);
   renderer.render(scene,lens);
   return {jpeg:canvas.toDataURL('image/jpeg',.95),tick:sx.tick,range:+gapSX(wolf,sx.player).toFixed(3),
    mode:wolf.mode,walk:!!wolf.speed,fire:!!wolf.flash,shots:wolf.shots||0,gun:actor.rifle.visible}
  }finally{scene.background=old}
 };
 window.filmEnd=()=>({ammo:sx.player.ammo,health:wolf.hp,events:sxLog.filter(e=>['hear','notice','confirm','shot'].includes(e.type))})
}
async function loadGame(browser,src){
 const ctx=await browser.newContext({viewport:{width:frameWidth,height:frameHeight},deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await ctx.newPage(),url='https://animwar.invalid/river.html';
 page.on('pageerror',e=>record.errors.push(e.message));
 const html=fs.readFileSync(src,'utf8'),seam='/* SX QA SEAM */';
 assert.equal(html.split(seam).length,2);
 const body=html.replace(seam,()=> '('+observe.toString()+')()');
 await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body}):r.abort());
 await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
 await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
 await page.goto(url);await page.clock.runFor(128);
 await page.locator('[data-page=new]').first().click({force:true});await page.clock.runFor(240);
 return page
}
// The compositor is a third isolated page. It only typesets the original
// camera images and their observed labels. It never issues game actions.
async function caption({shots,who,elapsed,end}){
 const surface=document.querySelector('canvas'),c=surface.getContext('2d',{alpha:false});
 const paper='#faf3d8',muted='#bad1bf',gold='#f2c372',green='#172e29';
 const words=(s,x,y,size,color=paper,bold=false,right=false)=>{
  c.fillStyle=color;c.font=(bold?'700 ':'500 ')+size+'px "Microsoft YaHei",sans-serif';
  c.textAlign=right?'right':'left';c.fillText(s,x,y)
 };
 const line=(x,y,w,h,tone)=>{c.fillStyle=tone;c.fillRect(x,y,w,h)};
 const patrol=who==='guard',n=patrol?'01':'02';
 line(0,0,1600,900,green);line(0,0,1600,88,'#10231f');
 words('归途',26,59,43,gold,true);line(136,25,2,39,'#496353');
 words(n,166,58,29,gold,true);
 words(patrol?'警卫闻声搜索':'辎重兵遇袭',220,59,36,paper,true);
 words('同起点 · 同输入      观察镜头      0.5 × 慢放',1574,56,25,muted,false,true);
 const frames=await Promise.all(shots.map(async shot=>{const img=new Image();img.src=shot.jpeg;await img.decode();return img}));
 for(const [i,shot] of shots.entries()){
  const x=i?806:18,lbl=i?'新版   R7.1':'旧版   R6.9',tone=i?gold:muted;
  const state=patrol?(shot.fire?'射击':shot.mode==='contact'?'举枪':shot.mode==='notice'?'辨认':shot.walk?'搜索':'听声'):
   shot.walk?(shot.range>11?'后撤':'靠近'):shot.mode==='notice'?'辨认':
   shot.mode==='contact'?'呼警':shot.range>11?'警戒':'听声';
  line(x,106,5,28,tone);words(lbl,x+16,131,29,tone,true);
  words(state+'      距兔兵 '+shot.range.toFixed(1)+' 米',x+766,131,26,paper,false,true);
  c.drawImage(frames[i],x,150,776,644)
 }
 line(18,808,1564,4,'#39564b');line(18,808,1564*elapsed/end,4,gold);
 const story=patrol?
  elapsed<=2304?'兔兵在 27 米外朝地面开了一枪。留意警卫的肩膀、枪口和脚步。':
  elapsed<=3800?'兔兵起身。警卫停下脚步，辨认前方的人影。':
  '确认目标后，警卫举枪射击。留意枪托和肩膀之间的距离。':
  elapsed<1600?'兔兵在 11 米外开枪。搬运兵没有配枪，留意他的手势和移动方向。':
  '旧版搬运兵空手逼近。新版搬运兵举手示警，随后撤离。';
 words(story,26,866,29,paper);
 words((elapsed/1000).toFixed(2)+'  /  '+(end/1000).toFixed(2)+' 秒',1574,866,24,muted,false,true);
 return surface.toDataURL('image/jpeg',.95).split(',')[1]
}
async function shoot(browser,encoder){
 const games=await Promise.all(files.map(f=>loadGame(browser,f)));
 const comp=await (await browser.newContext({serviceWorkers:'block'})).newPage();
 await comp.setContent('<canvas width="1600" height="900"></canvas>');
 for(const who of ['guard','man']){
  const end=who==='guard'?6144:3968;
  const start=await Promise.all(games.map(p=>p.evaluate(id=>filmStart(id),who)));
  assert.deepEqual(start[0],start[1]);
  await Promise.all(games.map(p=>p.keyboard.press('Space')));
  const frames=[];
  for(let elapsed=rate;elapsed<=end;elapsed+=rate){
   const angle=who==='guard'&&elapsed>1536&&elapsed<=2304?1.48:
    who==='guard'&&elapsed>3776&&elapsed<=5184?-1.2:-.09;
   const shots=await Promise.all(games.map(async p=>{
    await p.clock.runFor(rate);
    if(who==='guard'&&elapsed===2304)await p.keyboard.press('z');
    return p.evaluate(a=>filmFrame(a),angle)
   }));
   assert.equal(shots[0].tick,shots[1].tick,'Simulation clocks must agree');
   const meta={who,elapsed,angle,samples:shots.map(({jpeg,...data})=>data)};
   record.frames.push(meta);frames.push(meta);
   const bytes=Buffer.from(await comp.evaluate(caption,{shots,who,elapsed,end}),'base64');
   if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');
   if([1024,1984,2944,4160,5056,6016].includes(elapsed))
    fs.writeFileSync(path.join(dir,who+'-'+elapsed+'.jpg'),bytes);
   if(elapsed%1024===0)console.log(who,elapsed,shots.map(s=>[s.tick,s.range,s.mode]))
  }
  const after=await Promise.all(games.map(p=>p.evaluate(()=>filmEnd())));
  record.chapters.push({start,after});
  for(const data of after){
   assert.ok(data.ammo===3&&data.health===80);
   assert.ok(data.events.some(e=>e.type==='hear'&&e.detail.who===who));
   assert.ok(data.events.some(e=>e.type==='confirm'&&e.detail===who))
  }
  if(who==='guard'){
   assert.ok(frames.every(f=>f.samples.every(x=>x.gun)));
   assert.ok(frames.at(-1).samples.every(x=>x.shots>0))
  }else{
   assert.ok(frames.every(f=>f.samples.every(x=>!x.gun&&!x.shots)));
   const [a,b]=frames.at(-1).samples;assert.ok(a.range<start[0].range&&b.range>start[1].range)
  }
 }
}
async function main(){
 const ffmpeg=env.FFMPEG_PATH||'ffmpeg';
 const encoder=spawn(ffmpeg,['-v','error','-n','-nostdin','-f','image2pipe','-framerate','1000/'+(2*rate),'-vcodec','mjpeg','-i','pipe:0',
  '-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-threads','3','-crf','16','-movflags','+faststart',video],
  {windowsHide:true,env,stdio:['pipe','ignore','pipe']});
 let browser;
 encoder.stderr.on('data',d=>record.errors.push(String(d)));encoder.stdin.on('error',e=>record.errors.push(e.message));
 const done=once(encoder,'close');
 try{
  browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  await shoot(browser,encoder);
 }catch(e){record.errors.push(e.stack)}
 finally{encoder.stdin.end();if(browser)await browser.close()}
 const [exit]=await done;
 try{
  assert.equal(exit,0);assert.equal(record.frames.length,10112/rate);
  const validation=spawnSync(ffmpeg,['-v','error','-nostdin','-i',video,'-map','0:v','-f','null','-'],{windowsHide:true,env,encoding:'utf8'});
  assert.equal(validation.status,0,validation.stderr);
  if(!trial)assert.deepEqual(files.map(f=>fileSha(f)),hashes);
  record.movie={width:1600,height:900,seconds:20.224,sound:false,hash:fileSha(video)};
  if(!trial&&!record.errors.length)fs.copyFileSync(video,target,fs.constants.COPYFILE_EXCL)
 }catch(e){record.errors.push(e.stack)}
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(record,null,2));
 console.log(id,record.movie,record.errors);
 if(record.errors.length)process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=2});
