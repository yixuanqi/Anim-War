'use strict';
// P5 field continuation. The runner injects only keyboard/touch events.
// Account for simulation ticks and watched film time separately.
const assert=require('node:assert/strict');
const {advance,click}=require('./input.cjs');
exports.record=s=>s && s.schema===1 && Array.isArray(s.history) && s.history.length===s.costs?.length &&
  (!s.field||!s.ending&&s.field.chapter===s.chapter&&s.field.runId===s.runId&&s.field.seq===s.history.length);
exports.walk=async function({p,go,active,history,shot,phase,checkpoint,load,row,origin,plan,checks,batch,settle,read,prefix,resumeId}){
  const {exit,action}=plan, signal=plan.by==='stone'?false:exit==='post'?action==='trace':action==='carry';
  const mountain=plan.by==='stone'||action==='carry', secret=!!plan.echo;
  const ending=secret?'truth':plan.by==='stone'?'reply':mountain?'home':signal?'reply':'vigil';
  const times=[0,row.chapter1Tick,row.chapter2End];
  const expected=['c3','c4','c5'];
  const photo=async name=>{if(batch)await shot(name)};
  const lit=sel=>p.locator(sel).isVisible();
  const enter=async id=>{
    const f=await active();
    assert.equal(f.chapter,id);
    assert.equal(id,expected.shift());
    assert(f.view?.actorVisible&&f.view.arm>.94,'avatar hidden at map entry '+id);
    (row.framing??=[]).push({id,arm:f.view.arm});
    await photo(id+'-start');
    await checkpoint(id+'-enter');
  };
  const crouch=async state=>{
    if((await active()).low!==state)await click(p,'#lowPose');
    await advance(p,130);
    assert.equal((await active()).low,state);
  };
  const during=async(id,final)=>{
    if(!await lit('#cutSkip'))return;
    const record={id,ms:0,skipped:!plan.watch&&!final};
    row.films.push(record);
    const tick=(await p.evaluate(()=>window.fieldRead?.()))?.tick;
    let a,b;
    while(await lit('#cutSkip')&&record.ms<72000){
      await advance(p,200);
      record.ms+=200;
      if(record.ms===200)a=await shot(id+'-startfilm');
      if(record.ms===1000)b=await shot(id+'-midfilm');
      if(id==='culvert'&&[7200,10000].includes(record.ms))await photo(id+'-handoff'+record.ms);
      if(final&&record.ms%4000===2000)await photo(id+'-end'+record.ms);
      if(record.skipped&&record.ms>=1200&&await lit('#cutSkip')){
        if(tick)assert.equal((await active()).tick,tick,'time advanced inside cut');
        await click(p,'#cutSkip');break;
      }
    }
    if(a&&b)assert.ok(!a.equals(b),'static film '+id);
    await advance(p,120);assert(!await lit('#cutSkip'),'cut did not end');
  };
  const use=async(id,{commit=false,confirm=false,final=false}={})=>{
    const before=await active();
    phase(before.chapter,'use',id);
    assert.equal(before.point,id,'unexpected point: '+before.point+' vs '+id);
    await p.keyboard.press('f');
    if(confirm){
      await p.locator('#ask[open]').waitFor({state:'visible'});
      await click(p,'#ask button[value=cancel]');await advance(p,100);await settle();
      const retry=await active();assert.deepEqual(retry.s,before.s);assert.deepEqual(retry.d,before.d);
      await p.keyboard.press('f');await p.locator('#ask[open]').waitFor({state:'visible'});
      await click(p,'#ask button[value=yes]');
    }
    await advance(p,100);
    if(final)await p.locator('#cutSkip').waitFor({state:'visible'});
    else await settle();
    await during(id,final);
    if(!final)await settle();
    if(commit)history.push(id==='return'&&plan.depth?'manifest':id);
    const {s,local}=await load();
    checks.checkField(s,origin,history);
    row.inputs.push({id,chapter:s.chapter,entry:s.entry,tick:s.world.tick});
    if(s.chapter!==before.chapter||final)times.push(s.world.tick);
    if(final){
      assert.equal(s.ending,ending);assert.equal(local,null);
      assert(await lit('#ending'));await photo('ending-'+ending);
      row.elapsedInputMs=(await p.evaluate(()=>Date.now()))-row.startInputMs;
      const banks=await read(p,prefix);
      await click(p,'#replay');await advance(p,470);await click(p,'#cutSkip');await advance(p,160);
      assert(await lit('#ending'));assert.deepEqual(await read(p,prefix),banks);
      await p.reload();await click(p,resumeId);await advance(p,300);await click(p,'#cutSkip');await advance(p,140);
      assert(await lit('#ending'));assert.deepEqual(await read(p,prefix),banks);
      row.ending=s.ending;row.endingReadOnly=true;
    }else{
      const f=await active();assert.deepEqual(f.s,s);
    }
  };
  const leave={commit:true,confirm:true};
  await enter('c3');await go(0,12);await use('handover');
  const side=signal?-6:6;
  await go(0,9.1);
  if(plan.depth&&(secret||exit==='post'&&action==='trace')){
    await crouch(true);await go(0,2.35);await use('blackout');
    const f=await active();assert(f.area.off>0);
    row.blackout=f.area.off;
    await checkpoint('breaker');
    await crouch(false);
    await go(-2.66,2.35);await go(-2.66,-2.64);
    await go(-1.8,-2.64);await go(-1.8,-8.5);await go(side,-8.5);
  }else if(plan.by==='stone'){
    // Check the narrow inside aisle as well as both signed routes.
    await go(-2.68,9.1);await crouch(true);
    await go(-2.68,-2.64);await photo('aisle');
    await go(-1.8,-2.64);await go(-1.8,-8.5);await go(side,-8.5);
  }else{
    await go(side,9.1);await go(side,5);
    await use(signal?'shade':'drain');await crouch(true);
  }
  await go(side,-9);await crouch(false);await photo('crossing');
  if(signal){
    await go(-6,-17);await use('watch',{commit:true});await checkpoint('watch');
    await go(-6,-20);await use('transmit',{confirm:true});
    await go(-6,-30);await use('radio',leave);
  }else{
    await go(6,-14);await use('cloth',{confirm:true});await go(6,-22);await use('stone');
    await go(6,-30);await use('dark',leave);
  }
  await enter('c4');await go(0,10);
  if(mountain){
    await go(9,10);await go(9,-2);await use('wire');
    await go(9,-5);await use('lookout');await go(9,-13);await photo('summit');
    await use('splice');await checkpoint('cable');
    if(plan.depth&&secret){
      await go(9,-14.4);await go(5,-14.4);await go(5,-13.8);await go(3.55,-13.8);
      await use('passEast');await crouch(true);await go(0,-13.8);await checkpoint('catwalk');
      await go(-3.55,-13.8);await use('relayGrate');await crouch(false);
      await go(-5,-13.8);await go(-5,-12);await use('gate');await go(-5,-18);await use('culvert',leave);
    }else{await go(9,-18);await use('ridge',leave)}
  }else{
    await go(-9,10);await go(-9,-3);await use('grate');
    await crouch(true);await go(-9,-8);await photo('tunnel');await checkpoint('inside');
    await go(-9,-12);await crouch(false);await go(-5,-12);await use('gate');
    if(plan.depth&&signal){
      await go(-5,-13.8);await go(-3.55,-13.8);await use('passWest');
      await crouch(true);await go(0,-13.8);await checkpoint('catwalk');await go(3.55,-13.8);
      await use('relayWire');await crouch(false);await go(5,-13.8);await go(5,-14.4);
      await go(9,-14.4);await go(9,-13);await use('splice');await go(9,-18);await use('ridge',leave);
    }else{await go(-5,-18);await use('culvert',leave)}
  }
  await enter('c5');await go(0,4);await use('register');await use('verify');await checkpoint('station');
  await go(3,4);await go(3,0);await go(5,0);await use('letter');
  assert.equal((await active()).points.some(pt=>pt.id==='align'),secret);
  if(secret){
    await use('align',{commit:true});await checkpoint('letter');
    assert.ok((await active()).points.some(pt=>pt.id==='home'));
    await use('turn',{...leave,final:true});
  }else{
    assert(!(await active()).points.some(pt=>pt.id==='turn'));
    await go(3,0);await go(3,-3);const x=ending==='home'?-4:4;
    await go(x,-3);await go(x,-6);
    if(plan.depth&&ending==='home'){
      await advance(p,41000);await checkpoint('missed departure');
      await use('coolant',{confirm:true,commit:true});await checkpoint('reservation');
    }
    await use(ending==='home'?'home':'stay',{...leave,final:true});
  }
  row.playSeconds=times.slice(1).map((t,i)=>(t-times[i])/30);
  row.prologueSeconds=row.riverTicks/30;
  row.seconds=row.playSeconds.reduce((a,b)=>a+b,0);
  row.sampledFilmSeconds=row.films.reduce((acc,f)=>acc+f.ms,0)/1000;
  const completed=(await load()).s;
  row.outcome=completed.people;
  if(Object.hasOwn(completed.hero,'hits'))row.arrival={hp:completed.hero.hp,hits:completed.hero.hits,energy:completed.hero.energy,water:completed.bag.water,contact:completed.world.contact,escort:completed.world.escort};
  row.worldTick=times.at(-1);
  assert.equal(times.length,6);
};

