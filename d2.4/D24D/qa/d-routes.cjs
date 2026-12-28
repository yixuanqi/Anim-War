// Chapter only. F04's original keyboard sequence, then fixed-step kb/mouse decisions.
// Every bifurcation uses a normal M save and a normal Continue. No game state edits.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const label=process.argv[2],build=process.argv[3]||'D';
if(!/^[a-zA-Z0-9_-]+$/.test(label||'')||!['C','D'].includes(build))throw Error('node qa/d-routes.cjs <unique-label> [C|D]');
const baseline=build==='C',dir='evidence/routes/'+label,source=(baseline?'../D24C/':'')+'dist/river.html';
const old='../D24C/evidence/blind/F04/',f04=fs.readFileSync(old+'keys.txt','utf8');
const html=fs.readFileSync(source,'utf8'), seam='/* SX QA SEAM */';
if(!html.includes(seam))throw Error('QA seam missing');
fs.mkdirSync('evidence/routes',{recursive:true});fs.mkdirSync(dir);
const report={label,build,source,driverSHA:sha(fs.readFileSync(__filename)),sha256:sha(html),oldKeysSHA:sha(f04),sourceSave:fs.readFileSync(old+'build.txt','utf8').trim(),prefix:[],routes:{},errors:[]};
const check=(ok,msg)=>{if(!ok)report.errors.push(msg)};
const flush=()=>fs.writeFileSync(dir+'/routes.json',JSON.stringify(report,null,1));

