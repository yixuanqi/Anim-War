const fs=require('fs'),path=require('path'),url=require('url'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const executablePath=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
 const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
 const rows=[],full=process.argv.includes('--full');
 try{
 for(const [name,file,mode] of [['M71','M71/dist/Anim-War-Motion-B.html',''],['yard','dist/yard.html',''],['river','dist/river.html',''],['shore','dist/river.html','#shore']]){
  const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  if(full){
   const html=fs.readFileSync(file,'utf8');
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html.replace('/* SX QA SEAM */','renderer.setPixelRatio(1);renderer.setSize(1920,1080,false);')}));
   await p.goto('http://native-frame.test/'+mode)
  }else await p.goto(url.pathToFileURL(path.resolve(file)).href+mode);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(600);
  const result=await p.evaluate(async()=>{
   const c=document.querySelector('canvas#field'),gl=c.getContext('webgl2')||c.getContext('webgl'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const d=[],next=()=>new Promise(r=>requestAnimationFrame(r));
   const initial=await next();let t=initial;for(let i=0;i<35;i++)t=await next();
   const warm=t-initial;
   for(let i=0;i<140;i++){const end=await next();d.push(+(end-t).toFixed(2));t=end}
   const ordered=d.slice().sort((a,b)=>a-b);
   return {location:document.querySelector('#sxTime').innerText,active:document.querySelector('#sxPage').hidden,warmupMs:warm,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],viewport:[innerWidth,innerHeight],pixelRatio:devicePixelRatio,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),p50:ordered[69],p95:ordered[132],fps:Math.round(140000/d.reduce((a,b)=>a+b,0)*10)/10,frames:d}
  });
  rows.push({name,sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),...result});
  console.log(name,result.canvas,result.active,result.renderer,result.p50,result.p95,result.fps);
  await p.close()
 }
 }finally{
  fs.writeFileSync('evidence/banks/frames'+(full?'-native':'')+'.json',JSON.stringify({browser:browser.version(),headless:true,rows},null,1));await browser.close()
 }
})()
