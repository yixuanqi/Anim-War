'use strict';
// Instrument only the private test response. No network, no existing saves.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
process.chdir(path.resolve(__dirname,'..'));
const red=process.argv[2]==='--red',tag=red?'M71':process.argv[3]||'yard',out='evidence/'+tag;
if(!/^[A-Za-z0-9_-]+$/.test(tag))throw Error(tag);
fs.mkdirSync(out,{recursive:true});
const file=red?'M71/dist/Anim-War-Motion-AB.html':process.argv[2]||'dist/yard.html';
const src=fs.readFileSync(file,'utf8'), seam='/* SX QA SEAM */';
if(src.split(seam).length!==2)throw Error('Expected one private verification seam');
function probe(){
 const tests=[],shots={},perch=[];
 function check(name,v,details){tests.push({name,ok:!!v,details})}
 function click(k){sxPanel.querySelector('[data-page="'+k+'"]').click()}
 function reset(){beginSX(freshSX());sxMute=true;return sx.player}
 function advance(t){while(!sxPage&&!sxHold&&sx.tick<t){
  stepSX();
  if(sx.tick%6===0&&sx.seenWork)for(const [name,id] of [['drink',2],['hinge',3],['litter',2],['clerk',4]]){
   if(sx.seenWork[name]!==sx.tick||shots[name])continue;
   view(name);
   const e=sx.units[id],pos=V(e.x,heightSX(e.x,e.z)+1.56,e.z);
   const obstruction=traceSX(camera.position,pos).id,ndc=pos.project(camera).toArray();
   perch.push({name,tick:sx.tick,id:e.id,obstruction,ndc});
  }
 }}
 function view(id){sxRender(.1);camera.updateMatrixWorld();shots[id]=canvas.toDataURL('image/jpeg',.88)}
 function run(){
  const mainKey=SX_KEY;
  check('first-input-audio',!!sxAudio,sxAudio?.state||'uninitialised');
  const p=reset();view('start');panelSX('pause');
  check('order-in-journal',sxPanel.innerText.includes('过河')&&sxPanel.innerText.includes('白石教堂'));
  click('back');inputSX('KeyW');advance(155);inputSX('KeyW',false);view('rail');
  check('rail-tells-me-how-to-look',$('#sxListen').textContent.includes('细看'),$('#sxListen').textContent);
  sxFocus=true;
  p.view=p.yaw=Math.atan2(-1-p.x,1-p.z);p.pitch=.09;
  for(let i=0;i<5;i++)sxRender(.1);
  advance(855);view('observe');
  advance(5549);view('hammer');
  advance(6091);view('carry');
  advance(8820);const past=saveSX();
  check('witnessed-care-and-litter',perch.some(u=>u.name==='drink')&&perch.some(u=>u.name==='litter'),perch);
  check('clerk-visible-when-noted',perch.some(u=>u.name==='clerk'&&!u.obstruction&&u.ndc.every(n=>Math.abs(n)<=1)));
  advance(10800);watchYardSX();view('depart');
  check('no-advance-directions',!sx.observedTruck&&!sx.story.some(s=>s.includes('拐上了横路')),{tick:sx.tick,x:sx.truck.x,story:sx.story.slice()});
  advance(10826);
  check('separate-engine-and-movement',sx.heardEngine&&sx.observedDeparture&&!sx.observedTruck,{x:sx.truck.x,story:sx.story.slice(-2)});
  p.view+=Math.PI;advance(11150);
  check('turning-away-hides-route',!sx.observedTruck);
  panelSX('pause');const previous=readSX()?.d;click('new');
  advance(900);sx.player.hp=0;stepSX();
  const label=sxPanel.querySelector('[data-page=load]')?.innerText;
  if(label)click('load');
  check('new-life-has-own-retry',past&&previous.tick>8000&&(!label||sx.tick<=900)&&!sx.story.length,{old:previous.tick,label,resumed:sx.tick,story:sx.story});
  let good=0;
  for(let i=0;i<20;i++){
   reset();const a=sx.player;a.ammo=3;sx.story.push('run-'+i);
   if(!saveSX())break;
   a.ammo=2;if(!saveSX())break;
   const db=window.localStorage;db.setItem(SX_KEY+'.'+db.getItem(SX_KEY),'{broken');
   a.hp=0;stepSX();const back=sxPanel.querySelector('[data-page=load]');
   if(!back)break;back.click();
   if(sx.player.ammo!==3||sx.story.join('')!=='run-'+i)break;
   good++
  }
  check('20-retries-one-corrupt-slot-each',good===20,good);
  reset();const hold=sx.player;Object.assign(hold,{x:-35,z:34,view:0});
  actionSX('KeyT');eventSX('hammer','小心钉子');
  check('no-unheard-wake',sxWait>0);
  const q=reset();Object.assign(q,{x:18,z:-.43,stance:1,crouch:1,prone:0,yaw:Math.PI,view:Math.PI});
  m6Start('meds');for(let k=0;k<10;k++)stepSX();view('search');
  const job=!!m6Job,g=sx.units[0];factSX(g,q,'see',10);view('danger');
  check('threat-opens-view',job&&camera.fov>48,{job,fov:camera.fov});
  const a=reset();Object.assign(a,{x:37.3,z:22.3,stance:1,crouch:1,prone:0,view:Math.PI+.15,yaw:Math.PI+.15});view('orchard');
  // Repeatable camera pass through the actual east orchard in several poses.
  const path={visible:0,valid:0,clear:0,inside:0};
  const gpu=renderer.render;renderer.render=()=>{};
  for(const [stance,prone,crouch] of [[0,0,0],[1,0,1],[2,1,0]])for(const x of [25,28,30,34,36])for(const z of [24,20,17,14]){
   for(const yaw of [Math.PI,Math.PI-.37,Math.PI+.37]){
    Object.assign(a,{x,z,view:yaw,yaw,pitch:.15,stance,prone,crouch});
    if(bodyBlockedSX(a,x,z))continue;
    sxRender(.033);path.valid++;
    const anchor=V(x,heightSX(x,z)+1.89-.38*crouch-.96*prone,z),c=camera.position;
    if(hero.visible)path.visible++;
    if(!traceSX(anchor,c,.09).id)path.clear++;
    if(canopyArmSX.some(t=>t.leaves.some(k=>acrossSX(c,c,k)===0)))path.inside++;
   }
  }
  renderer.render=gpu;
  check('orchard-free-camera',path.valid>=100&&path.visible/path.valid>=.76&&path.clear===path.valid&&!path.inside,path);
  Object.assign(a,{x:25,z:17,yaw:Math.PI,view:Math.PI,stance:0,prone:0,crouch:0,pitch:.15});view('low-bough');
  const before=sx.story.length,b=sx.player;Object.assign(b,{x:5.3,z:28.33,stance:2,prone:1,crouch:0});
  Object.assign(sx.truck,{phase:'depart',x:19,z:6.2});dynamicSX(sx);
  b.view=b.yaw=Math.atan2(19-b.x,6.2-b.z);b.pitch=0;
  watchYardSX();
  check('verified-direction-after-turn',sx.observedTruck&&sx.story.length>before,{story:sx.story,view:b.view});
  if(typeof localThreatSX!=='undefined'){
   const p=reset(),u=sx.units[0];
   Object.assign(p,{x:-34,z:32});factSX(u,u,'report',10);
   actionSX('KeyT');sxRender(.02);
   check('remote-search-does-not-freeze-player',!!sxWait&&!dangerSX()&&!pursuedSX()&&!$('#sxSense').textContent&&saveSX());
   const id=sx.run24;
   const q=reset(),orig=Storage.prototype.setItem;
   Storage.prototype.setItem=()=>{throw Error('quota')};
   const blocked=!saveSX();q.hp=0;stepSX();
   const current=sx.run24;
   click('load');Storage.prototype.setItem=orig;
   check('quota-and-retry-stay-in-life',blocked&&sx.run24===current&&sx.tick===0&&sx.player.x===6.42);
   const twice=saveSX()&&saveSX();sx.player.hp=0;stepSX();
   const opt=sxPanel.querySelector('[data-page=history]');opt?.click();
   check('manual-history-only',twice&&opt&&sx.run24===id&&sx.player.x===-34);
  }
  return {tests,shots,mainKey};
 }
 return run()
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:640}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const saved=['animwar.m6.sculta.motion71.D','animwar.m6.sculta.D','homebound.p3.1','animwar.shuangxi.yard1b.D','homebound.p3.1.win35','homebound.p3.wardrobe','homebound.range.3','animwar.shuangxi.v1',...red?[]:['animwar.m6.sculta.motion71.review.full.D','animwar.m6.sculta.motion71.review.meds.D','animwar.shuangxi.d24.banks.chapter.D','animwar.shuangxi.d24.c.banks.chapter.D','animwar.shuangxi.d24.d.banks.shore.D','animwar.shuangxi.d24.d.banks.ford.D','animwar.shuangxi.d24.c.banks.shore.D','animwar.shuangxi.d24.c.banks.ford.D','animwar.shuangxi.d24.banks.shore.D','animwar.shuangxi.d24.banks.ford.D']].flatMap(k=>[k,k+'.0',k+'.1']);
  await page.addInitScript(list=>list.forEach((k,i)=>window.localStorage.setItem(k,'unchanged '+i)),saved);
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:src.replace(seam,()=>('window.beginDirect24=()=>beginSX(freshSX());window.testYard24='+probe.toString()+';'))}));
  await page.goto('http://yard24.test/?play=B');
  // M7.1 review links start without a gesture. Reproduce the same condition on
  // standalone pages, bypassing the menu's pre-existing WebAudio activation.
  if(await page.locator('[data-page=new]').isVisible())await page.evaluate(()=>window.beginDirect24());
  await page.keyboard.press('e');
  const {shots,...report}=await page.evaluate(()=>window.testYard24());
  const intact=await page.evaluate(list=>list.every((k,i)=>window.localStorage.getItem(k)==='unchanged '+i),saved);
  report.tests.push({name:'old-save-byte-identical',ok:intact,details:saved.length});
  for(const [s,u] of Object.entries(shots))fs.writeFileSync(path.join(out,s+'.jpg'),Buffer.from(u.split(',')[1],'base64'));
  const failures=report.tests.filter(c=>!c.ok).map(c=>c.name);
  const result={sha:crypto.createHash('sha256').update(src).digest('hex'),browser:browser.version(),errors,...report,failures};
  fs.writeFileSync(path.join(out,'yard24.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
  if(errors.length||(!red&&failures.length)||red&&!['new-life-has-own-retry','no-advance-directions','order-in-journal','first-input-audio','no-unheard-wake'].every(x=>failures.includes(x)))process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
