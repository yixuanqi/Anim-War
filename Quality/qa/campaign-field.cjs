'use strict';
// Verify fresh real routes with virtual inputs. Never write a checkpoint or
// change a player transform from the driver. A generated report is optional.
const assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const path=require('node:path');
const {open,candidate,advance,click,launch,fileSha,batch,put}=require('../../GameChecker/campaign/input.cjs');
const {cross,routes,read,campaignSlot}=require('./campaign.cjs');

const report={driver:fileSha(__filename),
  inputs:['./campaign.cjs','../../GameChecker/campaign/input.cjs','../../GameChecker/campaign/field.mjs']
    .map(name=>fileSha(require.resolve(name))),ok:false,routes:[],errors:[]};
const plans=[
  {by:'timber',exit:'alley',action:'carry',watch:true,echo:true},
  {by:'ford',exit:'post',action:'trace',watch:true,study:true},
  {by:'ford',exit:'alley',action:'trace',study:true},
  {by:'timber',exit:'post',action:'carry'}
];
// Independent eastern route, no edits to the player, encounter roster or clock.
// The delayed case uses the game's T wait 27 times at a sheltered north-bank stop.
const east=late=>({by:'stone',tick:late?78032:4830,approach:[],
  steps:['c',['ArrowRight',70],['',920],['s',4070],['d',33650],['w',11700],['d',5200],
    ['w',27600],'z',['',1200],['w',40700],'c',['',800],['a',35100],
    ...(late?['z',['',900],...Array.from({length:27},()=>['t',['',3940]]).flat()]:[]),'f']});
const inspect=p=>p.evaluate(()=>window.fieldRead?.()??null);
const brief=f=>f?{chapter:f.chapter,x:f.x,z:f.z,yaw:f.yaw,point:f.point,
  film:f.film,paused:f.paused,objective:f.objective,tick:f.tick,carrying:f.carrying,d:f.d}:null;
let out,checks,validateField,unpackField;

