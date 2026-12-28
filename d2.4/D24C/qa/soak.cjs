// Continuous native-resolution rAF sampling. Snapshots come from the same live simulation.
// Each scene is a directed view, not a route claim. No frames are dropped from the stats.
const fs=require('fs'),crypto=require('crypto'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
function measureScene(){
 renderer.setPixelRatio(1);renderer.setSize(1920,1080,false);
 sxMute=true;
 const snapshots={},copy=()=>JSON.stringify(sx);
 beginSX(freshSX());
 for(const n of [11935,12424,14800,18850,31800]){
  while(sx.tick<n&&!sxPage)stepSX();
  snapshots[n]=copy();
 }
 const scenes=[
  ['queue',11935,59,-20,67,-22],
  ['inspection',12424,58,-27,67,-25],
  ['transfer',14800,60,-76,69,-76],
  ['injury',18850,80,-68,75,-75],
  ['bed',31800,-4,14,4,10],
  ['contact',12424,73.2,-23.55,72.8,-27]
 ];
 let index=0;
 window.resetScene=()=>{
  const [name,n,x,z,tx,tz]=scenes[index++%scenes.length],d=JSON.parse(snapshots[n]);
  const yaw=Math.atan2(tx-x,tz-z);
  Object.assign(d.player,{x,z,yaw,view:yaw,pitch:.13,stance:name==='contact'?0:2,prone:name==='contact'?0:1,layer:'land'});
  d.river.side=z< -60?'north':'south';
  beginSX(d);return name
 };
 window.recordScene=()=>[sx.tick,sxPage,sx.truck.phase,sx.haul.delivered,sx.player.hp,renderer.info.memory.geometries,renderer.info.memory.textures,sx.units.filter(u=>u.mode==='contact').map(u=>u.id)];
}
(async()=>{
 const secs=Number(process.argv[2]||1200),html=fs.readFileSync('dist/river.html','utf8');
 const file='evidence/banks/soak-'+secs+'-'+(process.argv[3]||'final')+'.json';
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const report={sha256:crypto.createHash('sha256').update(html).digest('hex'),version:b.version(),started:new Date(),headless:true,requestedSeconds:secs,errors:[],rows:[],complete:false};
 const save=()=>fs.writeFileSync(file,JSON.stringify(report,null,1));
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html.replace('/* SX QA SEAM */','window.runSoak='+measureScene.toString()+';')}));
 await p.goto('http://native-load.test/#chapter');
 report.environment=await p.evaluate(()=>{
  window.runSoak();
  const gl=document.querySelector('#field').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],ratio:devicePixelRatio}
 });
 await p.exposeFunction('rowSoak',row=>{report.rows.push(row);if(report.rows.length%6===0){save();console.log(row.elapsed,row.name,row.p95)}});
 save();
 report.elapsedMs=await p.evaluate(async secs=>{
  const next=()=>new Promise(r=>requestAnimationFrame(r)),t0=await next();
  let t=t0,start=t0;
  while(t-t0<secs*1000){
   const name=window.resetScene(),first=window.recordScene(),d=[];
   let last=first;
   do{
    const end=await next();d.push(+(end-t).toFixed(2));t=end;last=window.recordScene()
   }while(t-start<5500&&!last[1]);
   const a=d.slice().sort((a,b)=>a-b);
   await window.rowSoak({name,elapsed:Math.round(t-t0),first,last,n:a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.ceil(a.length*.95)-1],frames:d});
   start=t
  }
  return t-t0
 },secs);
 report.complete=true;
 }finally{save();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
