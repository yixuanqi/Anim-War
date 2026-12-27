// Weather gestures layer over the current gait. The arms never write to a
// firearm, field instrument or survival prop. Reuse meshes between actions.
const bodyFx34={folds:[],dyes:new Map()};
const bodyActions34=['change34','dry34','warm34','wrap34'];
function cloak34(){
 // Open-front wool cape. Shorten the side hems for the swinging arms and
 // scallop the centre back for the tail. Build both faces of the cloth.
 const root=group(torso,0,.64,0);
 root.name='西谷仓 · 旧毛毯';
 const pt=(u,v)=>{
  const angle=mix(.31,.61,v)+(PI-mix(.31,.61,v))*u;
  const ripple=.022*cos(11*angle+.35*v)*v,side=Math.abs(sin(angle));
  const width=.433+.044*v-.036*side*v+ripple;
  const height=.529-.238*Math.pow(side,3)-.053*Math.pow(Math.abs(cos(angle)),7);
  return [sin(angle)*width,-v*height+.015*sin(3*angle)*v,cos(angle)*(.398+.049*v+ripple)]
 };
 // Parameterise left and right by a single continuous band.
 const strip=(v0,v1,color)=>{
  const points=[],indices=[];
  for(let i=0;i<=48;i++){
   const u=i/24;
   for(const v of [v0,v1])points.push(...pt(u,v));
   const j=i*2;
   if(i)indices.push(j-2,j-1,j,j-1,j+1,j,j,j-1,j-2,j,j+1,j-1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(indices.slice().filter((_,i)=>i%12<6));g.computeVertexNormals();
  g.setIndex(indices);mesh(root,g,color,0)
 };
 const edge=0x5e3a2b;
 for(const [a,b,c] of [[0,.66,0x955044],[.66,.716,0xf9cc81],[.716,.76,0x9d5844],
  [.76,.87,0xf9cc81],[.87,.96,0xa35e40],[.96,1,edge]])strip(a,b,c);
 for(const v of [0,1])cord(root,edge,Array.from({length:37},(_,i)=>pt(i/18,v)),.012);
 for(const u of [0,2])cord(root,0xcf965b,[0,.3,.7,1].map(v=>pt(u,v)),.021);
 const collar=oval(root,0xb26944,0,-.018,0,.454,.082,.402,.01);
 collar.scale.y=.9;
 box(root,0x623522,0,-.111,.403,.377,.067,.027,.014,.005);
 oval(root,0xfab954,0,-.111,.434,.054,.055,.025,.005);
 fieldKit.rigid(root);return root
}
function folded34(coatIndex){
 const root=group(torso),c=[0x939439,0x477e8e,0xe6a036,0xffe9bc][coatIndex];
 for(let i=0;i<2;i++)box(root,c,0,.037*i,0,.48,.081,.232,.038,.006);
 for(const s of [-1,1])box(root,c,s*.134,.086,0,.177,.054,.201,.024,.004).rotation.y=.36*s;
 box(root,0xffe6a3,.098,.117,0,.06,.014,.166,.006,.001).rotation.y=.36;
 fieldKit.rigid(root);return root
}
// One soft, layered puff. Resolve the mouth just at exhalation, then let it
// drift in world space instead of parenting a cloud to a turning face.
function exhale34(p,w,b,dt,block){
 const strength=Math.max(sm(36,34.35,b.temp),sm(8,3,w.temp));
 if(block||!strength||indoors()||b.heat>.3){
  if(p.puff)p.puff.visible=false;
  p.breath=0;return
 }
 if(!p.puff){
  const c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d');
  for(const [x,y,r] of [[34,48,29],[56,40,35],[58,59,26],[24,54,19]]){
   const a=ctx.createRadialGradient(x,y,1,x,y,r);
   a.addColorStop(0,'rgba(255,255,255,.9)');a.addColorStop(.5,'rgba(240,253,255,.53)');
   a.addColorStop(1,'rgba(210,245,255,0)');ctx.fillStyle=a;ctx.fillRect(0,0,96,96)
  }
  p.puff=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,transparent:true}));
  p.puff.name='呼气';scene.add(p.puff)
 }
 const q=p.puff;
 if(p.breath<=0){
  head.updateWorldMatrix(true,false);
  q.position.copy(head.localToWorld(V(0,-.222,.463)));
  p.dir=V(0,0,1).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()));
  p.breath=motion.run>.3?1.4:2.31;p.elapsed=0
 }
 p.breath-=dt;p.elapsed+=dt;
 const t=p.elapsed;
 q.visible=t<1.21;
 if(!q.visible)return;
 q.position.addScaledVector(p.dir,dt*.99*Math.exp(-t*1.7));
 q.position.y+=(.19+.13*t)*dt;
 q.position.x+=w.wind*.65*dt;q.position.z+=w.wind*.15*dt;
 const size=.135+sqrt(t)*.575;
 q.scale.set(size*1.12,size,.01);
 q.material.opacity=strength*.69*sm(0,.12,t)*(1-sm(.14,1.21,t))
}
function kneelBody34(k){
 if(!indoors())return kneel33(k);
 for(const {side:s,foot,thigh,calf} of legs){
  const back=s<0;
  const hip=V(.17*s,0,0).applyQuaternion(torso.quaternion).add(torso.position);
  const knee=calf.position.clone().multiplyScalar(2).sub(foot.position)
    .lerp(back?V(-.206,.162,.027):V(.243,.383,.228),k);
  foot.position.lerp(back?V(-.217,.33,-.245):V(.26,.219,.185),k);
  foot.position.y+=back?.036*sin(PI*k):0;
  foot.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(back?.93:0,s*.18,0,'YXZ')),k);
  joint(thigh,hip,knee,.112);joint(calf,knee,foot.position,.081)
 }
}
function poseHand34(a,target,w,high=false,twist=0){
 if(!w)return;
 const s=a.side,arc=sin(PI*w);
 const shoulder=V(s*(high?.426:.352),high?.678:.534,high?.142:.095);
 const point=a.paw.position.clone().lerp(target,w);
 point.x+=s*(high?.153:.086)*arc;
 point.z+=.056*arc;
 // The bulky rounded jackets require an outward elbow guide and a sweep
 // around the silhouette as each paw comes up from its backward swing.
 const guide=high?V(s*1.19,-.91,.42):V(s*.86,-1,.04);
 const aim=bend(shoulder,target,guide,high?.344:.321);
 const jointAt=a.elbow.clone().lerp(aim,w);
 jointAt.x+=s*.052*arc;
 // Use the blended elbow only to guide the bend. Solving again along
 // the wrist arc prevents a sleeve from compressing as the paw rises.
 const origin=a.shoulder.clone().lerp(shoulder,w);
 const elbow=bend(origin,point,jointAt.sub(origin),mix(.262,high?.344:.321,w));
 dressArm(a,origin,elbow,point);
 a.paw.rotation.z+=w*twist
}
function taskPose34(p,action,t){
 const u=action.u,warm=action.kind==='warm34',dry=action.kind==='dry34',wrap=action.kind==='wrap34';
 const lift=sm(.24,.69,u),tug=sm(.3,.43,u)*(1-sm(.61,.78,u)),sway=sin(4*PI*u);
 const k=warm?sm(0,.156,u)*(1-sm(.83,1,u)):sm(0,.246,u)*(1-sm(.774,1,u));
 if(!k)return;
 const reach=warm?.079*sin(7*PI*u):.03*sway;
 const pitch=warm?.251+reach:dry?.382-.404*lift:wrap?.22-.34*tug:.226+.087*sway;
 const lean=warm?.258+.03*sin(6*PI*u):dry?.293-.258*lift:.057+.054*tug;
 const turn=warm?.096*sin(3*PI*u):dry?-.245+.343*lift:.134*sway;
 torso.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(lean,turn,.042*sway,'YXZ')),k);
 if(warm){
  torso.position.lerp(V(0,.373+.008*sin(t*3.3),.012),k);
  kneelBody34(k)
 }
 head.rotation.x=mix(head.rotation.x,pitch,k);head.rotation.y=mix(head.rotation.y,-turn+.092*sway,k);
 head.rotation.z+=.051*sway*k;
 for(const [i,ear] of ears.entries())ear.rotation.x-=k*(.144+.053*sin(t*4.8+i));
 for(const a of arms){
  const s=a.side;
  if(warm){
   // Reach into the glow, turn both palms over, then rub them together.
   const rub=sm(.33,.43,u)*(1-sm(.59,.69,u));
   const z=.672+reach*.55-.17*rub;
   const target=V(s*(.227-.103*rub),.431+reach+.051*sin(51*u)*s*rub,z+.018*sin(t*8+s));
   poseHand34(a,target,k,false,1.13*s*cos(6*PI*u))
  }else if(dry){
   poseHand34(a,V(s*.294,.152+.47*lift,.472+.152*lift),k)
  }else if(wrap){
   const pull=sm(.23,.5,u);
   poseHand34(a,V(s*(.411-.25*pull),.285+.286*pull+.035*sway,.295+.144*pull),k)
  }else if(action.part==='hat'){
   const grip=V(s*.62,-.028-.029*tug,.237).multiply(head.scale)
    .applyQuaternion(head.quaternion).add(head.position);
   poseHand34(a,grip,k,true,-s*1.08)
  }else if(action.part==='bag'){
   const pull=sm(.29,.47,u)*(1-sm(.58,.73,u));
   poseHand34(a,V(s*(.293-.052*pull),.523-.145*pull+.047*s*sway,.329+.043*pull),k)
  }else if(action.part==='scarf'){
   const tie=sm(.23,.54,u);
   poseHand34(a,V(s*(.303-.112*tie),.536+.034*s*sway,.379+.081*tie),k,false,-s*.5)
  }else{
   const active=sm(.13,.31,u)*(1-sm(.49,.77,u));
   const slide=sm(.24,.53,u);
   poseHand34(a,s<0?V(-.226+.172*active,.358+.214*slide+.022*sway,.415+.058*active):
      V(.217,.539-.212*active-.076*sway,.414+.016*tug),k)
  }
 }
 if(dry){
  const id=clamp(action.coat||0,0,3),prop=p.folds[id]??=folded34(id);
  prop.visible=u>.148&&u<.752;
  prop.scale.setScalar(sm(.148,.247,u)*(1-sm(.687,.752,u)));
  prop.position.copy(arms[0].paw.position).lerp(arms[1].paw.position,.5);
  prop.position.y+=.024;prop.rotation.x=-.179+.274*lift
 }
}
// The palette is shared by soldiers and scenery. Tint a private copy on
// the rabbit's garment and restore the exact shared material once dry.
function tintGarment34(p){
 const id=visibleCoat34(),wet=combat.range?0:(life.kit34?.wet?.[id]||0)/100;
 function tint(m){
  const original=m.material.wool34||m.material;
  if(wet<.01){m.material=original;return}
  if(!p.dyes.has(original)){
   const copy=original.clone();copy.onBeforeCompile=original.onBeforeCompile;
   copy.wool34=original;p.dyes.set(original,copy)
  }
  m.material=p.dyes.get(original);
  m.material.color.copy(original.color).multiplyScalar(1-.285*wet)
 }
 tint([jacket,peacoat,honeyShell,linen34.children[0]][id]);
 for(const a of arms){tint(a.upper);if(id!==3)tint(a.fore)}
}
function breeze34(w,t,rain,cold){
 const heading=hero.rotation.y,wind=(indoors()||inBarn32())?0:w.wind;
 const gust=wind*(.71+.18*sin(2.84*t)+.11*sin(5.24*t));
 const cross=gust*(cos(heading)-.23*sin(heading));
 for(let i=0;i<2;i++){
  const ear=ears[i],ribbon=ribbons[i],flutter=sin(7.55*t-i*.98)+.43*sin(11.9*t+i);
  ear.rotation.z-=.145*cross+.041*flutter*gust;
  ear.rotation.x-=(.085*gust+.158*rain+.06*cold)*(1-motion.run*.46);
  ribbon.rotation.x+=gust*(.43+.16*flutter);
  ribbon.rotation.y-=.29*cross+.14*gust*sin(5.81*t+i);
  ribbon.rotation.z+=.245*gust*flutter
 }
}
// Two sprays leave the rim and shoulders as the rabbit shakes itself.
// All twelve droplets share one draw call and follow short ballistic arcs.
function spray34(p){
 if(!p.drops){
  const mat=new T.MeshBasicMaterial({color:0xace8ff,transparent:true,opacity:.84});
  p.drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat,12);
  p.drops.frustumCulled=false;p.dropPose=new T.Object3D();hero.add(p.drops)
 }
 let n=0;
 for(let i=0;i<12;i++){
  const s=i%2?1:-1,t=(1-p.shake)*1.31-.217-(i>=6?.37:0)-(i%6)*.036;
  if(t<=0||t>=.563)continue;
  const q=p.dropPose,v=.71+.36*sin(8*i),d=1.12+.27*sin(i*4);
  const r=.029*sm(0,.06,t)*(1-sm(.27,.563,t));
  q.position.set(s*(.575+d*t),1.52+.273*cos(i*3)+t*v-4.9*t*t,.164+.37*sin(i*7)+.29*t);
  q.scale.set(r,r*1.61,r);q.rotation.z=-s*Math.atan2(d,v-9.8*t);
  q.updateMatrix();p.drops.setMatrixAt(n++,q.matrix)
 }
 p.drops.count=n;p.drops.visible=!!n;p.drops.instanceMatrix.needsUpdate=true
}
function quietBody34(p,w,b,t,dt,wet,cold,hot){
 const shake=sm(0,.16,p.shake)*(1-sm(.72,1,p.shake));
 if(p.shake>0)spray34(p);
 const shiver=cold*(.34+.66*sm(-.1,.91,sin(t*3.3)))*sin(33*t);
 const pant=hot*sin(t*6.75);
 const flick=sin(p.shake*18.6)*shake;
 // The ear tips lag a shake of the shoulders and spring back after the turn.
 torso.rotation.y+=.178*flick+.016*shiver;
 torso.rotation.x+=.067*cold+.042*pant+.07*shake;
 head.rotation.x+=.091*cold+.123*wet-.055*pant+.103*shake;
 head.rotation.y+=.229*flick;
 head.rotation.z+=.018*shiver+.067*flick;
 for(let i=0;i<2;i++){
  eyes[i].scale.y*=1-.88*shake-.063*cold;
  ears[i].rotation.z+=.325*shake*sin(p.shake*18.6-.63+i*.13)+.039*shiver+.026*pant;
  ribbons[i].rotation.y+=.46*flick
 }
 // Idle gestures have short cross-fades. Movement leaves the opposite arm
 // free to counterbalance the stride when the rabbit is holding its helmet.
 const still=motion.move<.31;
 const catchRain=p.catch>0&&still&&wet>.08;
 const choice=shake>.01?'shake':catchRain?'drops':wet>.57&&motion.run>.5&&steelCap.visible?'brim':
   !still?'':b.heat>.44&&b.temp<37.35?'fire':cold>.15?'cold':
   hot>.15&&p.wipe<1.91?'wipe':'';
 if(p.pose!==choice){
  p.rise=Math.max(0,p.rise-dt/.36);
  if(!p.rise){p.pose=choice;p.age=0}
 }
 if(!p.pose)return;
 if(p.pose===choice)p.rise=Math.min(1,p.rise+dt/.39);
 p.age+=dt;
 const k=sm(0,1,p.rise),u=p.age;
 if(!k)return;
 switch(p.pose){
  case 'brim':case 'wipe':{
   const wipe=p.pose==='wipe',sweep=wipe?sm(.26,.62,u)*(1-sm(1.18,1.68,u))*(.5+.5*sin(7.3*u)):0;
   head.rotation.y=mix(head.rotation.y,-.044+.056*sweep,k);
   head.rotation.z+=k*(wipe?-.118:.034);
   head.rotation.x=mix(head.rotation.x, wipe?.102:-.075,k);
   // Resolve the contact after the head has moved, including the round
   // body scale. Wipe beneath the rim, keeping the sleeve outside the eye.
   const grip=wipe?V(-.563+.14*sweep,-.079,.326+.157*sweep):V(-.608,-.007,.283);
   grip.multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
   poseHand34(arms[0],grip,k,true,1.07);break
  }
  case 'drops':{
   const gaze=1-sm(.62,1.41,u);
   head.rotation.x+=k*(-.546*gaze+.15*(1-gaze));
   head.rotation.y-=k*(.116+.235*(1-gaze));
   poseHand34(arms[0],V(-.394,.423+.1*gaze+.03*sin(5*u),.668),k,false,-1.54);
   poseHand34(arms[1],V(.243,.361,.441),k);break
  }
  case 'fire':
   for(const a of arms)poseHand34(a,V(a.side*.206,.364+.057*sin(4*u),.668),k,false,a.side*sin(u*5));
   break;
  case 'cold':{
   const rub=sm(.17,.64,sin(u*2.1));
   for(const a of arms){
    const s=a.side,dy=mix(.141,.061*sin(u*14),rub);
    const x=Math.max(.032+.094*rub,sqrt(Math.max(0,.015625-dy*dy)));
    poseHand34(a,V(s*x,.413+s*dy+.016*shiver,.445+.073*rub),k,false,s*.48)
   }
   break
  }
  case 'shake':
   for(const a of arms)poseHand34(a,V(a.side*.754,.281+.067*flick,.131-.091*a.side*flick),k);
   break
 }
}
function frameBody34(w,b,dt){
 const p=bodyFx34,inside=indoors(),t=motion.t;
 if(p.owner!==life){
  Object.assign(p,{owner:life,inside,catch:0,wet:false,shake:0,wipe:0,breath:0,pose:'',rise:0});
  if(p.puff)p.puff.visible=false
 }
 tintGarment34(p);
 if(p.drops)p.drops.visible=false;
 for(const m of p.folds)if(m)m.visible=false;
 const action=task&&bodyActions34.includes(task.kind)?task:null;
 const wrap=action?.kind==='wrap34';
 const cloak=!!b.blanket||wrap;
 if(cloak&&!p.cloak)p.cloak=cloak34();
 if(p.cloak){
  p.cloak.visible=cloak&&!combat.range&&task?.kind!=='sleep';
  if(p.cloak.visible){
   const k=wrap?sm(.24,.61,task.u):1;
   p.cloak.scale.set(1,k,1+.045*motion.run);
   p.cloak.visible=k>.01;
   p.cloak.rotation.x=.086*motion.run+.034*sin(t*4)*w.wind
  }
 }
 const rain=inside||b.shelter||inBarn32()?0:w.rain;
 const cold=sm(36.2,34.45,b.temp),hot=sm(37.54,39.4,b.temp);
 const busy=!!(combat.aim||combat.glass||combat.range||survey33||fieldPose33.kind||handScenes.active||
  work32||isDead32()||dressing||panel||guideUp||task&&!action);
 if(p.inside!==inside){
  if(inside&&(b.wet>7||p.wet))p.shake=1;
  p.inside=inside
 }
 if(!p.wet&&rain>.11){p.wet=true;p.catch=2.18}
 if(rain<.035){p.wet=false;p.catch=0}
 if(!guideUp&&!panel&&!dressing)p.catch=Math.max(0,p.catch-dt);
 exhale34(p,w,b,dt,busy);
 if(busy||action||gun.visible){p.pose='';p.rise=0}
 if(busy)return;
 breeze34(w,t,rain,cold);
 if(action){taskPose34(p,action,t);return}
 if(gun.visible)return;
 p.wipe=hot>.15?(p.wipe+dt)%6.7:0;
 p.shake=Math.max(0,p.shake-dt/1.31);
 quietBody34(p,w,b,t,dt,rain,cold,hot)
}
