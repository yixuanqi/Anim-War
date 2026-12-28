// Exercise the final file directly. No served substitute, private game API, or test patch.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const file=path.resolve(process.argv[2]||path.join(root,'dist/Anim-War-Motion-AB.html'));
const out=path.resolve(process.env.MOTION_WEB_OUTPUT||path.join(root,'reports/web'));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const result={ok:false,html:hash(file),script:hash(__filename),started:new Date().toISOString(),
 node:process.version,browser:null,gl:null,clips:[],checks:[],screenshots:[],errors:[],warnings:[]};
const shots=new Map([[0,'comparison'],[2,'aim'],[13,'water'],[17,'fire'],[18,'hammer'],[20,'down'],
 [21,'rest'],[29,'gate'],[31,'meds'],[36,'interrupt'],[39,'ledger'],[46,'close']]);
const check=label=>{result.checks.push(label);console.log('ok',label)};
fs.mkdirSync(path.join(out,'views'),{recursive:true});
let page,browser;
async function capture(name){
 const f=name+'.jpg';
 await page.screenshot({path:path.join(out,f),type:'jpeg',quality:91});
 result.screenshots.push(f)
}
const key=k=>page.keyboard.press(k);
const click=s=>page.locator(s).click();
const txt=s=>page.locator(s).textContent();
const value=s=>page.locator(s).inputValue();
const pick=(s,v)=>page.selectOption(s,String(v));
const until=async (s,re)=>page.locator(s).filter({hasText:re}).waitFor({state:'visible'});
const visible=s=>page.locator(s).waitFor({state:'visible'});
async function graphics(){
 const status=await page.evaluate(()=>{
  const c=document.querySelector('#field'),g=c.getContext('webgl2')||c.getContext('webgl');
  const ext=g.getExtension('WEBGL_debug_renderer_info');
  return {api:g.getParameter(g.VERSION),renderer:g.getParameter(ext?.UNMASKED_RENDERER_WEBGL||g.RENDERER),
   lost:g.isContextLost(),error:g.getError(),width:c.width,height:c.height}
 });
 assert.ok(!status.lost&&!status.error&&status.width>0&&status.height>0,JSON.stringify(status));
 result.gl??=status
}
// Copy rendered frames before WebGL discards its drawing buffer. Each row
// shows both versions at 5 consecutive frames around the initial peak.
// Playback uses real rAF time. If a slow host skips frames, re-seek them
// through the public scrubber so all five snapshots are documented.
async function views(peak,id){
 const rows=[];
 for(const [shortcut,angle] of [['1','正面'],['2','侧面'],['3','背面']]){
  await key(shortcut);assert.equal(await txt('#angle span'),angle);
  const {jpeg,frames,played,filled}=await page.evaluate(async ({peak,angle})=>{
   const get=k=>document.querySelector('#lab #'+k),field=document.querySelector('#field');
   const slider=get('time'),len=+slider.max+1,start=Math.max(0,Math.min(peak-2,len-5));
   const frameNumbers=Array.from({length:5},(_,i)=>start+i),images=new Set(),played=[];
   const top=document.querySelector('#lab header').offsetHeight;
   const srcH=innerHeight-top-document.querySelector('#lab footer').offsetHeight;
   const w=436,h=Math.round(w*srcH/innerWidth),sheet=document.createElement('canvas');
   sheet.width=w*5;sheet.height=h+29;
   const ctx=sheet.getContext('2d',{willReadFrequently:true});
   ctx.fillStyle='#183331';ctx.fillRect(0,0,sheet.width,sheet.height);
   ctx.font='bold 14px "Microsoft YaHei",sans-serif';ctx.textAlign='center';
   function copy(n){
    const i=n-start;
    if(i<0||i>4||images.has(n))return;
    const sy=field.height/innerHeight;
    ctx.drawImage(field,0,top*sy,field.width,srcH*sy,i*w,0,w,h);
    ctx.fillStyle='#183331';ctx.fillRect(i*w,0,3,h);
    ctx.fillRect(i*w+w/2,0,1,h);
    for(const side of [0,1]){
     const x=i*w+side*w/2;
     ctx.fillStyle='#183331';ctx.fillRect(x,0,21,21);
     ctx.fillStyle=side?'#97e3c4':'#ffae84';ctx.fillText(side?'B':'A',x+11,15)
    }
    ctx.fillStyle=n===peak?'#ffda89':'#fff6db';
    ctx.fillText(angle+'   '+(n+1)+' / '+len+(n===peak?'    ◆':''),i*w+w/2,h+20);
    images.add(n)
   }
   const seek=n=>{slider.value=n;slider.dispatchEvent(new Event('input',{bubbles:true}))};
   seek(start);copy(start);
   const play=get('play');
   await new Promise((resolve,reject)=>{
    const observer=new MutationObserver(()=>{
     const n=+slider.value;played.push(n);copy(n);
     if(n>=start+4||n<start){observer.disconnect();clearTimeout(limit);play.click();resolve()}
    });
    const limit=setTimeout(()=>{observer.disconnect();reject(Error('replay stalled'))},8000);
    observer.observe(get('index'),{childList:true});play.click()
   });
   const filled=frameNumbers.filter(n=>!images.has(n));
   for(const n of filled){seek(n);copy(n)}
   for(let i=0;i<10;i++){
    const data=ctx.getImageData(i*w/2+9,Math.floor(h*.30),w/2-18,Math.floor(h*.40)).data;
    let lo=255,hi=0;
    for(let j=0;j<data.length;j+=16){const v=data[j]+data[j+1]+data[j+2];lo=Math.min(lo,v/3);hi=Math.max(hi,v/3)}
    if(hi-lo<1)throw Error('blank canvas in '+angle+' / '+i)
   }
   return {frames:frameNumbers,played,filled,jpeg:sheet.toDataURL('image/jpeg',.84).split(',')[1]}
  },{peak,angle});
  assert.ok(played.length&&frames.includes(peak));
  const f='views/'+String(id+1).padStart(2,'0')+'-'+shortcut+'.jpg';
  fs.writeFileSync(path.join(out,f),Buffer.from(jpeg,'base64'));
  result.screenshots.push(f);rows.push({angle,frames,played,filled,file:f})
 }
 return rows
}
async function layout(){
 for(const [width,height] of [[390,810],[320,650],[780,370],[500,375],[1260,748]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const outside=await page.evaluate(()=>Array.from(document.querySelectorAll('#lab button,#lab select,#lab input,#lab .labTag')).filter(el=>{
   const b=el.getBoundingClientRect();return b.width<1||b.height<1||b.x<-.1||b.right>innerWidth+.1||b.y<0||b.bottom>innerHeight
  }).map(el=>el.id));
  assert.deepEqual(outside,[],width+'x'+height+' overflow '+outside.join(','));
  if(width===390||width===780)await capture('layout-'+width)
 }
 check('portrait and landscape controls')
}
async function review(){
 await visible('#lab #clips');await graphics();
 const n=await page.locator('#clips option').count();assert.equal(n,47);
 assert.match(await txt('#index'),/第 63 \/ 160/);
 assert.match(await txt('#before'),/头颈间隙/);
 const start=+(await value('#time'));
 await click('#prev');assert.equal(+(await value('#time')),start-1);
 await click('#next');assert.equal(+(await value('#time')),start);
 await key('ArrowRight');assert.equal(+(await value('#time')),start+1);
 await key('ArrowLeft');assert.equal(+(await value('#time')),start);
 await click('#prev');await click('#seek');assert.equal(+(await value('#time')),start);
 await page.locator('#time').focus();await key('Space');
 await page.waitForFunction(n=>+document.querySelector('#lab #time').value!==n,start);
 await key('Space');assert.equal(await txt('#play'),'慢放');
 await click('#angle');assert.equal(await txt('#angle span'),'前侧');
 await click('#zoom');assert.equal(await txt('#zoom span'),'全身');
 await key('BracketRight');assert.equal(await value('#clips'),'1');
 await key('BracketLeft');assert.equal(await value('#clips'),'0');
 check('frame stepping, peak, 0.25× playback, zoom, angle, keyboard and clip changes');
 await layout();
 await pick('#speed','.5');
 for(let i=0;i<n;i++){
  await pick('#clips',i);
  const item=await page.evaluate(()=>{
   const $=id=>document.querySelector('#lab #'+id);
   return {name:$('clips').selectedOptions[0].text,peak:+$('time').value,frames:+$('time').max+1,
    countA:$('nA').textContent,countB:$('nB').textContent,A:$('before span').textContent,B:$('after span').textContent}
  });
  assert.ok(item.frames>=5&&item.peak>=0&&item.peak<item.frames,item.name);
  assert.equal(item.countB,'B  0 / '+item.frames,item.name+' '+item.countB);
  assert.doesNotMatch(item.A+item.B,/NaN|undefined|Infinity/);
  if(i===18){assert.equal(item.A,'缺少工具');assert.equal(item.B,'持物正常')}
  if(shots.has(i))await capture(shots.get(i));
  item.views=await views(item.peak,i);result.clips.push(item);
  await graphics();
  if(result.errors.length)throw Error(result.errors[0]);
  if((i+1)%5===0)console.log('review',i+1,'/',n)
 }
 check('47 clips, 3 angles, 5 frames each at 0.5×');
 await pick('#clips',0)
}
const getSave=()=>page.evaluate(()=>{
 const db=window.localStorage,k='animwar.m6.sculta.motion71.review.full.D';
 return JSON.parse(db.getItem(k+'.'+db.getItem(k)))
});
async function enter(version,spot=''){
 await pick('#spot',spot);
 await click('#enter'+version);await visible('#swap');await visible('#sxTime');
 assert.ok((await txt('#swap')).startsWith(version));await graphics()
}
async function back(){
 await click('#homeLab');await visible('#lab #clips');await graphics()
}
async function toggle(first){
 const other=first==='A'?'B':'A',url=page.url();
 await key('j');assert.ok((await txt('#swap')).startsWith(other));
 await click('#swap');assert.ok((await txt('#swap')).startsWith(first));
 assert.equal(page.url(),url)
}
async function full(version){
 await enter(version);await until('#sxState b',/静伏/);await capture('live'+version);
 await page.keyboard.down('w');await until('#sxState b',/匍匐/);
 await toggle(version);await until('#sxState b',/匍匐/);await page.keyboard.up('w');
 await key('c');await until('#sxState b',/蹲行/);
 await key('x');await visible('#sxRet');await toggle(version);await visible('#sxRet');
 await key('v');await key('m');await visible('#sxPage');
 const save=await getSave();assert.ok(save?.tick>0&&save.player.stance===1&&save.player.z!==34);
 await toggle(version);assert.deepEqual(await getSave(),save);
 await capture('pause'+version);await key('Escape');await visible('#sxTime');
 await key('m');await visible('#sxPage');
 const saved=await getSave();await back();
 assert.equal(await value('#spot'),'resume');
 await enter(version==='A'?'B':'A','resume');await until('#sxState b',/蹲行/);
 await key('m');await visible('#sxPage');
 const loaded=await getSave();
 assert.equal(loaded.player.x,saved.player.x);assert.equal(loaded.player.z,saved.player.z);
 assert.ok(loaded.tick>=saved.tick);assert.deepEqual(loaded.bag,saved.bag);
 await back();check(version+' new game, movement, aiming, J / button swaps, pause, resume, cross-version save')
}
async function shortcuts(){
 const fullSave=await getSave();
 await enter('B','gate');await until('#sxCmd',/拉绳关门/);
 await key('f');await until('#sxCmd',/%/);await toggle('B');
 await capture('interaction');await page.keyboard.down('w');await until('#sxTip',/动作中断/);await page.keyboard.up('w');
 await capture('gate-interrupted');await back();
 check('gate F action, mid-action swap and movement interrupt');
 for(const [version,spot,label] of [['A','meds','急救箱'],['B','parts','行军箱']]){
  await enter(version,spot);await until('#sxCmd',new RegExp('掀开'+label));
  await key('f');await until('#sxCmd',/%/);await key('m');await visible('#sxPage');
  const before=await txt('#sxCmd');
  await toggle(version);await page.waitForTimeout(160);
  assert.equal(await txt('#sxCmd'),before);
  await key('Escape');await until('#sxCmd',new RegExp('搜索'+label));
  await key('f');await until('#sxCmd',/正在翻找.*%/);await toggle(version);
  await capture('search-'+spot);await until('#sxCmd',/合上空箱/);
  await key('f');await until('#sxCmd',/合上箱盖.*%/);
  await key('x');await until('#sxTip',/动作中断/);await until('#sxCmd',/合上空箱/);
  await graphics();await back();check(spot+' open, pause, resume, search, interrupt close')
 }
 assert.deepEqual(await getSave(),fullSave);
 assert.ok(await page.evaluate(()=>Object.keys(localStorage).every(k=>k.startsWith('animwar.m6.sculta.motion71.review.'))));
 check('save isolation')
}
async function main(){
 const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
 const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(fs.existsSync(chrome)?chrome:undefined),args:['--enable-unsafe-swiftshader']});
 result.browser=browser.version();
 page=await browser.newPage({viewport:{width:1260,height:748}});
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>result.errors.push(e.stack||e.message));
 page.on('console',m=>{
  if(m.type()==='error'||/GL_INVALID|WebGL.*(?:error|lost)/i.test(m.text()))result.errors.push(m.text());
  else if(m.type()==='warning')result.warnings.push(m.text())
 });
 page.on('requestfailed',r=>result.errors.push(r.url()+' '+r.failure()?.errorText));
 page.on('request',r=>{if(/^https?:/.test(r.url()))result.errors.push('External request '+r.url())});
 await page.goto(pathToFileURL(file).href);await review();
 await full('A');await full('B');await shortcuts();
 await page.setViewportSize({width:390,height:810});
 await enter('A','parts');await capture('mobile-live');await click('#swap');
 assert.ok((await txt('#swap')).startsWith('B'));
 await click('#sxBook');await visible('#sxPage');await click('[data-page="back"]');await visible('#sxTime');
 await graphics();check('small screen switch and pause');
 assert.equal(hash(file),result.html,'tested HTML changed mid-run');
 assert.equal(hash(__filename),result.script,'test changed mid-run');
 assert.deepEqual(result.errors,[]);result.ok=true
}
main().catch(async e=>{
 result.errors.push(e.stack||e.message);console.error(e);process.exitCode=1;
 if(page)await capture('failure').catch(()=>{})
}).finally(async()=>{
 await browser?.close();
 result.finished=new Date().toISOString();
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2));
 console.log('WebGL',result.browser,result.ok?'PASS':'FAIL',result.html)
});

