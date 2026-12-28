const fs=require('fs'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const out='evidence/banks/shots/';fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
 const data=fs.readFileSync('dist/river.html','utf8');
 const p=await b.newPage({viewport:{width:960,height:540}});
 p.on('pageerror',e=>console.log(e.message));
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:data.replace('/* SX QA SEAM */',()=>`window.shot24=([x,z,a,b,v=.12,layer='land',phase='open'])=>{
   let d=freshSX();Object.assign(d.player,{x,z,yaw:Math.atan2(a-x,b-z),view:Math.atan2(a-x,b-z),prone:0,crouch:0,stance:0,pitch:v,layer});
   d.river.phase=phase;sxMute=true;beginSX(d);for(let i=0;i<10;i++)stepSX();for(let i=0;i<4;i++)sxRender(.1);
  };`)}));
 await p.goto('http://local.test/#shore');
 await p.screenshot({path:out+'start.jpg'});
 for(const [id,v] of Object.entries({shore:[12.4,-26,12,-80,.105],west:[-43.68,-26,-44,-66,.12],east:[65.2,-24,67,-68,.1],ford:[-49,-36,-44,-42,.32,'ford'],tunnel:[-44,-46,-44,-56,0,'ford'],mill:[-56,-9,-40,-36,.27],all:[-55,-11,10,-44,.156],end:[2,-67,2,-86,-.13],gap:[-44,-39,-44,-57,.39,'timber','broken'],bay:[64,-43,67,-27,.145,'stone'],scramble:[-44,-54,-44,-61,.07,'timber'],approach:[-12,-23,-44,-36,.13]})){
  await p.evaluate(v=>window.shot24(v),v);await p.screenshot({path:out+id+'.jpg',quality:86})
 }
 }finally{await b.close()}
})()
