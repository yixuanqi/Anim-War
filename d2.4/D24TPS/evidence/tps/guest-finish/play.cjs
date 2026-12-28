const { chromium }=require(process.env.PLAYWRIGHT_PATH),fs=require('fs');
(async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',err=>console.log('ERROR',err.message));
await p.goto('file:///E:/0qyx/dev/0Idea/0Game/AnimWar/D24TPS/dist/compare.html');
await p.waitForTimeout(600);
const act=async(str)=>{for(const x of str.split(' ')){
const [op,a,c,d]=x.split(',');
if(op=='end'){await b.close();process.exit(0)}
else if(op=='s'){await p.screenshot({path:a+'.jpg',quality:82});console.log('done',a)}
else if(op=='m') await p.mouse.move(+a,+c,{steps:+d||1});
else if(op=='c') await p.mouse.click(+a,+c);
else if(op=='u') await p.mouse.up({button:a});
else if(op=='d') await p.mouse.down({button:a});
else if(op=='k') await p.keyboard.press(a);
else if(op=='ku') await p.keyboard.up(a);
else if(op=='kd') await p.keyboard.down(a);
else if(op=='t') await p.waitForTimeout(+a);
}}
await act('s,start');
for await(const line of require('readline').createInterface({input:process.stdin})){
fs.appendFileSync('actions.txt',new Date().toISOString()+' '+line+'\n');try{await act(line)}catch(e){console.log(e.message)}
}
})();
