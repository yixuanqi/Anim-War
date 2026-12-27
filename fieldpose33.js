// The notebook, pencil and compass use torso coordinates, just like the paws.
// Keep only a pose envelope here. Reading or drawing never mutates game data.
const fieldPose33={kind:null,rise:0,age:0,progress:0};
function fieldProps33(p){
 const {rigid}=fieldKit,root=p.root=group(torso);
 root.name='随身测绘工具';
 const book=p.book=group(root),paper=0xffefbb;
 const mark=(o,c,x,y,z,w,d,angle=0)=>{
  const m=mesh(o,new T.BoxGeometry(w,.004,d),c,0);
  m.position.set(x,y,z);m.rotation.y=angle
 };
 const disc=(o,c,x,y,z,r,h,ink=0)=>{
  const m=mesh(o,new T.CylinderGeometry(r,r,h,24),c,ink);
  m.position.set(x,y,z);return m
 };
 // Leather cover, twin leaves, gilt corners and a red ribbon bookmark.
 box(book,0x82432a,0,-.029,0,.676,.038,.464,.018,.008);
 for(const s of [-1,1]){
  box(book,0xe8ba7d,s*.162,-.006,0,.317,.035,.429,.012,.003);
  box(book,paper,s*.162,.015,0,.317,.022,.429,.009,.002);
  for(const k of [-1,1])mark(book,0xc88a35,s*.277,.027,k*.18,.042,.01,-k*s*.72)
 }
 box(book,0x9c5b2e,0,.007,0,.022,.036,.439,.008,.002);
 box(book,0xcf4433,.042,.013,-.231,.04,.008,.124,.003,.002).rotation.x=-.21;
 cord(book,0x65b5bb,[[-.31,.027,-.07],[-.202,.027,.017],[-.116,.027,-.013],[.017,.027,.052],[.164,.027,.023],[.308,.027,.107]],.017);
 cord(book,0xc79655,[[.017,.027,.168],[.131,.027,.063],[.172,.027,-.05],[.303,.027,-.12]],.008);
 for(const [x,z] of [[.242,.145],[.196,.108],[.14,.143],[-.24,.109],[-.191,.146]]){
  disc(book,0x9bab54,x,.029,z,.034,.004)
 }
 for(const a of [-.78,.78])mark(book,0xcf4d34,.155,.034,-.027,.096,.018,a);
 for(let i=0;i<3;i++)mark(book,0xaa704d,.121-i*.009,.033,-.105-i*.025,.14-i*.018,.009);
 rigid(book);
 // Tip and ink follow the same arc-length parameter, so even a slow frame
 // reveals the complete stroke without adding new geometry to the scene.
 p.curve=new T.CatmullRomCurve3([[-.082,-.131],[-.174,-.102],[-.15,-.046],
  [-.229,-.026],[-.169,.033],[-.09,.076],[-.118,.123],[-.053,.161]].map(([x,z])=>V(x,.039,z)));
 p.stroke=mesh(book,new T.TubeGeometry(p.curve,48,.009,5),0x694934,0);
 const pen=p.pen=group(root);
 const piece=(c,y,h,base,tip=base,ink=.002)=>{
  const m=mesh(pen,new T.CylinderGeometry(tip,base,h,8),c,ink);m.position.y=y+h/2
 };
 piece(0x3e342f,0,.032,.002,.012,0);
 piece(0xffda8f,.032,.054,.012,.032);
 piece(0xf5ac22,.086,.329,.032);
 piece(0x7e968b,.415,.038,.034);
 piece(0xf26d56,.453,.053,.033);
 rigid(pen);
 const dial=p.dial=group(root),brass=0xe4a537;
 disc(dial,0x724326,0,0,0,.195,.075,.007);
 disc(dial,brass,0,.038,0,.2,.04,.004);
 disc(dial,0x22565a,0,.057,0,.178,.013);
 disc(dial,paper,0,.061,0,.15,.01);
 for(let i=0;i<16;i++){
  const a=TAU*i/16;
  mark(dial,0x365359,.13*sin(a),.067,.13*cos(a),i%4?.01:.018,i%4?.015:.041,a)
 }
 disc(dial,brass,0,.093,0,.023,.018,.002);
 const loop=mesh(dial,new T.TorusGeometry(.046,.012,7,17),brass,.003);
 loop.rotation.x=PI/2;loop.position.z=-.225;
 box(dial,brass,0,.026,.186,.143,.053,.045,.016,.004);
 rigid(dial);
 const cap=p.cap=group(dial,0,.052,.181);
 disc(cap,brass,0,0,-.181,.188,.036,.005);
 disc(cap,0xb97327,0,.018,-.181,.152,.006);
 disc(cap,0x28676b,0,-.018,-.181,.161,.008);
 for(const a of [-PI/4,PI/4])mark(cap,brass,0,-.024,-.181,.152,.037,a);
 rigid(cap);
 const needle=p.needle=group(dial,0,.079,0);
 for(const s of [-1,1]){
  const pointer=mesh(needle,new T.ConeGeometry(.042,.141,4),s>0?0xe23a26:0x305e83,.001);
  pointer.scale.z=.24;pointer.rotation.x=s*PI/2;pointer.position.z=.07*s
 }
 rigid(needle)
}

