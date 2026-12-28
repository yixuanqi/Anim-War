// Historical browser clock, actual key durations. A seam records diagnostics, not steering.
// Variant begins at a chosen historical frame. Digits vary the hold, drag varies yaw.
const fs=require('fs'),crypto=require('crypto'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const source=process.argv[2]||'dist/river.html',tag=process.argv[3]||'C';
const trials={R2:25,R4:19,R10:18,R11:28,R12:15};
const html=fs.readFileSync(source,'utf8'),dir='evidence/c0/near'+tag;
function install(){
 window.inspect24=()=>{
  const d=sx,p=d.player;
  return {tick:d.tick,x:+p.x.toFixed(2),z:+p.z.toFixed(2),yaw:+p.view.toFixed(3),
    layer:p.layer,hp:+p.hp.toFixed(2),stance:p.stance,focus:sxFocus,
    page:sxPage,hold:sxHold,blocked:bodyBlockedSX(p,p.x,p.z),road:!!d.bag.road,drink:!!d.seenWork?.drink,
    witness:d.observedTruck,bank:d.river.side,cross:d.river.journey.map(j=>j.by),finish:!!d.river.finish,
    seen:sxLog.filter(a=>a.type==='confirm').map(a=>a.detail),cue:$('#sxListen').innerText,hint:$('#sxCmd').innerText}
 }
}
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const report={sha256:crypto.createHash('sha256').update(html).digest('hex'),trials,version:b.version(),errors:[],rows:[]};
 try{
 for(const [id,k] of Object.entries(trials)){
  const path='evidence/blind/'+id+'/';
  const cmds=fs.readFileSync(path+'keys.txt','utf8').trim().split(/\r?\n/).map(line=>line.slice(4));
  const mode=fs.readFileSync(path+'build.txt','utf8').split(' ')[1].trim();
  for(const [yaw,dt] of (process.argv.includes('--original')?[[0,0]]:[[0,0],[-27,0],[27,0],[0,-360],[0,360]])){
   const p=await b.newPage({viewport:{width:760,height:480}});
   p.on('pageerror',e=>report.errors.push([id,yaw,dt,e.message]));
   const date=new Date('2026-12-28T08:00:00Z');
   await p.clock.install({time:date});await p.clock.pauseAt(new Date(+date+60000));
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html.replace('/* SX QA SEAM */','('+install.toString()+')();')}));
   await p.goto('http://isolated.test/#'+mode);
   async function wait(t){while(t>0){let h=Math.min(180,t);await p.clock.fastForward(h);t-=h}}
   const frames=[];
   for(let i=1;i<cmds.length;i++){
    let line=cmds[i];
    if(i===k&&yaw)line='drag:'+yaw+':0 '+line;
    if(i===k-1&&dt){
     let modified=false;
     line=line.replace(/((?:[asdw]|Shift\+[asdw]):)(\d{3,})/g,(m,key,num)=>{
      if(modified||+num<700)return m;
      modified=true;return key+(Number(num)+dt)
     });
     if(!modified)line+=' '+(480+dt);
    }
    for(const op of line.trim().split(/ +/)){
     const [a,t,y]=op.split(':');
     if(a==='start'){await p.keyboard.press('Enter');await wait(60)}
     else if(a==='drag'){await p.mouse.move(380,240);await p.mouse.down();await p.mouse.move(380+Number(t),240+Number(y),{steps:3});await p.mouse.up()}
     else if(a==='click')await p.mouse.click(+t,+y);
     else if(/^\d+$/.test(a))await wait(Number(a));
     else if(a){const keys=a.split('+');for(const key of keys)await p.keyboard.down(key);if(t)await wait(Number(t));for(const key of keys.reverse())await p.keyboard.up(key)}
    }
    await wait(38);
    const state=await p.evaluate(()=>window.inspect24());frames.push({i,line,...state});
    if(yaw||dt){
     if(i===k||i===k+2)await p.screenshot({path:dir+'/'+id+'_'+yaw+'_'+dt+'_'+i+'.jpg',quality:84});
     if(i>=k+3)break;
    }
   }
   report.rows.push({id,yaw,dt,mode,frames});
   fs.writeFileSync(dir+'/history.json',JSON.stringify(report,null,1));
   console.log(id,yaw,dt,frames.length,report.errors.length);
   await p.close();
  }
 }
 }finally{await b.close()}
 if(report.errors.length)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
