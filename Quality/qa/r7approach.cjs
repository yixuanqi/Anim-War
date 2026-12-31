'use strict';
// R7: A heard shot, approach, recognition and response. No writes to gameplay,
// saved games or input drivers. Observer cameras never affect the shooting ray.
// Usage: node Quality/qa/r7approach.cjs D24R69
//        node Quality/qa/r7approach.cjs D24R7 R7-...-approach-...
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha,sha}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const {chromium,env}=environment();
Object.assign(process.env,env);
const [target,baseline]=process.argv.slice(2);
assert.ok(['D24R69','D24R7'].includes(target));
assert.deepEqual(inputPolicy,{headless:true,input:'playwright',pointerLock:'virtual-v1'});
const root=path.resolve(__dirname,'../..'),evidence=path.join(root,'Quality/evidence');
const source=path.join(root,target,'dist/river.html'),hash=fileSha(source);
const oldHash='6fe08a5c1f584a311ffad22e5fb79589dea84e3874bab92451f4e27ed3bbca0e';
if(target==='D24R69')assert.equal(hash,oldHash);
const id='R7-'+hash.slice(0,8)+'-approach-'+Date.now(),dir=path.join(evidence,id);
const f=name=>path.join(dir,name);
// Only the QA seam in the HTTP response is instrumented. Use normal chapter
// perception, movement, duty, pose and firing. No artificial fact or mode.
function observe(){
 let u,rows;
 const q=n=>Number(n.toFixed(5));
 const arr=v=>v.toArray().map(q);
 const cameraQA=new T.PerspectiveCamera(40,camera.aspect,camera.near,camera.far);
 window.approachSetup=id=>{
  const d=freshSX(),p=d.player,man=id==='man';
  u=d.units.find(e=>e.id===id);rows=[];
  Object.assign(p,{x:78,z:18,yaw:Math.PI,view:Math.PI,pitch:.37,stance:man?0:2,prone:man?0:1,crouch:0});
  Object.assign(u,{x:78,z:man?7:-9,yaw:0});
  if([p,u].some(e=>blockSX(e.x,e.z,2,.57)))throw Error('Blocked spawn');
  if(u.riding||u.gone||u.mode!=='duty'||u.hp!==80)throw Error('Invalid role');
  motionObserverSX=dt=>{
   const a=dutyActorsSX.get(u.id),r=a.rifle;
   const dir=V(0,0,1).applyQuaternion(r.quaternion);
   const boots=a.arms.map(arm=>({local:arr(arm.bootSX.position),world:arr(arm.bootSX.getWorldPosition(V()))}));
   const grip=a.arms.map(({s,paw})=>q((s<0?V(-.026,-.058,0):V(.045,-.065,.363)).applyQuaternion(r.quaternion).add(r.position).distanceTo(paw.position)));
   let count=0;r.traverseVisible(o=>{if(o.isMesh)count++});
   rows.push({tick:d.tick,t:q(d.sec),dt:q(dt),mode:u.mode,speed:q(u.speed),yaw:q(a.root.rotation.y),
    root:arr(a.root.position),boots,range:q(gapSX(u,p)),shot:u.shots||0,gun:!!(a.root.visible&&r.visible&&count),
    dir:arr(dir),grip,life:u.hp,ammo:p.ammo,stance:p.stance})
  };
  beginSX(d);
  return {id:u.id,role:u.role,start:[u.x,u.z],player:[p.x,p.z],range:gapSX(u,p),height:q(floorAtSX(u)),hp:u.hp,job:u.job}
 };
 window.approachEnd=()=>({rows,events:sxLog.filter(e=>['hear','pistol','notice','confirm','report','shot','lost','resume'].includes(e.type))});
 window.approachFrame=side=>{
  const a=dutyActorsSX.get(u.id),at=a.root.position.clone();
  // An independent, fixed world bearing. Never follow the soldier's yaw. The
  // normal camera, viewport and aspect are preserved, as are actors and inputs.
  cameraQA.far=camera.far;cameraQA.aspect=canvas.width/canvas.height;cameraQA.updateProjectionMatrix();
  cameraQA.position.copy(at).add(side?V(4.89,1.42,.6):V(-.58,1.42,4.93));
  cameraQA.lookAt(at.add(V(0,1.31,0)));
  try{
   renderer.render(scene,cameraQA);
   return {jpg:canvas.toDataURL('image/jpeg',.87).split(',')[1],tick:sx.tick,step:rows.length-1,side:!!side,mode:u.mode,range:q(gapSX(u,sx.player))}
  }finally{renderer.render(scene,camera)}
 }
}
const seam='/* SX QA SEAM */',text=fs.readFileSync(source,'utf8');
assert.equal(text.split(seam).length,2);
const probe=text.replace(seam,()=> '('+observe.toString()+')();');
const result={id,target,hash,driver:fileSha(__filename),probe:sha(probe),tree:frozen(),inputPolicy,
 specification:'Fresh chapter, flat ground. Only the rabbit and the observed unit are positioned. A ground shot via Space at time 0, player stands with Z after 2304 ms for the guard. World-facing front/side observer images, game camera unchanged. Not a live frame rate test.',
 checks:[],marks:{},errors:[]};
