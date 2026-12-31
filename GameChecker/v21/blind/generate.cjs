'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');

const seed = 0x7c9b41d3;
const {sqrt,cos,sin,hypot,min,max,abs,PI} = Math;
const tau = 2*PI;
const seq = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
const clamp = a => min(1,max(0,a));
const round = v => Math.round(v*1e6)/1e6;
const hash = b => createHash('sha256').update(b).digest('hex');
function random(start){
  let x=start>>>0;
  return (lo=0,hi=1)=>{
    x ^= x<<13; x ^= x>>>17; x ^= x<<5;
    return lo+(hi-lo)*(x>>>0)/4294967296;
  };
}
const worlds = [
  // 四类场景依次给出空间尺度、动捕帧率、接触面典型摩擦、观测方向、听觉尺度。
  ['雨棚市集',.89,30,.42,.49,6],
  ['干船坞',1.31,24,.62,2.37,12],
  ['冰谷驿站',1.08,50,.22,3.86,16],
  ['山地采石场',1.56,60,.76,5.70,9]
];
function scene(k,w){
  const [family,scale,hz,friction,angle,hearing]=worlds[w];
  const r=random(seed ^ Math.imul(0xa37bce45,1+k+47*w));
  return {family,scale,hz,friction,angle:angle+r(-.21,.21),hearing,r};
}
// 沿局部 x 轴扫圆。对称门框的内角在 (passageAt, ±clearance/2)。
// 屏幕几何与碰撞几何分别求交。正负样本重用同一套环境参数。
function route(k,w,bad){
  const {scale:S,hz,r}=scene(k,w);
  const radius=r(.22,.36), bodyRadius=radius*(k===8?1.56:k===9?.72:r(.96,1.08));
  const step=r(2.7,4.9)/hz, intent=r(5.6,7.8)*S;
  const slope=r(-.13,.17), x=intent*r(.32,.57);
  const depth=r(.19,.33)*S;
  let wall=Infinity, blocker=Infinity, opening=Infinity, clearance=null;
  let restricted=false, doorCollider=true, edge=null, stop=Infinity;
  const halfWidth=bodyRadius*r(.45,.72);
  const miss=r(.68,1.42)*S;
  const why=[
    ['封路告示处停步','无障碍却被透明限位挡住'],
    ['可见挡板前正常收步','碰撞面向前错移，远离挡板即停'],
    ['窄门留有侧隙，完整通过','可通行门框沿用过大的旧碰撞体'],
    ['圆形角色与窄门内角相切','门宽小于身体直径仍穿过'],
    ['薄板有连续碰撞检测','单步越过薄板后继续前进'],
    ['墙前留有不足一步的缓冲','身体大半嵌入实墙后才停下'],
    ['远处窄口之前有近墙阻挡','还没走到窄口就无故被挡'],
    ['局部遮住视野，前方道路仍畅通','透过多个视角可见角色穿过厚墙'],
    ['携带物扩大实际碰撞半径后贴墙停步','扩大碰撞半径仍解释不了过早停步'],
    ['收身后碰撞体宽度小于门宽，可通过','收身后仍被原始渲染宽度卡住']
  ][k];
  switch(k){
    case 0: restricted=!bad; stop=x; break;
    case 1: wall=x; blocker=wall-(bad?miss:0); break;
    case 2: opening=x; clearance=2*bodyRadius+r(.09,.24);
      if(bad) stop=x-bodyRadius; break;
    case 3: opening=x; clearance=2*halfWidth; doorCollider=!bad; break;
    case 4: wall=x; blocker=bad?Infinity:x; break;
    case 5: wall=x;
      blocker=x+(bad?bodyRadius*r(.72,.94):-step*r(.04,.36)); break;
    case 6: opening=intent*.82; clearance=2*halfWidth;
      wall=bad?Infinity:x; stop=x-bodyRadius; break;
    case 7: wall=bad?x:Infinity; break;
    case 8: wall=x; blocker=x-(bad?bodyRadius*.94:0); break;
    case 9: opening=x; clearance=bodyRadius+radius;
      if(bad)stop=hit(radius); break;
  }
  function hit(rad){
    return clearance!==null && clearance<2*rad ?
      opening-sqrt(rad*rad-(clearance/2)**2) : Infinity;
  }
  edge=hit(bodyRadius);
  const bound=min(stop,blocker-bodyRadius,doorCollider?edge:Infinity);
  // 最后一帧的求解器可在接触面前保留一小段余量。
  const progress=min(intent,bound-step*r(.01,.12));
  const front=min(wall-radius,hit(radius));
  const visible=isFinite(front)?front:null;
  const thickness=k===4?step*.78:depth*1.6;
  const crossed=progress>wall+thickness;
  const gap=min(crossed?Infinity:wall-bodyRadius-progress,
    progress>opening+depth?Infinity:edge-progress);
  const overlap=max(0,min(progress-wall,thickness/2));
  const views=seq(4,i=>{
    const coverage=i===w?r(.03,.28):r(.79,.998);
    const hide=coverage<.3;
    const v={coverage,gap:!isFinite(gap)||hide?null:gap+r(-.001,.001),
      overlap:hide?0:overlap*r(.97,1)};
    return v;
  });
  // 以独立几何约束复查可通行距离，忽略内部门框外观。
  const allowed=min(intent,wall-bodyRadius,edge);
  assert.equal(!restricted && abs(progress-allowed)>step*.65,bad);
  assert(progress>0 && progress<=intent);
  return [{intent,progress,visible,radius,restricted,clearance,slope,
    bodyRadius,step,views,...(clearance!==null?{passageAt:opening}:{})},why[+bad]];
}

