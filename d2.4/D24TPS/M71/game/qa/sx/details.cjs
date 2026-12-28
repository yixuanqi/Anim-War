// Y1b post-observation checks. Fixed test arrangements, separate from the blind input logs.
const fs=require('fs'),crypto=require('crypto');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const src=fs.readFileSync('dist/shuangxi.html','utf8');
function verify(){
 const checks=[];
 function reset(x,z){
  sx=freshSX();sxPage='';sxKeys.clear();sxLog.length=0;sxFocus=sxMouse=sxAim=sxHold=false;
  sxTipTime=sxWait=0;sxMute=true;sxStamp=0;sxAxis=[0,0];
  dynamicSX(sx);return Object.assign(sx.player,{x,z})
 }
 const check=(key,ok,data)=>checks.push({key,ok:!!ok,data});
 const act=k=>{inputSX(k);inputSX(k,false)};
 let p=reset(10.78,18.15);
 p.energy=42;act('KeyF');sxRender(.1);
 check('falling fruit: restores once and pile disappears',sx.bag.apples&&!looseApplesSX.visible&&p.energy===58&&!sx.bag.ate);
 act('KeyF');check('second interaction gives nothing',p.energy===58&&!nearActionSX());
 check('save carries fruit state',saveSX()&&readSX().d.bag.apples);
 p=reset(-21.5,6.95);act('KeyF');sxRender(.2);
 check('south opening shows alternative, no reach through wall',!sx.bag.coat&&$('#sxCmd').textContent.includes('矮窗')&&$('#sxTip').textContent!==$('#sxCmd').textContent);
 p=reset(21.06,4.86);act('KeyF');sxRender(.2);
 check('desk from outside',!sx.bag.road&&!sx.bag.gauze&&$('#sxCmd').textContent.includes('门'));
 p=reset(19.58,3);act('KeyF');check('pouch by entrance',sx.bag.gauze&&!sx.bag.road);Object.assign(p,{x:19.68,z:1.78,yaw:1.15,view:1.15});act('KeyF');for(let i=0;i<54;i++)stepSX();check('ledger accessible on approach',sx.bag.road);
 p=reset(4.53,27.8);p.view=p.yaw=Math.atan2(-5.53,-26.8);p.pitch=.09;
 act('KeyE');check('focus keeps weapon holstered',sxFocus&&!p.armed);
 act('KeyT');for(let i=0;i<2701&&sxWait;i++)stepSX();
 const heard=sxLog.find(e=>['witness','overheard'].includes(e.type));
 check('T returns control for evidence',!sxWait&&heard&&sx.tick<2700&&p.hp===52,heard);
 const saved=sx.tick;
 check('can save after observation',saveSX());
 const data=readSX().d;check('evidence persists',JSON.stringify(data.seenWork)===JSON.stringify(sx.seenWork)&&data.tick===saved);
 act('KeyX');check('focus releases when aiming',!sxFocus&&p.armed);
 p=reset(-34,30);act('KeyT');for(let i=0;i<2700;i++)stepSX();
 check('no unseen clue at a distant hideout',!sx.story.length&&!Object.keys(sx.seenWork||{}).length&&!sxWait);
 p=reset(3,30);p.bleed=1;act('KeyT');check('explain bleeding',!sxWait&&sxTip.includes('渗血'));
 p.bleed=0;const g=sx.units[0];factSX(g,p,'report',8);act('KeyT');sxRender(.2);
 check('explain active search without identifying unseen target',!sxWait&&sxTip.includes('还在找')&&$('#sxSense').textContent.includes('搜索'));
 g.mode='contact';g.heat=1;act('KeyT');sxRender(.2);
 check('distinguish direct sight',!sxWait&&sxTip.includes('视线')&&$('#sxSense').textContent.includes('切断'));
 check('specific muzzle feedback',['wall','sill','table','truck'].map(blockedMuzzleSX).every(s=>s.includes('枪口受阻'))&&blockedMuzzleSX('sill').includes('窗台'));
 p=reset(-5,5.9);
 check('read tag before offering',!canSpareSX());
 act('KeyF');check('can offer one bandage',canSpareSX()&&sx.bag.readTag);
 giveRollSX();giveRollSX();check('real cost, no magic healing',sx.bag.roll===0&&sx.bag.spared&&sx.units[5].hp===25&&sxLog.filter(x=>x.type==='leftRoll').length===1);
 p=reset(21.65,7.06);Object.assign(p,{stance:0,prone:0,view:Math.PI+.375,yaw:Math.PI+.375});
 sxRender(.3);const a=V(p.x,heightSX(p.x,p.z)+1.89,p.z),c=camera.position;
 check('orchard spring arm no intervening trunk',!traceSX(a,c,.1).id&&c.distanceTo(a)<4.9&&c.distanceTo(a)>.1,[...c.toArray(),c.distanceTo(a)]);
 sxPage='start';return checks
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:760,height:480}}),errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:src.replace('/* SX QA SEAM */',()=>('window.verifyDetails='+verify.toString()+';'))}));
  await p.goto('http://yard-test.test/');
  const checks=await p.evaluate(()=>window.verifyDetails());
  const failures=checks.filter(t=>!t.ok);
  fs.writeFileSync('qa/sx/details.json',JSON.stringify({sha:crypto.createHash('sha256').update(src).digest('hex'),errors,checks,failures},null,1));
  console.log(checks.length,failures,errors);if(failures.length||errors.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})