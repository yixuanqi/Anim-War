// node ridge-choice14.cjs --file=baseline/D12/index.html --fps=15 --phase=0,13 --route=road,drain
// node ridge-choice14.cjs --file=dist/index.html --fps=30 --phase=0,13,26,39,52,65 --hp=72,34
// Optional --choice=aidEast,aidWest,directWest,waitWest --out=qa/41d14/choice-test.json
// Fresh game per row. No snapshot restoration, injected reports, or rewritten actor state.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {isDeepStrictEqual}=require('node:util');
const sha=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
const args=process.argv.slice(2),opt=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const list=(k,def)=>[...new Set((opt(k)??opt(k+'s')??def).split(','))];
const fps=Number(opt('fps')||15),phases=list('phase','0').map(Number),hps=list('hp','72').map(Number);
const routes=list('route','road,drain'),all=['aidEast','aidWest','directWest','waitWest'],choices=list('choice',all.join(','));
assert([15,30].includes(fps),'fps must be 15 or 30');
assert(phases.every(p=>Number.isFinite(p)&&p>=0&&p<78),'Use a start phase in [0,78)');
assert(hps.every(h=>h===72||h===34),'Use 72 or 34 HP');
assert(routes.every(k=>['road','drain'].includes(k))&&choices.every(k=>all.includes(k)),'Unknown route or choice');
const file=path.resolve(__dirname,opt('file')||'dist/index.html');
const spec=JSON.parse(fs.readFileSync(path.join(path.dirname(file),'ridge-build.json'),'utf8'));
const digest=()=>sha(fs.readFileSync(file)),sha256=digest();
assert.equal(sha256,spec.sha256,'HTML does not match the build manifest');
const frozen='d152c8d860b2993e05c6bdee1d4cfcf425bf1cf22ee33fdca23604b8e66710c9';
if(spec.version==='P4.1-D1.2'||path.basename(path.dirname(file))==='D12')assert.equal(sha256,frozen);
const dir=path.join(__dirname,'qa','41d14');
const tag=[sha256===frozen?'D12':sha256.slice(0,8),fps,routes.join('-'),'p'+phases.join('-'),'h'+hps.join('-'),
 choices.length===4?'paired':choices.join('-')].join('-');
const out=path.resolve(__dirname,opt('out')||path.join(dir,'choice-'+tag+'.json'));
assert(path.dirname(out)===dir&&/^choice[-A-Za-z0-9_.]*\.json$/.test(path.basename(out)),'Use qa/41d14/choice*.json');
process.argv=[process.execPath,__filename,'--release','--file='+file,'--fps='+fps];
const {code,context}=require('./p3test.cjs');
// Fixed scene coordinates. The westbound road cut is the existing left-plan approach.
const paths={
 road:[[2.6,-34],[2.6,-53],[9.8,-62],[9.8,-106],[-14,-129],[-14,-135],[-3,-135]],
 drain:[[10,-27],[25,-26],[44,-34],[59,-59],[59,-81],[59,-103,'low'],[73,-111],[72,-133],
  [57,-140],[48,-140],[47.6,-134.2,'cache'],[36,-135],[23,-135],[12,-135],[-3,-135]],
 east:[12,-161],west:[-34,-171]
};

