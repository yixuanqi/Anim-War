// Real-time switching and work cycles, followed by independent geometry faults.
// Uses the same 30 Hz reference clock as the studio for continuity thresholds.
'use strict';
const {context,code}=require('./p3test.cjs');
async function verifyWeapons(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(done=>setTimeout(done,2))
 }
 assert(readied);
 let frame=0,last=null;
 const live={id:'liveGun',group:2,frames:2048};
 function step(frames){
  for(let i=0;i<frames;i++){
   queue.shift()(++frame*1000/30);
   hero.updateWorldMatrix(true,true);
   const s=checkRig351(live,frame,last);
   assert(gun.visible);
   assert.deepEqual(s.issues.filter(p=>p.category!==2).map(p=>p.note),[],
    'frame '+frame+', gun '+combat.weapon+' '+s.issues.map(p=>p.note).join(', '));
   last=s
  }
 }
 switchWorld(true);
 step(24);
 for(const weapon of [0,2,1]){
  selectGun(weapon);step(28);
  assert.equal(combat.weapon,weapon);
  setAim(true);step(24);
  const before=combat.rounds[weapon][0];
  requestShot();step(40);releaseShot();
  assert.equal(combat.rounds[weapon][0],before-1);
  loadGun();step(Math.ceil(gunData().reload*30)+6);
  assert.equal(combat.rounds[weapon][0],before);
  assert.equal(combat.reloadU,-1)
 }
 // A weapon switch halfway through a reload leaves the old magazine
 // untouched and starts lowering from the previous rendered wrist pose.
 for(const next of [0,2,1]){
  const old=combat.weapon,ammo=combat.rounds[old];
  requestShot();step(41);releaseShot();
  const used=ammo.slice();loadGun();step(Math.round(30*gunData().reload*.47));
  assert(combat.reloadU>.4&&combat.reloadU<.55);
  selectGun(next);step(30);
  assert.equal(combat.weapon,next);assert.equal(combat.reloadU,-1);
  assert.deepEqual(ammo,used)
 }
 console.log('PASS actual switching, aim, recoil, bolt, magazine and slide through '+frame+' frames');
 switchWorld(false);
 // In a crouch, the pitched rifle must follow the head rather than pivot
 // through the jacket. Check both stances and the full walking cycle.
 for(const weapon of [0,1,2])for(const low of [0,1])for(const move of [0,1]){
  for(const elevation of [-.88,-.4,0,.34,.48])for(let i=0;i<12;i++){
   Object.assign(combat,{weapon,elevation,reloadU:-1,drawU:-1,boltU:-1,kick:0});
   Object.assign(motion,{move,run:0,low,armed:.77,aim:1,p:i/12,t:i/12});
   pose(0,{move,run:0,low,armed:.77,aim:1,kit:true,carry:true,turn:0,step:()=>({lift:0,slope:0,roll:0})});
   hero.updateWorldMatrix(true,true);
   const s=checkRig351(live,i,null);
   assert.deepEqual(s.issues.filter(p=>p.category!==2).map(p=>p.note),[],
    [weapon,low,move,elevation,i].join('/'))
  }
 }
 console.log('PASS standing, crouched, moving, five elevations and twelve stride phases');
 const tests=[
  ['scope',.5,'眼睛未对准目镜',()=>{gun.position.x-=.21}],
  ['bolt',.5,'瞄准镜穿入脸部',()=>{gun.position.z-=.35;gun.position.y+=.19}],
  ['bolt',.5,'右手未握拉柄',()=>{fieldKit.bolts[2].position.x-=.31}],
  ['reload',.84,'换弹未握拉柄',()=>{fieldKit.bolts[1].position.x-=.31}],
  ['reloadScope',.5,'左手脱离弹匣',()=>{fieldKit.mags[2].mag.position.y-=.36}],
  ['reloadPistol',.84,'左手未握套筒',()=>{fieldKit.slide.position.z-=.42}]
 ];
 for(const [id,u,issue,breakGrip] of tests){
  const c=clip351(id),n=Math.round((c.frames-1)*u);
  sampleClip351(c,n);
  assert.equal(checkRig351(c,n,null).issues.length,0);
  breakGrip();hero.updateWorldMatrix(true,true);
  assert(checkRig351(c,n,null).issues.some(p=>p.note===issue),id+' '+issue)
 }
 console.log('PASS injected eyepiece, chin, bolt, magazine and slide faults')
}
const api=context();
Function(...Object.keys(api),code+'\n;return ('+verifyWeapons.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