function support(k,w,bad){
  const {r,scale:S,friction,angle:a}=scene(10+k,w);
  const height=r(1.18,2.46)*S, x=r(-26,26), z=r(-17,17), y=r(-1,5);
  const span=height*r(.24,.33), foot=height*r(.027,.055);
  const tilt=r(.03,.12), raised=r(.14,.24)*height, sink=r(.12,.19)*height;
  const offset=r(.13,.23)*height, embed=r(.032,.061)*height;
  const mu=friction*r(.92,1.06), incline=mu*(bad?1.39:.73);
  let grade=tilt,u=0,v=0,base=0,anchored=false,suspended=false;
  let pads=[[-span,-span],[span,-span],[span,span],[-span,span]];
  const why=[
    ['四个触点近似共面落地','全部支脚高悬且没有吊装'],
    ['地脚埋入深度符合设计','自由物体陷入平台超过容差'],
    ['斜面所需摩擦小于上限','坡向重力超过静摩擦上限'],
    ['重心投影接近底座边界但仍在内','旋转底座外的偏心负载将倾覆'],
    ['三脚支架重心位于三角形内','重心在包围盒内却越过支撑斜边'],
    ['单支柱重心落在圆形接触斑内','单支柱重心超出底盘'],
    ['吊架允许设备离开下方支架','拆掉吊架后设备仍漂浮'],
    ['悬挑一角，另外三点可以承载','承重方向的支脚离地，剩余三点无法承载'],
    ['偏臂吊机已固定在地基上','偏臂吊机无锚固且重心越界'],
    ['双脚窄梁重心落在接触带内','两点支撑的长梁重心沿横向越界']
  ][k];
  switch(k){
    case 0: base=bad?raised:0; break;
    case 1: base=bad?-sink:-embed*.8; anchored=!bad; break;
    case 2: grade=incline; break;
    case 3: u=bad?span+foot+offset:span*.89; break;
    case 4: pads.splice(2,1); u=v=(bad?.53:-.19)*span; break;
    case 5: pads=[[0,0]]; u=bad?foot+offset:foot*.71; break;
    case 6: suspended=!bad; base=raised; break;
    case 7: u=v=.54*span; break;
    case 8: anchored=!bad; u=span+foot+offset; break;
    case 9: pads=[[-span,0],[span,0]]; u=.65*span; v=bad?foot+offset:foot*.45; break;
  }
  const c=cos(a),s=sin(a), norm=hypot(1,grade);
  const world=(i,j,h)=>[x+c*i-s*j,y+grade*i+h,z+s*i+c*j];
  const com=world(u,v,height*.51+base*norm);
  const gaps=pads.map((_,i)=>base+(k===7&&i===(bad?2:0)?raised:0)+r(-.0003,.0003));
  const contacts=pads.map(([i,j],idx)=>({
    point:world(i,j,k===7&&gaps[idx]>.01?-raised*norm:0),
    normal:[-grade*c/norm,1/norm,-grade*s/norm],radius:foot,mu
  }));
  // 用投影支撑函数检查各个方向上的力矩，独立于旋转角、支脚顺序和场景原点。
  const active=contacts.filter((p,i)=>abs(gaps[i])<.002);
  const tipping=seq(360,i=>{
    const nx=cos(i*tau/360),nz=sin(i*tau/360);
    return active.every(p=>(com[0]-p.point[0])*nx+(com[2]-p.point[2])*nz>p.radius);
  }).some(Boolean);
  assert.equal(!anchored&&!suspended&&(grade>mu||tipping||min(...gaps)<-embed),bad);
  return [{height,gaps,suspended,com,contacts,anchored,embed},why[+bad]];
}

