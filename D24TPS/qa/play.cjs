// Blind keyboard and mouse driver. No game script, save inspection, state or test API.
// node qa/sx/free.cjs A    then enter e.g. "start", "z 800 w:1800", "drag:100:-40", "q 600", "quit"
// Browser clock is stopped between commands so the time spent reading screenshots is free.
const fs=require('fs'),{pathToFileURL}=require('url'),path=require('path'),readline=require('readline');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
(async()=>{
 const label=process.argv[2];if(!/^[A-Za-z0-9_-]+$/.test(label))throw Error('Use a short session id');
 const out='evidence/blind/'+label;fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:760,height:480}});
  p.on('pageerror',e=>console.log(e.message));
  const date=new Date('2026-12-28T08:00:00Z');
  await p.clock.install({time:date});await p.clock.pauseAt(new Date(+date+60000));
  await p.goto(pathToFileURL(path.resolve('dist/river.html')).href+'#'+(process.argv[3]||'shore'));
  // Optional directed observations use a genuine chapter slot in an empty context.
  if(process.argv[4]){
   const bank=JSON.parse(fs.readFileSync('evidence/bridge/steps.json','utf8'));
   const hash=require('crypto').createHash('sha256').update(fs.readFileSync('dist/river.html')).digest('hex');
   const d=bank.slots[process.argv[4]];
   if(hash!==bank.sha256||process.argv[3]!=='chapter'||!d)throw Error('Unexpected page or checkpoint');
   await p.evaluate(d=>{
    const k='animwar.shuangxi.d24.tps.banks.chapter.D';
    localStorage.setItem(k+'.0',JSON.stringify(d));localStorage.setItem(k,'0')
   },d);
   await p.reload();await p.keyboard.press('Enter');
   await p.clock.fastForward(90);
   fs.writeFileSync(out+'/resume.txt',process.argv[4]+' '+d.tick);
  }
  let i=0;
  async function wait(t){while(t>0){let h=Math.min(180,t);await p.clock.fastForward(h);t-=h}}
  async function snap(cmd){
   let n=String(i++).padStart(3,'0'),file=out+'/'+n+'.jpg';
   await p.screenshot({path:file,quality:84,timeout:10000});fs.copyFileSync(file,out+'/last.jpg');
   fs.appendFileSync(out+'/keys.txt',n+' '+cmd+'\n');console.log('READY '+file)
  }
  fs.writeFileSync(out+'/build.txt',require('crypto').createHash('sha256').update(fs.readFileSync('dist/river.html')).digest('hex')+' '+(process.argv[3]||'shore'));await snap('open');
  const r=readline.createInterface({input:process.stdin,terminal:false});
  for await(let line of r){
   if(line.trim()==='quit'){r.close();break}
   for(let op of line.trim().split(/ +/)){
    const [k,t,y]=op.split(':');
    if(k==='start'){await p.keyboard.press('Enter');await wait(60)}
    else if(k==='drag'){await p.mouse.move(380,240);await p.mouse.down();await p.mouse.move(380+Number(t),240+Number(y),{steps:3});await p.mouse.up()}
    else if(k==='click')await p.mouse.click(+t,+y);
    else if(/^\d+$/.test(k))await wait(Number(k));
    else if(k){const ks=k.split('+');for(let key of ks)await p.keyboard.down(key);if(t)await wait(Number(t));for(let key of ks.reverse())await p.keyboard.up(key)}
   }
   await wait(38);await snap(line);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
