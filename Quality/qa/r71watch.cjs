'use strict';
const {environment}=require('../../GameChecker/core/run.cjs');
const {env,chromium}=environment();
Object.assign(process.env,env);
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),target=process.argv[2]||'D24R71';
assert.ok(['.m9-work/r71-sim','D24R71'].includes(target));
const file=path.join(root,target,'dist/camp.html'),hash=fileSha(file);
assert.equal(hash,require(path.join(root,target,'build.json')).observe);
const id='R71-'+hash.slice(0,8)+'-watch-'+Date.now();
const dir=path.join(root,target.startsWith('.')?'.m9-work':'Quality/evidence',id);
const out={id,hash,driver:fileSha(__filename),checks:[],errors:[],views:[]};
fs.mkdirSync(dir);console.log(dir);
function check(name,ok){out.checks.push({name,ok:!!ok})}
async function run(){
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1120,height:650},serviceWorkers:'block'});
  const page=await ctx.newPage();
  page.on('pageerror',err=>out.errors.push(err.message));
  await page.goto(pathToFileURL(file).href);
  const snap=async name=>page.screenshot({path:path.join(dir,name+'.jpg'),quality:88});
  await page.waitForFunction(()=>!!window.watch7,null,{timeout:8000});
  await snap('wide');
  const key='animwar.shuangxi.d24.r71.banks.chapter.D';
  const before=await page.evaluate(k=>{localStorage.setItem(k,'sentinel');return localStorage.length},key);
  await page.click('#campToggle');const tick=await page.evaluate(()=>watch7.state().tick);
  await page.click('#campSpeed');
  check('pause, change rate and hold simulation',await page.evaluate(t=>{const q=watch7.state();return q.paused&&q.speed===4&&q.tick===t},tick));
  await page.click('#campSpeed');
  for(const [i,eye,checkPose] of [[0,'brief','分派西路巡防'],[1,'cook','stir7'],[2,'medic','dress7'],[3,'gate','交代北路动静'],[4,'table','eat7'],[5,'table','dice7'],[6,'shed','bear'],[7,'road','等候前线信号'],[8,'front','驰援西桥南岸']]){
   await page.locator('#campScenes button').nth(i).click();
   await page.waitForFunction(()=>document.querySelector('#campLoad').hidden);
   const q=await page.evaluate(()=>{watch7.pause();return watch7.state()});
   out.views.push({camera:q.camera,tick:q.tick,units:q.units.map(e=>[e.id,e.pose,e.job])});
   check(eye+' '+checkPose,q.camera===eye&&q.units.some(e=>[e.pose,e.job].includes(checkPose))&&q.player.x===6.42);
   await snap(eye+i)
  }
  check('chapter slots unchanged and no mouse lock',await page.evaluate(([k,n])=>localStorage.length===n&&localStorage.getItem(k)==='sentinel'&&!document.pointerLockElement,[key,before]));
  await page.click('#campReset');
  for(const [width,height] of [[390,844],[720,390],[320,640]]){
   await page.setViewportSize({width,height});
   await page.click('[data-eye="medic"]');
   await snap('ui'+width);
   check('controls visible '+width,await page.evaluate(()=>[...document.querySelectorAll('#campViews,#campWatch footer,#campToggle,#campRoster')].every(el=>{
    const b=el.getBoundingClientRect();return b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1
   })))
  }
  await ctx.close()
 }finally{await browser.close()}
}
run().catch(e=>out.errors.push(e.stack)).finally(()=>{
 check('unchanged',hash===fileSha(file));
 const fail=out.checks.filter(x=>!x.ok);console.log(fail,out.errors);
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(out,null,2));
 if(out.errors.length||fail.length)process.exitCode=1
})
