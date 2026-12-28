// AFTER the independent session. No data from this tool is exposed to players.
// Re-enact key sequences in separate browsers, compare every frame with original JPEG.
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const root=path.resolve(process.env.INDIR||path.resolve(__dirname,'../../../blind'));
function sense(){
 const p=sx.player,b=sx.bag;
 return {tick:sx.tick,at:timeSX(),x:+p.x.toFixed(2),z:+p.z.toFixed(2),stance:p.stance,focus:typeof sxFocus!=='undefined'&&sxFocus,page:sxPage,hp:Math.ceil(p.hp),ammo:p.ammo,
 place:document.querySelector('#sxTime').innerText.slice(5).trim(),
 tip:sxPage?'':document.querySelector('#sxTip').innerText.trim(),
 activity:sxPage?'':document.querySelector('#sxListen')?.innerText.trim(),
 danger:sxPage?'':document.querySelector('#sxSense').innerText.trim(),
 items:['flask','food','gauze','road','coat','spared','ate'].filter(k=>b[k]),
 acquired:b.readTag||sx.story.some(line=>line.includes('也有一名伤员')),
 story:sx.story,wait:!!sxWait,hold:sxHold}
}
async function trial(browser,id){
 const dir=path.join(root,id), source=fs.readFileSync(process.env.ALT_BUILD||path.join(dir,'game.html'),'utf8');
 const keys=fs.readFileSync(path.join(dir,'keys.txt'),'utf8').trim().split(/\r?\n/);
 const errors=[],frames=[];
 const p=await browser.newPage({viewport:{width:760,height:480}});
 p.on('pageerror',e=>errors.push(e.message));
 const date=new Date('2026-12-28T08:00:00Z');
 await p.clock.install({time:date});await p.clock.pauseAt(new Date(+date+60000));
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace('/* SX QA SEAM */',()=>('window.readResult='+sense.toString()+';'))}));
 await p.goto('http://yard-'+id+'.test/');
 async function advance(t){while(t>0){let h=Math.min(180,t);await p.clock.fastForward(h);t-=h}}
 for(const line of keys){
  const step=line.slice(0,3),cmd=line.slice(4);
  if(cmd!=='open'){
   for(const op of cmd.trim().split(/ +/)){
    const [k,t,y]=op.split(':');
    if(k==='start'){await p.keyboard.press('Enter');await advance(60)}
    else if(k==='drag'){await p.mouse.move(380,240);await p.mouse.down();await p.mouse.move(380+Number(t),240+Number(y),{steps:3});await p.mouse.up()}
    else if(k==='click')await p.mouse.click(+t,+y);
    else if(/^\d+$/.test(k))await advance(Number(k));
    else if(k){const ks=k.split('+');for(const key of ks)await p.keyboard.down(key);if(t)await advance(Number(t));for(const key of ks.reverse())await p.keyboard.up(key)}
   }
   await advance(38)
  }
  const snap=await p.screenshot({quality:84,type:'jpeg'});
  if(process.env.SHOW&&process.env.SHOW.split(',').includes(step))fs.writeFileSync(path.join(process.cwd(),'../'+id+'-'+step+'.jpg'),snap);
  const identical=fs.readFileSync(path.join(dir,step+'.jpg')).equals(snap);
  frames.push({step,cmd,identical,...await p.evaluate(()=>window.readResult())});
 }
 await p.close();
 const sha=crypto.createHash('sha256').update(source).digest('hex');
 const matched=frames.filter(i=>i.identical).length;
 console.log(id,matched+'/'+keys.length,Array.from(new Set(frames.map(f=>f.place))).join(','),Array.from(new Set(frames.flatMap(f=>f.items))).join('/'),frames.filter(f=>f.page==='dead').length,frames.at(-1).page||'outside',errors);
 fs.writeFileSync(path.join(dir,process.env.ALT_BUILD?'alternate.json':'playback.json'),JSON.stringify({id,sha,errors,matched,frames},null,1));
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{for(const id of process.argv.slice(2))await trial(browser,id)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})