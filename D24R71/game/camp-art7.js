// The table and stove use the same metres for props, sight and navigation.
const campFurniture7=[
 {id:'stove7',x:-12.15,z:12.47,w:1.30,h:1.01,d:1.14},
 {id:'table7',x:-5.695,z:12.5,w:1.18,h:.86,d:1.45}
];
function campSolids7(){
 for(const {id,x,z,w,h,d} of campFurniture7)
  transientSX.push(solidSX(x,heightSX(x,z)+h*.5,z,w,h,d,id))
}
function stoveModel7(p){
 box(p,0x56404a,0,.085,0,1.30,.17,1.14,.063);
 for(const s of [-1,1]){
  box(p,0xa1543c,s*.465,.303,0,.28,.32,1.03,.039);
  box(p,0xc77951,s*.47,.46,0,.288,.117,1.04,.027);
  for(let i=0;i<3;i++)
   box(p,i===1?0xb85c42:0xd38756,s*.473,.29,.336*(i-1),.296,.22,.324,.021,.006);
  const log=group(p,.145*s,.257,.043);
  log.rotation.y=s*.138;
  mesh(log,new T.CylinderGeometry(.082,.074,.988,11),0x5d3326,.007).rotation.x=PI/2;
  oval(log,0xc7824a,0,0,.494,.072,.072,.009,.004);
  oval(log,0x864229,0,0,.503,.038,.038,.005,0);
  box(p,0x343849,s*.545,.817,0,.21,.078,.167,.032,.008);
  for(const z of [-.138,.138])oval(p,0xf7b965,s*.472,.842,z,.032,.032,.031,.003);
 }
 box(p,0x803e32,0,.321,-.482,.654,.316,.106,.036);
 box(p,0x3d3947,0,.54,0,1.24,.11,1.08,.032);
 turned(p,0x52617a,[[0,.565],[.304,.565],[.415,.632],[.492,.813],[.48,.96],[.442,.952],[.422,.875],[0,.838]]);
 turned(p,0x283547,[[.472,.929],[.51,.943],[.512,.993],[.48,1.01],[.442,1.006],[.44,.943]],1,.007);
 turned(p,0x8ba5a8,[[.51,.982],[.51,.994],[.481,1.013],[.445,1.01],[.441,.998]],1,0);
 oval(p,0xe28925,0,.958,0,.45,.021,.45,0);
}
function garnish7(p){
 for(let i=0;i<16;i++){
  const r=.13+.225*(i*7%16)/16,angle=i*2.4,x=r*sin(angle),z=r*cos(angle);
  box(p,[0xffdf8c,0x82a33e,0xd44d24,0xfac663][i%4],x,.012,z,.077,.044,.056,.018,.002)
   .rotation.set(.23,angle,.17)
 }
 for(let i=0;i<8;i++)
  oval(p,0xffdd73,.335*cos(i*2),.012,.335*sin(i*2),.026,.018,.025,0)
}
function tableModel7(p){
 for(const x of [-.47,.47])for(const z of [-.6,.6])
  box(p,0x8d513a,x,.389,z,.127,.778,.123,.017);
 for(const x of [-.47,.47])box(p,0xb77141,x,.278,0,.096,.092,1.21,.009);
 box(p,0x8d513a,0,.691,0,1.026,.133,1.29,.019);
 for(let i=-1;i<=1;i++)box(p,i?0xcc844c:0xd99656,0,.805,i*.48,1.18,.11,.476,.023,.006);
 // A blue-green army blanket with woven selvage makes the white die readable.
 box(p,0x357371,0,.869,0,1.193,.025,.798,.011,.005);
 for(const s of [-1,1]){
  box(p,0x2a605f,s*.591,.769,0,.023,.216,.798,.009,.004);
  for(const z of [-.33,.33]){
   box(p,0xf9c573,s*.605,.774,z,.004,.214,.032,.002,0);
   box(p,0xf9c573,0,.883,z,1.193,.005,.032,.002,0)
  }
  for(const z of [-.656,.656])oval(p,0x77473b,s*.521,.859,z,.021,.01,.021,0);
 }
 const plate=group(p,.189,.863,-.545);
 turned(plate,0x7f4740,[[0,0],[.213,0],[.258,.056],[.224,.059],[.2,.04],[0,.04]],.519,.005);
 for(let i=0;i<2;i++){
  const roll=group(plate,.205*i-.1,.096,0);roll.rotation.y=-.32;
  oval(roll,0xe69b40,0,0,0,.117,.076,.08,.005);
  for(const x of [-.034,.034])oval(roll,0xffde93,x,.069,0,.012,.008,.041,0).rotation.y=.34
 }
 const mug=group(p,-.286,.86,-.545);
 turned(mug,0xe8ebd8,[[0,0],[.08,0],[.089,.015],[.093,.153],[.077,.16],[.074,.039],[0,.032]],1,.005);
 turned(mug,0x2a5371,[[.092,.139],[.099,.146],[.099,.16],[.075,.16],[.074,.14]],1,0);
 oval(mug,0x734535,0,.124,0,.08,.005,.08,0);
 const loop=mesh(mug,new T.TorusGeometry(.044,.013,6,14),0x2a5371,.003);
 loop.position.set(-.104,.09,0);
}
function dieModel7(p){
 box(p,0xffefd0,0,0,0,.174,.174,.174,.022,.006);
 const patterns=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
 for(const [i,marks] of patterns.entries()){
  const face=group(p);
  face.rotation.set(...[[-PI/2,0],[0,0],[0,PI/2],[0,-PI/2],[0,PI],[PI/2,0]][i],0);
  for(const n of marks){
   const r=i===0?.03:.014;
   oval(face,i===0||i===3?0xb43629:0x293852,(n%3-1)*.044,(Math.floor(n/3)-1)*.044,.087,r,r,.003,0);
  }
 }
}
let steamMat7;
function campScene7(p){
 for(const {x,z,id} of campFurniture7){
  p[id]=pieceDutySX(p,id,id==='stove7'?stoveModel7:tableModel7);
  p[id].position.set(x,heightSX(x,z),z)
 }
 p.stew7=pieceDutySX(p.stove7,'菜丁与麦粒',garnish7);
 p.coals7=pieceDutySX(p.stove7,'灶下炭火',g=>{
  for(let i=-2;i<=2;i++){
   const h=.125+.093*cos(i*2);
   oval(g,0xe44517,i*.109,0,.26,.104,h,.144,0);
   oval(g,0xffb124,i*.109,-.013,.347,.078,h*.76,.114,0)
  }
 });
 p.coals7.position.y=.29;
 steamMat7??=new T.MeshBasicMaterial({color:0xfff9d9,transparent:true,opacity:.47,depthWrite:false});
 p.steam7=[0,1,2].map(i=>{
  const puff=pieceDutySX(p.stove7,'灶上水汽',g=>
   cord(g,0xfff9d9,[[0,0,0],[-.043,.081,.03],[.035,.19,.01],[.012,.301,0]],.021));
  for(const m of puff.children){m.material=steamMat7;m.castShadow=false}
  return puff
 });
 p.die7=pieceDutySX(p.table7,'骨骰',dieModel7);
 p.die7.visible=false;
}
function drawCamp7(d,p){
 const t=d.sec,c=d.camp7;
 p.phase7=c.phase;p.elapsed7=c.elapsed;
 p.coals7.scale.y=.76+.122*sin(t*8)+.095*cos(t*14);
 p.stew7.position.y=.968+.008*sin(t*5);
 p.stew7.rotation.y=-t*.27;
 for(const [i,puff] of p.steam7.entries()){
  const u=(t*.77+i/3)%1;
  puff.position.set((i-1)*.19+.062*cos(t*2+i),1.008+u*.39,.17+.055*cos(t+i));
  puff.scale.setScalar(sin(PI*u)*(.89+.22*(i%2)));
  puff.rotation.y=t*.39+i
 }
 // Alternating throws, measured in the same fixed steps as the table game.
 const die=p.die7;
 die.visible=c.phase==='dice'&&d.units.filter(e=>e.pose==='dice7'&&freeDutySX(e)).length===2;
 if(die.visible){
  const n=Math.floor(c.elapsed/75),side=n%2?-1:1,u=(c.elapsed%75)/75;
  const launch=clamp((u-.16)/.26,0,1),roll=sm(.15,.51,u),collect=sm(.83,1,u);
  const x=mix(mix(.508,-.154,roll),-.508,collect);
  const hop=1.28*launch*(1-launch)+.083*sin(PI*sm(.42,.56,u));
  die.position.set(side*x,.97+.229*(1-roll+collect)+hop,-.116*side*cos(PI*roll));
  // Land on a flat face, including a six at the cook's call on step 270.
  const turns=[0,1,3,0,2,1,0,3],q=mix(turns[n%8],turns[(n+1)%8],roll);
  die.rotation.set(q*PI/2+roll*TAU,(n+roll)*PI+.17,roll*TAU,'YXZ');
 }
}
function medicBadge7(g,x,y,z,r){
 const badge=group(g,x,y,z);
 oval(badge,0xfff7d7,0,0,0,r,r,.025,.006);
 for(let i=0;i<2;i++)
  box(badge,0x207673,0,0,.026,1.41*r,.448*r,.016,.008,0).rotation.z=i*PI/2;
 return badge
}
function helmetBand7(p,color){
 turned(p,color,[[.617,.213],[.632,.231],[.581,.369],[.557,.365]],.937,.005)
}
function fieldRank7(a,e){
 const officer=e.rank7==='少尉',senior=e.rank7==='中士',junior=e.rank7==='上等兵';
 const stripes=officer?3:senior?2:1;
 const trim=officer?0x9f3031:senior?0x25405a:0x506984,gold=junior?0xc9dcda:0xefba50;
 if(e.role==='guard'&&!junior)pieceDutySX(a.head,'军帽'+stripes,p=>{
  if(officer){
   turned(p,0x263952,[[.647,.165],[.689,.193],[.641,.346],[.686,.413],[.664,.517],[.471,.614],[.2,.641],[0,.643]],.966,.01);
   turned(p,trim,[[.68,.213],[.665,.207],[.652,.34],[.687,.362]],.961,.005);
   turned(p,gold,[[.679,.35],[.689,.367],[.671,.392]],.964,.003);
   oval(p,0x253047,0,.156,.53,.538,.042,.315,.012);
   oval(p,gold,0,.354,.659,.122,.126,.034,.006);
   oval(p,trim,0,.36,.692,.083,.086,.009,0);
   box(p,gold,0,.36,.704,.081,.081,.014,.004,0).rotation.z=PI/4
  }else{
   helmetBand7(p,trim);
   // The base helmet already carries one brass chevron.
   if(senior)for(const s of [-1,1])
    box(p,gold,s*.052,.372,.541,.12,.044,.039,.014,.002).rotation.z=-s*.48;
   for(const s of [-1,1])
    box(p,gold,.585*s,.29,0,.072,.121,.155,.025,.005).rotation.z=s*.23
  }
 });
 pieceDutySX(a.body,'肩章'+e.rank7,p=>{
  for(const s of [-1,1]){
   const epaulet=group(p,s*.376,.641,0);
   epaulet.rotation.z=-s*.244;
   box(epaulet,trim,0,0,0,.232,.071,.263,.02,.005);
   for(let i=0;i<stripes;i++)box(epaulet,gold,s*(.086-i*.064),.032,0,.035,.025,.248,.008,.001)
  }
  if(officer){
   cord(p,gold,[[.331,.618,.065],[.379,.425,.21],[.209,.481,.341],[.15,.612,.296]],.024);
   for(let i=0;i<3;i++)
    box(p,[0xb83436,0xfda64c,0x639b8f][i],-.203+i*.047,.54,.312,.045,.066,.022,.008,.003);
  }
 })
}
function apron7(p){
 box(p,0xffedc4,0,.339,.334,.438,.564,.06,.025,.005);
 box(p,0xd9ad78,0,.179,.377,.492,.098,.032,.014,.003);
 box(p,0xf6dcac,0,.024,.354,.565,.303,.052,.022,.004);
 for(const s of [-1,1]){
  const strap=box(p,0xeadab3,s*.178,.532,.29,.066,.274,.061,.018,.003);
  strap.rotation.x=-.41;
  oval(p,0xb7662b,s*.16,.522,.368,.026,.027,.009,.002)
 }
}
function ladle7(p){
 const handle=group(p,0,-.108,.125);handle.rotation.x=-.815;
 box(handle,0xce7c40,0,0,0,.066,.728,.067,.026,.005);
 box(handle,0x4c4649,0,-.286,0,.079,.122,.077,.016,.005);
 oval(p,0x4f4d59,0,-.356,.426,.118,.078,.129,.007);
 oval(p,0x93979e,0,-.325,.428,.117,.054,.131,.003);
}
function bowlModel7(p){
 turned(p,0xf0f3d9,[[0,-.11],[.112,-.11],[.136,-.081],[.195,-.032],[.22,.085],[.201,.096],[.181,.031],[0,-.061]],1,.005);
 turned(p,0x33648b,[[.21,.056],[.228,.069],[.226,.102],[.202,.101],[.2,.078]],1,.003);
 oval(p,0xe48924,0,.071,0,.201,.012,.201,0);
 for(let n=0;n<5;n++)box(p,n%2?0xffd469:0x669336,.119*cos(n*2.4),.08,.119*sin(n*2.4),.068,.024,.049,.011,0);
}
function uniform7(a,e){
 const kit={};
 if(e.rank7&&e.rank7!=='列兵'&&e.role!=='patient')fieldRank7(a,e);
 if(e.role==='clerk'){
  pieceDutySX(a.head,'军需员的圆眼镜',p=>{
   for(const s of [-1,1]){
    const rim=mesh(p,new T.TorusGeometry(.112,.014,7,18),0x60362d,.004);
    rim.position.set(s*.225,0,.533);rim.rotation.y=s*.35;
    cord(p,0x60362d,[[s*.33,.009,.5],[s*.519,.032,.338],[s*.58,.041,.082]],.012)
   }
   cord(p,0x60362d,[[-.119,.006,.571],[0,.036,.587],[.119,.006,.571]],.014)
  })
 }
 if(e.role==='porter'){
  pieceDutySX(a.body,'辎重兵绑绳',p=>{
   for(const s of [-1,1]){
    cord(p,0xe3bd76,[[s*.314,.641,.126],[s*.209,.472,.288],[-s*.226,.166,.317]],.029);
    cord(p,0xd7ab68,[[s*.191,.704,-.53],[-s*.23,.113,-.615]],.025)
   }
  })
 }
 if(e.id==='scout7'){
  pieceDutySX(a.head,'侦察兵的草叶伪装',p=>{
   helmetBand7(p,0x5f7045);
   for(const s of [-1,1])for(let i=0;i<3;i++){
    const tuft=group(p,s*(.43+i*.072),.374,.329-i*.116);
    tuft.rotation.z=-s*(.68-.24*i);
    oval(tuft,i===1?0x6e8541:0xb3ad5e,0,0,0,.075,.192,.046,.005)
   }
  });
  pieceDutySX(a.body,'侦察兵的斜挎带',p=>{
   box(p,0x57754e,.006,.364,.309,.121,.759,.068,.02,.006).rotation.z=.809;
   box(p,0xbb9f5e,-.129,.5,.346,.146,.091,.013,.005,.003).rotation.z=.809
  })
 }
 if(e.role==='cook'){
  pieceDutySX(a.head,'炊事巾',p=>{
   helmetBand7(p,0xede2be);
   for(let i=0;i<2;i++)oval(p,0xffe5ae,.545+i*.143,.287-i*.063,-.254,.155,.074,.079,.004).rotation.z=-.552;
   oval(p,0x984a38,0,.283,.586,.085,.079,.022,.004);
   oval(p,0xffca68,0,.286,.606,.041,.043,.017,.002)
  });
  pieceDutySX(a.body,'炊事围裙',apron7);
  kit.ladle=pieceDutySX(a.root,'木柄汤勺',ladle7);
  kit.parcel=pieceDutySX(a.root,'行军口粮',p=>{
   box(p,0xd7a164,0,0,0,.379,.209,.273,.064,.004);
   box(p,0x854038,0,0,0,.048,.222,.279,.022,.004);
   box(p,0x854038,0,0,0,.384,.221,.048,.022,.004)
  })
 }
 if(e.role==='medic'){
  pieceDutySX(a.head,'救护帽带',p=>{
   helmetBand7(p,0xe8e7cf);
   medicBadge7(p,0,.307,.574,.153);
   for(const s of [-1,1])medicBadge7(p,.603*s,.298,0,.141).rotation.y=s*PI/2
  });
  pieceDutySX(a.body,'急救挎包',p=>{
   box(p,0xcbb573,0,.399,.304,.094,.753,.085,.021,.004).rotation.z=.796;
   const bag=group(p,.226,.174,.307);bag.rotation.y=.374;
   box(bag,0x416e64,0,0,0,.38,.329,.151,.036,.01);
   box(bag,0x658974,0,.087,.076,.386,.116,.068,.019,.005);
   medicBadge7(bag,0,-.023,.104,.101);
   medicBadge7(p,0,.398,-.599,.147).rotation.y=PI
  });
  for(const arm of a.arms)pieceDutySX(arm.upper,'救护袖标',p=>{
   mesh(p,new T.CylinderGeometry(.151,.153,.165,16),0xf1efd7,.003);
   mesh(p,new T.CylinderGeometry(.154,.155,.049,16),0x23887a,0)
  });
  kit.gauze=pieceDutySX(a.root,'纱布卷',p=>{
   const roll=mesh(p,new T.CylinderGeometry(.094,.094,.148,16),0xfdf4d5,.005);
   roll.rotation.z=PI/2;
   for(const s of [-1,1])oval(p,0xa87042,s*.075,0,0,.005,.042,.042,.002);
   box(p,0xffe7c6,0,-.052,.103,.14,.022,.164,.008,.003).rotation.x=.401
  })
 }
 if(['cook7','guard','relief7'].includes(e.id))
  kit.bowl=pieceDutySX(a.root,'搪瓷汤碗',bowlModel7);
 if(Object.keys(kit).length){
  for(const v of Object.values(kit))v.visible=false;
  a.kit7=kit
 }
}
function sip7(){
 const k=dutyPropsSX.elapsed7;
 return sm(25,58,k)*(1-sm(340,375,k))*(.5-.5*cos((k-25)*TAU/98))
}
function throw7(e){
 const k=dutyPropsSX.elapsed7,u=k%75/75;
 const serving=(Math.floor(k/75)%2===1)===(e.role==='cook');
 return serving?1-sm(.27,.61,u):sm(.75,1,u)
}
function campBody7(e,a,t){
 // Add to the base pose, before reach constraints and the final elbow solve.
 const b=a.body,h=a.head;
 switch(e.pose){
  case 'stir7':
   b.rotation.x+=.094;b.rotation.y+=.052*sin(t*2.6);
   h.rotation.x+=.269;h.rotation.y+=.084*sin(t*2.6);break;
  case 'serve7':
   b.rotation.x+=.139;b.position.y-=.074;h.rotation.x+=.137;break;
  case 'eat7':
   b.position.y-=.056;b.rotation.x+=.082-.101*sip7();h.rotation.x+=.269-.296*sip7();break;
  case 'rest7':
   b.rotation.x-=.132;b.position.y-=.062;
   h.rotation.x+=.126+.048*sin(t*1.4);h.rotation.y+=.279*sin(t*.79);
   break;
  case 'dice7':
   b.rotation.x+=.133+.057*throw7(e);b.position.y-=.069;
   h.rotation.x+=.197+.095*throw7(e);h.rotation.y-=.114*throw7(e);break;
  case 'dress7':
   b.rotation.x+=.326+.028*cos(t*3.25);b.position.y-=.157;
   h.rotation.x+=.117;h.rotation.y+=.09*sin(t*2.22);break;
  case 'pack7':
   b.rotation.x+=.108;h.rotation.x+=.24+.051*cos(t*4.1);break;
 }
}
function campHands7(e,a,w,s,t){
 switch(e.pose){
  case 'stir7':
   if(s>0)w.set(.181+.116*sin(t*2.6),1.308+.027*sin(t*5.2),.592+.061*cos(t*2.6));
   else w.set(-.394,.907,.307);
   break;
  case 'serve7':
   w.set(s*.236,1.078,.667-.184*sm(18,51,dutyPropsSX.elapsed7));break;
  case 'eat7':
   w.set(s*.238,1.005+.446*sip7(),.662-.059*sip7());break;
  case 'rest7':
   if(e.role==='guard')w.set(s*.238,.836+.024*sin(t*1.4),.362);
   else w.set(s*.426,.836+.024*sin(t*1.4),.192);
   break;
  case 'dice7':{
   const v=s<0?throw7(e):0;
   w.set(s*(.238-.119*v),1.002+.179*v,.56+.116*v);
   break;
  }
  case 'dress7':
   w.set(s*(.232+.09*sin(t*3.25)),.875+.071*cos(t*3.25+s),.749+.046*sin(t*3.25+s));break;
  case 'pack7':
   w.set(s*.206,1.041+.048*cos(t*4.1+s),.554+.027*sin(t*4.1+s));break;
 }
}
function carry7(e,a,t){
 // Anchor to solved wrists. If an alert cancels an activity the prop goes
 // away even when the next pose is armed or the soldier has fallen.
 const k=a.kit7,left=a.arms[0].paw.position,right=a.arms[1].paw.position;
 for(const item of Object.values(k))item.visible=false;
 if(!freeDutySX(e))return;
 const elapsed=dutyPropsSX.elapsed7;
 if(e.pose==='stir7'){
  k.ladle.visible=true;k.ladle.position.copy(right);
  k.ladle.rotation.y=-.42+.18*sin(t*2.6);
 }else if(e.pose==='dress7'||e.pose==='pack7'&&e.role==='medic'){
  k.gauze.visible=true;k.gauze.position.copy(right);
  k.gauze.position.z+=.116;k.gauze.rotation.x=.14+.373*sin(t*3.25)
 }else if(e.pose==='pack7'&&k.parcel){
  k.parcel.visible=true;k.parcel.position.lerpVectors(left,right,.5)
 }else if(e.pose==='eat7'||e.pose==='serve7'&&(!elapsed||dutyPropsSX.phase7==='meal')){
  k.bowl.visible=true;k.bowl.position.lerpVectors(left,right,.5);
  k.bowl.rotation.x=e.pose==='eat7'?-.429*sip7():0;
  if(e.pose==='eat7'&&elapsed<22&&dutyPropsSX.phase7==='eat'){
   // Slide the served bowl across the wool runner, then lift with both hands.
   const u=sm(1,22,elapsed);
   k.bowl.position.z+=.996*(1-u);k.bowl.position.y=mix(1.026,k.bowl.position.y,u)
  }
 }
}
