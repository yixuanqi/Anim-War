// node bench353.cjs --release --file=dist/index.html --fps=30 [--mobile]
// node bench353.cjs --source --fps=30
// Repeat from the same seed with no persistent storage. Only the game RAF
// callback is timed. This measures the CPU simulation, including the test
// renderer's matrix validation, not GPU work, actual frame rate or sound.
'use strict';
const args=process.argv.slice(2);
const flag=(name,def)=>args.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3)??def;
const rounds=Number(flag('repeat','3'));
if(!Number.isSafeInteger(rounds)||rounds<1||rounds>30)throw Error('Choose 1–30 measured runs');
const runSeed=353;
if(args.includes('--release')&&!flag('file'))throw Error('Specify --file=path/to/release.html');
const source=args.includes('--release')?flag('file'):args.includes('--source')?'source':'testp3.cjs';
const quantile=(a,q)=>a.slice().sort((a,b)=>a-b)[Math.ceil(a.length*q)-1];
function summary(samples){
 const ms=q=>Number(quantile(samples,q).toFixed(3));
 return {frames:samples.length,p50ms:ms(.5),p95ms:ms(.95),p99ms:ms(.99)}
}
async function route(){
 for(let i=0;!readied&&i<160;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied&&!indoors()&&!combat.range&&!locked(),'journey did not start');
 assert(Number.isInteger(fps),'use an integer FPS');
 const c=combat,patrol=front31.ai;
 params.sound=false;active=true;
 let t=0;
 const step=()=>queue.shift()(t+=1000/fps);
 // Warm the normal frame loop before the first measured interval.
 for(let i=0;i<fps;i++)step();
 const samples=[];
 for(const [name,x,z,hour,weapon,yaw,pitch] of [
  ['wheat',1.7,16.55,15.45,1,0,.082],
  ['checkpoint',0,-117,15.86,1,0,.16],
  ['scope',12.4,-106.3,22.55,2,.1642,.0608]
 ]){
  const scoped=weapon===2;
  down.clear();clearSight();resetGunTimers();
  Object.assign(player,{x,z,y:floorAt(x,z),heading:yaw+PI});
  hero.position.set(x,player.y,z);hero.rotation.y=player.heading;
  Object.assign(rig,{rot:yaw,targetRot:yaw,pitch,targetPitch:pitch,zoom:1,wanted:1});
  Object.assign(params,{carry:true,crouch:false,run:false});
  Object.assign(motion,{move:0,low:0,run:0});
  Object.assign(life,{time:hour,health:80,hp:72,energy:54,water:58,bleeding:false});
  life.field31=freshField31();life.field31.bridged=z<0;
  c.weapon=c.primary=weapon;
  loadField31();
  const startShots=c.rounds[weapon][0];
  const frames=[];
  let seen=0,glass=0;
  for(let i=0;i<20*fps;i++){
   if(scoped){
    if(i===fps)setAim(true);
    rig.targetRot=yaw+.012*sin(i/fps*.93);
   }else{
    if(i===0)down.add('KeyW');
    if(i===2*fps)down.delete('KeyW');
    if(i===9*fps)down.add('KeyS');
    if(i===13*fps)down.delete('KeyS');
    if(i===8*fps)setAim(true);
    if(i===12*fps)setAim(false);
    if(i===13*fps)params.crouch=true;
   }
   const begin=performance.now();
   if(scoped&&i===14*fps)requestShot();
   step();
   frames.push(performance.now()-begin);
   seen+=+patrol.units.some(e=>e.sees);
   glass+=+c.glass;
   assert(!isDead32()&&!life.field31.captive&&!locked(),'interrupted profile '+name+' '+i);
  }
  if(scoped)assert(glass>fps*12&&startShots-c.rounds[weapon][0]===1,'scope workload absent');
  samples.push({name,frames,seen,glass,enemyShots:front31.actors.reduce((sum,a)=>sum+a.shots,0)})
 }
 return samples
}
async function bench(){
 const {context,code}=require('./p3test.cjs');
 const all=[],byScene={},p95=[];
 for(let n=0;n<=rounds;n++){
  let seed=runSeed;
  const math=Object.create(Math);
  math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const store=new Map();
  const api={...context(),Math:math,localStorage:{
   getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)
  }};
  if(n===0)console.log(JSON.stringify({source,profile:'CPU + matrix validation, no WebGL',seed:runSeed,
   viewport:[api.innerWidth,api.innerHeight],fps:api.fps,seconds:60,warmups:1,rounds}));
  const samples=await Function(...Object.keys(api),code+'\nreturn ('+route.toString()+')()')(...Object.values(api));
  if(!n)continue;
  const run=samples.flatMap(s=>s.frames);
  for(const s of samples)(byScene[s.name]??=[]).push(...s.frames);
  all.push(...run);p95.push(quantile(run,.95));
  console.log(JSON.stringify({run:n,...summary(run),scenes:samples.map(({frames,...meta})=>({...meta,...summary(frames)}))}))
 }
 console.log(JSON.stringify({overall:summary(all),medianRunP95ms:+quantile(p95,.5).toFixed(3),
  byScene:Object.fromEntries(Object.entries(byScene).map(([k,a])=>[k,summary(a)]))}))
}
// Optional independent browser profile. Use Playwright on NODE_PATH.
// node bench353.cjs --webgl --file=dist/index.html [--exe=...] [--software]
// No requestAnimationFrame overrides. Measure intervals between presented
// callback opportunities, including browser scheduling and rendering.
async function browserBench(){
 const {chromium}=require('playwright'),path=require('node:path');
 const html=flag('file','dist/index.html');
 if(args.includes('--release'))require('./p3-release.cjs').verify(html);
 const url=require('node:url').pathToFileURL(path.resolve(html)).href;
 const mobile=args.includes('--mobile'),software=args.includes('--software');
 const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
 const browser=await chromium.launch({headless:true,executablePath:flag('exe'),
  args:software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
 const all=[],byScene={},p95=[];
 try{
  for(let n=0;n<rounds;n++){
   const run=[];
   for(const [name,x,z,hour,weapon,rot,pitch] of [
    ['wheat',1.7,16.55,15.45,1,0,.082],
    ['checkpoint',0,-117,15.86,1,0,.16],
    ['scope',12.4,-106.3,22.55,2,.1642,.0608]
   ]){
    const session=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile});
    const page=await session.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(({seed,state})=>{
     Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
     localStorage.setItem('homebound.p3.1',JSON.stringify(state))
    },{seed:runSeed,state:{version:2,p:{x,z,rot,pitch,heading:Math.PI+rot,carry:true,sound:false},
     life:{time:hour,bag:{bread:1,water:1,bandage:1},loadout:{weapon,primary:weapon}}}});
    await page.goto(url);
    await page.locator('#loading').waitFor({state:'hidden',timeout:45000});
    if(weapon===2){
     await page.keyboard.press('x');
     await page.locator('body.glass').waitFor({timeout:15000})
    }
    const measured=await page.evaluate(async()=>{
     const view=document.querySelector('#field');
     const gl=view.getContext('webgl2')||view.getContext('webgl');
     const vendor=gl.getExtension('WEBGL_debug_renderer_info');
     const renderer=gl.getParameter(vendor?vendor.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
     const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     for(let i=0;i<22;i++)await next();
     const dims=new Set(),ms=[];
     let t=await next(),start=t;
     while(t-start<20000){
      const u=await next();ms.push(u-t);t=u;
      dims.add(view.width+'x'+view.height);
      if(gl.isContextLost()||document.hidden)throw Error('WebGL unavailable or page hidden')
     }
     return {renderer,ms,resolution:Array.from(dims)}
    });
    if(errors.length)throw Error(errors.join(', '));
    const {renderer,resolution,ms}=measured;
    if(!n&&name==='wheat')console.log(JSON.stringify({html,renderer,viewport,seed:runSeed,
     profile:'WebGL RAF interval, stationary viewpoints',rounds,seconds:60}));
    console.log(JSON.stringify({round:n+1,name,resolution,...summary(ms)}));
    run.push(...ms);(byScene[name]??=[]).push(...ms);
    await session.close()
   }
   all.push(...run);p95.push(quantile(run,.95))
  }
 }finally{await browser.close()}
 console.log(JSON.stringify({overall:summary(all),medianRunP95ms:+quantile(p95,.5).toFixed(3),
  byScene:Object.fromEntries(Object.entries(byScene).map(([k,a])=>[k,summary(a)]))}))
}
(args.includes('--webgl')?browserBench():bench()).catch(e=>{console.error(e);process.exitCode=1});