// Lower one knee while keeping the soles fitted to the local terrain. The
// initial knee comes from the planted ankle and calf, even when crouched.
function kneel33(w){
 const c=cos(hero.rotation.y),s=sin(hero.rotation.y);
 for(const {side,foot,thigh,calf} of legs){
  const back=side<0,x=back?-.226:.263,z=back?-.244:.193;
  const floor=clamp(floorAt(player.x+c*x+s*z,player.z+c*z-s*x)-player.y,-.09,.13);
  const hip=V(side*.17,0,0).applyQuaternion(torso.quaternion).add(torso.position);
  const jointAt=back?V(-.204,.162,.026):V(.248,.402+floor,.215);
  const knee=calf.position.clone().multiplyScalar(2).sub(foot.position).lerp(jointAt,w);
  foot.position.lerp(V(x,(back?.326:.217)+floor,z),w);
  if(back)foot.position.y+=.036*sin(PI*w);
  foot.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(back?.938:0,side*.186,0,'YXZ')),w);
  joint(thigh,hip,knee,.112);joint(calf,knee,foot.position,.081)
 }
}

function frameFieldPose33(dt,kind,u=0){
 const p=fieldPose33;
 if(p.root)p.root.visible=false;
 if(p.owner!==life){p.owner=life;p.kind=null;p.rise=0}
 if(!kind&&!p.kind)return;
 // Gear is already stowed by the action controller. Never steal the hands
 // from a gun, a survival interaction, dressing, or an escape animation.
 if(gun.visible||isDead32()||work32||combat.range||combat.aim||dressing||handScenes.active||
    life.field31?.captive||panel||(task&&task.kind!=='plot33')||(indoors()&&kind!=='map')){
  p.kind=null;p.rise=0;return
 }
 if(p.kind!==kind){
  p.rise=Math.max(0,p.rise-dt/.31);
  if(!p.rise){p.kind=kind;p.age=p.progress=0}
 }
 if(!p.kind)return;
 if(p.kind===kind){p.rise=Math.min(1,p.rise+dt/.31);p.progress=clamp(u,0,1)}
 p.age+=dt;
 const shade=p.kind==='observe',reading=p.kind==='map',draw=p.kind==='plot';
 const t=p.age,f=p.progress;
 const w=sm(0,1,p.rise)*(draw?sm(0,.177,f)*(1-sm(.817,1,f)):1);
 if(!w)return;
 if(!p.root&&!shade)fieldProps33(p);
 if(p.root){p.root.visible=!shade;p.dial.visible=p.book.visible=p.pen.visible=false}
 const breath=sin(2.65*t),sweep=sin(2.1*t),write=sm(.218,.765,f);
 const glance=draw?sm(.44,.535,f)*(1-sm(.535,.62,f)):0;
 const low=motion.low;
 const lean=draw?.144+.021*breath-.072*glance:shade?.049+.18*low:.069+.13*low;
 const twist=draw?-.16+.05*sweep:shade?-.346+.045*sweep:reading?.011*sweep:-.54+.043*sweep;
 const yaw=shade?.095*sweep+.224:draw?-.111+.03*sweep:reading?.101*sweep:-.207+.045*sweep;
 const tilt=shade?clamp(rig.pitch*.54-.093,-.182,.116):draw?.302-.31*glance:.287+.029*breath;
 if(draw)torso.position.lerp(V(-.026,.371+.005*breath,.017),w);
 torso.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(lean,twist,draw?.052:.014*sweep,'YXZ')),w);
 if(draw)kneel33(w);
 head.rotation.x=mix(head.rotation.x,tilt,w);head.rotation.y=mix(head.rotation.y,yaw,w);
 head.rotation.z=mix(head.rotation.z,shade?.027:draw?-.055:.022*breath,w);
 for(let i=0;i<2;i++){
  ears[i].rotation.x+=w*((shade?-.1:.121)+.052*sin(t*4.6+i)-glance*.16);
  ribbons[i].rotation.x+=w*(lean*.22+.058*sin(4*t+i))
 }
 // Rigid props open about their hinges and travel out from the hip.
 const ready=sm(.22,.93,w),raise=.11*(1-ready);
 let right,left;
 if(shade){
  // Pin the edge of the raised paw to the brim even as the head scans.
  right=V(-.617,steelCap.visible?.001:-.022,.285).multiply(head.scale)
   .applyQuaternion(head.quaternion).add(head.position);
  left=V(.307,.34+.015*breath,.324)
 }else if(draw||reading){
  const b=p.book;
  b.visible=ready>.001;b.scale.setScalar(ready);
  b.position.set(draw?.048:.013,.317+.007*breath-raise,draw?.606:.578);
  b.rotation.set((draw?-.31:-.495)+.03*sweep,.073+.054*sweep,.024*breath,'YXZ');
  b.updateMatrix();
  left=V(.244,-.126,-.045).applyMatrix4(b.matrix);
  right=V(-.244,-.126,-.045).applyMatrix4(b.matrix);
  p.stroke.geometry.setDrawRange(0,Math.round((draw?write:1)*48)*30);
  if(draw){
   const lift=.073*(1-sm(.173,.216,f)+sm(.765,.811,f));
   const tip=p.curve.getPointAt(write).add(V(0,lift,0)).applyMatrix4(b.matrix);
   const axis=V(-.59+.098*sin(f*35),.95,.031+.105*cos(f*39)).normalize().applyQuaternion(b.quaternion);
   right=tip.clone().addScaledVector(axis,.183);
   const size=sm(.73,.99,w);
   p.pen.visible=size>.001;p.pen.scale.setScalar(size);
   p.pen.position.copy(right).lerp(tip,size);p.pen.quaternion.setFromUnitVectors(Y,axis)
  }
 }else{
  const d=p.dial;
  d.visible=ready>.001;d.scale.setScalar(Math.max(.001,ready));
  d.position.set(-.213,.347+.012*breath-raise,.542);
  d.rotation.set(-.19+.052*breath,.06*sweep,.041*breath,'YXZ');
  p.cap.rotation.x=2.24*sm(.55,1,w);
  // Project geographic north into the inclined dial plane, including the
  // hero and torso rotations. A brief overshoot settles after opening.
  const q=d.getWorldQuaternion(new T.Quaternion());
  const ax=V(1,0,0).applyQuaternion(q),az=V(0,0,1).applyQuaternion(q);
  p.needle.rotation.y=Math.atan2(az.x,-ax.x)+.26*sin(15*t)*Math.exp(-8*t);
  d.updateMatrix();
  right=V(-.149,-.126,-.033).applyMatrix4(d.matrix);
  left=V(.228,.063,-.071).applyMatrix4(d.matrix)
 }
 for(const a of arms){
  const s=a.side,salute=shade&&s<0;
  const shoulder=V(s*(salute?.433:.34),salute?.672:.539,salute?.129:shade?.027:draw||reading?.091:.132);
  const goal=s<0?right:left;
  const guide=salute?V(-1.4,-.71,.225):V(s*.99,-.95,-.34);
  const jointAt=bend(shoulder,goal,guide,salute?.353:.299);
  const point=a.paw.position.clone().lerp(goal,w),elbow=a.elbow.clone().lerp(jointAt,w);
  const arc=sin(PI*w);
  point.x+=s*(salute?.144:.083)*arc;point.z+=.043*arc;
  elbow.x+=s*.064*arc;
  dressArm(a,a.shoulder.clone().lerp(shoulder,w),elbow,point);
  if(salute)a.paw.rotation.z+=1.16*w
 }
}
