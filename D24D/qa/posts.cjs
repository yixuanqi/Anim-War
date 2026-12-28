// D2.4-C: four real posts and a controlled pair of same-position observation windows.
// Usage: node qa/posts.cjs dist/river.html run01 [--capture] [--coat]
// Frames are sampled from a fixed-step QA copy, not a device-performance test.
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const file=process.argv[2]||'dist/river.html',tag=process.argv[3]||'trial';
if(!/^[A-Za-z0-9_-]+$/.test(tag))throw Error('Use a new short label');
const out='evidence/posts/'+tag;
if(fs.existsSync(out))throw Error('Choose a fresh report label');
fs.mkdirSync(out,{recursive:true});
const data=fs.readFileSync(file,'utf8'),sha256=crypto.createHash('sha256').update(data).digest('hex');
const save=(name,obj)=>fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(obj,null,1));
// Reuse the exact path and input helpers in walk.cjs. Insert one stationary wait
// after drinking. Keep the zero-wait outcome, even when it is a casualty.
function coatStudy(){
 const script=fs.readFileSync(__dirname+'/walk.cjs','utf8');
 let body=script.slice(script.indexOf('async function run(){'),script.lastIndexOf('\nprobe(')).trim();
 const insert=(marker,replacement)=>{
  const prev=body;body=body.replace(marker,replacement);
  if(prev===body)throw Error('Review the coat route in walk.cjs before rerunning this comparison')
 };
 insert(/for\(const name of \[[^\]]+\]\)\{/,"for(const delay of [0,90,180,270,360,450]){const name='coat';");
 insert("ford();go(-49,-65.5);","step(delay);ford();go(-49,-65.5);");
 insert('const row={name,','const row={name,delay,');
 insert('records.push({name,','records.push({name,delay,');
 insert('failures.push(name);','failures.push(delay);');
 return 'window.coatStudy24=('+body+');'
}
function suite(){
 const checks=[],failures=[],tick=()=>{sx.tick++;sx.sec=sx.tick/30;sx.time=940+sx.tick/90};
 const test=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)failures.push(name)};
 const reset=()=>{sxMute=true;beginSX(freshSX());return sx};
 const get=id=>sx.units.find(e=>e.id===id);
 const snap=d=>JSON.parse(JSON.stringify(d));
 const event=(id,who)=>sxLog.find(x=>x.type===id&&(!who||x.detail===who||x.detail?.who===who))?.tick;
 const state=()=>sx.units.slice(6,10).map(e=>[e.id,e.job,e.mode,e.pose,+e.x.toFixed(3),+e.z.toFixed(3),+e.yaw.toFixed(3)]);
 let d=reset();
 test('four identified posts',postIds24.every((k,i)=>d.units[i+6]?.id===k)&&validPosts24(d),state());
 test('neither casualty nor rider observes',d.units.filter(a=>a.role==='patient'||a.riding).every(a=>!idleAbleSX(a)));
 const exposed=(e,x=7,z=-68)=>{Object.assign(e,{x,z,yaw:Math.PI/2,mode:'duty',layer:'land',pose:'watch'});
  Object.assign(sx.player,{x:x+10,z,yaw:-Math.PI/2,layer:'land',stance:0,crouch:0,prone:0})};
 // Controlled, clear reference lane with a real role and the same optical and muzzle queries.
 for(const id of postIds24)for(const returning of [false,true]){
  d=reset();const e=get(id);exposed(e);
  if(returning){
   factSX(e,{x:0,z:-66},'hear',0);senseSX(e,d.player,1/30);
   e.speed=1.69;e.job='返岗';e.heat=0;sxLog.length=0
  }
  for(let i=0;i<155;i++){tick();senseSX(e,d.player,1/30)}
  const notice=event('notice',id),confirm=event('confirm',id),shot=event('shot',id);
  test(id+' '+(returning?'return':'posted'),notice>0&&notice<=30&&confirm<=90&&
   (e.role==='guard'?shot>confirm&&shot-confirm<=90:!shot),{notice,confirm,shot,role:e.role})
 }
 d=reset();let e=get('east24'),p=d.player;
 exposed(e);Object.assign(get('check24'),{x:12,z:-68});
 test('friendly fire withheld',seeSX(e,p)>0&&!guardShotSX(e,p)&&!event('shot')&&p.hp===52);
 e.yaw=-Math.PI/2;
 test('no rear sight',!seeSX(e,p));
 Object.assign(e,{x:34,z:-27.1,yaw:0});Object.assign(p,{x:34,z:-22.65});
 test('wall occludes both rays',!seeSX(e,p)&&!guardShotSX(e,p)&&p.hp===52);
 for(const [guardLayer,heroLayer] of [['timber','ford'],['ford','timber']]){
  Object.assign(e,{x:-44,z:-44.05,yaw:PI,layer:guardLayer});
  Object.assign(p,{x:-44,z:-47.95,layer:heroLayer});
  test(guardLayer+' / '+heroLayer+' split',!seeSX(e,p)&&!guardShotSX(e,p)&&p.hp===52)
 }
 d=reset();e=get('check24');p=d.player;exposed(e);p.x=30;
 const bright=seeSX(e,p);d.time=1200;
 test('dusk range is shorter',bright>0&&!seeSX(e,p),{bright,dark:seeSX(e,p)});
 d=reset();e=get('east24');p=d.player;
 Object.assign(p,{x:e.x-1,z:e.z,yaw:0,stance:0,crouch:0,prone:0});
 noiseSX(p,6,'step');
 test('heard is not confirmed',e.mode==='search'&&e.fact?.why==='hear'&&e.fact.x!==p.x&&!event('confirm'),e.fact);
 for(const reason of ['report','interrupted','expired','west']){
  d=reset();e=get(reason==='west'?'west24':'check24');const buddy=get('east24');
  e.msg={sent:0,at:.9,expire:3,x:71,z:-20};d.sec=reason==='expired'?4:1;d.tick=d.sec*30;
  if(reason==='interrupted')e.hp=0;
  relaySX(e);
  test(reason==='west'?'no remote awareness':reason,reason==='report'?
   buddy.mode==='search'&&buddy.fact?.why==='report'&&buddy.fact.x===71&&buddy.fact.z===-20:
   buddy.mode==='duty'&&!buddy.fact,{sender:e.id,mode:buddy.mode,fact:buddy.fact})
 }
 d=reset();
 const west=get('west24'),cycle=[];
 for(let n=0;n<1080;n++){
  tick();tickPosts24(d,1/30);
  if(!cycle.length||west.job!==cycle.at(-1).job)cycle.push({tick:d.tick,job:west.job,x:west.x,z:west.z})
 }
 test('west leaves the window and returns',cycle.some(s=>s.job==='到侧门传话')&&cycle.filter(s=>s.job==='开窗望桥面').length>=2,cycle);
 // Unmodified new game. Save natural timing checkpoints, no forced travel or guard rotations.
 d=reset();const seen={},stages=[];
 for(let i=0;i<17600&&!sxPage&&!receiverReady24(d);i++){
  stepSX();
  const phase=d.truck.phase,q=d.river.posts;
  if(stages.at(-1)?.phase!==phase)stages.push({phase,tick:d.tick,time:timeSX(),posts:state()});
  if(phase==='queue'&&!seen.queue)seen.queue=snap(d);
  if(phase==='check'&&q.inspect===2&&!seen.seal)seen.seal=snap(d);
  if(phase==='check'&&q.inspect===260&&!seen.count)seen.count=snap(d);
  if(phase==='well'&&!seen.well)seen.well=snap(d)
 }
 test('queue, signal, physical check, clear, receiver',
   seen.queue&&seen.seal&&seen.count&&seen.well&&clearPost24(d)&&receiverReady24(d)&&validSX(d),
   {tick:d.tick,phase:d.truck.phase,clear:d.river.posts.cleared,ready:receiverReady24(d)});
 if(!seen.queue||!seen.seal||!seen.count||!seen.well)return {checks,failures,stages};
 const atWell=snap(d);
 const resume=(v)=>{beginSX(snap(v));return sx};
 for(const omit of ['check24','east24','both']){
  d=resume(seen.queue);
  for(const id of omit==='both'?['east24','check24']:[omit])get(id).gone=true;
  for(let i=0;i<1590&&!clearPost24(d);i++)stepSX();
  test('absence '+omit,omit==='both'?d.truck.phase==='queue'&&!d.truck.signal24&&!clearPost24(d):
   clearPost24(d)&&d.river.posts.officer!==omit,{officer:d.river.posts.officer,phase:d.truck.phase,q:d.river.posts})
 }
 d=resume(seen.seal);e=get('check24');const held=d.river.posts.inspect;
 factSX(e,{x:e.x,z:e.z},'hear',3);
 for(let i=0;i<50;i++)stepSX();
 test('checkpoint pauses under alarm',d.river.posts.inspect===held&&!clearPost24(d));
 for(let i=0;i<950&&!clearPost24(d);i++)stepSX();
 test('checkpoint resumes after return',clearPost24(d));
 d=resume(atWell);e=get('receive24');const count=d.haul.delivered;
 factSX(e,{x:e.x,z:e.z},'hear',4);
 for(let i=0;i<100;i++)stepSX();
 test('receipt blocked under alarm',!receiverReady24(d)&&d.haul.delivered===count);
 for(let i=0;i<540&&d.haul.delivered===count;i++)stepSX();
 test('receipt resumes in person',receiverReady24(d)&&d.haul.delivered>count,{x:e.x,z:e.z,delivered:d.haul.delivered});
 d=resume(seen.well);get('receive24').gone=true;
 for(let i=0;i<420;i++)stepSX();
 test('arrival alone cannot transfer cargo',d.truck.phase==='well'&&!receiverReady24(d)&&d.haul.delivered===0);
 d=reset();get('driver').gone=true;
 for(let i=0;i<16740;i++){tick();tickPosts24(d,1/30);if(d.river.posts.late)break}
 const late=d.tick;
 for(let i=0;i<400;i++){tick();tickPosts24(d,1/30)}
 e=get('receive24');
 test('late check only after due time',late===(1115-940)*90&&gapSX(e,{x:70.87,z:-62.43})<.2&&d.truck.phase==='parked',{late,x:e.x,z:e.z});
 // Same truck, same camera and crouch, same input. Only the stage of the real inspection differs.
 function prepare(key){
  d=resume(seen[key]);
  Object.assign(d.player,{x:66.25,z:-21.25,view:2.78,yaw:2.78,pitch:.285,stance:1,crouch:1,prone:0});
  sxTipTime=0;sxKeys.clear();sxRender(1/30);
  return {tick:sx.tick,player:[d.player.x,d.player.z,d.player.stance,d.player.view],truck:[d.truck.x,d.truck.z,d.truck.yaw],
   stationary:!bodyBlockedSX(d.player,d.player.x,d.player.z),posts:state()}
 }
 let elapsed=0;
 function advance(){
  if(elapsed===87){inputSX('KeyA');inputSX('KeyS')}
  if(elapsed===117){inputSX('KeyA',false);inputSX('KeyS',false)}
  stepSX();elapsed++
 }
 const pair=[];
 for(const key of ['seal','count']){
  elapsed=0;const initial=prepare(key);
  for(let i=0;i<120;i++)advance();
  pair.push({key,initial,end:[d.player.x,d.player.z,d.player.hp],responses:sxLog.filter(e=>['notice','confirm','shot','hurt','hear'].includes(e.type))})
 }
 test('same position, different real inspection window',pair.every(r=>r.initial.stationary)&&
  JSON.stringify(pair[0].initial.truck)===JSON.stringify(pair[1].initial.truck)&&
  pair[0].responses.every(e=>e.type!=='confirm')&&pair[1].responses.some(e=>e.type==='confirm'),pair);
 window.postFrames24=(key,frame)=>{
  if(frame===0){elapsed=0;prepare(key)}
  while(elapsed<(frame+1)*3){advance();sxRender(1/30)}
  return canvas.toDataURL('image/jpeg',.9).split(',')[1]
 };
 return {checks,failures,stages,pair}
}
async function main(){
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>errors.push(e.message));
  const seam='/* SX QA SEAM */';
  if(!data.includes(seam))throw Error('No QA seam');
  const now=new Date('2026-12-28T08:00:00Z');
  await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+60000));
  const study=process.argv.includes('--coat')?coatStudy():'';
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:data.replace(seam,()=>'window.postSuite24=('+suite.toString()+');'+study)}));
  await p.goto('http://posts.test/#chapter');
  if(errors.length)throw Error(errors.join(' '));
  const result=await p.evaluate(()=>window.postSuite24());
  if(study){
   const outcomes=await p.evaluate(()=>window.coatStudy24());
   save('wait-coat',{sha256,browser:b.version(),...outcomes});
   const [early,...later]=outcomes.summary;
   const pass=early.delay===0&&early.trouble.length===0&&later.length===5&&later.every(row=>!outcomes.failures.includes(row.delay)&&row.hp===52&&row.finish);
   const name='coat delayed ford, same input after drink';
   result.checks.push({name,pass,detail:outcomes.summary});
   if(!pass)result.failures.push(name)
  }
  const report={sha256,browser:b.version(),errors,...result};
  save('posts',report);console.log(result.checks.length,'checks',result.failures,'errors',errors);
  if(errors.length||result.failures.length)process.exitCode=1;
  if(process.argv.includes('--capture')&&result.pair){
   for(const key of ['seal','count']){
    const frames=[];
    for(let i=0;i<40;i++){
     const jpg=await p.evaluate(([k,n])=>window.postFrames24(k,n),[key,i]);
     frames.push(Buffer.from(jpg,'base64'));
     if(i===2)fs.writeFileSync(out+'/'+key+'.jpg',frames.at(-1))
    }
    const ff=spawnSync(process.env.FFMPEG_PATH||'ffmpeg',['-loglevel','error','-framerate','10','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-movflags','+faststart',out+'/'+key+'.mp4'],{input:Buffer.concat(frames)});
    if(ff.status)throw Error(ff.stderr.toString());if(ff.error)throw ff.error
   }
  }
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
