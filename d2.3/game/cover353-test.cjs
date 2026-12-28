// node cover353-test.cjs --release --file=../baseline352.html --baseline
// node cover353-test.cjs --source [--mobile]
'use strict';
const {context,code}=require('./p3test.cjs');
const baseline=process.argv.includes('--baseline');
if(baseline){
 const file=process.argv.find(x=>x.startsWith('--file='))?.slice(7);
 if(!file||!process.argv.includes('--release')||
    require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(file)).digest('hex')!=='2838a00ff168a1ee268b9c74d1d70dd33eea1fb503fa26f674d96c41a5ed4b37')
   throw Error('Use the verified P3.5.2 release for --baseline')
}
async function check(){
 for(let i=0;!readied&&i<160;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied&&!combat.range);
 const c=combat,f=front31,guard=f.ai.units[8],dt=1/fps;
 active=true;life.time=f.outsideTime=22.55;params.carry=true;
 for(const e of f.ai.units){e.hp=0;e.mode='down'}
 function place(x,z,aim,weapon=2,zoom=4,low=false){
  const yaw=Math.atan2(x-aim.x,z-aim.z),d=Math.hypot(x-aim.x,z-aim.z);
  Object.assign(player,{x,z,y:floorAt(x,z),heading:PI+yaw});
  hero.position.set(x,player.y,z);hero.rotation.y=player.heading;
  rig.rot=rig.targetRot=yaw;
  rig.pitch=rig.targetPitch=Math.atan2(player.y+sightHeight-aim.y,d);
  params.crouch=low;resetGunTimers();c.weapon=weapon;c.rounds[weapon]=[5,5];
  lens351[weapon]=zoom||gunBook[weapon].mag;
  c.aim=!!zoom;c.zoom=+c.aim;c.steady=true;c.focusDepth=d;
  for(let i=0;i<Math.ceil(fps*1.16);i++){updateGuns(dt);playerFrame(dt)}
  gunCamera(dt,true);renderField31(0);scene.updateMatrixWorld(true)
 }
 function fire(label,blocked,z){
  if(!baseline)tickScope33(dt);
  requestShot();
  const q=c.queued,r=q.field;
  assert(Math.abs(r.result.p.z-z)<.75,label+' wrong physical impact '+r.result.p.z);
  assert.equal(r.blocked,blocked,label+' blocked');
  if(!baseline)assert.equal($('#cover353').hidden,!blocked,label+' preview');
  releaseShot();renderField31(0);
  assert.equal(c.lastShot.blocked,blocked,label+' frozen result');
  assert(c.lastShot.pt.distanceTo(r.result.p)<1e-6,label+' changed after trigger');
  assert.equal(!$('#impact31').hidden,blocked||!!r.result.enemy,label+' feedback');
  if(!baseline&&blocked){
   assert.equal($('#impact31').textContent,r.reason==='muzzle'?'枪口被挡':'子弹击中掩体');
   assert.equal($('#cover353').textContent,r.reason==='muzzle'?'枪口被挡':'弹道受阻')
  }
  console.log(label,'first contact z',r.result.p.z.toFixed(2),'separation',q.sight.p.distanceTo(r.result.p).toFixed(3),'blocked',r.blocked);
  return q
 }
 const post=V(5.40,5.26,-148.54);
 place(8,-124,V(8,6.08,-125.8));
 const near=fire('direct wall',baseline,-125.7);
 assert(near.sight.p.distanceTo(near.field.result.p)<.001&&near.field.dist<1.6);
 place(12.4,-106.3,post);
 const far=fire('intermediate bags',!baseline,-125.68);
 assert(far.sight.p.distanceTo(far.field.result.p)>23);
 assert(Math.abs(far.sight.p.z+148.62)<.1);
 if(!baseline){
  assert.equal(far.field.reason,'cover');
  assert(!$('#contact353').hidden,'first row marker missing');
  const mark=far.field.result.p.clone().project(camera);
  assert(Math.abs(parseFloat($('#contact353').style.top)-(1-mark.y)*innerHeight/2)<=.51);
  paintScope33($('#scopeData33'),0,false,false);
  assert.equal($('#scopeHint33').textContent,'正在拉栓')
 }
 // Independent oracle uses the unaccelerated Three.js renderer triangles.
 const ray=new T.Raycaster();
 function clear(a,b){
  const v=b.clone().sub(a);
  ray.far=v.length();ray.near=.022;ray.set(a,v.normalize());
  const h=ray.intersectObjects(c.physical,false)[0];
  return !h||h.distance>=ray.far-.001
 }
 for(const x of [8,10.2,10.6]){
  const eye=V(x,floorAt(x,-132)+1.89,-132);
  for(const y of [1.35,1.94]){
   const point=V(x,floorAt(x,-120)+y,-120);
   assert.equal(clear(eye,point),x!==8||y>1.9,'fixture geometry changed');
   const open=baseline?segmentObstruction(eye,point)>=1:vision353(eye,point);
   assert.equal(open,baseline?x===10.6:clear(eye,point),'edge '+[x,y])
  }
 }
 if(baseline){console.log('PASS P3.5.2 near false positive, distant false negative and sandbag eye-line mismatch reproduced');return}
 place(13.4,-106.3,post);fire('second row',true,-139);
 place(17.4,-106.3,post);fire('clear post',false,-148.62);
 Object.assign(guard,{x:9.4,z:-132,y:floorAt(9.4,-132),hp:80,mode:'patrol',yaw:0});
 f.actors[8].down=0;
 place(12.4,-106.3,V(guard.x,guard.y+1.28,guard.z));
 const chest=fire('chest',true,-125.7);
 assert(chest.sight.enemy===guard&&guard.hp===80&&c.lastShot.damage===0);
 place(12.4,-106.3,V(guard.x,guard.y+1.96,guard.z));
 const head=fire('head',false,-131.5);
 assert(head.sight.enemy===guard&&guard.hp===0&&c.lastShot.damage===80);
 place(12.4,-106.3,V(5,18,-148));drawCover353();requestShot();releaseShot();renderField31(0);
 assert($('#impact31').hidden&&$('#cover353').hidden,'stale feedback on miss');
 let rays=0;
 for(const axis of ['top','side']){
  const kinds=new Set();
  for(let i=-15;i<=15;i++){
   const x=axis==='top'?8:10.32+i*.02,y=axis==='top'?6.21+i*.02:5.6;
   const a=V(x,y,-132),b=V(x,y,-120),expected=clear(a,b);
   assert.equal(vision353(a,b),expected,'sight disagrees at '+[axis,x,y]);
   assert.equal(segmentClear353(a,b),expected,'muzzle disagrees at '+[axis,x,y]);
   kinds.add(expected);rays++
  }
  assert.equal(kinds.size,2,'edge sweep did not cross geometry')
 }
 console.log('PASS W2 accurate silhouette samples',rays);
 // The packing boards in the yard must close actual projectile paths,
 // including both seams between the two rows of stacked crates.
 for(const [x,z] of [[4,0],[0,4]])for(const h of [1.13,1.35,1.94]){
  const a=V(YARD32.x+6-x,YARD32.y+h,YARD32.z+5-z),b=V(a.x+2*x,a.y,a.z+2*z);
  assert(!clear(a,b)&&!vision353(a,b)&&!segmentClear353(a,b),'open crate seam')
 }
 // Random segments cover slopes, transformed barn pieces and cell boundaries.
 let seed=13054;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<96;i++){
  const x=random()*140-85,z=random()*206-183,a=V(x,floorAt(x,z)+.4+random()*4,z);
  const d=V(random()-.5,(random()-.55)*.48,random()-.5).normalize(),t=15+random()*70;
  ray.set(a,d);ray.near=.022;ray.far=t;
  const expected=ray.intersectObjects(c.physical,false)[0]?.distance??t;
  const actual=c.cast353(a,d,t)?.distance??t;
  assert(Math.abs(expected-actual)<.001,'accelerated contact differs, seed '+seed)
 }
 console.log('PASS stacked crate coverage and 96 independent mesh comparisons');
 let samples=0,hits=0,movingSamples=0;
 for(const [weapon,zoom] of [[0,0],[0,1.2],[1,0],[1,1.6],[2,0],[2,1.5],[2,4]]){
  for(const low of [false,true])for(const x of [8,12.4,14.4,17.4]){
   place(x,-106.3,post,weapon,zoom,low);
   for(let n=0;n<6;n++){
    if(n===4)down.add('KeyD');
    rig.targetPitch=rig.pitch=.060+(n%3-1)*.046;
    clock+=dt;updateGuns(dt);playerFrame(dt);gunCamera(dt,true);
    renderField31(0);scene.updateMatrixWorld(true);
    const mag=c.rounds[weapon][0],p=drawCover353();
    assert.equal(c.rounds[weapon][0],mag);
    assert(!c.queued,'preview enqueued a shot');
    requestShot();
    const shot=c.queued.field;
    assert.equal(shot.blocked,p.blocked);
    assert.equal($('#cover353').hidden,!shot.blocked);
    assert(p.result.p.distanceTo(shot.result.p)<=.02,'preview moved');
    assert.equal(shot.reason,p.reason);
    hits+=+shot.blocked;movingSamples+=+(motion.move>.1);samples++;
    clearSight();c.aim=!!zoom;c.calm=c.raisePose=0
   }
   down.delete('KeyD')
  }
 }
 assert(samples>=200&&hits>0&&hits<samples&&movingSamples>0);
 // No stale warning after a rapid crosshair change in hip-fire mode.
 // Start both fixed-stance samples at the same breathing phase across frame rates.
 clock=336/30;
 place(17.4,-106.3,post,1,0);tickScope33(dt);assert($('#cover353').hidden);
 place(12.4,-106.3,post,1,0);tickScope33(dt);assert(!$('#cover353').hidden);
 assert.equal($('#cover353').textContent,'','hip-fire text flickered for distant scenery');
 params.carry=false;drawCover353();assert($('#cover353').hidden);
 console.log('PASS W3 preview and trigger',samples,'blocked',hits,'moving',movingSamples)
}
const api={...context(),baseline};
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
