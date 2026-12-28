// Check the rendered boots of actual guards, including secondary camera passes.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<120;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied);
 const dt=1/fps,unit=id=>front31.ai.units[id],root=id=>front31.actors[id].actor.root;
 const boots=id=>root(id).children.filter(n=>n.name==='boot');
 const pose=id=>boots(id).flatMap(o=>o.position.toArray().concat(o.quaternion.toArray()));
 const pump=(s,sample=()=>{})=>{
  for(let i=0;i<Math.ceil(s*fps);i++){tickField31(dt);renderField31(dt);sample(i*dt)}
 };
 function measure(id){
  const feet=boots(id);
  assert.equal(feet.length,2);
  const sole=[0,0],prev=V(),start=V();
  let n=0,planted=0;
  return {
   sample(){
    const r=root(id);
    assert(r.visible);
    if(n++===0)start.copy(r.position);
    for(const [i,b] of feet.entries()){
     sole[i]=Math.max(sole[i],b.position.y);
     // In the straight part of a patrol the weight-bearing boot should
     // hold its ground in world space while the wolf moves over it.
     if(i===0){
      const p=b.getWorldPosition(V());
      if(n>fps*.45&&b.position.y<.001&&Math.abs(prev.y-p.y)<.001&&Math.hypot(p.x-prev.x,p.z-prev.z)<.007)planted++;
      prev.copy(p)
     }
    }
   },
   verify(label,stance=false){
    assert(n>5&&root(id).position.distanceTo(start)>1,label+' did not move');
    assert(sole.every(y=>y>.10),label+' slid with feet down '+sole);
    if(stance)assert(planted>=2,label+' did not plant either foot')
   }
  }
 }
 startDrill32();
 const barn=measure(5);
 pump(2.6,barn.sample);barn.verify('barn patrol',true);
 assert(inBarn32()&&$('#encounter31').hidden);
 const saved=pose(5),pos=root(5).position.clone();
 bagMenu();pump(.8);panelClose();
 assert.deepEqual(pose(5),saved);assert(root(5).position.equals(pos));
 taskStart('drink',3,'喝水',null,'water',null);
 const drinking=measure(5);pump(2.3,drinking.sample);drinking.verify('barn interaction');
 const once=pose(5);renderField31(dt);renderField31(dt);
 assert.deepEqual(pose(5),once,'extra presentation pass ticked the feet');
 console.log('PASS barn window patrol, alternating soles, planted stance, inventory pause and interaction');
 newRun32();
 const door=outsideStops.find(s=>s.kind==='door'&&Math.hypot(s.x,s.z)<45);
 life.room=door.index;life.home={x:door.x,z:door.z,heading:PI};
 Object.assign(player,{x:0,z:2,y:0,heading:PI});hero.position.set(0,0,2);
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.38;
 refreshScene();followView(0,true);
 taskStart('bandage',3,'包扎',null,'bandage',null);
 const farm=measure(0),draw=renderer.render.bind(renderer);
 renderer.render=(s,c)=>{if(c===room.windows.eye)farm.sample();draw(s,c)};
 for(let i=0;i<Math.ceil(2.35*fps);i++){
  tickField31(dt);
  const before=pose(0);
  room.windows.draw(farmSites[life.room],hourOfDay(),i*dt,dt);
  assert.deepEqual(pose(0),before,'window pass ticked the feet a second time');
  renderField31(dt)
 }
 renderer.render=draw;farm.verify('farmhouse patrol');
 console.log('PASS farmhouse view during treatment, no double-tick in the window pass');
 newRun32();awake();life.hp=24;
 Object.assign(player,{x:0,z:4,y:floorAt(0,4)});
 const chase=measure(0);
 pump(3.85,()=>{if(unit(0).mode==='chase')chase.sample()});
 chase.verify('chase');
 // Identical travel must yield the same pose at different frame rates.
 const gait=rate=>{
  const actor=makeSentry31(1);
  for(let i=0;i<rate;i++)actor.step(1/rate,{mode:'chase',dx:2.8/rate,yaw:PI/2});
  const f=actor.root.children.filter(n=>n.name==='boot'),moving=f.map(n=>n.position.clone());
  let lift=0;
  for(let i=0;i<rate;i++){
   actor.step(1/rate,{mode:'patrol',turn:PI/rate});
   if(i>rate/2)lift=Math.max(lift,...f.map(n=>n.position.y))
  }
  assert(lift>.045,'turn on the spot had rigid feet');
  for(let i=0;i<rate;i++)actor.step(1/rate,{mode:'patrol'});
  assert(f.every(n=>Math.abs(n.position.y)+Math.abs(n.position.z)<.001),'feet did not settle');
  scene.remove(actor.root);return moving
 };
 const low=gait(8),high=gait(60);
 assert(low.every((p,i)=>p.distanceTo(high[i])<1e-5));
 console.log('PASS pursuit, pivot, halt and distance-matched steps at 8 and 60 fps')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