async function replay(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 const {route,phase,hp,choice}=trial,paths=choicePaths;
 if(phase===0||phase===26){
  $('#mode41C').click();
  if(hp===34)$('#startHP41').click();
  if(phase===26)$('#startTime41').click();
  $('#enter41').click()
 }else startRidge41('C',phase,hp);
 const r=ridge41,units=front31.ai.units,guards=alive41(),n=units[8],actors=front31.actors;
 assert.deepEqual([r.status,r.mode,r.phase,life.hp,player.x,player.z,guards.length],['play','C',phase,hp,-3,-26,6]);
 const q=x=>+x.toFixed(4),now=()=>q(r.elapsed),pos=e=>e?[q(e.x),q(e.z)]:null;
 const name=id=>duty41[id-6]?.[0],dist=(e,p)=>Math.hypot(e.x-p[0],e.z-p[1]);
 const stamps=[],events=[],orders=[],hits=[],trail=[],inputs=[],history=[];
 const record=(event,more={})=>events.push({event,t:now(),p:pos(player),n3:pos(n),...more});
 const counters=()=>({visible:0,confirmed:0,aimed:0,n3Visible:0,n3InView:0,byGuard:{}});
 const before=counters(),after=counters();
 const rounded=c=>JSON.parse(JSON.stringify(c,(_,v)=>typeof v==='number'?q(v):v));
 const snap=()=>({t:now(),p:pos(player),hp:q(life.hp),bandages:getQty('bandage'),bleeding:!!life.bleeding,
  energy:q(life.energy),wet:q(body34().wet),trek:q(life.trek),crossing:r.crossing,helped:r.aid.helped,taken:r.aid.taken,
  n3:pos(n),n3Mode:n.mode,n3Sees:!!n.sees,status:r.status,shots:r.shots,enemyShots:actors.reduce((s,a)=>s+a.shots,0)});
 const mark=label=>{const s={label,...snap()};stamps.push(s);return s};
 let frames=0,maxStep=0,block=null,decision=null,stop=null,gate=null,yard=null,signal=null,contact=null;
 let lastRelay=null,order=null,lastState='',previousMode='',previousSight='',lastCue='',inView=false;
 let firstFlag=null,firstRadio=null,depart=null,committed=null,nextSample=0,priorAid=false;
 let delivered=null,decisionTip=null,reports=[],lastReport='';
 const raised=new Map(),firstSeen={},seenByGuard={};
 function watchRelay(){
  const b=r.relay;
  if(lastRelay!==b){
   if(lastRelay){
    record(lastRelay.sent?'expired':'cancelled',{sender:name(lastRelay.sender),wing:lastRelay.wing});
    if(lastRelay.sent&&order)order.expired=now()
   }
   if(b)record('pending',{sender:name(b.sender),wing:b.wing,bell:q(b.bell),from:pos(units[b.sender])});
   lastRelay=b;lastState=''
  }
  if(b?.sent&&!lastState){
   const start=pos(actors[n.id].before);
   order={wing:b.wing,sender:name(b.sender),id:b.sender,sent:now(),until:q(b.until),start,
    requested:pos(b.requested||b.post),assigned:pos(b.post),depart:null,arrival:null,actualArrival:null,
    left:null,expired:null,returned:null,state:b.orderState||'legacy',reason:b.reason||'',legs:[]};
   orders.push(order);
   record('sent',{sender:order.sender,wing:b.wing,from:pos(units[b.sender]),requested:order.requested,until:order.until})
  }
  if(b?.sent){
   const index=b.leg??0;
   let leg=order.legs.at(-1);
   if(!leg||leg.index!==index){
    leg={index,start:now(),requested:pos(b.requested||b.post),assigned:pos(b.post),
     arrival:null,actualArrival:null,watching:null,left:null};
    order.legs.push(leg)
   }
   const key=JSON.stringify([index,b.orderState,b.reason,pos(b.post)]);
   if(key!==lastState){
    lastState=key;order.state=b.orderState||'legacy';order.reason=b.reason||'';leg.assigned=pos(b.post);
    if(index===0)order.assigned=leg.assigned;
    if(order.state==='watching')leg.watching=now();
    record('order',{index,state:order.state,reason:order.reason,requested:leg.requested,post:leg.assigned})
   }
   if(order.state!=='declined'&&order.state!=='cancelled'&&n.mode==='patrol'){
    if(order.depart===null&&dist(n,order.start)>1){order.depart=now();record('departed')}
    if(leg.requested&&leg.arrival===null&&dist(n,leg.requested)<=.55){
     leg.arrival=now();if(index===0)order.arrival=now();
     record('arrivedRequested',{index,post:leg.requested})
    }
    if(leg.assigned&&leg.actualArrival===null&&dist(n,leg.assigned)<=.55){
     leg.actualArrival=now();leg.reached=pos(n);
     if(index===0){order.actualArrival=now();order.reached=leg.reached}
     record('arrivedAssigned',{index,post:leg.assigned})
    }
   }
  }
  for(const leg of order?.legs||[])if(leg.reached&&leg.left===null&&dist(n,leg.reached)>1){
   leg.left=now();if(leg.index===0)order.left=now();record('leftPost',{index:leg.index})
  }
  if(order?.expired&&order.returned===null&&n.mode==='patrol'&&dist(n,pos(post41(n.id)))<=.55){
   order.returned=now();record('returned')
  }
 }
 // Observe each of the game's own 30 Hz AI ticks, including both steps at 15 fps.
 // The wrapper forwards all arguments and the return value unchanged.
 const tick=tickField31;
 tickField31=function(dt){
  const previousHP=life.hp,shots=guards.map(e=>actors[e.id].shots);
  const result=tick(dt);
  if(!(dt>0))return result;
  const c=decision?after:before,seeing=guards.filter(e=>e.hp>0&&e.sees);
  if(seeing.length)c.visible+=dt;
  if(seeing.some(e=>e.hot))c.confirmed+=dt;
  if(seeing.some(e=>e.mode==='aim'))c.aimed+=dt;
  if(n.hp&&n.sees)c.n3Visible+=dt;
  for(const e of seeing){
   const id=name(e.id);
   seenByGuard[id]??=now();c.byGuard[id]=(c.byGuard[id]||0)+dt;
   if(e.mode==='aim'&&e.windup>0&&!raised.has(id))raised.set(id,now())
  }
  const who=seeing.map(e=>name(e.id)).join(',');
  if(who!==previousSight){previousSight=who;record('seen',{who})}
  if(n.mode!==previousMode){previousMode=n.mode;record('n3Mode',{mode:n.mode,source:n.source})}
  watchRelay();
  const fired=guards.filter((e,i)=>actors[e.id].shots>shots[i]);
  if(fired.length){
   const shot={t:now(),p:pos(player),loss:q(previousHP-life.hp),hp:q(life.hp),shooters:fired.map(e=>{
    const id=name(e.id),raise=raised.get(id)??null;
    return {id,from:pos(e),distance:q(gapTo(e)),firstSeen:seenByGuard[id],firstInView:firstSeen[id]??null,
     raise,aimLead:raise===null?null:q(now()-raise),lane:openLane353(e,units,e.x,e.y,e.z,playerPoint31())}
   })};
   record('shot',shot);if(shot.loss>0)hits.push(shot)
  }
  for(const e of guards)if(e.mode!=='aim'||!e.windup)raised.delete(name(e.id));
  if(!gate&&player.z< -93){gate={t:now(),p:pos(player),hp:q(life.hp),low:params.crouch};record('gate')}
  if(!yard&&area41()==='北院'){yard={t:now(),p:pos(player)};record('yard')}
  if(!contact&&seeing.some(e=>e.hot))contact=now();
  if(r.elapsed>=nextSample-1e-7){
   trail.push([now(),...pos(player),q(life.hp),...pos(n),q(n.yaw),n.mode,who]);
   nextSample+=.5
  }
  return result
 };
 function visible(point){
  const p=point.clone().project(camera);
  return p.z>=0&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&vision353(camera.position,point)
 }
 function step(){
  const start=pos(player),t=r.elapsed;
  assert(queue.length,'RAF stopped');queue.shift()(last+1000/fps);frames++;
  assert(Number.isFinite(player.x+player.z+n.x+n.z+life.hp+r.elapsed));
  maxStep=Math.max(maxStep,dist(player,start));
  if(!decision)history.push([r.elapsed,player.x,player.z,life.hp,getQty('bandage'),n.x,n.z,n.yaw,n.mode]);
  if(r.status!=='play')return;
  let seen=false;
  for(const e of guards){
   const id=name(e.id);
   if(!e.hp||!actors[e.id].actor.root.visible||e!==n&&firstSeen[id]!=null)continue;
   if(visible(V(e.x,e.y+1.94,e.z))){firstSeen[id]??=now();if(e===n)seen=true}
  }
  if(seen)(decision?after:before).n3InView+=r.elapsed-t;
  if(inView!==seen){inView=seen;record('n3View',{seen})}
  const cue=$('#call41').hidden?'':$('#call41').textContent;
  if(cue!==lastCue){lastCue=cue;record('cue',{cue})}
  if(r.aid.report){
   const report=JSON.stringify(r.aid.report);
   if(!delivered)delivered={at:r.aid.at,report:r.aid.report,line:intelLine414(),call:cue};
   assert(r.aid.helped&&report===JSON.stringify(delivered.report),'report followed the guard');
   const msg=cue+' / '+$('#distance41').textContent.replace(/\d+/g,'');
   if(msg!==lastReport){reports.push({t:now(),msg});lastReport=msg}
  }else assert(!r.aid.helped&&!intelLine414());
  const alert=$('#assist41').hidden?'':$('#assist41').textContent;
  if(!firstRadio&&focusAid41(12)===relayMan41&&alert){firstRadio=now();record('radioPrompt',{alert})}
  if(!signal&&focusAid41(2.8)===relayMan41){signal=now();record('inRange',{alert})}
  if(!firstFlag&&propsAid41.pole.visible&&visible(V(eastFlag41.x,land(eastFlag41.x,eastFlag41.z)+3.3,eastFlag41.z))){
   firstFlag=now();record('eastFlagView')
  }
  if(!committed&&r.aid.helped){committed=now();record('rescued',{gameStamp:q(r.aid.at),bandages:getQty('bandage')})}
  const aid=!!task?.aid41;
  if(priorAid&&!aid&&!r.aid.helped)record('interrupted',{bandages:getQty('bandage')});
  priorAid=aid
 }
 const wait=s=>{for(let i=0;i<Math.round(fps*s)&&r.status==='play';i++)step()};
 function press(code){
  inputs.push([frames,code]);
  const e={code,preventDefault(){}};
  window.onkeydown(e);window.onkeyup(e)
 }
 function release(){inputs.push([frames,'up']);stick.onpointerup()}
 function walk(x,z,action){
  if(params.crouch!==(action==='low')){inputs.push([frames,'duck']);$('#duck').click()}
  let best=Infinity,stall=0;
  while(r.status==='play'){
   const dx=x-player.x,dz=z-player.z,len=Math.hypot(dx,dz);
   if(len<=.64)break;
   if(len<best-.018){best=len;stall=0}else stall++;
   if(stall>30||frames>=fps*155){
    block={target:[x,z],p:pos(player),t:now(),cause:stall>30?'blocked':'timeout'};record('blocked',block);break
   }
   const c=Math.cos(rig.rot),s=Math.sin(rig.rot);
   const ev={pointerId:4,clientX:60+47*(dx*c-dz*s)/len,clientY:60+47*(dx*s+dz*c)/len};
   inputs.push([frames,padID===null?'down':'move',ev.clientX,ev.clientY]);
   if(padID===null)stick.onpointerdown(ev);else stick.onpointermove(ev);
   for(let i=0;i<fps/15&&r.status==='play';i++)step()
  }
  if(r.status==='play'&&!block)mark(action||[x,z].join(','))
 }
 queue.shift()(1);mark('start');
 // The low-HP drain start can spend the first dressing and replace it at the yard.
 // The road run retains its only dressing for the four-way comparison.
 if(route==='drain'&&hp===34){press('KeyB');wait(2.4);mark('self')}
 for(const point of paths[route]){
  walk(...point);
  if(r.status!=='play'||block)break;
  if(point[2]==='cache'){
   release();wait(.4);
   if(r.status==='play'){press('KeyF');wait(.4);mark('picked')}
  }
  if(r.status!=='play')break
 }
 release();wait(.4);
 const prefix={frames,inputSHA256:hashChoice(JSON.stringify(inputs)),stateSHA256:hashChoice(JSON.stringify(history))};
 const approach=mark('approach');
 const fail=r.status!=='play'?r.status:block?block.cause:r.crossing!==route?'wrong-crossing':
  focusAid41(2.8)!==relayMan41?'out-of-range':!getQty('bandage')?'no-bandage':
  !orders.length?'no-report':orders[0].wing!==route?'wrong-report':null;
 const help=choice==='aidEast'||choice==='aidWest',target=choice==='aidEast'?'east':'west';
 if(!fail){
  decisionTip={state:$('#state31').textContent,tip:$('#tip31').textContent,risk:$('#assist41').dataset.risk};
  decision=approach;decision.prompt=$('#assist41').textContent;
  if(help){press('KeyF');priorAid=!!task?.aid41;record('aidStart',{started:priorAid})}
  if(choice!=='directWest')wait(2.4);
  if(r.status==='play'&&(!help||r.aid.helped)){
   depart=mark('turn-'+target);
   walk(...paths[target]);release()
  }else stop=r.status!=='play'?r.status:'rescue-interrupted'
 }
 const end=snap(),won=!fail&&!stop&&r.status==='won'&&dist(player,paths[target])<=4.01;
 const status=fail?'approach-failed':won?'won':'choice-failed';
 if(!won)stop=fail||stop||block?.cause||(r.status==='play'?'flag-not-accepted':r.status);
 const reason=r.attempts[0]?.reason||null;
 const problems=[];
 if(maxStep>5/fps+.001)problems.push('displacement');
 if(r.shots)problems.push('unexpected player shot');
 if(!fail&&end.bandages!==decision.bandages-Number(end.helped))problems.push('bandage accounting');
 if(!fail&&!help&&end.helped)problems.push('unrequested rescue');
 if(!fail&&help&&won&&!end.helped)problems.push('rescue missing');
 return {...trial,status,stop,reason,won,frames,maxStep:q(maxStep),prefix,gate,yard,contact,signal,firstRadio,firstFlag,
  firstSeen,seenByGuard,orders,approach,decision,committed,depart,end,target,block,hits,
  before:rounded(before),after:decision?rounded(after):null,visibleSeconds:q(before.visible+after.visible),
  elapsedAfter:decision?q(end.t-decision.t):null,lossAfter:decision?q(decision.hp-end.hp):null,
  stamps,events,trail,problems,delivered,decisionTip,reports}
}

