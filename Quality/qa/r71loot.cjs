'use strict';
// Fixed-clock, frontend inputs after creation of a chapter fixture. Never edits
// the source file, the frozen driver, the original save slots or a real browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {fileSha,sha}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const {chromium,env}=environment();
Object.assign(process.env,env);
// Keep --clerk for the R6.9 input, which now lets the second target escape.
// Default pair is two armed guards on the original line with the same inputs.
const legacy=process.argv.includes('--clerk')||['D24R68','D24R69'].includes(process.argv[2]);
const secondId=legacy?'clerk':'relief7';
const root=path.resolve(__dirname,'../..'),target=process.argv[2];
assert.ok(['D24R68','D24R69','D24R71','.m9-work/r71-sim'].includes(target));
assert.deepEqual(inputPolicy,{headless:true,input:'playwright',pointerLock:'virtual-v1'});
const source=path.join(root,target,'dist/river.html'),hash=fileSha(source);
if(target==='D24R68')assert.equal(hash,'12deae50d0765e0296acc9402266e8295b2f4d05f306afdf73d2b09edabb099e');
const id='R71-'+hash.slice(0,8)+'-loot-'+Date.now(),dir=path.join(root,'Quality/evidence',id);
const f=name=>path.join(dir,name);
function observe(secondSlot){
 // Sample each actual render after the existing animation path runs.
 const draw=drawDutySX;let trace=null;
 window.fallFrames=[];
 drawDutySX=function(d,dt){
  const returned=draw(d,dt);
  if(trace&&d===trace.world){
   const u=d.units[0],a=dutyActorsSX.get(u.id),chest=a.caseSX;
   window.fallFrames.push([trace.name,d.tick,u.hp,+a.root.visible,a.down,+!!chest?.visible]);
  }
  return returned
 };
 window.fixture=()=>{
  const d=freshSX(),p=d.player;
  Object.assign(p,{x:7.9,z:8.7,yaw:Math.PI,view:Math.PI,pitch:.11,stance:0,crouch:0,prone:0});
  if(bodyBlockedSX(p,p.x,p.z))throw Error('invalid player');
  trace={name:'guard',world:d};beginSX(d)
 };
 window.fixturePair=()=>{
  // The wounded traveller, convoy and other NPCs keep their own initial states.
  // Set two on-foot sentries facing the player. The guard starts in cooldown.
  const d=freshSX(),p=d.player;
  // Stay outside other patrols' hearing so normal safe-save checks apply.
  Object.assign(p,{x:79,z:34,yaw:Math.PI,view:Math.PI,pitch:.11,stance:0,crouch:0,prone:0});
  for(const i of [0,secondSlot]){
   Object.assign(d.units[i],{x:80.32,z:i===0?29:26,yaw:0,mode:'contact',cool:2.6,contactStart:0,
    fact:{x:p.x,z:p.z,at:0,until:16,why:'see'}});
  }
  if([p,d.units[0],d.units[secondSlot]].some(e=>blockSX(e.x,e.z,2,.5)))throw Error('invalid pair');
  trace={name:'pair',world:d};beginSX(d);
 };
 window.fixtureLegacy=kind=>{
  const d=freshSX(),p=d.player,e=d.units[0],wall=kind==='wall';
  Object.assign(p,{x:wall?-22.85:79,z:wall?2.5:34,yaw:Math.PI,view:Math.PI,pitch:.24,stance:0,crouch:0,prone:0,ammo:wall?2:4});
  Object.assign(e,{hp:0,x:wall?-21.15:79.65,z:wall?2.5:32.8});
  d.units[5].hp=0;
  if([p,e].some(a=>blockSX(a.x,a.z,2,.5)))throw Error('invalid '+kind);
  beginSX(d);
  return {distance:gapSX(p,e),separation:traceSX(targetSX(p,false),V(e.x,floorAtSX(e)+.36,e.z)).id};
 };
 window.readLootCheckpoint=()=>{const s=readSX();return s&&{slot:s.n,run:s.d.run24,tick:s.d.tick,ammo:s.d.player.ammo}};
 window.inspectLoot=(index=0)=>{
  const u=sx.units[index],a=dutyActorsSX.get(u.id),p=sx.player;
  let meshes=0,attached=false,projected=null;
  if(a.caseSX?.visible){
   a.caseSX.traverseVisible(o=>{if(o.isMesh)meshes++});
   attached=a.caseSX.parent===dutyPropsSX&&dutyPropsSX.parent===scene&&dutyPropsSX.visible;
   projected=a.caseSX.getWorldPosition(V()).project(camera).toArray()
  }
  return {tick:sx.tick,hp:u.hp,x:u.x,z:u.z,visible:a.root.visible,down:a.down,box:!!a.caseSX?.visible,looted:!!u.looted,fallenAt:u.fallenAt,
   meshes,attached,projected,
   units:[0,secondSlot,5].map(i=>{const e=sx.units[i],v=dutyActorsSX.get(e.id);return {id:e.id,hp:e.hp,visible:v.root.visible,box:!!v.caseSX?.visible,looted:!!e.looted,at:e.fallenAt}}),
   px:p.x,pz:p.z,inventory:JSON.stringify(sx.bag),danger:dangerSX(),canSave:validSX(sx),run:sx.run24,
   ammo:p.ammo,health:p.hp,page:sxPage,near:nearActionSX(),tip:sxTip,hits:sxLog.filter(e=>e.type==='pistol').map(e=>[e.tick,e.detail.hit])}
 };
}
const seam='/* SX QA SEAM */',sourceText=fs.readFileSync(source,'utf8');
assert.equal(sourceText.split(seam).length,2);
const probe=sourceText.replace(seam,()=> '('+observe.toString()+')('+(legacy?4:14)+');');
const result={id,target,secondId,hash,driver:fileSha(__filename),probe:sha(probe),tree:frozen(),inputPolicy,
 fixture:'C08-guard, normal chapter. Place standing player at (7.9,8.7), yaw pi and pitch .11. Normal enemies, untouched health.',
 checks:[],marks:{},errors:[]};
