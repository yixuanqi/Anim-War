'use strict';
const fs=require('fs'),path=require('path'),z=require('zlib'),{pathToFileURL}=require('url'),{fileSha}=require('../../core/model.cjs');
const {env,chromium}=require('../../core/run.cjs').environment();
const root=path.resolve(__dirname,'../../..'),tmp=path.join(root,'.m9-work');
function diagnostic(src){
 const put=(a,b)=>{if(src.split(a).length!==2)throw Error('seam '+a);src=src.replace(a,()=>b)};
 put('function launchSX()',fs.readFileSync(path.join(__dirname,'sample.js'),'utf8')+'\nfunction launchSX()');
 put('function lookSX(dx,dy,record=true){', "function lookSX(dx,dy,record=true){rxInput('look',{dx,dy});");
 put('function inputSX(code,down=true,record=true){',"function inputSX(code,down=true,record=true){rxInput('key',{code,down});");
 put('tpsSampleStep(p);sx.tick++;',"tpsSampleStep(p);rx.ticks.push({t:performance.now(),tick:sx.tick+1,id:rx.id,keys:[...sxKeys],x:p.x,z:p.z,body:p.yaw,view:p.view});sx.tick++;");
 put('hudSX(dt,hintMuzzle)\n}', 'hudSX(dt,hintMuzzle);rxFrame(dt,anchor,end,h)\n}');
 put("eventSX('pistol',","rxGun(a,dir,m,q,hit,actor);eventSX('pistol',");
 return src
}
function sourceDir(target){
 if(target!=='D24R6'||!process.env.R6_BUILD)return path.join(root,target==='D24R6'?'D24R68':target);
 const dir=fs.realpathSync(path.resolve(root,process.env.R6_BUILD));
 if(!dir.startsWith(fs.realpathSync(tmp)+path.sep))throw Error('Candidate must be in the isolated workspace');
 return dir
}
function prepare(target,shell=false){
 const original=path.join(sourceDir(target),'dist',shell?'compare.html':'river.html'),dir=fs.mkdtempSync(path.join(tmp,'r6-cam-')),file=path.join(dir,'diagnostic.html');
 let html=fs.readFileSync(original,'utf8');
 if(shell){
  const key=target==='D24R'?'R':'R6',m=html.match(new RegExp('"'+key+'":\\s*"([a-zA-Z0-9+/=]{5000,})"'));
  if(!m)throw Error('no packed '+key);
  html=html.replace(m[1],z.gzipSync(diagnostic(z.gunzipSync(Buffer.from(m[1],'base64')).toString())).toString('base64'))
 }else html=diagnostic(html);
 fs.writeFileSync(file,html);return {file,original,hash:fileSha(file),source:fileSha(original),shell}
}
async function launch(){return chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})}
async function open(browser,entry,scene='story',size=[1090,565],clean=false,config){
 const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,serviceWorkers:'block'}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,320))});
 page.setDefaultTimeout(9000);
 await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
 const wait=ms=>page.clock.runFor(ms),click=async l=>{const b=await l.boundingBox({timeout:6500});await page.mouse.click(b.x+b.width/2,b.y+b.height/2);return b};
 if(config)await page.addInitScript(values=>localStorage.setItem('animwar.shuangxi.d24.r68.camera.v1',JSON.stringify(values)),config);
 await page.goto(pathToFileURL(clean?entry.original:entry.file).href);await wait(128);
 let inner=page;
 if(entry.shell){
  await click(page.locator('[data-scene="'+scene+'"]')); await click(page.locator('#play'));
  await page.locator('iframe').waitFor({state:'visible'});inner=page.frames().at(-1);
  await inner.locator('canvas').first().waitFor({state:'attached'});await wait(80)
 }
 let x=154,y=273;
 if(scene==='story'){
  const b=await click(inner.locator('[data-page=new]').first());x=b.x+b.width/2;y=b.y+b.height/2
 }else await page.mouse.click(x,y);
 await wait(240);
 const move=async(dx,dy=0)=>{x+=dx;y+=dy;await page.mouse.move(x,y)};
 const read=()=>inner.evaluate(()=>window.r6Read);
 const snap=(f)=>page.screenshot({path:f,quality:85,type:'jpeg',timeout:18000});
 return {ctx,page,inner,errors,wait,move,read,snap,click,key:page.keyboard,mouse:page.mouse}
}
module.exports={sourceDir,launch,open,prepare,root,env,diagnostic}

