const {chromium}=require(process.env.PLAYWRIGHT_PATH)
const url=require('url').pathToFileURL(require('path').resolve('../../../dist/compare.html')).href
;(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
 try{
 const ctx=await browser.newContext({viewport:{width:1280,height:800}})
 const p=await ctx.newPage()
 const k=p.keyboard,m=p.mouse
 p.on("pageerror",e=>console.log(String(e)))
 const wait=ms=>p.waitForTimeout(ms)
 const shot=async n=>{await p.screenshot({path:n+".jpg",quality:90});console.log(n)}
 const hold=async(key,t)=>{await k.down(key);await wait(t);await k.up(key)}
 await p.goto(url)
 await wait(600)
 for(const act of process.argv.slice(2)){
  const [cmd,a,b]=act.split(',')
  if(cmd==='click')await m.click(+a,+b)
  else if(cmd==='wait')await wait(+a)
  else if(cmd==='hold')await hold(a,+b)
  else if(cmd==='tap')await k.press(a)
  else if(cmd==='move')await m.move(+a,+b)
  else if(cmd==='down')await k.down(a)
  else if(cmd==='up')await k.up(a)
  else if(cmd==='rdown')await m.down({button:'right'})
  else if(cmd==='rup')await m.up({button:'right'})
  else if(cmd==='md')await m.down()
  else if(cmd==='mu')await m.up()
  else await shot(cmd)
 }
 }finally{await browser.close()}
})()