function motion(k,w,bad){
  const {r,hz,angle:yaw}=scene(20+k,w);
  const mode=['walk','aim','walk','idle','walk','run','aim','run','idle','walk'][k];
  const run=mode==='run', moving=run||mode==='walk';
  const speed=moving?(run?r(3.6,4.8):r(1.31,1.64)):0;
  const height=r(1.55,1.96),dt=1/hz,period=run?r(.56,.66):r(.87,1.04);
  const duty=run?.37:.59, origin=r(.1,.95), x=r(-24,24),z=r(-37,37);
  const gunGap=r(.17,.26)*height, off=r(.105,.175)*height;
  const frames=seq(3*hz+1,i=>{
    const t=i*dt,p=t/period+origin, window=t>.66&&t<2.46;
    const phase=k===6&&t<1.4?'reload':mode;
    const visibleGun=[1,5,6].includes(k), aiming=phase==='aim';
    const stock=!visibleGun?null:phase==='reload'||(bad&&aiming&&window)?gunGap:.011+.004*cos(p*tau);
    const reset=k===7&&i===hz;
    const shift=(k===7&&i>=hz?6:0)+(k===8&&i>=hz&&bad?1.21:0);
    const world=(u,v)=>[x+u*sin(yaw)+v*cos(yaw)+shift,z+u*cos(yaw)-v*sin(yaw)];
    const lateral=(moving?.014:.003)*sin(p*tau)+(k===0&&bad?off*sin(p*tau):0);
    const roll=(moving?.024:.005)*sin(p*tau)+(k===5&&bad&&window?.37*(i%2?1:-1):0);
    const root=world(t*speed,lateral);
    const soles=[],feet=[],planted=[];
    for(let j=0;j<2;j++){
      const f=moving?(p+j*.5)%1:0;
      const q=clamp((f-duty)/(1-duty));
      const swing=q*q*(3-2*q);
      const lock=(duty*.5-f+swing)*period*speed;
      // 支撑时脚底固定于世界。摆动时用零端点速度插值回到下一落点。
      const slip=bad&&(k===2||k===7&&t>=1||k===9&&j===0);
      soles.push(world(t*speed+lock*(slip?.14:1),(j?1:-1)*height*.058));
      planted.push(f<duty);
      const h=(run?.115:.057)*height*sin(PI*q)**2;
      feet.push(h+(bad&&window?(k===3?off:k===4&&j===1?-off:0):0));
    }
    return {lateral,roll,feet,stock,visibleGun,aiming,soles,planted,root,yaw,phase,reset};
  });
  const why=[
    ['行走时骨盆轻微交替侧移','步行骨盆周期性大幅横甩'],
    ['瞄准时肩托贴合','举枪瞄准期间枪托脱肩'],
    ['摆动脚前送，支撑脚锁地','支撑脚被根节点拖行'],
    ['待机时双脚站稳','待机期间双脚同时悬浮'],
    ['左右脚交替接地','右脚持续沉到地表以下'],
    ['奔跑有短暂双脚腾空','奔跑中上身逐帧左右翻转'],
    ['换弹时离肩，复瞄后归位','换弹后已复瞄仍长时间离肩'],
    ['切段时位移突变，两段内脚底均稳定','切段结束后连续支撑相仍在滑动'],
    ['待机时双脚与地面稳定接触','连续待机期间整个人无切段标记突然平移'],
    ['不同脚的着地相交替稳定','只有左脚的支撑相反复滑动']
  ][k];
  let evidence=0;
  frames.forEach((f,i)=>{
    const g=frames[i-1];
    if(abs(f.lateral)>.08*height||abs(f.roll)>.28||min(...f.feet)<-.05*height||
      f.aiming&&f.stock>.12*height||f.feet.some((h,j)=>f.planted[j]&&h>.08*height)||
      (g&&!f.reset&&f.soles.some(([x,z],j)=>f.planted[j]&&g.planted[j]&&
        hypot(x-g.soles[j][0],z-g.soles[j][1])>.5*dt))) evidence++;
  });
  assert.equal(k===8?evidence>0:evidence>.25*hz,bad);
  return [{mode,height,speed,dt,frames},why[+bad]];
}

