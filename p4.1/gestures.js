// P2 • props are rigid meshes. Arms solve back from each grip in hip space.
// The base pose runs every frame, including the transition out of an action.
const handScenes=Object.create(null);
function initGestures(){
 if(handScenes.root)return;
 const h=handScenes,root=h.root=group(hero);
 const prop=name=>h[name]=group(root);
 const pin=(p,col,a,b,r,ink=.005)=>{
  const dir=b.clone().sub(a),m=mesh(p,new T.CylinderGeometry(r,r,dir.length(),10),col,ink);
  m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(Y,dir.normalize());return m
 };
 const pry=prop('iron32');
 box(pry,0x536279,0,0,0,.09,.054,.54,.01,.004);
 box(pry,0xc3d1cf,0,0,.276,.104,.046,.097,.01,.002);
 oval(prop('stone32'),0x8a7660,0,0,0,.099,.086,.107,.006);
 const apple=prop('apple');
 for(const s of [-1,1])oval(apple,s<0?0xe43f24:0xf34127,s*.047,.013,0,.109,.14,.151,.005);
 pin(apple,0x6c4223,V(0,.093,0),V(.035,.209,0),.014);
 oval(apple,0x84b32e,-.052,.161,.008,.082,.031,.041,.004).rotation.z=-.39;
 oval(apple,0xffaf75,-.093,.073,.117,.018,.034,.013,0).rotation.z=-.37;
 const bread=prop('bread');
 oval(bread,0xd8862b,0,0,0,.227,.119,.117,.008);
 for(const x of [-.112,0,.112]){
  const cut=oval(bread,0xffcb6a,x,.108-2.2*x*x,0,.016,.018,.071,0);
  cut.rotation.set(0,.32,-2.6*x);
 }
 for(const name of ['potato','roast']){
  const p=prop(name);
  oval(p,name==='roast'?0x93502a:0xce9357,0,0,0,.178,.131,.118,.007);
  if(name==='roast'){
   oval(p,0xffc65a,0,.09,0,.153,.076,.083,.006);
   box(p,0xffee98,.023,.164,0,.083,.037,.074,.01,.003).rotation.y=.29;
  }else for(const s of [-1,1])oval(p,0x915224,s*.08,.03,.101,.014,.011,.008,0)
 }
 const carrot=prop('carrot');
 turned(carrot,0xff8520,[[0,-.224],[.028,-.207],[.105,.091],[.094,.146],[0,.16]],1,.008);
 for(let i=-1;i<=1;i++)oval(carrot,i?0x64a52b:0xa7c83c,i*.047,.214,0,.042,.097,.034,.004).rotation.z=-i*.55;
 const berry=prop('berry'), twig=prop('herb');
 for(let i=-1;i<=1;i++){
  oval(berry,0xa33058,i*.077,i?0:.045,.03-.06*Math.abs(i),.075,.079,.072,.005);
  oval(twig,i?0x90ba42:0x408435,i*.063,.071,.004,.055,.13,.025,.004).rotation.z=-i*.44;
  pin(twig,0x709b32,V(-i*.028,-.14,0),V(i*.055,.1,0),.016)
 }
 const sticks=prop('wood');
 for(let i=-1;i<=1;i++){
   const log=group(sticks,i*.089,0,i===0?.067:0);log.rotation.z=i*.089;
   pin(log,0x99512c,V(0,-.201,0),V(0,.211,0),.065);
   pin(log,0xfbc17a,V(0,.211,0),V(0,.22,0),.059,0)
 }
 sticks.rotation.z=-1.14;
 const tin=prop('tin');
 turned(tin,0x799f9d,[[0,-.132],[.109,-.132],[.116,-.124],[.116,.124],[.109,.132],[0,.132]],1,.006);
 turned(tin,0xffd780,[[.118,-.072],[.118,.072]],1,.003);
 const flask=prop('water');
 turned(flask,0x4d968d,[[0,-.19],[.113,-.19],[.146,-.145],[.149,.059],[.139,.12],[.06,.183],[.049,.188],[.049,.25],[0,.25]],.77,.007);
 turned(flask,0xe8b967,[[.055,.186],[.057,.221],[.064,.224],[.064,.254],[.046,.254]],1,.004);
 turned(flask,0x2f6559,[[.147,-.108],[.155,-.104],[.155,-.053],[.148,-.048]],.78,.003);
 const soup=prop('soup');
 turned(soup,0xffedc5,[[0,-.144],[.098,-.144],[.132,-.122],[.173,-.074],[.198,.011],[.21,.044],[.194,.052],[.179,.013],[0,0]],1,.006);
 turned(soup,0x44767a,[[.205,.024],[.213,.043],[.206,.055],[.186,.052]],1,.003);
 oval(soup,0xf79d22,0,.028,0,.179,.015,.179,0);
 for(const s of [-1,1])box(soup,s<0?0x88a92c:0xffc250,s*.065,.047,.041,.085,.032,.054,.01,0).rotation.y=s*.51;
 const stew=prop('stew');
 turned(stew,0x538f89,[[0,-.148],[.103,-.137],[.147,-.119],[.204,.031],[.193,.052],[.165,.012],[0,0]],1,.006);
 oval(stew,0xb94425,0,.031,0,.182,.021,.182,0);
 for(let i=0;i<5;i++)oval(stew,i%2?0xf4aa50:0xffdc8e,.102*cos(i*TAU/5),.052,.102*sin(i*TAU/5),.038,.017,.027,0);
 const tea=prop('tea');
 turned(tea,0xfff0cc,[[0,-.135],[.089,-.135],[.109,-.122],[.123,.123],[.112,.136],[.109,.093],[0,.09]],1,.006);
 turned(tea,0x3b6c70,[[.122,.113],[.124,.128],[.116,.139],[.109,.133]],1,.003);
 oval(tea,0xb13f39,0,.11,0,.111,.009,.111,0);
 cord(tea,0xffefa7,[[.111,.081,0],[.19,.085,0],[.202,.021,0],[.13,-.064,0],[.096,-.06,0]],.019);
 const spoon=prop('spoon');
 pin(spoon,0xb8622e,V(0,-.056,0),V(0,1,0),.025,.006);
 oval(spoon,0xc37432,0,-.007,0,.073,.091,.039,.009);
 oval(spoon,0xeaa764,0,1,0,.041,.069,.043,.006);
 const spark=prop('spark');
 pin(spark,0xffcb74,V(0,0,0),V(0,.384,0),.018,.004);
 h.ember=group(spark,0,.387,0);
 for(const [radius,col,y] of [[.061,0xff6a1f,0],[.047,0xffec71,.025]]){
   const glow=new T.Mesh(new T.SphereGeometry(radius,9,7),new T.MeshBasicMaterial({color:col}));
   h.ember.add(glow);glow.position.set(0,y,radius<.06?.026:0);glow.scale.y=1.45;
 }
 const gauze=prop('bandage');
 turned(gauze,0xfff2da,[[0,-.077],[.114,-.077],[.116,.077],[0,.077]],1,.005);
 turned(gauze,0xe5b87c,[[.117,-.023],[.117,.023]],1,0);
 pin(gauze,0x91532c,V(0,.077,0),V(0,.081,0),.045,0);
 h.wrap=prop('wrap');
 turned(h.wrap,0xfff0d6,[[0,-.068],[.145,-.064],[.145,.064],[0,.067]],1,.005);
 turned(h.wrap,0xdeb883,[[.146,-.016],[.146,.009]],1,0).rotation.z=.154;
 const bag=prop('bag');
 h.flap=group(bag,0,.128,.126);
 box(bag,0xce8234,0,-.01,0,.58,.352,.32,.067,.011);
 box(bag,0x5f321a,0,.157,0,.53,.027,.264,.011,.004);
 box(h.flap,0xe9a545,0,.178,0,.557,.37,.065,.03,.008);
 for(const s of [-1,1])box(bag,0xffbc5c,.152*s,.003,.155,.05,.29,.034,.009,.004);
 oval(h.flap,0xffdb89,0,.304,-.036,.036,.036,.012,.003);
 h.map=group(bag,.055,.165,0);
 box(h.map,0xffe3af,0,.01,0,.21,.246,.028,.01,.004);
 box(h.map,0x87b1a3,.02,.056,-.018,.147,.061,.009,.003,0);
 h.lids=eyes.map((e,i)=>{
  const lid=group(head,e.position.x,e.position.y,e.position.z);lid.rotation.y=e.rotation.y;
  cord(lid,0x402114,[[-.065,.009,-.001],[0,-.016,.013],[.065,.009,-.001]],.011);
  lid.visible=false;return lid
 });
 root.traverse(o=>{if(o.isMesh&&o.material!==outline)o.castShadow=true});
 root.visible=false;h.props=root.children.slice();
}
function gesture(kind,u,item,time,fireHeight=0,fireDistance=1.42){
 const h=handScenes;
 if(!h.root)return;
 if(h.active){
   h.root.visible=false;
   for(const m of h.props)m.visible=false;
   for(const lid of h.lids)lid.visible=false;
   for(const e of eyes)e.visible=true;
   gear.tail.visible=true;
   gear.pack.visible=gear.straps.visible=wearing.bag!==2;
   steelCap.visible=wearing.hat===0;beret.visible=wearing.hat===1;
   h.active=false
 }
 if(kind!=='bag'&&kind!=='bandage'&&kind!=='eat'&&kind!=='drink')h.bagPose=null;
 if(!kind)return;
 u=clamp(u,0,1);
 const fade=(a,b)=>{const w=clamp((u-a)/(b-a),0,1);return w*w*(3-2*w)};
 const w=fade(0,.198)*(1-fade(.822,1));
 if(w<=0)return;
 h.active=h.root.visible=true;
 for(const m of h.props)m.visible=false;
 gun.visible=false;
 const sl=kind==='sleep',bag=kind==='bag',search=kind==='search',pick=kind==='pick',eat=kind==='eat',drink=kind==='drink',light=kind==='light',cook=kind==='cook',water=kind==='water',wrap=kind==='bandage';
 const breath=sin(time*2.9),phase=TAU*u,put=fade(.14,.39)*(1-fade(.65,.88));
 const reach=fade(.08,.34)*(1-fade(pick?.39:.56,.79));
 const stir=phase*2.77,swirl=sin(stir),rock=cos(stir);
 const hold=fade(.12,.4)*(1-fade(.6,.91));
 const bite=hold*(.79-.21*cos(phase*3));
 const bendDown=search||pick||light||cook;
 let lean=.05,twist=0,roll=0,hip=.585,offset=.006,pitch=.11,look=0,ear=.06;
 let lx=0,blink=false;
 if(bendDown){
  const bob=search?sin(phase*4)*.048*reach:cook?swirl*.033:0;
  hip=cook?.576:pick?.392:.354;
  lean=pick?.255+.66*reach:search?.33+.14*reach+bob:light?.44+.26*reach:.036+.021*rock;
  offset=pick?-.062+.083*reach:cook?.066:.025;
  roll=pick?.095*reach:cook?-.094+.018*swirl:.046+bob;
  twist=search?.175*swirl:pick?.16*reach:cook?.026*swirl:.097;
  pitch=.28-.68*lean+(light?.24:pick?.178:0);
  look=search?-.2*swirl:cook?-.14*swirl:-.119;
  lx=pick?-.08*reach:cook?0:-.048;ear=.02+.25*reach+.08*rock;
 }else if(kind==='pry32'){
  lean=.18+.073*sin(time*5);twist=.067*cos(phase*6);
  hip=.52;offset=.085;pitch=.023;ear=.08*swirl;
 }else if(kind==='toss32'){
  twist=.39-.83*fade(.21,.52);lean=.27*fade(.24,.5);ear=.16*swirl;
 }else if(water){
  lean=.066+.355*reach;offset=.09*reach;pitch=.167-.54*lean;twist=.14*reach;look=-.125;ear=.13*reach;
 }else if(eat||drink){
  lean=.044-.115*hold;
  pitch=drink?.246-.158*hold:.226-.073*bite+.051*cos(3*phase)*put;
  look=drink?.04:-.099*hold;ear=.103-.211*hold+.065*sin(phase*3);
  blink=hold>.89&&u<.59;
 }else if(wrap){
  pitch=.255+.032*put;lean=.071+.039*put;twist=.084;look=.16;ear=.125;
  // The arm targets already use torso space. Follow the crouch solver for the
  // pelvis and keep the boots planted instead of lifting the head to standing.
  if(params.crouch&&ridge41.status==='play'){
   hip=torso.position.y-.006*breath;offset=torso.position.z;
   lean=torso.rotation.x+.039*put;pitch-=.13*motion.low
  }
 }else if(bag){
  gear.pack.visible=gear.straps.visible=w<.37&&wearing.bag!==2;
  pitch=.324+.052*sin(time*4.1);lean=.145;look=.138*sin(time*2.24);ear=.16;twist=.05;
 }else if(sl){
  // Turn over the rabbit's back. The +Z axis now points to the pillow.
  gear.pack.visible=gear.straps.visible=gear.tail.visible=steelCap.visible=beret.visible=false;
  lean=-PI/2+.24+.012*sin(time*2.1);twist=PI;
  hip=.37+.013*sin(time*2.1);offset=.56;pitch=-.24+.025*sin(time*2.1);
  look=-.18+.035*sin(time*1.22);ear=.099;blink=w>.52;
 }
 torso.position.lerp(V(lx,hip+.006*breath,offset),w);
 const qBody=new T.Quaternion().setFromEuler(new T.Euler(lean,twist,roll,'YXZ'));
 torso.quaternion.slerp(qBody,w);
 head.rotation.x=mix(head.rotation.x,pitch,w);
 head.rotation.y=mix(head.rotation.y,look,w);
 head.rotation.z+=w*(sl?.078:bag?.045*sin(time*3.13):.043*sin(2*phase));
 for(let i=0;i<2;i++){
   const side=i*2-1;
   ears[i].rotation.x+=w*(ear+.052*sin(time*4.6+side));
   ears[i].rotation.z-=side*w*(sl?.165:.047*cos(time*4.21+i));
   if(sl){
    ribbons[i].rotation.x=mix(ribbons[i].rotation.x,-.02,w);
    ribbons[i].rotation.y=mix(ribbons[i].rotation.y,1.37+.2*i,w);
   }else ribbons[i].rotation.x+=w*(.23*lean+.049*sin(time*4+i));
   if(blink){eyes[i].visible=false;h.lids[i].visible=true}
 }
 if(cook){
  for(const l of legs)solveLeg352(l,V(l.side*.17,0,0).applyQuaternion(torso.quaternion).add(torso.position))
 }else if(bendDown)kneel33(w);
 else if(sl){
  for(const l of legs){
   const {side:s,foot}=l;
   const hip=V(.17*s,0,0).applyQuaternion(torso.quaternion).add(torso.position);
   foot.position.lerp(V(-s*.181,.23,.21),w);
   foot.position.y+=.107*sin(PI*w);
   foot.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-1.41,PI-.16*s,.01,'YXZ')),w);
   solveLeg352(l,hip)
  }
 }
 const world=p=>p.applyQuaternion(torso.quaternion).add(torso.position);
 const local=p=>p.clone().sub(torso.position).applyQuaternion(torso.quaternion.clone().invert());
 const show=(o,point,size=1,ax=0,ay=0,az=0)=>{
  o.visible=size>.004;o.position.copy(point);o.scale.setScalar(Math.max(.001,size));o.rotation.set(ax,ay,az,'YXZ');return o
 };
 const cargo=typeof item==='string'&&h[item]&&h.props.includes(h[item])?h[item]:h.apple;
 let L=world(V(-.355,.29,.38)),R=world(V(.355,.29,.38)),brace,stirBowl;
 // Close the hands on the item at belt level, then lift it. Only the
 // bitten food changes size. The prop never floats on the approach arc.
 const grip=sm(.67,1,w),takeItem=w>.67;
 const engage=eat||drink||water?Math.min(1,w/.69):w;
 if(search||pick){
  const take=fade(pick?.35:.51,pick?.63:.76),grab=fade(pick?.285:.45,pick?.38:.53);
  // The prop travels from the ground or drawer to the jacket pocket.
  // Parenting the return to the chest keeps fruit clear of the muzzle.
  const home=world(V(-.366,.355,.471));
  const near=pick?V(-.295,.196,.609):world(V(-.322+.094*swirl,.228+.058*rock,.445+.053*swirl));
  if(pick)near.y+=.217*(1-reach)*(1-take);
  L=near.lerp(home,take);
  R=world(pick?V(.413,.255,.284):V(.346,.246-.048*rock,.462-.043*swirl));
  show(cargo,L,.86*grab*(1-fade(.776,.88)),.036,.065,item==='wood'?1.17:.23);
 }else if(kind==='pry32'){
  const stroke=sin(time*5);
  // Orbit the grip around the slot so the blade has a fixed fulcrum.
  // The free hand and the head follow the movement of the shoulder.
  const arc=V(.026*cos(time*4),-.039+.084*stroke,-.47).setLength(.4745);
  L=item==='boards'?V(-.24,1.04,1.187).add(arc):world(V(-.246,.6+.057*stroke,.486+.022*stroke));
  R=world(V(.249,.585-.05*stroke,.507));
  if(item==='boards'){
   const iron=show(h.iron32,L,1,.66*(1-w),.02,.16);
   iron.quaternion.slerp(new T.Quaternion().setFromUnitVectors(V(0,0,1),arc.negate().normalize()),sm(.5,.96,w))
  }
 }else if(kind==='toss32'){
  // A sidearm arc outside the round head, then follow through to the hip.
  const f=fade(.18,.49),out=fade(.5,.815);
  L=world(V(-.577-.116*sin(PI*f)+.122*f,.445+.123*f-.302*out,-.254+.732*f-.138*out));
  R=world(V(.498,.315,.241-.25*f));
  if(f<1&&w>.13)show(h.stone32,L,1)
 }else if(cook){
  // Work from a standing stance. Lift the wooden spoon over the rim
  // before dipping it, then lift it clear before bringing it back.
  const dip=fade(.239,.31)*(1-fade(.72,.786));
  L=V(-.59+.04*swirl,1.357+.016*rock+.73*fireHeight,.556+.034*rock);
  R=world(V(.384,.237,.326));
  stirBowl=V(.071*swirl,.928+.004*rock+fireHeight+.19*(1-dip),fireDistance+.039+.052*rock)
 }else if(light){
  const strike=sin(phase*5)*.06*(1-fade(.46,.51));
  L=V(-.201+strike,.476-.119*reach+fireHeight,.635+.142*reach+.47*(fireDistance-1.42));
  R=V(.165,.487+.049*rock,.701-.29*fade(.46,.635));
  const match=show(h.spark,L,fade(.117,.24)*(1-fade(.684,.873)));
  match.quaternion.setFromUnitVectors(Y,V(.23,-.065,.89).normalize());
  h.ember.visible=u>.393;h.ember.scale.setScalar(1+.21*swirl);
 }else if(water){
  const mid=world(V(-.098,.245,.40)).lerp(V(-.103,.938-.227*reach,.51+.347*reach),grip);
  L=mid.clone().add(V(-.142,.026,-.034));R=mid.clone().add(V(.138,.11,-.036));
  show(h.water,mid,+takeItem,1.69*reach,0,.12);
 }else if(eat||drink){
  // The flask pivots about its rim rather than rotating about its centre.
  const mouth=V(0,-.222,.427).multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
  const mug=item==='tea',bowl=item==='soup'||item==='stew'||item==='tin';
  const food=drink&&!mug?h.water:cargo;
  const angle=mug?-.91*hold:drink?-1.26*hold:bowl?-.56*hold:.097-.241*bite;
  const rim=mug?V(0,.13,-.112):drink?V(0,.239,0):bowl?V(0,.049,-.168):item==='herb'?V(0,.059,-.046):item==='berry'?V(0,.062,-.065):item==='carrot'?V(0,.055,-.061):V(0,.065,-.121);
  const mid=V(0,.244+.109*grip,.374+.118*grip).lerp(mouth.sub(rim.applyAxisAngle(V(1,0,0),angle)),drink?hold:bite);
  const size=(takeItem?1:0)*(eat&&!bowl?1-.18*fade(.437,.593):1);
  const piece=show(food,world(mid.clone()),size);
  piece.quaternion.copy(torso.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(angle,0,item==='carrot'?1.33:0)));
  const r=mug?.159:drink?.187:item==='tin'?.188:bowl?.217:item==='herb'?.156:.213;
  const palm=drink&&!mug?-.059*hold:-.059;
  L=world(mid.clone().add(V(-r,-.043,palm)));R=world(mid.clone().add(V(r,-.043,palm)));
 }else if(wrap){
  // Brace one sleeve and work across the exposed side of the forearm.
  // Both the roll and the working paw follow the same local contact normal.
  const stroke=.67-1.22*fade(.22,.42)+1.12*fade(.43,.566)-.96*fade(.576,.73)+.39*fade(.73,.81);
  const press=fade(.682,.787),rise=.027*put-.014*press;
  brace=V(.252,.322+rise,.235);
  const tip=V(.307,.363+rise-.023*stroke,.532);
  const axis=tip.clone().sub(brace).normalize();
  const radial=V(-axis.z,0,axis.x).normalize().applyAxisAngle(axis,-stroke);
  const centre=brace.clone().lerp(tip,.452+.066*fade(.3,.707));
  const wrapPoint=centre.clone().addScaledVector(radial,.343-.081*press);
  const size=.726*fade(.096,.206)*(1-press);
  const roll=show(h.bandage,world(wrapPoint.clone().addScaledVector(radial,-.174*size)),size);
  roll.quaternion.copy(torso.quaternion).multiply(new T.Quaternion().setFromUnitVectors(Y,axis));
  roll.rotateY(-stroke*2.4);
  R=world(tip);
  L=world(wrapPoint);
 }else if(bag){
  // Retrieve the satchel around the hip by its top handle. The second
  // paw waits while it swings around, then raises the flap and checks it.
  const t=sin(time*3.55),turn=sm(.36,1,w);
  const centre=V(-.673*(1-turn),.248+.056*sin(PI*turn),-.165+.682*turn);
  show(h.bag,world(centre.clone()),+(w>=.37),.086,.04*breath);
  h.flap.rotation.x=PI-(PI-.49-.044*breath)*grip;h.map.position.y=-.043+(.214+.039*t)*grip;
  L=world(centre.clone().add(V(-.27*turn,.136*(1-turn),-.034*turn)));
  R=world(V(.144+.079*breath,.439+.059*t,.461));
 }else if(sl){
  L=world(V(-.091,.31,.346));R=world(V(.10,.259,.354));
 }
 // An item selected from the bag starts in the previous two-handed pose.
 // Blend the elbow itself so the bend never snaps as the action begins.
 if(bag)h.bagPose??=arms.map(()=>({hand:V(),elbow:V()}));
 for(const [i,arm] of arms.entries()){
  const s=arm.side,fromBag=!bag&&u<.198&&h.bagPose?.[i];
  const shoulder=arm.shoulder.clone(),target=local(s<0?L:R);
  if(search||pick||cook||kind==='toss32'||kind==='pry32'||light){
   reachArm351(arm,target,w);
   if(s<0){
    const grip=world(arm.paw.position.clone());
    if(search||pick)cargo.position.copy(grip).add(V(-.008,.082,.077));
    else if(cook){
     // The spoon tip traces a circle in the pot while its handle goes
     // through the animated paw even during the lift and put-down.
     const size=fade(.125,.274)*(1-fade(.762,.87));
     const spoon=show(h.spoon,stirBowl,size);
     const axis=grip.clone().sub(stirBowl);
     spoon.position.lerp(grip,1-size);
     spoon.scale.y*=axis.length()+.125;spoon.quaternion.setFromUnitVectors(Y,axis.normalize())
    }else if(kind==='pry32')h.iron32.position.copy(grip).add(V(0,0,.15).applyQuaternion(h.iron32.quaternion));
    else if(light)h.spark.position.copy(grip);
    else h.stone32.position.copy(grip).add(V(-.073,.096,.066).applyQuaternion(torso.quaternion))
   }
   continue
  }
  const blend=bag?(s<0?Math.min(1,w/.39):sm(.42,1,w)):engage;
  const point=target.clone().lerp(fromBag?fromBag.hand:arm.paw.position,1-blend);
  const arc=sin(PI*blend);
  point.x+=s*(wrap?.118:.05)*arc;point.z+=(wrap?.115:.038)*arc;
  const pole=(fromBag?fromBag.elbow:arm.elbow).clone().sub(shoulder).normalize();
  const guide=wrap?(s>0?brace.clone().sub(shoulder):V(-1,-.36,.53)):V(s*.89,-.86,-.51);
  pole.lerp(guide,sm(0,.68,blend));
  solveArm352(arm,shoulder,point,pole);
  point.copy(arm.paw.position);
  const elbow=arm.elbow;
  if(wrap&&s<0){
   h.bandage.position.add(point.clone().sub(target).applyQuaternion(torso.quaternion))
  }else if(wrap){
   const centre=elbow.clone().lerp(point,.452+.066*fade(.3,.707));
   const strip=show(h.wrap,world(centre),fade(.235,.319)*(1-fade(.84,.94)));
   strip.scale.y*=.36+.64*fade(.285,.724);
   strip.quaternion.copy(torso.quaternion).multiply(arm.fore.quaternion)
  }
  if(bag){
   h.bagPose[i].hand.copy(point);h.bagPose[i].elbow.copy(elbow)
  }
 }
}