assert.equal(result.tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
fs.mkdirSync(dir);
const check=(name,ok)=>result.checks.push({name,ok:!!ok});
async function play(b){
 const ctx=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'});
 const p=await ctx.newPage(),wait=n=>p.clock.runFor(n);
 p.on('pageerror',e=>result.errors.push(e.message));
 p.setDefaultTimeout(10000);
 const url='https://animwar.invalid/river.html';
 await p.route('**/*',route=>route.request().url()===url?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:probe}):route.abort());
 await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
 await p.goto(url);await wait(128);
 const button=await p.locator('[data-page=new]').first().boundingBox();
 await p.mouse.click(button.x+button.width/2,button.y+button.height/2);await wait(240);
 const mark=async (label,snap=false)=>{
  const r=await p.evaluate(()=>inspectLoot());
  if(snap){await p.screenshot({path:f(label+'.jpg'),type:'jpeg',quality:89});r.shot=fileSha(f(label+'.jpg'))}
  result.marks[label]=r;return r
 };
 await p.evaluate(()=>fixture());await wait(304);
 await p.mouse.down({button:'right'});await wait(384);
 const start=await mark('aim',true);await p.mouse.down();await p.mouse.up();await wait(544);
 const hurt=await mark('hurt');await p.keyboard.press('Space');await wait(96);
 const hit=await mark('hit',true);await wait(544);const fallen=await mark('fallen',true);
 await wait(1600);const clear=await mark('clear',true);
 await p.mouse.up({button:'right'});
 check('two shots, guard hp 80 to 27 to 0',start.hp===80&&hurt.hp===27&&hit.hp===0&&hit.hits.length===2&&hit.hits.every(h=>h[1]==='guard'));
 check('ammo 4 to 3 to 2',start.ammo===4&&hurt.ammo===3&&hit.ammo===2);
 check('fall animates before disappearance',hit.visible&&hit.down>0&&fallen.visible&&fallen.down>hit.down&&!fallen.box);
 check('body removed after 1s',clear.hp===0&&!clear.visible);
 check('case visible after 1s',clear.box&&!clear.looted);
 check('case geometry attached and in frustum',clear.attached&&clear.meshes>0&&clear.projected.every(v=>Math.abs(v)<1));
 // Separate controlled pair. From the first trigger to reloading and pickup all
 // commands pass through browser inputs, including save by M and load by UI.
 await p.evaluate(()=>fixturePair());await wait(304);
 await p.mouse.down({button:'right'});await wait(384);
 await mark('pair-aim',true);
 for(let i=1;i<=4;i++){
  await p.keyboard.press('Space');await wait(544);await mark('pair-hit-'+i)
 }
 await p.mouse.up({button:'right'});await wait(950);
 const pair=await mark('pair-dead',true);
 check('two soldiers killed by four hits',pair.ammo===0&&pair.units.slice(0,2).every(x=>x.hp===0)&&
  pair.hits.map(h=>h[1]).join(',')===['guard','guard',secondId,secondId].join(','));
 check('two independent cases',pair.units.slice(0,2).every(x=>x.box&&!x.visible&&!x.looted));
 check('live patient unaffected',pair.units[2].hp===25&&!pair.units[2].box);
 const press=k=>p.keyboard.press(k);
 const hold=async (k,n)=>{await p.keyboard.down(k);await wait(n);await p.keyboard.up(k);await wait(64)};
 const boxes=r=>r.units.filter(u=>u.box).map(u=>u.id).join(',');
 result.columns=['scene','tick','guardHp','bodyVisible','fallWeight','caseVisible'];
 result.frames=await p.evaluate(()=>fallFrames);
 for(const [name,death] of [['guard',hit.hits.at(-1)?.[0]],['pair',pair.hits[1]?.[0]]]){
  const rows=result.frames.filter(r=>r[0]===name&&r[2]===0);
  check(name+' one visible model throughout each death frame',rows.length>60&&rows.every(r=>r[3]+r[5]===1));
  check(name+' first case precisely 30 simulation ticks after fatal shot',rows.find(r=>r[5])?.[1]===death+30&&
   rows.every(r=>r[3]===+(r[1]<death+30)&&r[5]===+(r[1]>=death+30)));
  check(name+' monotonic fall to the ground',rows.some(r=>r[4]===1)&&rows.every((r,i)=>!i||r[4]>=rows[i-1][4]));
 }
 await hold('a',472);await mark('pair-side',true);await hold('d',472);
 const restore=async (before,label)=>{
  await press('m');await wait(112);
  const checkpoint=await p.evaluate(()=>readLootCheckpoint());
  result.marks[label+'-slot']=checkpoint;
  const saved=checkpoint?.run===before.run&&checkpoint?.ammo===before.ammo&&checkpoint?.tick===before.tick;
  check(label+' saved from pause',saved);
  if(!saved){await press('m');await wait(96);return before}
  await p.reload({waitUntil:'domcontentloaded'});await wait(176);
  const b=await p.locator('[data-page=load]').first().boundingBox();
  await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await wait(144);
  const after=await mark(label,true);
  check(label+' load same run, inventory, units',before.run===after.run&&before.inventory===after.inventory&&before.ammo===after.ammo&&
    JSON.stringify(before.units)===JSON.stringify(after.units));
  return after
 };
 await press('f');await wait(80);
 const far=await mark('far');
 check('no pickup at five metres',far.ammo===0&&boxes(far)==='guard,'+secondId);
 await restore(far,'both');
 await hold('w',1400);
 const first=await mark('near-guard',true);
 check('first pickup offered',first.near?.[0]==='ammoCase');
 await press('f');await wait(176);
 const one=await mark('one',true);
 check('first pickup +1, only first box removed',one.ammo===1&&one.looted&&boxes(one)===secondId&&one.inventory===first.inventory);
 await press('f');await wait(112);
 const repeated=await mark('again');
 check('repeat F cannot duplicate',repeated.ammo===1&&boxes(repeated)===secondId);
 await restore(repeated,'single');
 await hold('w',1050);
 const second=await mark('near-'+secondId,true);
 check('second pickup offered',second.near?.[0]==='ammoCase');
 await press('f');await wait(176);
 const two=await mark('two',true);
 check('second pickup +1, both boxes gone',two.ammo===2&&boxes(two)===''&&two.units.slice(0,2).every(u=>u.looted&&!u.visible)&&two.inventory===pair.inventory);
 await restore(two,'gone');
 await press('f');await wait(240);
 const back=await mark('after-reload');
 check('no respawn or refund after reload',back.ammo===2&&boxes(back)===''&&back.units.slice(0,2).every(u=>u.looted&&!u.visible));
 // Explicit state fixtures for old records and obstruction boundaries.
 result.fullSetup=await p.evaluate(()=>fixtureLegacy('full'));await wait(176);
 const full=await mark('legacy-full',true);
 check('old dead unit without kill timestamp becomes available',full.canSave&&full.box&&!full.visible&&full.near?.[0]==='ammoCase');
 check('dead patient yields no ammunition',full.units[2].hp===0&&!full.units[2].visible&&!full.units[2].box);
 await press('f');await wait(144);
 const held=await mark('full-capacity');
 check('full pistol leaves case intact',held.ammo===4&&held.box&&!held.looted);
 await press('Space');await wait(560);await press('f');await wait(160);
 const refilled=await mark('refilled');
 check('case remains usable after spending one shot',refilled.hits.length===1&&refilled.ammo===4&&!refilled.box&&refilled.looted);
 result.wallSetup=await p.evaluate(()=>fixtureLegacy('wall'));await wait(160);
 await press('f');await wait(172);
 const blocked=await mark('blocked',true);
 check('case behind solid wall cannot be looted',result.wallSetup.distance<2.15&&result.wallSetup.separation==='wall'&&
   blocked.near?.[0]!=='ammoCase'&&blocked.box&&!blocked.looted&&blocked.ammo===2);
 await ctx.close()
}
async function main(){
 let b;
 try{b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});await play(b)}
 catch(e){result.errors.push(e.stack)}
 finally{if(b)await b.close()}
 check('source unchanged',fileSha(source)===hash);
 console.log(id,result.errors);
 fs.writeFileSync(f('checks.json'),JSON.stringify(result,null,2));
 const failures=result.checks.filter(c=>!c.ok);
 console.log(failures);
 if(failures.length||result.errors.length)process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=2});