function install(){
 const round=n=>Math.round(100*n)/100;
 const path=[];
 const state=()=>{
  const p=sx.player,w=sx.river;
  return {tick:sx.tick,time:timeSX(),x:round(p.x),z:round(p.z),layer:p.layer,side:w.side,phase:w.phase,view:round(p.view),stance:p.stance,hp:round(p.hp),ammo:p.ammo,energy:round(p.energy),wet:w.wet,cold:round(p.cold),bleed:p.bleed,page:sxPage,hold:sxHold,finish:w.finish||0,truck:[sx.truck.phase,round(sx.truck.x),round(sx.truck.z),sx.truck.blocked24||''],edge:w.edgeUntil>=sx.tick?w.edge:'',tip:sxTipTime>0?sxTip:''}
 };
 const act=k=>{inputSX(k);inputSX(k,false)};
 function step(n){
  for(let i=0;i<n&&!sxPage;i++){
   if(sxHold)act('KeyT');
   stepSX();
   if(sx.tick%9===0&&!sxWait)sxRender(.3);
  }
 }
 function face(x,z,pitch=.10){
  const p=sx.player;
  lookSX(vAngle(p.view-Math.atan2(x-p.x,z-p.z))/.0045,(pitch-p.pitch)/.0045)
 }
 function go(x,z,run=false){
  const p=sx.player;
  let best=1e6,stall=0;
  face(x,z);inputSX('KeyW');if(run)inputSX('ShiftLeft');
  for(let i=0;i<4500&&!sxPage;i++){
   const r=Math.hypot(p.x-x,p.z-z);if(r<.17)break;
   if(r<best-.005){best=r;stall=0}else if(++stall>35)break;
   if(i%6===0)face(x,z);step(1)
  }
  inputSX('KeyW',false);inputSX('ShiftLeft',false);
  return Math.hypot(p.x-x,p.z-z)<.19
 }
 window.drive=ops=>{
  for(const op of ops){
   if(sxPage)break;
   const [k,...args]=op;
   let stalled=false;
   if(typeof k==='number')stalled=!go(...op);
   else if(k==='pose'){
    if(sx.player.stance!==args[0]){act(args[0]===2||sx.player.stance===2?'KeyZ':'KeyC');step(25)}
   }else if(k==='step')step(args[0]);
   else if(k==='face')face(...args);
   else if(k==='until')step(args[0]-sx.tick);
   else if(k==='wait'){
    const goal=args[0];
    while(sx.tick<goal&&!sxPage){
     if(!sxWait)act('KeyT');
     step(Math.min(30,goal-sx.tick));
    }
    if(sxWait)act('KeyT')
   }else if(k==='heal'){
    if(sx.player.bleed){act(sx.bag.roll?'KeyB':'KeyR');step(126)}
   }else act(k);
   path.push({op,...state(),stalled});
   if(stalled)break
  }
  if(ops.length)sxRender(1/30);
  return {...state(),stall:path.at(-1)?.stalled}
 };
 window.trace=()=>({path,log:sxLog,journey:sx.river.journey,bag:sx.bag,tape:sxTape});
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 report.browser=browser.version();
 async function session(save){
  const p=await browser.newPage({viewport:{width:760,height:480},storageState:save});
  p.on('pageerror',e=>{report.errors.push(e.message)});
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html.replace(seam,()=>'('+install.toString()+')();')}));
  const now=new Date('2026-12-28T08:00:00Z');
  await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+60000));
  await p.goto('http://d1-routes.test/#chapter');
  return p
 }
 const snap=(p,file)=>p.screenshot({path:dir+'/'+file+'.jpg',quality:90,timeout:15000});
 const drive=(p,...ops)=>p.evaluate(a=>window.drive(a),ops);
 try{
  const p=await session();
  async function wait(t){while(t>0){const h=Math.min(t,180);await p.clock.fastForward(h);t-=h}}
  for(const cmd of f04.trim().split(/\r?\n/).slice(0,33)){
   const num=+cmd.slice(0,3);
   if(num){
    for(const op of cmd.slice(4).trim().split(/ +/)){
     const [k,t]=op.split(':');
     if(k==='start'){await p.keyboard.press('Enter');await wait(60)}
     else if(/^\d+$/.test(k))await wait(+k);
     else{const keys=k.split('+');for(const key of keys)await p.keyboard.down(key);if(t)await wait(+t);for(const key of keys.reverse())await p.keyboard.up(key)}
    }
    await wait(38)
   }
   const row={cmd,...await drive(p)};
   if([17,21,22,25,26,32].includes(num))await snap(p,'F04-'+num)
   report.prefix.push(row);flush()
  }
  await p.keyboard.press('m');
  const save=await p.context().storageState();
  await p.close();
  const old=report.prefix.at(-1);
  check(old.tick===27862&&old.x===-45.72&&old.z===-27.25&&old.hp===39.9&&old.ammo===4&&report.prefix[21].page==='dead'&&report.prefix[22].tick===2221,'F04 original first loss, load and bridge approach');
  check(old.phase===(baseline?'open':'broken')&&old.time==='20:49'&&old.hp>0&&old.side==='south','F04 changed before choice');
  async function route(name,fn){
   const page=await session(name==='early'?undefined:save);
   const r=report.routes[name]={};
   await page.keyboard.press('Enter');
   const stages=r.stages={};
   async function stage(step,...ops){
    const row=stages[step]=await drive(page,...ops);
    await snap(page,name+'-'+step);
    console.log(name,step,row.tick,row.time,row.x,row.z,row.hp,row.energy,row.wet,row.phase,row.page,row.stall);
    if(row.stall&&step!=='blocked'||row.page==='dead')throw Error('failed at '+step);
    if(name==='early'&&step==='church'&&row.page==='pause')await page.keyboard.press('m');
    return row
   }
   try{
    r.start=await drive(page);
    r.startBag=await page.evaluate(()=>window.trace().bag);
    if(name!=='early'&&r.start.tick!==old.tick)throw Error('F04 reload failed');
    await fn(stage,r);
   }catch(e){report.errors.push(name+': '+e.message)}
   finally{
    const {path,log,journey,tape,bag}=await page.evaluate(()=>window.trace());
    Object.assign(r,{path,log,journey,bag,end:await drive(page)});
    fs.writeFileSync(dir+'/'+name+'-tape.json',JSON.stringify(tape));
    await page.close();flush()
   }
  }
  const stand=['pose',0],low=['pose',2],aid=['heal'],finish=['KeyF'];
  await route('early',async(stage,r)=>{
   await stage('bank',stand,[6.4,36.4],[-44,36.4],[-44,-17],[-43.7,-25],[-43.67,-31.3],low,[-43.7,-38]);
   await stage('north',[-43.68,-58.7],[-43.34,-64],stand,[-43,-68,true],aid,[-40,-72],[-30,-71.7],[-13,-69],[0,-71.6],[2,-74]);
   await stage('church',finish);
   await stage('back',low,['wait',19100],stand,[0,-71.6],[-13,-69],[-30,-71.7],low,[-40,-72],[-43,-68],[-43.3,-65],[-43.38,-60],[-43.7,-55],['face',-44,-46,.26]);
   await stage('blocked',[-43.7,-33.8]);
   if(baseline)await stage('south',[-43.7,-27],stand);
   else await stage('retreat',[-43.45,-59],[-43.3,-65],['face',-44,-46,.15]);
  });
  // Try the same deck first on both builds. Re-plan only if forward movement
  // actually stalls. Neither the destination nor the fallback looks at phase.
  await route('replan',async(stage,r)=>{
   await stage('bank',low,[-43.7,-30],[-43.7,-38],['face',-44,-46,.25]);
   const next=await stage('blocked',[-43.7,-55]);
   if(next.stall){
    await stage('retreat',[-43.7,-32],[-43.7,-27],stand,[-49,-29]);
    await stage('cross',[-49,-40.55],[-44,-40.55],[-44,-46],['face',-44,-51.55,0]);
    await stage('north',[-44,-51.55],[-49,-51.55],[-49,-62],aid,[-49,-65.5],[-43,-68]);
   }else await stage('north',[-43.68,-58.7],[-43.34,-64],stand,[-43,-68],aid);
   await stage('cover',[-40,-72],[-30,-71.7],aid);
   await stage('church',[-13,-69],[0,-71.6],[2,-74],finish)
  });
  for(const name of ['ford','wetEast','wetFord','east']){
   await route(name,async(stage,r)=>{
    const wet=name.startsWith('wet'),east=name.toLowerCase().endsWith('east');
    await stage('fromBank',stand,[-49,-29],['face',-44,-46,.2]);
    await stage('choice',...(wet?[[-49,-39.3],[-49,-29]]:[]),['until',28160],['face',-44,-46,.2]);
    if(!east){
     await stage('cross',[-49,-40.55],[-44,-40.55],[-44,-46],['face',-44,-51.55,0]);
     await stage('north',[-44,-51.55],[-49,-51.55],[-49,-62],aid,[-49,-65.5],[-43,-68]);
     await stage('church',[-40,-72],[-30,-71.7],[-13,-69],[0,-71.6],[2,-74],finish);
    }else{
     await stage('east',[-43.7,-24],[-38,-24],[-27,-24],[-13,-24.1],[0,-26],[13,-26],[25,-26],[40,-23],low,[49,-24.7],[55,-26.45],[60,-26.69],[65.4,-26.69],[66,-31.3]);
     await stage('yield',[65.7,-35],[66,-39.6],[64.12,-40.9],['face',67,-50,.15]);
     await stage('cross',[64.12,-46],['face',67,-60,.13]);
     await stage('north',[64.3,-50],[66,-51.5],stand,[66,-68],aid);
     await stage('church',[56,-68],[40,-68],[22,-68],[10,-68],[2,-74],finish)
    }
   })
  }
  const {early,replan,ford,east,wetEast,wetFord}=report.routes;
  const e=early.stages;
  check(early.start.tick===0&&early.start.x===6.42&&early.start.z===34&&early.start.page===''&&e.north?.hp===52&&e.north?.side==='north'&&e.church?.finish>0&&early.journey[0]?.by==='timber','early crossing and church');
  check(e.back?.layer==='timber'&&e.back?.phase===(baseline?'open':'broken')&&e.blocked?.stall===!baseline,'reverse attempt matches span');
  check(baseline?e.south?.side==='south'&&early.journey[1]?.to==='south':e.blocked?.z<=-49.55&&e.retreat?.layer==='land'&&e.retreat?.side==='north'&&early.journey.length===1,'reverse crossing or safe retreat');
  if(!baseline){
   for(const [type,at] of Object.entries({westFight:15300,bridgeWarn:18720,bridgeHit:18900,bridgeClosed:18900})){
    const events=early.log.filter(a=>a.type===type);
    check(events.length===1&&events[0].tick===at,'one occurrence '+type+' at '+at)
   }
  }
  check(replan.stages.blocked?.stall===!baseline&&replan.journey[0]?.by===(baseline?'timber':'ford')&&(baseline||replan.stages.retreat?.side==='south'&&replan.stages.retreat?.layer==='land'&&replan.stages.blocked?.z>=-42.45),'follow old bridge or retreat south and cross below');
  for(const [name,r] of Object.entries(report.routes)){
   const picked=bag=>['apples','coat','food','road','flask','gauze'].filter(k=>bag[k]).join(',');
   // The old F04 picked up an apple before dying and loading a checkpoint.
   // Only early is the all-new zero-pickup run. No branch awards new items.
   check(picked(r.startBag)===(name==='early'?'':'apples')&&picked(r.bag)===picked(r.startBag),'expected pickup history '+name);
   check(r.end.hp>0&&!r.end.bleed&&r.end.ammo===4&&r.stages.church?.finish>0&&r.stages.church?.page==='pause','survive without bleeding, four rounds and church '+name);
   if(name==='early'||name==='replan')continue;
   const wet=name.startsWith('wet'),east=name.toLowerCase().endsWith('east'),choice=r.stages.choice;
   check(choice?.tick===28160&&choice.wet===wet&&choice.layer==='land'&&Math.hypot(choice.x+49,choice.z+29)<.2,'matched start '+name);
   check(r.journey.length===1&&r.journey[0].by===(east?'stone':'ford')&&r.end.wet===!east&&r.end.hp===old.hp,'known route '+name);
   if(east)check(r.stages.yield?.truck[0]==='return'&&r.end.truck[2]>-32,'met and passed the returning truck '+name);
   if(choice)r.secondsToChurch=Math.round((r.end.tick-choice.tick)/.3)/100
  }
  for(const [west,eastern] of [[ford,east],[wetFord,wetEast]]){
   check(JSON.stringify(west.stages.choice)===JSON.stringify(eastern.stages.choice),'identical starting state for paired routes');
   check(west.secondsToChurch<eastern.secondsToChurch&&west.end.energy<eastern.end.energy&&west.end.cold>eastern.end.cold,'shallow route trades stamina and dryness for time');
  }
 }finally{flush();await browser.close()}
 console.log(report.errors);if(report.errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1})
