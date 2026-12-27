// The studio and headless checker sample the production rig. Times are
// integral, 30 frames per second, so scrubbing never depends on render FPS.
const clips351=[
 ['观察','observe',90,0],['读信','letter',51,0],['查看地图','map',90,0],['指北针','compass',85,0],['蹲下速写','plot',96,0],
 ['站立','idle',96,1],['行走','walk',66,1],['奔跑','run',58,1],['蹲伏','duck',78,1],['蹲行','sneak',54,1],
 ['手枪','pistol',72,2],['步枪','rifle',72,2],['狙击瞄准','scope',80,2],['步枪射击','fire',60,2],['换弹','reload',72,2],['拉栓','bolt',42,2],['持枪行走','march',66,2],
 ['包扎','bandage',80,3,'bandage'],['进食','eat',78,3,'bread'],['喝水','drink',72,3,'water'],['打开行囊','bag',90,3],
 ['采集','pick',65,3,'apple'],['搜寻','search',92,3,'wood'],['生火','light',88,3],['搅拌浓汤','cook',114,3],['撬开木板','pry32',90,3,'boards'],['投掷石子','toss32',51,3]
].map(([label,id,frames,group,item])=>({label,id,frames,group,item}));
const clip351=id=>clips351.find(c=>c.id===id);
function sampleClip351(c,index){
 const {id,group,item,frames}=c;
 const u=clamp(index/(frames-1),0,1),t=u*frames/30;
 const loop=id==='run'?4:id==='sneak'?2:3;
 const move=+['walk','run','sneak','march'].includes(id),run=+(id==='run');
 const low=id==='duck'?sm(0,.24,u)*sm(1,.78,u):+(id==='sneak');
 const carry=group===2;
 const aim=carry?(id==='march'?.5:id==='fire'?1:sm(.05,.31,u)*sm(.97,.79,u)):0;
 const armed=carry?.77:run*.74,weapon=id==='pistol'?0:id==='scope'||id==='bolt'?2:1;
 const kick=uid=>u<uid?0:Math.exp(-22*(u-uid));
 Object.assign(combat,{weapon,primary:weapon===2?2:1,reloadU:id==='reload'?u:-1,
  drawU:-1,boltU:id==='bolt'?u:-1,elevation:0,kick:id==='fire'?kick(.23)+kick(.68):0});
 const state={move,run,low,armed,aim,carry,kit:true,turn:0,step:()=>({lift:0,slope:0,roll:0})};
 Object.assign(motion,{move,run,low,armed,aim,t,p:u*loop%1,x:0,z:0});
 rig.pitch=.09;clock=t;
 pose(0,state);
 handScenes.bagPose=null;
 gesture(group===3?id:null,u,item,t,0,1.6);
 const kind=group===0?id:null;
 Object.assign(fieldPose33,{owner:life,kind,rise:kind?Math.min(1,t/.31,(frames/30-t)/.31):0,age:t,progress:u});
 frameFieldPose33(0,kind,u);
 hero.updateWorldMatrix(true,true)
}
// Analytical checks use the same local centres as the arm and knee solvers.
// A prop reach rolls the shoulder forward. Free gait and shading the eyes
// instead use the character's two reference lengths, measured in torso space.
const checkNames351=['关节与臂长','肢体穿插','支撑与步态','手部接触','帧间连续'];
function checkRig351(c,index,prior){
 const issues=[],lines=[],u=index/(c.frames-1),id=c.id;
 const report=(category,note,side=0)=>issues.push({category,note,side,index,id});
 const local=(o,p)=>o.localToWorld(p.clone());
 const state={id,index,issues,lines,hands:[],elbows:[],ankles:[],phase:motion.p,lengths:[],bends:[],plant:[],shoulders:[]};
 const tight=c.group<=1||['pick','search','cook','toss32'].includes(id);
 const line=(a,b,side,leg=false)=>lines.push({a,b,side,leg});
 const delta=prior&&prior.id===id?index-prior.index:0;
 const finite=p=>Number.isFinite(p.x+p.y+p.z);
 const p=fieldPose33,hand=handScenes;
 for(const [j,a] of arms.entries()){
  const side=a.side,which=side<0?'右':'左',sh=a.shoulder,el=a.elbow,tip=a.paw.position;
  const upper=sh.distanceTo(el),fore=el.distanceTo(tip);
  const origin=V(.309*side*(1+.086*body.amount),.658*(1-.183*body.amount),.006);
  const angle=el.clone().sub(sh).angleTo(el.clone().sub(tip))*180/PI;
  const drift=sh.distanceTo(origin);
  state.hands.push(tip.clone());state.elbows.push(el.clone());state.lengths.push(upper,fore);state.bends.push(angle);state.shoulders.push(drift);
  if(!finite(sh)||!finite(el)||!finite(tip)||!Number.isFinite(angle))report(0,which+'臂坐标无效',side);
  if(tight?(Math.abs(upper/.255-1)>.1||Math.abs(fore/.266-1)>.1):Math.max(upper,fore)>(c.group===2?.36:.41)||Math.min(upper,fore)<(c.group===2?.245:.15))
   report(0,which+'臂长度异常',side);
  if(drift>(id==='observe'?.095:tight?.12:.18))report(0,which+'肩偏移',side);
  if(angle<42||el.x*side<-.09)report(0,which+'肘反折',side);
  const w0=local(torso,sh),w1=local(torso,el),w2=local(torso,tip);
  line(w0,w1,side);line(w1,w2,side);
  // Test inside the face and jacket, allowing a sleeve to rest on the surface.
  for(const point of [tip,el,tip.clone().lerp(el,.5)]){
   const q=head.worldToLocal(local(torso,point));
   if(sq(q.x/.505)+sq(q.y/.376)+sq(q.z/.437)<.96){
    report(1,which+'臂进入头部',side);break
   }
   if(point.y>.07&&point.y<.58&&sq(point.x/.30)+sq(point.z/.238)<1){
    report(1,which+'臂进入躯干',side);break
   }
  }
  if(delta>0&&delta<=3){
   if(tip.distanceTo(prior.hands[j])>.19*delta)report(4,which+'手跳变',side);
   if(el.distanceTo(prior.elbows[j])>.18*delta)report(4,which+'肘跳变',side)
  }
  const l=legs[j],ankle=l.foot.position.clone();
  const knee=l.calf.position.clone().multiplyScalar(2).sub(ankle);
  const hip=l.thigh.position.clone().multiplyScalar(2).sub(knee);
  line(local(hero,hip),local(hero,knee),side,true);line(local(hero,knee),local(hero,ankle),side,true);
  state.ankles.push(ankle);
  const lengths=[ankle.distanceTo(knee),knee.distanceTo(hip)];
  if(!finite(knee)||!finite(ankle)||Math.max(...lengths)>.39||Math.min(...lengths)<.045)report(2,which+'腿长度异常',side);
  if(delta>0&&delta<=3&&ankle.distanceTo(prior.ankles[j])>.285*delta)report(4,which+'脚跳变',side);
  // The stage is stationary. Compensate for the distance the root
  // would have travelled and check each uninterrupted support interval.
  if(delta>0&&delta<=3&&motion.move){
   const offset=l.side===1?.5:0;
   const before=(prior.phase+offset)%1,phase=(motion.p+offset)%1;
   const stride=mix(1.36,2.84,motion.run)*(1-.32*motion.low)*(1-.222*body.amount);
   if(phase>before&&phase<.53-.24*motion.run){
    const slide=ankle.z-prior.ankles[j].z+stride*(phase-before);
    if(Math.abs(slide)>.012)report(2,which+'支撑脚滑移',side)
   }
  }
  // Sample the actual boot sole, not the ankle centre.
  const base=l.foot.children[0],pos=base.geometry.attributes.position;
  let bottom=Infinity;
  for(let n=0;n<pos.count;n++)bottom=Math.min(bottom,V().fromBufferAttribute(pos,n).applyMatrix4(base.matrix).applyMatrix4(l.foot.matrix).y);
  state.plant.push(bottom);
  if(bottom<-.038)report(2,which+'脚陷入地面',side);
  if(c.group===2&&!(side<0&&id==='bolt')&&!(side>0&&id==='reload')){
   const expected=side<0?V(-.049,id==='pistol'?-.046:-.034,0):id==='pistol'?V(.158,-.106,.081):V(.117,-.066,combat.weapon===2?.181:.212);
   if(!gun.visible||gun.worldToLocal(w2.clone()).distanceTo(expected)>.018)report(3,which+'手脱离枪托',side)
  }
 }
 if(Math.min(...state.plant)>.077&&!motion.run)report(2,'双脚悬空');
 if(state.hands[0].distanceTo(state.hands[1])<.168)report(1,'双手重叠');
 if(u>.31&&u<.63){
  if(c.group===0&&id!=='observe'){
   const prop=id==='letter'?p.letter:id==='compass'?p.dial:p.book;
   if(!p.root?.visible||!prop?.visible)report(3,'手中道具缺失');
   else if(id==='plot'&&!p.pen.visible)report(3,'铅笔缺失');
   else for(const a of arms){
    const target=id==='plot'&&a.side<0?p.pen:prop;
    if(target.getWorldPosition(V()).distanceTo(a.paw.getWorldPosition(V()))>.37)report(3,'道具脱手',a.side)
   }
  }
  if(id==='observe'){
   const q=head.worldToLocal(arms[0].paw.getWorldPosition(V()));
   if(q.z<.08||q.y<-.38||q.x>-.18)report(3,'右手未抬至额前',-1)
  }
  if(id==='bandage'){
   const brace=arms[1],pt=torso.worldToLocal(hand.wrap.getWorldPosition(V()));
   if(!hand.wrap.visible||new T.Line3(brace.elbow,brace.paw.position).closestPointToPoint(pt,true,V()).distanceTo(pt)>.025)report(3,'绷带离开前臂',1)
  }
  if(id==='eat'||id==='drink'){
   const meal=id==='drink'?hand.water:hand.bread;
   if(!meal?.visible||meal.getWorldPosition(V()).distanceTo(arms[1].paw.getWorldPosition(V()))>.34)report(3,'食物或水壶脱手')
  }
 }
 return state
}
function inspectClip351(c){
 let prior=null,first=null,last=null,frames=0;
 const flags=new Map();
 for(let i=0;i<c.frames;i++){
  sampleClip351(c,i);
  const now=checkRig351(c,i,prior);
  if(now.issues.length)frames++;
  for(const problem of now.issues){
   first??=problem;last=problem;
   if(!flags.has(problem.note))flags.set(problem.note,problem)
  }
  prior=now
 }
 return {id:c.id,frames,first,last,flags:[...flags.values()]}
}
