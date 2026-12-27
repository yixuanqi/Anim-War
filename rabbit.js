// 归途 P0 · art direction C. Adapted from PhotoGallery/docs/steam-isles
// bay/crew.js (rabbit), story/friends.js (part) and story/paint.js (toon).
const T=THREE, V=(...a)=>new T.Vector3(...a), {sin,cos,PI,sqrt}=Math, TAU=PI*2;
const mix=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const scene=new T.Scene(), camera=new T.PerspectiveCamera(28,1,.05,80);
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
const paints=new Map(), cocoa=0x462312;
const outline=new T.MeshBasicMaterial({color:cocoa,side:T.BackSide});
function inked(m,w){
  if(!w)return m;
  const g=m.geometry.clone(),p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*w,p.getY(i)+n.getY(i)*w,p.getZ(i)+n.getZ(i)*w);
  const edge=new T.Mesh(g,outline);m.add(edge);
  return m;
}
function mesh(parent,geo,col,w=.012){
  if(!paints.has(col))paints.set(col,makeStorybookMat(col,true));
  const m=new T.Mesh(geo,paints.get(col));parent.add(m);return inked(m,w);
}
function oval(parent,col,x,y,z,a,b,c,w=.012){
  const n=a>.15?24:14;
  const m=mesh(parent,new T.SphereGeometry(1,n,n*.7|0).scale(a,b,c),col,w);
  m.position.set(x,y,z);return m;
}
function box(parent,col,x,y,z,a,b,c,r=.01,w=.012){
  const geo=new T.BoxGeometry(a,b,c,4,4,4);
  const p=geo.attributes.position,n=geo.attributes.normal;
  const h=V(a,b,c).multiplyScalar(.5).addScalar(-r),l=h.clone().negate();
  for(let i=0;i<p.count;i++){
    const u=V().fromBufferAttribute(p,i),q=u.clone().clamp(l,h),v=u.sub(q).normalize();
    q.addScaledVector(v,r);p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,v.x,v.y,v.z);
  }
  const m=mesh(parent,geo,col,w);m.position.set(x,y,z);return m;
}
const api={group,mesh,oval,box};
function turned(parent,col,points,depth=1,w=.012){
  const g=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),32);
  g.scale(1,1,depth);return mesh(parent,g,col,w)
}
function cord(parent,col,points,r){
  return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),14,r,8),col,0)
}
const fur=0xfff3dd,green=0x939439,olive=0x797830,boot=0x985333,red=0xf13c34;
const hero=group(scene),torso=group(hero),head=group(torso,0,1.222,0);
const ears=[],eyes=[],ribbons=[],arms=[],legs=[];
const trunk=group(torso);
const jacket=turned(trunk,green,[[0,-.07],[.328,-.07],[.36,-.061],[.367,-.04],[.365,.014],[.343,.26],[.323,.53],[.306,.653],[.268,.738],[.196,.801],[0,.817]],.807);
const seam=cord(trunk,0x604720,[[0,-.056,.291],[0,.12,.286],[0,.36,.272],[0,.62,.254],[0,.78,.19]],.006);
const gear=addPack(trunk,api);
const scarf=group(torso,0,.829,0);
oval(scarf,red,0,0,0,.385,.112,.345);
oval(scarf,0xd82920,-.307,.004,-.16,.122,.102,.115,.008);
for(let i=0;i<2;i++){
  const strip=group(scarf,-.33,0,-.153);
  const leaf=box(strip,i?0xe92b2c:0xff4534,0,0,-.225,.146,.077,.516-i*.092,.038,.010);
  leaf.rotation.z=.25;
  ribbons.push(strip);
}
// Smoother head shell than the small rider for close camera distances.
const face=turned(head,fur,[[0,-.413],[.15,-.401],[.247,-.38],[.33,-.349],[.406,-.297],[.468,-.229],[.508,-.145],[.526,-.065],[.528,.026],[.51,.113],[.465,.207],[.385,.292],[.263,.362],[.133,.392],[0,.4]],.9,.014);
for(const s of [-1,1]){
  const ear=group(head,s*.17,.307,-.056);
  // Original crew.js ears pivot about their base now, so the helmet stays put.
  const earBody=part(ear,0,0,0,oval=>oval(fur,0,.363,0,.163,.445,.13,0,32));
  inked(earBody,.014);
  part(ear,0,0,0,oval=>oval(0xff9cb5,0,.387,.088,.092,.319,.058,0,24));
  ears.push(ear);
  const eye=group(head,s*.205,-.095,.434);
  eye.rotation.y=s*.39;
  oval(eye,0x392018,0,0,0,.051,.079,.026,0);
  oval(eye,0xfffdf1,-.012,.034,.023,.017,.022,.008,0);
  eyes.push(eye);
  const cheek=oval(head,0xffb6a3,s*.317,-.205,.33,.076,.046,.013,0);
  cheek.rotation.order='YXZ';cheek.rotation.y=s*.65;cheek.rotation.x=.50;
  cord(head,0x9b5734,[[0,-.193,.443],[s*.006,-.226,.425],[s*.025,-.237,.417],[s*.055,-.234,.415],[s*.07,-.217,.422]],.008);
}
oval(head,0xf68173,0,-.174,.453,.052,.034,.028,0);
oval(head,0xffd5b8,-.009,-.162,.479,.016,.006,.004,0);
const steelCap=group(head);
const helmet=turned(steelCap,0xa19d33,[[0,.027],[.58,.027],[.606,.035],[.617,.053],[.604,.075],[.567,.116],[.529,.176],[.507,.256],[.478,.331],[.432,.4],[.371,.46],[.30,.502],[.21,.535],[.113,.554],[0,.56]],.944,.016);
turned(steelCap,0x6d6023,[[.572,.036],[.609,.037],[.62,.049],[.615,.066],[.608,.073],[.59,.07]],.944,0);
const glint=oval(steelCap,0xdad05b,-.261,.406,.302,.057,.016,.042,0);
glint.rotation.order='YXZ';glint.rotation.y=-.68;glint.rotation.x=.69;
for(const side of [-1,1]){
  const upper=oval(torso,green,0,0,0,.129,.22,.127,.011);
  const fore=oval(torso,green,0,0,0,.121,.19,.119,.011);
  const cuff=turned(torso,0x85802f,[[0,-.047],[.104,-.047],[.119,-.04],[.123,.03],[.116,.044],[0,.044]],1,.008);
  const paw=oval(torso,fur,0,0,0,.113,.127,.115,.011);
  // Shared joint centres in torso space, used for both gait and prop contact.
  arms.push({upper,fore,cuff,paw,side,shoulder:V(),elbow:V()});
  const thigh=oval(hero,olive,0,0,0,.153,.224,.159,.011);
  const calf=oval(hero,olive,0,0,0,.134,.19,.135,.01);
  const foot=group(hero);
  box(foot,0x68361e,0,-.167,.054,.268,.068,.413,.033,.011);
  box(foot,boot,0,-.09,.052,.264,.158,.405,.076,.010);
  turned(foot,boot,[[0,-.11],[.131,-.106],[.122,.007],[.133,.077],[.132,.089],[.122,.096],[0,.096]],1,.009);
  legs.push({side,thigh,calf,foot});
}
const gun=makeRifle(torso,api);
// Each rigid garment follows one parent. Sleeves, collars and straps follow
// the same body profile and elbow solution for every outfit.
const beret=makeBeret(head,api);
const fieldPack=gear.pack.children.slice();
const satchel=makeSatchel(gear.pack,api);
const collar=turned(trunk,0x816938,[[0,.726],[.223,.74],[.261,.792],[.259,.88],[.239,.907],[0,.91]],.91,.009);
const tunic=group(trunk);
const winter=group(trunk);
const peacoat=turned(winter,0x477e8e,[[0,-.084],[.295,-.08],[.365,-.064],[.377,-.012],[.373,.115],[.36,.28],[.334,.565],[.305,.69],[.239,.78],[0,.813]],.82,.013);
turned(winter,0xead5a6,[[.31,-.088],[.366,-.076],[.381,-.051],[.38,-.009],[.376,.007],[.32,.018]],.82,.006);
const honey=group(trunk);
const honeyShell=turned(honey,0xe6a036,[[0,-.098],[.36,-.098],[.392,-.056],[.363,.24],[.327,.55],[.298,.685],[.21,.78],[0,.80]],.81,.013);
const hood=oval(honey,0xd28628,0,.714,-.116,.363,.15,.258,.011);
for(let j=0;j<3;j++){
 const h=.13+.181*j;
 oval(tunic,0xf3bd59,0,h,.296-.015*j,.025,.026,.014,.005);
 for(const s of [-1,1])oval(winter,0xedd38a,.089*s,h,.295-.015*j,.028,.028,.017,.006);
 box(honey,0x964627,0,h,.304-.015*j,.144,.032,.027,.011,.005);
 oval(honey,0xffe9ae,.036,h,.324-.015*j,.035,.021,.018,.005);
}
for(const hex of [0x477e8e,0x345e74,0xead5a6,0xe6a036,0x81512c,0xb87824,0x37879d,0x245874,0xffbc3e,0xc77823,0x997444,0x704f30]){
 if(!paints.has(hex))paints.set(hex,makeStorybookMat(hex,true));
}

const sun=new T.DirectionalLight(0xfff5e9,.73);
sun.position.set(-3,5,3.5);scene.add(sun);
const sky=new T.HemisphereLight(0xfff9ee,0xffd8b8,.421);scene.add(sky);
// Cocoa contour on overlapping joints, with a little softness between cel bands.
for(const mat of [...paints.values(),coat]){
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>',`
   float edgeCos = max(0.,dot(normal,normalize(vViewPosition)));
   float key = dot(normal,normalize(directionalLights[0].direction));
   gl_FragColor.rgb *= .95 + .10*max(0.,key);
   gl_FragColor.rgb = mix(vec3(.267,.145,.068),gl_FragColor.rgb,smoothstep(.14,.242,edgeCos));
   #include <tonemapping_fragment>
  `);
 };
}
