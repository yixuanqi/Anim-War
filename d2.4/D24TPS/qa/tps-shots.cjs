// Isolated production scene. Render actual geometry, rig and effects, with HUD off for comparison.
const fs=require('node:fs'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const [file='dist/river.html',label='inspect']=process.argv.slice(2);
const dir='evidence/tps/'+label;
if(!/^[\w-]+$/.test(label))throw Error(label);
const html=fs.readFileSync(file,'utf8');
function captures(){
 const list={},render=renderer.render;
 renderer.render=()=>{};sxMute=true;
 function start(x=-8,z=12,yaw=PI){
  const d=freshSX();Object.assign(d.player,{x,z,yaw,view:yaw,pitch:.1,stance:0,prone:0,crouch:0});
  beginSX(d);step(15)
 }
 function step(n){while(n--){stepSX();sxRender(SX_STEP)}}
 function tap(c){inputSX(c);inputSX(c,false)}
 function snap(label){
  render.call(renderer,scene,camera);
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
  out.getContext('2d').drawImage(canvas,0,0);
  list[label]=out.toDataURL('image/jpeg',.9)
 }
 try{
  start();snap('rest');tap('KeyV');step(25);snap('armed');
  lookSX(330,0);step(16);snap('side');lookSX(362,0);step(15);snap('front');
  lookSX(-692,0);tap('KeyX');step(25);snap('aim');
  tap('Space');step(1);snap('fire');
  start();inputSX('KeyD');inputSX('ShiftLeft');step(22);snap('right');inputSX('KeyD',false);inputSX('KeyS');step(24);snap('back');
  start(-23.35,0,PI/2);snap('sill');tap('KeyF');for(let i=0;i<6;i++){step(5);snap('in'+i)}
  step(12);tap('KeyF');for(let i=0;i<6;i++){step(5);snap('out'+i)}
  start(-8,12,PI);lookSX(-137,-9);step(9);snap('field');
 }finally{renderer.render=render}
 return list
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:720}});
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html.replace('/* SX QA SEAM */',()=>';window.captureFrames=('+captures+');')}));
  await p.goto('http://isolated.local/');
  const list=await p.evaluate(()=>window.captureFrames());
  fs.mkdirSync(dir,{recursive:true});
  for(const [key,value] of Object.entries(list))fs.writeFileSync(dir+'/'+key+'.jpg',Buffer.from(value.split(',')[1],'base64'));
  const sheet=await p.evaluate(async list=>{
   const out=document.createElement('canvas');out.width=4*324;out.height=Math.ceil(Object.keys(list).length/4)*198;
   const ctx=out.getContext('2d');let i=0;
   for(const [key,value] of Object.entries(list)){
    const im=new Image();im.src=value;await im.decode();
    const x=i%4*324,y=Math.floor(i/4)*198;
    ctx.drawImage(im,x,y,324,198);ctx.font='bold 16px Arial';ctx.fillStyle='#fff';ctx.fillText(key,x+6,y+18);i++
   }
   return out.toDataURL('image/jpeg',.9)
  },list);
  fs.writeFileSync(dir+'/sheet.jpg',Buffer.from(sheet.split(',')[1],'base64'));
  fs.writeFileSync(dir+'/build.txt',require('crypto').createHash('sha256').update(html).digest('hex')+'\n');
  console.log(dir)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