function encounter(k,w,bad){
  const {r,hearing}=scene(30+k,w);
  const hz=[8,12,10,15][w],dt=1/hz,memory=r(1.24,2.12);
  const intelAge=k===2?memory*.39:null;
  const job=['combat','combat','combat','support','civilian','support','combat','combat','combat','combat'][k];
  const weapon=k===4||k===7?'none':k===5||k===9?'melee':'ranged';
  const escort=k===5;
  const start=k===5||k===6?r(8.1,9.5):hearing+r(8,15);
  const gate=Math.round(hz*r(.8,1.23)), interval=Math.round(hz*r(.39,.62));
  const distances=[],timeline=[];
  let age=intelAge??Infinity, shots=0, impossible=0,confirmed=false;
  for(let i=0;i<=hz*6;i++){
    const t=i*dt,late=i>=gate, fire=late&&(i-gate)%interval===0;
    const opaque=k===1&&late;
    const sight=k>=3&&k!==8||k===1&&!opaque;
    const heard=k===8&&i===0,report=k===0&&!bad&&i%hz===0;
    const aimed=k===0||k===2?late&&(bad||k===0||age+dt<=memory):
      k===1?!late||bad:k===3?late:k===7?late:k===6?!bad&&late:
        k===8?bad&&t>memory+.5:false;
    const shot=fire&&(k===0||k===1&&bad||k===2&&aimed||k===3||k===7&&bad||k===6&&!bad||
      k===8&&t>memory+.5||k===9&&bad);
    const task=[
      late?'attack':'hold',late?(bad?'attack':'search'):'hold',
      aimed?'attack':'search',late?'attack':'work',bad?'attack':'flee',
      'rescue',!bad&&late?'attack':'hold','search',t>memory+.5?'attack':'search','attack'
    ][k];
    const casualty=escort&&(!bad||!late), order=k===3&&!bad&&late;
    const role=k===3&&late?'combat':job;
    const travel=min(5.6,t*ramp(k,w));
    const d=(k===8?.9*hearing:k===9?1.45:start)+(k===4?(bad?-travel:travel):k===5?-travel:0)+.03*sin(t*2);
    distances.push(d);
    timeline.push({sight,heard,report,shot,aimed,opaque,casualty,role,order,task});
    age=sight||heard||report?0:age+dt;
    if(age<=memory) confirmed=true;
    if(shot)shots++;
    if(shot&&(aimed&&age>memory||opaque||weapon!=='ranged')||role!==job&&!order||
      role==='civilian'&&task==='attack'||escort&&task==='rescue'&&!casualty||
      role==='combat'&&task==='hold'&&sight&&t>3&&d<10)impossible++;
  }
  assert.equal(impossible>=3,bad);
  const why=[
    ['无直接视野，接收持续更新的定位报告','无视野、声源或情报仍精确射击'],
    ['目标进入实墙后转为搜索','目标已在实墙后仍连续锁定射击'],
    ['初始情报过期后取消锁定','情报失效数秒仍精准追打'],
    ['获准换岗后参战','未获授权从支援转为作战'],
    ['无武装平民远离威胁','无武装平民主动冲向威胁发起攻击'],
    ['救援人员冒险靠近仍待救助的伤员','伤员已消失，救援者仍持续执行救援并冲近威胁'],
    ['近敌出现后短暂观察再应战','持枪战斗人员面对可见近敌持续不瞄准也不开火'],
    ['无武器时仅观察追踪目标','没有武器却持续产生射击事件'],
    ['对先前声源方向非锁定压制','声源情报已过期却连续精确锁定'],
    ['近战攻击没有射击事件','近战武器重复产生射击事件']
  ][k];
  const action=timeline.at(-1).task;
  return [{job,action,weapon,shots,confirmed,distances,dt,escort,timeline,intelAge,memory},why[+bad]];
}
function ramp(k,w){return k===4?1.65+w*.12:.97+w*.08;}

