// Compare the original screen-only sessions, including mistaken actions.
// The instrumentation only records endpoints. Use a fresh browser for each game.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const dest='evidence/blind/'+process.argv[2];
const starts=require('../evidence/bridge/steps.json');
const source=fs.readFileSync('dist/river.html','utf8'),sha256=crypto.createHash('sha256').update(source).digest('hex');
if(starts.sha256!==sha256)throw Error('Run d-steps first');
fs.mkdirSync(dest);
function capture(){
 const p=sx.player,a=camera.position,q=camera.getWorldDirection(V()),r=traceSX(a,a.clone().addScaledVector(q,6));
 return {tick:sx.tick,x:p.x,z:p.z,view:p.view,pitch:p.pitch,layer:p.layer,hp:p.hp,visible:hero.visible,
  camera:a.toArray(),look:q.toArray(),obstruction:r.id,dist:r.f*6,foot:heightSX(p.x,p.z),story:sx.story.slice(-1),
  cmd:$('#sxCmd').textContent,tip:$('#sxTip').textContent,finish:sx.river.finish}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const report={sha256,errors:[],runs:{}};
 try{
  for(const name of (process.argv.slice(3).length?process.argv.slice(3):['GuestA','GuestB'])){
   const old='evidence/blind/'+name+'/',keys=fs.readFileSync(old+'keys.txt','utf8').trim().split(/\r?\n/);
   const start=fs.readFileSync(old+'resume.txt','utf8').split(' ')[0],rows=report.runs[name]=[];
   const p=await b.newPage({viewport:{width:760,height:480}});
   p.on('pageerror',e=>report.errors.push(e.message));
   const date=new Date('2026-12-28T08:00:00Z');await p.clock.install({time:date});await p.clock.pauseAt(new Date(+date+60000));
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace('/* SX QA SEAM */',()=>';window.reviewShot='+capture.toString()+';')}));
   await p.goto('http://only-test.local/#chapter');
   await p.evaluate(d=>{const k='animwar.shuangxi.d24.tps.banks.chapter.D';localStorage.setItem(k+'.0',JSON.stringify(d));localStorage.setItem(k,'0')},starts.slots[start]);
   await p.reload();await p.keyboard.press('Enter');await p.clock.fastForward(90);
   const wait=async t=>{while(t>0){let h=Math.min(180,t);await p.clock.fastForward(h);t-=h}};
   for(const line of keys){
    const [n,...tokens]=line.split(/ +/);
    if(n!=='000'){
     for(const op of tokens){
      const [k,t]=op.split(':');
      if(/^\d+$/.test(k))await wait(+k);
      else {const ks=k.split('+');for(const key of ks)await p.keyboard.down(key);if(t)await wait(+t);for(const key of ks.reverse())await p.keyboard.up(key)}
     }
     await wait(38)
    }
    rows.push(await p.evaluate(()=>window.reviewShot()));
    await p.screenshot({path:dest+'/'+name+'-'+n+'.jpg',quality:86})
   }
   console.log(name,rows.at(-1).finish,rows.at(-1).hp);if(!rows.at(-1).finish)report.errors.push(name);
   await p.close()
  }
 }finally{await b.close();fs.writeFileSync(dest+'/summary.json',JSON.stringify(report,null,1))}
 if(report.errors.length){console.log(report.errors);process.exitCode=1}
})()
