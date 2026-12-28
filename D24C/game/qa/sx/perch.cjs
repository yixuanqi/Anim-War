// Geometry and camera checks, not blind play. Run from game/. Endpoint, LOS and
// exposure are sampled from a fresh clock at each site; cannot prove safe approach.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const source=fs.readFileSync(process.argv[2]||'dist/shuangxi.html','utf8');
const out=process.argv[3]||'../perch';fs.mkdirSync(out,{recursive:true});
function inspect(){
 const checks=[],shots={},positions=[];
 function check(name,ok,info){checks.push({name,ok:!!ok,info})}
 function reset(){
  sxPage='';sx=freshSX();sxMute=true;sxHold=false;sxStamp=0;sxWait=0;sxKeys.clear();sxLog.length=0;sxFocus=false;focusLensSX=0;sxAim=sxMouse=false;
  dynamicSX(sx);return sx.player
 }
 function snap(name){
  sxRender(.5);camera.updateMatrixWorld();
  shots[name]=canvas.toDataURL('image/jpeg',.9)
 }
 function advance(t){while(sx.tick<t&&!sxPage&&!sxHold)stepSX()}
 let p=reset();inputSX('KeyW');advance(239);inputSX('KeyW',false);snap('approach');check('crawl up bank',!dangerSX()&&p.z<26,[p.x,p.z]);sxFocus=true;snap('approach-focus');
 p=reset();inputSX('KeyZ');inputSX('KeyZ',false);advance(27);inputSX('KeyW');advance(166);
 check('rise and walk',p.z<24,[p.x,p.z]);
 check('window',!traceSX(V(4,1.85,17),V(4,1.85,13)).id&&blockSX(4,15.91,2,.34)&&traceSX(V(4,.37,17),V(4,.37,13)).id&&traceSX(V(6,1.85,17),V(6,1.85,13)).id);
 for(const [key,x,z] of [['coat',-20.44,5],['desk',22,4]]){
  const a=(u,y=1.68)=>V(x,y,z+u);
  check(key+' solid and opening',blockSX(x,z,2.3,.44)&&traceSX(a(2),a(-.68)).id===''&&traceSX(a(2,.71),a(-.68,.71)).id==='sill'&&traceSX(a(2,3),a(-.68,3)).id==='wall');
  Object.assign(p,{x:x-1.22,z:z+4.85,view:Math.PI,yaw:Math.PI,pitch:.032,stance:1,crouch:1,prone:0,move:0});
  for(let i=0;i<18;i++)poseSX(1/30,{...p,pitch:-p.pitch,floor:heightSX});
  sxFocus=true;snap(key+'-peek')
 }
 for(let [label,x,z,aimX,aimZ,pitch] of [['west',-12.3,19.4,-6,3,.058],['middle',4.53,27.8,-1,1,.09],['east',13.86,19.1,9,3,.036]]){
  p=reset();advance(70);
  let yaw=Math.atan2(aimX-x,aimZ-z);
  Object.assign(p,{x,z,yaw,view:yaw,pitch});
  check(label+' free pose',!bodyBlockedSX(p,x,z));
  for(let sign of [-1,1]){
   let q={...p};for(let i=0;i<36;i++)moveSX(q,sign*.047,label==='middle'?0:.043);
   if(label==='middle')for(let i=0;i<40;i++)moveSX(q,sign*.047,.041);
   check(label+' rear '+sign,q.z>z+1.4&&Math.abs(q.x-x)>1.38,[q.x,q.z])
  }
  snap(label);sxFocus=true;snap(label+'-focus');
  let w={label,at:[x,heightSX(x,z),z],yaw,pitch,eye:camera.position.toArray(),faces:[]};
  const anchor=V(x,heightSX(x,z)+.93,z);
  check(label+' shoulder clear',!traceSX(anchor,camera.position,.075).id);
  for(const u of sx.units){
   let target=eyeSX(u);if(u.id==='patient')target.y=.7;
   let occ=traceSX(camera.position,target).id,pt=target.project(camera);
   if(!occ&&Math.max(Math.abs(pt.x),Math.abs(pt.y))<1&&pt.z<1)w.faces.push(u.id)
  }
  check(label+' one visible',w.faces.length>=1,w.faces);
  for(let i of [1100,5800,6230,10972,11340]){
   advance(i);
   if(i!==1100)snap(label+'-'+i);
  }
  w.alarm=sxLog.filter(t=>['notice','confirm','hurt'].includes(t.type)).slice(0,6);w.end=sx.time;
  w.notes=sxLog.filter(t=>t.type==='witness').map(t=>t.detail);
  check(label+' prone through departure',!w.alarm.length&&sx.tick===11340&&sx.truck.phase==='gone',w.alarm);
  positions.push(w)
 }
 return {checks,positions,shots}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await b.newPage({viewport:{width:800,height:500}});
  const errors=[];page.on('pageerror',e=>{errors.push(e.stack);console.log(e.stack)});
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace('/* SX QA SEAM */',()=>('window.inspectYard='+inspect.toString()+';'))}));
  await page.goto('http://sx-perch.test/');
  const {shots,positions,checks}=await page.evaluate(()=>window.inspectYard());
  for(const [key,url] of Object.entries(shots))fs.writeFileSync(path.join(out,key+'.jpg'),Buffer.from(url.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,'perch.json'),JSON.stringify({sha:crypto.createHash('sha256').update(source).digest('hex'),positions,checks,errors},null,1));
  const failed=checks.filter(t=>!t.ok);console.log(JSON.stringify({total:checks.length,failed,positions}));
  if(errors.length||failed.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

