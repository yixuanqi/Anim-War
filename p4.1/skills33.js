// Campaign skills are learned by doing. Map data lives with the paper, not the soldier.
function blankMap33(){return {points:[],pins:[],routes:[],goal:null,recording:null}}
function newSkills33(){
 return {nav:0,cart:0,sniper:0,aim:{},compass:false,map:blankMap33(),fixes:[],methods:[],
  kinds:[],lines:[],visited:false,returned:false,night:false,detour:false,log:[]}
}
function skills33(){
 if(!life.skills33){
  const s=life.skills33=newSkills33();
  // An older P3.2 save may already be missing its pack.
  if(life.field31?.disarmed&&life.field31.cache){
   life.field31.cache.chart??=s.map;s.map=null
  }
 }
 return life.skills33
}
const ranks33=['新兵','入门','熟练','精通'];
const skillData33={
 nav:['方向识别','认出地标与太阳','观察时看清方位','辨认目的地的方向','夜行估距与方位角'],
 cart:['地图绘制','近处写生与标注','绘制走过的路线','远距离测绘','估算行程与巡逻范围'],
 sniper:['狙击','开镜、蹲伏与屏息','识别呼吸节奏','静止后更快稳住枪','估距刻度与加快换气']
};
let stamp33=0;
// Learning is immediate. Only the visible card spends its four seconds.
// The lens can stay up after releasing aim, including during a switch.
function tickMaster33(dt){
 if(stamp33<=0)return;
 const card=$('#master33');
 if(combat.aim||combat.glass||combat.zoom>0||combat.drawU>=0||panel||task){
  card.hidden=true;return
 }
 if(card.hidden){card.hidden=false;return}
 if((stamp33-=dt)<=0)card.hidden=true
}
function pencil33(){
 if(!params.sound||!audioCtx||!bus||!noise)return;
 const a=audioCtx;
 for(const [i,t] of [0,.14,.24].entries()){
  const src=a.createBufferSource(),amp=a.createGain(),f=a.createBiquadFilter(),at=a.currentTime+t;
  src.buffer=noise;f.type='bandpass';f.frequency.value=3200+i*510;f.Q.value=.85;
  src.connect(f).connect(amp).connect(bus);
  amp.gain.setValueAtTime(.0001,at);amp.gain.linearRampToValueAtTime(.055,at+.018);
  amp.gain.exponentialRampToValueAtTime(.0001,at+.11);src.start(at,.11*i,.12)
 }
}
function learn33(key,level){
 if(combat.range||isDead32()||!skillData33[key])return false;
 const s=skills33();
 if(level<=s[key]||level>3)return false;
 s[key]=level;
 s.log.unshift({key,level,time:life.time,area:region()});
 $('#masterName33').textContent=skillData33[key][0]+' · '+ranks33[level];
 $('#masterDesc33').textContent=skillData33[key][level+1];
 stamp33=4;tickMaster33(0);pencil33();remember();return true
}
function checkSkills33(){
 const s=skills33();
 if(!s.nav&&s.fixes.length>=2)learn33('nav',1);
 if(s.nav===1&&s.methods.length>=2&&s.visited)learn33('nav',2);
 if(s.nav===2&&s.night&&s.returned)learn33('nav',3);
 if(!s.cart&&s.kinds.length>=3)learn33('cart',1);
 if(s.cart===1&&s.lines.length>=2&&s.returned)learn33('cart',2);
 if(s.cart===2&&s.detour)learn33('cart',3)
}
function takeChart33(box){
 endSurvey33();
 const s=skills33();
 if(s.map){
  breakRoute33();
  (s.map.captures??=[]).push({x:player.x,z:player.z,time:life.time});
  s.map.captures=s.map.captures.slice(-12);
  box.chart=mergeCharts33(box.chart,s.map);s.map=null
 }
 if(s.compass)box.needle=true;
 s.compass=false
}
function mergeCharts33(a,b){
 if(!a||!b)return a||b;
 // Returned originals and field replacements are combined. Keep the latest sighting.
 for(const p of b.points){
  const i=a.points.findIndex(q=>p.id===q.id);
  if(i<0)a.points.push(p);
  else{
   const old=a.points[i],latest=old.time<=p.time?p:old;
   a.points[i]={...latest,reached:old.reached||p.reached}
  }
 }
 for(const [i,t] of Object.entries(b.shelters||{})){
  a.shelters??={};a.shelters[i]=Math.max(a.shelters[i]||0,t)
 }
 if(b.roster35)a.roster35=true;
 a.captures=(a.captures||[]).concat(b.captures||[]).slice(-12);
 a.pins=a.pins.concat(b.pins).slice(-32);
 a.routes=a.routes.concat(b.routes).slice(-16);
 a.recording=b.recording;a.goal=b.goal;
 return a
}
function returnChart33(box,got){
 const s=skills33();
 if(box.chart){s.map=mergeCharts33(box.chart,s.map);refineGoal35(s.map);delete box.chart;got.push('手绘地图')}
 if(box.needle){s.compass=true;delete box.needle;got.push('指南针')}
}
function arrival33(p){
 // Large landmarks are recorded at the centre, well behind the doorstep.
 return ({house:7.8,barn:9,church:11})[p.kind]||5.5
}
function setGoal33(p){
 const m=skills33().map;if(!m)return;
 if(!p){m.goal=null;return}
 const from=indoors()?life.home:player;
 const d=Math.hypot(p.x-from.x,p.z-from.z);
 m.goal={x:p.x,z:p.z,label:p.label,kind:p.kind,known:m.points.some(q=>q.id===p.id&&q.kind!=='post'),
  start:life.trek,far:d>=14,back:m.points.some(q=>q.id===p.id&&q.reached)};
 if(p.rumour)m.goal.rumour35=p.report
}
function trailLength33(line){
 let n=0;
 for(let i=1;i<line.length;i++)n+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);
 return n
}
function toggleRoute33(){
 const s=skills33(),m=s.map;
 if(!s.cart||!m||indoors()||life.field31.captive)return;
 let r=m.recording;
 if(!r){
  m.recording={label:region(),points:[[player.x,player.z]],time:life.time};
  closeGuide();awake();say('铅笔已就位，走出一段路后按 M 收笔。');remember();return
 }
 const a=r.points[0],b=[player.x,player.z];
 if(trailLength33([...r.points,b])<11||Math.hypot(a[0]-b[0],a[1]-b[1])<9){
  closeGuide();say('走满 11 米，起点和终点至少相隔 9 米。');return
 }
 closeGuide();awake();
 startSketch33('整理行军路线',()=>{
  r.points.push(b);r.label+=' → '+region();r.time=life.time;
  m.routes.push(r);if(m.routes.length>16)m.routes.shift();m.recording=null;
  const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<8;
  if(s.lines.length<2&&!s.lines.some(([c,d])=>near(a,c)&&near(b,d)||near(a,d)&&near(b,c)))s.lines.push([a,b]);
  say('已绘下 '+Math.round(trailLength33(r.points))+' 米小径 · M 查看');checkSkills33()
 })
}
function recordPoint33(p){
 const s=skills33(),m=s.map;if(!m||combat.range||isDead32())return;
 const clue=scoutKey35(p);if(clue)learn35(clue);
 const old=m.points.find(q=>q.id===p.id);
 const point={id:p.id,label:p.label,kind:p.kind,x:p.x,z:p.z,time:life.time,
  reached:!!old?.reached||gapTo(p)<=arrival33(p)};
 if(old){delete old.skirt;Object.assign(old,point)}else m.points.push(point);
 const g=m.goal;
 if(g&&p.kind!=='post'&&g.x===p.x&&g.z===p.z&&g.label===p.label)g.known=true;
 if(!s.kinds.includes(p.kind)&&p.kind!=='post')s.kinds.push(p.kind);
 checkSkills33()
}
function post33(e){return {id:'post'+e.id,label:'狼兵出没',kind:'post',x:e.x,z:e.z}}
function scout33(e){
 if(combat.range||isDead32()||!e||!skills33().map)return;
 recordPoint33(post33(e));remember()
}
function breakRoute33(){
 const m=skills33().map;
 if(!m)return;
 m.recording=m.goal=null;
 for(const p of m.points)delete p.skirt
}
function walkChart33(){
 const s=skills33(),m=s.map;
 if(!m||indoors()||life.field31.captive||locked()||combat.range)return;
 const r=m.recording;
 if(r){
  const a=r.points,last=a[a.length-1],d=Math.hypot(player.x-last[0],player.z-last[1]);
  if(d>5){m.recording=null;say('行程中断，未画出跨越的路段。')}
  else if(d>=1.25){
   a.push([Math.round(player.x*10)/10,Math.round(player.z*10)/10]);
   if(a.length>480)r.points=a.filter((_,i)=>!(i%2))
  }
 }
 const g=m.goal;
 if(g){
  const d=gapTo(g);
  if(d>=14)g.far=true;
  if((g.far&&life.trek-g.start>=9||!g.known&&life.trek-g.start>=1)&&d<=arrival33(g)){
   if(g.known){s.visited=true;if(g.back)s.returned=true}
   m.goal=null;checkSkills33();say((g.rumour35?'到达线索附近 · ':'抵达 · ')+g.label);remember()
  }
 }
 for(const p of m.points){
  const d=gapTo(p);
  if(p.kind!=='post'){if(d<=arrival33(p))p.reached=true;continue}
  if(s.detour)continue;
  const guard=front31.ai.units[+p.id.slice(4)];
  if(!guard||guard.hp<=0||fieldDanger31()||guard.hot||life.time-p.time>5){
   delete p.skirt;continue
  }
  // Prove a bypass from actual ground covered, with an approach and an exit.
  if(d>32){delete p.skirt;continue}
  if(d<=24&&!p.skirt)p.skirt={dx:player.x-p.x,dz:player.z-p.z,start:life.trek};
  const q=p.skirt;
  if(!q)continue;
  if(d<=18)q.near=true;
  if(q.near&&d>18&&life.trek-q.start>=24&&q.dx*(player.x-p.x)+q.dz*(player.z-p.z)<0){
   s.detour=true;delete p.skirt;checkSkills33();say('绕开了手记中的巡逻点。');remember()
  }
 }
}