async function play(p,plan,row,file,practice) {
  const {exit,action}=plan, mode=practice?'fixture':'play';
  const {openStore,prefix:namespace,checkOther}=await campaignSlot(p);
  row.namespace=namespace;
  if(['animwar.p5.','animwar.p55.'].includes(namespace))row.startInputMs=await p.evaluate(()=>Date.now());
  const prefix=namespace+mode+'.field.';
  const depth=namespace==='animwar.p55.',five=depth||namespace==='animwar.p5.';
  if(plan.depth)assert(depth,'--depth requires P5.5');
  if(five && plan.echo)plan={...plan,study:true};
  const resumeId=practice?'#resume-hike':'#resume-play';
  const route=plan.by==='stone'?east(plan.late):routes.find(r=>r.by===plan.by);
  const phase=(...label)=>{report.phase=[exit,action,...label]};
  const started=Date.now();
  async function shot(label) {
    const name=exit+'-'+action+'-'+label+'.jpg';
    const bytes=await p.screenshot({type:'jpeg',quality:85});
    if(out)row.screens.push({file:name,hash:put(out,name,bytes)});
    return bytes;
  }
  async function load() {
    await checkOther();
    const raw=await read(p,prefix);
    const store=openStore({getItem:k=>raw[k]??null,setItem(){assert.fail('write from driver')}},
      {mode,slot:'field',validate:five?require('../../GameChecker/campaign/five.cjs').record:validateField});
    const state=store.load();
    assert.ok(state&&!store.recovered,'expected current committed field record');
    return unpackField(state);
  }
  async function active() {
    const f=await inspect(p);
    assert.ok(f&&f.chapter&&typeof f.objective==='string','no active field snapshot');
    assert.ok([f.x,f.z,f.yaw,f.tick].every(Number.isFinite),'nonfinite field');
    return f;
  }
  async function settle() {
    // Let Web Locks commit off the synthetic clock. Animated transitions are
    // handled by the driver, never skipped by writing simulation variables.
    for(let i=0;i<75;i++){
      const f=await inspect(p);
      if(f?.film||f&&!f.paused||await p.locator('#ask[open]').isVisible())return f;
      if(!f&&await p.locator('#content h2').isVisible())return null;
      await advance(p,50);
    }
    throw Error('field never became interactive');
  }
  const history=[];
  phase('fresh');
  assert.deepEqual(await read(p,'animwar.'),{});
  let before;
  if(practice) await click(p,'#hike');
  else{
    const intro=five&&plan.watch?{id:'intro',skipped:false}:null;
    const river=await cross(p,route,true,report,intro);
    if(intro)row.films.push(intro);
    before=river.state;
    phase('physical handoff');
    await click(p,'#handoff',river.dom);
  }
  await p.locator('#field canvas').first().waitFor({state:'visible'});
  await advance(p,100);
  await settle();
  const start=await active();
  const origin=start.s.origin;
  if(!practice){
    assert.equal(origin.runId,before.run24);
    assert.equal(origin.tick,before.tick);
    assert.equal(origin.hero.energy,before.player.energy);
    assert.equal(origin.bag.water,before.bag.water);
    assert.equal(origin.journey.at(-1).by,plan.by);
  }
  assert.equal(origin.mode,mode);
  if(plan.late) {
    assert.equal(origin.bridge,'broken');
    assert.equal(start.s.world.aid,'relay');
  }
  assert.equal(start.entry,'fork');
  assert.ok(Math.hypot(start.x,start.z-22)<.45,'fork start');
  checks.checkField(start.s,origin,history);
  row.riverTicks=practice?0:origin.tick;
  if(out)await shot('fork');

  async function hold(key,ms) {
    await p.keyboard.down(key);
    try {await advance(p,ms)}
    finally{await p.keyboard.up(key)}
  }
  async function go(x,z) {
    phase('walk',x,z);
    for(let n=0;n<32;n++){
      const f=await active();
      assert.ok(!f.film&&!f.paused,'paused while walking');
      const dx=x-f.x,dz=z-f.z;
      if(Math.hypot(dx,dz)<.29) return f;
      const across=Math.abs(dx)>Math.abs(dz);
      const key=across?dx>0?'d':'a':dz>0?'s':'w';
      const distance=Math.abs(across?dx:dz);
      const speed=f.carrying?1.6:f.low?1.48:3;
      const ms=Math.max(50,Math.min(3300,Math.round(distance*1000/speed)));
      phase('walk',x,z,key,ms,n);
      await hold(key,ms);
      const next=await active();
      assert.ok(Math.hypot(f.x-next.x,f.z-next.z)<=(ms*.0035+.5),'walk teleported');
      if(Math.hypot(f.x-next.x,f.z-next.z)<.04)await advance(p,300);
    }
    throw Error('blocked en route to '+[x,z].join(','));
  }
  async function cut(id) {
    const before=await active();
    // Compare the same camera in the moving portion, excluding the letterbox,
    // subtitles and controls. The letter intentionally holds for its first .93 s.
    const [from,to]=({fold:[100,1700],readRoster:[100,700],post:[100,2000],
      ticket:[4100,5100],lift:[100,2000],relay:[100,2000]})[id]??[100,1000];
    const crop=()=>p.screenshot({type:'png',clip:{x:65,y:90,width:710,height:300}});
    await advance(p,from);
    const first=await shot(id+'-a');
    const center=await crop();
    await advance(p,to-from);
    const middle=await active();
    assert.equal(middle.tick,before.tick,'clock moved in shot '+id);
    assert.equal(middle.film,true,'film ended too early '+id);
    const second=await shot(id+'-b');
    assert.ok(!second.equals(first)&&!center.equals(await crop()),'no visible motion '+id);
    const record={id,ms:to,from,to,skipped:!plan.watch};
    row.films.push(record);
    if(!plan.watch)await click(p,'#cutSkip');
    else{
      while((await inspect(p))?.film&&record.ms<22000) {
        await advance(p,100);
        record.ms+=100;
        if(out && (id==='lift'||id==='relay') && [4300,7400].includes(record.ms))
          await shot(id+'-'+record.ms);
      }
    }
    await advance(p,100);
    const f=await settle();
    assert.ok(!f?.film,'film did not close '+id);
    if(f&&f.chapter===before.chapter) {
      assert.ok(Math.abs(before.yaw-f.yaw)<1e-5,'yaw changed after film');
      assert.ok(Math.hypot(before.x-f.x,before.z-f.z)<.1,'drift after film');
    }
  }
  async function interact(id,{confirm=false,commit=false,cancel=false}={}) {
    phase('interact',id);
    const b=await active();
    assert.equal(b.point,id,'wrong interaction');
    await p.keyboard.press('f');
    if(confirm) {
      await p.locator('#ask[open]').waitFor({state:'visible'});
      if(cancel){
        await click(p,'#ask button[value=cancel]');
        await advance(p,100);
        await settle();
        const f=await active();
        assert.equal(f.point,id,'lost interaction on cancel');
        assert.deepEqual(f.s,b.s,'cancelled choice committed');
        assert.deepEqual(f.d,b.d,'cancel changed quest');
        await p.keyboard.press('f');
      }
      await click(p,'#ask button[value=yes]');
    }
    await advance(p,100);
    let f=await settle();
    if(f?.film){
      phase('cut',id);
      await cut(id);
      f=await inspect(p);
    }
    if(commit)history.push(id);
    const {s}=await load();
    checks.checkField(s,origin,history);
    if(f)assert.deepEqual(f.s,s,'live and persisted state disagree after '+id);
    row.inputs.push({id,x:b.x,z:b.z,tick:b.tick,chapter:s.chapter,entry:s.entry});
    if(f)await advance(p,70);
    return f;
  }

  async function checkpoint(label) {
    phase('reload',label);
    const before=await active();
    await click(p,'#fieldMenu');
    await p.locator(resumeId).waitFor({state:'visible'});
    const saved=await load();
    assert.deepEqual(saved.s,before.s);
    assert.ok(saved.local,'missing map checkpoint');
    if(plan.state){
      assert.equal(saved.local.low,before.low,'low persisted');
      assert.equal(saved.local.muted,before.muted,'muted persisted');
    }
    await p.reload();
    await click(p,resumeId);
    await p.locator('#field canvas').first().waitFor({state:'visible'});
    await advance(p,100);
    await settle();
    const after=await active();
    checks.checkCheckpoint(before,after);
    if(plan.state){
      assert.equal(after.low,before.low,'low restored');
      assert.equal(after.muted,before.muted,'mute restored');
      assert.match(await p.locator('#mute').innerText(),/关/);
    }
    row.checkpoints.push({label,tick:before.tick,x:before.x,z:before.z,carrying:before.carrying});
    row.resumed=true;
  }

  if(plan.depth){
    const wire=action==='carry';
    await go(0,16);await go(wire?-4.95:4.95,16);
    await interact(wire?'pickWire':'pickCoat',{confirm:true,commit:true,cancel:true});
    const equipped=await active();
    assert(!equipped.points.some(a=>a.id===(wire?'pickCoat':'pickWire')));
    await checkpoint('tool');
    await go(0,16);await go(0,22);
  }
  if(plan.study) {
    await go(-10,22);await go(-10,9);
    await interact('fold',{commit:true});
    await go(-10,-5);await go(0,-5);
    await interact('readRoster',{commit:true});
    if(out)await shot('roster');
    if(exit==='alley')await go(-10,-5);
    else await go(12,-5);
  } else {
    if(exit==='alley'){
      phase('test closed front door');
      await hold('w',4900);
      const door=await active();
      assert.ok(door.z>=9.45&&door.z<11.6,'closed door ignored or early invisible wall');
      if(out)await shot('closed-door');
      await go(0,22);
    }
    await go(exit==='alley'?-10:12,22);
  }
  await go(...(exit==='alley'?[-10,-17]:[12,-8]));
  if(plan.state) {
    phase('crouch and mute');
    await click(p,'#mute');await p.keyboard.press('c');
    await advance(p,200);
    const before=await active();
    assert.equal(before.low,true,'crouch');
    assert.equal(before.muted,true,'mute');
    await checkpoint('crouched and muted');
  }
  await interact(exit,{confirm:true,commit:true,cancel:true});
  const landing=await active();
  checks.checkLanding(landing,exit);
  if(plan.state){
    assert.equal(landing.low,true,'lost crouch at chapter boundary');
    assert.equal(landing.muted,true,'lost mute at chapter boundary');
    row.crouchAndMute=true;
  }
  row.entry=landing.entry;
  row.chapter1Tick=landing.s.world.tick;
  if(out)await shot('arrival');
  await checkpoint('arrival');

  if(plan.depth){
    await go(0,16);
    if(action==='trace'){
      await go(0,10.55);await go(-1,10.55);
      await interact('catchRain',{commit:true});
      await go(0,10.55);
    }
    if(action==='carry'||exit==='post'){
      const wire=action==='carry';
      const water=(await active()).inventory.water;
      await go(0,wire?6.73:5.22);
      await interact(wire?'cutHatch':'helpHatch',{confirm:wire,commit:true,cancel:wire});
      assert.equal((await active()).inventory.water,water,'double refill');
      await checkpoint('side-door');
      await go(0,6);await go(-3,6);
      if(wire){await go(-6,6);await go(-6,6.5)}
      else{await go(6,6)}
    }else{await go(.35,10.55);await go(.35,16)}
  }
  if(action==='carry'){
    if(!plan.depth){await go(-6,16);await go(-6,10.25)}
    await interact('rack');
    if(plan.late){
      assert.equal((await active()).points.some(a=>a.id==='lift'),false,'late arrival spawned patient');
      await go(-6,-10);
      assert.ok((await interact('relay')).carrying,'no relay handoff');
    }else{
      await go(-6,4.5);
      if(plan.echo) {
        // The opened frame continues to occupy the side of the shed. Walk
        // around the north tip, then approach the wheel from the channel.
        await go(-7.4,4.5);await go(-7.4,3.2);
        await go(-9.2,3.2);await go(-9.2,4.5);await go(-10,4.5);
        await interact('wheel');
        assert.ok(!(await active()).s.known.includes('echo'),'echo heard before full sequence');
        await advance(p,3500);
        await interact('echo',{commit:true});
        await go(-9.2,4.5);await go(-9.2,3.2);
        await go(-7.4,3.2);await go(-7.4,4.5);await go(-6,4.5);
      }
      const lifted=await interact('lift');
      assert.ok(lifted.carrying,'empty hands');
      if(plan.state){
        const f=await active();
        assert.equal(f.low,false,'crouching with litter');
        assert.equal(f.muted,true,'lift reset audio');
        row.standsToLift=true;
      }
      await go(-6,-10);
    }
    const f=await interact('rest');
    assert.ok(!f.carrying,'litter not set down');
    if(out)await shot('rest');
    await checkpoint('rest');
    await go(-2,-10);await go(-2,-18.5);await interact('latch');
    // Approach the handles from behind the bed, even when wounds shorten the last step.
    if(depth){await go(-2,-9.45);await go(-6,-9.45);await go(-6,-10)}
    else{await go(-2,-10);await go(-6,-10)}
    assert.ok((await interact('relay')).carrying,'litter not recovered');
    await go(-6,-23);
    await checkpoint('in transit');
    await go(-6,-36);
  }else{
    if(!plan.depth||exit!=='post')await go(6,16);
    await go(6,-6);await interact('ruts');
    await go(6,-26);await interact('ticket');
    await go(6,-36);
  }
  if(out)await shot('kiln');
  await interact(action,{confirm:true,commit:true,cancel:true});
  phase('read c3');
  if(five) {
    row.chapter2Entry=(await active()).entry;
    row.chapter2End=(await load()).s.world.tick;
    await require('../../GameChecker/campaign/five.cjs').walk({
      p,go,hold,active,history,shot,phase,checkpoint,load,row,origin,plan,checks,batch:out,settle,read,prefix,resumeId,report
    });
    assert.deepEqual(await read(p,namespace+mode+'.main.'),{});
    assert.deepEqual(await read(p,namespace+(practice?'play':'fixture')+'.'),{});
    assert.deepEqual(await read(p,'animwar.shuangxi.'),{});
    row.history=history;row.wallMs=Date.now()-started;
    assert.equal(fileSha(file),report.candidate);
    return;
  }
  await p.locator('#content h2').waitFor({state:'visible'});
  const {s:final}=await load();
  const endTick=checks.checkField(final,origin,history);
  assert.equal(final.chapter,'c3');
  assert.equal(await inspect(p),null);
  assert.deepEqual(await read(p,namespace+mode+'.main.'),{});
  assert.deepEqual(await read(p,namespace+(practice?'play':'fixture')+'.'),{});
  assert.deepEqual(await read(p,'animwar.shuangxi.'),{});
  assert.ok(row.films.some(a=>a.id===(action==='carry'?(plan.late?'relay':'lift'):'ticket')),'missing chapter 2 cutscene');
  if(plan.study)assert.ok(row.films.some(a=>a.id==='readRoster'),'missing chapter 1 cutscene');
  row.history=history;
  row.worldTick=endTick;
  row.chapter1Seconds=(row.chapter1Tick-origin.tick+(plan.late?east(false).tick:row.riverTicks))/30;
  row.chapter2Seconds=(endTick-row.chapter1Tick)/30;
  row.seconds=row.chapter1Seconds+row.chapter2Seconds;
  if(plan.late)row.acceleratedWait={count:27,secondsPerInput:3.94,excludedFromTiming:true};
  row.wallMs=Date.now()-started;
  row.outcome=final.people;
  row.endingEntry=final.entry;
  if(out)await shot('handover');
  assert.equal(fileSha(file),report.candidate);
}

