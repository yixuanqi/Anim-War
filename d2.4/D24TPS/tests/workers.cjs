// Supplement the main matrix with elapsed-time-normalized duty poses, lifecycle
// probes and live AI shots. Exercise the same standalone build a user opens.
const {read,run}=require('./rig.cjs');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const html=read('dist/Anim-War-Motion-AB.html');
const sha256=crypto.createHash('sha256').update(html).digest('hex');
const file=path.join(__dirname,'../reports/workers.json');
const save=data=>fs.writeFileSync(file,JSON.stringify({sha256,...data},null,2));

function workerChecks(){
 const result={frames:0,failed:0,perHz:{},liveShots:[],switches:0};
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 function transforms(actor){
  const v=[];
  actor.root.traverse(n=>v.push(...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray(),+n.visible));
  check(v.every(Number.isFinite),'invalid transform on '+actor.root.name);
  return JSON.stringify(v)
 }
 sx=freshSX();setupDutySX(sx);sxPage='';sxMute=true;setMotionVersionSX(true);
 check(motionPassSX.worker&&sx.units.length===Object.keys(dutyStates).length,'missing duty actors');
 for(const hz of [20,30,60]){
  const group=hz+'Hz',n=Math.round(.7*hz),rate=30/hz;
  const row=result.perHz[hz]={actors:{},frames:0,failed:0,fire:0,down:0,hidden:0,freeze:0,zero:0,max30Hz:{}};
  for(const unit of sx.units){
   const {id}=unit,states=dutyStates[id],a=dutyActorsSX.get(id);
   check(a&&states?.length,'missing actor or actions for '+id);
   const counts=row.actors[id]={loops:0,edges:0,frames:0};
   for(const from of states)for(const to of states){
    if(from===to)counts.loops++;else counts.edges++;
    const transition=from+' -> '+to,tag=group+'/'+id+'/'+transition;
    const e={...unit,x:6.42,z:28.93,yaw:Math.PI};
    a.x=e.x;a.z=e.z;a.yaw=e.yaw;a.down=a.beat=0;
    resetMotionSX();seriesQA(group,id,transition);
    let prev=null;
    for(const key of [from,to])for(let j=0;j<n;j++){
     workerFrame(e,key,j,n,1/hz);dutyQA(e,a,rate);
     row.frames++;counts.frames++;result.frames++;
     if(!a.root.visible){
      check(!actorTrailSX.has(a),tag+' retains hidden actor');
      prev=null;row.hidden++;continue
     }
     if(key==='fire'){
      row.fire++;
      check(e.mode==='contact'&&a.rifle.visible,tag+' empty-handed fire at '+(idxQA-1))
     }
     if(key==='down'){
      row.down++;
      check(!a.rifle.visible&&a.arms.every(r=>r.paw.visible),tag+' dead weapon/glove at '+(idxQA-1))
     }
     if(e.role==='guard'&&e.hp>0&&(e.mode!=='duty'||!['hammer','tie','bear'].includes(e.pose))){
      check(a.rifle.visible,tag+' rifle missing at '+(idxQA-1))
     }
     // The main checker compares raw deltas with dt-scaled limits. Record the
     // equivalent distance per 1/30 s here, keeping the original 30 Hz limits.
     const wrists=a.arms.map(({fore})=>pointQA(fore,.218,.085,1));
     const head=a.head.position.clone().applyQuaternion(a.body.quaternion).add(a.body.position);
     if(prev){
      const record=(name,value,limit)=>{
       check(Number.isFinite(value)&&value<=limit,tag+' '+name+' at '+(idxQA-1)+' = '+value);
       if(!row.max30Hz[name]||row.max30Hz[name].value<value)
        row.max30Hz[name]={value,limit,id,transition,frame:idxQA-1}
      };
      record('skull.snap',head.distanceTo(prev.head)/rate,.31);
      wrists.forEach((w,i)=>record('hand.snap',w.distanceTo(prev.wrists[i])/rate,.245));
      if(e.role==='patient'&&key==='down'&&j>0){
       check(a.body.position.distanceTo(prev.pos)<=.0001,tag+' breathing after death');
       row.freeze++
      }
     }
     prev={head,wrists,pos:a.body.position.clone()};
     if(j===2){
      const before=transforms(a),members=sx.units;
      sx.units=[e];drawDutySX(sx,0);drawDutySX(sx,0);sx.units=members;
      check(before===transforms(a),tag+' zero-step drift');row.zero++
     }
    }
   }
   check(counts.frames===2*n*states.length**2&&counts.loops===states.length,id+' incomplete transitions')
  }
  row.failed=resultQA.groups[group].failed;
  check(row.frames===resultQA.groups[group].frames&&
   [row.fire,row.down,row.hidden,row.freeze,row.zero].every(v=>v>0),group+' empty coverage')
 }
 // Direct handoffs at 60 Hz. The first clip used to exceed the 24.5 cm
 // normalized limit on its second walking frame. Keep it independently replayable.
 result.rapid=[];
 for(const [name,offset,steps] of [
  ['fire-tie-run-walk',6,[['fire',5],['tie',7],['run',1],['walk',2]]],
  ['hammer-bear-contact',0,[['hammer',7],['bear',5],['bear',3],['contact',1]]]
 ]){
  sx=freshSX();sx.sec=offset/60;
  const e=sx.units.find(v=>v.role==='guard');
  Object.assign(e,{x:6.42,z:28.93,yaw:Math.PI});setupDutySX(sx);resetMotionSX();
  const a=dutyActorsSX.get(e.id);
  seriesQA('rapid',e.id,name);
  let last=null,peak=0,frame=0;
  for(const [key,n] of steps)for(let j=0;j<n;j++){
   workerFrame(e,key,j,Math.max(2,n),1/60);dutyQA(e,a,.5);
   const hands=a.arms.map(({fore})=>pointQA(fore,.218,.085,1));
   if(last){
    const value=2*Math.max(...hands.map((h,i)=>h.distanceTo(last[i])));
    if(value>peak){peak=value;frame=idxQA-1}
   }
   if(key==='fire')check(a.rifle.visible,'rapid switch unarmed fire');
   last=hands
  }
  check(peak>0&&peak<=.245,'rapid switch '+name+' '+peak);
  result.rapid.push({name,offset,steps,hz:60,frames:idxQA,peak,frame})
 }
 // Set an initial job and nearby player, then let the full level decide when
 // the guard notices, confirms and fires. No scripted flash or timer override.
 for(const pose of ['hammer','bear','tie']){
  sx=freshSX();sxPage='';sxLog.length=0;
  const e=sx.units.find(v=>v.role==='guard');
  Object.assign(e,{x:6.42,z:28.93,yaw:Math.PI,pose});
  Object.assign(sx.player,{x:6.42,z:27.43,yaw:0,aim:1,prone:0,stance:0,pain:0});
  setupDutySX(sx);dynamicSX(sx);resetMotionSX();
  const a=dutyActorsSX.get(e.id);
  seriesQA('live',e.id,pose);
  drawDutySX(sx,SX_STEP);dutyQA(e,a);
  check(!a.rifle.visible&&(pose!=='hammer'||a.hammer?.visible),pose+' not working');
  let shot=false;
  for(let j=1;j<=100&&!shot;j++){
   stepSX();drawDutySX(sx,SX_STEP);dutyQA(e,a);
   if(e.shots){
    const events=sxLog.filter(v=>['notice','confirm','shot'].includes(v.type)&&
     (v.detail===e.id||v.detail?.who===e.id)).map(v=>[v.type,v.tick]);
    check(events.map(v=>v[0]).join(',')==='notice,confirm,shot'&&events.at(-1)[1]===sx.tick,
     pose+' missing notice/confirmation/shot');
    check(a.rifle.visible&&e.flash>0,pose+' no rifle during live shot');
    result.liveShots.push({pose,events,rifle:a.rifle.visible,flash:e.flash});shot=true
   }
  }
  check(shot,pose+' live shot not reached')
 }
 // The temporary hammer must survive a missing crew member, and disappear
 // on return to A without altering any world or serialized gameplay field.
 sx=freshSX();setupDutySX(sx);resetMotionSX();
 const guard=sx.units.find(e=>e.role==='guard'),a=dutyActorsSX.get(guard.id);
 dutyActorsSX.delete(sx.units.find(e=>e.role==='driver').id);
 for(const key of ['hammer','tie','bear','fire','hurt','down']){
  workerFrame(guard,key,1,30);
  const before=JSON.stringify(sx);
  setMotionVersionSX(false);drawDutySX(sx,0);
  check(!a.loanHammerSX&&!a.hammer&&!actorTrailSX.has(a),'A residuals '+key);
  setMotionVersionSX(true);drawDutySX(sx,0);
  check(key!=='hammer'||a.hammer?.visible,'B missing relief hammer');
  check(before===JSON.stringify(sx),'world drift on '+key);
  result.switches+=2
 }
 result.failed=resultQA.failed;result.faults=resultQA.faults;result.groups=resultQA.groups;
 report(result)
}
const content=[read('motion/catalog.js'),read('motion/check.js'),'('+workerChecks.toString()+')()'].join('\n');
try{
 let complete=false;
 run(html,content,{report:v=>{
  save(v);complete=true;
  if(v.failed){console.error('Duty checker failures',v.faults);process.exitCode=1}
  else console.log('PASS worker rates:',v.frames,'synthetic frames,',v.liveShots.length,'live shots,',v.switches,'switches')
 }});
 if(!complete)throw Error('Worker report missing')
}catch(e){
 save({failed:1,error:e.message});console.error(e.stack?.slice(0,850));process.exitCode=1
}
