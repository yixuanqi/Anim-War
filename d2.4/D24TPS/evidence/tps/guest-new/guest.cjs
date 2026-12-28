const {chromium}=require(process.env.PLAYWRIGHT_PATH)
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const readline=require('node:readline')
;(async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:900,height:560}})
const log=s=>fs.appendFileSync('actions.log',new Date().toISOString()+' '+s+'\n')
p.on('pageerror',e=>log(String(e)))
await p.goto(pathToFileURL(path.resolve(__dirname,'../../../dist/river.html')).href)
const snap=async n=>{await p.screenshot({path:n+'.png'});console.log('DONE'+n)}
const wait=n=>p.waitForTimeout(+n)
await wait(500)
await snap('00')
for await(const line of readline.createInterface({input:process.stdin})){
if(line==='quit') break
log(line)
for (const op of line.split(' ')){
 const [k,a,t]=op.split(',')
 if(k==='click')await p.mouse.click(+a,+t)
 else if(k==='move')await p.mouse.move(+a,+t,{steps:5})
 else if(k==='down')await p.mouse.down({button:a})
 else if(k==='up')await p.mouse.up({button:a})
 else if(k==='wait')await wait(a)
 else if(k==='snap')await snap(a)
 else if(a){for(const x of k.split('+'))await p.keyboard.down(x);await wait(a);for(const x of k.split('+'))await p.keyboard.up(x)}
 else await p.keyboard.press(k)
}
}
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
