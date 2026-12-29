'use strict';
// C09: plain page for the menu and persistence. An explicitly separate,
// read-only seam observes the transfer function after page mouse movements.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {environment}=require('../../GameChecker/core/run.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {isIsolated,inputPolicy}=require('../../GameChecker/core/browser.cjs');
const root=path.resolve(__dirname,'../..'), [target,expected,tag]=process.argv.slice(2);
const a='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const key='animwar.shuangxi.d24.r68.camera.v1', old='animwar.shuangxi.d24.tps.banks.chapter.D';
if(!['D24R','D24R6'].includes(target)||!/^\w{64}$/.test(expected)||!/^[a-z0-9-]{1,30}$/i.test(tag))throw Error('Usage: node Quality/qa/r6settings.cjs D24R6 SHA256 nonreused-tag');
const file=process.argv[5]?path.resolve(process.argv[5]):path.join(root,target==='D24R6'?'D24R68':target,'dist/river.html'),url=pathToFileURL(file).href;
if(fileSha(file)!==expected||target==='D24R'&&expected!==a||target==='D24R6'&&expected===a)throw Error('Candidate mismatch');
const out=path.join(root,'Quality/evidence','R6-'+new Date().toISOString().replace(/[-:.TZ]/g,'').slice(0,14)+'-'+expected.slice(0,10)+'-settings-'+tag);
fs.mkdirSync(out);
const doc={target,sha256:expected,driver:fileSha(__filename),...inputPolicy,checks:[],errors:[],images:[],started:new Date()};
const record=(id,ok,actual)=>doc.checks.push({id,ok:!!ok,actual});
const store=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
async function exercise(browser,mode) {
 const touch=mode==='touch',observe=mode==='gain';
 const c=await browser.newContext({viewport:touch?{width:320,height:640}:{width:1280,height:720},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
 const p=await c.newPage();
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>doc.errors.push([mode,e.message]));
 const check=(name,ok,data)=>record(mode+'/'+name,ok,data);
 const snap=async label=>{
  const image=mode+'-'+label+'.png',dest=path.join(out,image);
  await p.screenshot({path:dest});
  doc.images.push({image,sha256:fileSha(dest)});
 };
 const btn=key=>'#r6Dialog [data-r6="'+key+'"]';
 const field=name=>'#r6Dialog [name="'+name+'"]';
 const activate=selector=>p.locator(selector)[touch?'tap':'click']();
 const saved=()=>p.evaluate(k=>localStorage.getItem(k),key);
 const values=()=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#r6Dialog input')].map(el=>[el.name,el.type==='checkbox'?el.checked:el.valueAsNumber])));
 const open=async()=>{await activate('#r6Open');await p.waitForSelector('#r6Dialog[open]')};
 const controls=async()=>p.evaluate(()=>{
  const d=document.querySelector('#r6Dialog');
  const area=d.getBoundingClientRect();
  return {width:innerWidth,height:innerHeight,dialog:[area.x,area.y,area.right,area.bottom],
   overflow:[d,...d.querySelectorAll('label,button,section,output,div')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.className||n.id||n.tagName),
   buttons:[...d.querySelectorAll('button')].map(n=>{const b=n.getBoundingClientRect();return [n.dataset.r6,b.x,b.y,b.right,b.bottom]})}
 });
 const fits=async label=>{
  const box=await controls();
  check(label,!box.overflow.length&&[box.dialog,...box.buttons.map(r=>r.slice(1))].every(([x,y,r,b])=>x>=0&&y>=0&&r<=box.width+.5&&b<=box.height+.5&&r>x&&b>y),box);
 };
 const edit=async(name,value)=>{
  const el=p.locator(field(name));
  if(typeof value==='boolean')await el.setChecked(value);
  else await el.fill(String(value));
 };
 try {
  if(observe){
   const original=fs.readFileSync(file,'utf8');
   if(original.split('/* SX QA SEAM */').length!==2)throw Error('Read-only seam missing');
   await p.route('http://r6-settings.invalid/',route=>route.fulfill({contentType:'text/html',body:original.replace('/* SX QA SEAM */',
    'window.__readR6=()=>[sx.player.view,sx.player.pitch,sx.player.aim,sxFocus,sx.player.ammo];')}));
  }
  await p.addInitScript(({mode,old,key})=>{
   localStorage.setItem(old,'old-sentinel');
   if(mode==='invalid')localStorage.setItem(key,'{"fov":999,"invert":3,"arm":"oops","x":0,"dot":"false"}');
   if(mode==='malformed')localStorage.setItem(key,'{bad-json');
   if(mode==='denied'){
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('denied','QuotaExceededError');return original.call(this,k,v)};
   }
  },{mode,old,key});
  await p.goto(observe?'http://r6-settings.invalid/':url);
  await p.waitForSelector('#sxPage [data-page=new]');
  const start=await p.locator('#r6Open').isVisible();
  check('accessible-from-start',start);
  if(!start){await snap('no-control');return}
  await open();
  const defaults=await values();
  check('comfort-default',defaults.fov===54&&defaults.zoom===0&&!defaults.invert&&defaults.x===1&&defaults.look===1&&defaults.aim===1&&defaults.focus===1&&!defaults.dot,defaults);
  if(mode==='invalid'||mode==='malformed'){
   await activate(btn('cancel'));
   check('no-silent-write',(await saved()).includes(mode==='invalid'?'999':'bad-json'));
  }else if(touch){
   await fits('portrait');await snap('portrait');
   await activate(btn('aim'));
   await p.setViewportSize({width:640,height:320});
   await fits('landscape');await snap('landscape');
   await activate(btn('save'));await activate('[data-page=new]');
   // The HUD container is zero-height with absolutely positioned children.
   await p.waitForSelector('#sxBook');
   check('no-pointerlock',await p.evaluate(()=>!document.pointerLockElement));
   // The book opens on pointerdown. Avoid locator.tap() re-trying the
   // pointerup against the already replaced HUD.
   const book=await p.locator('#sxBook').boundingBox();
   await p.touchscreen.tap(book.x+book.width/2,book.y+book.height/2);await open();
   await p.setViewportSize({width:320,height:640});
   await fits('pause-portrait');await activate(btn('cancel'));
  }else if(mode==='denied'){
   await edit('fov',58);await activate(btn('save'));
   const note=await p.locator('#r6Notice').innerText();
   check('volatile-disclosed',!!note&&await saved()===null,note);
   await open();check('usable-this-session',(await values()).fov===58);
   await activate(btn('cancel'));
   await p.reload();await open();check('reload-fallback',(await values()).fov===54);
  }else if(observe){
   for(const [n,v] of Object.entries({x:1.5,y:.5,look:.5,aim:1,focus:1.5,invert:true}))await edit(n,v);
   await activate(btn('save'));await activate('[data-page=new]');
   await p.waitForFunction(()=>!!document.pointerLockElement);
   await p.mouse.move(480,280);
   const read=()=>p.evaluate(()=>window.__readR6());
   let x=480,y=280;
   for(const [name,gain] of [['look',.0045*.5],['aim',.0025],['focus',.00245*1.5]]){
    if(name==='aim'){await p.mouse.down({button:'right'});await p.waitForFunction(()=>window.__readR6()[2]===1)}
    if(name==='focus'){await p.mouse.up({button:'right'});await p.waitForFunction(()=>window.__readR6()[2]===0);await p.keyboard.press('e');await p.waitForFunction(()=>window.__readR6()[3])}
    const before=await read();
    await p.mouse.move(x+=16,y-=8);
    const after=await read();
    check(name,Math.abs(after[0]-before[0]+16*gain*1.5)<1e-8&&Math.abs(after[1]-before[1]-8*gain*.5)<1e-8&&after[4]===before[4],{before,after,gain});
   }
  }else{
   await fits('desktop');await snap('explore');
   const preview=()=>p.locator('#r6Preview').evaluate(c=>c.toDataURL());
   const first=await preview();
   await activate(btn('aim'));const second=await preview();await snap('aim');
   await edit('zoom',6);const third=await preview();
   check('preview-frame-change',first!==second&&second!==third,[first.length,second.length,third.length]);
   await edit('fov',58);await p.keyboard.press('Escape');
   check('escape-cancels',!(await p.locator('#r6Dialog').isVisible())&&await saved()===null);
   await open();check('cancel-restore',(await values()).fov===54);
   await edit('fov',58);await edit('fixed',true);await edit('dot',true);await edit('invert',true);await edit('aimIn',300);
   await activate(btn('save'));
   const entry=JSON.parse(await saved());
   check('saved',entry?.fov===58&&entry?.fixed&&entry?.dot&&entry?.invert&&entry?.aimIn===300,entry);
   await p.reload();await open();const now=await values();
   check('reload',now.fov===58&&now.fixed&&now.dot&&now.invert&&now.aimIn===300,now);
   await activate(btn('cancel'));await activate('[data-page=new]');
   await p.waitForFunction(()=>!!document.pointerLockElement);
   check('guide-not-reticle',await p.locator('#r6Dot').isVisible()&&!await p.locator('#sxRet').isVisible());
   await p.keyboard.press('m');await open();
   check('pause-unlocked',await p.evaluate(()=>!document.pointerLockElement));
   await p.keyboard.press('m');await p.keyboard.press('Space');
   check('no-input-leak',await p.locator('#r6Dialog[open]').isVisible()&&await p.evaluate(()=>!document.pointerLockElement));
   await activate(btn('reset'));
   const reset=await values();
   check('reset-is-draft',reset.fov===54&&!reset.invert&&!reset.dot&&JSON.parse(await saved()).fov===58,reset);
   await activate(btn('save'));await activate('[data-page=back]');
   await p.waitForFunction(()=>!!document.pointerLockElement);
   const ammo=await p.locator('#sxAmmo').innerText();
   check('resume-no-shot',ammo.includes('4 / 0')&&!await p.locator('#r6Dot').isVisible(),ammo);
  }
  check('old-key-intact',await p.evaluate(k=>localStorage.getItem(k)==='old-sentinel',old));
 }catch(e){doc.errors.push([mode,e.message]);await snap('error').catch(()=>{})}
 finally{await c.close()}
}
(async()=>{
 const {env,chromium}=environment();
 const browser=await chromium.launch({executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  if(!isIsolated(browser))throw Error('Missing virtual input');
  doc.chrome=browser.version();
  for(const mode of target==='D24R'?['desktop']:['desktop','touch','invalid','malformed','denied','gain'])await exercise(browser,mode);
 }finally{await browser.close()}
 if(fileSha(file)!==expected)doc.errors.push(['binding','Page changed during test']);
 const failed=doc.checks.filter(r=>!r.ok);
 doc.finished=new Date();
 store('checks.json',doc);store('manifest.json',{...doc,failed:failed.map(r=>r.id),checksum:fileSha(path.join(out,'checks.json'))});
 console.log(out,doc.checks.length,'cases',JSON.stringify({failed,errors:doc.errors}));
 if(failed.length||doc.errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
