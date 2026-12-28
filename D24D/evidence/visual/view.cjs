// Staged rendering and rewind checks only. The QA seam sets time and poses in
// an isolated browser; no assertions about progression or normal play.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const root=__dirname;
async function run(){
const browser=await chromium.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",args:['--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1080,height:650}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
let src=fs.readFileSync(process.argv[2]||path.join(root,'../../dist/river.html'),'utf8');
const sha256=crypto.createHash('sha256').update(src).digest('hex');
if(!src.includes('function breachView24(')||!src.includes('breachView24(sx)'))throw Error('Build D1 before testing');
src=src.replace('/* SX QA SEAM */',()=>`window.snap=(t,side,showHud,hold)=>{
 sxMute=true;const d=freshSX();
 Object.assign(d.player,{x:-44,z:-31.6,layer:'land',yaw:PI,view:PI,pitch:-.05,prone:0,stance:0,crouch:0});
 d.tick=t;d.sec=t/30;d.time=940+t/90;
 const broken=t>=18900&&!hold;
 Object.assign(d.river,{fightAt:t>=15300?15300:-1,shutAt:t>=15300?15300:-1,phase:broken?'broken':t>=18720?'warning':'open',warnAt:t>=18720?18720:-1,hitAt:t>=18900?18900:-1,closedAt:broken?18900:-1});
 beginSX(d);sxRender(0);
 if(!showHud){
  const from=side==='bank'?[-53,2.66,-34]:side==='far'?[-44,2.84,-29]:side==='water'?[-44,-1.1,-42]:side==='post'?[-42,2,-54]:[-39,3,-40];
  const to=side==='far'?[-45,2,-57]:side==='post'?[-39,2,-65]:[-44,-1,-46];
  camera.position.set(...from);camera.lookAt(...to);renderer.render(scene,camera)
 }
 const active=scene.children.find(o=>o.name==='西木桥 · 风烟与落木');
 return {snap:renderer.domElement.toDataURL('image/jpeg',.91),n:active?.children.map(c=>[c.count,c.instanceMatrix.count]),b:breakMeshes24[0].visible,g:renderer.info.memory.geometries,draw:renderer.info.render.calls}
};`);
await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:src}));
await page.goto('http://only-test.local/');
const result={sha256,method:'QA seam, staged clock and cameras',errors,shots:[]};
for(const [t,side,hold] of [[15299,'post'],[15301,'far'],[15340,'post'],[15380,'far'],[18857,'bank'],[18857,'player'],[18903,'bank'],[18916,'bank'],[18930,'bank'],[18930,'water'],[18990,'bank',true],[19000,'player'],[19800,'player'],[19800,'bank'],[19800,'close'],[19800,'water'],[9000,'player']]){
 const {snap,...r}=await page.evaluate(p=>window.snap(...p),[t,side,side==='player',!!hold]);
 const file=side+'-'+t+(hold?'-held':'')+'.jpg';
 if(r.b!==(t<18900||!!hold))errors.push(file+' gap');
 if(r.n?.some(([count,max])=>count>max))errors.push(file+' instance capacity');
 if(t===9000&&r.n?.some(([count])=>count>0))errors.push('stale debris after reset');
 if(t===18930&&!(r.n?.[1][0]>0))errors.push('missing splash');
 fs.writeFileSync(path.join(root,file),Buffer.from(snap.split(',')[1],'base64'));result.shots.push({file,...r})
}
console.log(JSON.stringify(result));fs.writeFileSync(path.join(root,'visual.json'),JSON.stringify(result,null,1));
if(errors.length)process.exitCode=1;
}finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
