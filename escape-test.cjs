// Real RAF, input, animated rabbit and patrol AI. Only rendering, device input
// generation, storage and audio are replaced by the common test harness.
const {context,code}=require('./p3test.cjs');
async function escapeTests(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 let t=0;
 function step(){
  assert(queue.length,'frame loop stopped');
  queue.shift()(t+=1000/fps)
 }
 const pump=seconds=>{for(let i=0;i<Math.ceil(seconds*fps);i++)step()};
 const key=code=>window.onkeydown({code,preventDefault(){}});
 const up=code=>window.onkeyup({code});
 function until(ok,seconds,what){
  for(let i=0;i<Math.ceil(seconds*fps)&&!ok();i++)step();
  assert(ok(),what+' at '+[player.x,player.z,life.hp,life.field31.captive?.phase,work32?.s.id,$('#message').textContent])
 }
 const save=()=>JSON.parse(localStorage.getItem(SAVE));
 const totals=()=>combat.rounds.map(([a,b])=>a+b);
 const regular=totals();
 startDrill32();step();
 const data=life.field31;
 assert(inBarn32()&&!locked()&&!loadOf()&&data.cache.kit);
 assert(!gear.pack.visible&&!steelCap.visible&&!fieldKit.sling.visible);
 for(const code of ['KeyG','KeyV','Digit1','KeyT','KeyB','KeyH']){
  key(code);up(code);step();assert(!gunReady()&&!combat.range&&!dressing&&!panel)
 }
 $('#guide').click();$('#restart').click();closeGuide();
 assert(gapTo(yardPoint32(-8,10.5))<.01,'return to camp bypass');
 const [win,boards,scrap,ration]=spots32;
 boards.pin.click();assert(!work32&&!routePlan);
 ration.shortcut.click();
 until(()=>data.captive.ration,6,'food');
 assert.equal(getQty('water'),1);
 key('KeyI');up('KeyI');assert.equal(panel,'bag');
 bagMenu('water');$('#consume').click();
 until(()=>!task,4,'drink');
 assert.equal(getQty('water'),0);
 scrap.shortcut.click();
 until(()=>data.captive.scrap,7,'iron scrap');
 scrap.shortcut.click();
 until(()=>work32?.s===boards,5,'approach boards');pump(1);
 key('KeyS');pump(.26);up('KeyS');assert(!work32&&inBarn32());
 scrap.shortcut.click();
 until(()=>work32?.s===boards,5,'approach again');
 pump(3);key('KeyE');up('KeyE');assert(!work32&&inBarn32());
 key('KeyE');up('KeyE');pump(8);
 assert(work32&&inBarn32(),'boards opened early');
 until(()=>!inBarn32(),32,'listen for the passing guard and pry boards');
 assert.equal(data.captive.exit,'boards');
 assert(params.crouch&&!canArm32());
 console.log('PASS disarm, barn routes, hunger, iron scrap, movement/E interruption and timed exit');
 key('KeyE');up('KeyE');
 until(()=>data.captive.lure,1.5,'stone lure');
 assert(front31.ai.units.filter(isWarden35).some(e=>e.lure));
 // Keep the camera pointed along the open lane south of the crates.
 assert(Math.abs(vAngle(rig.targetRot+Math.PI/2))<.1,'throw spun the camera away from the gate');
 assert(rig.rise<.01,'barn wall forced a top-down camera');pump(5);
 key('KeyD');until(()=>player.z>YARD32.z+9.45,5,'round the crates');up('KeyD');
 key('KeyW');
 until(()=>player.x>YARD32.x+19,31,'walk through gate');
 up('KeyW');pump(4);
 assert(data.captive&&data.captive.free>=4&&data.captive.free<8);
 const e=front31.ai.units[4];e.hot=e.sees=true;
 tickEscape32(1/fps);assert.equal(data.captive.free,0);
 e.hot=e.sees=false;
 until(()=>!data.captive,9,'stay outside');
 assert.equal(data.escapes,1);assert(data.cache.kit&&data.disarmed);
 key('Digit3');up('Digit3');assert(!gunReady());
 key('KeyG');up('KeyG');assert(combat.range&&gunReady());
 key('KeyG');up('KeyG');assert(!combat.range&&!canArm32());
 assert.deepEqual(totals(),[0,0,0]);
 console.log('PASS diversion, keyboard walk through real gate, interrupted withdrawal and unarmed escape');
 const at=p=>{Object.assign(player,p,{y:floorAt(p.x,p.z)});hero.position.set(p.x,player.y,p.z)};
 const beforeTime=life.time,priorHP=life.hp;
 capture31('被捕');assert(life.time>beforeTime+1.49&&life.hp<=priorHP);
 assert.deepEqual(data.cache.ammo,regular);assert(data.captive.ration);
 assert.equal(data.cache.items.bread,2);assert.equal(data.cache.items.water,1);
 win.shortcut.click();until(()=>!inBarn32(),8,'window');
 assert(front31.ai.units.some(g=>g.heard||g.mode==='search'));
 const post=front31.ai.units[4];
 at(yardPoint32(5.8,-4.6));post.yaw=0;post.hot=true;
 until(()=>inBarn32(),5,'recapture unarmed');
 assert.equal(data.captures,3);assert.deepEqual(data.cache.ammo,regular);
 assert.equal(data.cache.items.bread,2);
 win.shortcut.click();until(()=>!inBarn32(),8,'window again');
 at(yardPoint32(11,-10));key('KeyE');up('KeyE');assert(canArm32()&&!data.cache);
 assert.deepEqual(totals(),regular);assert.equal(getQty('bread'),2);
 key('KeyV');up('KeyV');assert(gunReady());
 console.log('PASS window noise, actual recapture, travel costs and no supply duplication');
 newRun32();awake();step();
 at({x:0,z:5});life.hp=9;life.bleeding=true;
 until(()=>canYield32(),5,'mercy');
 key('KeyY');up('KeyY');assert.equal(panel,'yield31');
 $('#stay31').click();requestShot();pump(.25);
 assert(life.field31.refused&&!mercy32()&&!canYield32());
 until(isDead32,14,'fatal gunshot');
 assert.equal(ending32.reason,'交火中倒下');
 assert(!save().life&&!save().p&&!save().look&&save().ending);
 assert(!life.field31.captive&&!loadOf()&&totals().every(n=>n===0));
 console.log('PASS voluntary resistance interrupts surrender, combat death with no recovery save');
 newRun32();step();assert(!isDead32()&&life.hp===72&&gunReady());
 // P3.1.2 saved a modal, with the remaining four pistol rounds still on the player.
 life.field31={captures:1,evaded:0,drops:[],cache:{items:{tin:2},ammo:[8,13,5],x:7,z:8},captive:{reason:'重伤'}};
 life.hp=0;combat.rounds=[[4,0],[0,0],[0,0]];life.bag={bread:1};
 loadField31();assert(life.hp===24&&inBarn32()&&life.field31.captures===1);
 assert.deepEqual(life.field31.cache.ammo,[12,13,5]);
 assert.deepEqual(life.field31.cache.items,{tin:2,bread:1});
 assert.equal(save().life.field31.captive.phase,'barn');
 console.log('PASS P3.1.2 prisoner save migration')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+escapeTests.toString()+')()')(...Object.values(api)).catch(e=>{console.error(e);process.exitCode=1});
