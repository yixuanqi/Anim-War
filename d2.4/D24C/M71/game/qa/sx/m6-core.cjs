// M6 contract. Only the test document is instrumented, never the build on disk.
const fs=require('node:fs'),crypto=require('node:crypto'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
function checkStation(){
 const cases=[]; function check(name,x,data){cases.push({name,pass:!!x,data})}
 check('M6.GSAP',typeof gsap!=='undefined'&&gsap.version==='3.15.1');
 check('M6.state',!!sx.m6);check('M6.interact',typeof m6Start==='function');
 if(cases.some(t=>!t.pass))return cases;
 const step=n=>{while(n-->0)stepSX()},key=c=>{inputSX(c);inputSX(c,false)},f=()=>key('KeyF'),ray=()=>traceSX(V(18,1.5,6.2),V(18,1.5,2.2)).id;
 let p;
 const at=(x,z,a)=>Object.assign(p,{x,z,stance:0,crouch:0,prone:0,view:a,yaw:a});
 function setup(x=18,z=5.72,a=PI,g=0,live=false){
  const d=freshSX();d.m6.gate=g;if(!live)for(let u of d.units)u.hp=0;
  beginSX(d);sxMute=true;p=d.player;at(x,z,a);dynamicSX(sx);sxRender(0);
 }
 setup();
 check('save namespace',SX_KEY.indexOf('yard1b')<0&&SX_KEY.includes('m6'));
 check('new game gate starts open',freshSX().m6.gate===1);
 check('gate blocks eye',ray()==='sliding',ray());
 check('gate blocks body',blockSX(18,4.61,2,.5)?.id==='sliding');
 check('gate F',nearActionSX()?.[0]==='gate');
 f();step(12);let half=sx.m6.gate;sxRender(.03);
 check('door interpolation',half>0&&half<1,half);
 check('symmetry',Math.abs(m6Nodes.gate_left.position.x+m6Nodes.gate_right.position.x-36)<.002);
 check('no save mid move',!saveSX());
 f();key('Escape');step(50);check('pause stops',sxPage==='pause'&&sx.m6.gate===half);
 panelSX('');step(30);check('continue finishes',!m6Job&&sx.m6.gate===1&&!ray());
 at(18,4.7,PI);f();check('cannot close on player',!m6Job&&sx.m6.gate===1);
 at(16.7,5.8,PI);f();step(11);check('closing stroke',sx.m6.gate<1&&sx.m6.gate>0);
 at(18,4.9,PI);step(1);check('player safety return',!m6Job&&sx.m6.gate===1&&!ray());
 at(16.7,5.8,PI);f();step(5);Object.assign(sx.units[1],{x:18,z:4.5,hp:28});step(1);
 check('NPC safety return',sx.m6.gate===1&&!ray());
 setup(16.7,5.8,PI,1);f();step(32);check('close restored blocker',sx.m6.gate===0&&ray()==='sliding');
 setup(16.76,3.06,0,1);f();step(32);check('close from inside',sx.m6.gate===0&&ray()==='sliding',sxTip);
 setup(18,5.72,0);f();check('back to handle',!m6Job&&!sx.m6.gate);
 setup(18,-.32,PI,1);
 check('chest blocks',!!blockSX(18,-1.74,2,.32));
 p.stance=2;p.prone=1;f();step(2);check('no floating prone opening',!m6Job&&sx.m6.meds===0&&sxTip.includes('蹲'));at(18,-.32,PI);
 check('med prompt',nearActionSX()?.[0]==='meds',nearActionSX());
 f();step(10);sxRender(.03);check('hinge',m6Nodes.meds_lid.position.distanceTo(V(18,.967,-2.331))<.003&&sx.m6.meds>0&&sx.m6.meds<1,m6Nodes.meds_lid.position.toArray());
 step(20);check('lid opens',nearActionSX()?.[0]==='medssearch',nearActionSX());
 f();step(12);sxRender(.03);check('item moved',m6Nodes.meds_goods.position.y>-.052&&!sx.bag.gauze,m6Nodes.meds_goods.position.y);
 inputSX('KeyS');step(2);inputSX('KeyS',false);check('movement cancels',!m6Job&&sx.bag.roll===1);
 at(18,-.32,PI);f();step(6);hurtSX(5,sx.units[0]);step(1);check('damage cancels',!m6Job&&!sx.bag.gauze);
 p.bleed=p.damage=0;f();step(7);key('KeyX');step(1);check('aim interrupts',!m6Job&&!sx.bag.gauze);
 key('KeyX');step(8);f();f();step(23);check('nothing before commit',!sx.bag.gauze&&sx.bag.roll===1);
 step(39);sxRender(.03);check('gauze exactly once',sx.bag.roll===2&&sx.bag.clean&&!m6Nodes.meds_goods.visible&&!goodsMeshesSX.rolls.visible);
 f();step(27);check('lid closed',sx.m6.meds===0);f();step(27);check('empty',sx.bag.roll===2&&nearActionSX()?.[0]!=='medssearch');
 at(19.58,3,0);f();step(60);check('shared pouch limit',sx.bag.roll===2);
 at(20.08,4.9,PI);f();step(60);check('outside wall',!sx.bag.road);
 at(21.5,1.25,.32);check('paper prompt',['ledger','paper'].includes(nearActionSX()?.[0]),nearActionSX());
 f();step(18);sxRender(.03);check('page lift before grant',m6Nodes.waybill.position.y>1.45&&!sx.bag.road,m6Nodes.waybill.position.toArray());
 inputSX('KeyS');step(2);inputSX('KeyS',false);check('paper cancelled',!sx.bag.road&&!m6Job);
 at(21.5,1.25,.32);f();step(62);check('copy and diary',sx.bag.road&&sx.story.filter(s=>s.includes('井台')).length===1);
 at(2.62,13.25,0);check('parts prompt',nearActionSX()?.[0]==='parts',nearActionSX());
 f();step(26);check('parts visible',sx.m6.parts===1&&nearActionSX()?.[0]==='partssearch');
 f();step(64);sxRender(0);check('shared canteen',sx.bag.water===2&&sx.bag.flask&&!goodsMeshesSX.bottle.visible&&!m6Nodes.parts_goods.visible);
 at(22,22.016,PI);f();step(8);key('KeyY');check('no second flask',sx.bag.water===1);
 check('save after completion',saveSX());const old=readSX()?.d;
 if(old){beginSX(old);sxRender(0);check('loaded',sx.bag.water===1&&sx.m6.meds===1&&sx.m6.parts===1&&!m6Nodes.parts_goods.visible)}
 setup(18,-.32,PI,1);f();step(23);f();step(4);
 Object.assign(sx.units[4],{hp:25,x:18.56,z:-.85});step(2);
 check('other user interrupts',!m6Job&&!sx.bag.gauze);
 setup(20,1.7,1.05,1);Object.assign(sx.units[4],{hp:25,x:20.1,z:2.4});f();check('ledger locked while in use',!m6Job&&!sx.bag.road);
 setup(18,-.32,PI,1);f();step(23);f();step(8);key('Space');step(1);check('combat cancels looting',!m6Job&&!sx.bag.gauze&&p.ammo===3);
 const prev=freshSX();delete prev.m6;check('old copy compatible',validSX(prev));beginSX(prev);check('upgrade keeps progress',sx.m6?.gate===1&&sx.player.hp===52);
 const bad=freshSX();bad.m6.gate=7;check('reject invalid gate',!validSX(bad));
 setup(-10.58,0,-PI/2,1);f();step(5);check('story door reserved',!m6Job&&sx.door.phase==='shut');
 at(-23.35,0,PI/2);f();step(35);check('west vault',p.x>-22&&p.vault===0);
 setup(18,-.32,PI,1);f();step(6);beginSX(freshSX());step(45);check('scene cancels',!m6Job&&sx.m6.meds===0&&sx.bag.roll===1);
 setup(18,-.32,PI,1);f();step(26);f();step(4);p.hp=0;step(1);check('dead cancels',!m6Job&&sxPage==='dead'&&!sx.bag.gauze);
 setup(-35,34,PI,0,true);
 step(840);check('NPC automatically opens and exits',sx.m6.gate===1&&sx.units[4].x<14,[sx.m6.gate,sx.units[4].x,sx.units[4].z]);
 step(11285);check('twelve sacks',sx.truck.loaded===12);check('story outcome',sx.door.phase==='bed'&&sx.door.onBoard&&sx.units[5].job==='棚下养伤'&&gapSX(sx.door,sx.units[5])<.01&&sxLog.some(e=>e.type==='patientSafe'));check('departed',sx.truck.phase==='gone');
 setup(18,5.72,PI,0,true);Object.assign(sx.units[0],{x:19,z:8.3,yaw:0});f();step(1);
 check('audible event',sxLog.some(l=>l.type==='hear'&&l.detail.what==='gate'),sxLog.filter(l=>l.type==='hear'));
 sxRender(.03);check('gpu',renderer.getContext().getError()===0);
 return cases
}
(async()=>{
 const src=fs.readFileSync(process.argv[2]||'dist/shuangxi.html','utf8');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
 const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:src.replace('/* SX QA SEAM */',()=>('window.runStation='+checkStation.toString()+';'))}));
 await page.goto('http://yard.invalid/');
 const checks=await page.evaluate(()=>window.runStation()).catch(e=>{errors.push(e.stack);return []});
 const failures=checks.filter(c=>!c.pass);
 fs.writeFileSync(process.argv[3]||'core.json',JSON.stringify({sha:crypto.createHash('sha256').update(src).digest('hex'),errors,checks,failures},null,1));
 console.log(checks.length,failures,errors);if(failures.length||errors.length||checks.length<40)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
