// Cross-build fixtures. State is set only on isolated test pages. Real route tests live in qa/sx.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core'),fs=require('fs'),crypto=require('crypto');
function run(b,copy){
 const results=[],check=(name,ok,detail)=>results.push({name,ok:!!ok,detail});
 const start=freshSX();beginSX(start);sxMute=true;
 const key=k=>{inputSX(k);inputSX(k,false)},f=()=>key('KeyF'),step=n=>{while(n-->0)stepSX()};
 const at=(x,z,a=PI)=>Object.assign(sx.player,{x,z,stance:0,crouch:0,prone:0,view:a,yaw:a});
 const walk=n=>{inputSX('KeyW');step(n);inputSX('KeyW',false)};
 if(!b){
  check('A opening',!traceSX(V(18,1.5,6.2),V(18,1.5,2.2)).id&&!blockSX(18,4.61,2,.5));
  check('A no chests',!blockSX(18,-1.74,2,.32)&&!blockSX(2.62,14.8,2,.32)&&!sx.m6);
  step(150);check('A real save',saveSX()&&readSX()?.d.tick===150);
  return {results,key:SX_KEY,data:readSX().d}
 }
 const prev=JSON.stringify(copy.data);
 check('A original is still present',window.localStorage.getItem(copy.key+'.'+window.localStorage.getItem(copy.key))===prev&&SX_KEY!==copy.key);
 window.localStorage.setItem(SX_KEY+'.0',prev);window.localStorage.setItem(SX_KEY,'0');
 const d=readSX()?.d;
 check('B read unmodified A slot',d&&JSON.stringify(d)===prev);beginSX(d);
 check('migration defaults and continuity',sx.m6.gate===1&&sx.tick===150&&sx.seed===copy.data.seed&&JSON.stringify(sx.bag)===JSON.stringify(copy.data.bag)&&JSON.stringify(sx.units)===JSON.stringify(copy.data.units));
 step(5);check('write B leaves A untouched',saveSX()&&window.localStorage.getItem(copy.key+'.'+window.localStorage.getItem(copy.key))===prev);
 for(const stance of [0,1,2]){
  const test=freshSX();test.m6.gate=0;for(const u of test.units)u.hp=0;
  beginSX(test);at(18,6.42);Object.assign(sx.player,{stance,crouch:+(stance===1),prone:+(stance===2)});
  dynamicSX(sx);walk(85);
  check('gate solid stance '+stance,sx.player.z>4.96&&sx.player.z<6.41,sx.player.z);
  at(18,.6);Object.assign(sx.player,{stance,crouch:+(stance===1),prone:+(stance===2)});walk(85);
  check('chest solid stance '+stance,sx.player.z> -1.25&&sx.player.z<.59,sx.player.z)
 }
 const t=freshSX();for(const u of t.units)u.hp=0;beginSX(t);dynamicSX(sx);
 at(18,-.32);f();step(30);f();step(64);
 check('med taken',sx.bag.gauze&&sx.bag.roll===2);
 const r=routeSX(sx.player,21.5,1.25);check('path to desk',r&&r.length>1&&Math.hypot(r[0][0]-21.5,r[0][1]-1.25)<.38,r);
 at(21.5,1.25,.32);f();step(62);
 at(2.62,13.25,0);f();step(30);f();step(62);
 check('all claims before departure',sx.bag.road&&sx.bag.flask&&sx.bag.gauze&&sx.bag.water===2);
 at(-30,-14);f();
 const bag=readSX()?.d.bag;check('extraction and save',sxPage==='end'&&bag?.flask&&bag.road&&bag.gauze&&bag.roll===2&&bag.water===2,bag);
 return {results,key:SX_KEY}
}
(async()=>{
 const c=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
 const p=await c.newPage({viewport:{width:960,height:540}}),results=[],sha={},errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 let source,prev;
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:source.replace('/* SX QA SEAM */',()=>('window.sample='+run.toString()+';'))}));
 for(const side of ['A','B']){
  source=fs.readFileSync('dist/Anim-War-M6-'+side+'.html','utf8');sha[side]=crypto.createHash('sha256').update(source).digest('hex');
  await p.goto('http://fixture.invalid/'+side);
  prev=await p.evaluate(([side,prev])=>window.sample(side==='B',prev),[side,prev]);
  results.push(...prev.results)
 }
 const fails=results.filter(x=>!x.ok);
 fs.writeFileSync(process.argv[2]||'evidence/parity.json',JSON.stringify({sha,results,fails,errors},null,1));
 console.log(results.length,fails,errors);if(fails.length||errors.length)process.exitCode=1;
 }finally{await c.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
