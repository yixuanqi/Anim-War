'use strict';
// Q03. Real chapter systems with a silent cast and one explicit two-riser terrain fixture.
const fs=require('fs'),crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const source=fs.readFileSync(process.argv[2]||'dist/shuangxi.html','utf8');
const sha256=crypto.createHash('sha256').update(source).digest('hex');
function verifyPose(){
 const failures=[],motions=[],care=[],orig=heightSX;
 const log=(key,val)=>{if(!val)failures.push(key)};
 const act=c=>{inputSX(c);inputSX(c,false)};
 const pass=n=>{for(let i=0;i<n;i++)stepSX()};
 function walk(c,n){inputSX(c);pass(n);inputSX(c,false)}
 function fresh(x,z,yaw,wound){
  sx=freshSX();sxPage='';sxLast=sxWait=sxStamp=0;sxMute=true;
  sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;sxLog.length=0;sxTape.length=0;
  for(const e of sx.units)e.hp=0;
  const p=sx.player;
  Object.assign(p,{x,z,yaw,view:yaw,stance:0,prone:0,pain:wound?.6:0,hp:wound?52:76,health:wound?60:100,bound:!wound});
  dynamicSX(sx);return p
 }
 for(let [name,x,z,yaw,ticks] of [
  ['truck',0,4.65,Math.PI,88],['window',-26.2,0,Math.PI/2,60],
  ['sandbag',-17,21,Math.PI,60],['slope',11,28,0,64],
  ['step',-28,2,0,76],['ditch',11,34.9,Math.PI/2,64]
 ])for(let wound of [false,true]){
  if(name==='step')heightSX=(u,v)=>orig(u,v)+(u< -26?(v>5.5?.32:v>4.15?.16:0):0);
  const p=fresh(x,z,yaw,wound),id=name+(wound?'/wound':'/healthy');
  const record={id,points:[],fixture:name==='step'?'two 16 cm risers':'yard'},start=failures.length;
  const pt=k=>{record.points.push([k,sx.tick,p.x,p.z,heightSX(p.x,p.z),p.stance,p.prone,p.aim,p.yaw,p.hp])};
  const dist=()=>Math.hypot(p.x-x,p.z-z);
  pt('start');log(id+' clear',!bodyBlockedSX(p,x,z));
  act('KeyZ');pass(10);log(id+' slow',p.prone>0&&p.prone<.7&&!p.dive);pass(18);pt('prone');log(id+' prone',p.prone===1);
  walk('KeyW',20);pt('forward');log(id+' forward',dist()>.55);
  walk('KeyS',20);pt('back');log(id+' back',dist()<.08);
  walk('ArrowRight',13);pt('turn');log(id+' turn',Math.abs(p.yaw-yaw)>.55);
  walk('ArrowLeft',13);pass(2);
  act('KeyX');pass(8);pt('aim');log(id+' aim',p.prone===1&&p.aim===1);
  act('KeyX');pass(8);act('KeyR');pass(16);log(id+' press',p.press>0);
  act('KeyM');pass(10);log(id+' pause',sxPage==='pause'&&!p.press);panelSX('');pass(2);
  pt('resume');log(id+' resume',p.prone===1&&sx.bag.roll===1);
  act('KeyZ');pass(27);pt('rise');log(id+' rise',p.stance===0&&!p.prone);
  act('KeyQ');pass(7);pt('dive');log(id+' dive',p.dive>0&&p.prone>.8&&dist()>.6);
  if(wound){const hp=p.hp;hurtSX(1,{id:'fixture'});log(id+' dive hittable',p.hp===hp-1)}
  pass(18);walk('KeyW',ticks);pt('approach');
  log(id+' travel',dist()>2);
  if(name==='truck'){
   log(id+' under',Math.abs(p.z)<.55);act('KeyZ');pass(25);pt('headroom');
   log(id+' truck no stand',p.stance===2&&p.prone===1);
   act('KeyC');pass(20);log(id+' truck no crouch',p.stance===2&&p.prone===1);
   act('KeyX');pass(9);pt('low aim');log(id+' low aim',p.aim===1&&p.prone===1);act('KeyX');pass(9)
  }
  if(name==='step')log(id+' up steps',heightSX(p.x,p.z)-heightSX(x,z)>.3);
  if(name==='slope')log(id+' slope',Math.abs(heightSX(p.x,p.z)-heightSX(x,z))>.5);
  if(name==='ditch')log(id+' wet',p.cold>.18);
  if(name==='window')log(id+' window blocks crawl',p.x< -22.6&&p.x> -24);
  if(name==='sandbag')log(id+' wall blocks crawl',p.z>17.5&&p.z<19);
  walk('KeyS',90);pt('retreat');act('KeyZ');pass(28);pt('free');
  log(id+' escape',p.stance===0&&!p.prone&&!bodyBlockedSX(p,p.x,p.z));
  record.actions=sxTape.slice();record.ok=start===failures.length;motions.push(record);
  heightSX=orig
 }
 for(const mode of ['cancel','move','hit','pause','reload','complete','press','bleed']){
  const p=fresh(11,34.9,Math.PI,true);act('KeyZ');pass(26);
  if(mode==='reload')log('save',saveSX());
  p.bleed=1;const hp=p.hp;
  if(mode==='press'){act('KeyR');pass(128);log('press',p.hp===hp&&!p.bleed&&sx.bag.roll===1)}
  else if(mode==='bleed'){pass(90);log('bleed once',Math.abs(hp-p.hp-1.59)<1e-6)}
  else{
   if(mode==='reload')log('block bleeding save',!saveSX());
   act('KeyB');pass(103);log(mode+' before finish',p.wrap>.98&&sx.bag.roll===1&&p.hp===hp);
   if(mode==='move')walk('KeyW',1);
   if(mode==='cancel')act('KeyB');
   if(mode==='hit')hurtSX(3,{id:'fixture'});
   if(mode==='pause'){act('KeyM');panelSX('')}
   if(mode==='reload'){log('no save mid-action',!saveSX());sx=readSX().d;dynamicSX(sx)}
   pass(5);
   if(mode==='complete'){
    act('KeyB');pass(110);log(mode,sx.bag.roll===0&&p.hp===65&&!p.bleed&&p.bound);
    log('save after',saveSX());sx=readSX().d;pass(2);log('restore after',sx.bag.roll===0&&sx.player.hp===65)
   }else log(mode,sx.bag.roll===1&&!sx.player.wrap&&sx.player.hp<=hp)
  }
  log(mode+' pose',sx.player.prone===1);care.push({mode,hp:sx.player.hp,roll:sx.bag.roll,bleed:sx.player.bleed})
 }
 sxPage='start';return {motions,care,failures}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try {
  const p=await browser.newPage({viewport:{width:640,height:400}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace('/* SX QA SEAM */',()=>('window.verifyPose='+verifyPose.toString()+';'))}));
  await p.goto('http://sx-pose.test/');
  const data=await p.evaluate(()=>window.verifyPose());
  fs.writeFileSync('qa/sx/pose.json',JSON.stringify({sha256,browser:browser.version(),errors,...data},null,1));
  console.log({sha256,motions:data.motions.length,care:data.care.length,failures:data.failures,errors});
  if(data.failures.length||errors.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