assert.equal(result.tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
fs.mkdirSync(dir);
console.log(id);
const check=(name,ok)=>result.checks.push({name,ok:!!ok});
const captures=[];
async function play(b){
 const ctx=await b.newContext({viewport:{width:768,height:432},deviceScaleFactor:1,serviceWorkers:'block'});
 try{
 const p=await ctx.newPage(),wait=n=>p.clock.runFor(n);
 p.on('pageerror',e=>result.errors.push(e.message));
 p.setDefaultTimeout(15000);
 const url='https://animwar.invalid/river.html';
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:probe}):route.abort());
 await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
 await p.goto(url);await wait(128);
 const button=await p.locator('[data-page=new]').first().boundingBox();
 await p.mouse.click(button.x+button.width/2,button.y+button.height/2);await wait(240);
 for(const name of ['man','guard']){
  const start=await p.evaluate(name=>approachSetup(name),name);
  await p.keyboard.press('Space');
  const step=64,clock=name==='guard'?6144:3968;
  for(let ms=step;ms<=clock;ms+=step){
   await wait(step);
   if(name==='guard'&&ms===2304)await p.keyboard.press('z');
   {
    const side=name==='guard'?(ms>1536&&ms<=2304||ms>3584&&ms<=4864):ms>2048;
    const frame=await p.evaluate(side=>approachFrame(side),side);
    captures.push({...frame,ms,name});
    if([192,1024,1792,2112,2944,3456,4224,5184].includes(ms))
     fs.writeFileSync(f(name+'-'+ms+'.jpg'),Buffer.from(frame.jpg,'base64'));
    if(ms===512||ms===3456)await p.screenshot({path:f(name+'-player-'+ms+'.jpg'),type:'jpeg',quality:89})
   }
  }
  const measure=await p.evaluate(()=>approachEnd());
  result.marks[name]={...measure,start};
  const {rows,events}=measure;
  console.log(name,rows.length,rows.filter((r,i)=>!i||rows[i-1].mode!==r.mode).map(r=>[r.tick,r.mode,r.range]),'final',rows.at(-1)?.range);
  console.log(events.map(e=>[e.tick,e.type,e.detail?.who||e.detail?.hit||e.detail]));
  check(name+' heard a real miss',events.some(e=>e.type==='hear'&&e.detail?.who===name&&e.detail?.what==='gun')&&rows.at(-1)?.ammo===3&&rows.every(r=>r.life===80));
  check(name+' saw and confirmed',events.some(e=>e.type==='notice'&&e.detail===name)&&events.some(e=>e.type==='confirm'&&e.detail===name));
  check(name+' sequence complete',rows.length>=clock/16-1&&rows.at(-1).t>=clock/1000-.08);
  assess(name,rows,start)
 }
 }finally{await ctx.close()}
}
function assess(name,rows,start){
 const z=result.marks[name].metrics={};
 const min=a=>Math.min(...a),max=a=>Math.max(...a),fraction=a=>a.filter(Boolean).length/Math.max(1,a.length);
 z.minRange=min(rows.map(r=>r.range));z.finalRange=rows.at(-1).range;
 if(name==='man'){
  z.closure=start.range-z.minRange;
  check('porter does not close on a known threat empty-handed',z.closure<=.33);
  check('porter stays unarmed and never fires',rows.every(r=>!r.gun&&!r.shot));
  check('porter backs off after confirmation',z.finalRange>=start.range+1);
 }else{
  const search=rows.filter(r=>r.mode==='search'&&r.speed>2.6),walking=search.filter(r=>r.tick>=search[0]?.tick+10);
  const contact=rows.filter(r=>r.mode==='contact'),aim=contact.filter(r=>r.tick>=contact[0]?.tick+12);
  z.walkingFrames=walking.length;z.aimFrames=aim.length;
  z.peakGripError=max(rows.map(r=>max(r.grip)));
  z.searchMinGunX=min(walking.map(r=>r.dir[0]));
  z.aimMaxError=max(aim.map(r=>Math.acos(Math.min(1,Math.max(-1,r.dir[2])))));
  z.dualAirFraction=fraction(walking.map(r=>r.boots.every(b=>b.local[1]>.02)));
  z.maxLift=[0,1].map(i=>max(walking.map(r=>r.boots[i].local[1])));
  z.planted=[0,1].map(i=>walking.filter((r,j)=>{
   const b=r.boots[i],k=walking[j-1]?.boots[i];
   return k&&b.local[1]<.02&&k.local[1]<.02&&Math.hypot(b.world[0]-k.world[0],b.world[2]-k.world[2])<.0045
  }).length);
  z.alternation=walking.map(r=>r.boots[0].local[1]>.08?'L':r.boots[1].local[1]>.08?'R':'').join('').replace(/(.)\1+/g,'$1');
  check('guard searches and fires',walking.length>=80&&aim.length>20&&rows.at(-1).shot>0);
  check('guard rifle present through alert',rows.every(r=>r.gun));
  check('both wrists on rifle within 5 mm',z.peakGripError<=.005);
  check('readable across-body low ready',z.searchMinGunX>=.68);
  check('settled aim within .16 rad',z.aimMaxError<.16);
  check('alternating foot lift and planted contact',min(z.maxLift)>.08&&z.alternation.length>=5&&min(z.planted)>=5);
  check('no sustained floating at 2.72 m/s',z.dualAirFraction<.05)
 }
 console.log(z)
}
function saveCaptures(){
 const movie=captures.map(({jpg,...m})=>m);
 const paired=!!baseline;
 assert.equal(captures.length,158);
 result.captures=movie;
 result.replay='replay.html';
 const a=[];
 if(paired){
  assert.match(baseline,/^R7-6fe08a5c-approach-[0-9]+$/);
  const oldDir=path.join(evidence,baseline);
  const prev=JSON.parse(fs.readFileSync(path.join(oldDir,'checks.json')));
  assert.equal(prev.hash,oldHash);
  assert.equal(prev.driver,result.driver);
  assert.deepEqual(prev.errors,[]);
  const raw=fs.readFileSync(path.join(oldDir,'replay.html'),'utf8');
  assert.equal(sha(raw),prev.replayHash);
  const frames=JSON.parse(raw.split('<script type="application/json" id="data">')[1].split('</script>')[0]);
  assert.equal(frames.length,captures.length);
  for(let i=0;i<frames.length;i++){
   const [old]=frames[i],v=captures[i];
   for(const k of ['ms','tick','name','side'])assert.equal(v[k],old[k]);
   a.push([old,v]);
  }
  result.baseline=baseline;
 }else for(const frame of captures)a.push([frame]);
 const labels=paired?['A　R6.9','B　R7']:['R'+(target==='D24R69'?'6.9':'7')];
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>归途 · 警戒与步态近景</title>'+ 
 '<style>*{box-sizing:border-box}body{margin:0;background:#132620;color:#fcf6dc;font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif}main{width:min(95%,1536px);margin:3vh auto;padding:0 0 2em}small{color:#d9b769;letter-spacing:.13em}h1,h2,p{margin:0 0 .55em}h1{font-size:clamp(24px,3vw,40px)}h2{font-size:18px}p{font-size:15px;color:#c0d1be;max-width:61em}.gallery{display:grid;grid-template-columns:repeat('+labels.length+',1fr);gap:14px}figure{margin:0}figcaption,.line{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:.3em 0 .8em}.line{justify-content:flex-start}b{color:#ffd77f}img{width:100%;display:block;border-radius:10px}button,select{border:none;border-radius:5px;cursor:pointer;padding:8px 14px;background:#315147;color:#fff;font:inherit}button:hover,button.active{color:#233329;background:#f1d187}input{width:100%;margin:17px 0 10px;accent-color:#f1d187}span{font-variant-numeric:tabular-nums}.hint{font-size:13px;color:#a0b7a2} @media(max-width:720px){.gallery{grid-template-columns:1fr}main{margin:1em auto}button,select{padding:5px 10px}.line{gap:6px}}</style>'+
 '<main><small>归途　·　'+(paired?'R6.9　/　R7':'近景回放')+'</small><h1>谁听见了枪声？</h1>'+
 '<div class="line"><button id="man">01　搬运兵</button><button id="guard">02　警卫</button></div>'+
 '<p id="story"></p><div class="gallery">'+labels.map((l,i)=>'<figure><figcaption><b>'+l+'</b><span id="status'+i+'"></span></figcaption><img alt="'+l+' 观察镜头" id="img'+i+'"></figure>').join('')+'</div>'+
 '<input aria-label="帧进度" id="seek" type="range" min="0" value="0" max="'+(a.length-1)+'">'+
 '<div class="line"><button id="toggle">播放</button><button id="prev">上一帧</button><button id="next">下一帧</button><select aria-label="速度" id="speed"><option value=".25">0.25×</option><option value=".5" selected>0.5×</option><option value="1">1×</option></select><span id="clock"></span></div>'+
 '<p class="hint">普通章平地复现。预置主角与一名狼兵的起点，随后只用页面虚拟按键。额外观察镜头沿固定世界方向跟拍，每 64 毫秒取一帧。角色运动、警戒、听觉和射击使用游戏内逻辑。画面用于动作复核，不代表实际游戏视角或运行帧率。</p></main>'+
 '<script type="application/json" id="data">'+JSON.stringify(a)+'</script><script>'+
 'const $=id=>document.getElementById(id),frames=JSON.parse($("data").textContent),modes={duty:"当班",search:"调查",notice:"察觉",contact:"确认"};let index=0,timer;'+
 'function draw(k){index=Math.max(0,Math.min(frames.length-1,k));$("seek").value=index;const group=frames[index],v=group[0];group.forEach((o,j)=>{$("img"+j).src="data:image/jpeg;base64,"+o.jpg;$("status"+j).textContent=(modes[o.mode]||o.mode)+"　距主角 "+o.range.toFixed(2)+" 米"});$("clock").textContent="第 "+(index+1)+" / "+frames.length+" 帧　"+(v.ms/1000).toFixed(3)+" 秒　"+(v.side?"侧面":"正面");for(const n of ["man","guard"])$(n).classList.toggle("active",v.name===n);$("story").textContent=v.name==="man"?"搬运兵与兔子相距 11 米。兔子朝地面开一枪，然后停在原地。观察搬运兵发现射手后如何移动。":"警卫与卧倒的兔子相距 27 米。兔子朝地面开一枪，2.304 秒后站起。观察警卫搜索时的支撑脚、持枪和举枪动作。"}'+
 'function stop(){clearInterval(timer);timer=undefined;$("toggle").textContent="播放"}function play(){stop();if(index===frames.length-1)draw(0);$("toggle").textContent="暂停";timer=setInterval(()=>{if(index===frames.length-1)stop();else draw(index+1)},64/+$("speed").value)}'+
 '$("toggle").onclick=()=>timer?stop():play();$("seek").oninput=e=>{stop();draw(+e.target.value)};$("prev").onclick=()=>{stop();draw(index-1)};$("next").onclick=()=>{stop();draw(index+1)};for(const n of ["man","guard"])$(n).onclick=()=>{stop();draw(frames.findIndex(([f])=>f.name===n));play()};$("speed").onchange=()=>{if(timer)play()};draw(0);</script></html>';
 fs.writeFileSync(f('replay.html'),html);
 result.replayHash=fileSha(f('replay.html'));
 if(!paired||!env.FFMPEG_PATH)return;
 // Two JPEGs per timepoint, no intermediate files and no frame interpolation.
 // Durations are doubled for inspection. Keep the page usable without FFmpeg.
 const sourceFrames=Buffer.concat(a.flatMap(pair=>pair.map(v=>Buffer.from(v.jpg,'base64'))));
 const font='C:/Windows/Fonts/msyh.ttc',labelsOK=fs.existsSync(font);
 const filter=['tile=2x1','pad=iw:ih+56:0:56:color=0x132620'];
 if(labelsOK){
  const title=(label,x,extra='')=>"drawtext=fontfile='C\\:/Windows/Fonts/msyh.ttc':text='"+label+"':x="+x+":y=13:fontsize=25:fontcolor=0xfff1cb"+extra;
  filter.push(title('A    R6.9',24),title('B    R7',792));
  for(const [role,test] of [['搬运兵','lt(n,62)'],['警卫','gte(n,62)']])
   filter.push(title(role+'    0.5x',597,":enable='"+test+"'"),title(role+'    0.5x',1365,":enable='"+test+"'"))
 }
 const cmd=['-v','error','-nostdin','-n','-f','image2pipe','-framerate','125/8','-vcodec','mjpeg','-i','pipe:0',
  '-vf',filter.join(','),'-an','-threads','3','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','+faststart',f('R7-approach.mp4')];
 const run=spawnSync(env.FFMPEG_PATH,cmd,{env,windowsHide:true,input:sourceFrames,timeout:120000});
 if(run.status!==0)throw Error(run.error?.message||String(run.stderr));
 result.movie={file:'R7-approach.mp4',hash:fileSha(f('R7-approach.mp4')),seconds:20.224,labels:labelsOK}
}

async function main(){
 let b;
 try{b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});await play(b)}
 catch(e){result.errors.push(e.stack)}
 finally{if(b)await b.close()}
 check('source unchanged',fileSha(source)===hash);
 if(captures.length)try{await saveCaptures()}catch(e){result.errors.push(e.stack)}
 console.log(id,result.errors);
 fs.writeFileSync(f('checks.json'),JSON.stringify(result,null,2));
 const failures=result.checks.filter(c=>!c.ok);
 console.log(failures);
 if(failures.length||result.errors.length)process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=2});

