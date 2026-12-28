// Q00 Q01 Q10: storage sentinels, controls, deterministic input and recovery.
// Run from project root. Browser routes and eval seam only exist in a private QA context.
const fs=require('fs'),crypto=require('crypto'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const source=fs.readFileSync('dist/shuangxi.html','utf8');
function verify(){
 let tests={},details={},db=window.localStorage;
 function check(name,ok,why=''){tests[name]=!!ok;if(why)details[name]=why}
 function again(){sx=freshSX();sxPage='';sxStamp=0;sxWait=0;sxKeys.clear();sxMute=true;sxMouse=sxAim=false;sxAxis=[0,0];dynamicSX(sx);sxLog.length=sxTape.length=0;return sx.player}
 function run(n){for(let i=0;i<n;i++)stepSX()}
 let p=again();check('01',sx.time===940&&p.hp===52&&p.max===76&&p.health===60&&p.energy===68&&p.bleed===0&&p.prone===1&&sx.bag.letter&&sx.bag.roll===1&&sx.bag.water===1&&p.ammo===4&&!p.armed);
 for(let i=0;i<4;i++){actionSX('Digit2');actionSX('Digit3');saveSX();sx=readSX().d}
 check('no rifle after reload',combat.weapon===0&&sx.player.ammo===4);
 run(1800);check('wet but unseen',!dangerSX()&&sx.player.hp===52&&sx.player.cold>.6);
 p=again();inputSX('KeyW');run(115);inputSX('KeyW',false);check('dry',p.hp===52&&p.z<33&&!dangerSX(),[p.x,p.z]);
 p=again();inputSX('KeyZ');inputSX('KeyZ',false);run(27);inputSX('KeyW');run(134);inputSX('KeyW',false);
 check('rise and climb',p.z<24&&p.stance===0,[p.x,p.z,p.hp]);
 lookSX(-87,24);inputSX('KeyQ');inputSX('KeyQ',false);run(44);
 const tape=structuredClone(sxTape),stop=sx.tick,res=JSON.stringify(sx);
 p=again();for(let i=0;i<stop;i++){
  for(const [tick,c,k,v] of tape)if(tick===i){
   if(c==='look')lookSX(k,v,false);else if(c==='axis')sxAxis=[k,v];else if(c==='aim'){sxMouse=k;if(k)p.armed=true}else inputSX(c,k,false)
  }stepSX()
 }
 check('replay',JSON.stringify(sx)===res,{tape,stop});
 p=again();Object.assign(p,{x:12,z:3,stance:0,prone:0});run(90);
 check('exposed standing',sxLog.some(e=>e.type==='confirm'),sxLog.slice(-5));
 p=again();p.hp=51;saveSX();p.hp=50;saveSX();let current=db.getItem(SX_KEY);db.setItem(SX_KEY+'.'+current,'{bad');
 check('corrupt active',readSX()?.d.player.hp===51&&!!sxLoadError);
 p.hp=48;check('recover on next save',saveSX()&&readSX().d.player.hp===48);
 const orig=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')};
 p.hp=24;check('quota',!saveSX()&&!!sxLoadError&&readSX()?.d.player.hp===48);Storage.prototype.setItem=orig;
 p.hp=0;check('no dead retry',!saveSX()&&readSX()?.d.player.hp===48);
 for(let n of [0,1])db.setItem(SX_KEY+'.'+n,'{"ver":99}');
 check('incompatible preserved',!readSX()&&!!sxLoadError&&!saveSX()&&db.getItem(SX_KEY+'.1')==='{"ver":99}');
 p=again();p.x=-23.4;p.z=.1;actionSX('KeyF');run(35);let into=p.x;actionSX('KeyF');run(35);
 check('west window in/out',into> -22&&p.x< -22,[into,p.x]);
 p=again();p.x=21.2;p.z=1.6;p.yaw=p.view=.55;actionSX('KeyF');actionSX('KeyF');run(54);check('one note',sx.bag.road&&sx.story.length===1);
 p=again();p.x=-20.55;p.z=3.22;actionSX('KeyF');check('coat',sx.bag.coat);
 p=again();p.x=-8;p.z=-5.52;actionSX('KeyF');actionSX('KeyG');actionSX('KeyF');check('no duplicate food',sx.bag.ate&&sx.bag.food);
 p=again();p.x=12;p.z=3;p.stance=1;p.crouch=1;p.prone=0;sxWait=2700;run(300);
 check('alert interrupts wait before injury',sxHold&&!sxWait&&sx.tick<90&&p.hp===52,sx.tick);
 actionSX('KeyQ');check('dive releases alert hold',!sxHold&&p.stance===2);
 p=again();p.x=-35;p.z=-14;check('west road all the way to fence',nearActionSX()?.[0]==='out');
 p.x=35;check('east edge',nearActionSX()?.[0]==='out');
 p=again();p.x=5;p.z=-13;actionSX('KeyF');check('end with no kill',sxPage==='end'&&p.ammo===4);
 p=again();let posts=[],cl=sx.units[4];for(let i=0;i<11100;i++){stepSX();if(i%900===0)posts.push([cl.post,+cl.x.toFixed(1),+cl.z.toFixed(1)])}
 check('clerk checks scale and returns',posts.some(t=>t[1]<-7)&&cl.x>13,posts);
 sxPage='start';return {tests,details}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const errors=[];try{
  const p=await b.newPage({viewport:{width:740,height:470}});
  p.on('pageerror',e=>errors.push(e.message));
  const keyList=['animwar.m6.sculta.D','animwar.m6.sculta.D.0','animwar.m6.sculta.D.1','animwar.shuangxi.yard1b.D','animwar.shuangxi.yard1b.D.0','animwar.shuangxi.yard1b.D.1','homebound.p3.1','homebound.p3.1.win35','homebound.p3.wardrobe','homebound.range.3','homebound.p3','homebound.p2','another-app','animwar.shuangxi.v1','animwar.shuangxi.v1.0','animwar.shuangxi.v1.1','animwar.shuangxi.yard1.B','animwar.shuangxi.yard1.C','animwar.shuangxi.yard1.D','animwar.shuangxi.yard1.D.0','animwar.shuangxi.yard1.D.1'];
  await p.addInitScript(keys=>keys.forEach((k,i)=>localStorage.setItem(k,'sentinel '+i)),keyList);
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace('/* SX QA SEAM */',()=>('window.checkStartup='+verify.toString()+';'))}));
  await p.goto('http://sx-isolated.test/');let report=await p.evaluate(()=>window.checkStartup());
  const keys=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!/^animwar\.m6\.sculta\.motion71\.D(?:\.[01])?$/.test(k))));
  report.tests.sentinels=Object.keys(keys).length===keyList.length&&keyList.every((k,i)=>keys[k]==='sentinel '+i);
  const t=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}});t.on('pageerror',e=>errors.push(e.message));
  await t.route('**/*',r=>r.fulfill({contentType:'text/html',body:source}));
  await t.goto('http://sx-touch.test/');await t.locator('[data-page=new]').tap();
  await t.locator('[data-act=KeyZ]').tap();await t.waitForTimeout(940);
  report.tests.touchStand=(await t.locator('#sxState').innerText()).includes('站立');
  await t.locator('[data-act=KeyQ]').tap();await t.waitForTimeout(750);
  report.tests.touchDrop=(await t.locator('#sxState').innerText()).includes('静伏');
  await t.screenshot({path:'qa/sx/touch.jpg'});const book=await t.locator('[data-act=KeyM]').boundingBox();await t.touchscreen.tap(book.x+12,book.y+12);report.tests.touchPause=await t.locator('[data-page=back]').isVisible();
  let failures=Object.keys(report.tests).filter(k=>!report.tests[k]);
  fs.writeFileSync('qa/sx/start.json',JSON.stringify({sha256:crypto.createHash('sha256').update(source).digest('hex'),...report,errors,failures},null,2));
  console.log({checks:Object.keys(report.tests).length,failures,errors});console.log(report.details['clerk checks scale and returns']);
  if(failures.length||errors.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

