renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};
sxMute=true;sxPage='';
for(const {name,samples} of motionClipsSX()){
 resetQA();seriesQA('terrain','hero',name);
 for(const p of samples){heroFrame(p);heroQA(p)}
}
const comboQA=(who,states,each)=>{
 const row=resultQA.matrix[who]={states,ordered:0,loops:0};
 for(const from of states)for(const to of states){
  if(from===to)row.loops++;else row.ordered++;
  seriesQA('matrix',who,from+' → '+to);resetQA();each(from,to)
 }
};
comboQA('hero',Object.keys(playerStates),(from,to)=>{
 for(const p of heroEdge(from,to)){heroFrame(p);heroQA(p)}
});
for(const e of sx.units){
 const a=dutyActorsSX.get(e.id);
 comboQA(e.id,dutyStates[e.id],(from,to)=>{
  const unit={...e,x:6.42,z:28.93,yaw:PI};
  a.x=unit.x;a.z=unit.z;a.yaw=unit.yaw;a.down=a.beat=0;
  for(const key of [from,to]){
   for(let i=0;i<21;i++){workerFrame(unit,key,i,21);dutyQA(unit,a)}
  }
 })
}
sx=freshSX();setupDutySX(sx);dynamicSX(sx);resetQA();
const historyQA={},trailQA={};
for(let i=0;i<12125;i++){
 stepSX();drawDutySX(sx,qaDt);
 for(const e of sx.units){
  const state=[e.mode,e.pose,e.riding?'ride':e.gone?'gone':e.sack?'sack':e.speed?'walk':'still'].join('.');
  const rec=historyQA[e.id]??={frames:0,last:'',changes:[],prev:{}};
  if(rec.last!==state){rec.changes.push([i,state]);rec.last=state}
  if(i===0)seriesQA('world',e.id,'timeline');
  groupQA='world';whoQA=e.id;tagQA='timeline';idxQA=i;prevQA=rec.prev;
  dutyQA(e,dutyActorsSX.get(e.id));rec.prev=prevQA;rec.frames++;
  trailQA[e.id]=rec.changes
 }
}
resultQA.world=trailQA;resultQA.lastTick=sx.tick;
studio();
for(let stance=0;stance<3;stance++)for(let i=0;i<window.poses.n;i++){
 for(const cancel of [false,true]){
  if(stance===2&&i!==5&&cancel)continue;
  m6Clear();resetQA();
  const meta=window.poses.fixture([i,stance]),name=meta.id+'/'+stance+(cancel?'/break':'');
  if(meta.blocked){resultQA.checks[name]=meta.checks;continue}
  seriesQA('GSAP','hero',name);
  const frames=[];
  for(let k=0;k<meta.count;k++){
   if(cancel&&k===Math.floor(meta.count*.5))inputSX('KeyW');
   const {info}=window.poses.play(k,false);
   frames.push(info);heroQA(sx.player)
  }
  const max=f=>Math.max(...frames.map(f));
  const checks=cancel?{cancel:!m6Job&&!frames[Math.floor(meta.count*.5)+2].active}:{
   arms:max(f=>f.links)<1e-5,fixedBody:max(f=>f.drift)<.00001&&max(f=>f.shift)<=.301,
   ray:!frames.some(f=>f.occluder),stance:frames.every(f=>f.stance===stance),
   ...(stance===2?{stationary:frames.every(f=>!f.active||f.paper.every((n,i)=>Math.abs(n-frames[0].paper[i])<1e-5)),
   reads:!frames[0].gainedRoad&&frames.at(-1).gainedRoad}:{grip:frames.filter(f=>f.active&&f.grip<.148).length>=2}),
   gun:!frames.some(f=>f.gun),release:!frames.at(-1).active&&frames.at(-3).active,
   finite:frames.every(f=>[...f.hands.flat(),...f.lens].every(Number.isFinite))
  };
  resultQA.checks[name]=checks
 }
}
// EXTRA QA
report(resultQA)
