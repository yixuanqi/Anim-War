// Three soldiers from the reserve platoon. Each slot has its own physical
// destination. Nobody is moved by the camera, a tutorial or a player trigger.
const reserve71=[
 ['officer7','岚川','guard',-16,8.25,-PI/2,'少尉'],
 ['corporal7','岩松','guard',-18.5,6.56,1.0,'下士'],
 ['scout7','小苇','guard',-18.5,10.06,2.18,'列兵']
];
const service71={
 guard:['中士','警卫班长'],relief7:['列兵','警卫'],driver:['下士','驾驶员'],
 man:['列兵','辎重兵'],oak:['上等兵','押运兵'],clerk:['下士','军需员'],
 patient:['列兵','伤员'],west24:['上等兵','观察哨'],east24:['列兵','桥头哨'],
 check24:['中士','查验班长'],receive24:['上等兵','接车员'],north24:['列兵','伤员'],
 relay24:['下士','驾驶员'],cook7:['上等兵','炊事兵'],medic7:['下士','卫生兵'],
 officer7:['少尉','排长'],corporal7:['下士','副班长'],scout7:['列兵','侦察兵']
};
function assignService71(d){
 for(const e of d.units){
  const [rank,post]=service71[e.id];
  e.rank7=rank;e.specialty7=post;
  e.detail7=reserve71.some(row=>row[0]===e.id)?'机动班':
   e.watch24?'桥头哨所':e.role==='guard'?'警卫班':'辎重队'
 }
 d.column71={phase:'brief',lead:'officer7',detached:'',since:0,ready:0,turn:0,departed:0,arrived:0}
}
// rally first, then move in parallel files along the west side of the grain store.
// Positions on the approaches deliberately stay south of the river.
const orders71={
 brief:['lane',420,'交代巡防路线',[[-16,8.25,-1.57],[-18.5,6.56,1],[-18.5,10.06,2.18]]],
 lane:['orchard',36,'沿柴房外侧集合',[[-27.9,8.25,PI],[-25.8,6.56,PI],[-30.1,10.06,PI]]],
 orchard:['sweep',240,'查探果园',[[-27.9,-2,3.1],[-25.8,-1.2,1.6],[-30.1,-3.3,-1.4]]],
 sweep:['reserve',300,'巡查西侧石墙',[[-28,-11,1.7],[-25.5,-10.6,1.1],[-30.5,-12.6,-2.4]]],
 reserve:['round',600,'轮流休整',[[-27.9,4.6,-2],[-25.8,5.2,1.8],[-30.1,5.7,-1]]],
 round:['sweep',210,'巡视柴房后路',[[-27.9,-4,2.8],[-25.8,-4.7,1.5],[-30.1,-2.3,-1.6]]],
 muster:['road',150,'收拢队形',[[-28,-12.8,-1.6],[-25.8,-10.4,-1.6],[-30.2,-15,-1.6]]],
 road:['cover',15,'沿横路向西增援',[[-38,-12.8,PI],[-35.3,-10.4,PI],[-41.4,-15,PI]]],
 cover:['front',80,'沿矮墙交替掩护',[[-38,-22.8,PI],[-35.3,-19.6,-1.5],[-43.1,-22.5,PI]]],
 front:['hold',1,'驰援西桥南岸',[[-39,-28.6,2.9],[-34.6,-26.5,2.45],[-48.75,-28.8,-2.4]]]
};
function validColumn71(d){
 const q=d.column71;
 return q&&Object.hasOwn(orders71,q.phase)&&
  (q.detached===''||q.detached==='corporal7')&&
 (q.lead===''||reserve71.some(([id])=>id===q.lead))&&
  ['since','ready','turn','departed','arrived'].every(k=>Number.isSafeInteger(q[k])&&q[k]>=0&&q[k]<=d.tick)&&
  (!q.arrived||q.departed&&q.arrived>=q.departed)&&
  (!!q.departed===['road','cover','front'].includes(q.phase))&&
  (!q.arrived||q.phase==='front')&&
  d.units.every(e=>e.rank7===service71[e.id]?.[0]&&e.specialty7===service71[e.id]?.[1])
}
function order71(d,phase,leader,words){
 const q=d.column71;
 q.phase=phase;q.ready=0;q.since=d.tick;
 if(phase==='reserve')q.turn++;
 if(phase==='road')q.departed=d.tick;
 if(words)report7(d,leader,phase,words)
}
function tickColumn71(d,dt){
 const q=d.column71,team=d.units.slice(15,18),deputy=team[1];
 // When both gate sentries fall, a returning patrol can discover the loss
 // during its local rounds. The detached soldier no longer marches west.
 const available=e=>presentDutySX(e)&&e.id!==q.detached;
 if(q.ready>=90&&!q.detached&&!q.departed&&freeDutySX(deputy)&&freeDutySX(team[0])&&
    !presentDutySX(d.units[0])&&!presentDutySX(d.units[14])&&
    (q.phase==='reserve'||q.phase==='brief')&&gapSX(team[0],deputy)<5&&
    gapSX(team[0],d.units[0])<37&&gapSX(team[0],d.units[14])<37){
  q.detached=deputy.id;deputy.post=0;deputy.wait=0;deputy.nav=null;
  report7(d,team[0],'detach','「院门没人应声。岩松，你回去守住院门。」')
 }
 if(q.detached&&freeDutySX(deputy)){
  shiftDutySX(deputy,dt,[[8.25,3,1.55,12],[8,-6,-2.2,10],[8.25,3,.4,8]],'代守院门','watch')
 }
 const leader=team.find(available);
 if(!leader){q.lead='';return}
 if(q.lead!==leader.id){
  q.lead=leader.id;q.ready=0;
  report7(d,leader,'takeover','「我来领路。先把人集合起来。」')
 }
 const forward=['muster','road','cover','front'].includes(q.phase);
 // The regiment stages its reserve when the convoy clears the yard. If it is
 // delayed or lost, the sound of the battle is the second call to assemble.
 if(!forward&&(d.truck.route24||d.river.fightAt>=0||d.river.phase==='broken')&&freeDutySX(leader))
  order71(d,'muster',leader,'「二连来令，西口集合！横路给车队让开。」');
 const [next,delay,job,slots]=orders71[q.phase];
 let together=true;
 for(const [i,e] of team.entries()){
  if(!available(e))continue;
  if(!freeDutySX(e)){together=false;continue}
  const [x,z,dir]=slots[i];
  const resting=q.phase==='reserve'&&i===(q.turn+Math.floor(q.ready/200))%3;
  const hold=q.arrived>0,brief=q.phase==='brief';
  const holding=hold||q.phase==='muster'&&q.ready>delay;
  const jobText=brief?(leader===e?'分派西路巡防':'听取巡防路线'):
   hold?['把守桥头','照应右侧河滩','观察涉水口'][i]:
   resting?'靠树歇脚':holding?'等候前线信号':q.phase==='reserve'?'掩护休息的同伴':job;
  const speed=q.departed&&!hold?2.92:1.72;
  const face=holding?dir+.51*sin(d.sec*.57+i*2.1):dir;
  if(!station7(e,dt,x,z,face,resting?'rest7':'watch',jobText,speed))together=false
 }
 if(q.arrived||!together||++q.ready<delay)return;
 if(q.phase==='muster'&&d.river.fightAt<0&&d.river.phase!=='broken')return;
 if(q.phase==='front'){
  q.arrived=d.tick;
  report7(d,leader,'deployed','「都守在南岸。看清桥下再报。」');return
 }
 order71(d,next,leader,next==='road'?'「西桥开火了，跟我上！」':
   next==='lane'?'「沿柴房往西。听到集合令就回来。」':'')
}
// E identifies only the soldier under observation, with both eye and camera
// visibility. This must never give away a concealed patrol through a wall.
function identify71(p){
 if(!sxFocus||!sx.column71)return '';
 let best='',nearest=Infinity;
 for(const e of sx.units){
  if(!presentDutySX(e))continue;
  const r=gapSX(e,p),yaw=Math.atan2(e.x-p.x,e.z-p.z);
  const h=e.id==='patient'?.72:1.43;
  const pitch=Math.atan2(floorAtSX(p)+1.84-.25*p.crouch-.26*p.prone-floorAtSX(e)-h,r);
  const error=Math.hypot(vAngle(yaw-p.view),p.pitch-pitch);
  if(error>Math.min(.27,.105+1.1/(r+1))||error>=nearest||!witnessYardSX(e,h))continue;
  nearest=error;
  const work=e.mode==='duty'?e.job:e.mode==='search'?'搜寻动静':e.role==='guard'?'警戒':'呼警避让';
  best=e.rank7+' · '+(e.id==='oak'&&e.role==='guard'?'替班警卫':e.specialty7)+'　'+work
 }
 return best
}