async function main(){
 const report={version:spec.version,sha256,gameSourceSha256:sha(code),scriptSHA256:sha(fs.readFileSync(__filename)),
  fps,seed:123,mode:'C',phases,hps,routes,choices,paths,
  method:'Fresh runs. Menu for phase 0/26, otherwise standard startRidge41 parameters. Seeded Math.random. Production input, patrol, collision, damage and RAF loop. Simulated DOM, RAF time, storage, sound and rendering. Read-only post-tick observation at 30 Hz. No game-state edits.',
  policy:'Full stick at 15 Hz, tolerance 0.64 m. Drain uses crouch through culvert, then F at cache. Only the 34 HP drain start uses B before departure. All release for 0.4 s at the radio. Aid branches use F and wait 2.4 s. Direct west leaves immediately. Wait west holds 2.4 s without F. No shooting or retries.',
  timing:'All t values are absolute in-game seconds from spawn. Phase offsets the patrol clock only. Arrival within 0.55 m, departure over 1 m. Top-level order arrival and left refer to leg zero. See legs for each requested and actual post. Null means not observed before the run ended.',
  exposure:'visible counts seconds seen by at least one living guard (union of e.sees). confirmed also requires hot. aimed requires aim mode. n3Visible is exposure to N3. n3InView and firstSeen estimate projected heads and clear camera rays at render frequency, not human perception.',
  trailColumns:['elapsed_s','player_x','player_z','hp','n3_x','n3_z','n3_yaw','n3_mode','seen_by'],
  results:[],pairs:[],complete:false};
 function make(trial){
  let seed=report.seed;
  const math=Object.create(Math),data=new Map();
  math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return {...context(),Math:math,location:{search:''},trial,choicePaths:paths,hashChoice:sha,
   localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)}}
 }
 const run=Function(...Object.keys(make({})),code+'\nreturn ('+replay.toString()+')()');
 fs.mkdirSync(dir,{recursive:true});
 function save(){
  assert.equal(digest(),sha256,'HTML changed during run');
  fs.writeFileSync(out,JSON.stringify(report)+'\n')
 }
 for(const route of routes)for(const phase of phases)for(const hp of hps){
  const group=[];
  for(const choice of choices){
   const row=await run(...Object.values(make({route,phase,hp,choice})));
   report.results.push(row);group.push(row);
   const a=row.orders[0];
   console.log(fps,route,phase,hp,choice,a?.sender,a?.sent,a?.arrival,row.decision?.t,row.status,row.stop,
    row.end.t,row.end.hp,row.end.bandages,row.after?.visible,row.delivered?.line||row.decisionTip?.risk||'-',row.problems.join(','))
  }
  const problems=group.flatMap(r=>r.problems);
  if(group.some(r=>!isDeepStrictEqual(r.prefix,group[0].prefix)||!isDeepStrictEqual(r.approach,group[0].approach)))
   problems.push('prefix mismatch');
  const held=group.filter(r=>r.choice!=='directWest'&&r.depart);
  if(held.some(r=>r.depart.t!==held[0].depart.t))problems.push('unequal dwell');
  const comparable=group.every(r=>r.decision)&&!problems.length&&choices.length===4;
  report.pairs.push({route,phase,hp,comparable,problems,approachFailure:group[0].decision?null:group[0].stop,
   outcomes:group.map(r=>({choice:r.choice,status:r.status,stop:r.stop,hp:r.end.hp,bandages:r.end.bandages,
    visibleAfter:r.after?.visible??null,elapsedAfter:r.elapsedAfter}))});
  save()
 }
 report.complete=report.results.length===routes.length*phases.length*hps.length*choices.length;
 report.failures=report.results.filter(r=>!r.won).map(({route,phase,hp,choice,status,stop})=>({route,phase,hp,choice,status,stop}));
 save();console.log(path.relative(__dirname,out),report.pairs.length,'groups,',report.failures.length,'failed runs');
 assert(report.complete&&report.pairs.every(g=>!g.problems.length),'Recorded validation errors in '+out)
}
main().catch(e=>{console.error(e);process.exitCode=1});