function generate(){
  const questions=[], keys=[], ids=new Set(), seen=new Set();
  const rng=random(seed^0x4dbbd0d1);
  function shuffle(list){
    for(let i=list.length-1;i>0;--i){
      const j=Math.floor(rng(0,i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
  }
  for(const [kind,make] of Object.entries({route,support,motion,encounter})){
    for(let w=0;w<worlds.length;++w){
      for(let k=0;k<10;++k){
        const pair=[];
        for(const positive of [false,true]){
          const [sample,why]=make(k,w,positive);
          const id=seq(16,()=>Math.floor(rng(0,16)).toString(16)).join('');
          const body=JSON.stringify(sample,(name,v)=>{
            assert(!['id','kind','family','positive','why'].includes(name));
            assert.notEqual(v,undefined);
            if(typeof v!=='number')return v;
            assert(Number.isFinite(v)); return round(v);
          });
          assert(!ids.has(id)&&!seen.has(body));
          seen.add(body); ids.add(id);
          const o=JSON.parse(body);
          if(kind==='support')assert.equal(o.gaps.length,o.contacts.length);
          if(kind==='encounter'){
            assert.equal(o.distances.length,o.timeline.length);
            assert.equal(o.shots,o.timeline.filter(t=>t.shot).length);
          }
          pair.push(o);
          questions.push({id,kind,...o});
          keys.push({id,kind,positive,why,family:worlds[w][0]});
        }
        assert.deepEqual(Object.keys(pair[0]),Object.keys(pair[1]));
        assert.notDeepEqual(pair[0],pair[1]);
      }
    }
  }
  assert.equal(ids.size,320);
  shuffle(questions); shuffle(keys);
  return [questions,keys].map(rows=>rows.map(row=>JSON.stringify(row)).join(',\n'))
    .map(body=>'[\n'+body+'\n]\n');
}
const [pub,key]=generate();
assert.deepEqual(generate(),[pub,key]);
assert(['--seal','--verify'].includes(process.argv[2]),'Use --seal or --verify');
for(const [name,data] of [['public.json',pub],['key.json',key]]){
  const file=path.join(__dirname,name);
  if(process.argv[2]==='--seal')fs.writeFileSync(file,data,{flag:'wx'});
  assert(fs.readFileSync(file).equals(Buffer.from(data)),name+' does not match this generator');
  console.log(name,hash(data),JSON.parse(data).length);
}
