'use strict';
// Clocked production simulation. No desktop browser, no steering of the idle player.
const {environment}=require('../../GameChecker/core/run.cjs');
const {chromium,env}=environment();
Object.assign(process.env,env);
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const root=path.resolve(__dirname,'../..'),target=process.argv[2];
assert.ok(['D24R69','D24R71','.m9-work/r71-sim'].includes(target));
const file=path.join(root,target,'dist/river.html'),hash=fileSha(file);
assert.equal(hash,require(path.join(root,target,'build.json')).hash);
const id='R71-'+hash.slice(0,8)+'-camp-'+Date.now(),dir=path.join(root,'Quality/evidence',id);
const out={id,hash,driver:fileSha(__filename),tree:frozen(),checks:[],errors:[]};
assert.equal(out.tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const check=(name,ok)=>out.checks.push({name,ok:!!ok});
fs.mkdirSync(dir);
function probe(){
 window.roster7=()=>{
  beginSX(freshSX());
  return {ids:sx.units.map(e=>e.id),valid:validSX(sx),obstacles:solidsSX.concat(transientSX).filter(b=>b.r>-55&&b.l<16&&b.f<22&&b.k>-32&&b.b<3).map(b=>[b.id,b.l,b.r,b.f,b.k,b.t].map(x=>typeof x==='string'?x:+x.toFixed(2)))}
 };
 window.observe7=count=>{
  let record=[],steps=[],pairs={},contacts=[],blocks=[],invalid=[],badMoves=[],poses={},minGap=100;
  const all=()=>[sx.units[0],...sx.units.slice(12)];
  let last=all().map(e=>[e.x,e.z]),before='';
  for(let j=0;j<count;j++){
   const tick=sx.tick;stepSX();
   if(tick===sx.tick)break;
   const group=all();
   for(const [i,e] of group.entries()){
    const [x,z]=last[i];
    if(Math.hypot(e.x-x,e.z-z)>.18&&badMoves.length<8)badMoves.push([tick,e.id,x,z,e.x,e.z]);
    last[i]=[e.x,e.z];
    {
     const b=blockSX(e.x,e.z,1.98,.31);
     if(b&&blocks.length<8)blocks.push([tick,e.id,e.x,e.z,b.id]);
     for(const other of sx.units){
      if(e===other||!presentDutySX(other))continue;
      const g=gapSX(e,other);
      const pair=e.id+'/'+other.id;
      if(g<1.1&&(!pairs[pair]||pairs[pair][0]>g))pairs[pair]=[+g.toFixed(3),tick,+e.x.toFixed(2),+e.z.toFixed(2),+other.x.toFixed(2),+other.z.toFixed(2)];
      if(g<minGap){minGap=g;if(g<.76)contacts.push([tick,e.id,other.id,+g.toFixed(3),+e.x.toFixed(2),+e.z.toFixed(2)])}
     }
    }
    (poses[e.id]??={})[e.pose]=((poses[e.id]||{})[e.pose]||0)+1
   }
   if(!(sx.tick%30)&&!validSX(sx)&&invalid.length<6)invalid.push(sx.tick);
   const label=group.map(e=>e.job+'-'+e.pose).join('|');
   if(label!==before||j%300===0){
    before=label;
    record.push([sx.tick,sx.truck.phase,sx.door.phase,...group.map(e=>[e.job,e.pose,+e.x.toFixed(2),+e.z.toFixed(2)])]);
   }
   if(j%300===0)steps.push([sx.tick,sx.player.hp,sx.truck.loaded,sx.haul.delivered,sx.door.phase,sx.haul.bed,sx.haul.north]);
  }
  return {tick:sx.tick,hp:sx.player.hp,position:[sx.player.x,sx.player.z],valid:validSX(sx),poses,steps,record,blocks,invalid,badMoves,minGap,column:sx.column71,pairs,contacts:contacts.slice(-6),camp:sx.camp7,events:sxLog.filter(q=>['camp7','confirm','notice','shot','depart','patientSafe','yardExit'].includes(q.type)),haul:sx.haul.ledger.map(q=>[q.tick,q.what])}
 };
 window.after7=()=>{
  const bad=[],pierced=[];

  for(let i=0;i<27000&&!sxPage;i++){
   stepSX();
   if(sx.tick%30===0&&!validSX(sx)&&bad.length<6)bad.push(sx.tick);
   for(const e of sx.units.slice(12))if(band24(e.z)&&pierced.length<3)pierced.push([sx.tick,e.id]);
  }
  const saved=saveSX(),reload=readSX()?.d;
  return {bad,pierced,hp:sx.player.hp,tick:sx.tick,phase:sx.truck.phase,
   truck:sx.truck,ledger:sx.haul.ledger.slice(-4),door:sx.door.phase,loaded:sx.haul.delivered,north:sx.haul.north,oak:sx.units[3].role,
   bridge:sx.river.phase,saved,same:!!reload&&JSON.stringify(sx.units)===JSON.stringify(reload.units)}
 };
 window.orders7=()=>{
  const gone=(d,i)=>{d.units[i].hp=0;d.units[i].fallenAt=d.tick};
  let d=freshSX();gone(d,15);beginSX(d);
  for(let i=0;i<630;i++)stepSX();
  const relay={...d.column71,valid:validSX(d),moved:d.units[16].x<-22};
  d=freshSX();gone(d,0);gone(d,14);beginSX(d);
  let seen=false;
  for(let i=0;i<1700;i++){
   stepSX();
   const e=d.units[16];
   if(e.job==='代守院门'&&Math.hypot(e.x-8.25,e.z-3)<.3)seen=true;
  }
  const split={...d.column71,seen,valid:validSX(d),at:d.units[16].job};
  const clipped=JSON.parse(JSON.stringify(d));clipped.column71.arrived=d.tick+1;
  const broken=!validSX(clipped);
  // Sighting is reported from a witness, never from a free camera.
  d=freshSX();Object.assign(d.player,{x:-12.15,z:15.6,view:PI,yaw:PI,pitch:.03,stance:0,prone:0});
  beginSX(d);stepSX();sxFocus=true;sxRender(.016);
  const identified=identify71(sx.player);
  sxFocus=false;const noLabel=!identify71(sx.player);
  const h=d.units[12];Object.assign(h,{x:-16,z:1});
  Object.assign(d.player,{x:-16,z:8.5,view:PI,pitch:0});sxFocus=true;
  const concealed=!identify71(d.player).includes('炊事兵');
  return {relay,split,broken,identified,noLabel,concealed}
 };
 window.edge7=()=>{
  // Compare identical simulation after a JSON round-trip, then interrupt the cook.
  beginSX(freshSX());
  for(let i=0;i<85;i++)stepSX();
  const raw=JSON.stringify(sx);
  const next=()=>{for(let i=0;i<900;i++)stepSX();return JSON.stringify([sx.units,sx.camp7,sx.truck,sx.door,sx.seed])};
  const a=next();beginSX(JSON.parse(raw));const same=a===next();
  const corrupt=JSON.parse(raw);corrupt.units.pop();
  const rejected=!validSX(corrupt);
  const unstable=JSON.parse(raw);unstable.camp7.meals=-1;
  const badFood=!validSX(unstable);
  const cut=JSON.parse(raw);cut.units[12].hp=0;cut.units[12].fallenAt=cut.tick;
  beginSX(cut);for(let i=0;i<2600;i++)stepSX();
  const noCook=[sx.camp7.meals,sx.camp7.served,sx.camp7.shifts];
  const alarm=JSON.parse(raw);
  beginSX(alarm);
  const cook=sx.units[12];
  const prior=cook.pose;
  factSX(cook,{x:cook.x+1,z:cook.z+2},'hear',5);
  for(let i=0;i<48;i++)stepSX();
  const interrupted=cook.pose==='idle'&&cook.mode!=='duty';
  for(let i=0;i<350;i++)stepSX();
  return {same,rejected,badFood,noCook,prior,interrupted,resumed:cook.mode==='duty',valid:validSX(sx)}
 }
}
async function run(){
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await b.newContext({viewport:{width:960,height:560},serviceWorkers:'block'}),p=await ctx.newPage();
  p.on('pageerror',e=>out.errors.push(e.message));
  const text=fs.readFileSync(file,'utf8'),marker='/* SX QA SEAM */';assert.equal(text.split(marker).length,2);
  const url='https://animwar.invalid/river.html';
  await p.route('**/*',route=>route.request().url()===url?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:text.replace(marker,()=> '('+probe.toString()+')();')}):route.abort());
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await p.goto(url);await p.clock.runFor(160);
  out.first=await p.evaluate(()=>roster7());console.log(id);
  check('roster, medic, cook and relief',out.first.valid&&out.first.ids.slice(12).join()==='cook7,medic7,relief7,officer7,corporal7,scout7');
  out.world=await p.evaluate(()=>observe7(18000));
  const w=out.world,c=w.camp;
  const q=w.column;
  check('officer leads a physical march to three positions after the battle starts',q?.phase==='front'&&q.departed===15300&&q.arrived>q.departed&&q.arrived<16500&&w.record.at(-1).slice(-3).every(a=>a[3]<-25&&a[2]<-32));
  check('10 simulation minutes, no player intervention',w.tick===18000&&w.hp===52&&w.position[0]===6.42&&!w.events.some(x=>['confirm','notice','shot'].includes(x.type)));
  check('camp staff never walk inside a solid',!w.blocks.length&&!w.badMoves.length);
  check('camp staff keep room for co-workers',w.minGap>=.76);
  check('valid world every second',w.valid&&!w.invalid.length);
  check('patient gets care, is moved and freight departs',c?.visits>=1&&w.events.some(x=>x.type==='patientSafe')&&w.events.some(x=>x.type==='depart'));
  check('both guards perform duty and eat in turn',c?.shifts>=2&&c.served>=2&&w.poses.guard.eat7>60&&w.poses.relief7.eat7>60);
  check('meal requires food, break includes rest and social activity',c?.cooked===c?.meals+c?.served&&w.poses.cook7?.stir7>120&&w.poses.guard?.rest7>60&&w.poses.cook7?.dice7>30&&c.games>=1);
  if(c){
   out.long=await p.evaluate(()=>after7());
   const l=out.long;console.log('long',l);
   check('25 minutes, truck returns with grain handed over and casualties evacuated',l.tick===45000&&l.hp===52&&l.loaded===12&&l.phase==='gone'&&l.north==='away'&&l.door==='aboard'&&l.oak==='guard');
   check('broken span, no land soldier walking on water, no invalid save or lost state',l.bridge==='broken'&&!l.bad.length&&!l.pierced.length&&l.saved&&l.same);
   out.orders=await p.evaluate(()=>orders7());const o=out.orders;console.log('orders',o);
   check('leadership passes on loss of officer',o.relay.valid&&o.relay.lead==='corporal7'&&o.relay.moved);
   check('two sentries lost, reserve detaches an actual replacement',o.split.valid&&o.split.seen&&o.split.detached==='corporal7'&&o.broken);
   check('identification requires focus and line of sight',o.identified.includes('炊事兵')&&o.noLabel&&o.concealed);
   out.edge=await p.evaluate(()=>edge7());
   const z=out.edge;
   check('identical continuation, rejects truncated roster and negative meals',z.same&&z.rejected&&z.badFood);
   check('absent cook stops meals but does not hold the watch',z.noCook[0]===0&&z.noCook[1]===0&&z.noCook[2]>0);
   check('alert interrupts work and worker recovers',z.interrupted&&z.resumed&&z.valid)
  }
  console.log('counters',c,'haul',w.haul.slice(-3),'conflicts',w.pairs,'command',w.column,'edges',out.edge);
  await ctx.close()
 }finally{await b.close()}
}
run().catch(e=>out.errors.push(e.stack)).finally(()=>{
 check('delivery unchanged',hash===fileSha(file));const fail=out.checks.filter(x=>!x.ok);
 console.log(id,fail,out.errors);fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(out,null,2));
 if(fail.length||out.errors.length)process.exitCode=1
})
