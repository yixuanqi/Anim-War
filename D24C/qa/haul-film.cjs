// An editorial camera observes one uninterrupted chapter simulation. No player/AI repositioning.
// Each clip samples every other tick at 15 fps. Original scene runs at 30 Hz.
const fs=require('fs'),crypto=require('crypto'),{spawn}=require('child_process'),{once}=require('events');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const list=[
 ['院门 · 石榴和大栎带十二袋粮出发',10793,128,[10,7,-7],[4,1.4,3]],
 ['横路 · 货车驶过秤房',11020,126,[38,7,18],[31,1,6]],
 ['东桥 · 一人招车，一人留守来路',11967,142,[60,16,-11],[68,6,-21]],
 ['东桥 · 查封条，绕车数袋',12645,182,[71,15,-14],[68,5,-24]],
 ['石桥 · 查完放行',13235,196,[79,9,-46],[67,1,-36.5]],
 ['北岸 · 抵达井台',14271,216,[58,15,-67],[69,6,-72]],
 ['井台 · 蓝布车换到红栏车',14548,332,[57,19,-76],[69,7,-76]],
 ['雁口 · 最后一袋交清，续运车先走',18196,224,[67,18,-66],[73,6,-76]],
 ['井台 · 大栎扶北坡伤兵上副座',18899,306,[71,13,-85],[75.8,7,-75.7]],
 ['回程 · 空车斗，副座有伤员',29840,222,[77,9,-52],[67,1.8,-58]],
 ['晒谷院 · 蓝门抬回车旁',31754,218,[8,3.1,7.95],[4,1.25,11]],
 ['晒谷院 · 绒生随蓝门上车',31980,218,[13,5,5],[4.5,1.6,8.4]],
 ['南线 · 小满陪护，大栎留院',32365,142,[10,7,-6],[3,1.6,6]],
 ['南线 · 载人出谷',32920,196,[-6,9,44],[-9,1,31]]
];
function install(){
 sxMute=true;beginSX(freshSX());renderer.setPixelRatio(1);renderer.setSize(960,540,false);
 const film=document.createElement('canvas');film.width=960;film.height=540;
 const ctx=film.getContext('2d'),cam=new T.PerspectiveCamera(43,16/9,.08,350);
 window.frameHaul24=([tag,n,eye,aim])=>{
  while(sx.tick<n&&!sxPage)stepSX();
  if(sx.tick!==n)throw Error('timeline '+sx.tick+'/'+n);
  sxRender(2/30);cam.position.set(...eye);cam.lookAt(V(...aim));renderer.render(scene,cam);
  ctx.drawImage(canvas,0,0,960,540);
  ctx.fillStyle='rgba(16,28,30,.85)';ctx.fillRect(0,492,960,48);
  ctx.fillStyle='#ffcf7a';ctx.font='bold 20px Consolas';ctx.fillText(timeSX(),24,523);
  ctx.fillStyle='#fff6dc';ctx.font='bold 18px Microsoft YaHei';ctx.fillText(tag,112,523);
  ctx.fillStyle='#dddac1';ctx.font='15px Microsoft YaHei';ctx.fillText('归途   /   D2.4-C    ·    观察机位',736,522);
  return {tick:n,phase:sx.truck.phase,ids:sx.units.filter(e=>e.riding&&!e.gone).map(e=>e.id),clock:timeSX(),
   cargo:[sx.truck.loaded,sx.haul.delivered],jpg:film.toDataURL('image/jpeg',.92).split(',')[1]}
 }
}
(async()=>{
 const dir='evidence/haul/film',html=fs.readFileSync('dist/river.html','utf8'),preview=process.argv.includes('--preview');
 fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const report={sha256:crypto.createHash('sha256').update(html).digest('hex'),browser:b.version(),shots:[],errors:[],frames:0};
 let ff=null;
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>report.errors.push(e.message));
  const now=new Date('2026-12-28T08:00:00Z');
  await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+60000));
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html.replace('/* SX QA SEAM */',()=>'window.prepareFilm24='+install.toString()+';')}));
  await p.goto('http://film.test/#chapter');await p.evaluate(()=>window.prepareFilm24());
  if(!preview)ff=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-loglevel','error','-y','-framerate','15','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',dir+'/D24C-Transport.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
  for(const [idx,[tag,t,len,eye,aim]] of list.entries()){
   const mid=2*Math.round(len/4);
   for(let offset=preview?mid:0;offset<len;offset+=2){
    const {jpg,...frame}=await p.evaluate(a=>window.frameHaul24(a),[tag,t+offset,eye,aim]);
    const bytes=Buffer.from(jpg,'base64');
    if(offset===mid){
     fs.writeFileSync(dir+'/'+idx+'.jpg',bytes);
     report.shots.push({idx,tag,start:t,len,eye,aim,...frame});
     if(preview)break
    }
    if(ff&&!ff.stdin.write(bytes))await once(ff.stdin,'drain');
    report.frames++;
   }
   console.log(idx,tag,report.frames)
  }
 }finally{
  if(ff){const end=once(ff,'exit');ff.stdin.end();if((await end)[0]!==0)throw Error('video encoding')}
  fs.writeFileSync(dir+'/'+(preview?'scout':'film')+'.json',JSON.stringify(report,null,1));await b.close()
 }
 if(report.errors.length)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
