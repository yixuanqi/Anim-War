'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {scenes,judge}=require('./wall.cjs');
const {validateInputs}=require('../../core/record.cjs');

const [wall,reverse,clear]=scenes();
// Minimal records exercise the detector only. Live observations come from
// the separate browser run and never depend on these constructed states.
function inspect(scene,step,state,old={}) {
 const defaults={ammo:4,mag:'手枪　4 / 0',shots:[],cool:0,armed:true,aim:1,held:true,
  ret:true,blocked:true,warning:'枪口受阻',command:'',tip:'',yaw:0,z:0,ray:{near:true,hit:'wall'}};
 const previous={...defaults,...old};
 const input={scene,step,state:{...defaults,...state},previous,history:Array.from({length:step-1},()=>previous),
   inputs:scene.inputs.filter(e=>e.step===step)};
 const checks=judge(input);
 assert.equal(checks.length,new Set(checks.map(c=>c.id)).size);
 return checks.filter(c=>!c.ok).map(c=>c.id);
}
const bullet={near:true,hit:'wall',aim:'wall',muzzle:[-21.72,.94,2.66]};
const fired={ammo:3,mag:'手枪　3 / 0',cool:.4,shots:[bullet],blocked:false,warning:'',tip:'枪口受阻'};
test('wall scenes use balanced input and preserve button order',()=>{
 for(const scene of scenes()){
  validateInputs(scene.inputs,scene.steps);
  assert.ok(scene.title&&!scene.title.includes('\ufffd'));
  for(let i=1;i<=scene.steps;i++) assert.ok(!scene.label(i).includes('\ufffd'));
 }
 const releases=s=>s.inputs.filter(i=>i.button&&i.action==='up').map(i=>i.button);
 assert.deepEqual(releases(wall),['left','right']);
 assert.deepEqual(releases(reverse),['right','left']);
});
test('near obstruction is legal, missing warnings, reticle and conflicting prompts are not',()=>{
 assert.deepEqual(inspect(wall,21,{}),[]);
 assert.deepEqual(inspect(wall,21,{warning:'',blocked:false,command:'请靠近窗洞'}),
   ['wall/warning','wall/reticle','wall/context']);
 assert.deepEqual(inspect(wall,22,fired),[]);
 assert.deepEqual(inspect(wall,22,{...fired,shots:[{...bullet,hit:'other'}]}),['wall/impact']);
});
test('shot delivery and debit are separate, double shots do not duplicate rule IDs',()=>{
 assert.deepEqual(inspect(wall,22,{}),['wall/fire']);
 assert.deepEqual(inspect(wall,22,{...fired,ammo:4}),['wall/ammo']);
 assert.deepEqual(inspect(wall,22,{...fired,shots:[bullet,bullet]}),['wall/ammo','wall/fire']);
 assert.deepEqual(inspect(wall,22,{...fired,warning:'枪口受阻',tip:'一人倒下了'}),
   ['wall/outcome','wall/cooldown']);
});
test('strafe, unobstructed impact, cooldown and release use different gates',()=>{
 const side={z:-.58,ray:{near:false,aim:'bank'},blocked:false,warning:''};
 assert.deepEqual(inspect(clear,29,side),[]);
 assert.deepEqual(inspect(clear,29,{...side,yaw:90}),['wall/strafe']);
 const shot={...fired,tip:'击中掩体',shots:[{...bullet,near:false,aim:'bank',hit:'bank'}]};
 assert.deepEqual(inspect(clear,30,shot),[]);
 assert.deepEqual(inspect(clear,30,{...shot,warning:'枪口受阻'}),['wall/cooldown']);
 assert.deepEqual(inspect(reverse,28,{held:true}),['wall/release']);
 assert.deepEqual(inspect(wall,37,{held:false,aim:0,ret:true}),['wall/rest']);
});
test('no shot and no prompt fail at the end of a complete blocked volley',()=>{
 assert.deepEqual(inspect(wall,wall.steps,{held:false,ret:false,aim:0}),['wall/charge','wall/restore']);
});
