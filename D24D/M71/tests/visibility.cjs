// Separate test-only pass to catch a camera hidden behind a cart or a tree, even on colourful frames.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const raw=fs.readFileSync(process.argv[2]||'dist/Anim-War-Motion-AB.html','utf8');
const out=process.argv[3]||'reports/visibility.json';
const entry='try{renderer.render(scene,camera)}';
assert.equal(raw.split(entry).length,2);
function probe(renderer,scene,camera,T,actor,x,y,w,h,name,version){
 if(!window.activeProbe)return;
 const gl=renderer.getContext(),rr=renderer.getPixelRatio();
 const rect=[x,y,w,h].map(n=>Math.floor(n*rr));
 const mats=new Map(),flat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false,toneMapped:false});
 actor.traverse(n=>{if(n.isMesh){mats.set(n,n.material);n.material=flat}});
 function snapshot(){
  renderer.render(scene,camera);
  const buf=new Uint8Array(rect[2]*rect[3]*4);
  gl.readPixels(...rect,gl.RGBA,gl.UNSIGNED_BYTE,buf);return buf
 }
 function mask(){
  flat.color.setHex(0xffffff);const a=snapshot();
  flat.color.setHex(0x000000);const b=snapshot();
  let n=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])>100)n++;
  return n
 }
 const visible=mask(),other=scene.children.filter(n=>n.visible&&n!==actor&&n!==camera);
 other.forEach(n=>n.visible=false);
 const clear=mask(),near=camera.near;
 camera.near=.01;camera.updateProjectionMatrix();
 const ideal=mask();
 camera.near=near;camera.updateProjectionMatrix();
 other.forEach(n=>n.visible=true);
 for(const [n,m] of mats)n.material=m;
 flat.dispose();
 if(gl.getError())throw Error('WebGL mask');
 window.rowsVis.push({name,version,visible,ideal,clipLoss:1-clear/ideal,ratio:visible/ideal,angle:window.activeProbe})
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:920,height:580}});
  page.on('pageerror',e=>errors.push(e.message));
  const body=raw.replace(entry,()=> 'try{('+probe.toString()+')(renderer,scene,camera,T,r.target,x,y,w,h,choice.name,i);renderer.render(scene,camera)}');
  await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body}));
  await page.goto('http://review.invalid/');
  const samples=await page.evaluate(()=>{
   window.rowsVis=[];
   const select=document.querySelector('#clips');
   for(let i=0;i<13;i++){
    window.activeProbe=0;select.value=i;select.dispatchEvent(new Event('change'));
    for(let k=1;k<=3;k++){
     window.activeProbe=k;
     window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+k}))
    }
   }
   return window.rowsVis
  });
  fs.writeFileSync(out,JSON.stringify({sha:crypto.createHash('sha256').update(raw).digest('hex'),samples,errors},null,1));
  console.log(samples.length,'mask pairs',errors.slice(0,2),samples.slice().sort((a,b)=>a.ratio-b.ratio).slice(0,5));
  assert.equal(samples.length,78);assert.equal(errors.length,0);
  assert(samples.every(v=>v.ideal>1000&&v.ratio>=.85&&v.clipLoss<.003));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
