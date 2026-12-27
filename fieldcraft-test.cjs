// Run the production key handlers, journal, save code and animation loop.
// Set up repeatable locations / time of day without spending hours in the field.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied);
 let t=10;
 function run(seconds){
  for(let i=0;i<Math.ceil(seconds*fps);i++)queue.shift()(t+=1000/fps)
 }
 const push=code=>window.onkeydown({code,preventDefault(){}});
 const lift=code=>window.onkeyup({code});
 const tap=k=>{push(k);lift(k)};
 const save=()=>JSON.parse(localStorage.getItem(SAVE));
 function place(x,z,yaw=0,pitch=.08){
  still();Object.assign(player,{x,z,y:floorAt(x,z),heading:yaw+PI});
  hero.position.set(x,player.y,z);hero.rotation.y=player.heading;
  rig.rot=rig.targetRot=yaw;rig.pitch=rig.targetPitch=pitch;followView(0,true)
 }
 function reload(){remember();assert(restore());loadField31();return skills33()}
 // Players from the previous release have no skill state in storage.
 remember();const prior=save();delete prior.life.skills33;localStorage.setItem(SAVE,JSON.stringify(prior));
 assert(restore());loadField31();
 let s=skills33(),m=s.map;
 assert(!s.cart&&!s.nav&&!s.sniper&&m&&!m.points.length);
 run(.2);
 tap('KeyQ');run(.9);
 assert(survey33&&!params.carry);
 const observed=survey33.id;
 assert(observed&&!$('#nextSite33').hidden);
 tap('KeyZ');assert(survey33.id!==observed&&!survey33.elapsed);
 $('#nextSite33').click();assert(survey33.choice===survey33.id);
 // Scene graphs and moving patrols must stay out of the stored observations.
 assert(!JSON.stringify(skills33()).includes('matrixWorld'));
 remember();assert(save().p.carry,'observation persisted a holster');
 tap('KeyN');assert(guideUp&&book33&&!survey33);
 $('#cart33').click();assert($('#folio33').innerHTML.includes('三种地物'));
 $('#notesMap33').click();assert(guideUp&&!book33);
 const canvas=$('#map');
 function pin(x=60,y=60){
  $('#stamps33').children[0].click();
  canvas.onclick({clientX:x,clientY:y})
 }
 pin();assert.equal(m.pins.length,1);
 $('#setPin33').click();assert(m.goal&&!m.goal.known);
 canvas.onclick({clientX:60,clientY:60});
 $('#removePin33').click();assert(!m.goal&&!m.pins.length);
 $('#magnify33').click();pin();assert(m.pins.length===1);tap('KeyM');assert(!guideUp);
 assert.equal(s.kinds.length,0,'manual ink granted field experience');
 // In this section only, clear the area so fieldwork can finish.
 for(const e of front31.ai.units)e.hp=0;
 function look(x,z,kind){
  place(x,z);tap('KeyQ');run(1.1);
  assert.equal(survey33.target?.kind,kind,'focused '+survey33.target?.label);
  tap('KeyE');assert(task?.kind==='plot33'&&!survey33);
 }
 look(-2.92,14.65,'wood');
 const water=life.water;run(.9);assert(life.water<water&&!$('#abort33').hidden);
 $('#abort33').click();assert(!task&&!m.points.length);
 look(-2.92,14.65,'wood');run(.3);tap('KeyW');assert(!task&&!m.points.length);
 look(-2.92,14.65,'wood');run(.2);life.hp--;run(.25);assert(!task&&!m.points.length);
 look(-2.92,14.65,'wood');run(3.4);
 assert.equal(m.points.length,1);assert(!task&&params.carry);
 look(-2.92,14.65,'wood');run(3.4);assert.equal(m.points.length,1);
 look(-3.25,10.2,'fruit');run(3.4);
 look(-1.99,7.24,'camp');run(3.4);
 assert.equal(s.cart,1);assert.equal(m.points.length,3);
 console.log('PASS observation, marking, time cost, cancellations and three distinct field sketches');
 place(0,16,1.5);tap('KeyQ');run(.35);tap('KeyR');run(.9);tap('KeyR');
 assert(!s.fixes.length&&survey33.quiz);
 rig.targetRot=0;run(1.6);tap('KeyR');assert.equal(s.fixes.length,1);
 tap('KeyR');run(.85);tap('KeyR');assert.equal(s.fixes.length,1);
 tap('KeyQ');
 life.time=22;place(0,33,1);tap('KeyQ');run(.55);tap('KeyR');assert(!survey33.quiz);
 rig.targetRot=0;rig.targetPitch=-.13;run(1);tap('KeyR');run(.9);tap('KeyR');
 assert.equal(s.nav,1);assert(s.night&&s.methods.length>=2);
 tap('KeyQ');
 function walk(seconds){
  push('KeyW');run(seconds);lift('KeyW');run(.3)
 }
 function route(metres){
  tap('KeyM');$('#recordRoute33').click();assert(!guideUp&&m.recording);
  const start=life.trek;push('KeyW');
  for(let i=0;i<fps*12&&life.trek-start<metres;i++)run(1/fps);
  lift('KeyW');run(.3);tap('KeyM');$('#recordRoute33').click();
  assert(task?.kind==='plot33','short walk '+trailLength33(m.recording.points));
  run(3.3);assert(!m.recording)
 }
 tap('KeyM');$('#recordRoute33').click();walk(.6);tap('KeyM');$('#abandon33').click();
 assert(!m.recording&&!m.routes.length);tap('KeyM');
 const camp=m.points.find(p=>p.kind==='camp');setGoal33(camp);
 assert(m.goal.back&&m.goal.known);
 route(12.5);route(12.5);
 console.log('Arrival:',player.x,player.z,s.nav,s.cart);
 assert.equal(m.routes.length,2);assert.equal(s.lines.length,2);
 assert(s.visited&&s.returned&&s.nav===3&&s.cart===2&&!m.goal);
 s=reload();m=s.map;assert(m.routes.length===2&&m.pins.length===1&&s.nav===3);
 console.log('PASS directional correction, Polaris, walking two trails, arrival and save round trip');
 const wolf=front31.ai.units[0];
 Object.assign(wolf,{hp:80,hot:false,mode:'patrol',x:0,z:0});
 scout33(wolf);
 for(const x of [-21,-12,-6,0,6,12,21]){place(x,9);life.trek+=6;walkChart33()}
 assert(s.detour&&s.cart===3);
 const church=sightSites33().find(p=>p.kind==='church');
 setGoal33({...church,id:undefined});assert(!m.goal.known);
 recordPoint33(church);assert(m.goal.known&&!m.goal.back);setGoal33(null);
 const before=m.points.length;
 life.field31.drops.push({id:0,x:player.x,z:player.z,items:{},ammo:[0,0,0]});
 assert(recover31()&&s.compass);
 tap('KeyQ');$('#checkNeedle33').click();assert(survey33.needle);
 tap('KeyR');assert(!survey33.quiz);tap('KeyQ');
 tap('KeyM');$('#recordRoute33').click();assert(m.recording);
 capture31('field test');assert(!s.map&&!s.compass&&!m.recording&&s.cart===3);
 assert(life.field31.cache.chart===m);s=reload();assert(!s.map);
 openChart33();assert($('#pickPaper33').disabled);closeGuide();
 const cache=life.field31.cache;
 // Simulate a successful unarmed escape. The complete gate path has its own test.
 life.field31.captive=null;syncCustody32();
 life.room=0;life.home={x:14,z:5};openChart33();
 $('#pickPaper33').click();assert(s.map&&!s.map.points.length);pin(65,55);closeGuide();
 life.room=-1;place(cache.x,cache.z);
 recordPoint33(camp);assert(!s.map.points[0].reached);
 assert(recover31()&&s.compass&&!life.field31.disarmed);
 assert.equal(s.map.points.length,before);assert.equal(s.map.pins.length,2);
 assert(s.map.points.find(p=>p.id===camp.id).reached);
 assert(s.map.routes.length===2&&s.cart===3);
 die32('field test');
 assert(!save().life&&!JSON.stringify(save()).includes('skills33'));
 newRun32();s=skills33();
 assert(!s.nav&&!s.sniper&&!s.cart&&!s.compass&&!s.map.points.length&&!s.map.routes.length&&!s.map.pins.length);
 console.log('PASS bypass, confiscation, replacement paper, original map, death and restart')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
