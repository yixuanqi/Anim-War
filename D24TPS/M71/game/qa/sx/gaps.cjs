'use strict';
// Run on B or D from game/. Only the test page receives this adapter.
const fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const src=fs.readFileSync(process.argv[2]||'dist/shuangxi.html','utf8');
function measure(){
 function reset(){
  sx=freshSX();sxPage='';sxWait=0;sxStamp=0;sxMute=true;sxLog.length=0;sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;
  dynamicSX(sx)
 }
 let cases=[],failures=[];
 function check(val,name,data){cases.push({name,pass:!!val,data});if(!val)failures.push(name)}
 reset();
 const points={},seen=[],intervals=[];
 let changes='',quiet=false,guardHere=0;
 for(let i=1;i<=90*30;i++){
  stepSX();
  const [guard,driver,man,oak,c]=sx.units;
  const office=yardOfficeSX(),clank=!!yardClatterSX();
  const state=[office,clank,man.pose==='tend',guard.post];
  const tag=JSON.stringify(state);
  if(tag!==changes){intervals.push([i/30,...state]);changes=tag}
  if(man.pose==='tend'&&!points.sip)points.sip=[i/30,sx.truck.loaded,gapSX(man,sx.units[5])];
  if(!points.door&&c.z>4.2)points.door=i/30;
  if(points.door&&!points.back&&c.x>14&&c.z<4)points.back=i/30;
  if(i%15===0){
   const target={...sx.player,x:18,z:6.5,crouch:1,prone:0,stance:1};
   const watchers=sx.units.filter(e=>idleAbleSX(e)&&seeSX(e,target)>0).map(e=>e.id);
   seen.push([i/30,...watchers]);
   if(i<8*30&&watchers.includes('guard'))guardHere++;
   if(!watchers.length&&i>=24*30&&i<=44*30&&c.x<12)quiet=(quiet||0)+.5
  }
 }
 check(guardHere>0&&quiet>=10,'same entrance under watch then exposed to no observer',{guardHere,quiet,seen});
 check(points.door<20&&points.back>45,'clerk physically leaves and returns',points);
 check(points.sip&&points.sip[0]<45&&points.sip[1]<12&&points.sip[2]<2&&sx.units[2].gaveWater,'porter stops for casualty then resumes',intervals);
 function acoustic(n,what){
  reset();for(let i=0;i<n*30;i++)stepSX();
  const e=sx.units[1],p={...sx.player,x:e.x,z:e.z+5.8};
  const hammer=!!yardClatterSX();
  noiseSX(p,what==='gun'?53:8.4,what);
  return [hammer,sxLog.find(e=>e.type==='hear')?.detail?.who??null]
 }
 const on=acoustic(7,'step'),off=acoustic(3,'step'),gun=acoustic(7,'gun');
 check(on[0]&&!on[1]&&!off[0]&&off[1]==='driver'&&gun[1],'identical steps under hammer, quiet, gun control',{on,off,gun});
 reset();for(let i=0;i<7*30;i++)stepSX();
 const driver=sx.units[1];
 noiseSX({...sx.player,x:driver.x,z:driver.z+.6},4,'step');
 check(driver.mode==='search'&&!yardClatterSX(),'nearby sound interrupts masking',driver.mode);
 reset();for(let i=0;i<7*30;i++)stepSX();
 const mechanic=sx.units[1];
 const near={...sx.player,x:mechanic.x,z:mechanic.z-1.48,stance:0,prone:0};
 mechanic.yaw=0;near.z=mechanic.z+1.48;
 check(seeSX(mechanic,near)>0,'no immunity in front of a busy worker');
 sxPage='start';return {cases,failures}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:450}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:src.replace('/* SX QA SEAM */',()=>('window.measureGaps='+measure.toString()+';'))}));
  await page.goto('http://sx-gaps.test/');
  const result=await page.evaluate(()=>window.measureGaps());
  fs.mkdirSync('../gaps',{recursive:true});
  fs.writeFileSync('../gaps/gaps.json',JSON.stringify({sha256:crypto.createHash('sha256').update(src).digest('hex'),errors,...result},null,1));
  console.log(result.cases.length,result.failures,errors);
  if(result.failures.length||errors.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
