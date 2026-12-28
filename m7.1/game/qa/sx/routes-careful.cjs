// QA only. Closed-loop input controls, from spawn without setting any game positions.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const fs=require('node:fs'),crypto=require('crypto');
function drive(){
 const result=[];
 for(const name of ['orchard','west','coat','window','ditch']){
  beginSX(freshSX());sxMute=true;const p=sx.player;
  const path=[], trouble=[];
  function step(n){for(let i=0;i<n&&!sxPage;i++){
   if(sxHold)act('KeyT');
   stepSX()
  }}
  function act(code){if(!sxPage){inputSX(code);inputSX(code,false)}}
  const pos=()=>[+p.x.toFixed(2),+p.z.toFixed(2),sx.tick,Math.ceil(p.hp),p.stance];
  function face(x,z){lookSX(vAngle(p.view-Math.atan2(x-p.x,z-p.z))/.0045,0)}
  function go(x,z,run=false){
   if(sxPage)return;
   face(x,z);
   let best=1e3,stall=0;
   inputSX('KeyW');if(run)inputSX('ShiftLeft');
   for(let i=0;i<2000&&gapSX(p,{x,z})>.17&&!sxPage;i++){
    const r=gapSX(p,{x,z});
    if(r<best-.01){best=r;stall=0}else if(++stall>28){trouble.push([[x,z],pos()]);break}
    if(i%6===0)face(x,z);
    step(1)
   }
   inputSX('KeyW',false);inputSX('ShiftLeft',false);
   path.push(pos())
  }
  const stance=key=>{act(key);step(26)};
  const take=()=>{path.push([nearActionSX()?.[0]||'none',...pos()]);act('KeyF')};
  if(name==='orchard'){
   stance('KeyZ');go(37.73,34,true);go(37.73,20);go(34.3,18.75);go(34.3,-13);take()
  }
  if(name==='west'||name==='coat'){
   stance('KeyZ');go(6.4,36.4);go(-26.05,36.4,true);go(-26.05,23);
   stance('KeyZ');go(-26.05,6.5);
   if(name==='coat'){
    go(-26.05,.25);go(-23.45,.1);take();step(38);
    go(-20.68,3.28);take();go(-20.81,0);take();step(39);
    go(-26.08,0)
   }
   go(-26.05,6.6);go(-34.23,6.6);go(-34.23,-13);take()
  }
  if(name==='window'){
   go(18.9,31);go(18.9,22);go(18.9,9);go(18.85,2.8);take();
   go(19,1.32);go(20.7,1.18);face(22,2.8);take();step(54);go(18,2);go(18,6.3);go(24.97,6.3);go(24.97,-12.65);take()
  }
  if(name==='ditch'){
   go(5.3,28.15);face(-1,2);act('KeyE');step(68);
   for(let k=0;k<20&&!sxPage&&sx.time<1065;k++){
    act('KeyT');for(let i=0;sxWait&&i<2800&&!sxPage;i++)step(1);
    step(47)
   }
   path.push(pos())
  }
  result.push({name,path,trouble,page:sxPage,at:timeSX(),bag:sx.bag,hp:p.hp,ammo:p.ammo,
   history:sxLog.filter(e=>['confirm','hurt','shot','notice','hear','overheard','witness','supply','foodGone','depart','yardExit'].includes(e.type)).map(e=>[e.tick,e.type,e.detail])})
 }
 return result
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  for(const key of (process.argv[2]||'D')){
   const page=await browser.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.stack));
   const file=fs.readFileSync(key+'.html','utf8');
   await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:file.replace('/* SX QA SEAM */',()=>('window.runYard='+drive.toString()+';'))}));
   await page.goto('http://routes.test/');
   const trials=await page.evaluate(()=>window.runYard());
   for(const t of trials)console.log(key,t.name,t.page,t.at,t.ammo,Object.entries(t.bag).filter(([k,v])=>v===true).map(([k])=>k).join('/'),JSON.stringify(t.trouble),t.history.filter(e=>e[1]==='confirm').length);
   fs.writeFileSync('careful-'+key+'.json',JSON.stringify({sha:crypto.createHash('sha256').update(file).digest('hex'),errors,trials},null,1));
   if(errors.length||!trials.slice(0,2).every(t=>t.page==='end'&&t.ammo===4&&t.hp===52&&!t.bag.road&&!t.bag.coat&&!t.bag.food&&!t.bag.flask&&!t.bag.gauze))process.exitCode=1;
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})