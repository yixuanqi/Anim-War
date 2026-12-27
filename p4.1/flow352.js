// Interpolate in torso space after the gameplay controllers have decided who
// owns each hand. An interruption starts from the last *rendered* pose.
// This never delays aiming, changes the reticle, consumes inputs or edits saves.
const liveHands352={};
function finishHands352(cache,seconds){
 const armed=gun.visible,key=armed?'gun':panel==='bag'?'bag':'free';
 if(cache.owner!==life||seconds>.18){
  cache.owner=life;cache.previous=cache.source=null
 }
 // A number key can abort a magazine or bolt stroke without changing the
 // hand owner. Carry the previous grip through just the lowering phase.
 const abort=armed&&cache.working&&combat.drawU>=0;
 cache.working=armed&&(combat.reloadU>=0||combat.boltU>=0);
 if(cache.previous&&(key!==cache.key||abort)){
  cache.source=cache.previous;
  cache.elapsed=0;
  cache.duration=abort?.206:armed?.33:key==='bag'?.27:.23
 }
 cache.key=key;
 if(cache.source){
  cache.elapsed+=seconds;
  const w=sm(0,cache.duration,cache.elapsed);
  if(w>=1)cache.source=null;
  else{
   const delta=V();
   for(const [i,a] of arms.entries()){
    const start=cache.source[i],target=a.paw.position.clone();
    const from=start.tip.clone(),point=from.lerp(target,w);
    // Keep the wrists out in front as the supporting paw leaves the stock.
    const arc=sin(w*PI);
    point.x+=a.side*.062*arc;point.z+=.08*arc;
    const pole=start.pole.clone().lerp(a.elbow.clone().sub(a.shoulder),w);
    pole.x+=a.side*.093*arc;
    const shoulder=start.shoulder.clone().lerp(a.shoulder,w);
    solveArm352(a,shoulder,point,pole);
    if(!i)delta.subVectors(a.paw.position,target)
   }
   // A drawn weapon moves with the trigger hand even during a cancelled draw.
   if(armed)gun.position.add(delta)
  }
 }
 cache.previous=arms.map(a=>({tip:a.paw.position.clone(),shoulder:a.shoulder.clone(),pole:a.elbow.clone().sub(a.shoulder)}))
}

// A directed cut may be scrubbed backwards, sampled out of order by the
// checker, or played at low FPS. Reconstruct the short warm-up when needed.
let chain352=null;
function sampleChain352(c,index){
 const key=[c.id,wearing.hat,wearing.coat,wearing.bag].join('/');
 if(chain352?.key!==key||index!==chain352.next){
  chain352={key,next:0};
  Object.assign(fieldPose33,{owner:life,kind:null,rise:0,age:0,progress:0});
  handScenes.bagPose=null;
  Object.assign(motion,{x:0,z:0,p:0,t:0,move:0,run:0,low:0,aim:0,armed:0})
 }
 const step=()=>({lift:0,slope:0,roll:0});
 while(chain352.next<=index){
  const n=chain352.next++,t=n/30,dt=1/30;
  const patrol=c.id==='watch352',stride=c.id==='pace352',medic=c.id==='medic352',drill=c.id==='service352';
  const observe=patrol&&n>=18&&n<89;
  const carry=drill||patrol&&!observe;
  const move=stride&&n>5&&n<118,run=move&&n>=33&&n<70,low=stride&&n>=82&&n<132;
  const reload=drill&&n>=39&&n<111?(n-39)/72:-1;
  const aim=drill&&n>=10&&n<131&&reload<0?1:carry?.5:0;
  const inputs={move:+move,run:+run,low:+low,aim,armed:carry?.77:run?.74:0,carry,kit:true,turn:0,step};
  if(!n)Object.assign(motion,{aim,armed:inputs.armed});
  Object.assign(combat,{weapon:1,primary:1,boltU:-1,reloadU:reload,drawU:-1,elevation:0,kick:drill&&n>=27?Math.exp(-(n-27)*.63):0});
  rig.pitch=.09;clock=t;
  pose(dt,inputs);
  const bag=medic&&n<37,wrap=medic&&!bag&&n<105;
  gesture(bag?'bag':wrap?'bandage':null,bag?Math.min(.5,n/86):wrap?(n-36)/68:0,wrap?'bandage':null,t,0,1.6);
  frameFieldPose33(dt,observe?'observe':null,0);
  finishHands352(chain352,dt);
  hero.updateWorldMatrix(true,true)
 }
}
