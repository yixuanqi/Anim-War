// From the game root, node qa/sx/goods.cjs dist/shuangxi.html ../supply
// Isolated, ephemeral fixture against a built candidate. Never changes the shipped game.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const src=fs.readFileSync(process.argv[2]||'dist/shuangxi.html','utf8');
const out=process.argv[3]||'../supply';
fs.mkdirSync(out,{recursive:true});
function runTests(){
 const tests={},values={};
 function check(k,v){tests[k]=!!v}
 function reset(quiet=true){
  sx=freshSX();sxMute=true;sxPage='';sxWait=0;sxHold=false;sxStamp=0;
  sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;sxLog.length=sxTape.length=0;
  if(quiet)for(const e of sx.units)e.hp=0;
  dynamicSX(sx);return sx.player
 }
 const act=k=>{inputSX(k);inputSX(k,false)};
 const pass=n=>{for(let i=0;i<n;i++)stepSX()};
 const at=(x,z)=>Object.assign(sx.player,{x,z,stance:0,prone:0,crouch:0});
 const take=()=>act('KeyF');
 let p=reset();sxRender(0);
 check('initial mesh',goodsMeshesSX.rolls.visible&&goodsMeshesSX.bottle.visible&&coatSX.visible&&breadSX.visible);
 at(22,22.016);take();take();
 check('spare flask once',sx.bag.water===2);
 p.energy=12;act('KeyY');check('drink one',sx.bag.water===1&&p.energy===40);
 act('KeyY');act('KeyY');check('two sips only',sx.bag.water===0&&p.energy===68);
 at(20.08,4.9);take();check('cannot reach through wall',!sx.bag.gauze);
 at(18.95,2.8);take();take();check('sterile roll once',sx.bag.roll===2&&sx.bag.clean&&p.hp===52);
 act('KeyB');pass(50);act('KeyB');pass(20);check('cancel clean wrap',p.hp===52&&sx.bag.roll===2&&sx.bag.clean);
 act('KeyR');pass(130);check('pressure leaves clean gauze',p.hp===52&&sx.bag.roll===2&&sx.bag.clean);
 act('KeyB');pass(112);check('clean wrap',p.hp===70&&sx.bag.roll===1&&!sx.bag.clean);
 hurtSX(22,{id:'test'});act('KeyB');pass(114);check('second ordinary wrap',p.hp===61&&sx.bag.roll===0);
 at(21.2,1.6);p.yaw=p.view=.55;take();take();pass(54);check('one road copy',sx.bag.road&&sx.story.length===1&&sx.story[0].includes('井台'));
 at(-20.55,3.22);take();take();check('wear dry coat',sx.bag.coat);
 at(-8,-5.52);take();p.energy=15;act('KeyG');act('KeyG');take();
 check('eat once',sx.bag.ate&&sx.bag.food&&p.energy===55);
 sxRender(0);
 check('props gone',!goodsMeshesSX.rolls.visible&&!goodsMeshesSX.bottle.visible&&!coatSX.visible&&!breadSX.visible&&winter.visible);
 check('checkpoint',saveSX());
 const restored=readSX().d,old=JSON.stringify(sx.bag);
 reset();sxRender(0);
 check('restart',goodsMeshesSX.rolls.visible&&goodsMeshesSX.bottle.visible&&coatSX.visible&&breadSX.visible&&!winter.visible);
 sx=restored;dynamicSX(sx);sxRender(0);
 check('restored',old===JSON.stringify(sx.bag)&&winter.visible&&!breadSX.visible&&!goodsMeshesSX.bottle.visible&&!goodsMeshesSX.rolls.visible);
 function effort(coat,ate){
  const p=reset();at(-34.5,30);Object.assign(sx.bag,{coat,ate,food:ate});p.energy=60;p.yaw=p.view=Math.PI;
  inputSX('ShiftLeft');inputSX('KeyW');pass(60);
  inputSX('KeyW',false);inputSX('ShiftLeft',false);
  const sprint=p.energy;act('KeyZ');pass(60);const rest=p.energy;
  inputSX('KeyW');pass(60);inputSX('KeyW',false);
  return {sprint,recovery:rest-sprint,crawl:p.energy-rest,cold:p.cold,hp:p.hp}
 }
 const a=values.low=effort(false,false),b=values.dry=effort(true,false),c=values.fed=effort(false,true);
 check('warm while crawling',b.cold<a.cold&&b.crawl>a.crawl&&b.recovery>a.recovery);
 check('longer run with food',c.sprint>a.sprint&&c.recovery>a.recovery);
 check('no automatic heal or damage',[a,b,c].every(v=>v.hp===52));
 function duty(absent,already){
  const p=reset(false);Object.assign(p,{x:-34,z:36});
  if(absent)sx.units[3].hp=0;
  if(already)sx.bag.food=true;
  pass(6000);sxRender(0);
  const ev=sxLog.filter(t=>t.type==='foodGone');
  return {tick:ev[0]?.tick,count:ev.length,gone:sx.bag.foodGone,onScale:breadSX.visible}
 }
 const live=values.live=duty(false,false),lost=values.lost=duty(true,false),taken=values.taken=duty(false,true);
 check('porter takes one late ration',live.count===1&&live.gone&&!live.onScale);
 check('without porter ration stays',!lost.count&&!lost.gone&&lost.onScale);
 check('cannot double claim',!taken.count&&!taken.gone&&!taken.onScale);
 sxPage='start';return {trial:SX_TRIAL,tests,values}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:880,height:490}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:src.replace('/* SX QA SEAM */',()=>('window.checkSupplies='+runTests.toString()+';'))}));
  await p.goto('http://yard-goods.test/');
  if(errors.length)throw Error(errors.join('\n'));
  const data=await p.evaluate(()=>window.checkSupplies());
  data.sha256=crypto.createHash('sha256').update(src).digest('hex');data.errors=errors;
  fs.writeFileSync(path.join(out,'goods-'+data.trial+'.json'),JSON.stringify(data,null,2));
  console.log(data);
  if(errors.length||Object.values(data.tests).includes(false))process.exitCode=1;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
