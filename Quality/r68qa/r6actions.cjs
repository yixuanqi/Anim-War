'use strict';
// C12–15. The diagnostic copy accepts at most one placement at New Game.
// Subsequent simulation, camera, pause, damage, inventory and persistence are unmodified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs');
const {bind,create,folder}=require('./r6.cjs');
const {PI}=Math;
const rules={
 C12:'C/Z/Q low poses, slope, table collision, sign overhead, exit and aim',
 C13:'Both window directions, front/side/back, pause, fire lock, aim and release',
 C14:'F take/open/search/cancel, B and R finish/cancel, E to aim',
 C15:'Threat, retreat, ford and bridge, load and restart, chapter to midnight'
};
function observeFrame(){
 const p=sx.player, w=sx.river, f=rx.frames.at(-1);
 if(!f||sxPage)return;
 Object.assign(f,{solidBody:bodyBlockedSX(p,p.x,p.z)?.id||'',above:bodyBlockedSX(p,p.x,p.z,0,0)?.id||'',
  job:m6Job?.id||'',charge:m6Job?.t||0,hold:sxHold,wait:sxWait,threat:dangerSX(),wet:!!w.wet,water:riverWet24(p),
  action:nearActionSX()?.[0]||'',m6:{...sx.m6},supplies:[sx.bag.roll,sx.bag.gauze,sx.bag.apples,sx.bag.flask],
  hurt:p.damage,breach:w.phase,clock:timeSX(),sid:sx.run24,seen:sx.story.length,bound:p.bound});
}
function applyFixture(d){
 if(window.rxPlaced)return;
 window.rxPlaced=true;
 const a=window.rxStart;
 if(!a)return;
 const [x,z,view,stance=0,layer='land',yaw=view]=a;
 Object.assign(d.player,{x,z,view,yaw,stance,crouch:+(stance===1),prone:+(stance===2),layer});
}
function details(){
 const p=sx.player,w=sx.river;
 return {tick:sx.tick,state:sxPage,origin:sx.run24,ammo:p.ammo,hp:p.hp,wait:sxWait,phase:w.phase,
  bag:sx.bag,story:sx.story,log:sxLog,valid:validSX(sx),river:w,focus:sxFocus,danger:dangerSX(),
  position:[p.x,p.z,p.yaw,p.view,p.pitch],lift:p.lift,pose:p.stance,world:study24,clock:timeSX()};
}
function preparation(target){
 const entry=d.prepare(target);
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)};
 let src=fs.readFileSync(entry.file,'utf8');
 replace('function beginSX(d){','function beginSX(d){('+applyFixture.toString()+')(d);');
 replace('rxFrame(dt,anchor,end,h)\n}', 'rxFrame(dt,anchor,end,h);('+observeFrame.toString()+')()\n}');
 replace('/* SX QA SEAM */','window.rxDetails='+details.toString()+';');
 const dir=path.dirname(entry.file),file=path.join(dir,'action-start.html');
 fs.writeFileSync(file,src,{flag:'wx'});
 const prepare=(id,start)=>{
  if(!start)return {...entry,file,hash:fileSha(file)};
  const f=path.join(dir,id+'.html');
  fs.writeFileSync(f,src.replace('window.rxDetails=',()=> 'window.rxStart='+JSON.stringify(start)+';window.rxDetails='),{flag:'wx'});
  return {...entry,file:f,hash:fileSha(f)}
 };
 return {entry,prepare}
}
const cases=[
 ['C12-pose',null,async r=>{
  await r.mark('before');await r.tap('c',1024);await r.tap('c',896);
  await r.tap('z',1056);await r.tap('z',1056);
  await r.tap('q',176);await r.mark('dive');await r.look(22,-4,10);await r.wait(976);
  await r.tap('z',960);await r.tap('q',896);await r.mark('down');
 },fs=>({crouch:fs.some(f=>f.crouch>.99),rise:fs.some(f=>f.stance===0&&f.prone<.01),dive:fs.some(f=>f.dive>.25),prone:fs.at(-1).prone===1})],
 ['C12-slope',[-49,-32.9,PI,2,'ford'],async r=>{
  await r.hold('w',2160);await r.mark('slope');await r.look(15,-55,9);await r.hold('s',1744);
 },fs=>({prone:fs.every(f=>f.stance===2),slope:Math.max(...fs.map(f=>f.floor))-Math.min(...fs.map(f=>f.floor))>.2})],
 ['C12-table',[19.05,2.2,PI/2,2],async r=>{
  await r.hold('w',1504);await r.mark('edge');await r.tap('z',1024);await r.hold('s',560);
 },fs=>({blocked:fs.some(f=>f.z===2.2&&f.x>19.3)&&Math.max(...fs.map(f=>f.x))<20.72,retreat:fs.at(-1).x<fs[0].x})],
 ['C12-overhead',[17,-31.4,0,2],async r=>{
  await r.mark('low');await r.hold('ArrowRight',3248);await r.tap('z',560);await r.mark('blocked');
  await r.hold('w',1712);await r.tap('z',1008);await r.aim(384);await r.mark('aim');
 },fs=>({blocked:fs.some(f=>f.above==='board'&&f.stance===2&&/上面/.test(f.tip)),clear:fs.some(f=>!f.above&&f.stance===0),aim:fs.some(f=>f.aim>.9)})],
 ...[0,1,2].map((offset)=>['C13-'+['front','side','back'][offset],[-23.35,0,PI/2+offset*PI/2,0,'land',PI/2],async r=>{
  await r.mark('start');
  for(const direction of ['in','out']){
   await r.look(18,0,6);await r.tap('f',112);await r.tap('Space',64);await r.mark(direction+'-start');
   await r.look(-16,5,8);await r.wait(144);await r.mark(direction+'-mid');
   if(offset===1||direction==='out'){await r.tap('m',224);await r.mark(direction+'-pause');await r.tap('m',32)}
   await r.look(14,-5,10);await r.wait(336);await r.mark(direction+'-end');
   await r.look(-30,0,8);await r.aim(384);await r.wait(1040)
  }
 },fs=>({two:fs.filter((f,i)=>f.vault&&!fs[i-1]?.vault).length===2,
  landing:fs.some(f=>f.x>-22&&!f.vault)&&Math.abs(fs.at(-1).x+23.28)<.01,
  noShot:fs.every(f=>f.ammo===4),aim:fs.some(f=>f.aim>.9),
  visible:fs.filter(f=>f.vault&&f.visible).length>=.9*fs.filter(f=>f.vault).length})]),
 ['C14-pick',[14,18.75,PI],async r=>{await r.mark('prompt');await r.tap('f',272);await r.mark('take');await r.tap('f',480)},
 fs=>({take:fs.at(-1).supplies[2]===true&&fs[0].action==='apples'})],
 ['C14-chest',[18,-.24,PI,1],async r=>{
  await r.tap('f',368);await r.mark('open');await r.wait(608);
  await r.tap('f',592);await r.mark('search');await r.hold('s',112);await r.mark('cancel');await r.wait(304);
  await r.tap('f',1888);await r.mark('take')
 },(fs,end)=>({lid:fs.some(f=>f.job==='meds')&&fs.at(-1).m6.meds===1,search:fs.some(f=>f.job==='medssearch'),
  cancel:end.log.some(e=>e.type==='interruptedObject'&&e.detail==='medssearch'),take:fs.at(-1).supplies[1]===true&&fs.at(-1).supplies[0]===2})],
 ['C14-cancel',[18,-.24,PI,1],async r=>{
  await r.tap('f',800);await r.tap('f',384);await r.hold('s',128);await r.mark('cancel')
 },(fs,end)=>({lid:fs.some(f=>f.job==='meds')&&fs.at(-1).m6.meds===1,
  interrupted:end.log.some(e=>e.type==='interruptedObject'&&e.detail==='medssearch'),
  noReward:!fs.at(-1).supplies[1]&&fs.at(-1).supplies[0]===1})],
 ['C14-parts',[2.62,13.18,0,1],async r=>{
  await r.tap('f',736);await r.mark('open');await r.tap('f',816);await r.mark('search');
  await r.wait(1040);await r.mark('take')
 },(fs,end)=>({lid:fs.some(f=>f.job==='parts')&&fs.at(-1).m6.parts===1,
  search:fs.some(f=>f.job==='partssearch'),take:fs.at(-1).supplies[3]===true&&end.bag.water===2})],
 ['C14-aid',null,async r=>{
  await r.tap('b',784);await r.hold('a',192);await r.mark('cancel');await r.tap('b',3664);await r.mark('wrap');
  await r.tap('r',640);await r.tap('r',336);await r.tap('r',4288);await r.mark('press')
 },fs=>({wrap:fs.some(f=>f.wrap>.95)&&fs.at(-1).bound&&fs.at(-1).supplies[0]===0,
 press:fs.some(f=>f.press>.95)&&!fs.at(-1).press,cancel:fs.some(f=>f.tip.includes('停手'))})],
 ['C14-focus',null,async r=>{
  await r.tap('e',560);await r.look(65,-6,14);await r.mark('inspect');await r.aim(400);await r.mark('released');
  await r.tap('e',432);await r.tap('x',416);await r.tap('x',320);
 },fs=>({read:fs.some(f=>f.read),aim:fs.some(f=>f.aim>.9&&!f.read),released:!fs.at(-1).read&&!fs.at(-1).ads&&fs.at(-1).aim===0})],
 ['C15-retreat',[18,2,PI],async r=>{await r.mark('inside');await r.aim(416,true);await r.wait(528);await r.mark('alarm');await r.hold('s',1168);await r.wait(688)},
 fs=>({shot:fs.some(f=>f.ammo===3),retreat:fs.at(-1).z>fs[0].z+1,alarm:fs.some(f=>f.threat)})],
 ['C15-ford',[-49,-31.4,PI],async r=>{
  await r.hold('w',3888);await r.mark('wet');await r.hold('s',4608);await r.mark('shore');
 },(fs,end)=>({wet:fs.some(f=>f.water),shore:fs.at(-1).layer==='land',event:end.log.some(e=>e.type==='retreat24')})],
 ['C15-under',[-44,-46,PI,1,'ford'],async r=>{
  await r.mark('under');await r.hold('w',1712);await r.look(74,-54,14);await r.hold('s',2352);await r.mark('back');
 },fs=>({under:fs.every(f=>f.layer==='ford'&&f.water),outBack:Math.min(...fs.map(f=>f.z))<fs[0].z-1&&fs.at(-1).z>fs[0].z})],
 ['C15-load',null,async r=>{await r.look(52,32,14);await r.hold('w',1120);await r.wait(1008);await r.tap('m',128);await r.mark('saved');await r.load()},
 (fs,end,marks)=>({saved:marks.saved.state==='pause',load:end.origin===marks.saved.origin&&end.tick>marks.saved.tick,recovered:Math.abs(end.position[3]-marks.saved.position[3])<1e-8})],
 ['C15-restart',null,async r=>{await r.look(-176,22,18);await r.hold('a',1472);await r.wait(1024);await r.tap('m',112);await r.mark('paused');await r.restart()},
 (fs,end,marks)=>({newRun:end.origin!==marks.paused.origin&&end.tick<marks.paused.tick,newPose:end.pose===2&&end.position[1]===34})],
 ['C15-night',null,async r=>{
  await r.tap('b',3888);
  // Initial A run: T13 was interrupted by the world at tick 32868. Keep
  // the T17 checkpoint (23:45) and append one more legal wait to cross midnight.
  for(let i=1;i<=18;i++){
   await r.tap('t',3840);await r.checkpoint('T'+i,[1,6,7,8,17,18].includes(i));
  }
 },(fs,end)=>({warning:fs.some(f=>f.breach==='warning'),broken:end.phase==='broken'&&end.river.closedAt===18900,
  midnight:fs.at(-1).time>=1440,story:end.river.fightAt===15300&&end.river.warnAt===18720} )]
];
async function main(){
 const [target,id,sha,filter='.',reps='1']=process.argv.slice(2);
 if(!target||target==='--help'){
  console.log('node Quality/qa/r6actions.cjs D24R|D24R6 R6-<time>-<sha>-<label> <full-sha> [case-regex] [repetitions]');return
 }
 assert.match(sha,/^[0-9a-f]{64}$/);const hash=bind(target,sha);
 const selected=cases.filter(([name])=>RegExp(filter).test(name));
 assert.ok(selected.length&&Number.isInteger(+reps)&&+reps>0);
 const dir=folder(id),batch=create(dir,target,hash,{target,id,hash,filter,reps:+reps,rules,driver:fileSha(__filename),
  selected:selected.map(([name,start])=>({name,start})),geometry:'table is solid from y=0. Test blocking at table and actual low clearance at ferry sign separately.',
  note:'Temporary diagnostic copy, fixed initial placement where specified. C15-night uses the normal story and T, no debug clock skips.'});
 const {entry,prepare}=preparation(target);batch.manifest.diagnostic=entry;
 Object.assign(process.env,d.env);
 const browser=await d.launch(),failures=[],actions=[];
 const write=()=>fs.writeFileSync(batch.f('actions.json'),JSON.stringify({actions,failures},null,1));
 try{
  for(let j=1;j<=+reps;j++)for(const [base,start,act,test] of selected){
   const name=base+(+reps>1?'-'+j:''),src=prepare(name,start),s=await d.open(browser,src,'story',[1090,565]);
   const marks={},ops=[],parts=[],screens=[];
   let rawStart=1,prevEvent=0,prevTick=0;
   const details=()=>s.page.evaluate(()=>window.rxDetails());
   async function checkpoint(k,shot){
    const info=await details(); marks[k]=info;
    const frame=await s.page.evaluate(()=>window.r6Read.n);marks[k].frame=frame;
    if(shot){const file=name+'-'+k+'.jpg';await s.snap(batch.f(file));screens.push({k,file,frame})}
   }
   async function split(part){
    const raw=await s.read();
    raw.frames=raw.frames.filter(f=>f.i>=rawStart);raw.events=raw.events.filter(e=>e.id>prevEvent);
    raw.ticks=raw.ticks.filter(t=>t.tick>prevTick);
    parts.push([part,raw]);rawStart=raw.n+1;prevEvent=raw.id;prevTick=raw.frames.at(-1).tick;
   }
   const r={
    checkpoint,mark:k=>checkpoint(k,true),wait:s.wait,
    tap:async(k,ms)=>{ops.push([k,ms]);await s.key.press(k);await s.wait(ms)},
    hold:async(k,ms)=>{ops.push(['hold',k,ms]);await s.key.down(k);await s.wait(ms);await s.key.up(k);await s.wait(48)},
    look:async(dx,dy,n)=>{ops.push(['move',dx,dy,n]);for(let i=0;i<n;i++){
      await s.move(Math.round(dx*(i+1)/n)-Math.round(dx*i/n),Math.round(dy*(i+1)/n)-Math.round(dy*i/n));await s.wait(16)
    }},
    aim:async(ms,fire=false)=>{ops.push(['right',ms,fire]);await s.mouse.down({button:'right'});await s.wait(ms);
     if(fire){await s.mouse.down({button:'left'});await s.wait(32);await s.mouse.up({button:'left'})}
     await s.mouse.up({button:'right'});await s.wait(48)},
    load:async()=>{
     ops.push(['reload','load']);await split('before');await s.page.reload();await s.wait(128);
     await s.click(s.page.locator('[data-page=load]').first());await s.wait(240);
     rawStart=1;prevEvent=0;prevTick=0;
    },
    restart:async()=>{
     ops.push(['new']);await split('before');
     await s.click(s.page.locator('[data-page=new]').first());await s.wait(240);
     prevTick=0;
    }
   };
   try{
    await checkpoint('new',false);await act(r);await s.wait(1536);await checkpoint('hold',true);
    assert.deepEqual(s.errors,[]);
    await split('');const end=marks.hold;
    const fsAll=parts.flatMap(([,raw])=>raw.frames);
    const validity={initialFree:!fsAll[0].solidBody,continued:fsAll.at(-1).t-fsAll[0].t>=1000&&!end.state,
      locked:fsAll.some(f=>f.lock),valid:end.valid};
    const results=test(fsAll,end,marks);
    const row={name,source:src.hash,start,ops,screens,marks,validity,results};
    actions.push(row);
    const failed=Object.entries({...validity,...results}).filter(([,ok])=>!ok).map(([key])=>key);
    if(failed.length)failures.push({name,failed});
    console.log(name,'actions',failed.length?failed.join(','):'ok',end.position.slice(0,2),end.clock);
    write();
    for(const [part,raw] of parts){
     const partId=name+(part?'-'+part:'');
     if(part===''&&base==='C15-restart'){
      // Never connect a reload to the last position of the prior world.
      raw.frames[0].previousWorldPath=raw.frames[0].path;raw.frames[0].path='';
     }
     batch.save(partId,raw,{}, {scene:base,placement:start,actions:results,validity,screens})
    }
   }catch(e){
    failures.push({name,error:e.stack});write();console.error(name,e);
    fs.writeFileSync(batch.f(name+'-invalid.json'),JSON.stringify({ops,marks,errors:s.errors,raw:await s.read()}));
   }finally{await s.ctx.close()}
  }
 }finally{await browser.close()}
 assert.equal(bind(target,sha),hash);batch.finish();
 if(failures.length||batch.checks.some(c=>Object.keys(c.fail).some(k=>!k.startsWith('G5')&&k!=='G7')))process.exitCode=1
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
module.exports={cases,preparation,main};
