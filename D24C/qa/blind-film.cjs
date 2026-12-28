// Re-render the exact keyboard/mouse clock of a completed blind playthrough.
// The user test consisted of the saved command-end JPGs. The silent video is a replay.
// No code injection, save inspection, extra actions or game-state reads.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{spawn}=require('node:child_process'),{once}=require('node:events'),crypto=require('crypto');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
(async()=>{
 const file='dist/river.html',sha256=hash(fs.readFileSync(file));
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
 for(const id of process.argv.slice(2)){
  if(!/^F[0-9]{2}$/.test(id))throw Error(id);
  const d='evidence/blind/'+id+'/';
  if(fs.readFileSync(d+'build.txt','utf8').trim()!==sha256+' chapter')throw Error('different build/start');
  const commands=fs.readFileSync(d+'keys.txt','utf8').trim().split(/\r?\n/);
  const p=await b.newPage({viewport:{width:760,height:480}});
  const report={id,sha256,errors:[],rows:[],fps:10,frames:0,identical:0,clockMs:0};
  p.on('pageerror',e=>report.errors.push(e.message));
  const now=new Date('2026-12-28T08:00:00Z');
  await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+60000));
  await p.goto(pathToFileURL(path.resolve(file)).href+'#chapter');
  const ff=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-loglevel','error','-y','-framerate','10','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',d+id+'.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
  const capture=()=>p.screenshot({type:'jpeg',quality:84,timeout:15000});
  async function append(frame){if(!ff.stdin.write(frame))await once(ff.stdin,'drain');report.frames++}
  async function wait(t){
   while(t>0){
    const h=Math.min(180,t);await p.clock.fastForward(h);t-=h;report.clockMs+=h;
    if(h>80)await append(await capture())
   }
  }
  try{
   for(const command of commands){
    const n=command.slice(0,3),line=command.slice(4);
    if(n!=='000'){
     for(const op of line.trim().split(/ +/)){
      const [k,t,y]=op.split(':');
      if(k==='start'){await p.keyboard.press('Enter');await wait(60)}
      else if(k==='drag'){await p.mouse.move(380,240);await p.mouse.down();await p.mouse.move(380+Number(t),240+Number(y),{steps:3});await p.mouse.up()}
      else if(k==='click')await p.mouse.click(+t,+y);
      else if(/^\d+$/.test(k))await wait(Number(k));
      else if(k){const keys=k.split('+');for(const key of keys)await p.keyboard.down(key);if(t)await wait(Number(t));for(const key of keys.reverse())await p.keyboard.up(key)}
     }
     await wait(38)
    }
    const img=await capture(),original=fs.readFileSync(d+n+'.jpg'),same=hash(img)===hash(original);
    report.rows.push({n,line,clockMs:report.clockMs,videoSeconds:report.frames/report.fps,same,original:hash(original),rendered:hash(img)});
    if(same)report.identical++;
    // Use only frames from the replay in the video. Never replace a mismatch with the input photo.
    await append(img);await append(img);await append(img)
   }
  }finally{
   const exit=once(ff,'exit');ff.stdin.end();if((await exit)[0]!==0)throw Error('video encoding');
   fs.writeFileSync(d+'replay.json',JSON.stringify(report,null,1));await p.close()
  }
  console.log(id,report.frames,report.identical,commands.length,report.errors);
  if(report.errors.length)process.exitCode=1
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
