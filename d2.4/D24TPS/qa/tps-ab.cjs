// Browser acceptance for the exact offline file. No runtime or save manipulation.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const file='dist/compare.html',dir='evidence/tps/offline/';
const sha256=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const errors=[],external=[],checks=[],failures=[];
const check=(name,ok,value)=>{checks.push({name,ok,value});if(!ok)failures.push(name)};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 fs.mkdirSync(dir,{recursive:true});
 const ctx=await b.newContext({viewport:{width:1120,height:720}});
 const p=await ctx.newPage();p.setDefaultTimeout(15000);
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 p.on('pageerror',e=>errors.push(e.message));
 const snap=name=>p.screenshot({path:dir+name+'.jpg',quality:89});
 try{
  await p.goto(pathToFileURL(path.resolve(file)).href);
  await snap('home');
  for(const scene of ['sill','yard','river','bridge']){
   await p.locator('[data-scene="'+scene+'"]').click();
   for(const version of ['TPS','D1']){
    const tag=scene+'-'+version;
    await p.locator(version==='TPS'?'#play':'#swap').click();
    await p.waitForFunction(()=>{const f=document.querySelector('iframe');return f?.style.visibility==='visible'&&f.contentDocument?.querySelector('#loading')?.hidden});
    const f=p.frameLocator('iframe');
    check(tag+'/focus',await p.evaluate(()=>document.activeElement===document.querySelector('iframe')));
    check(tag+'/version',(await p.locator('#mode').innerText()).includes(version));
    if(scene==='sill'){
     await p.keyboard.press('f');
     await f.locator('#sxTime').filter({hasText:'柴房'}).waitFor();
     await f.locator('#sxCmd').filter({hasText:'离开柴房'}).waitFor();await p.waitForTimeout(800);await snap(tag+'-inside');
     check(tag+'/first-F',(await f.locator('#sxCmd').innerText()).includes('离开柴房'));
     await p.keyboard.press('f');await f.locator('#sxTime').filter({hasText:'晒谷院'}).waitFor();
     await f.locator('#sxCmd').filter({hasText:'翻进柴房'}).waitFor();await p.waitForTimeout(800);
     check(tag+'/return',(await f.locator('#sxCmd').innerText()).includes('翻进柴房'));
     await p.keyboard.press('m');await f.locator('[data-page=new]').click();
     await f.locator('#sxTime').waitFor();check(tag+'/restart',(await f.locator('#sxCmd').innerText()).includes('柴房'))
    }else if(scene==='yard'){
     // Take a safe save before gunfire alerts the guards.
     await p.keyboard.press('m');await f.locator('[data-page=back]').click();
     await f.locator('#sxTime').waitFor();
     await p.keyboard.press('v');await p.keyboard.press('x');
     await f.locator('#sxRet.aim').waitFor();await snap(tag);
     await p.keyboard.press('Space');
     await f.locator('#sxAmmo').filter({hasText:'3 / 0'}).waitFor();
     check(tag+'/fire',true)
    }else{
     await f.locator(scene==='river'?'[data-page=new]':'[data-sample=on]').click();
     await f.locator('#sxTime').waitFor();
     const hud=await f.locator('#sxTime').innerText();
     check(tag+'/entry',hud.includes(scene==='river'?'15:40':'19:07'),hud)
    }
    await p.keyboard.press('m');await f.locator('[data-page=back]').waitFor();
    await p.waitForFunction(()=>!document.pointerLockElement);
    check(tag+'/pause',true);
    console.log(tag)
   }
   await p.locator('#exit').click()
  }
  const saves=await p.evaluate(()=>Object.keys(localStorage));
  check('separate practice keys',['d.','tps.'].every(s=>['yard','sill'].every(c=>saves.some(k=>k.includes('.trial.'+c+'.'+s)))),saves);
 }catch(e){errors.push(e.message);await snap('unexpected').catch(()=>{})}
 finally{
  const report={sha256,browser:b.version(),errors,external,failures,checks};
  fs.writeFileSync(dir+'report.json',JSON.stringify(report,null,1)+'\n');
  console.log(checks.length,errors,external,failures);
  await b.close();if(errors.length||failures.length||external.length)process.exitCode=1
 }
})().catch(e=>{console.error(e);process.exitCode=2})
