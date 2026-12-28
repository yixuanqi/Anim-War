'use strict';
// D2.3 院内 Q05–06. Built HTML only. Inject the test adapter in an ephemeral browser response.
// Run from project root: node qa/sx/duty.cjs
const fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const src=fs.readFileSync(process.argv[2]||'dist/shuangxi.html','utf8');
const sha=crypto.createHash('sha256').update(src).digest('hex');
const seam='/* SX QA SEAM */';
if(!src.includes(seam))throw Error('No QA seam. Is this the right candidate?');
function verifyWorld(){
 const failures=[],scenarios=[],senses=[],counterexamples=[];
 const check=(v,key,evidence)=>{if(!v)failures.push({key,evidence});return !!v};
 function reset(){
  sx=freshSX();sxPage='';sxWait=0;sxHold=false;sxStamp=0;sxMute=true;sxLog.length=0;sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;
  dynamicSX(sx);
 }
 function by(id){return sx.units.find(e=>e.id===id)}
 const when=t=>sxLog.find(e=>e.type===t)?.tick??null;
 const trace=()=>sxLog.filter(e=>!['grain','metal'].includes(e.type)).map(e=>[e.tick,e.type,e.detail]);
 const compact=()=>({
  tick:sx.tick,door:[sx.door.phase,sx.door.x,sx.door.z,sx.door.onBoard,sx.door.hands],truck:[sx.truck.phase,sx.truck.loaded,sx.truck.x,sx.truck.z,sx.truck.tool],grain:sx.freight,
  team:sx.units.map(e=>[e.id,e.x,e.z,e.hp,e.mode,e.job,e.riding,e.gone,e.sack]),events:trace()
 });
 const soundNear=id=>{const e=by(id);noiseSX({...sx.player,x:e.x,z:e.z},3,'fixture-clatter')};
 const marks=[179,190,205,233,359,360,370,387].map(t=>t*30);
 const advanceTo=tick=>{
  for(let n=sx.tick;n<tick;n++)stepSX();
  if(sx.tick!==tick)throw Error('Simulation stopped early '+sx.tick+' '+sxPage)
 };
 for(const setting of ['normal','delayed','noDriver']){
  let gold;
  for(const policy of ['normalSpeed','oneWait','segmented','resume']){
   reset();if(setting==='noDriver')by('driver').hp=0;
   const id=setting+'/'+policy,frames=[],summaries=[],waits=[],bad=[];
   if(policy==='oneWait'){actionSX('KeyT');check(sxWait>0,id+' wait-start')}
   while(sx.tick<marks.at(-1)){
    if(setting==='delayed'){
     if(sx.tick===179*30)soundNear('man');
     if(sx.tick===358*30)soundNear('oak')
    }
    if(policy==='segmented'&&!sxWait&&sx.tick%30===0&&!dangerSX())actionSX('KeyT');
    const waiting=sxWait;
    stepSX();
    if(sxPage||sxHold)throw Error('Unexpected menu or hold '+sxPage+' / '+id+' tick '+sx.tick);
    if(waiting&&!sxWait)waits.push(sx.tick);
    if(policy==='resume'&&[202,242,358].includes(sx.tick/30)&&!dangerSX()){
      const snapshot=JSON.stringify(sx);
      check(saveSX(),id+' write');
      const loaded=readSX();check(JSON.stringify(loaded?.d)===snapshot,id+' read-after-write');
      if(loaded?.d){sx=loaded.d;dynamicSX(sx)}
    }
    if(sx.freight.left+sx.freight.loose.length+sx.truck.loaded+sx.units.filter(e=>e.sack).length!==18&&bad.length<4)bad.push(['bags',sx.tick]);
    if(sx.door.onBoard&&gapSX(by('patient'),sx.door)>.25&&bad.length<4)bad.push(['patient',sx.tick]);
    if(sx.truck.phase!=='parked'&&(!by('driver').riding||!by('oak').riding||by('patient').riding)&&bad.length<4)bad.push(['vehicle',sx.tick]);
    if(marks.includes(sx.tick)){
      frames.push(JSON.stringify(sx)+' '+JSON.stringify(sxLog));
      if(policy==='normalSpeed')summaries.push(compact())
    }
   }
   if(policy==='normalSpeed')gold=frames;
   const same=frames.map((s,i)=>s===gold[i]);
   check(same.every(Boolean),id+' identical snapshots',same);
   check(sx.player.hp===52&&when('confirm')===null&&bad.length===0,id+' player hidden, conserved identities',bad);
   check(sx.door.phase==='bed'&&when('hammer')>=5400&&when('doorOff')>when('hammer')&&when('patientSafe')>when('patientLift'),id+' carrying',trace());
   check(sx.truck.loaded===12&&sx.freight.left===6,id+' cargo conservation',sx.freight);
   if(setting==='noDriver')check(when('depart')===null&&sx.truck.phase==='parked'&&sx.units.every(e=>!e.gone),id+' vehicle must remain parked',trace());
   else{
    check(sx.truck.phase==='gone'&&when('depart')>=10800&&sx.units.filter(e=>e.gone).map(e=>e.id).join(',')==='driver,oak',id+' vehicle cannot leave early or without driver',trace());
    if(setting==='delayed')check(when('depart')>10830&&when('hammer')>5640,id+' real interruption delays work',trace())
   }
   if(policy==='segmented')check(waits.length>3,id+' accepted waits',waits);
   scenarios.push({id,same,waits,hammer:when('hammer'),detached:when('doorOff'),safe:when('patientSafe'),departure:when('depart'),gone:when('yardExit'),summaries})
  }
 }
 function counter(label,setup,assertion,t=255){
  reset();setup();advanceTo(t*30);
  const ok=check(assertion(),label,compact());counterexamples.push({label,ok,events:trace()})
 }
 counter('one missing porter: relief only after delay',()=>{by('man').hp=0},()=>when('relief')>=194*30-1&&sx.door.hands.includes('guard')&&sx.door.phase==='bed',285);
 counter('missing both porters',()=>{by('man').hp=by('oak').hp=0},()=>sx.door.phase==='shut'&&when('doorOff')===null);
 counter('patient already transferred',()=>{by('patient').transferred=true;by('patient').gone=true},()=>sx.door.phase==='shut'&&when('doorOff')===null);
 counter('carry interrupted then resumed',()=>{
  advanceTo(180*30);
  while(!sx.door.onBoard&&sx.tick<230*30&&!sxHold&&!sxPage)stepSX();
  advanceTo(sx.tick+40);
  const point={x:sx.door.x,z:sx.door.z};soundNear('man');stepSX();
  check(sx.door.phase==='down'&&gapSX(sx.door,point)<.06&&gapSX(by('patient'),point)<.1,'temporary drop',compact())
 },()=>when('doorDown')&&when('doorUp')>when('doorDown')&&sx.door.phase==='bed',295);
 counter('broken truck retains load and crew',()=>{sx.truck.broken=true},()=>sx.truck.phase==='parked'&&sx.truck.loaded===12&&!by('driver').gone,387);
 function percept(label,fn){
  reset();let p=sx.player,g=by('guard');
  Object.assign(p,{stance:0,prone:0,crouch:0,x:8,z:-6});
  Object.assign(g,{x:-2,z:-6,yaw:Math.PI/2,post:1});
  const [condition,details]=fn(g,p);
  const ok=check(condition,label,details);
  senses.push({label,ok,details,events:trace().slice(0,10)})
 }
 for(let returning of [false,true])percept(returning?'returning guard':'posted guard',(g,p)=>{
  if(!returning){
   Object.assign(g,{x:-11,z:-11,yaw:-1.72,post:3});
   p.x=g.x+10*Math.sin(g.yaw);p.z=g.z+10*Math.cos(g.yaw)
  }
  const origin={x:g.x,z:g.z};
  advanceTo(92);
  const n=when('notice'),c=when('confirm'),f=when('shot');
  return [n>0&&n<=30&&c>n&&c<=90&&f>c&&f-c<=90&&(returning?gapSX(g,origin)>.02:gapSX(g,origin)<.01),{origin,movement:gapSX(g,origin),notice:n,confirm:c,firstShot:f}]
 });
 percept('peripheral vs frontal and blind side',(g,p)=>{
  const front=seeSX(g,p);g.yaw+=.98;const peripheral=seeSX(g,p);g.yaw+=.5;const side=seeSX(g,p);
  return [front>peripheral&&peripheral>0&&side===0,{front,peripheral,side}]
 });
 percept('back turned',(g,p)=>{g.yaw-=Math.PI;return [seeSX(g,p)===0,{score:seeSX(g,p)}]});
 percept('partial stone cover',(g,p)=>{
  Object.assign(g,{x:12,z:-13,yaw:0});Object.assign(p,{x:12,z:-7.5,crouch:1,stance:1});
  const a=eyeSX(g),head=traceSX(a,targetSX(p)).id,chest=traceSX(a,targetSX(p,false)).id,v=seeSX(g,p);
  return [!head&&chest==='stone'&&v>0,{head,chest,v}]
 });
 percept('solid wall',(g,p)=>{
  Object.assign(g,{x:-9,z:2.4,yaw:-Math.PI/2});Object.assign(p,{x:-14,z:2.4});
  const occluder=traceSX(eyeSX(g),targetSX(p)).id;
  return [occluder==='wall'&&seeSX(g,p)===0&&!guardShotSX(g,p),{occluder}]
 });
 percept('window sill blocks a prone body',(g,p)=>{
  Object.assign(g,{x:16,z:0,yaw:-Math.PI/2});Object.assign(p,{x:13.1,z:0,yaw:0});
  const up=seeSX(g,p);p.prone=1;const lookingDown=seeSX(g,p);
  g.x=18;const low=seeSX(g,p),occluder=traceSX(eyeSX(g),targetSX(p)).id;
  return [up>0&&lookingDown>0&&low===0&&occluder==='scale-window',{up,lookingDown,low,occluder}]
 });
 percept('dusk contracts range',(g,p)=>{
  Object.assign(g,{x:-13,z:-13,yaw:Math.PI/2});Object.assign(p,{x:14,z:-13});
  const afternoon=seeSX(g,p);sx.time=1139;const twilight=seeSX(g,p);
  return [afternoon>0&&twilight===0,{afternoon,twilight}]
 });
 percept('noise interrupts work but supplies only a rough area',(g,p)=>{
  const oak=by('oak');const was=oak.sack;soundNear('oak');
  advanceTo(2);
  const f=oak.fact;
  return [was&&f?.why==='hear'&&gapSX(oak,f)>.08&&oak.mode==='search'&&!oak.sack&&sx.freight.loose.length===1&&when('confirm')===null,{hint:f,loose:sx.freight.loose}]
 });
 percept('lost contact after doorway: no tracking through back wall',(g,p)=>{
  sx.door.phase='bed';dynamicSX(sx);
  Object.assign(g,{x:-7.1,z:0,yaw:-Math.PI/2});Object.assign(p,{x:-12.75,z:0});
  for(let i=0;i<40;i++){sx.tick++;sx.sec=sx.tick/30;senseSX(g,p,SX_STEP)}
  const before=g.fact?{...g.fact}:null;
  Object.assign(p,{x:-24,z:3.5});
  for(let i=0;i<25;i++){sx.tick++;sx.sec=sx.tick/30;senseSX(g,p,SX_STEP)}
  return [before?.why==='see'&&g.mode==='search'&&g.fact?.x===before.x&&g.fact.z===before.z&&when('lost')!==null,{before,after:g.fact}]
 });
 for(const close of [false,true])percept(close?'F vault seen through window by closer pursuer':'F vault hidden by offset doorway',(g,p)=>{
  for(const b of sx.units)if(b!==g)b.gone=true;
  sx.door.phase='bed';dynamicSX(sx);
  Object.assign(g,close?{x:-6,z:4.2,yaw:Math.atan2(-5.4,-4.2)}:{x:-4.8,z:8.3,yaw:Math.atan2(-6.6,-8.3)});
  Object.assign(p,{x:-11.4,z:0,yaw:-Math.PI/2,view:-Math.PI/2});
  // The guard begins at an arbitrary viewpoint. Run his perception until he notices,
  // then use only production controls and fixed simulation steps for the whole escape.
  for(let i=0;i<39;i++){sx.tick++;sx.sec=sx.tick/30;senseSX(g,p,SX_STEP)}
  sxKeys.add('KeyW');sxKeys.add('ShiftLeft');
  for(let i=0;i<85&&p.x>-20.5;i++)stepSX();
  sxKeys.clear();const before={x:p.x,z:p.z,fact:{...g.fact}};
  actionSX('KeyF');const started=p.vault>0;
  advanceTo(sx.tick+32);
  sxKeys.add('KeyA');sxKeys.add('ShiftLeft');actionSX('KeyC');advanceTo(sx.tick+38);sxKeys.clear();
  return [when('confirm')!==null&&when('lost')!==null&&started&&p.x< -22&&Math.abs(p.z)>1&&!seeSX(g,p)&&(close?g.fact?.x===p.x&&g.fact.z<p.z-2:g.fact?.x> -22),
    {before,started,after:[p.x,p.z],last:g.fact,mode:g.mode,seen:seeSX(g,p)}]
 });
 for(const state of ['delivered','interrupted','expired'])percept('report '+state,(g,p)=>{
  for(let i=0;i<55&&!g.msg;i++){sx.tick++;sx.sec=sx.tick/30;senseSX(g,p,SX_STEP)}
  const pending=g.msg,receiver=by('driver');
  if(!pending)return [false,{pending:false}];
  p.x=19;p.z=14;relaySX(g);const premature=!!receiver.fact;
  if(state==='interrupted')g.hp=0;
  sx.sec=state==='expired'?pending.expire+.05:pending.at+.05;sx.tick=Math.ceil(sx.sec*30);relaySX(g);
  const actual=receiver.fact;
  const accepted=actual?.why==='report'&&actual.x===pending.x&&actual.z===pending.z&&receiver.mode==='search';
  return [!premature&&(state==='delivered'?accepted:!actual&&when('report')===null),{pending,actual,premature}]
 });
 percept('friendly in muzzle line blocks fire',(g,p)=>{
  const b=by('driver');Object.assign(b,{x:3,z:-6});
  const blocked=guardShotSX(g,p);b.z=-4;
  const clear=guardShotSX(g,p);
  return [!blocked&&clear,{blocked,clear}]
 });
 sxPage='start';return {stepHz:30,marks,scenarios,counterexamples,senses,failures}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:450}});
  const pageErrors=[];page.on('pageerror',e=>{console.error(e.message);pageErrors.push(e.message)});
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:src.replace(seam,()=>('window.verifyWorld='+verifyWorld.toString()+';'))}));
  await page.goto('http://sx-qa.test/');
  await page.waitForFunction(()=>typeof window.verifyWorld==='function'&&document.querySelector('#loading').hidden,null,{timeout:15000});
  const evidence=await page.evaluate(()=>window.verifyWorld());
  const result={sha256:sha,browser:browser.version(),pageErrors,...evidence};
  fs.writeFileSync('qa/sx/duty.json',JSON.stringify(result,null,1));
  console.log({sha256:sha,processes:evidence.scenarios.length,disruptions:evidence.counterexamples.length,senses:evidence.senses.length,failures:evidence.failures.length});
  if(pageErrors.length||evidence.failures.length){process.exitCode=1;console.log(JSON.stringify(evidence.failures).slice(0,2500))}
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
