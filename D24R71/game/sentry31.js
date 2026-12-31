// Grey wolf patrol. Each rigid part shares its vertex colours, geometry and
// cocoa outline with every guard. Only the joint transforms are per actor.
const sentryParts31=new Map();
function makeSentry31(index=0){
 const root=group(scene);
 const hitMeshes=[];
 root.name='灰狼巡逻兵 '+(index+1);
 const blue=0x445781,navy=0x263752,steel=0x44597a,brass=0xf6be52,
       grey=0x9099aa,cream=0xffebcf,coal=0x2f2123,russet=0xc04632,
       leather=0x814838,sole=0x482d2b;
 function part31(key,parent,draw){
  if(!sentryParts31.has(key)){
   const src=new T.Group(),model=new T.Group();
   draw(src);
   batch(src,model,true);
   for(const m of model.children)m.material=m.material===contourMat?outline:coat;
   sentryParts31.set(key,model)
  }
  const node=sentryParts31.get(key).clone();node.name=key;parent.add(node);
  // Meshes follow the rendered skeleton. Exclude the gun and ink silhouette.
  if(key!=='rifle')for(const m of node.children)if(m.material===coat)hitMeshes.push(m);
  return node
 }
 function ball(p,c,x,y,z,w,h,d,ink=.009){
  const sides=w>.32?24:w>.095?13:9;
  const o=env.mesh(p,new T.SphereGeometry(1,sides,Math.max(6,sides*.63|0)).scale(w,h,d),c,ink);
  o.position.set(x,y,z);return o
 }
 function brick(p,c,x,y,z,w,h,d,r=.01,ink=.008){
  // Reuse the toy carbine's bevelled edges before flattening the part.
  const o=box(p,c,x,y,z,w,h,d,r,0);
  o.userData.c=c;o.userData.w=ink;return o
 }
 function turn(p,c,profile,depth,ink=.012){
  const g=new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),24);
  return env.mesh(p,g.scale(1,1,depth),c,ink)
 }
 const body=part31('tunic',root,p=>{
  turn(p,blue,[[0,-.11],[.36,-.11],[.398,-.07],[.397,.04],[.355,.24],[.362,.51],[.323,.637],[.219,.72],[0,.72]],.853);
  turn(p,sole,[[.356,.087],[.412,.088],[.405,.215],[.347,.222]],.84,.007);
  brick(p,brass,0,.156,.347,.152,.092,.026,.012);
  for(const s of [-1,1]){
   const strap=brick(p,leather,.215*s,.42,.246,.081,.52,.055,.024,.005);
   strap.rotation.z=-s*.12;
   brick(p,leather,s*.324,.161,.198,.137,.169,.134,.035).rotation.y=s*.56;
   ball(p,brass,s*.343,.18,.266,.018,.018,.014,0);
  }
  for(let i=0;i<3;i++)ball(p,brass,0,.31+i*.119,.307,.028,.028,.011,.003);
  // Field pack with a rolled blanket and two brass toggles.
  brick(p,leather,0,.344,-.383,.678,.582,.332,.086,.012);
  brick(p,0xaa6840,0,.435,-.536,.677,.211,.089,.039);
  ball(p,0x778194,0,.712,-.40,.453,.119,.141);
  for(const s of [-1,1]){
   brick(p,sole,s*.19,.364,-.585,.082,.491,.042,.018);
   brick(p,brass,s*.19,.285,-.61,.086,.074,.023,.01,0);
   ball(p,sole,s*.193,.712,-.40,.060,.119,.139,.004)
  }
  ball(p,navy,0,.706,0,.391,.132,.34);
  ball(p,russet,0,.677,0,.387,.069,.344,.006)
 });
 const head=part31('wolf',body,p=>{
  ball(p,grey,0,-.015,0,.588,.519,.509,.014);
  // A short wedge-shaped muzzle, pale cheek tufts and upright triangular ears.
  for(const s of [-1,1]){
   ball(p,cream,s*.313,-.203,.195,.27,.175,.187,.004).rotation.z=.213*s;
   const tuft=env.mesh(p,new T.CylinderGeometry(.01,.149,.247,9),grey,.007);
   tuft.position.set(.518*s,-.071,.139);tuft.rotation.z=-s*1.25;
   const eye=group(p,.225*s,.002,.462);eye.rotation.y=s*.342;
   ball(eye,coal,0,0,0,.055,.077,.031,0);
   ball(eye,0xfff9ed,-.012,.029,.025,.015,.018,.008,0);
  }
  ball(p,cream,0,-.195,.443,.31,.176,.218,.008);
  ball(p,coal,0,-.114,.627,.116,.078,.079,.006);
  ball(p,0x9a8380,-.027,-.082,.69,.03,.011,.009,0);
  ball(p,0x6c3f31,0,-.227,.658,.009,.048,.006,0);
  // Slate helmet, wide rolled rim, twin brass chevrons.
  turn(p,steel,[[0,.134],[.65,.134],[.691,.156],[.681,.19],[.613,.237],[.577,.365],[.513,.458],[.421,.52],[.266,.574],[0,.597]],.925,.015);
  turn(p,navy,[[.661,.135],[.694,.149],[.694,.176],[.679,.184]],.926,.004);
  turn(p,0x2d3f5f,[[.615,.233],[.623,.241],[.605,.301],[.588,.304]],.927,0);
  for(const s of [-1,1]){
   const stripe=brick(p,brass,s*.049,.303,.563,.121,.046,.038,.015,.004);
   stripe.rotation.z=-s*.47;
   ball(p,brass,s*.564,.326,.172,.03,.032,.027,0)
  }
  ball(p,0x8fa4bf,-.258,.494,.351,.087,.016,.027,0).rotation.z=.312
 });
 head.position.set(0,1.267,.036);
 // Only these four rigid parts articulate. Both sides and all sentries
 // share the same geometry. Nothing moves at the idle breathing frequency.
 const expression=[-1,1].map(s=>{
  const ear=part31('wolf-ear',head,p=>{
   env.mesh(p,new T.CylinderGeometry(.02,.222,.647,9).scale(1,1,.58),0x67728c,.014);
   const inner=env.mesh(p,new T.CylinderGeometry(.009,.119,.402,9).scale(1,1,.38),0xe49279);
   inner.position.set(0,.014,.069);inner.rotation.x=-.14
  });
  ear.position.set(.459*s,.49,-.068);
  const brow=part31('wolf-brow',head,p=>ball(p,0x423033,0,0,0,.103,.026,.028,0));
  brow.position.set(.226*s,.09,.466);
  return {s,ear,brow}
 });
 const tail=part31('tail',body,p=>{
  ball(p,grey,0,.026,-.329,.153,.17,.367,.011).rotation.x=.27;
  ball(p,cream,0,.151,-.604,.119,.137,.181,.008).rotation.x=.626
 });
 tail.position.set(0,-.004,-.21);
 const rifle=part31('rifle',root,p=>{
  makeRifle(p,{group,mesh:env.mesh,box:brick,oval:ball});
  brick(p,navy,0,-.083,.215,.101,.183,.122,.02);
  brick(p,brass,0,.045,.567,.095,.145,.028,.008,.003);
 });
 // Paws ride with the gun but remain part of the body for hits.
 part31('paws',rifle,p=>{
  ball(p,sole,-.013,-.058,.005,.111,.119,.12);
  ball(p,sole,.041,-.063,.377,.128,.104,.109)
 });
 const limbs=[-1,1].map(s=>{
  const upper=part31('sleeve',root,p=>{
   ball(p,blue,0,0,0,.142,.253,.136);
   const band=env.mesh(p,new T.CylinderGeometry(.143,.145,.126,14),russet,.005);
   band.position.y=-.021;
   const edge=env.mesh(p,new T.CylinderGeometry(.145,.145,.02,14),brass);
   edge.position.y=-.058
  });
  const fore=part31('cuff',root,p=>{
   ball(p,blue,0,0,0,.117,.218,.113);
   ball(p,navy,0,.12,0,.112,.074,.109,.005)
  });
  const thigh=part31('thigh',root,p=>ball(p,navy,0,0,0,.167,.247,.166,.006));
  const shoe=part31('boot',root,p=>{
   brick(p,sole,0,.05,.059,.302,.068,.467,.032,.008);
   brick(p,leather,0,.133,.064,.29,.166,.452,.082);
   ball(p,leather,0,.254,-.019,.146,.173,.137);
   ball(p,sole,0,.327,-.018,.156,.057,.143,.005);
   brick(p,0xb07750,0,.235,.101,.201,.033,.042,.015,.002)
  });
  return {s,upper,fore,thigh,shoe}
 });
 // Solve positions in the root frame so a scan can turn the head without
 // twisting either wrist out of the stock. The gait is driven by travel.
 function link(node,a,b,r){
  const axis=b.clone().sub(a);
  node.position.lerpVectors(a,b,.5);
  node.scale.y=(axis.length()*.5+.085)/r;
  node.quaternion.setFromUnitVectors(Y,axis.normalize())
 }
 let phase=index*2.67,time=index*1.73,aim=0,gait=0;
 let forward=1,lateral=0,pivot=0;
 function step(dt,state){
  const {mode,pitch=0,hurt=0,fire=0,down=0,dx=0,dz=(state.speed||0)*dt,yaw=0,turn=0}=state;
  // Project the actual displacement onto the wolf's axes. Include each
  // boot's arc around the hips for a short shuffle when turning in place.
  const arc=.19*turn,distance=Math.hypot(dx,dz),travel=Math.hypot(distance,arc);
  if(travel>1e-6){
   forward=(sin(yaw)*dx+cos(yaw)*dz)/travel;
   lateral=(cos(yaw)*dx-sin(yaw)*dz)/travel;
   pivot=arc/travel
  }
  const alert=mode==='suspect'||mode==='search';
  const f=state.frame;
  const speed=f?f.speed:dt>0?distance/dt:0,watch=mode==='aim',run=sm(1.75,3.2,speed);
  const slump=sm(0,1,down),alive=1-slump,side=index%2?1:-1;
  time+=dt*alive;
  // Probe a position with quick, grounded steps. Reserve a flight phase
  // for the actual sprint. A longer stride there keeps cadence continuous.
  const sprint=f?sm(2.78,3.25,speed):run;
  const length=f?1.42+.32*run+.23*sprint:1.32+run*.65;
  const plant=f?.54-.037*run-.104*sprint:.51-.15*run;
  phase+=TAU*travel/length;
  if(dt>0)gait=mix(gait,Math.min(1,travel/dt*1.16),1-Math.exp(-dt*15));
  aim=f?f.ready:mix(aim,watch?1:mode==='chase'?.46:alert?.24:0,1-Math.exp(-dt*12));
  const a=aim*alive,walk=gait*alive,stride=sin(phase)*walk;
  const breathe=f?.005*sin(1.92*time)*(1-.75*a):.012*sin(2.75*time);
  // The hips rise over the supporting sole and settle as weight transfers.
  const bob=(f?-.027:.043)*walk*cos(phase*2)+breathe*alive;
  const tilt=clamp(f?.pitch??pitch,-.53,.53),scan=f?f.look:(state.gaze??(sin(time*1.34)*.11))*(1-a)*alive;
  const listen=f?.listen||0,brace=f?.brace||0;
  for(const {s,ear,brow} of expression){
   ear.rotation.set(.19*listen-.23*brace,0,-s*(.36-.27*listen+.15*brace));
   brow.position.y=.09+.026*listen-.018*brace;
   brow.rotation.set(0,s*.342,s*(f?.115-.22*listen+.30*brace:.29),'YXZ')
  }
  const hip=.694+bob-.066*run-.036*a-.09*hurt-.299*slump;
  body.position.set(-side*.3*slump,hip,-.094*hurt-.25*slump);
  body.rotation.set(.032+.115*run-.164*hurt-.085*fire-.26*slump,
   -.261*a-.139*stride,side*(.166*hurt+1.376*slump)+.036*stride,'YXZ');
  head.rotation.set(-.026-.086*run-.62*tilt*a-.134*hurt-.116*fire+.18*slump,
   .252*a+.121*stride+scan,.051*a+.082*scan+.163*slump,'YXZ');
  if(f){
   // Chest follows the glance. Settle lower into the stock instead of freezing
   // the whole skeleton when the observer confirms the sighting.
   const probe=f.caution;
   // The head is taller than an entire leg. A small roll at the belt
   // used to throw the helmet sideways by more than half a boot per step.
   // Transfer weight at the hip and counter-rotate the neck independently.
   const twist=.045*stride,roll=.017*stride;
   body.position.x=(.026+.005*run)*stride;
   body.position.y+=.043*f.startle-.044*a-.043*probe;
   body.rotation.x+=.047*walk+.085*a-.114*f.startle+.052*probe;
   body.rotation.y=-.261*a-.42*brace+.18*f.look-twist;
   const sideLean=.28*(f.asideX*cos(yaw)-f.asideZ*sin(yaw));
   const forwardLean=.28*(f.asideZ*cos(yaw)+f.asideX*sin(yaw));
   body.rotation.z=side*.166*hurt+roll+.055*f.lean-sideLean;
   body.rotation.x+=forwardLean;
   head.rotation.x+=-.035*walk-.064*a-.033*f.startle-.052*probe;
   head.rotation.y=.252*a+.42*brace+.82*f.look+twist;
   head.rotation.x-=.8*forwardLean;
   // Pitch and yaw also contribute to world roll. Read that residual after
   // raising the stock so a scan does not bank the helmet like a turn.
   const q=body.quaternion.clone().multiply(head.quaternion);
   const bank=Math.atan2(2*(q.x*q.y+q.z*q.w),1-2*(q.x*q.x+q.z*q.z));
   head.rotation.z+=.051*a+.031*scan+.008*stride+.018*f.lean-.2*sideLean+.15*side*hurt-bank;
   f.pump=sin(phase-1.66)*walk*(.174+.075*run);
   f.rise=(.05+.10*run)*walk;
  }
  tail.rotation.y=.46*stride+.16*sin(time*2.62);
  tail.rotation.x=-.176+.11*walk*cos(phase*2);
  rifle.position.set(-.25-.065*a,.997+bob+.256*a-.148*hurt-.681*slump,.443+.053*a-.104*fire);
  rifle.rotation.set(.26*(1-a)-tilt*a-.197*fire+.077*stride,.981*(1-a)+.63*slump,-.092*(1-a)-.1*hurt,'YXZ');
  if(f){
   // Low ready across both palms, with the muzzle below the eye line.
   // On confirmation the support arm guides the barrel into the sight line.
   const low=f.caution*(1-brace);
   rifle.rotation.y+=f.look*a+.365*low;
   rifle.rotation.x=.26*(1-a)-tilt*a-.138*fire+.072*low+.024*stride*(1-a);
   rifle.position.y+=.04*f.startle+.012*stride*(1-a)-.048*low;
   rifle.position.x+=.016*stride*(1-a);
   rifle.rotation.z+=.018*stride*(1-a);
   // Pivot at the butt while looking up/down. The wrist solver keeps the
   // forearm within reach as the guard brings the stock to the shoulder.
   if(brace>.001){
    const pad=V(-.346,.565,.106-.049*fire).applyQuaternion(body.quaternion).add(body.position);
    rifle.position.lerp(pad.sub(V(0,-.047,-.324).applyQuaternion(rifle.quaternion)),brace)
   }
  }
  for(const {s,upper,fore,thigh,shoe} of limbs){
   const shoulder=V(s*.346,.565,0).applyQuaternion(body.quaternion).add(body.position);
   const wrist=(s<0?V(-.026,-.058,0):V(.045,-.065,.363)).applyQuaternion(rifle.quaternion).add(rifle.position);
   const elbow=bend(shoulder,wrist,V(s*.66,-1,-.36),.325);
   link(upper,shoulder,elbow,.253);link(fore,elbow,wrist,.218);
   // During stance the planted sole slides back relative to the body by
   // exactly the distance covered. Only the returning foot leaves the ground.
   const cycle=(phase/TAU+(s>0?0:.5))%1;
   const swing=clamp((cycle-plant)/(1-plant),0,1);
   const lift=sin(PI*swing)*walk;
   const dz=cycle<plant?plant/2-cycle:plant*(sm(0,1,swing)-.5);
   const stepZ=dz*length*walk;
   const z=stepZ*(forward-s*.46*pivot)+s*.082*a+slump*(.31+.21*s);
   const x=s*(.178+.042*a+.057*slump)+clamp(stepZ*lateral,-.11,.11);
   const height=f?.126+.026*run+.072*sprint:.147+.074*run;
   shoe.position.set(x,height*lift+.103*slump,z);
   // Push from the toe, then lead with the heel before the next plant.
   shoe.rotation.set((f?.54:.406)*lift*cos(PI*swing)-slump*.761,.14*s,s*.04*lift,'YXZ');
   const knee=V(0,.333,-.028).applyQuaternion(shoe.quaternion).add(shoe.position);
   const jointTop=V(s*.156,.014,0).applyQuaternion(body.quaternion).add(body.position);
   link(thigh,jointTop,knee,.247)
  }
 }
 const muzzle=()=>{rifle.updateWorldMatrix(true,false);return rifle.localToWorld(V(0,.085,.836))};
 step(0,{mode:'patrol'});
 return {root,head,hitMeshes,step,muzzle}
}