async function main(){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{
    depth:{type:'boolean'},full:{type:'boolean'},skip:{type:'boolean'},route:{type:'string'},report:{type:'boolean'},hike:{type:'boolean'},east:{type:'boolean'},late:{type:'boolean'},state:{type:'boolean'}
  }});
  const file=candidate(positionals[0]);
  report.candidate=fileSha(file);
  report.inputs.push(fileSha(require.resolve('../../GameChecker/campaign/five.cjs')));
  assert(!(values.full&&values.skip),'use either --full or --skip');
  report.practice=!!values.hike;
  assert.ok(!values.state||!(values.route||values.east||values.late),'state uses a dedicated route');
  if(values.east||values.late){
    assert.ok(!values.route&&!values.hike&&!(values.east&&values.late),'use one crossing at a time');
  }
  if(values.depth){
    assert(!(values.east||values.late||values.state),'use --depth separately');
    for(const entry of plans)entry.depth=true;
  }
  if(values.route)assert.ok(plans.some(x=>x.exit+'-'+x.action===values.route),'unknown route');
  if(values.report)out=report.output=batch('field');
  checks=await import('../../GameChecker/campaign/field.mjs');
  ({validateField,unpackField}=await import('../../Campaign/core/field.mjs'));
  const browser=await launch();
  report.browser=browser.version();
  try{
    const selected=values.state?[{by:'timber',exit:'post',action:'carry',state:true}]
      :values.late?[{by:'stone',exit:'post',action:'carry',late:true}]
      :values.east?[{by:'stone',exit:'post',action:'trace'}]:plans;
    for(const plan of selected) {
      if(values.route&&values.route!==plan.exit+'-'+plan.action)continue;
      const ctx=await browser.newContext({viewport:{width:840,height:520},serviceWorkers:'block'});
      try {
        const p=await open(ctx,file,report);
        const row={by:plan.by,exit:plan.exit,action:plan.action,inputs:[],checkpoints:[],
          films:[],screens:[],resumed:false};
        report.routes.push(row);
        try{await play(p,values.full||values.skip?{...plan,watch:!!values.full}:plan,row,file,!!values.hike)}
        catch(e){
          report.firstFailure={phase:report.phase,message:e.message,
            field:brief(await inspect(p).catch(()=>null)),visible:(await p.locator('body').innerText()).slice(0,480)};
          if(out)put(out,'failure.jpg',await p.screenshot({type:'jpeg',quality:88}));
          throw e;
        }
        assert.deepEqual(report.errors,[]);
      }finally{await ctx.close()}
    }
    report.ok=true;
    report.phase='complete';
  }finally{await browser.close()}
}
main().catch(e=>report.errors.push(String(e.stack||e))).finally(()=>{
  report.exitCode=report.ok&&!report.errors.length?0:1;
  const result=JSON.stringify(report,null,2)+'\n';
  if(out)put(out,'field.json',result);
  console.log(result);
  process.exitCode=report.exitCode;
});
