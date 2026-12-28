const fs=require('fs'),{pathToFileURL}=require('url'),path=require('path'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const errors=[],rows=[];
 try{
 for(const width of [1160,390]){
  const p=await b.newPage({viewport:{width,height:860},offline:true});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('QA.html')).href);
  const row=await p.evaluate(async()=>{
   const urls=[...document.querySelectorAll('a,img,video')].map(n=>n.getAttribute('src')||n.getAttribute('href'));
   const videos=await Promise.all(Array.from(document.querySelectorAll('video')).map(v=>new Promise(done=>{
    v.onloadeddata=()=>done([v.videoWidth,v.videoHeight,v.duration]);
    v.onerror=()=>done(null);v.preload='auto';v.load();
   })));
   return {width:innerWidth,scroll:document.documentElement.scrollWidth,urls,videos}
  });
  for(const u of row.urls)if(!fs.existsSync(u))errors.push(u);
  if(row.scroll>row.width||row.videos.some(v=>!v||!v[0]))errors.push('layout / decode');
  rows.push(row);
  await p.screenshot({path:'evidence/banks/review'+width+'.jpg',quality:82});
  await p.close()
 }
 }finally{await b.close()}
 console.log(errors,rows.map(r=>[r.width,r.scroll,r.videos,r.urls.length]));
 fs.writeFileSync('evidence/banks/review-page.json',JSON.stringify({errors,rows},null,1));
 if(errors.length)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
