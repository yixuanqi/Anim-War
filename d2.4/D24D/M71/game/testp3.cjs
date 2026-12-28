function createToonGradientTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8b7d70';
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = '#c9bfb2';
  ctx.fillRect(1, 0, 1, 1);
  ctx.fillStyle = '#f2ece1';
  ctx.fillRect(2, 0, 1, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, 0, 1, 1);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}
const TOON_GRADIENT=createToonGradientTexture();
function makeStorybookMat(mapOrColor, isColor) {
  if (isColor) {
    return new THREE.MeshToonMaterial({
      color: mapOrColor,
      gradientMap: TOON_GRADIENT,
    });
  }
  return new THREE.MeshToonMaterial({
    map: mapOrColor,
    gradientMap: TOON_GRADIENT,
  });
}
// part into a shared indexed mesh with the original four-step ramp.
const coat = makeStorybookMat(0xffffff, true);
coat.vertexColors = true;

function part(parent, x, y, z, draw) {
  const position = [], normal = [], color = [], indices = [];
  function oval(hex, x, y, z, w, h, d, tilt = 0, segments = 12, yaw = 0) {
    const g = new THREE.SphereGeometry(1, segments, Math.max(6, Math.round(segments * 0.7)));
    g.scale(w, h, d).rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    const c = new THREE.Color(hex);
    const offset = position.length / 3;
    for (const i of g.index.array) indices.push(offset + i);
    position.push(...g.attributes.position.array);
    normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) color.push(c.r, c.g, c.b);
    g.dispose();
  }
  draw(oval);
  const shape = new THREE.BufferGeometry();
  shape.setIndex(indices);
  for (const [name, data] of Object.entries({ position, normal, color })) {
    shape.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
  }
  const mesh = new THREE.Mesh(shape, coat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// The harness follows the jacket rather than the arms. Everything is in hip space.
function addPack(torso, api) {
  const { group, oval, box, mesh } = api;
  const v = (x,y,z) => new THREE.Vector3(x,y,z);
  const canvas = 0xe6a435, binding = 0xcd7d2b, hide = 0xf0ad44;
  const blanket = 0xffdda1, fold = 0xcf9050;

  // A rounded strip swept from the bottom seam, over the shoulder and into the bag.
  // The support normals allow the webbing to lie flat as it turns under the arm.
  function webbing(side) {
    const anchors = [
      [.184,.285,-.280, .5,0,-1], [.293,.280,-.143, .9,0,-.55],
      [.348,.288,.014, 1,0,0], [.299,.322,.129, .87,0,.58],
      [.244,.397,.186, .61,.05,.8], [.208,.521,.202, .58,.08,.83],
      [.189,.650,.202, .55,.19,.85], [.182,.721,.175, .48,.44,.78],
      [.191,.770,.109, .46,.77,.47], [.192,.787,0, .36,1,0],
      [.184,.755,-.139, .45,.84,-.5], [.170,.686,-.216, .5,.33,-.8],
      [.158,.560,-.283, .48,0,-1]
    ];
    const curve = p => new THREE.CatmullRomCurve3(anchors.map(a => v(side*a[p],a[p+1],a[p+2])));
    const path=curve(0), support=curve(3);
    const profile=[[-.032,-.016],[.032,-.016],[.040,-.009],[.040,.009],
                   [.032,.016],[-.032,.016],[-.040,.009],[-.040,-.009]];
    const positions=[], indices=[], m=profile.length, sections=32;
    for(let i=0;i<=sections;i++){
      const u=i/sections, center=path.getPoint(u), tangent=path.getTangent(u);
      const across=support.getPoint(u).cross(tangent).normalize();
      const normal=tangent.clone().cross(across);
      for(let j=0;j<m;j++){
        const [width,depth]=profile[j];
        const point=center.clone().addScaledVector(across,width).addScaledVector(normal,depth);
        positions.push(point.x,point.y,point.z);
        if(i<sections){
          const a=i*m+j,b=i*m+(j+1)%m;
          indices.push(a,b,a+m,b,b+m,a+m);
        }
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    mesh(straps,geometry,hide,.008);
  }
  const straps=group(torso);
  for(const s of [-1,1]) webbing(s);

  const pack=group(torso,0,.365,-.385);
  pack.name='field pack';
  // Broad, lightly convex, unmarked canvas. Keep the lower edge clear of the tail.
  box(pack,canvas,0,0,0,.584,.448,.302,.109,.013);

  const roll=group(pack,0,.305,-.022);
  roll.name='bedroll';
  // Rotate a quarter-rounded rectangular profile around the long axis of the blanket.
  function spindle(radius,halfWidth,corner,color,atX,outline) {
    const p = [new THREE.Vector2(0,-halfWidth)];
    for(const side of [-1,1]){
      for(let i=0;i<=5;i++){
        const a=(i/5+(side<0?-1:0))*Math.PI/2;
        p.push(new THREE.Vector2(radius-corner+corner*Math.cos(a),
                   side*(halfWidth-corner)+corner*Math.sin(a)));
      }
    }
    p.push(new THREE.Vector2(0,halfWidth));
    const m=mesh(roll,new THREE.LatheGeometry(p,32),color,outline);
    m.rotation.z=-Math.PI/2;
    m.position.x=atX;
    return m;
  }
  spindle(.118,.315,.028,blanket,0,.011);
  for(const side of [-1,1]){
    const x=side*.157;
    // Webbing fastens around the roll and descends to the face of the pouch.
    spindle(.129,.029,.008,binding,x,.007);
    box(pack,binding,x,.168,-.140,.056,.19,.031,.01,.006);
    const spiral=[];
    for(let i=0;i<=38;i++){
      const u=i/38, angle=u*3.5*Math.PI, r=.006+u*.083;
      spiral.push(v(side*.316,r*Math.sin(angle),side*r*Math.cos(angle)));
    }
    mesh(roll,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),40,.0065,6,false),fold,0);
  }

  const tail=oval(torso,0xfff6eb,0,.028,-.411,.146,.145,.145,.013);
  tail.name='cottontail';
  return {pack,roll,tail,straps};
}

// Hand-painted toy carbine. The grip is the local origin, pointing along +Z.
function makeRifle(parent, api) {
  const {group, mesh, box, oval} = api;
  const prop = group(parent);
  prop.name = '木托短步枪';
  const steel = 0x585453, edge = 0x383235;

  // One smooth silhouette for the entire wooden body, so its ink outline
  // remains unbroken when the camera passes around the paws.
  function contour(rings, tone, power, ink) {
    const n = 20, verts = [], indices = [];
    const round = v => Math.sign(v)*Math.pow(Math.abs(v),power);
    for (const [i, [z, y, w, h]] of rings.entries()) {
      for (let j=0; j<n; ++j) {
        const t = j*Math.PI*2/n;
        verts.push(w*round(Math.cos(t)), y + h*round(Math.sin(t)), z);
        if (i>0) {
          const a=(i-1)*n+j, b=(i-1)*n+(j+1)%n;
          indices.push(a,b,a+n,b,b+n,a+n);
        }
      }
    }
    const last=(rings.length-1)*n;
    for(let j=1;j<n-1;j++) indices.push(0,j+1,j, last,last+j,last+j+1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    mesh(prop,g,tone,ink);
  }

  contour([
    [-.328,-.047,.041,.084],[-.322,-.047,.050,.094],
    [-.307,-.047,.053,.101],[-.286,-.046,.053,.102],
    [-.215,-.033,.049,.090],[-.110,-.013,.043,.064],
    [-.055,-.004,.041,.052],[.012,.003,.040,.049],
    [.070,.007,.045,.053],[.192,.008,.046,.055],
    [.350,.015,.045,.051],[.598,.025,.041,.044],
    [.630,.025,.040,.044],[.643,.025,.034,.038],
    [.649,.025,.023,.026]
  ],0xb96833,.69,.008);
  box(prop,0x633820,0,-.047,-.324,.106,.200,.032,.015,.006);
  contour([
    [.065,.085,.033,.033],[.257,.085,.033,.033],
    [.805,.085,.031,.031],[.829,.085,.031,.031],
    [.835,.085,.026,.026]
  ],steel,1,.007);
  oval(prop,0x292226,0,.085,.835,.018,.018,.001,0);
  box(prop,steel,0,.079,.142,.094,.086,.254,.026,.007);
  box(prop,edge,0,.120,.103,.079,.043,.054,.014,.005);
  box(prop,steel,0,.123,.778,.040,.056,.043,.012,.006);
  box(prop,edge,0,.058,.602,.094,.122,.032,.014,.004);
  oval(prop,0x73675b,-.048,.076,.093,.024,.024,.028,.005);
  const loop = mesh(prop,new THREE.TorusGeometry(.049,.010,8,20),steel,.004);
  loop.rotation.y=Math.PI/2;
  loop.position.set(0,-.046,.157);
  loop.scale.x=1.22;
  return prop;
}

// Beret is a head-local attachment. Its low leather band sits on the
// forehead, while the crown rolls to the opposite side from the badge.
function makeBeret(head, api) {
  const {group, mesh, oval} = api, hat = group(head);
  hat.name = '栗红贝雷帽';
  const T = THREE, tau = Math.PI * 2;

  // Sections run bottom to top. Shift the crown without tilting the
  // whole cap, keeping both cheeks clear when the rabbit looks down.
  function shell(name, rows, colour, ink) {
    const pos = [], index = [], n = 48;
    for (const [i,[radius,y,shift=0,tilt=0,dz=0]] of rows.entries()) {
      for (let j=0; j<n; j++) {
        const a = j*tau/n, u = Math.sin(a);
        pos.push(shift + radius*u, y + tilt*u, dz + .902*radius*Math.cos(a));
        if (i) {
          const a=(i-1)*n+j, b=(i-1)*n+(j+1)%n;
          index.push(a,b,b+n, a,b+n,a+n);
        }
      }
    }
    const top = rows.length*n;
    pos.push(0,rows[0][1],0, 0,rows[rows.length-1][1]+.001,0);
    for (let j=0; j<n; j++) {
      const k=(j+1)%n;
      index.push(top,k,j, top+1,top-n+j,top-n+k);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(index);
    g.computeVertexNormals();
    const item=mesh(hat,g,colour,ink);
    item.name=name;
  }
  shell('皮帽沿',[
    [.498,.042], [.524,.048,0,.010], [.54,.064,0,.011],
    [.538,.09,0,.013], [.523,.15,0,.017], [.502,.178]
  ],0x71362a,.009);
  shell('斜裁帽身',[
    [.455,.117], [.534,.121,-.012,.023,.004], [.569,.143,-.041,.065,.006],
    [.59,.175,-.069,.113,.01], [.601,.21,-.077,.14,.012],
    [.599,.25,-.079,.143,.012], [.578,.307,-.072,.133,.009],
    [.552,.345,-.069,.111,.006], [.514,.387,-.057,.09,.004],
    [.44,.427,-.039,.065], [.338,.46,-.026,.042],
    [.215,.487,-.012,.025], [.09,.498,0,.01]
  ],0xb53732,.014);
  oval(hat,0x9e2a28,0,.503,.006,.048,.027,.046,.006);

  // Small raised brass star. A shallow bevel catches the same light
  // as the cloth, including when the user rotates to profile.
  const pin=group(hat,.211,.314,.470);
  pin.rotation.set(-.19,.455,.13,'YXZ');
  const shape = new T.Shape();
  for (let i=0;i<10;i++){
    const a=i*tau/10, r=i%2 ? .042 : .084;
    const x=-Math.sin(a)*r,y=Math.cos(a)*r;
    if (!i) shape.moveTo(x,y);
    else shape.lineTo(x,y);
  }
  shape.closePath();
  const star=mesh(pin,new T.ExtrudeGeometry(shape,{
    depth:.031,bevelSegments:2,bevelThickness:.006,bevelSize:.005
  }),0xffcc5e,.005);
  star.position.z=-.014;
  star.name='黄铜星徽';
  return hat;
}

// Shares the pack pivot, shoulder harness and gait of the field pack.
function makeSatchel(pack, api) {
  const {group, mesh, oval, box} = api;
  const bag = group(pack);
  bag.name = '胡萝卜邮差包';
  const chestnut=0xa25430, caramel=0xd88037, leather=0x73351d;
  const handle = mesh(bag, new THREE.TorusGeometry(.081,.018,8,20,Math.PI), leather,.006);
  handle.position.set(0,.226,.04);
  handle.scale.y=.78;
  box(bag,chestnut,0,.023,.017,.493,.40,.25,.093,.012);
  box(bag,caramel,0,.149,.002,.515,.211,.297,.082,.01);
  box(bag,leather,0,.032,-.131,.098,.143,.052,.024,.006);
  oval(bag,0xffbe44,0,.013,-.162,.035,.035,.016,.005);
  oval(bag,0xffefaf,.009,.024,-.177,.011,.008,.003,0);

  // A tilted carrot pin on the outward (-Z) face. The taper rests on the flap.
  const pin = group(bag,-.131,.137,-.153);
  pin.rotation.z=.5;
  const profile = [[0,-.093],[.012,-.088],[.03,-.045],[.048,.021],
                   [.046,.043],[.034,.055],[0,.059]];
  const carrot = mesh(pin,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),20),
                      0xff7820,.006);
  carrot.scale.z=.61;
  oval(pin,0xffcb66,.018,.024,-.025,.008,.016,.004,0).rotation.z=-.28;
  for (const s of [-1,1]) {
    const leaf=oval(pin,s<0?0x6ea43d:0xa5c53d,s*.018,.079,.003,.019,.042,.015,.005);
    leaf.rotation.z=-s*.51;
  }
  return bag;
}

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

// Two-link posing for elbows and knees. Keep the supporting paw attached to the prop.
const Y=V(0,1,0);
function bend(a,b,guide,len){
  const line=b.clone().sub(a),d=line.length();line.normalize();
  guide.addScaledVector(line,-guide.dot(line)).normalize();
  return a.clone().lerp(b,.5).addScaledVector(guide,sqrt(Math.max(.0005,len*len-d*d*.25)));
}
function joint(m,a,b,overlap){
  m.position.copy(a).lerp(b,.5);
  const line=b.clone().sub(a);
  if(!m.userData.rad){m.geometry.computeBoundingBox();m.userData.rad=m.geometry.boundingBox.max.y}
  m.scale.y=(line.length()*.5+overlap)/m.userData.rad;
  m.quaternion.setFromUnitVectors(Y,line.normalize());
}
// Torso-space two-bone IK. A slight clavicle roll is allowed, but never
// lengthen the upper arm/forearm to close an impossible grip.
function solveArm352(a,base,goal,pole,roll=.145){
 const home=V(.309*a.side*(1+.086*body.amount),.658*(1-.183*body.amount),.006);
 const origin=base.clone().sub(home).clampLength(0,roll).add(home);
 const upper=.255,lower=.266;
 const dir=goal.clone().sub(origin);
 if(dir.lengthSq()<1e-10)dir.set(0,-1,0);
 dir.normalize();
 const distance=origin.distanceTo(goal);
 const minLen=.19,maxLen=.519;
 origin.addScaledVector(dir,distance-clamp(distance,minLen,maxLen)).sub(home).clampLength(0,roll).add(home);
 dir.subVectors(goal,origin);
 let length=dir.length();
 if(length<1e-6)dir.set(0,-1,0);else dir.divideScalar(length);
 length=clamp(length,minLen,maxLen);
 const axis=(upper*upper-lower*lower+length*length)/(2*length);
 const guide=pole.clone().addScaledVector(dir,-pole.dot(dir));
 if(guide.lengthSq()<1e-9)guide.crossVectors(dir,Math.abs(dir.y)<.95?Y:V(0,0,1));
 const elbow=origin.clone().addScaledVector(dir,axis).addScaledVector(guide.normalize(),sqrt(Math.max(0,upper*upper-axis*axis)));
 dressArm(a,origin,elbow,origin.clone().addScaledVector(dir,length))
}
function dressArm(arm,shoulder,elbow,hand){
  if(Math.abs(shoulder.distanceTo(elbow)-.255)>1e-5||Math.abs(elbow.distanceTo(hand)-.266)>1e-5){
   return solveArm352(arm,shoulder,hand,elbow.clone().sub(shoulder))
  }
  const {upper,fore,cuff,paw}=arm;
  arm.shoulder.copy(shoulder);arm.elbow.copy(elbow);
  // Keep the sleeve hem a paw's breadth behind the grip even on long reaches.
  const wrist=hand.clone().lerp(elbow,Math.min(.5,.104/Math.max(.001,hand.distanceTo(elbow))));
  joint(upper,shoulder,elbow,.111);joint(fore,elbow,wrist,.088);
  cuff.position.copy(wrist);cuff.quaternion.copy(fore.quaternion);
  paw.position.copy(hand);paw.quaternion.copy(fore.quaternion);
}
// The soft uniform can roll with the shoulder, but an action should never
// resize the two arm segments. Solve on the moving target, not on a lerp
// between two elbow positions. The lengths match swingArm in pose3.js.
function reachArm351(a,goal,w,high=false){
 const s=a.side,arc=sin(PI*w);
 const point=a.paw.position.clone().lerp(goal,w);
 point.x+=s*(high?.126:.076)*arc;
 point.z+=(high?.078:.035)*arc;
 const base=a.shoulder.clone(),line=point.clone().sub(base),distance=line.length();
 const upper=.255,lower=.266;
 if(distance<1e-6)line.set(0,-1,0);else line.normalize();
 const roll=clamp(distance-.492,0,high?.094:.114);
 const origin=base.clone().addScaledVector(line,roll);
 const span=clamp(distance-roll,.145,upper+lower-.006);
 point.copy(origin).addScaledVector(line,span);
 const axis=(upper*upper-lower*lower+span*span)/(2*span);
 const h=sqrt(Math.max(0,upper*upper-axis*axis));
 const guide=a.elbow.clone().sub(base).normalize();
 const pole=high?V(-.74,-.49,.18):V(s*.87,-.83,-.13);
 // Send the elbow back on a throwing wind-up; otherwise the arm can
 // switch sides as the grip passes through the plane of the shoulder.
 if(!high&&s<0)pole.lerp(V(-.78,-.66,-1.3),sm(.15,-.135,point.z));
 guide.lerp(pole,sm(0,.67,w));
 guide.addScaledVector(line,-guide.dot(line));
 if(guide.lengthSq()<1e-9)guide.crossVectors(line,Math.abs(line.y)<.95?Y:V(0,0,1));
 guide.normalize();
 const elbow=origin.clone().addScaledVector(line,axis).addScaledVector(guide,h);
 dressArm(a,origin,elbow,point);
 if(high)a.paw.rotation.z+=1.04*w
}

// Free arms swing from the shoulder. Driving the paw directly made the elbow
// flip on the backswing and stretched the sleeves on every running stride.
function swingArm(arm,shoulder,phase,move,run,low,breath){
  const s=arm.side;
  const drive=move*(1-.35*low);
  const sweep=s*cos(phase-.08),follow=s*cos(phase-.35);
  const upper=-.155-.24*run-.16*low+drive*sweep*(.43+.34*run);
  const fore=.31+.62*run+.42*low+drive*follow*(.39+.37*run)+.03*breath;
  const outward=.141+.018*run+.004*breath;
  const lower=.082+.012*move-.037*run-.03*low;
  const a=sqrt(.255*.255-outward*outward),b=sqrt(.266*.266-lower*lower);
  const elbow=V(s*outward,-a*cos(upper),a*sin(upper)).add(shoulder);
  const hand=V(s*lower,-b*cos(fore),b*sin(fore)).add(elbow);
  dressArm(arm,shoulder,elbow,hand)
}
// The sole stays fixed on the floor. On a slope the hidden hip socket
// takes up any residual reach instead of lengthening either bone. The
// sagittal bend pole rotates with the shin through kneeling and toe-off.
function solveLeg352(leg,hip){
 const ankle=leg.foot.position,len=.255*(1-.222*body.amount);
 const dir=ankle.clone().sub(hip),span=dir.length();
 const reach=2*sqrt(len*len-.0005);
 if(span>reach)hip.addScaledVector(dir,(span-reach)/span);
 const pole=V(0,dir.z,-dir.y);
 if(pole.lengthSq()<1e-7)pole.set(0,0,1);
 pole.normalize();pole.x=.135*leg.side;
 const knee=bend(hip,ankle,pole,len);
 joint(leg.thigh,hip,knee,.112);joint(leg.calf,knee,ankle,.081)
}
function soleHeight352(tilt){
 return .168*cos(tilt)+.054*sin(tilt)+.1735*Math.abs(sin(tilt))+.049
}
// The left boot bears the weight. Lift the right heel before drawing the
// foot back and set the toe down only when horizontal travel has finished.
function trailStep352(w){
 const travel=sm(.18,.79,w),tilt=.84*sm(.1,.87,w);
 return {travel,tilt,rise:soleHeight352(tilt)+.065*sin(PI*w)}
}
const motion={t:0,p:0,run:0,move:0,aim:0,armed:0,low:0,x:0,z:0};
function pose(dt,state){
  const m=motion;
  if(!m.t&&state.carry&&state.armed>=.69){m.armed=state.armed;m.aim=state.aim}
  for(const k of ['move','run','aim','armed','low']){
    m[k]=mix(m[k],state[k],1-Math.exp(-dt*(k==='move'?13:10)));
  }
  const {run,move,aim,armed,low}=m;
  const c=fieldKit&&typeof combat!=='undefined'?combat:null;
  const carry=!!state.carry,kind=c?.weapon??1,pistol=kind===0;
  const phaseOf=k=>carry&&c&&c[k]>=0?clamp(c[k],0,1):-1;
  const reload=phaseOf('reloadU'),bolt=phaseOf('boltU'),draw=phaseOf('drawU');
  const ramp=(t,a,b)=>{const q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q)};
  const peak=(t,a,b,x,y)=>ramp(t,a,b)*(1-ramp(t,x,y));
  const change=peak(draw,0,.48,.52,1),loading=peak(reload,0,.17,.87,1);
  const cycling=peak(bolt,.01,.18,.82,1),work=Math.max(change,loading,cycling);
  const kick=carry&&c?clamp(c.kick||0,0,1):0;
  const elev=carry&&c?clamp(c.elevation||0,-1.06,.93):0;
  const ready=aim*(1-work);
  const strafe=clamp(state.strafe||0,-1,1),forward=clamp(state.forward??1,-1,1);
  const sideStep=Math.min(1,Math.abs(strafe));
  const q=body.amount, L=1-.222*q, H=1-.183*q, W=1+.086*q;
  const stride=mix(1.36,2.84,run)*(1-.32*low)*L,hz=mix(1.27,1.92,run)*(1-.18*low)*(1+.072*q);
  // Start the first step under the centre of mass rather than sliding
  // a resting boot straight out to the long-stride landing position.
  if(dt&&state.move&&move&&!m.stepping&&move<.84)m.p=.25;
  m.stepping=!!state.move;
  m.p=(m.p+dt*hz*move)%1;m.t+=dt;
  const advance=stride*dt*hz*move; m.advance=advance;
  m.x+=(sin(hero.rotation.y)*forward-cos(hero.rotation.y)*strafe)*advance;
  m.z+=(cos(hero.rotation.y)*forward+sin(hero.rotation.y)*strafe)*advance;
  const t=m.t,phase=m.p*TAU,beat=sin(phase),swing=cos(phase);
  // During cyclic studio shots close each secondary oscillator as well.
  // Gameplay keeps its natural frequencies and never resets at step zero.
  const wave=(rate,cycles=1)=>state.loopPhase==null?t*rate:state.loopPhase*cycles;
  const breath=sin(wave(2.72)),plantSpan=stepSupport352(run);
  const armPhase=phase+TAU*(.26-.5*plantSpan),counterSwing=cos(armPhase);
  const shift=.02*move*beat,dip=cos(phase*2-.95);
  const standing=.466-.308*low;
  const walking=.378-.044*cos(phase*2),running=.364-.054*cos(phase*2-1.38);
  const hips=.217+L*mix(standing,mix(mix(walking,running,run),.224-.01*dip,low),move);
  const lean=.012+move*(.07+.235*run)+low*.275+aim*.086;
  torso.position.set(shift,hips+.009*breath,-.045*low-.055*kick);
  torso.rotation.order='YXZ';
  torso.rotation.set(lean-.082*kick-.26*ready*elev+.05*loading,
    -.16*move*counterSwing*(carry?1-.76*armed:1)-(kind===2?.402:.277)*aim-(carry?.08*armed:0)-.18*low+.19*change-.06*loading,
    -.045*move*beat-.008*breath+.064*state.turn+.052*move*strafe);
  jacket.scale.y=1 + .008*breath;
  gear.tail.position.y=.028-.018*q+.014*breath+.019*dip*move;
  gear.pack.position.y=.365+.007*breath+.018*move*sin(phase*2);
  gear.pack.rotation.x=-.047*move*(1+sin(phase*2+.5));
  head.position.set(-.009*ready,.829*H+.393*(1+.196*q)-.002*aim+.009*breath,.024*aim);
  scarf.position.y=.829*H;
  head.rotation.order='YXZ';
  head.rotation.set(-.66*lean+.021*sin(wave(2.72)-.5)+aim*.088+.023*move*dip-.64*ready*elev+.204*loading-.044*kick,
    .13*sin(wave(.96))*(1-move)*(1-aim)+.093*move*counterSwing+(kind===2?.387:.262)*aim+(carry?.063*armed:0)+.17*state.turn,
    -.035*cos(wave(1.3))*(1-move)+.027*beat*move+.13*aim-.08*loading);
  for(let i=0;i<2;i++){
    const s=i*2-1;
    const flick=Math.pow(Math.max(0,cos(wave(1.73)+1.4*i+.77)),40)*sin(wave(22,9));
    ears[i].rotation.order='ZXY';
    ears[i].rotation.set(-.055-.039*breath-move*(.18+.47*run+.12*sin(phase*2-.8+i*.55))-.25*low+.11*flick-.19*kick-.059*cycling-.085*state.turn*s, .12*s,
       -s*(.346+.079*kick+.037*sin(wave(2.8)+i)+.06*flick+.035*move*beat));
    eyes[i].scale.y=(1+.102*q)*(1-.47*kick)*(1-.985*Math.pow(Math.max(0,cos(wave(1.6)+1.25+.32*sin(wave(1)))),95));
    const r=ribbons[i];
    r.rotation.order='YXZ';
    r.rotation.set(-.83+i*.34+.09*sin(wave(3)+i)+move*(.29+run*.35+.15*sin(phase*2+i*.6)),.97-i*.39+.12*sin(wave(2)+i)+.09*move*beat,.55-i*.41+.21*sin(wave(3.1)+i));
  }
  // The boot travels backwards at floor speed while planted. Lift only
  // during swing. A stationary aim changes the torso, not either foot.
  for(const leg of legs){
    const {side:s,foot}=leg;
    const u=(m.p+(s===1?.5:0))%1;
    const f=clamp((u-plantSpan)/(1-plantSpan),0,1),lift=sin(PI*f);
    const z=move*(u<plantSpan?stride*(plantSpan*.5-u):
      -.5*stride*plantSpan*cos(PI*f)-.041*L*sin(TAU*f));
    const down=trailStep352(s<0?low*(1-sqrt(move)):0);
    const rollBack=move*lift*(.24+.54*run+.27*cos(PI*f));
    let tilt=rollBack*forward+down.tilt;
    const ankle=V(s*(.167*W+.032*sideStep*move)-.49*z*strafe,
      Math.max(down.rise+move*lift*L*(.09+.081*run),soleHeight352(tilt)),
      z*forward-.232*down.travel);
    // A changing stride must not re-scale an existing footprint. Integrate
    // displacement until toe-off, then relax the residual through swing.
    // Sampling a single clip frame with dt=0 has no temporal state.
    const prev=dt&&m.t>dt?leg.contact352:null;
    const sameStep=prev&&u>=prev.u;
    let offset=0,released=false;
    if(sameStep&&move>.001){
      const planted=prev.planted&&u<plantSpan;
      const grounded=prev.z-advance*forward;
      released=prev.released||!state.move||Math.abs(grounded)>.29;
      if(planted&&!released){
        offset=grounded-ankle.z;
        ankle.z=grounded
      }else{
        offset=prev.offset;
        ankle.z+=offset*(1-sm(0,.64,f))*move;
        if(released&&Math.abs(ankle.z-grounded)>.005)ankle.y+=.046*sm(0,.15,move)*(1-sm(0,.3,f))
      }
    }
    // During a braking crouch, carry the heel *below* the hips while
    // the ankle crosses under them. Otherwise the knee can flip backwards.
    const cross=1-sm(.018,.185,Math.abs(ankle.z+.044*low));
    const ceiling=hips-.1*cross;
    if(ankle.y>ceiling){
      ankle.y=ceiling;
      tilt=clamp(tilt,-1.2,Math.max(0,(ceiling-.217)/.225))
    }
    leg.contact352={u,planted:u<plantSpan&&!released,z:ankle.z,offset,released};
    const step=state.step(ankle.x,ankle.z);
    ankle.y+=step.lift;
    foot.position.copy(ankle);
    foot.rotation.set(tilt-step.slope,s*.092-.215*strafe*move,step.roll+.29*rollBack*strafe,'YXZ');
    solveLeg352(leg,V(shift+s*.156*W,hips,-.044*low))
  }
  const k=fieldKit;
  const fwd=p=>p.applyQuaternion(gun.quaternion).add(gun.position);
  const quat=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  if(carry&&ready>0&&!pistol){
   // Pivot from the waist when pitching. Otherwise the rifle is levelled
   // through the jacket on descents and outside arm reach on ascents.
   const shoulder=quat(-elev,0,0).multiply(quat(.105,kind===2?-.417:-.311,.01));
   const fit=ready*(kind===2?.96:.75);
   torso.quaternion.slerp(shoulder,fit);
   head.quaternion.slerp(quat(.024,kind===2?.402:.285,.128),fit)
  }
  const magLift=peak(reload,.225,.39,.615,.75);
  const magStow=peak(reload,.335,.49,.552,.68);
  const boltPull=peak(bolt,.28,.46,.56,.75);
  const boltLift=peak(bolt,.12,.27,.741,.867);
  const lockPull=peak(reload,.79,.85,.864,.91);
  if(k){
   const primary=c?.primary===2?2:1, show=!!state.kit;
   k.belt.visible=show;
   k.tucked.visible=show&&(!carry||!pistol);
   k.sling.visible=show&&(!carry||pistol);
   k.sling.position.set(-.187+move*.015*beat,.211+.016*move*dip,wearing.bag===0?-.724:wearing.bag===1?-.665:-.493);
   for(let i=0;i<3;i++){
    k.models[i].visible=kind===i;
    if(i)k.spared[i].visible=i===primary
   }
   k.slide.position.z=-.094*Math.max(kick,lockPull);
   if(!pistol){
    const lever=k.bolts[kind];
    lever.rotation.z=-.974*boltLift;
    lever.position.z=.114-.139*Math.max(boltPull,lockPull,kind===1?kick:0)
   }
  }
  gun.visible=carry;gun.scale.setScalar(1);
  const readyPos=pistol?V(-.065,.492,.517):V(-.229+.038*low,H*(.377+.11*low+.034*run),.472+.051*low);
  readyPos.y+=.012*move*dip;
  gun.position.set(-.575-.029*W,.178+.039*breath+move*(.053+.046*run),.101-.156*move*swing).lerp(readyPos,armed);
  gun.quaternion.copy(quat(pistol?.61:-.572-.12*swing*move,.16,-.16))
    .slerp(quat(pistol?.12:(kind===2?-.058:-.262)-.054*move*swing-lean*.38+.083*low+.21*run,pistol?.578:1.283-.13*move-.84*low+.091*low*move,-.097),armed);
  // Seat the scoped stock below the cheek. Tilting the barrel steeply
  // swings its butt outboard to stay clear of the oversized round head.
  const sight=torso.quaternion.clone().invert().multiply(quat(-elev,0,0));
  const aiming=pistol?V(-.097,.47,.54):V(-.244,.514,.336);
  aiming.x-=(pistol?.084:.213)*Math.max(0,elev)+.082*Math.max(0,-elev);
  aiming.y+=.072*sin(elev);
  aiming.z-=.168*(1-cos(elev));
  if(kind===2&&k){
   // Fit the eye box to the actual moving head. Maintain eye relief through
   // the sight picture, allowing for the non-uniform scale of the rifle.
   const eye=eyes[0].position.clone().multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
   const localEye=k.ocular.clone().add(V(0,.054,-.079)).multiply(k.models[2].scale);
   aiming.copy(eye).sub(localEye.applyQuaternion(sight))
  }
  gun.position.lerp(aiming,aim);
  // Remove the chest's movement from the sight. Aiming down local +Z now
  // stays aligned at any yaw, stance or stride, without rolling the barrel.
  gun.quaternion.slerp(sight,aim);
  if(c?.range&&carry){
    const relax=1-ramp(aim,.9,1);
    gun.rotation.x+=.115*relax;
    gun.rotation.y-=(pistol?.065:.178)*relax
  }
  if(cycling){
   gun.position.lerp(V(-.191,.365,.407),cycling);
   gun.quaternion.slerp(quat(-.156,.515,-.19),cycling)
  }
  if(loading){
   gun.position.lerp(V(pistol?-.103:-.172,.463-.035*lockPull,.469),loading);
   gun.quaternion.slerp(quat(-.112-.065*lockPull,pistol?.425:.655,.181),loading)
  }
  if(change){
   // All weapons pass through one hand-off point outside the belt. The
   // receiver stays low through the frame when the equipped model changes.
   gun.position.lerp(V(-.493,.263,.126),change);
   gun.position.x-=.049*sin(PI*change);
   gun.quaternion.slerp(quat(.547,.226,-.18),change)
  }
  gun.position.z-=kick*(pistol?.072:kind===2?.028:.095);
  gun.rotation.x-=kick*(pistol?.235:kind===2?.063:.092);
  if(k){
   const {mag,slot}=k.mags[kind];
   mag.position.copy(slot);mag.rotation.set(pistol?.254:0,0,0);
   if(loading){
    mag.position.y-=magLift*.195;
    mag.position.x+=magLift*.063;
    const at=V(.356,.102,.311).sub(gun.position).applyQuaternion(gun.quaternion.clone().invert());
    const scale=k.models[kind].scale;
    mag.position.lerp(at.divide(scale),magStow);
    mag.rotation.z-=magLift*.126;
    mag.rotation.x+=magStow*.48
   }
  }
  // Solve the rigid weapon and both grips together. Project the weapon
  // into reach first, keeping the fore-end in the supporting paw even on a
  // running stride. Resolve the elbows only after both grips have settled.
  const grips=[V(-.049,pistol?-.046:-.034,0),pistol?V(.158,-.106,.081):V(.117,-.066,kind===2?.181:.212)];
  const origins=arms.map(a=>V(.309*a.side*W,.658*H,.006));
  if(reload>=0){
   const mag=k.mags[kind].mag;
   const gripMag=mag.position.clone().multiply(k.models[kind].scale).add(pistol?V(.129,-.092,0):V(.082,-.055,0));
   grips[1].lerp(gripMag,peak(reload,.094,.219,.703,.8));
   if(pistol)grips[1].lerp(V(.153,.16,.046+k.slide.position.z),peak(reload,.755,.82,.89,.98))
  }
  if(!pistol&&(bolt>=0||reload>=0)){
   // The bolt throw is on the right. The left paw returns under the
   // fore-end before the trigger paw leaves the stock to work the knob.
   const lever=k.bolts[kind];
   const grip=V(-.117,0,0).applyQuaternion(lever.quaternion).add(lever.position)
                .multiply(k.models[kind].scale).add(V(-.052,.018,.035));
   grips[0].lerp(grip,Math.max(peak(bolt,0,.17,.829,1),peak(reload,.742,.82,.89,.992)))
  }
  const folded=1-change;
  const support=ramp(Math.max(armed,aim),.1,.69)*folded*(pistol?1-run:1);
  if(carry){
   for(let j=0;j<2;j++){
    if(j&&!support)continue;
    const dir=fwd(grips[j].clone()).sub(origins[j]),d=dir.length();
    if(d>.648)gun.position.addScaledVector(dir,(.648-d)*(j?support:1)/d)
   }
  }
  for(const [j,arm] of arms.entries()){
   const s=arm.side,contact=!carry?0:j?support:1;
   if(contact<1)swingArm(arm,origins[j],armPhase,move,run,low,breath);
   if(!contact&&(!change||!j))continue;
   const hand=fwd(grips[j]);
   const pole=V(s*1.17,-1.18,.32);
   if(contact<1){
    hand.lerp(arm.paw.position,1-contact);
    pole.lerp(arm.elbow.clone().sub(origins[j]).normalize(),1-contact)
   }
   if(change){
    // Free the support hand before lowering the rifle. Follow a curved path
    // across the front of the jacket rather than the chord through it.
    if(j){
     const parked=V(.417,.263,.335);
     hand.lerp(parked,change);
     hand.z+=.176*sin(PI*change)
    }else pole.lerp(V(-1,.24,.28),change)
   }
   solveArm352(arm,origins[j],hand,pole)
  }
}

// All props share a right-paw anchor at the origin and point down local +Z.
let fieldKit;
function initArmory(){
 if(fieldKit)return;
 const kit=fieldKit={},dark=0x35353d,iron=0x63616a,blue=0x485263,brass=0xe8ad47,wood=0xb36a3f,hide=0x874323;
 // Coalesce the enamel and outline of each rigid part separately. Movable pieces
 // (slide, bolt, magazine) retain their own joint in the hierarchy.
 function rigid(node){
  const buckets=[{p:[],n:[],c:[],i:[]},{p:[],n:[],c:[],i:[]}];
  node.updateWorldMatrix(true,true);
  const inv=node.matrixWorld.clone().invert(),m=new T.Matrix4(),norm=new T.Matrix3(),v=V();
  node.traverse(o=>{
   if(!o.isMesh)return;
   const black=o.material===outline,a=buckets[+black],g=o.geometry,
    {position:p,normal:n}=g.attributes,c=o.material.color,start=a.p.length/3;
   m.multiplyMatrices(inv,o.matrixWorld);norm.getNormalMatrix(m);
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(m);a.p.push(v.x,v.y,v.z);
    if(!black){v.fromBufferAttribute(n,j).applyMatrix3(norm).normalize();a.n.push(v.x,v.y,v.z);if(g.attributes.color){const rgb=g.attributes.color;a.c.push(rgb.getX(j)*c.r,rgb.getY(j)*c.g,rgb.getZ(j)*c.b)}else a.c.push(c.r,c.g,c.b)}
   }
   if(g.index)for(let j of g.index.array)a.i.push(j+start);
   else for(let j=0;j<p.count;j++)a.i.push(j+start)
  });
  node.clear();
  buckets.forEach((a,i)=>{
   if(!a.p.length)return;
   const g=new T.BufferGeometry();g.setIndex(a.i);
   g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));
   if(!i)for(const [k,b] of [['normal',a.n],['color',a.c]])g.setAttribute(k,new T.Float32BufferAttribute(b,3));
   const obj=new T.Mesh(g,i?outline:coat);obj.castShadow=!i;node.add(obj)
  });
  return node
 }
 // The field notebook and compass share the same two-material batching.
 kit.rigid=rigid;
 function ring(p,c,y,z,w,r=.01){
  const m=mesh(p,new T.TorusGeometry(w,r,6,18),c,.003);
  m.rotation.y=PI/2;m.position.set(0,y,z);return m
 }
 function pipe(p,c,y,z0,z1,r1,r2=r1,ink=.005){
  const m=mesh(p,new T.CylinderGeometry(r2,r1,Math.abs(z1-z0),14),c,ink);
  m.position.set(0,y,(z1+z0)*.5);m.rotation.x=PI/2;return m
 }
 const source=gun.children.slice(),rifle=group(gun);
 source.forEach(c=>rifle.add(c));
 const carbine=rifle.clone();gun.add(carbine);
 // Carved stock, brass ferrule, rounded cheek rest and a sky-tinted optical sight.
 carbine.name='长镜步枪';
 carbine.scale.set(1.04,1.04,1.09);
 box(carbine,0x77402e,0,.01,-.216,.118,.102,.208,.036,.007);
 pipe(carbine,blue,.085,.773,1.079,.032,.028);
 pipe(carbine,dark,.085,1.024,1.10,.044,.044);
 pipe(carbine,0x151621,.085,1.099,1.104,.026,.026,0);
 // A scout-style sight clears the round muzzle of the rabbit's face.
 // Keep the ocular centre in model space even after rigid mesh batching.
 const sight=group(carbine,0,.106,.52);
 sight.scale.z=.80;
 kit.ocular=V(0,.234,-.211).multiply(sight.scale).add(sight.position);
 for(const z of [.014,.268]){
  box(sight,blue,0,.087,z,.081,.282,.052,.012,.005);
  pipe(sight,dark,.234,z-.024,z+.024,.071)
 }
 pipe(sight,blue,.234,-.14,.38,.059);
 pipe(sight,dark,.234,-.205,-.095,.078);
 pipe(sight,0x3a3337,.234,.342,.433,.062,.098);
 pipe(sight,dark,.234,.426,.521,.100);
 pipe(sight,brass,.234,.478,.49,.102,.102,.001);
 pipe(sight,0x4facc7,.234,.522,.526,.082,.082,0);
 pipe(sight,0x72c6cf,.234,-.211,-.205,.059,.059,0);
 for(const z of [.528,-.213])oval(sight,0xe7ffff,.023,.255,z,.018,.021,.004,0);
 box(sight,iron,0,.298,.119,.067,.087,.07,.016,.006);
 box(sight,dark,0,.343,.119,.092,.033,.089,.012,.004);
 for(let i=0;i<4;i++)box(carbine,i%2?0x95753f:0xcb9952,0,.041,.396+i*.032,.11,.166,.029,.012,.002);
 for(const obj of [rifle,carbine]){
  box(obj,brass,0,.049,.564,.098,.146,.022,.008,.003);
  for(const s of [-1,1])oval(obj,brass,.049*s,-.044,-.216,.005,.018,.018,.001);
  box(obj,dark,0,.003,.199,.124,.081,.17,.015,.004);
  rigid(obj)
 }
 // Short, navy enamel sidearm with walnut panels and small brass pins.
 const pistol=group(gun);
 pistol.name='胡桃木短枪';
 const handle=group(pistol,0,-.02,0);handle.rotation.x=.254;
 box(handle,dark,0,0,0,.115,.273,.144,.039,.007);
 for(let s of [-1,1]){
  box(handle,wood,.054*s,-.014,-.008,.028,.181,.122,.012,.004);
  for(const h of [.043,-.072])oval(handle,brass,.068*s,h,-.006,.006,.014,.014,.002)
 }
 box(pistol,blue,0,.070,.122,.127,.094,.378,.026,.008);
 ring(pistol,iron,.007,.114,.061,.012).scale.x=1.23;
 box(pistol,dark,0,.013,.096,.015,.072,.021,.006,.002).rotation.x=.35;
 pipe(pistol,dark,.133,.228,.417,.052);
 pipe(pistol,0x15161d,.133,.414,.421,.036,.034,0);
 rigid(pistol);
 const slide=group(pistol);
 box(slide,blue,0,.146,.137,.142,.115,.459,.032,.008);
 box(slide,dark,0,.2,-.058,.118,.058,.04,.012,.004);
 box(slide,brass,0,.21,.337,.036,.053,.034,.013,.004);
 box(slide,iron,0,.186,.094,.144,.036,.107,.012,.002);
 for(let i=0;i<4;i++)box(slide,dark,0,.142,-.055+i*.028,.147,.083,.012,.004,0).rotation.x=.14;
 rigid(slide);
 kit.models=[pistol,rifle,carbine];kit.slide=slide;
 kit.bolts=[null];kit.mags=[];
 for(let i=0;i<3;i++){
  const mount=kit.models[i],small=i===0;
  const mag=group(mount);
  const w=small?.087:.108,h=small?.214:i===1?.192:.143,d=small?.093:.133;
  box(mag,blue,0,0,0,w,h,d,.018,.005);
  box(mag,dark,0,-h*.48,0,w+.023,.04,d+.014,.012,.003);
  box(mag,brass,0,h*.48,0,w*.76,.04,d*.84,.009,.002);
  rigid(mag);
  const slot=small?V(0,-.084,-.016):V(0,-h*.5,.209);
  mag.position.copy(slot);mag.rotation.x=small?.254:0;
  kit.mags.push({mag,slot});
  if(!small){
   const bolt=group(mount,-.054,.097,.114);
   box(bolt,iron,-.055,0,0,.121,.028,.028,.01,.004);
   oval(bolt,blue,-.117,0,0,.041,.041,.04,.006);
   rigid(bolt);kit.bolts.push(bolt)
  }
 }
 // Another instance of the appropriate long arm shares GPU geometry with the
 // animated version. A holstered sidearm peeks out below the pack.
 const belt=kit.belt=group(torso);
 // Seat the holster behind the hip to leave the sleeve a clear swing path.
 const caseAt=kit.caseAt=V(-.301,.072,-.263);
 const holster=group(belt,...caseAt.toArray());
 holster.rotation.set(1.68,-.79,PI*.5,'YXZ');
 box(holster,hide,0,.068,.172,.206,.265,.397,.061,.01);
 box(holster,wood,0,.068,.051,.224,.28,.068,.024,.007);
 oval(holster,brass,0,.212,.066,.029,.011,.029,.004);
 const pocket=group(belt,.273,.092,.224);
 pocket.rotation.y=.81;
 box(pocket,hide,0,0,0,.222,.192,.11,.036,.008);
 box(pocket,wood,0,.038,.04,.238,.101,.062,.021,.006);
 oval(pocket,brass,0,.017,.075,.018,.018,.007,.002);
 rigid(belt);
 const tucked=kit.tucked=group(torso,...caseAt.toArray());
 tucked.rotation.copy(holster.rotation);
 tucked.position.y+=.071;
 tucked.add(pistol.clone());rigid(tucked);
 const sling=kit.sling=group(torso);kit.spared=[null];
 for(const source of [rifle,carbine]){
  const p=source.clone();sling.add(p);rigid(p);kit.spared.push(p)
 }
 sling.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,-1),V(-.80,.60,0),V(.60,.80,0)));
 // basis X = Y cross Z, so local +Z is up across the pack.
 kit.ends=[V(0,.133,.421),V(0,.085,.836),V(0,.085,1.104)];
 kit.ports=[V(-.076,.149,.104),V(-.082,.098,.115),V(-.083,.098,.115)];
 kit.belt.visible=kit.sling.visible=kit.tucked.visible=false;
}
function muzzleWorld(){
 const k=fieldKit,i=combat.weapon;
 k.models[i].updateWorldMatrix(true,false);return k.models[i].localToWorld(k.ends[i].clone())
}
function ejectWorld(){
 const k=fieldKit,i=combat.weapon;
 k.models[i].updateWorldMatrix(true,false);return k.models[i].localToWorld(k.ports[i].clone())
}

// Data and attachment points are independent of playback and camera state.
const wardrobe={

  hat:{title:'头饰',labels:['橄榄钢盔','栗红贝雷帽','不戴帽子']},
  scarf:{title:'围巾',labels:['莓果红','湖水蓝','蜂蜜黄','不戴围巾']},
  coat:{title:'外套',labels:['野战夹克','海蓝呢大衣','金黄风衣','卷袖衬衫']},
  bag:{title:'背包',labels:['行军背包','胡萝卜小包','不背包']}
};
const defaults={shape:1,hat:0,scarf:0,coat:0,bag:0};
const wearing={...defaults};
const body={amount:1};
const storageKey='homebound.p3.wardrobe';
let syncLook32;
function setLook32(look){
 Object.assign(wearing,defaults);
 for(const [k,v] of Object.entries(wardrobe)){
  if(Number.isInteger(look?.[k])&&v.labels[look[k]])wearing[k]=look[k];
 }
 applyLook();syncLook32?.()
}
// Rolled sleeves follow the animated upper arm, leaving the forearm free.
const linen34=group(trunk),ivory34=0xffe7ae,hem34=0xe4b97b;
turned(linen34,ivory34,[[0,-.058],[.314,-.054],[.353,-.043],[.363,.012],[.334,.295],[.319,.51],[.297,.683],[.249,.766],[0,.79]],.81);
turned(linen34,olive,[[.29,-.069],[.351,-.056],[.356,.008],[.34,.019]],.816,.007);
cord(linen34,hem34,[[0,.023,.294],[0,.26,.275],[0,.48,.262],[0,.71,.228]],.009);
for(const side of [-1,1]){
 const lapel=box(linen34,0xfff1cb,.102*side,.665,.207,.121,.218,.041,.016,.006);
 lapel.rotation.order='YXZ';lapel.rotation.y=.29*side;lapel.rotation.x=-.39;lapel.rotation.z=-.56*side
}
for(let i=0;i<3;i++)oval(linen34,0xa66e34,0,.145+i*.156,.298-i*.014,.023,.021,.011,.004);
for(const arm of arms){
 arm.rolled34=turned(arm.upper,hem34,[[0,-.147],[.113,-.144],[.124,-.137],[.136,-.087],[.135,-.075],[.12,-.067]],.99,.007)
}
for(const c of [ivory34,hem34])paints.get(c).onBeforeCompile=jacket.material.onBeforeCompile;
function visibleCoat34(){
 return honey.visible?2:winter.visible?1:linen34.visible?3:0
}
function applyLook(look=wearing){
 capacity=capacity34();
 const {shape,hat,scarf:neck,coat,bag}=look;
 const q=body.amount=1, H=1-.183*q,W=1+.086*q;
 head.scale.set(1+.262*q,1+.196*q,1+.184*q);
 trunk.scale.set(W,H,1+.088*q);
 gear.tail.scale.set(1,1/H,1);
 for(const e of ears)e.scale.set(1+.074*q,1-.105*q,1);
 for(const e of eyes){
  e.scale.x=1+.181*q;e.position.y=-.095-.011*q;
 }
 for(const {upper,fore,paw,cuff} of arms){
  upper.scale.x=upper.scale.z=fore.scale.x=fore.scale.z=1+.099*q;
  paw.scale.set(1+.162*q,1+.106*q,1+.16*q);
  cuff.scale.setScalar(1+.105*q);
 }
 for(const l of legs){
   l.foot.scale.set(1+.095*q,1,1);
   l.thigh.scale.x=l.calf.scale.x=1+.068*q;
 }
 steelCap.visible=hat===0;beret.visible=hat===1;
 scarf.visible=neck!==3;collar.visible=!scarf.visible;
 scarf.scale.set(W,1,1+.11*q);
 const tones=[[red,0xd82920,0xff4534,0xe92b2c],[0x37879d,0x245874,0x37879d,0x245874],[0xffbc3e,0xc77823,0xffbc3e,0xc77823]][neck]||[];
 if(scarf.visible)[scarf.children[0],scarf.children[1],...ribbons.map(r=>r.children[0])].forEach((m,i)=>m.material=paints.get(tones[i]));
 tunic.visible=jacket.visible=seam.visible=coat===0;
 winter.visible=coat===1;honey.visible=coat===2;linen34.visible=coat===3;
 const [sleeves,cuffs,pants]=[[green,0x85802f,olive],[0x477e8e,0xead5a6,0x345e74],[0xe6a036,0xb87824,0x704f30],[ivory34,hem34,olive]][coat];
 for(const arm of arms){
  arm.upper.material=paints.get(sleeves);arm.fore.material=paints.get(coat===3?fur:sleeves);
  arm.rolled34.visible=coat===3;arm.cuff.visible=coat!==3;
  arm.cuff.material=paints.get(cuffs);
 }
 for(const leg of legs)leg.thigh.material=leg.calf.material=paints.get(pants);
 gear.straps.visible=gear.pack.visible=bag!==2;
 gear.straps.scale.setScalar(coat===0?1:1.045);
 fieldPack.forEach(m=>m.visible=bag===0);
 satchel.visible=bag===1;
}
function initWardrobe(){
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||localStorage.getItem('homebound.p2.wardrobe')||localStorage.getItem('homebound.p1.wardrobe')||localStorage.getItem('homebound.p01.wardrobe'));
  setLook32(saved)
 }catch{}
 const fold=$('#fold'),slots=$('#slots'),tabs=$('#kitTabs34'),keys=['coat','hat','scarf','bag'];
 let which='coat',pick=0,notice='';
 const advice={
  coat:['轻便透气，适合白天行军。','挡寒保暖，淋湿后不容易干。','挡雨防风，赶路时留意闷热。','卷起袖子散热，外套收进背包。'],
  hat:['挡雨，兼顾头部防护。','轻便保暖，适合凉爽的清晨。','散热更快，头部失去防护。'],
  scarf:['围巾保暖，三色可自由变换。','围巾保暖，三色可自由变换。','围巾保暖，三色可自由变换。','敞开领口，跑起来更凉快。'],
  bag:['长途行军用，能装下 26 格物资。','轻装行军，能装下 16 格物资。','只靠随身口袋，能装下 8 格物资。']
 };
 const tabButtons=keys.map(k=>{
  const b=document.createElement('button');
  b.textContent=wardrobe[k].title;
  b.onclick=()=>{which=k;pick=wearing[k];notice='';sync()};
  tabs.append(b);return b
 });
 const choices=Array.from({length:4},(_,i)=>{
  const b=document.createElement('button');
  b.onclick=()=>{pick=i;notice='';sync()};
  slots.append(b);return b
 });
 function lockedLook(){return isDead32()||!!life.field31?.captive||combat.range}
 function sync(){
  if(!dressing)return;
  const k=which,state=kit34(),id=item34(k,pick),loc=state.stock[id];
  const version={...wearing,[k]:pick};
  applyLook(version);
  const w=weather34(),b=body34(),now=rating34(),next=rating34(version);
  const wear=planKit34(k,pick);
  $('#kitWeather34').textContent='室外 '+Math.round(w.temp)+'°　体温 '+b.temp.toFixed(1)+'°';
  $('#kitMode34').textContent=wearing[k]===pick?'当前':'试穿';
  const used=wear.load??loadOf(),cap=wear.capacity??capacity34();
  $('#kitSpace34').textContent=used+' / '+cap+' 格';
  $('#kitSpace34').classList.toggle('tight34',used>cap);
  tabButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(keys[i]===k)));
  choices.forEach((button,i)=>{
   const label=wardrobe[k].labels[i];
   if(!label){button.hidden=true;return}
   const item=item34(k,i);
   const wet=k==='coat'&&(!item||state.stock[item]!==undefined)?Math.round(state.wet[i]):null;
   const where=i===wearing[k]?'穿着中':locationKit34(item);
   button.hidden=false;
   button.setAttribute('aria-label',label+'，'+where+(wet!==null?'，湿度 '+wet+'%':''));
   button.setAttribute('aria-pressed',String(i===pick));
   button.dataset.muted=String(!!item&&state.stock[item]===undefined);
   button.innerHTML=patchIcon(k,i)+'<span><strong>'+label+'</strong><small>'+where+(wet===null?'':wet?' <em>湿 '+wet+'%</em>':' · 干燥')+'</small></span>'
  });
  $('#kitGauges34').innerHTML=[['warm','保暖'],['rain','防雨'],['air','透气']].map(([name,label])=>{
   const level=clamp(next[name],0,5),diff=Math.round((level-now[name])*10)/10;
   return '<div>'+label+'<b>'+(diff>0?'↑':diff<0?'↓':'')+'</b><i style="--value:'+level*20+'%"></i></div>'
  }).join('');
  const search=$('#kitSearch34');
  search.hidden=!indoors();
  if(indoors()){
   const examined=state.searched[life.room];
   search.disabled=!!examined;
   search.textContent=examined?houseNames[life.room]+' · 衣柜已翻找':'翻找衣柜 · '+houseNames[life.room]
  }
  const here=indoors()&&loc===life.room;
  const transfer=$('#kitStore34');
  transfer.hidden=!indoors()||!id||!(here||loc==='pack');
  const plan=transfer.hidden?null:planKit34(k,pick,here?'take':'store');
  if(plan){
   transfer.disabled=!!plan.error;
   transfer.textContent=here?'放入背包':plan.changed?'脱下寄存':'寄存'
  }
  const confirm=$('#kitConfirm34');
  confirm.textContent=wearing[k]===pick?'穿着中':here?'直接穿上':pick===bare34[k]?'确认脱下':'确认换装';
  confirm.disabled=!!wear.error;
  const problem=wearing[k]!==pick?wear.error:plan?.error;
  $('#kitTip34').textContent=notice||problem||(wear.store?wear.store+'装不下，将留在本屋。':advice[k][pick]);
  $('#kitTip34').classList.toggle('tight34',!!(problem&&!notice));
  $('#reset').disabled=wearing[k]===pick
 }
 function open(v){
  if(v&&(lockedLook()||task||panel||guideUp))return;
  if(v){
   endSurvey33();kit34();which='coat';pick=wearing.coat;notice=''
  }
  document.body.classList.toggle('dressing',v);
  fold.setAttribute('aria-expanded',String(v));
  $('#fold span').textContent=v?'收起':'换装';
  wardrobeCamera(v);
  if(v)sync();else applyLook()
 }
 function submit(action){
  if(!dressing||lockedLook())return;
  const p=planKit34(which,pick,action);
  if(p.error){notice=p.error;sync();return}
  if(p.changed){open(false);commitKit34(p)}
  else{
   commitKit34(p);notice=action==='take'?'已放进背包，选中后可直接换装。':'已留在'+houseNames[life.room]+'，随时可取。';
   sync()
  }
 }
 $('#kitConfirm34').onclick=()=>submit('wear');
 $('#kitStore34').onclick=()=>submit(kit34().stock[item34(which,pick)]==='pack'?'store':'take');
 $('#kitSearch34').onclick=()=>{
  if(!dressing||!indoors()||lockedLook()||kit34().searched[life.room])return;
  const id=searchLocker34();
  if(id){
   which=id.slice(0,-1);pick=+id.slice(-1);
   notice='找到'+titleKit34(id)+'，可直接穿上或放入背包。'
  }else notice='衣柜里没有你缺少的衣物。';
  sync()
 };
 fold.onclick=()=>open(!dressing);
 $('#close').onclick=()=>open(false);
 $('#reset').onclick=()=>{notice='';pick=wearing[which];sync()};
 window.addEventListener('keydown',e=>{if(e.code==='KeyB'&&readied&&!lockedLook()&&!task&&!panel&&!guideUp&&!e.repeat&&!e.ctrlKey&&!e.metaKey)fold.click()});
 syncLook32=sync;open(false)
}
function patchIcon(k,i){
 let fill='',drawing='';
 const empty='<circle cx="20" cy="20" r="13" fill="none" stroke="#b79a6a"/><path d="M11 29L29 11" stroke="#b79a6a"/>';
 if(k==='hat'){
 drawing=['<path fill="#9a9a42" d="M4 26q3-1 3-5 3-20 23-10 3 2 4 11l3 4q-1 6-33 2Z"/><path d="M5 26q17 2 30 0"/><path stroke="#ead774" d="M12 17l3-3"/>','<path fill="#784737" d="M6 20h28l-2 9H7Z"/><path fill="#bd3f30" d="M3 21Q6 8 24 8q14 1 12 18l-31-2Z"/><path fill="#ffca52" d="M13 13l2 3 4 1-3 2v4l-3-2-3 2v-4l-3-2 4-1Z"/>',empty][i]
 }else if(k==='coat'){
 fill=['#999b42','#4f8b9a','#efa633','#ffe7ae'][i];
 drawing='<path d="M14 6c2 7 10 7 12 0l6 4 6 16-6 3-4-7 1 12H11l1-12-4 7-6-3 6-16Z"/><path d="M20 13v19" stroke-width="1.1"/>';
 for(let y=16;y<31;y+=6)drawing+=i===2?'<path d="M16 '+y+'h8"/>':'<circle cx="18" cy="'+y+'" r="1.5" fill="#ffca5b" stroke-width=".8"/>';
 }else if(k==='scarf'){
 fill=['#eb473b','#438caa','#f2b139'][i];
 drawing=i===3?empty:'<path d="M21 18L12 35l-7-5 12-15m2 0 10 17 7-6-12-13"/><rect x="5" y="7" width="30" height="12" rx="6"/><circle cx="20" cy="16" r="5"/>';
 }else{
 drawing=i===2?empty:i===0?'<rect x="7" y="11" width="26" height="23" rx="6" fill="#e8a13d"/><rect x="5" y="6" width="30" height="10" rx="4" fill="#ffdc96"/><path d="M13 6v15m14-15v15" stroke-width="3"/>':'<rect x="6" y="9" width="28" height="24" rx="6" fill="#ad6135"/><rect x="5" y="8" width="30" height="14" rx="5" fill="#e09449"/><circle cx="20" cy="22" r="3" fill="#ffca44"/><path d="M26 13l6 3-7 8Z" fill="#ff8128"/><path d="M29 14l4-4m-4 4v-5" stroke="#67762e"/>'
 }
 return '<svg viewBox="0 0 40 40" style="fill:'+(fill||'none')+';stroke-width:1.7">'+drawing+'</svg>'
}

// P1 · silhouettes and colour layers for the French hedgerows.
// All positions are local to the planting point. The scene batches the meshes.
function createFlora(env) {
  const T=THREE, tau=Math.PI*2, {sin,cos}=Math;
  const random=()=>env.rand(), jitter=r=>(2*random()-1)*r;
  const pair=(a,b)=>random()<.5?a:b;
  function plant(x,z,s,rotation) {
    const item=env.group(env.root,x,env.height(x,z),z);
    item.scale.setScalar(s);
    item.rotation.y=rotation;
    return item;
  }
  function indexed(p,indices) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  // Round silhouettes with a slight lean, a swelling near the base and a
  // scallop in plan. Keep sphere normals so that lighting crosses the seam.
  function crown(parent,x,y,z,rx,ry,rz,color,ink,n=9,m=5) {
    const g=new T.SphereGeometry(1,n,m);
    const a=g.attributes.position, phase=tau*random(), sway=jitter(.105);
    for(let i=0;i<a.count;i++) {
      const u=a.getX(i), v=a.getY(i), w=a.getZ(i);
      const r=1-.071*v+.042*sin(phase+4*u-2*w+v*1.8);
      a.setXYZ(i,r*u+sway*v,v+.032*w,r*w+.025*v*v);
    }
    g.scale(rx,ry,rz);
    const leaf=env.mesh(parent,g,color,ink);
    leaf.userData.softSight353=true;
    leaf.position.set(x,y,z);
    return leaf;
  }
  // A bent lathed profile, shared by the flared trunks and spruce skirts.
  function profile(parent,rows,n,color,ink,ruffle=0) {
    const p=[],ind=[];
    for(let k=0;k<rows.length;k++) {
      const [y,r,x=0,z=0]=rows[k];
      for(let j=0;j<n;j++) {
        const a=tau*j/n, q=1+ruffle*.062*sin(5*a+1.4);
        p.push(x+sin(a)*q*r,y+ruffle*r*.052*cos(5*a),z+cos(a)*q*r);
        if(!k)continue;
        const a0=(k-1)*n+j,b0=(k-1)*n+(j+1)%n;
        ind.push(a0,b0,b0+n,a0,b0+n,a0+n);
      }
    }
    const start=(rows.length-1)*n;
    for(let j=1;j<n-1;j++)ind.push(0,j+1,j,start,start+j,start+j+1);
    return env.mesh(parent,indexed(p,ind),color,ink);
  }
  function trunk(parent,r,h,bend) {
    profile(parent,[[-.72,r*1.25],[.12,r],[h*.34,r*.79,-bend*.36],[h*.74,r*.69,bend],[h,r*.52,bend*.7]],8,0x975028,.041);
  }
  function branch(parent,base,tip,r) {
    const start=new T.Vector3(...base),end=new T.Vector3(...tip);
    const axis=end.clone().sub(start);
    const pole=env.mesh(parent,new T.CylinderGeometry(r*.57,r,axis.length(),7,1,true),0x99522b,.035);
    pole.position.copy(start).lerp(end,.5);
    pole.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  }
  function orchardTree(parent,apple) {
    const b=jitter(.18),rot=tau*random();
    trunk(parent,apple?.35:.47,apple?3.97:5.88,b);
    const dark=pair(0x507d36,0x577a2d), mid=pair(0x829b2b,0x779928);
    const light=pair(0xb8c42b,0xa7be2b);
    const y=apple?3.86:5.94;
    const lower=apple?1.72:2.45;
    crown(parent,0,y-.41,0,lower*.91,lower*.81,lower*.94,dark,.051,9,5);
    const colors=[mid,light,0x709632,0x97b632];
    for(let i=0;i<4;i++) {
      const a=rot+i*tau/4+jitter(.15);
      const u=sin(a),v=cos(a),r=apple?1.19:1.54;
      const h=y+(i%2?.29:-.24)+jitter(.12);
      const d=(apple?1.215:1.73)*(1+jitter(.055));
      branch(parent,[b*.2,(apple?1.56:2.66)+i*.18,0],[u*r*1.13,h-.19,v*r*1.13],apple?.15:.234);
      crown(parent,r*u,h,r*v,d,.97*d,d*.95,colors[i],.056,apple?8:9,5);
      if(!apple && !(i%2)) {
        const t=a+.74;
        crown(parent,1.97*sin(t),y-.97,1.97*cos(t),1.025,1.02,1.05,mid,.044,8,4);
      }
      if(apple) {
        // Paired fruit sit just outside the lower hemisphere of each bough.
        for(let f=0;f<2;f++){
          const angle=a+(f?.43:-.24), down=f?.57:.76;
          const reach=d*Math.sqrt(1-down*down);
          const fruit=env.mesh(parent,new T.SphereGeometry(.164,6,4),f?0xff5d32:0xe53821,.015);
          fruit.position.set(r*u+sin(angle)*reach,h-d*down,r*v+cos(angle)*reach);
        }
      }
    }
    crown(parent,b,y+(apple?.94:1.31),.08,apple?1.35:2.06,apple?1.21:1.77,apple?1.46:2.07,light,.06,10,6);
  }
  function poplar(parent) {
    const b=jitter(.12);
    trunk(parent,.27,4.33,b);
    // Overlapping tear-shaped tiers rather than one stretched sphere.
    const tiers=[
      [3.71,.87,1.58,0x658630],[4.98,1.23,1.89,0x809825],
      [6.49,1.41,1.88,0x97ab26],[8.21,1.18,1.63,0xadc12c],
      [9.93,.80,1.48,0xbac72b]
    ];
    for(let k=0;k<tiers.length;k++){
      const [y,w,h,c]=tiers[k];
      crown(parent,b+jitter(.096),y,jitter(.08),w,h,w*.93,c,.05,10,6);
    }
    for(const s of [-1,1])crown(parent,s*.52,6.51+s*1.17,s*.74,.62,1.51,.58,s<0?0x8fa82b:0xa1b627,.034,8,4);
  }
  function pine(parent) {
    trunk(parent,.34,3.76,.04);
    for(let i=0;i<3;i++){
      const y=2.04+i*1.91,r=2.32-i*.5,b=jitter(.10);
      const skirt=profile(parent,[[y,.64*r],[y+.12,.91*r],[y+.29,r],[y+.67,.887*r,b],
        [y+1.16,.672*r,b*.65],[y+2,.468*r,b],[y+2.91,.17*r,b*.7],[y+3.16,.048,b]],
        12,[0x336745,0x468646,0x77a23e][i],.049,1);
      skirt.userData.softSight353=true;
      skirt.rotation.y=i*.39;
    }
  }
  function tree(x,z,scale=1,type='oak') {
    const p=plant(x,z,scale,tau*random());p.name=type;
    if(type==='poplar')poplar(p);
    else if(type==='pine')pine(p);
    else orchardTree(p,type==='apple');
    const tree34={y:p.position.y,h:scale*({poplar:11,pine:8,oak:9,apple:5.7}[type]||9),k:type==='apple'?.6:1};
    p.traverse(m=>{if(m.isMesh)m.userData.tree34=tree34});
    return p;
  }
  function bush(x,z,scale=1){
    const p=plant(x,z,scale,jitter(.69));p.name='hedge';
    crown(p,jitter(.13),.454,0,.928,.918,.813,pair(0xa2bb29,0x8eae25),.036,9,5);
    for(const s of [-1,1]){
      crown(p,s*.773,.256,s*.14,.586,.59+jitter(.123),.592,pair(0x708d26,0x639531),.031,8,4);
    }
    const tree34={y:p.position.y,h:scale*1.34,k:.22};
    p.traverse(m=>{if(m.isMesh)m.userData.tree34=tree34});
    return p;
  }
  const flowerClumps=new Map();
  function flowers(x,z,scale=1,style=0){
    // Reuse a small set of per-petal meshes. Keep the same random stream for layout.
    const list=flowerClumps.get(style)||[];
    if(list.length===5){
     const p=plant(x,z,scale,tau*random());
     p.name='wildflowers';
     const archetype=list[Math.floor(random()*list.length)];
     for(let i=1;i<42;i++)random();
     for(const c of archetype.children)p.add(c.clone());
     return p;
    }
    const p=plant(x,z,scale,tau*random());p.name='wildflowers';
    // Double-sided folded grass blades, then three radial petal fans.
    const blades=[],ind=[];
    for(let j=0;j<9;j++){
      const a=tau*j/9,w=.043+jitter(.013),b=random()*.28,L= .14+random()*.24,h=.18+random()*.19;
      const u=sin(a),v=cos(a),start=blades.length/3;
      blades.push(u*b+w*v,-.063,v*b-w*u,u*b-w*v,-.063,v*b+w*u,(b+L)*u,h,(b+L)*v);
      for(let d=0;d<9;d++)blades.push(blades[start*3+d]);
      ind.push(start,start+1,start+2,start+3,start+5,start+4);
    }
    env.mesh(p,indexed(blades,ind),0x6ea42a,0);
    const count=style===1?5:6;
    for(let j=0;j<3;j++){
      const a=tau*j/3,r=j===0?.118:.273,h=(j===0?.515:.39)+jitter(.048);
      const u=sin(a),v=cos(a);
      const stalk=env.mesh(p,new T.CylinderGeometry(.012,.02,h+.088,3,1,true),0x609024,0);
      stalk.position.set(u*r,(h-.088)*.5,v*r);
      const pos=[0,.008,0],indices=[];
      for(let i=0;i<count*3;i++){
        const angle=tau*i/(count*3),radius=i%3===0?.051:.115;
        pos.push(radius*sin(angle),i%3===0?.014:.032,radius*cos(angle));
        indices.push(0,1+i,1+(i+1)%(count*3));
      }
      const bloom=env.group(p,u*r,h,v*r);
      bloom.rotation.set(.58+jitter(.2),a,0,'YXZ');
      env.mesh(bloom,indexed(pos,indices),[0xfffce1,0xff4727,0xffcb22][style]||0xfffce1,0);
      const disc=env.mesh(bloom,new T.ConeGeometry(.042,.034,6,1,true),[0xffae04,0x632a20,0xa45615][style]||0xffae04,0);
      disc.position.y=.032;
    }
    list.push(p);flowerClumps.set(style,list);
    return p;
  }
  return {tree,bush,flowers};
}

// All dimensions are in village units. The sails are the sole moving assembly.
function createMillProps(env) {
  const T = THREE, pi = Math.PI, tau=2*pi;
  const {group,mesh}=env;
  const timber=0x844329, bark=0x613922, amber=0xbb6b36, metal=0x59483e;
  function plant(x,z,yaw,scale,name){
    const p=group(env.root,x,env.height(x,z),z);
    p.rotation.y=yaw;p.scale.setScalar(scale);p.name=name;
    return p;
  }
  function add(p,geo,c,x,y,z,w=0){
    const m=mesh(p,geo,c,w);m.position.set(x,y,z);return m;
  }
  const box=(p,c,x,y,z,W,H,D,w=0)=>add(p,new T.BoxGeometry(W,H,D),c,x,y,z,w);
  const drum=(p,c,x,y,z,r,R,h,w=0,n=20)=>add(p,new T.CylinderGeometry(r,R,h,n),c,x,y,z,w);
  const log=(p,c,x,y,z,r,h,w=0)=>drum(p,c,x,y,z,r,r,h,w,14);
  const ring=(p,c,x,y,z,r,t,w=0)=>add(p,new T.TorusGeometry(r,t,7,28),c,x,y,z,w);
  function relief(p,s,c,x,y,z,d,w=0){
    return add(p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10}),c,x,y,z,w);
  }
  function arch(p,c,x,y,z,r,h,d,w=0){
    const s=new T.Shape();
    s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h);
    s.absarc(0,h,r,0,pi,false);s.closePath();
    return relief(p,s,c,x,y,z,d,w);
  }
  function beam(p,c,a,b,r){
    const u=new T.Vector3(...a),v=new T.Vector3(...b);
    const m=log(p,c,...u.clone().lerp(v,.5).toArray(),r,u.distanceTo(v));
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m;
  }
  function mill(x,z,yaw=0,scale=1){
    const p=plant(x,z,yaw,scale,'麦丘风车');
    const radius=y=>3.7-y*.095;
    drum(p,0xffdfae,0,3.7,0,radius(9.1),radius(-1.7),10.8,.064,44);
    drum(p,0xd5ae82,0,-.58,0,3.718,3.926,2.12,.038,36);
    drum(p,0xf1cd97,0,.465,0,3.71,3.75,.18,0,36);
    // Irregular islands of ochre stone showing through the whitewash.
    const stones=[0xf3c995,0xeabc85,0xf6d09a,0xedc597,0xf1cf9e];
    for(let j=0;j<17;j++){
      let a=j*2.39996+.96, h=.95+(j*3.17)%7.22;
      for(let i=0;i<4;i++){
        const y=h+(i>>1)*.476;
        const th=a+((i%2)*1.02+(i>>1)*.54)/radius(y);
        if(Math.cos(th)>.84&&y<4.1||Math.cos(th*4)>.73&&y>5.6)continue;
        const patch=group(p,0,0,0);patch.rotation.y=th;
        const w=.85+.11*Math.sin(j*9+i),h2=.213;
        const s=new T.Shape();
        s.moveTo(-w/2,-.17);s.lineTo(-w*.43,-h2);s.lineTo(.39*w,-h2);
        s.lineTo(.5*w,-.14);s.lineTo(.48*w,.18);s.lineTo(.39*w,h2);
        s.lineTo(-.38*w,.20);s.lineTo(-.5*w,.11);s.closePath();
        relief(patch,s,stones[(i+j*3)%5],0,y,radius(y)-.106,.126).rotation.x=-.095;
      }
    }
    const doorway=group(p,0,0,3.69);doorway.rotation.x=-.092;
    arch(doorway,0xd6a779,0,-.42,-.26,1.16,2.6,.34,.035);
    arch(doorway,bark,0,-.38,.068,.962,2.53,.065,.034);
    arch(doorway,0x9c5936,0,-.26,.129,.836,2.398,.033);
    for(let i=-2;i<=2;i++){
      const u=i*.33,y=2.125+Math.sqrt(.836*.836-u*u);
      box(doorway,0x76422b,u,y*.5,.165,.023,y,.019);
    }
    for(const y of [.51,1.78]){
      box(doorway,metal,-.579,y,.192,.566,.117,.059,.012);
      for(const a of [-.78,-.4])log(doorway,0xd1a777,a,y,.23,.032,.028).rotation.x=pi/2;
    }
    log(doorway,0xeaae51,.57,1.15,.237,.104,.165,.014).rotation.x=pi/2;
    box(p,0xdcac7d,0,.009,3.785,2.32,.295,.88,.036);
    for(let i=0;i<4;i++){
      const w=group(p);w.rotation.y=i*pi/2+.49;
      const sl=group(w,0,6.02,radius(6.02));sl.rotation.x=-.095;
      arch(sl,0xd8a675,0,0,-.118,.451,.914,.19);
      arch(sl,0x67412a,0,.09,.065,.308,.81,.044,.021);
      box(sl,0xb37e53,0,.042,.073,.94,.134,.19,.013);
    }
    drum(p,bark,0,8.94,0,3.32,3.22,.35,.057,32);
    drum(p,0xba432c,0,9.145,0,3.315,3.40,.29,.041,32);
    for(let j=0;j<4;j++){
      const base=9.237+j*1.065;
      const r=3.353-.79*j;
      drum(p,[0xd85e3a,0xcf5234,0xe46840,0xd85835][j],0,base+.544,0,r-.834,r,1.13,0,32);
    }
    drum(p,0xa53d28,0,13.51,0,.036,.291,.37,.025,20);
    // A deep axle keeps the lower tips clear of the inclined plaster shell.
    log(p,bark,0,10.3,2.95,.307,2.15,.026).rotation.x=pi/2;
    const blades=group(p,0,10.3,3.984);
    blades.userData.dynamic=true;blades.rotation.z=pi/4;
    for(let i=0;i<4;i++){
      const wing=group(blades);wing.rotation.z=i*pi/2;
      box(wing,bark,0,3.75,-.073,.281,7.52,.266,.043);
      const sail=new T.Shape();
      sail.moveTo(-.535,1.17);sail.lineTo(.535,1.17);sail.lineTo(1.003,7.51);
      sail.lineTo(-1.003,7.51);sail.closePath();
      relief(wing,sail,0xffedbe,0,0,.003,.128,.032);
      for(let j=1;j<4;j++){
        const v=1.17+j*1.584;
        box(wing,0xefd29c,0,v,.069,1.07+.235*j,.053,.14);
      }
      for(const side of [-1,1]){
        box(wing,timber,side*.771,4.34,.053,.138,6.44,.235,.034).rotation.z=-side*.0737;
      }
      box(wing,timber,0,7.535,.056,2.127,.136,.24,.034);
      box(wing,timber,0,1.165,.047,1.19,.137,.234,.031);
    }
    for(const [c,Z,r,d] of [[bark,.125,.77,.465],[amber,.408,.547,.172],[0x784125,.534,.202,.093]]){
      drum(blades,c,0,0,Z,r,r,d,.045,12).rotation.x=pi/2;
    }
    env.animate(t=>{blades.rotation.z=pi/4-.129*t-.412*skyFX34.drift34.value-.038*Math.sin(.79*t)});
    return p;
  }
  function cart(x,z,yaw=0,scale=1){
    const p=plant(x,z,yaw,scale,'谷仓草车');
    const b=group(p,0,0,-.398);
    log(b,bark,0,.943,0,.132,3.12).rotation.z=pi/2;
    for(const side of [-1,1]){
      const w=group(b,side*1.399,.946,0);w.rotation.y=side*pi/2;
      ring(w,bark,0,0,0,.833,.129,.022);
      ring(w,0xc47a41,0,0,.06,.815,.068);
      for(let i=0;i<5;i++)box(w,0xab5c2d,0,0,0,.092,1.56,.126).rotation.z=pi*i/5;
      drum(w,amber,0,0,.025,.214,.224,.369,.028,10).rotation.x=pi/2;
      log(w,metal,0,0,.245,.112,.09).rotation.x=pi/2;
      box(b,0x955229,side*.791,1.006,1.808,.151,.16,1.95,.023).rotation.x=.19;
      box(b,bark,side*.79,.545,1.31,.117,1.11,.142,.018).rotation.x=-.13;
    }
    box(b,bark,0,1.098,0,2.285,.19,3.65,.037);
    for(let i=0;i<3;i++){
      const Y=1.341+i*.332;
      for(const s of [-1,1]){
        const C=(i+s===1||i===0)?0xc7783e:0xb76032;
        box(b,C,s*1.099,Y,0,.126,.297,3.653,.014);
        box(b,C,0,Y,s*1.737,2.202,.297,.129,.014);
      }
    }
    for(const s of [-1,1])for(const k of [-1,1]){
      box(b,timber,1.146*s,1.649,k*1.553,.163,1.296,.183,.023);
      for(const y of [1.323,2])log(b,metal,1.236*s,y,k*1.553,.041,.045).rotation.z=pi/2;
    }
    for(let i=0;i<8;i++){
      const hay=add(b,new T.IcosahedronGeometry(1,1),[0xf6b32e,0xffcf4e,0xe9a12a][i%3],(i%2-.5)*.742,1.995+Math.sin(i*.878)*.098,(i>>1)*.812-1.24,.015);
      hay.scale.set(.692,.583,.628);
    }
    for(let j=0;j<2;j++){
      const axle=group(b,0,2.66,(j-.5)*1.391);axle.rotation.y=.102-j*.21;
      drum(axle,0xf7bf38,0,0,0,.635,.635,1.662,.039,14).rotation.z=pi/2;
      for(const s of [-1,1]){
        log(axle,0xa97236,s*.59,0,0,.652,.075).rotation.z=pi/2;
        for(const r of [.275,.466])ring(axle,0xd99124,s*.835,0,0,r,.032).rotation.y=pi/2;
      }
    }
    return p;
  }
  function well(x,z,yaw=0,scale=1){
    const p=plant(x,z,yaw,scale,'红瓦水井');
    const stone=[0xd8b796,0xc59978,0xe5c9a2,0xcfa685,0xe3b994];
    drum(p,0xa47657,0,-.27,0,1.412,1.43,2.239,0,16);
    drum(p,0x449a9e,0,.879,0,.959,.959,.063,0,20);
    for(let j=0;j<4;j++)for(let i=0;i<14;i++){
      const a=(i+.5*(j%2))*tau/14;
      const H=j===3?.246:.397;
      const W=j===3?1.522:1.459;
      const q=group(p);q.rotation.y=a;
      const s=new T.Shape();
      s.moveTo(-.211,.946);s.lineTo(.211,.946);s.lineTo(W*.219,W);
      s.lineTo(-W*.219,W);s.closePath();
      // Positive extrusion goes downward; the top stays level.
      relief(q,s,stone[(j*2+i*3)%5],0,.361+.404*j-(j===3?.142:0),0,H,.017).rotation.x=pi/2;
    }
    for(const s of [-1,1]){
      box(p,timber,s*1.283,2.49,0,.246,2.492,.268,.037);
      box(p,amber,s*1.283,3.346,0,.213,.169,3.236,.025);
      for(const d of [-1,1])box(p,0x96532f,s*1.281,2.989,d*.431,.155,1.146,.145,.017).rotation.x=d*.871;
    }
    log(p,amber,0,2.422,0,.147,3.298,.019).rotation.z=pi/2;
    box(p,bark,1.679,2.144,0,.116,.694,.135,.024);
    log(p,timber,1.805,1.855,0,.089,.287).rotation.z=pi/2;
    for(let i=-4;i<=4;i++)ring(p,0xddab59,i*.065,2.422,0,.168,.034).rotation.y=pi/2;
    beam(p,0xb97b37,[.06,2.455,.158],[.06,1.978,.158],.028);
    const bucket=group(p,.061,1.719,.16);
    drum(bucket,0xb66d38,0,-.224,0,.274,.225,.435,.022,14);
    log(bucket,0x633b25,0,-.007,0,.232,.041);
    for(const h of [-.055,-.374])ring(bucket,metal,0,h,0,.266+h*.11,.031).rotation.x=pi/2;
    ring(bucket,metal,0,-.003,0,.259,.021);
    for(const s of [-1,1]){
      const roof=group(p,0,4.425,0);roof.rotation.x=s*.584;
      box(roof,bark,0,0,1.054*s,3.86,.146,2.11,.039);
      for(let i=0;i<3;i++){
        const h=.181-i*.036;
        box(roof,i===1?0xc24a2e:0xd55c36,0,h,(.38+i*.7)*s,3.929,.123,.751,.021);
        for(let k=-4;k<=4;k++)box(roof,0xe86a3d,.427*k,h+.055,(.38+i*.7)*s,.077,.057,.747);
      }
    }
    log(p,0xb0442e,0,4.577,0,.127,3.96,.027).rotation.z=pi/2;
    return p;
  }
  return {mill,cart,well};
}

// The Maison and the belfry share a half-round pantile roof, lime render,
// limestone details and carpentry. Every measurement is in local metres.
function createBuilders(env) {
  const T=THREE, {group,mesh:add}=env, pi=Math.PI, sides=[-1,1];
  const palettes=[
    [0xffe5b6,0x74853f,0xea7647,0xff9361,0xce512c],
    [0xffdc9c,0x587f85,0xc95936,0xf88046,0xbc432d],
    [0xffedd0,0x63834c,0xde6642,0xee8961,0xc74c33]
  ];
  function place(m,x,y,z){m.position.set(x,y,z);return m}
  function box(p,x,y,z,w,h,d,color,ink=0) {
    return place(add(p,new T.BoxGeometry(w,h,d),color,ink),x,y,z);
  }
  function wallSide(p,x,z,yaw){
    const side=group(p,x,0,z);
    side.rotation.y=yaw;
    return side;
  }
  function at(x,z,yaw,scale){
    const p=group(env.root,x,env.height(x,z),z);
    p.rotation.y=yaw;p.scale.setScalar(scale);
    return p;
  }
  // A closed five-sided prism, including the plaster gable ends.
  function walls(p,w,d,eave,peak,color){
    const g=new T.Shape();
    g.moveTo(-d/2,-1.7);g.lineTo(d/2,-1.7);g.lineTo(d/2,eave);
    g.lineTo(0,peak);g.lineTo(-d/2,eave);g.closePath();
    const shape=new T.ExtrudeGeometry(g,{depth:w,bevelEnabled:false});
    shape.translate(0,0,-w/2).rotateY(pi/2);
    add(p,shape,color,.052);
    box(p,0,-.681,0,w+.12,1.962,d+.12,0xd2ab82,.021);
  }
  // Curved ridges formed from four strips per column. A fixed number of
  // combined colour buffers is independent of the number of tiles.
  function roof(p,w,d,eave,rise,tiles){
    const width=w+.98, length=Math.hypot(rise,d/2)+.49, pitch=Math.atan2(rise,d/2);
    const count=Math.round(width/.82),step=width/count;
    const rows=Math.ceil(length/1.38), run=length/rows;
    for(const side of sides){
      const plane=group(p,0,eave+rise,0);
      plane.rotation.y=side<0?pi:0;
      const g=group(plane);
      g.rotation.x=pitch;
      box(g,0,.045,length/2,width,.18,length,0x893f26,.051);
      box(g,0,.135,length/2,width-.06,.04,length,tiles[2]);
      const batches=[[],[],[]];
      for(let i=0;i<count;i++){
        for(let row=0;row<rows;row++){
          const vertices=batches[(i*7+row*11)%13===3?1:((i*3+row*5)%11===1?2:0)];
          const x=i*step-width*.5+.016,z=row*run;
          for(let j=0;j<4;j++){
            const point=(a,b)=>[x+(step-.032)*a/4,.154+.11*Math.sin(a*pi/4)+b*.047,z+b*run];
            const a=point(j,0), b=point(j+1,0), c=point(j,1), f=point(j+1,1);
            vertices.push(...a,...c,...b,...b,...c,...f);
            const lipA=[c[0],.143,c[2]], lipB=[f[0],.143,f[2]];
            vertices.push(...c,...lipA,...f,...f,...lipA,...lipB);
          }
        }
      }
      batches.forEach((verts,i)=>{
        if(!verts.length)return;
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
        geo.computeVertexNormals();
        add(g,geo,tiles[i],0);
      });
      for(const s of sides)box(g,s*(width*.5-.048),.14,length/2,.112,.177,length,tiles[2],.022);
    }
    const cap=add(p,new T.CylinderGeometry(.26,.26,width+.13,10),tiles[0],.032);
    cap.rotation.z=pi/2;cap.position.y=eave+rise+.104;
  }
  function arch(p,x,y,z,w,h,d,color,ink=0){
    const r=w/2,top=h-r;
    const shape=new T.Shape();
    shape.moveTo(-r,0);shape.lineTo(r,0);shape.lineTo(r,top);
    shape.absarc(0,top,r,0,pi,false);shape.lineTo(-r,0);
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:6});
    return place(add(p,geo,color,ink),x,y,z);
  }
  function door(p,x,y,scale=1){
    const frame=group(p,x,y,0);
    frame.scale.setScalar(scale);
    arch(frame,0,-.15,.02,1.99,3.43,.145,0xe5bf8d,.034);
    arch(frame,0,-.15,.15,1.69,3.26,.063,0x562c23,.029);
    arch(frame,0,-.14,.21,1.46,3.115,.022,0x925031);
    for(let i=-2;i<=2;i++){
      const h=2.385+Math.sqrt(.73*.73-i*i*.0784);
      box(frame,i*.28,h/2-.14,.24,.024,h,.015,0x68361f);
    }
    for(const h of [.54,2.01])box(frame,-.466,h,.26,.525,.076,.055,0x4e3429);
    box(frame,.473,1.242,.263,.102,.314,.045,0x5b3620);
    place(add(frame,new T.SphereGeometry(.086,7,5),0xffb738,.012),.473,1.22,.325);
    box(frame,0,-.098,.32,2.27,.361,.73,0xdab38c,.027);
    box(frame,0,3.193,.163,.317,.285,.153,0xffdcad,.023);
    return frame;
  }
  function window(p,x,y,shutter,features=false){
    const panel=group(p,x,y,.015);
    panel.scale.x=p.userData.paneWidth;
    box(panel,0,0,.069,1.42,1.62,.16,0x785136,.039);
    box(panel,0,0,.16,1.21,1.406,.048,0x493934);
    box(panel,0,.318,.19,1.105,.605,.025,0x616158);
    box(panel,0,0,.217,.092,1.456,.082,0xffd699);
    box(panel,0,0,.209,1.226,.097,.084,0xffd699);
    box(panel,0,-.869,.136,1.726,.179,.406,0xffdfab,.024);
    if(shutter) for(const s of sides){
      const leaf=group(panel,s*1.053,0,.121);
      leaf.rotation.y=-s*.11;
      box(leaf,0,0,0,.613,1.621,.137,shutter,.044);
      for(const level of [-.54,.54]){
        box(leaf,0,level,.083,.575,.077,.064,shutter);
        box(leaf,-s*.246,level,.119,.147,.074,.046,0x5d492b);
      }
    }
    if(features){
      box(panel,0,-.798,.37,1.53,.341,.382,0xb45b34,.026);
      box(panel,0,-.65,.37,1.62,.124,.44,0xdb7847,.019);
      for(let i=-2;i<=2;i++){
        const bush=place(add(panel,new T.IcosahedronGeometry(.225,0),i%2?0x709340:0x8caf32,0),i*.272,-.543,.365);
        bush.scale.set(1,.78,1);
        place(add(panel,new T.IcosahedronGeometry(.114,0),i%2?0xffc53e:0xf45945,0),i*.272+.041,-.393+(i%2)*.035,.458);
      }
    }
  }
  function trim(p,width){
    for(const s of sides){
      for(let i=0;i<4;i++){
        const w=i%2?.47:.75;
        box(p,(width/2-w/2+.022)*s,.463+i*.39,.046,w,.351,.118,i%2?0xe2bd91:0xebcba4,.009);
      }
    }
  }
  function house({x,z,a,s,v:variant,sy,paneScale}){
    const p=at(x,z,a,s),v=variant%3;
    p.scale.y=sy;
    const roofRatio=s/sy;
    function facade(x,z,yaw){
      const side=wallSide(p,x,z,yaw);
      side.userData.paneWidth=paneScale/s;
      return side
    }
    const [cream,shutter,...tiles]=palettes[v];
    walls(p,10,7.4,6.1,6.1+3.1*roofRatio,cream);
    // Keep the same roof pitch, chimney proportions and tile depth on narrow lots.
    const top=group(p,0,6.1,0);top.scale.y=roofRatio;
    roof(top,10,7.4,0,3.1,tiles);
    const flip=v===1?-1:1;
    const front=facade(0,3.7,0),back=facade(0,-3.7,pi);
    trim(front,10);trim(back,10);
    const doorX=-2.346*flip,doorWidth=1.32+.2*(s-.84);
    door(front,doorX,0).scale.x=doorWidth/s;
    const dx=doorX*s,dz=4.61*s;
    const rise=env.height(x,z)-env.height(x+dx*Math.cos(a)+dz*Math.sin(a),z+dz*Math.cos(a)-dx*Math.sin(a));
    if(rise>.23){
      box(front,doorX,-.27,.61,2.44*doorWidth/s,.29,.83,0xcdab86,.017);
      if(rise>.49)box(front,doorX,-.47,.84,2.54*doorWidth/s,.27,1.04,0xc49770,.015);
    }
    window(front,1.92*flip,1.94,shutter,true);
    window(front,1.867*flip,4.676,shutter);
    if(v!==0) window(front,-2.318*flip,4.676,shutter);
    for(const s of sides){
      window(back,2.37*s,4.615,shutter);
      window(back,2.37*s,1.916,s>0?shutter:null);
      const end=facade(5*s,0,s*pi/2);
      trim(end,7.4);
      window(end,0,6.1+.81*roofRatio,null);
      window(end,s*1.438,2,shutter);
      window(end,-s*1.169,4.19,null);
    }
    const cx=-2.553*flip;
    box(top,cx,2.824,-.76,1.041,3.447,.95,0xf2cea0,.053);
    box(top,cx,4.448,-.76,1.272,.356,1.199,0xffdfad,.053);
    box(top,cx,4.628,-.76,.84,.065,.701,0x6e4935);
    return p;
  }
  function chapelWindow(p,x,y,s){
    const w=group(p,x,y,0);w.scale.setScalar(s);
    arch(w,0,0,.015,1.37,3.18,.147,0xf1cc99,.036);
    arch(w,0,.137,.16,1.054,2.85,.032,0x445061,.025);
    box(w,0,1.467,.222,.081,2.716,.082,0xffd491);
    box(w,0,1.95,.225,1.047,.107,.07,0xffd491);
    box(w,0,.063,.128,1.491,.125,.362,0xffd9a7);
  }
  function clock(p){
    const clockFace=group(p,0,9.958,.12);
    for(const [r,d,z,color] of [[1.175,.207,0,0x644d41],[1.052,.144,.092,0xffdf97],[.955,.109,.151,0xfff4cc]]){
      const face=place(add(clockFace,new T.CylinderGeometry(r,r,d,28),color,0),0,0,z);face.rotation.x=pi/2;
    }
    for(let i=0;i<12;i++){
      const a=group(clockFace);a.rotation.z=i*pi/6;
      box(a,0,.817,.222,.057,i%3?.116:.184,.043,0x654639);
    }
    for(const [l,angle] of [[.542,1.048],[.752,-.955]]){
      const a=group(clockFace);a.rotation.z=angle;
      box(a,0,l/2,.254,.098,l,.068,0x3d3b34);
    }
  }
  function church(x,z,yaw=0,scale=1){
    const p=at(x,z,yaw,scale);
    const nave=group(p);nave.rotation.y=pi/2;
    walls(nave,15,9,6.25,9.587,0xffe9be);
    roof(group(nave,.33,0,0),14.56,9,6.25,3.337,[0xd76542,0xeb7952,0xc74b33]);
    for(const s of sides){
      const side=wallSide(p,s*4.5,0,s*pi/2);
      for(let n=-2;n<=2;n++){
        box(side,n*3.58,2.637,.179,.511,6.101,.537,0xeac89c,.036);
      }
      for(let n=-1.5;n<=1.5;n++)chapelWindow(side,n*3.58,1.519,1.139);
    }
    const rear=wallSide(p,0,-7.5,pi);
    for(let i=-1;i<=1;i++)chapelWindow(rear,2.064*i,1.447,1.162);
    const tower=group(p,0,0,5.482);
    box(tower,0,5.845,0,4.418,15.09,4.484,0xffe0ad,.066);
    box(tower,0,13.215,0,4.852,.472,4.859,0xf2c897,.05);
    box(tower,0,8.282,0,4.595,.219,4.668,0xefbe89,.035);
    for(const s of sides){
      const side=wallSide(tower,2.209*s,0,s*pi/2);
      for(let i=-1;i<=1;i+=2)chapelWindow(side,.91*i,10,.836);
    }
    const doorSide=wallSide(tower,0,2.242,0);
    door(doorSide,0,0,1.357);
    trim(doorSide,4.418);clock(doorSide);
    for(const s of sides)chapelWindow(doorSide,s*.819,11.534,.455);
    clock(wallSide(tower,0,-2.242,pi));
    for(const [rTop,rBot,h,y,col] of [[2.666,3.75,.796,13.81,0x50617a],[.137,2.676,4.263,16.311,0x53647f]]){
      const spire=place(add(tower,new T.CylinderGeometry(rTop,rBot,h,4),col,.054),0,y,0);
      spire.rotation.y=pi/4;
    }
    box(tower,0,18.799,0,.137,1.167,.129,0x614031,.024);
    box(tower,0,18.997,0,.788,.122,.119,0x614031,.023);
    return p;
  }
  return {house,church};
}

const studioMode351=typeof location!=='undefined'&&new URLSearchParams(location.search).get('studio')==='1';
// Homebound • P1  /  metres in the rabbit's local scale, north = -Z.
const $=s=>document.querySelector(s);
let seed=123487;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rr=(a,b)=>mix(a,b,rand()), one=a=>a[Math.floor(rand()*a.length)];
const sq=x=>x*x,sm=(a,b,v)=>{const f=clamp((v-a)/(b-a),0,1);return f*f*(3-2*f)};
const wave=(x,z,dx,dz,w,d)=>Math.exp(-sq((x-dx)/w)-sq((z-dz)/d));
const drill32=typeof location!=='undefined'&&new URLSearchParams(location.search).get('escape')==='1';
const YARD32={x:-70,z:-12,y:4};
const yardPoint32=(x,z)=>({x:YARD32.x+x,z:YARD32.z+z});
const atStockade32=(x,z,pad=0)=>Math.abs(x-YARD32.x)<=17.5+pad&&Math.abs(z-YARD32.z)<=22.5+pad;
const river=x=>-46+2.6*sin((x-7)*.094);
// Each end of a bridge rests on its own bank. The western road is on
// a hill, several metres higher than the eastern crossing.
const plankDepth=.49,bridgeHalf=19.5*plankDepth;
function crossing(x,w){
 const z=river(x),end=s=>Math.max(.53,naturalLand(x,z+s*bridgeHalf));
 const north=end(-1),south=end(1);
 return {x,z,w,level:(north+south)*.5,grade:(south-north)/(2*bridgeHalf)}
}
const bridges=[crossing(7,3.65),crossing(-29,2.28)];
const deckAt=(b,z)=>b.level+(z-b.z)*b.grade;
const ford=(x)=>bridges.find(b=>Math.abs(x-b.x)<b.w-.47);
function naturalLand(x,z){
 const bank=Math.abs(z-river(x));
 let h=.12*sin(x*.16+z*.029)+.15*cos(z*.16)+.26*sin(.18*x+z*.106);
 h+=5.25*wave(x,z,-23,-27,16,17)+2.4*wave(x,z,-60,17,16,28)+3.2*wave(x,z,51,21,26,17);
 h+=4.4*wave(x,z,14,-89,27,22)+4.6*wave(x,z,-50,-80,26,23)+3.1*wave(x,z,52,-75,19,21)+3.5*wave(x,z,-14,48,23,13);
 h+=sm(50,85,Math.abs(x))*6+sm(39,62,z)*5+sm(-91,-119,z)*4;
 if(z< -96){
  // The saddle beyond the church falls away into a shallow valley,
  // then crests once more before the tents come into view.
  const flank=sm(45,76,Math.abs(x));
  let ridge=4.2+flank*7+.29*sin(.21*x+.09*z)+.19*cos(.22*z-x*.12);
  ridge+=3.9*wave(x,z,-20,-128,14,16)+1.7*wave(x,z,-44,-150,19,15);
  ridge+=2.58*wave(x,z,21,-132,10,12)+1.5*wave(x,z,48,-160,14,12);
  ridge+=3.6*wave(x,z,-4,-170,35,7.6)+1.2*wave(x,z,43,-174,31,7);
  ridge=mix(ridge,4.15,sm(20,9,Math.abs(x))*sm(20,12,Math.abs(z+148)));
  ridge=mix(ridge,5.4,sm(10,3,Math.abs(x+49))*sm(9,4,Math.abs(z+129)));
  const trench=sm(8.6,2.4,Math.abs(x-37))*sm(25,12,Math.abs(z+150));
  ridge=mix(ridge,2.25,trench);
  ridge=mix(ridge,5+flank*7+sm(-224,-254,z)*11,sm(-171,-180,z));
  h=mix(h,ridge,sm(-96,-112,z))
 }
 return mix(-1.77,h,sm(2.9,7.05,bank));
}
function land(x,z){
 const h=naturalLand(x,z);
 if(atStockade32(x,z,6)){
  const edge=Math.max(Math.abs(x-YARD32.x)-17.5,Math.abs(z-YARD32.z)-22.5);
  return mix(YARD32.y,h,sm(1.2,6,edge))
 }
 for(const b of bridges){
  const side=Math.abs(x-b.x)-b.w,d=Math.abs(z-b.z);
  if(side>3.8||d>bridgeHalf+3.6)continue;
  // Leave clearance under the planks even between terrain mesh vertices.
  // Bring the road flush at each end and taper it back into the hillside.
  const bed=deckAt(b,z)-.4*(1-sm(6.5,8.2,d))-.035*(1-sm(8.2,bridgeHalf,d));
  const ramp=mix(Math.min(h,bed),bed,sm(6.55,8.1,d));
  return mix(h,ramp,(1-sm(1.05,3.8,side))*(1-sm(bridgeHalf,bridgeHalf+3.6,d)))
 }
 return h
}
function floorAt(x,z){
 for(const b of bridges){
  if(Math.abs(x-b.x)<=b.w+.0425&&Math.abs(z-b.z)<=bridgeHalf)return deckAt(b,z)
 }
 return land(x,z)
}
const world=group(scene), moving=[], blocks=[];
const stage=new T.Group();
const env={root:stage,group,height:land,rand,animate:f=>moving.push(f),
 mesh(parent,g,col,ink=0){
  const o=new T.Mesh(g,base);
  o.userData.c=typeof col==='number'?col:new T.Color(col).getHex();o.userData.w=ink;
  parent.add(o);return o;
 }};
const base=makeStorybookMat(0xffffff,true);base.vertexColors=true;
 // Bake the cel lighting on static objects once at mesh creation.
 const landscapeMat=new T.MeshBasicMaterial({vertexColors:true});

const contourMat=new T.MeshBasicMaterial({color:0x50341f,side:T.BackSide});
const plankMat=new T.MeshLambertMaterial({vertexColors:true});
// Three r128 does not upload cameraPosition for untextured basic materials.
// Bind the same final camera transform for the paint and its back-facing ink.
const cutaway={value:V()},cutawayEnabled={value:true};
const chaseEye={value:camera.position},chaseForward={value:V()};
function updateCutaway(){
 // The barn removes whole intervening panels. Keep its remaining walls solid.
 // The farm's window render uses a different camera and never needs this effect.
 cutawayEnabled.value=!indoors()&&!inBarn32();
 cutaway.value.copy(hero.position);cutaway.value.y+=1.6-.21*motion.low;
 camera.getWorldDirection(chaseForward.value)
}
// One normalised byte per foliage vertex, shared by the lit surface, the
// silhouette and the shadow. The rest of a merged cell stays rigid.
function breezeShader34(s){
 Object.assign(s.uniforms,skyFX34);
 s.vertexShader=scalarFX34+'attribute float flex34;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(flex34>0.){
    float wave34=phase34*1.74+.71*drift34-.39*position.x-.21*position.z;
    float sweep34=.48+.42*sin(wave34)+.22*sin(2.31*wave34+position.y*.39);
    transformed.xz+=vec2(1.,.23)*sweep34*flex34*(.04+.39*breeze34);
   }`)
}
const canopyDepth34=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
canopyDepth34.onBeforeCompile=breezeShader34;
for(const material of [landscapeMat,contourMat]){
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{bunnyFocus:cutaway,cutawayEnabled,chaseEye,chaseForward});
  s.vertexShader='varying vec3 cutPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    cutPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
  breezeShader34(s);
  s.fragmentShader=`varying vec3 cutPoint;
   uniform vec3 bunnyFocus,chaseEye,chaseForward;
   uniform bool cutawayEnabled;
   `+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(cutawayEnabled){
     vec3 toBody=bunnyFocus-chaseEye;
     vec3 offset=cutPoint-chaseEye;
     float depth=dot(offset,chaseForward);
     float endDepth=dot(toBody,chaseForward);
     // Test camera depth as well as proximity to the rabbit. In particular
     // the far side of a low wall is never eligible when looking downhill.
     if(depth>0. && depth<endDepth-.15 && dot(offset.xz-toBody.xz,toBody.xz)<=0.){
      float t=dot(offset,toBody)/max(dot(toBody,toBody),.0001);
      if(t>=0. && t<.96){
       // Clear close geometry across the viewport when the eye enters a
       // crown. Farther away expose only the silhouette of the rabbit.
       float radius=length(offset-t*toBody);
       float edge=mix(1.45,.86,smoothstep(.56,.95,t));
       float margin=radius-edge-2.8*(1.-smoothstep(1.,3.6,depth));
       // A crown has a thick, back-facing ink shell. Its far side can
       // remain on screen after the painted front is cut. Clear that
       // shell farther along the same view rays, then restore fine lines.
       #ifdef FLIP_SIDED
        margin-=3.2*(1.-smoothstep(3.2,6.2,depth));
       #endif
       if(depth<1.1)discard;
       if(cutPoint.y>bunnyFocus.y-1.40 && margin<.21){
        float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(margin<.21*dither)discard;
       }
      }
     }
    }`);
 }
}

function barrier(x,z,w,d,angle,y0,y1,r=0,cam=true,grade=0){
 blocks.push({x,z,w:w/2,d:d/2,c:cos(angle),s:sin(angle),lo:y0,hi:y1,r,cam,grade});
}
function disc(x,z,r,h,cam=true){const y=land(x,z);barrier(x,z,0,0,0,y-1,y+h,r,cam)}
function solid(x,z,w,d,angle,h,cam=true){const y=land(x,z);barrier(x,z,w,d,angle,y-1.7,y+h,0,cam)}
function local(p,x,z) {const a=x-p.x,b=z-p.z;return [a*p.c-b*p.s,a*p.s+b*p.c]}
function displace(x,z,objs=blocks,duck=false){
 for(let i=0;i<3;i++){
   for(const b of objs){
    if(Math.abs(b.x-x)>b.w+b.d+b.r+.55 || Math.abs(b.z-z)>b.w+b.d+b.r+.55)continue;
    const [a,c]=local(b,x,z),dx=a-clamp(a,-b.w,b.w),dz=c-clamp(c,-b.d,b.d);
    const dist=Math.sqrt(dx*dx+dz*dz),limit=b.r+.465;
    if(dist>=limit)continue;
    // A centre already in the obstacle has no closest-point normal. Push
    // back through the nearest face instead of always ejecting to the east.
    if(dist<.00001){
     const side=b.w-Math.abs(a),end=b.d-Math.abs(c);
     const u=side<=end?Math.sign(a||1)*(side+limit):0;
     const v=side>end?Math.sign(c||1)*(end+limit):0;
     x+=b.c*u+b.s*v;z+=b.c*v-b.s*u;continue
    }
    const amount=(limit-dist)/dist;
    x+=amount*(b.c*dx+b.s*dz);z+=amount*(-b.s*dx+b.c*dz);
   }
   const delta=z-river(x);
   if(Math.abs(delta)<5.1&&!ford(x)){
    const near=bridges.find(b=>Math.abs(x-b.x)<b.w+.3);
    if(near&&Math.abs(delta)<4.75)x=near.x+Math.sign(x-near.x)*(near.w-.48);
    else z=river(x)+Math.sign(delta||1)*5.1;
   }
   // The west track opens onto the detention yard.
   if(x< -62&&(z< -39||z>16)){
    if(-62-x<Math.max(-39-z,z-16))x=-62;
    else z=clamp(z,-39,16)
   }
   x=clamp(x,-93,62);z=clamp(z,-225,43);
   if(!duck&&underArch35(x,z))z=z< -150?-153.61:-146.39;
 }
 return [x,z]
}
function segmentObstruction(a,b,barnCutaway=false){
 let limit=1;
 const minX=Math.min(a.x,b.x)-.25,maxX=Math.max(a.x,b.x)+.25;
 const minZ=Math.min(a.z,b.z)-.25,maxZ=Math.max(a.z,b.z)+.25;
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const p of blocks){
   if(!p.cam||barnCutaway&&p.barn32)continue;
   // The same test serves both the close camera and long guard sightlines.
   const pad=p.w+p.d+p.r;
   if(p.x<minX-pad||p.x>maxX+pad||p.z<minZ-pad||p.z>maxZ+pad)continue;
   let u=0,v=limit;
   if(p.r>0){
    const dx0=a.x-p.x,dz0=a.z-p.z;
    const A=dx*dx+dz*dz,B=dx*dx0+dz*dz0,C=dx0*dx0+dz0*dz0-sq(p.r+.245);
    if(A<1e-8){
     if(C>0)continue
    }else{
     const disc=B*B-A*C;
     if(disc<0)continue;
     const gap=Math.sqrt(disc);
     u=Math.max(0,(-B-gap)/A);v=Math.min(v,(-B+gap)/A)
    }
   }else{
    const [x,z]=local(p,a.x,a.z),[xx,zz]=local(p,b.x,b.z);
    for(const [val,delta,r] of [[x,xx-x,p.w+.24],[z,zz-z,p.d+.24]]){
     if(Math.abs(delta)<1e-8){if(Math.abs(val)>r){u=2;break}}
     else{
      const l=(-r-val)/delta,h=(r-val)/delta;
      u=Math.max(u,Math.min(l,h));v=Math.min(v,Math.max(l,h))
     }
    }
   }
   if(u>v)continue;
   const y=a.y-p.grade*(a.z-p.z),dy=b.y-a.y-p.grade*dz;
   const lo=p.lo-.2,hi=p.hi+(p.r?.27:.2);
   if(Math.abs(dy)<1e-8){if(y<lo||y>hi)continue}
   else{
    const l=(lo-y)/dy,h=(hi-y)/dy;
    u=Math.max(u,Math.min(l,h));v=Math.min(v,Math.max(l,h))
   }
   if(u<=v&&u>0)limit=Math.min(u,limit)
 }
 for(let i=1;i<=16;i++){
  const t=i/16;if(t>=limit)break;
  if(mix(a.y,b.y,t)<floorAt(mix(a.x,b.x,t),mix(a.z,b.z,t))+.41){limit=Math.max(0,t-.06);break}
 }
 return limit;
}
// Merge vertex colours and ink shells per spatial cell to avoid thousands of draws.
function batch(root,parent,dynamic=false){
 root.updateWorldMatrix(true,true);
 const chunks=new Map(), inv=root.matrixWorld.clone().invert();
 const skyAxis=V(33,47,15).normalize(),temp=V(),normal=V(),nmat=new T.Matrix3(),mat=new T.Matrix4();
 // Count each cell once so that all six buffers have their final sizes.
 function cell(o){
  mat.multiplyMatrices(inv,o.matrixWorld);
  return o.userData.plank?'deck':dynamic?'all':Math.floor(mat.elements[12]/24)+'|'+Math.floor(mat.elements[14]/24);
 }
 function reserve(o){
   if(o!==root&&o.userData.dynamic)return;
   if(o.isMesh){
    const key=cell(o),g=o.geometry,n=g.attributes.position.count,m=g.index?g.index.count:n;
    let a=chunks.get(key);
    if(!a){a={pN:0,iN:0,eN:0,fN:0,plank:o.userData.plank};chunks.set(key,a)}
    a.pN+=n;a.iN+=m;
    if(o.userData.w>0){a.eN+=n;a.fN+=m}
   }
   o.children.forEach(reserve)
 }
 reserve(root);
 for(const a of chunks.values()){
    const alloc=n=>new Float32Array(n*3);
    a.p=alloc(a.pN);a.n=alloc(a.pN);a.c=alloc(a.pN);a.e=alloc(a.eN);
    a.i=a.pN>65535?new Uint32Array(a.iN):new Uint16Array(a.iN);
    a.f=a.eN>65535?new Uint32Array(a.fN):new Uint16Array(a.fN);
    a.flex=new Uint8Array(a.pN);a.rim=new Uint8Array(a.eN);
    a.pi=a.ii=a.ei=a.fi=0;
 }
 function visit(o){
   if(o!==root&&o.userData.dynamic){
     const p=o.parent;const transform=inv.clone().multiply(o.matrixWorld);
     const holder=new T.Group();parent.add(holder);transform.decompose(holder.position,holder.quaternion,holder.scale);
     const fixed=group(holder);batch(o,fixed,true);
     const q=o.quaternion.clone().invert(), start=o.position.clone();const basis=p.matrixWorld.clone().premultiply(inv);
     moving.push(()=>{fixed.quaternion.copy(q).multiply(o.quaternion);if(!o.position.equals(start))holder.position.copy(o.position).applyMatrix4(basis)});
     return
   }
   if(o.isMesh){
    const a=chunks.get(cell(o));
    const g=o.geometry, ink=o.userData.w||0, c=new T.Color(o.userData.c),pos=g.attributes.position;
    if(!g.attributes.normal)g.computeVertexNormals();
    nmat.getNormalMatrix(mat);const start=a.pi/3,k=a.ei/3,tree=o.userData.tree34;
    if(tree)a.leafy=true;
    for(let j=0;j<pos.count;j++){
      temp.fromBufferAttribute(pos,j).applyMatrix4(mat);
      if(tree){
       const q=clamp((temp.y-tree.y)/tree.h,0,1);
       a.flex[start+j]=Math.round(255*q*q*tree.k);
       if(ink>0)a.rim[k+j]=a.flex[start+j]
      }
      normal.fromBufferAttribute(g.attributes.normal,j).applyMatrix3(nmat).normalize();
      temp.toArray(a.p,a.pi);normal.toArray(a.n,a.pi);const l=normal.dot(skyAxis),v=normal.y*.064;
      const tone=dynamic?1:a.plank?.975:(l<-.5?.68:l<0?.827:l<.46?.95:1.01)+v;
      a.c[a.pi++]=c.r*tone;a.c[a.pi++]=c.g*tone;a.c[a.pi++]=c.b*tone;
      if(ink>0){
       if(g.type==='BoxGeometry'){
        const ax=pos.getX(j),ay=pos.getY(j),az=pos.getZ(j),u=ink*.88;
        temp.set(ax+Math.sign(ax)*u,ay+Math.sign(ay)*u,az+Math.sign(az)*u).applyMatrix4(mat);
       }else temp.addScaledVector(normal,ink);temp.toArray(a.e,a.ei);a.ei+=3}
    }
    const indices=g.index?.array, count=indices?indices.length:pos.count;
    // Keep the source primitive behind each solid triangle without adding
    // draw calls. Tree crowns and shrubs bend in wind; trunks stay opaque.
    if(parent===world&&!dynamic){
     const leaves=!!o.userData.softSight353;
     (a.parts353??=[]).push({start:a.ii,count,source:o.id,leaves})
    }
    for(let i=0;i<count;i++){const ix=indices?indices[i]:i;a.i[a.ii++]=ix+start;if(ink>0)a.f[a.fi++]=ix+k}
   }
   o.children.forEach(visit)
 }
 visit(root);
 for(const a of chunks.values()){
  function put(pos,ids,isInk){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(ids,1));
   if(!isInk){
    g.setAttribute('normal',new T.BufferAttribute(a.n,3));g.setAttribute('color',new T.BufferAttribute(a.c,3));
   }
   g.computeBoundingSphere();
   if(isInk||!dynamic&&!a.plank)g.setAttribute('flex34',new T.BufferAttribute(isInk?a.rim:a.flex,1,true));
   const m=new T.Mesh(g,isInk?contourMat:a.plank?plankMat:dynamic?base:landscapeMat);m.castShadow=!isInk&&!a.plank;m.receiveShadow=!!a.plank&&!isInk; if(isInk&&!dynamic){m.userData.ink=true}
   if(a.leafy&&m.castShadow)m.customDepthMaterial=canopyDepth34;
   if(!isInk&&a.parts353)m.userData.parts353=a.parts353;
   parent.add(m)
  }
  put(a.p,a.i,false);if(a.f.length)put(a.e,a.f,true)
 }
}
const paths=[];
function route(width,...points){
 const curve=new T.CatmullRomCurve3(points.map(p=>V(p[0],0,p[1])));
 const pts=curve.getSpacedPoints(Math.ceil(curve.getLength()/.38));
 paths.push({width,pts,curve});return curve;
}
const lane=route(6.3,[-10,54],[-4,34],[0,16],[1.6,4],[6.8,-8],[7,-21],[4,-32],[7,-40],[7,-52],[6,-64],[12,-70],[17,-80],[21,-95],[33,-117]);
route(3.35,[5,-8],[-4,-11],[-17,-13],[-24,-17],[-26.6,-22],[-28,-33],[-29,-40],[-29,-51],[-31,-62],[-20,-70],[-13,-67],[-2,-64],[6,-64]);
route(3.8,[1,5],[10,5],[21,4],[31,1],[31,-9],[40,-22],[36,-32],[25,-34],[5,-30]);
route(2.7,[5,-21],[16,-18],[24,-17],[34,-13]);
route(2.7,[6,-58],[19,-58],[27,-63],[37,-64],[40,-74],[33,-78],[16,-82]);
route(2.5,[-3,31],[-23,27],[-37,14],[-41,-4],[-38,-18],[-28,-21]);
route(2.45,[-27,-33],[-11,-35],[0,-32],[5,-30]);
route(3.3,[18,-80],[6,-78],[-9,-83],[-23,-80],[-20,-73]);
function pathDist(x,z){
 let dist=1e4;
 for(const {pts,width} of paths)for(let i=0;i<pts.length;i+=3){
  const p=pts[i];if(Math.abs(p.x-x)>dist+width)continue;
  const d=(p.x-x)**2+(p.z-z)**2;
  if(d<sq(dist+width))dist=Math.min(dist,sqrt(d)-width*.5);
 }
 return dist
}
const plots=[[-36,-8,-5.28,23],[-33,8,-13,24],[10,10,37,33],[44,-21,59,12],[-50,-70,-36,-51],[25,-93,50,-79],[12,-40,30,-36],[-51,-34,-46,-25],[-51,-6,-45,3]];
function inPlot(x,z){return plots.some(([l,t,r,b])=>l<x&&r>x&&t<z&&b>z)}
const linen=document.createElement('canvas');
linen.width=globalThis.innerWidth<960?1792:2432;
linen.height=Math.round(linen.width*345/207);
const pen=linen.getContext('2d'), span=204.8, texScale=linen.width/span;
// Extend north without moving the original bridge grid by even a fraction
// of a cell. The southern edge remains at +74.4 metres.
const landDepth35=span*345/207;
pen.setTransform(texScale,0,0,linen.height/landDepth35,linen.width/2,linen.height*(1-74.4/landDepth35));
function spot(x,z,w,d,col,rotate=0){
 pen.fillStyle=col;pen.beginPath();pen.ellipse(x,z,w,d,rotate,0,TAU);pen.fill()
}
function contact(x,z,w,d){
 spot(x,z,w,d,'#613d2133');spot(x,z,w*1.23,d*1.23,'#8354131f')
}
function drawFields(){
 pen.fillStyle='#97b633';pen.fillRect(-104,-268,210,346);
 for(let i=0;i<6700;i++){
  spot(rr(-87,86),rr(-117,62),rr(.4,4),rr(.15,1.43),one(['#accc3066','#77ad3d52','#cddd4349','#6ba94327']),rr(-.3,.3))
 }
 for(const [l,t,r,b] of plots){
   pen.fillStyle='#ffbf2e';pen.fillRect(l,t,r-l,b-t);
   for(let i=0;i<(r-l)*(b-t)*.5;i++)spot(rr(l,r),rr(t,b),rr(.23,1.45),rr(.08,.48),one(['#d990225c','#ffd34484']));
 }
 for(let x=-80;x<=80;x+=.15)spot(x,river(x),1,5.4+rr(-.35,.37),'#c6bc64');
 pen.lineJoin=pen.lineCap='round';
 function stroke(pts,width,color){
    pen.strokeStyle=color;pen.lineWidth=width;pen.beginPath();for(const p of pts)pen.lineTo(p.x,p.z);pen.stroke()
 }
 for(const {width,pts} of paths)stroke(pts,width+.55,'#c8ba4f');
 for(const {width,pts} of paths){
   stroke(pts,width,'#eaa462');
   for(let j=1;j<pts.length;j++){
    const p=pts[j],q=pts[j-1],theta=Math.atan2(p.z-q.z,p.x-q.x);
    for(let i=0;i<width*2.55;i++){
     const k=rr(-.53,.53)*width,xx=p.x-k*sin(theta),zz=p.z+k*cos(theta);
     pen.save();pen.translate(xx,zz);pen.rotate(theta+rr(-.63,.63));
     pen.fillStyle=one(Math.abs(k/width)>.45?['#d6923d85','#fac359ab','#c3913680']:['#f8c57780','#e68c4254','#ffbd7677','#d7823c39','#fcd5936e']);
     pen.fillRect(-.19,-.13,rr(.16,.86),rr(.09,.38));pen.restore()
    }
   }
 }
 for(const [x,z,w,d] of [[10,-68,11,8],[13,3,6,5],[-26,-20,5,4],[33,-8,5,4]])spot(x,z,w,d,'#daa661b0');
 for(let i=0;i<33500;i++){
  const x=rr(-68,68),z=rr(-105,43);
  pen.fillStyle=one(['#ffea9d26','#684c0d13','#ffff8f2c']);pen.fillRect(x,z,rr(.07,.46),rr(.06,.15))
 }
}
function terrain(){
 const tex=new T.CanvasTexture(linen);tex.anisotropy=2;
 const g=new T.PlaneGeometry(span,landDepth35,207,345);g.rotateX(-PI/2);g.translate(0,0,74.4-landDepth35/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,land(p.getX(i),p.getZ(i)));
 g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map:tex,emissive:0x100903}));
 m.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('getShadowMask()', '(.24+.76*getShadowMask())');
 };
 m.receiveShadow=true;scene.add(m)
}

// Camp coordinates are metres from the centre of the old farmyard.
function buildStockade32(){
 const {x:X,y:Y,z:Z}=YARD32;
 const yard=group(stage,X,Y,Z),shell=group(world,X,Y,Z),props=group(scene,X,Y,Z);
 const oak=0x92542f,beam=0x704128,honey=0xc9884c,cream=0xffe7af,slate=0x475263,
       sage=0x568170,teal=0x327474,red=0xc94f37,brass=0xe9b15d;
 function place(g,geo,c,x,y,z,ink){
  const m=env.mesh(g,geo,c,ink);
  m.position.set(x,y,z);return m
 }
 const box=(g,x,y,z,w,h,d,c,ink=.012)=>place(g,new T.BoxGeometry(w,h,d),c,x,y,z,ink);
 const drum=(g,x,y,z,r,h,c,rt=r,n=12)=>place(g,new T.CylinderGeometry(rt,r,h,n),c,x,y,z,.011);
 const hoop=(g,x,y,z,r,d,c)=>place(g,new T.TorusGeometry(r,d,5,14),c,x,y,z,.007);
 // Reuse one radial mask for lantern halos and the warm falloff on timber.
 const mask=document.createElement('canvas');mask.width=mask.height=64;
 const ctx=mask.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [r,a] of [[0,1],[.23,.53],[.57,.13],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const warm={map:new T.CanvasTexture(mask),color:0xff9d40,transparent:true,depthWrite:false,blending:T.AdditiveBlending};
 const halo=new T.SpriteMaterial(warm),spill=new T.MeshBasicMaterial(warm);
 const flame=new T.MeshBasicMaterial({color:0xffe496}),wick=new T.CylinderGeometry(.18,.18,.38,8);
 const block=(x,z,w,d,h,cam=true)=>barrier(X+x,Z+z,w,d,0,Y-.25,Y+h,0,cam);
 // Only permanent solid walls go into the world's bullet raycast. Loose
 // planks, collected items and cutaway roofs must leave no phantom hits.
 function baked(g,parent=props){
  const piece=group(parent);batch(g,piece);
  for(const lamp of g.userData.lights||[])piece.add(lamp);
  return piece
 }
 function lantern(g,x,y,z){
  const f=group(g,x,y,z);
  // Batched solids darken with the sky. Keep the lamp's glass bright.
  const light=new T.Group(),aura=new T.Sprite(halo);
  light.add(new T.Mesh(wick,flame));light.add(aura);aura.scale.set(2,2,1);
  f.getWorldPosition(light.position);
  let root=g;while(root.parent&&root!==yard)root=root.parent;
  if(root===yard){light.position.sub(yard.position);props.add(light)}
  else (root.userData.lights??=[]).push(light);
  for(const s of [-1,1]){
   drum(f,0,s*.22,0,.23,.08,slate,s>0?.15:.23,8);
   box(f,s*.16,0,.04,.03,.37,.035,beam,.003)
  }
  hoop(f,0,.33,0,.09,.025,slate)
 }
 // Worn patrol paths, straw and wheel ruts, painted directly into the
 // terrain atlas without advancing the random stream used by the village.
 pen.save();pen.translate(X,Z);pen.lineCap='round';pen.lineJoin='round';
 const trails=[
  [[-12,-3],[0,-3],[4,-2],[9,0],[12,2],[12,8],[15,9.5],[22,9.5]],
  [[-2,7.5],[2,7.5],[3,12],[9,12],[13,10]],
  [[3,12],[2,-4],[6,-11],[11,-11],[15,-13]],
  [[-12,-3],[-12,-10],[-10,-15],[1,-16],[7,-14]]
 ];
 for(const path of trails){
  pen.beginPath();for(const [x,z] of path)pen.lineTo(x,z);
  for(const [w,c] of [[4.9,'#d5b24c60'],[3.6,'#eabc6baf'],[2.7,'#eab069c2']]){
   pen.strokeStyle=c;pen.lineWidth=w;pen.stroke()
  }
 }
 for(let i=0;i<380;i++){
  const x=16.6*sin(i*79.3),z=21.8*cos(i*53.4);
  spot(x,z,.04+.13*sq(sin(i)),.04,i%3?'#81402724':'#fff2af50',i)
 }
 for(const a of [[-8,9,8,8],[10.8,-10.4,5.2,6],[14,4,2,2],[-3,-2,.56,.55]])contact(...a);
 pen.restore();

 // Timber palisade. East: one proper gate and a broken, grass-lined gap.
 function fence(x,z,len,yaw=0){
  const g=group(yard,x,0,z);g.rotation.y=yaw;
  block(x,z,yaw?.38:len,yaw?len:.38,3.15);
  const n=Math.ceil(len/.62),step=len/n;
  for(let i=0;i<n;i++){
   const h=3.3+.1*sin(9*i)+.06*cos(i);
   box(g,-len/2+step*(i+.5),h*.5-.08,0,step-.014,h+.16,.26,
    [0xab7041,0xbb8351,0xb67c46,0xa46941,0xcb9159][i%5],.008)
  }
  for(const y of [.64,2.63])box(g,0,y,0,len,.22,.39,oak);
  const count=Math.ceil(len/4.3);
  for(let i=0;i<=count;i++){
   const at=(len-.48)*(i/count-.5);
   box(g,at,1.74,0,.46,3.68,.53,oak);
   box(g,at,3.54,0,.52,.16,.59,honey);
   box(g,at,3.19,0,.48,.12,.55,slate,.006)
  }
 }
 fence(0,-22.5,35);fence(0,22.5,35);fence(-17.5,0,45,PI/2);
 for(const [a,b] of [[-22.5,-20],[-16,7],[12,22.5]])fence(17.5,(a+b)/2,b-a,PI/2);
 for(const s of [-1,1]){
  box(yard,17.5,.66,-18+s*1.74,.24,1.7,.47,honey).rotation.x=-s*.36;
  box(yard,17.5,1.21,-18+s*1.64,.28,.13,.49,cream).rotation.x=-s*.36;
  const g=group(yard,17.5,0,9.5+2.79*s);
  box(g,0,2.25,0,.56,4.53,.56,beam);
  for(let i=0;i<6;i++)box(g,0,1.32+i*.36,0,.58,.35,.58,i%2?cream:red,.005);
  box(g,0,4.49,0,.77,.17,.77,honey);
  lantern(g,0,4.84,0)
 }
 function flag(x,z){
  drum(yard,x,3.2,z,.078,6.4,slate);
  drum(yard,x,6.46,z,.13,.2,brass,.04);
  for(let i=0;i<5;i++){
   const v=.12*sin(i*1.55);
   box(yard,x-.18-i*.36,5.53+i*.039,z+v,.37,1.12,.056,teal,.007).rotation.y=.43*cos(i*1.55);
   box(yard,x-.18-i*.36,5.53+i*.039,z+v,.375,.23,.068,cream,0).rotation.y=.43*cos(i*1.55)
  }
 }
 flag(17.5,6.72);flag(-17.5,-22.5);
 // Separate gables and roof sheets keep the camera clear when indoors.
 function roof(cx,cz,w,d,y,rise,canvas){
  const g=new T.Group(),half=d/2,angle=Math.atan2(rise,half),run=Math.hypot(half,rise);
  const tile=[0xc75639,0xda6a44,0xce5436,0xd8603a,0xc95131];
  const count=canvas?6:14,rows=canvas?1:7;
  for(const s of [-1,1]){
   const slope=group(g,cx,y+rise/2,cz+s*d/4);slope.rotation.x=s*angle;
   box(slope,0,-.12,0,w,.23,run,canvas?sage:beam,.024);
   for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
    const col=canvas?(i%2?0x87a77a:0x9ab987):tile[(i+3*j)%5];
    box(slope,w*((i+.5)/count-.5),.035,run*((j+.5)/rows-.5),w/count-.008,.108,run/rows-.01,col,.006)
   }
   box(g,cx,y-.14,cz+s*half,w+.08,.34,.2,canvas?cream:oak);
   if(!canvas){
    const face=new T.Shape();
    face.moveTo(-half,0);face.lineTo(0,rise);face.lineTo(half,0);face.closePath();
    const end=place(g,new T.ExtrudeGeometry(face,{depth:.14,bevelEnabled:false}),cream,cx+s*(w/2-.8),y,cz,.01);
    end.rotation.y=PI/2;
    for(const v of [-1,1])box(slope,s*(w/2-.57),-.18,0,.22,.4,run,oak)
   }
  }
  box(g,cx,y+rise,cz,w+.15,.24,.4,canvas?teal:0xe8754b,.02);
  return baked(g)
 }
 const barnTop=roof(-8,9,13.6,13.65,5.44,2.82,false);
 const wallsStart=blocks.length;
 block(-8,3,12.4,.4,5.64);block(-8,15,12.4,.4,5.64);
 block(-14,9,.4,12,5.64);block(-2,9,.4,12,5.64);
 for(const wall of blocks.slice(wallsStart))wall.barn32=true;
 for(let i=0;i<24;i++){
  box(yard,-13.75+.5*i,-.05,9,.493,.13,12,[0xc18a57,0xcc925d,0xba8050,0xd19a63][i%4],.005);
  if(i%3===0)for(const z of [4,14])drum(yard,-13.74+.5*i,.019,z,.035,.008,oak)
 }
 function wall(x,z,angle,kind){
  const root=new T.Group(),g=group(root,x,0,z);g.rotation.y=angle;
  function board(u,y,w,h,col){
   box(g,u,y,0,w,h,.31,col,.01)
  }
  for(let i=0;i<24;i++){
   const u=-5.75+.5*i,c=[0xb26d40,0xbd7649,0xc47c4d,0xb87140][i%4];
   if(kind==='window'&&Math.abs(u+1)<2)board(u,.51,.49,1.02,c);
   else if(kind!=='boards'||Math.abs(u+1.5)>1.5)board(u,2.34,.49,4.68,c)
  }
  box(g,0,5.18,0,12,1.03,.32,cream);
  for(const h of [.22,4.66,5.56])box(g,0,h,0,12.04,.3,.47,beam,.016);
  const posts=kind==='window'?[-5.9,-3,1,5.9]:kind==='boards'?[-5.9,-3,0,5.9]:[-5.9,0,5.9];
  for(const u of posts){
   box(g,u,2.81,0,.32,5.62,.52,oak);
   for(const h of [.65,4.16])box(g,u,h,0,.34,.17,.55,slate,.006)
  }
  if(kind==='window'){
   box(g,-1,1,0,4.48,.21,.83,honey,.018);
   box(g,-1,4.61,0,4.56,.31,.66,honey);
   for(const s of [-1,1]){
    const a=-1+s*3.12;
    for(let i=-1;i<=1;i++)box(g,a+i*.55,2.78,.23,.536,3.32,.12,i===0?0x42887d:teal);
    for(const h of [1.46,4.03]){
     box(g,a,h,.34,1.72,.21,.12,sage);
     box(g,a-.65*s,h,.43,.64,.16,.07,slate);
     drum(g,a-.44*s,h,.48,.046,.04,brass).rotation.x=PI/2
    }
   }
   box(g,3.78,3.66,.24,.14,1.28,.17,beam);
   box(g,3.78,4.12,.54,.16,.14,.84,beam);
   lantern(g,3.78,3.7,.79);
   hoop(g,4.59,2.83,.4,.42,.085,0xe2ae66);
   hoop(g,4.63,2.78,.49,.35,.078,0xf4c980);
   box(g,4.52,3.25,.34,.12,.1,.5,slate)
  }else{
   const a=kind==='boards'?3:0;
   for(const s of [-1,1]){
    if(kind==='boards'&&s<0)continue;
    box(g,a+s*(kind==='boards'?0:2.96),2.48,.204,6.7,.26,.12,honey).rotation.z=s*.58
   }
   if(kind!=='boards'){
    box(g,0,2.58,.46,1.2,.17,.66,beam);
    lantern(g,0,2.91,.51)
   }
  }
  return baked(root,shell)
 }
 const north=wall(-8,3,0,'window'),east=wall(-2,9,-PI/2,'boards'),
       south=wall(-8,15,PI,''),west=wall(-14,9,PI/2,'');
 const latch=new T.Group(),boards=new T.Group();
 box(latch,-9,1.74,3.24,4.58,.26,.17,honey);
 for(const x of [-10.97,-7.03])box(latch,x,1.73,3.33,.28,.42,.15,slate);
 hoop(latch,-7.04,1.57,3.4,.17,.047,slate);
 box(latch,-7.04,1.37,3.43,.37,.34,.16,brass);
 box(latch,-7.04,1.38,3.53,.055,.15,.03,beam,0);
 const bolt=baked(latch);
 for(let i=0;i<5;i++){
  box(boards,-2-.036*sin(i*2),2.47,6.4+i*.549,.17,4.33,.51,i%2?0xe0a264:0xd89754).rotation.x=.016*sin(i*3.55)
 }
 for(const s of [-1,1]){
  box(boards,-2.18,2.25+s*.83,7.5,.13,.2,3.24,oak).rotation.x=s*.25;
  box(boards,-2.28,2.25+s*.83,7.5,.08,.216,.54,cream).rotation.x=s*.25
 }
 const loose=baked(boards);
 // Light through the barred window, with the crossbar's shadow removed
 // when the latch has been opened. These decals are never projectile targets.
 function patch(x,z,w,d,mat){
  const p=new T.Mesh(new T.PlaneGeometry(w,d),mat);
  p.position.set(x,.029,z);p.rotation.x=-PI/2;props.add(p);return p
 }
 const sunlit=new T.MeshBasicMaterial({color:0xffde88,depthWrite:false,blending:T.AdditiveBlending,transparent:true});
 const band=patch(-8.56,5.32,3.63,.3,sunlit);
 for(const [x,z,d] of [[-8.76,4.58,1.18],[-8.09,7.11,3.28]]){
  patch(x,z,3.63,d,sunlit).rotation.z=.25
 }
 band.rotation.z=.25;
 for(const [x,z] of [[-4.25,4.35],[-13.1,9],[-8,14.18]])patch(x,z,6.38,6.38,spill);
 // Straw bedding and old tools.
 for(const [x,z] of [[-13.04,5.1],[-6.9,14.23],[-3.25,4.07]]){
  box(yard,x,.2,z,1.42,.36,1.05,0xe4ae4c);
  box(yard,x,.43,z,1.2,.15,.91,sage);
  box(yard,x-.43,.57,z,.35,.15,.8,cream);
  block(x,z,1.42,1.05,.55,false);
  for(let i=0;i<15;i++)box(yard,x+sin(i*2.6),.028,z+.82*cos(i*1.65),.3,.012,.037,0xf4d074,0).rotation.y=i
 }
 function crate(x,y,z,w,h,d,color){
  box(yard,x,y+h/2,z,w,h,d,color);
  for(const a of [-1,1]){
   box(yard,x+a*w*.35,y+h*.5,z,.13,h+.06,d+.08,beam);
   box(yard,x,y+h*(.5+a*.44),z,w+.08,.105,d+.04,honey)
  }
  for(let i=-1;i<=1;i++)box(yard,x+i*.145,y+h*.5,z,.078,h*.28,d+.03,cream,0)
 }
 for(const x of [-4,-12]){
  crate(x,0,12,1.55,.81,1.22,oak);
  block(x,12,1.58,1.28,.82,false)
 }
 const iron=new T.Group(),bread=new T.Group();
 box(iron,-4,.92,12,.92,.09,.19,slate).rotation.y=.61;
 box(iron,-4,.968,12,.84,.035,.112,0xbfc7be).rotation.y=.61;
 hoop(iron,-4.45,.953,11.77,.172,.069,0x819094).rotation.x=PI/2;
 for(const x of [-4.4,-3.85])drum(iron,x,.97,12.3,.052,.285,slate).rotation.x=1.71;
 drum(bread,-12.36,1.17,12.07,.215,.65,teal,.23);
 drum(bread,-12.36,1.52,12.07,.23,.1,cream,.112);
 drum(bread,-12.36,1.625,12.07,.095,.12,oak);
 for(const y of [.94,1.43])drum(bread,-12.36,y,12.07,.239,.052,brass);
 place(bread,new T.SphereGeometry(.3,12,8),0xf0a042,-11.74,1,12,.014).scale.set(.79,.69,1.27);
 for(let i=-1;i<=1;i++)box(bread,-11.74,1.201-.025*Math.abs(i),12+.16*i,.21,.018,.048,cream,0).rotation.y=.42;
 const scrap=baked(iron),ration=baked(bread);

 // A low stave barrel with three loose tin cans.
 drum(yard,-3,.45,-2,.38,.9,oak,.411);
 for(const y of [.14,.73,.89])drum(yard,-3,y,-2,.421,.064,slate);
 for(const [x,z,c] of [[-.18,-.13,teal],[.16,-.09,red],[0,.17,brass]]){
  drum(yard,-3+x,1.08,-2+z,.126,.33,0xb9c7c6);
  drum(yard,-3+x,1.077,-2+z,.132,.17,c);
  drum(yard,-3+x,1.25,-2+z,.104,.012,slate)
 }
 barrier(X-3,Z-2,0,0,0,Y-.2,Y+1.26,.41);
 // Tall hiding places leave a continuous patrol lane around the crates.
 for(const [x,z,w,d] of [[-7,-7,3.8,2.6],[0,-11,3.4,3],[11,-17,4,2]]){
  contact(x+X,z+Z,w*.7,d*.74);
  block(x,z,w,d,2.5);
  for(let i=0;i<2;i++)for(const side of [-1,1]){
   const g=group(yard,x+side*(w*.25-i*.08),.63+i*1.25,z);
   const width=w*.5-.03-i*.15,depth=d-i*.19;
   box(g,0,0,0,width,1.24,depth,side===1?0xf7be49:0xedaf42,.017);
   for(const s of [-1,1]){
    box(g,s*width*.32,0,0,.067,1.29,depth+.045,0xb37b36,.006);
    for(let k=0;k<6;k++)box(g,.14*sin(4*k),.06+.155*k-.55,s*(.012+depth*.5),.56,.036,.017,0xf9d76e,0).rotation.z=.11*cos(k)
   }
  }
  for(let i=0;i<24;i++)box(yard,x+sin(i*3.86)*(w*.51+.13),.02,z+cos(i*2.13)*(d*.6+.34),.38,.023,.062,0xf9d76e,0).rotation.y=i
 }
 for(const z of [4.25,5.75])for(const x of [5.25,6.75]){
  crate(x,0,z,1.42,1.1,1.4,x<6?0xb37a42:0x8e8b4c);
  crate(x,1.16,z,1.42,1.06,1.4,z<5?0x8e8b4c:0xb37a42)
 }
 // Timber packing boards close the narrow sight tunnels between crates
 // and support the top tier. They stay inside the original walk footprint.
 box(yard,6,1.11,5,.10,2.22,2.99,beam,.006);
 box(yard,6,1.11,5,2.99,2.22,.12,beam,.006);
 box(yard,6,1.13,5,2.94,.066,2.94,oak,.005);
 block(6,5,3,3,2.25);contact(X+6,Z+5,2.1,2.1);
 // Requisitioned farm shelter and striped checkpoint.
 const canopy=roof(11,-10.5,8.74,9.78,4.18,1.28,true);
 for(const x of [7,15])for(const z of [-15,-6]){
  box(yard,x,2.14,z,.29,4.4,.29,oak);
  box(yard,x,.36,z,.34,.72,.34,beam);
  box(yard,x,3.93,z,.34,.17,.34,slate);
  block(x,z,.32,.32,4.35)
 }
 for(const z of [-6,-15])box(yard,11,4.08,z,8.42,.28,.3,oak);
 box(yard,15,1.88,-10.5,.16,3.76,9,sage);
 box(yard,14.88,2.79,-10.5,.14,.49,9,cream);
 block(15,-10.5,.24,9,3.76);
 lantern(yard,7.37,3.39,-6);
 const booth=group(yard,14,0,4);
 block(14,4,2.6,3,3.95);
 box(booth,0,.84,0,2.6,1.7,3,sage);
 box(booth,0,1.62,0,2.71,.2,3.09,cream);
 box(booth,1.2,2.53,0,.18,1.9,3,sage);
 for(const s of [-1,1]){
  for(const t of [-1,1])box(booth,1.18*s,2.5,1.38*t,.19,1.91,.19,oak);
  box(booth,0,1.16,s*1.512,2.53,.3,.038,cream,.003);
  box(booth,0,3.94,s*.94,3.29,.18,2.22,teal,.025).rotation.x=.45*s;
  box(booth,0,3.38,s*1.92,3.34,.25,.16,cream)
 }
 lantern(booth,-1.57,2.99,.92);
 drum(booth,-1.36,.93,0,.47,.1,cream).rotation.z=PI/2;
 drum(booth,-1.43,.93,0,.4,.065,red).rotation.z=PI/2;
 box(booth,-1.48,.93,0,.044,.15,.57,cream,.002);
 // Keep the wall opposite the camera intact while the player is in
 // custody, even if the camera passes through the back of the building.
 moving.push((t,dt,eye=camera)=>{
  const s=life.field31?.captive,x=player.x-X,z=player.z-Z;
  const cx=eye.position.x-X,cz=eye.position.z-Z;
  const inside=eye===camera&&(s?.phase==='barn'||(x>-14&&x< -2&&z>3&&z<15));
  const daylight=sm(-.15,.32,sin((hourOfDay()-6)*PI/12));
  halo.opacity=(.57-.44*daylight)*(1+.07*sin(t*6.2));
  spill.opacity=.04+.27*(1-daylight);sunlit.opacity=.18*daylight;
  // The follow camera may back into the barn just after crossing a wall.
  // Remove only intervening panels. Bullet and guard checks still use the walls.
  const through=eye===camera&&cutBarn32()&&cx>-15&&cx< -1&&cz>2&&cz<16;
  const opening=work32&&work32.t>=work32.s.seconds-.73?work32.s.id:s?.exit;
  band.visible=opening==='window';
  barnTop.visible=!(inside||through);
  north.visible=inside?cz>3.47:!through||z>3;
  south.visible=inside?cz<14.53:!through||z<15;
  east.visible=inside?cx< -2.46:!through||x< -2;
  west.visible=inside?cx> -13.54:!through||x> -14;
  bolt.visible=north.visible&&opening!=='window';
  loose.visible=east.visible&&opening!=='boards';
  scrap.visible=!s?.scrap;ration.visible=!s?.ration;
  canopy.visible=eye!==camera||x<6.25||x>15.74||z< -15.75||z> -5.25
 })
}

const flora=createFlora(env),buildings=createBuilders(env),props=createMillProps(env);
const timber=0xb86b34,stones=[0xf3d8ae,0xeccda8,0xffdfb9,0xd2b491,0xe6c297];
function fieldBox(x,y,z,w,h,d,color,ink=.025,yaw=0){
 const m=env.mesh(stage,new T.BoxGeometry(w,h,d),color,ink);
 m.position.set(x,y,z);m.rotation.y=yaw;return m
}
function pebble(x,y,z,s,c){
 const g=new T.IcosahedronGeometry(1,0);g.scale(s,s*.51,s*.79);
 const m=env.mesh(stage,g,c,s>.22?.018:0);m.position.set(x,y,z);m.rotation.y=rr(0,PI);return m
}
function stoneBlock(x,y,z,w,h,d,yaw){
 const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal;
 const r=Math.min(.145,h*.28),hi=V(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate();
 for(let i=0;i<p.count;i++){
  const u=V().fromBufferAttribute(p,i),a=u.clone().clamp(lo,hi),norm=u.sub(a).normalize();
  a.addScaledVector(norm,r);p.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i,norm.x,norm.y,norm.z)
 }
 const m=env.mesh(stage,g,one(stones),.031);m.position.set(x,y,z);m.rotation.y=yaw;
}
function wall(ax,az,bx,bz,layers=3){
 const len=Math.hypot(bx-ax,bz-az),yaw=-Math.atan2(bz-az,bx-ax);
 for(let j=0;j<layers;j++){
  for(let u=0;u<len-.025;){
   let w=Math.min(len-u,(u===0&&j%2?.72:rr(1.23,1.89)));
   if(len-u-w<.63)w=len-u;
   const t=(u+w*.5)/len,x=mix(ax,bx,t),z=mix(az,bz,t);
   stoneBlock(x,land(x,z)+j*.52+.24,z,w,.55+(j===0?.14:0),.86+rr(-.036,.037),yaw);
   if(!j)contact(x,z,.69,.69);u+=w
  }
 }
 solid((ax+bx)/2,(az+bz)/2,len,.88,yaw,layers*.57);
}
function fence(ax,az,bx,bz,broken=-1){
 const len=Math.hypot(bx-ax,bz-az),n=Math.round(len/3.24),d=len/n, yaw=-Math.atan2(bz-az,bx-ax);
 for(let j=0;j<=n;j++){
  const t=j/n,x=mix(ax,bx,t),z=mix(az,bz,t),y=land(x,z);
  const post=fieldBox(x,y+.75,z,.262,1.82,.262,timber,.027,yaw);post.rotation.z=rr(-.027,.027);
  fieldBox(x,y+1.66,z,.242,.07,.242,0xe29a54,.01,yaw);contact(x,z,.27,.24);
  disc(x,z,.18,1.68);
  if(j===n)continue;
  const dx=(bx-ax)/n,dz=(bz-az)/n,dy=land(x+dx,z+dz)-y;
  if(j!==broken)solid(x+dx*.5,z+dz*.5,d,.145,yaw,1.38);
  for(let k=0;k<2;k++){
   const part=j===broken?(k?.30:.34):1;
   const off=j===broken&&k?1-part*.5:part*.5;
   const r=fieldBox(x+dx*off,y+dy*off+.54+k*.73-(j===broken?.16:0),z+dz*off,d*part,.192,.133,k?0xcb7839:timber,.018,yaw);
   r.rotation.order='YXZ';r.rotation.z=dy/d+(j===broken?(k?.55:-.55):0)
  }
 }
}
function addTree(x,z,s,kind='oak'){
 flora.tree(x,z,s,kind);if(kind==='apple')orchardSites.push({x,z});
 const r={apple:.36,oak:.48,poplar:.28,pine:.35}[kind]*s;
 disc(x,z,r+.07,8*s);contact(x,z,r*2.5,r*2.3);
 if(s>.7)flora.flowers(x+.56,z+.25,.84,rand()<.6?0:1)
}
function house(x,z,a,s,v){
 // Lots vary in width, but a helmet and ears have to fit every doorway.
 // Keep the street, collision footprint and saved door coordinates unchanged.
 const sy=1.24+.24*(s-.84),paneScale=Math.min(1.12,1.21*s);
 const farm={x,z,a,s,v,sy,paneScale};
 farmSites.push(farm);buildings.house(farm);
 solid(x,z,10.2*s,7.6*s,a,6.1*sy+2.2*s);
 for(const k of [-4.38,4.38]){const px=x+k*s*cos(a)+4.13*s*sin(a),pz=z+4.13*s*cos(a)-k*s*sin(a);
  flora.bush(px,pz,.64*s);flora.flowers(px+.4,pz+.61,s,v%3)}
}
function construct(){
 // Two bridges cross the same flowing brook. Side rails stop the character.
 for(const b of bridges){
  const {x,z,w,level,grade}=b;
  // Shear the planks and longitudinal beams by the same slope. Posts
  // remain vertical and reach the river bed even under the higher bridge.
  const incline=m=>{
   const p=m.geometry.attributes.position;
   for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+grade*p.getZ(j));
   m.geometry.computeVertexNormals();
   return m
  };
  for(let i=-19;i<=19;i++){
   const tz=z+i*plankDepth;
   const plank=fieldBox(x,deckAt(b,tz)-.145,tz,2*w+.085,.29,plankDepth,one([0xc67d43,0xcd894c,0xdb9758]),.009);
   incline(plank).userData.plank=true
  }
  for(const s of [-1,1]){
   const px=x+w*s;
   incline(fieldBox(px,level-.608,z,.36,.8,16.4,0x855031));
   for(let j=-3;j<=3;j++){
    const tz=z+j*2.56,top=deckAt(b,tz)+1.177;
    fieldBox(px,(top-1.85)*.5,tz,.36,top+1.85,.34,0x995d30);
    fieldBox(px,top+.013,tz,.409,.094,.395,0xe3ac67);
   }
   incline(fieldBox(px,level+1.005,z,.223,.224,15.55,timber));
   incline(fieldBox(px,level+.415,z,.15,.15,15.55,timber));
   barrier(px,z,.41,15.76,0,-3,level+1.24,0,true,grade)
  }
 }
 props.mill(-23,-29,.43,.796);disc(-23,-29,3.02,11.8);
 buildings.church(10,-88,.04,1);solid(10,-88,9.18,15.45,.04,19);
 for(const cfg of [[15,-5,-.91,.87,0],[25.8,-4.9,-.11,.69,1],[37.2,-4,-2.78,.71,2],[1,-72,.49,.82,1],[-10,-74,.4,.83,0],[20,-66,-.73,.88,2],[30,-71,-.32,.83,0],[29,-87,-.58,1.04,1],[-5,-91,.53,.9,2],[-22,-90,-.45,.83,0],[-37,-65,1.55,.88,1],[-40,20,1.89,.84,0],[39,27,-1.58,.92,2]])house(...cfg);
 for(const [x,z,s] of [[12.1,-63.4,.96],[16,8.5,.68],[-17,-77,.7]]){
   props.well(x,z,.19,s);disc(x,z,1.64*s,4.63*s);
 }
 for(const [x,z,a,s] of [[-15.4,-19,-.88,.76],[21,8,-.95,.84],[-1,-60,.53,.68],[-32,27,.77,.93]]){
  props.cart(x,z,a,s);solid(x,z,3.42*s,4.76*s,a,3.6*s)
 }
 wall(4.65,11.5,4.78,7.5,3);wall(4.91,3.66,4.95,2.6,3);wall(4.25,15.35,4.32,12.69,2);wall(4.95,2.6,6.3,-.1,2);
 wall(8.65,11.47,18,11.47,2);wall(4.17,19.8,4.39,28.2,2);
 wall(-6,-84,1,-84,2);wall(19,-76.6,24.6,-76.6,2);
 fence(-4.03,24,-4.03,-8,3);fence(-4.03,-8,-33,-8);fence(-24,24,-4.03,24);
 fence(-36,-9,-36,8,1);fence(10,11.1,9.9,33.1,3);fence(26.5,-11,26.5,-8);
 fence(-4,-62,-17,-68);fence(-38,-57,-48,-57);
 for(const a of [[-6.6,-18.3,1.05,'poplar'],[-3.6,-20,.86,'poplar'],[10.8,8.5,1.22],[21.55,-10.1,1.05],[26,6,.72],[-39,-24,1.08],[0,-37,.81],[17,-37,.84],[-14,-54,1.1],[-6,-55,.87,'poplar'],[35,-69,1.28],[3,-88,1.04,'poplar'],[21,-83.3,.96,'poplar'],[-13,31,1.14],[-7,29,.9,'apple'],[7.7,25.8,1.06],[33,9,1.13],[-46,-42,.89],[36,-39,.86],[-33,-29,.85,'apple']])addTree(...a);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=22.5+i*5.35,z=-12.59-j*5.27;
  if(pathDist(x,z)>.86)addTree(x,z,rr(.79,1.07),'apple')
 }
 for(let i=0;i<105;i++){
  const x=rr(-62,62),z=rr(-103,44);
  if(atStockade32(x,z,3)|| (x>-34&&x<26&&z>-75&&z<25)||inPlot(x,z)||pathDist(x,z)<2||Math.abs(z-river(x))<6||x>19&&x<43&&z>-32&&z<-7)continue;
  if(blocks.some(b=>Math.hypot(b.x-x,b.z-z)<b.w+b.d+b.r+2))continue;
  addTree(x,z,rr(.69,1.21),one(['oak','oak','poplar','pine']));
 }
 for(let i=0;i<120;i++){
  const x=rr(-60,60),z=rr(-100,42);
  if(atStockade32(x,z,2)||inPlot(x,z)||pathDist(x,z)<1||Math.abs(z-river(x))<6||(x<9&&x>-4&&z>-18&&z<24))continue;
  flora.bush(x,z,rr(.51,1.31));
 }
 for(const a of [[-22,-21,.85],[-21,-22,1.2],[-32,-22,1.45],[7.3,12.2,.92],[8.9,12.5,1.15],[5.8,1.55,.9],[4.83,10.75,.79],[11.5,6,.69],[-4.9,-16,.98],[-8,27,1.1]])flora.bush(...a);
 for(let i=0;i<132;i++){
  const a=TAU*i/132,x=68*Math.cos(a),z=-30+79*Math.sin(a);
  if(Math.abs(z-river(x))>6&&!atStockade32(x,z,4)){
    const s=rr(.8,1.38),h=land(x,z),r=rr(1.8,3.6);
    const height=rr(3.4,5.2)*s,color=one([0x5f9936,0x71a345,0x829e29,0x608a3b]);
    // Continue the formerly closed northern tree ring along the new flanks.
    if(z< -74&&Math.abs(x)<64)continue;
    fieldBox(x,h+1.7,z,.65,5,.65,0x965b30,0);
    const g=new T.SphereGeometry(1,7,5).scale(r,height,r);
    env.mesh(stage,g,color,0).position.set(x,h+5.64*s,z)
   }
 }
 for(const {width,pts} of paths){
  for(let i=0;i<pts.length;i+=4){
   const p=pts[i],dx=p.x-pts[i+1]?.x||0,dz=p.z-pts[i+1]?.z||0;
   if(Math.abs(p.z-river(p.x))<8)continue;
   let a=Math.atan2(dz,dx)+PI/2;
   for(const k of [-1,1]){
    const d=(width*.5+rr(.15,1.95))*k,x=p.x+d*cos(a),z=p.z+d*sin(a);
    if(rand()<.39&&!inPlot(x,z)&&pathDist(x,z)>.29)flora.flowers(x,z,rr(.65,1.17),one([0,0,1,2]));
    if(rand()<.68){
     const l=k*rr(.27,.57)*width,px=p.x+cos(a)*l,pz=p.z+sin(a)*l,s=rr(.056,.209);
     pebble(px,land(px,pz),pz,s,one(stones));contact(px,pz,s,s*.82)
    }
   }
  }
 }
 for(let i=0;i<190;i++){
  const x=rr(-71,71),z=river(x)+one([-1,1])*rr(3.1,5.42);
  if(!ford(x))pebble(x,land(x,z),z,rr(.2,.96),one(stones))
 }
 for(let i=0;i<140;i++){
  const x=rr(-71,71),z=river(x)+one([-1,1])*rr(5.24,7.71);
  if(!ford(x)&&i%2)flora.flowers(x,z,rr(.73,1.2),i%3)
 }
 buildStockade32();
}

// The three passages share a continuous terrain and a single defence line.
// All range checks use metres and agree with the drawn openings in the fence.
const routeNorth35=x=>x< -19?'west':x>18?'drain':'road';
const inDrain35=(x,z)=>Math.abs(x-37)<1.7&&Math.abs(z+150)<12.8;
const underArch35=(x,z)=>Math.abs(x-37)<2.25&&Math.abs(z+150)<3.6;
let drainTip35=false;
function holdDrain35(){
 const {x,z}=player;
 const close=Math.abs(x-37)<2.85&&Math.abs(z+150)<8;
 if(!close){drainTip35=false;return}
 if(underArch35(x,z)){
  if(!params.crouch){params.crouch=true;updateToggles()}
 }else if(!params.crouch&&!drainTip35&&!locked()){
  drainTip35=true;say('低矮涵洞 · '+(innerWidth>850?'按 C':'点「蹲」')+' 蹲下通过。水会打湿衣服。',3.5)
 }
}
// A clock-driven beam allows observations of the sweep to remain useful after a save.
function sweepNorth35(t){
 const a=sin(t*TAU*3);
 return [5.55+16*sin(.94*a-.34),-149.5+16*cos(.94*a-.34)]
}
function litNorth35(x,z){
 if(z< -145||z> -127||Math.abs(x)>21)return false;
 const h=hourOfDay();if(h>5.7&&h<19.45)return false;
 const [u,v]=sweepNorth35(life.time);
 return sq(x-u)+sq(z-v)<sq(3.15)&&segmentObstruction(V(5.55,10.23,-149.5),V(x,floorAt(x,z)+1.2,z))>=1
}
const westTrail35=[[-15,-108],[-32,-117],[-42,-131],[-38,-141],[-38,-150],[-43,-159],[-39,-169],[-16,-177],[0,-185]];
const mainTrail35=[[23,-99],[16,-107],[3,-116],[0,-127],[0,-150],[0,-180],[0,-199]];
function buildNorth35(){
 const old=seed;seed=28353263;
 const pine=0x78412a,honey=0xcc8c50,slate=0x464b58,cream=0xffdf9c,rust=0xb74030;
 const post=fieldBox;
 // The old village consumes its own random stream before any northern decoration.
 // Existing camera, spawn, gate and orchard positions therefore remain stable.
 for(let i=0;i<3600;i++){
  const x=rr(-93,93),z=rr(-256,-104);
  spot(x,z,rr(.22,4.4),rr(.1,1.7),one(['#bcdc3777','#88b63066','#67a13f45','#dce44c48']),rr(-.42,.42))
 }
 for(let i=0;i<430;i++){
  spot(rr(-60,-18),rr(-169,-109),rr(.65,4.3),rr(.6,3),one(['#37713242','#4c8c3729','#85aa3848']))
 }
 const road=(w,list,col='#eda659')=>{
  const curve=route(w,...list),p=curve.getPoints(list.length*25);
  pen.lineCap=pen.lineJoin='round';
  for(const [width,tint] of [[w+.66,'#c1b54d'],[w,col]]){
   pen.strokeStyle=tint;pen.lineWidth=width;
   pen.beginPath();for(const v of p)pen.lineTo(v.x,v.z);pen.stroke()
  }
  for(let i=0;i<p.length-1;i++){
   const {x,z}=p[i],a=Math.atan2(p[i+1].z-z,p[i+1].x-x);
   for(let n=0;n<7;n++){
    const d=rr(-.54,.54)*w,c=cos(a),s=sin(a);
    spot(x-s*d,z+c*d,rr(.11,.61),rr(.04,.23),one(['#fff4b766','#a4693131','#ffdb965e','#fac7514b']),a+.31)
   }
   if(i%2===0){
    const d=(w/2+rr(.16,1.21))*(rand()>.5?1:-1);
    const px=x-d*sin(a),pz=z+d*cos(a);
    if(pz< -179||pz> -103)continue;
    if(i%10===0)flora.flowers(px,pz,.77,i%3);
    else pebble(px,land(px,pz)-.012,pz,rr(.078,.215),one(stones))
   }
  }
 };
 road(3.1,[[-19,-81],[-16,-91],[-14,-103],[-15,-108],[-5,-117],[0,-121]]);
 road(2.6,westTrail35,'#d89c58');
 road(1.7,[[-42,-127],[-22,-116],[0,-122],[17,-112],[28,-108],[35,-112]],'#cfab55');
 road(2.1,[[33,-114],[36,-120],[38,-126],[36.7,-133]],'#d3ac57');
 road(2.4,[[37,-165],[37,-169],[22,-174],[0,-185]],'#e0b263');
 road(5.6,mainTrail35);
 // Paired wheel tracks catch the light all the way over the crest.
 for(const side of [-1,1]){
  pen.lineWidth=.33;pen.strokeStyle='#b4774145';pen.beginPath();
  for(let z=-127;z> -197;z--)pen.lineTo(side*1.22+.13*cos(.28*z),z);
  pen.stroke()
 }
 function bar(a,b,w,c,edge=.01,d=w){
  const m=post((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,a.distanceTo(b),d,c,edge);
  m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return m
 }
 function sand(x,z,n,layers){
  const w=1.16;
  for(let l=0;l<layers;l++){
   const count=n-l%2;
   for(let j=0;j<count;j++){
    const px=x+w*(j-(count-1)/2),y=land(px,z)+l*.418+.182;
    const geo=new T.SphereGeometry(1,8,5),p=geo.attributes.position;
    const rounded=a=>Math.sign(a)*Math.pow(Math.abs(a),.53);
    for(let i=0;i<p.count;i++)p.setXYZ(i,.621*rounded(p.getX(i)),.248*rounded(p.getY(i)),.425*rounded(p.getZ(i)));
    geo.computeVertexNormals();
    const bag=env.mesh(stage,geo,one([0xc8aa72,0xd6bf8b,0xd5bb83]),.017);
    bag.position.set(px,y,z+rr(-.053,.053));bag.rotation.y=rr(-.135,.135);
   }
  }
  contact(x,z,n*.74,.92);solid(x,z,n*w,.85,0,layers*.42);
 }
 function cross(x,z){
  const y=land(x,z);
  for(const d of [-1,1]){
   const m=post(x,y+.76,z,.23,2.51,.22,0x5a5351,.016);
   m.rotation.z=.826*d;
   post(x+.42*d,y+1.1,z+.135,.29,.17,.026,0xab704c,.01).rotation.z=-.75*d
  }
  post(x,y+.8,z,.21,.23,2.12,0x595155,.02).rotation.x=.24;
  post(x,y+.76,z+.14,.33,.34,.08,0x986645,.01);
  solid(x,z,1.74,1.52,0,1.52);contact(x,z,1.22,.88)
 }
 function wire(l,r){
  const count=Math.ceil((r-l)/3.54),step=(r-l)/count;
  // Stagger planks and lacing across the hillside. Narrow gaps in the boards
  // are visible, but walking disks and guard sightlines cannot slip between them.
  for(let j=0;j<=count;j++){
   const x=l+step*j,z=-150,y=land(x,z),k=j%3;
   post(x,y+1.03,z,.23,2.56,.25,pine,.019);
   post(x,y+2.24,z,.29,.12,.29,0xe7b777,.012);
   if(j===count)break;
   const v=land(x+step,z);
   for(let i=0;i<5;i++){
    const t=(i+.5)/5,u=x+step*t,a=land(u,z);
    const h=rr(1.46,1.77);
    post(u,a+h/2-.17,z,step*.194,h+.28,.138,one([0xaa673d,0xb36b45,0xb77544]),.012).rotation.z=rr(-.04,.04)
   }
   for(const h of [.24,1.34])bar(V(x,y+h,z+.101),V(x+step,v+h,z+.101),.125,honey,.01,.085);
   for(const side of [-1,1])bar(V(x,y+1.96+.18*side,z),V(x+step,v+1.96-.18*side,z),.048,slate,0);
   solid(x+step/2,z,step+.01,.27,0,1.57);
   if(!k&&Math.abs(x)>12)flora.bush(x,z+1,.84)
  }
 }
 // Central gap 8.6 m, side passages framed by a broken timber gate and stonework.
 for(const [a,b] of [[-66,-40.48],[-35.52,-4.32],[4.32,33.2],[40.8,66]])wire(a,b);
 for(const x of [-54,-23,-15,17,26,53])cross(x,-146.7);
 // Weathered split timbers at the forest breach.
 for(const side of [-1,1]){
  const x=-38+2.48*side,y=land(x,-150);
  for(let j=0;j<3;j++)post(x+side*1.02,y+.12+j*.215,-149.55+j*.22,2.13,.19,.39,0x9a5933,.013).rotation.z=.16*side;
  addTree(x+side*1.63,-152.6,1.15,'pine')
 }
 // Road watch house and striped barrier raised only part-way.
 const gx=5.55,gz=-150,gy=land(gx,gz);
 post(gx,gy+1.62,gz,2.46,3.43,2.63,0xb5663c);
 for(let j=0;j<8;j++)post(gx,gy+.29+j*.388,gz+1.34,2.37,.337,.086,j%2?0xdc9953:0xd18c4e,.012);
 post(gx,gy+2.06,gz+1.4,1.83,1.04,.07,0x364255);
 for(const x of [-.91,0,.91])post(gx+x,gy+2.06,gz+1.46,.09,1.12,.07,cream);
 post(gx,gy+1.51,gz+1.52,2.12,.13,.34,honey);
 post(gx,gy+3.42,gz,3.18,.28,3.41,0x3d4e59);
 for(const x of [gx-1.17,gx+1.17])post(x,gy+1.68,gz+1.39,.17,3.48,.19,pine);
 solid(gx,gz,2.56,2.91,0,3.64);
 for(const x of [-4.2,4.2]){
  for(let j=0;j<6;j++)post(x,gy+.155+j*.34,-148.1,.37,.34,.37,j%2?cream:rust,.013);
  solid(x,-148.1,.39,.39,0,2.01);
 }
 for(let i=0;i<8;i++)post(-4.2+cos(1.25)*(.4+i*.71),gy+1.42+sin(1.25)*(.4+i*.71),-148.1,.731,.24,.22,i%2?cream:rust,.01).rotation.z=1.25;
 for(const [x,z,n,l] of [[-6,-152.4,6,4],[7,-152.4,5,3],[-4.7,-143.4,5,4],[5.1,-139.4,5,3],[-6,-128,6,3],[8,-126,4,4],[-6,-160,6,4],[7,-167,5,3],[31,-139,4,3]])sand(x,z,n,l);
 cross(3.8,-156);cross(-3.7,-133.7);
 // The gunmetal searchlight hangs over the roof lip. A muted spill is draped
 // over the real slope; no second shadow map or deferred lighting pass.
 const lip=V(gx,10.23,-149.5);
 post(gx,gy+4.62,gz,.26,2.62,.32,slate);
 post(gx,gy+5.64,gz+.52,.94,.16,1.6,slate);
 const lamp=group(scene,gx,lip.y,lip.z);
 const tube=(r1,r2,d,col,z)=>{
  const m=new T.Mesh(new T.CylinderGeometry(r1,r2,d,16),new T.MeshLambertMaterial({color:col}));
  m.rotation.x=PI/2;m.position.z=z;lamp.add(m);return m
 };
 tube(.61,.43,1.02,0x536267,0);tube(.653,.648,.15,0x36434f,.52);
 const lens=tube(.559,.569,.08,0xe5cc84,.588);
 const shaft=new T.Mesh(new T.CylinderGeometry(3.53,.53,1,22,1,true),
  new T.MeshBasicMaterial({color:0xffde8b,transparent:true,opacity:.145,blending:T.AdditiveBlending,depthWrite:false}));
 shaft.rotation.x=PI/2;lamp.add(shaft);
 const mask=document.createElement('canvas');mask.width=mask.height=64;
 const ctx=mask.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [r,c] of [[0,.85],[.55,.61],[.85,.46],[1,0]])grad.addColorStop(r,'rgba(255,245,176,'+c+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const shine=new T.CanvasTexture(mask);
 const spill=new T.Mesh(new T.PlaneGeometry(7.23,7.23,9,9).rotateX(-PI/2),
  new T.MeshBasicMaterial({map:shine,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 scene.add(spill);
 const glint=new T.Sprite(new T.SpriteMaterial({map:shine,blending:T.AdditiveBlending,depthWrite:false}));
 lamp.add(glint);glint.position.z=.74;glint.scale.set(2.55,2.55,1);
 let last=-1;
 moving.push(()=>{
  const [x,z]=sweepNorth35(life.time),y=land(x,z);
  const h=hourOfDay(),on=h<=5.7||h>=19.45;
  shaft.visible=spill.visible=glint.visible=on;
  lens.material.emissive.setHex(on?0xffdf95:0x392e1e);
  if(life.time===last)return;
  last=life.time;
  lamp.lookAt(x,y,z);
  if(!on)return;
  const dist=Math.hypot(x-gx,y-lip.y,z-lip.z);
  shaft.position.z=(dist+.68)/2;shaft.scale.y=dist-.68;
  const p=spill.geometry.attributes.position;
  spill.position.set(x,y,z);
  for(let i=0;i<p.count;i++)p.setY(i,land(x+p.getX(i),z+p.getZ(i))-y+.071);
  p.needsUpdate=true
 });
 // The culvert sits between stone abutments. Its low top is removed as a
 // single panel when the follow camera crosses it, not as transparent terrain.
 const water=new T.Mesh(new T.PlaneGeometry(3.36,25.55).rotateX(-PI/2),
  new T.MeshLambertMaterial({color:0x57bbc5,emissive:0x09333a,transparent:true,opacity:.88,depthWrite:false}));
 scene.add(water);water.position.set(37,2.364,-150);
 const ripple=group(scene,37,2.383,-150),rills=[];
 for(let i=0;i<7;i++){
  const line=new T.Mesh(new T.RingGeometry(.49,.545,18),new T.MeshBasicMaterial({
   color:0xc8fff4,transparent:true,depthWrite:false,opacity:0
  }));
  line.rotation.x=-PI/2;line.position.set(1.18*sin(4.9*i),0,10.3*cos(.97*i+.3));
  ripple.add(line);rills.push(line)
 }
 moving.push(t=>{
  ripple.visible=Math.abs(camera.position.z+150)<43&&Math.abs(camera.position.x-37)<40;
  if(!ripple.visible)return;
  for(let i=0;i<7;i++){
   const u=(i*.614+t*.74)%1;
   rills[i].scale.setScalar(.08+.86*u);
   rills[i].material.opacity=.61*sin(PI*u)
  }
 });
 for(let i=0;i<85;i++){
  const x=rr(35.44,38.56),z=rr(-162.35,-137.65),s=rr(.05,.27);
  post(x,2.37,z,s*1.81,.016,.058,one([0x97d2b6,0x8ad6d9,0xfffdd5]),0);
 }
 for(const d of [-1,1]){
  for(let i=0;i<30;i++){
   const x=37+rr(1.74,2.11)*d,z=rr(-161.9,-138.1);
   if(Math.abs(z+150)<3.9)continue;
   for(let j=-1;j<=1;j++){
    const reed=post(x,2.54,z,.046,rr(.45,1.05),.068,one([0x739032,0x6a9437,0xa7af3c]),0);
    reed.rotation.z=j*.29
   }
   if(i%3===0)post(x,3.05,z,.12,.38,.14,0x915833,.014)
  }
  for(let j=0;j<20;j++){
   const x=37+rr(1.45,2.4)*d,z=rr(-162,-138);
   if(Math.abs(z+150)>3.6)pebble(x,2.315,z,rr(.18,.39),one(stones))
  }
  const x=37+d*3.03;
  for(let k=0;k<7;k++){
   for(let i=0;i<4;i++){
    const m=post(x,2.41+k*.495,-152.25+i*1.5,1.74,.499,1.49,one([0xcfb899,0xbca282,0xdbc4a1,0xd4bd98]),.022);
    if(k===6)m.scale.x=1.11
   }
  }
  solid(x,-150,1.84,6,0,3.48);
  for(const end of [-1,1]){
   post(x,2.9,-150+3.11*end,.21,1.16,.21,slate);
   for(let k=0;k<4;k++)post(x,3.52+.185*k,-150+3.11*end,.264,.185,.225,k%2?cream:rust,.01)
  }
 }
 const top=new T.Group(),roof=group(world);
 const slab=(x,y,z,w,h,d,c)=>{
  const m=env.mesh(top,new T.BoxGeometry(w,h,d),c,.019);m.position.set(x,y,z);return m
 };
 slab(37,5.18,-150,4.54,.59,5.99,0x8a7664);
 slab(37,5.54,-150,4.55,.19,6.08,0xdcca99);
 for(const end of [-1,1]){
  for(let j=-4;j<=4;j++){
   const a=j*.237;
   // A pale ring of dressed keystones rises above the dark masonry.
   slab(37+2.25*sin(a),3.015+2.25*cos(a),-150+end*3.13,.54,.745,.35,
    j===0?0xffdfa1:j%2?0xd9bc92:0xe3caa4).rotation.z=-a
  }
  for(const d of [-1,1]){
   const side=37+d*2.14;
   slab(side,3.61,-150+end*3.08,.63,1.27,.24,0xb4a18b);
   slab(side,4.1,-150+end*3.16,.72,.21,.44,0xffdfa1)
  }
  for(let j=-1;j<=1;j++)slab(37+j*1.86,6.01,-150+end*2.81,.14,.96,.14,pine);
  slab(37,6.31,-150+end*2.81,4.3,.16,.16,honey)
 }
 batch(top,roof);
 moving.push(()=>{
  const p=indoors()?farmSites[life.room]:player;
  const nearby=Math.abs(p.x-37)<4.41&&Math.abs(p.z+150)<5;
  const cameraOver=Math.abs(camera.position.x-37)<3.2&&Math.abs(camera.position.z+150)<3.8;
  roof.visible=!(nearby||cameraOver)
 });
 // Split logs, a red shutter and a white antler crest identify
 // the forester's shelter even after sunset.
 const hx=-49,hz=-129,hy=land(hx,hz),front=hz+2.9;
 post(hx,hy+1.44,hz,7.2,3.55,5.8,0xc4894b);
 for(let j=0;j<11;j++)post(hx,hy+.125+j*.29,front,7.31,.28,.16,j%2?0x9d5b37:0xb37642,.017);
 for(const side of [-1,1]){
  post(hx+side*3.46,hy+1.48,front+.06,.28,3.36,.31,pine);
  const x=hx+side*2.14;
  post(x,hy+1.68,front+.135,1.42,1.41,.18,0x754132);
  post(x,hy+1.68,front+.24,1.16,1.16,.09,0xffcf75);
  post(x,hy+1.68,front+.29,.077,1.16,.09,pine,.011);
  post(x,hy+1.68,front+.29,1.16,.077,.09,pine,.011);
  for(const k of [-1,1])post(x+k*.86,hy+1.68,front+.22,.36,1.43,.117,rust);
  post(hx+1.95*side,hy+3.82,hz,4.59,.27,7.4,0x475760).rotation.z=-.383*side;
  for(let i=0;i<7;i++)post(hx+1.95*side,hy+3.98,hz-3.54+1.18*i,4.56,.096,.11,0x61717a,.009).rotation.z=-.383*side;
  post(hx+1.95*side,hy+3.8,front+.86,4.61,.23,.22,cream).rotation.z=-.383*side
 }
 for(let j=0;j<6;j++)post(hx,hy+3.32+j*.236,hz,Math.max(.25,6.45-j*1.06),.29,5.78,j%2?honey:0xb37642,.014);
 post(hx,hy+1.18,front+.11,1.54,2.4,.2,pine);
 post(hx,hy+1.15,front+.24,1.26,2.34,.14,0x477568);
 for(const h of [.29,1.84])post(hx,hy+h,front+.34,1.28,.17,.074,0x34534c,.009);
 post(hx+.44,hy+1.19,front+.35,.13,.13,.13,cream,.009);
 post(hx,hy+3.05,front+.29,.84,.95,.21,pine);
 for(const d of [-1,1]){
  const a=V(hx+.72*d,hy+3.26,front+.45);
  bar(V(hx,hy+2.86,front+.45),a,.104,cream);
  for(const t of [.32,.7])bar(V(hx+.72*d*t,hy+2.86+.4*t,front+.45),V(hx+d*(.72*t+.09),hy+3.32+.4*t,front+.45),.077,cream)
 }
 post(-51,hy+4.31,hz-.8,.73,2.15,.79,0xb05c47);post(-51,hy+5.4,hz-.8,.92,.21,.96,pine);
 solid(hx,hz,7.38,6.27,0,4.67);
 contact(hx,hz,5.1,4.46);
 for(let i=0;i<4;i++){
  const x=-52+i*.325;
  for(let j=0;j<4-i%2;j++){
   const log=post(x,hy+.14+j*.26,front+.51,.27,.26,.78,i%2?pine:honey,.018);
   log.rotation.z=i*.4;
   post(x,hy+.14+j*.26,front+.916,.19,.19,.02,cream,.007).rotation.z=i*.4
  }
 }
 solid(-51.5,front+.51,1.29,.84,0,1.1);
 // Hand-placed evergreen clusters leave enough space between trunks to
 // break an enemy's sightline, then rejoin either of the other approaches.
 const woods=[[-43,-112],[-47,-117],[-46,-120],[-40,-119],[-39,-124],[-35,-126],
  [-52,-135],[-45,-136],[-43,-140],[-33,-139],[-31,-143],[-49,-144],[-34,-154],
  [-38,-162],[-47,-160],[-46,-167],[-31,-165],[-28,-170],[-52,-169],[-39,-176],
  [-19,-137],[-19,-157],[-11,-164],[20,-168],[29,-164],[43,-164],
  [18,-120],[24,-128],[49,-139],[42,-121],[28,-116],[51,-110],[-3,-110]];
 for(const [x,z] of woods){
  addTree(x,z,rr(.88,1.33),x< -17?'pine':one(['oak','poplar']));
  if(x< -17)addTree(x-1.94,z-1.19,rr(.73,1.08),'pine');
  flora.bush(x+.71,z+.33,rr(.68,1.12))
 }
 for(const x of [-53,-30,-23,19,26,49]){
  for(let i=0;i<3;i++)flora.bush(x+i*1.37,-141.2+.21*sin(x+i),rr(.8,1.4));
 }
 for(const x of [-39,-35,-46,-16,19,41,-58,55])for(const z of [-108,-156,-173]){
  const px=x+rr(-2,2),pz=z+rr(-2,2);
  if(pathDist(px,pz)>.93)flora.bush(px,pz,rr(.86,1.49))
 }
 for(const [x,z,w] of [[-34,-133,3.9],[-26,-130,4.9],[-45,-155,3.1],[25,-121,2.8],[25,-166,3]]){
  const y=land(x,z),g=new T.DodecahedronGeometry(1,0);
  g.scale(w/2,2.22,1.51);
  const m=env.mesh(stage,g,0xb5ae8d,.033);m.position.set(x,y-.23,z);
  solid(x,z,w*.79,2.08,0,1.68);contact(x,z,w*.8,1.72)
 }
 // Closed tree wall across the rear horizon and angled forest to either
 // side. All collision-free scenery is located outside the walkable world.
 for(const side of [-1,1])for(let i=0;i<58;i++){
  const x=i<40?rr(67,77)*side:(i-40)*3.91*side,z=i<40?-73-i*4.1:rr(-243,-231);
  const y=land(x,z),r=rr(2.71,4.61),h=rr(6,11);
  post(x,y+h*.31,z,.71,h*.94,.71,pine,0);
  const m=env.mesh(stage,new T.SphereGeometry(1,7,5).scale(r,h*.69,r),one([0x729c39,0x3f7844,0x60904c,0x81a82e]),0);
  m.position.set(x,y+h*.88,z)
 }
 seed=old
}

// The company bivouac. Static scenery goes into the valley colour/ink cells.
// Only the pennants, lanterns, fire, steam and the three veterans animate.
let camp35;
function buildHome35(){
 const c=camp35={gate:group(scene),yard:group(scene),lamps:[],puffs:[],sparks:[],flags:[],flames:[]};
 c.gate.visible=c.yard.visible=false;
 const keep=seed;
 const oak=0x8f502d,pine=0xc77d3b,dark=0x41343a,blue=0x1876aa,skyblue=0x30a7cd,
  ivory=0xffefbc,brass=0xf4b54e,olive=0x7d8e49,iron=0x555867;
 const fixed=(x,z,a=0)=>{const r=group(stage,x,land(x,z),z);r.rotation.y=a;return r};
 const set=(p,geo,color,x,y,z,ink=.013)=>{const m=env.mesh(p,geo,color,ink);m.position.set(x,y,z);return m};
 const rect=(p,col,x,y,z,w,h,d,ink)=>set(p,new T.BoxGeometry(w,h,d),col,x,y,z,ink);
 const drum=(p,col,x,y,z,r,h,rt=r,n=12)=>set(p,new T.CylinderGeometry(rt,r,h,n),col,x,y,z);
 const bulb=(p,col,x,y,z,w,h,d)=>set(p,new T.SphereGeometry(1,12,7).scale(w,h,d),col,x,y,z);
 function beam(p,col,x,y,z,u,v,w,r){
  const d=V(u-x,v-y,w-z);
  const b=drum(p,col,(x+u)/2,(y+v)/2,(z+w)/2,r,d.length(),r,7);
  b.quaternion.setFromUnitVectors(Y,d.normalize())
 }
 const mask=document.createElement('canvas');mask.width=mask.height=64;
 const pen=mask.getContext('2d'),a=pen.createRadialGradient(32,32,0,32,32,32);
 for(const [s,f] of [[0,1],[.19,.68],[.39,.29],[.71,.081],[1,0]])a.addColorStop(s,'rgba(255,255,255,'+f+')');
 pen.fillStyle=a;pen.fillRect(0,0,64,64);c.soft=new T.CanvasTexture(mask);
 function glow(p,color,x,y,z,r){
  const s=new T.Sprite(new T.SpriteMaterial({map:c.soft,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  s.position.set(x,y,z);s.scale.set(r,r,1);p.add(s);return s
 }
 const lit=new T.MeshBasicMaterial({color:0xffee9c});
 function lamp(p,x,y,z){
  for(const s of [-1,1])drum(p,oak,x,y+s*.25,z,.22,.081,s<0?.22:.14,8);
  for(const s of [-1,1])rect(p,dark,x+s*.167,y,z,.028,.48,.038,.003);
  const at=p.localToWorld(V(x,y,z)),m=new T.Mesh(new T.CylinderGeometry(.164,.164,.42,8),lit);
  m.position.copy(at);c.gate.add(m);
  c.lamps.push(glow(c.gate,0xffac35,at.x,at.y,at.z+.04,2.56))
 }
 function flag(x,z,h,w,side){
  const g=fixed(x,z);
  drum(g,oak,0,h/2,0,.101,h,.069);bulb(g,brass,0,h+.083,0,.16,.174,.16);
  for(const v of [h-.19,h-.18-.547*w])drum(g,brass,0,v,0,.127,.095);
  const uvs=[],rgb=[],idx=[],geo=new T.BufferGeometry();
  for(const [a,b,hex] of [[0,.31,blue],[.31,.7,0xfff9da],[.7,1,skyblue]]){
   const col=new T.Color(hex);
   for(let i=0;i<=20;i++){
    const u=i/20,j=uvs.length/2;
    for(const v of [a,b]){uvs.push(u,(.5-v)*(1-u));rgb.push(col.r,col.g,col.b)}
    if(i)idx.push(j-2,j-1,j,j-1,j+1,j)
   }
  }
  geo.setIndex(idx);geo.setAttribute('position',new T.BufferAttribute(new Float32Array(rgb.length),3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  m.position.set(x,land(x,z)+h-.19-.272*w,z);m.frustumCulled=false;c.gate.add(m);
  c.flags.push({m,w,side,uvs});disc(x,z,.14,h);
 }
 flag(-2.85,-191.5,9.9,4.45,1);flag(-3.86,-201.28,6,3.03,1);
 function sandbags(x,z,n,yaw){
  const g=fixed(x,z,yaw);
  for(let j=0;j<3;j++)for(let i=0;i<n-j%2;i++){
   const cx=(i-(n-1-j%2)*.5)*1.29,y=.202+j*.35;
   const sack=bulb(g,[0xdba567,0xecc888,0xf1d294][(i+j)%3],cx,y,0,.78,.26,.48);
   sack.rotation.y=.08*sin(i*12+j);sack.rotation.z=.034*sin(2*i+j)
  }
  solid(x,z,1.29*n,.84,yaw,1.14);contact(x,z,n*.86,.97)
 }
 for(const s of [-1,1]){
  sandbags(s*6.71,-191.8,6,-s*.18);sandbags(s*13.2,-194.1,5,-s*.53);
  const post=fixed(s*3.33,-190.46);
  rect(post,oak,0,1.58,0,.26,3.16,.26);rect(post,pine,-s*.36,3.12,0,1.21,.16,.21);
  beam(post,oak,0,2.55,0,-s*.48,3.12,0,.069);
  rect(post,blue,0,1.65,0,.28,.68,.28);rect(post,ivory,0,1.67,0,.3,.24,.3);
  lamp(post,-s*.74,2.69,0);disc(s*3.33,-190.46,.16,3);
  for(let j=0;j<4;j++)flora.flowers(s*(3.65+j*1.57),-190.6-.15*j,.82,j%3);
 }
 // Canvas tents with a pitched fly, striped valance, tied flaps and a lit interior.
 function tent(x,z,a,medical){
  const g=fixed(x,z,a),canvas=medical?0xe9d5a9:0xa5a653,hem=medical?0x52a5ac:0x617440;
  rect(g,canvas,0,.92,0,6.25,1.9,6.6);
  const profile=new T.Shape();profile.moveTo(-3.3,1.81);profile.lineTo(3.3,1.81);profile.lineTo(0,3.56);profile.closePath();
  set(g,new T.ExtrudeGeometry(profile,{depth:6.6,bevelEnabled:false}),canvas,0,0,-3.3);
  rect(g,0x633427,0,1.03,3.36,2.1,2.11,.12);
  rect(g,0xe89343,0,.96,3.437,1.52,1.91,.02,.0);
  rect(g,0xffcc6e,0,.47,3.45,1.52,.99,.03,0);
  for(const s of [-1,1]){
   rect(g,canvas,s*1.76,2.78,0,4.03,.145,7.52).rotation.z=-s*.49;
   rect(g,hem,s*3.51,1.78,0,.17,.39,7.51);
   rect(g,hem,s*1.74,2.77,3.76,4.02,.19,.13).rotation.z=-s*.49;
   rect(g,canvas,s*1.15,1.02,3.54,.76,2.13,.23).rotation.z=s*.27;
   rect(g,pine,s*3.27,.98,3.38,.11,2.15,.12);
   for(const f of [-1,1])beam(g,0x977359,s*3.45,1.8,f*3.47,s*4.13,0,f*3.56,.023);
   rect(g,hem,2.31*s,1.05,3.34,1.06,.64,.02);
   for(let j=-1;j<=1;j++)rect(g,brass,2.31*s+j*.304,1.05,3.38,.261,.535,.02,0);
  }
  if(medical){
   rect(g,blue,0,2.65,3.353,.37,1.06,.083);
   rect(g,blue,0,2.65,3.364,1.06,.37,.083)
  }
  rect(g,pine,0,3.72,0,.22,.19,7.76);
  lamp(g,1.76,1.56,3.77);solid(x,z,6.56,7.14,a,3.75);contact(x,z,5,4)
 }
 tent(-7,-204,.47,true);tent(3.7,-211,-.23,false);tent(-13,-213,.66,false);tent(17,-206,-.88,true);
 function truck(x,z,a){
  const g=fixed(x,z,a);
  rect(g,dark,0,.86,0,2.93,.42,7.36);
  rect(g,olive,0,1.65,2.02,3.01,1.55,3.16);rect(g,olive,0,2.61,1.21,2.87,1.87,1.64);
  rect(g,0x65703a,0,3.57,1.16,3.09,.19,1.92);
  rect(g,iron,0,1.7,3.644,1.82,1.03,.09);rect(g,olive,0,.98,3.88,3.37,.26,.25);
  for(let j=-4;j<=4;j++)rect(g,dark,j*.192,1.69,3.705,.088,.859,.071,.008);
  // Hoop-supported canvas over the load bed.
  rect(g,0xc3b777,0,2.22,-1.67,2.83,1.5,4.47);
  set(g,new T.CylinderGeometry(1.42,1.42,4.47,12,1,false,-PI*.5,PI),0xc3b777,0,2.95,-1.67).rotation.x=-PI/2;
  for(let j=-1;j<=1;j++)rect(g,oak,0,1.49+.26*j,-1.67,3.04,.246,4.55);
  for(const s of [-1,1]){
   rect(g,0x355769,.681*s,2.96,2.05,1.274,.843,.07);
   rect(g,0x385260,1.453*s,2.96,1.21,.073,.824,1.275);
   rect(g,olive,1.59*s,1.81,2.5,.57,.217,2.3);
   drum(g,0xffda79,1.2*s,1.94,3.67,.231,.175).rotation.x=PI/2;
   for(const j of [-2.83,-1.24,2.52]){
    drum(g,dark,s*1.48,.77,j,.77,.52,.77,16).rotation.z=PI/2;
    drum(g,olive,s*1.75,.77,j,.465,.1).rotation.z=PI/2;
    drum(g,iron,s*1.81,.77,j,.199,.12).rotation.z=PI/2
   }
   for(let i=0;i<4;i++)rect(g,pine,s*1.57,1.49,-3.55+i*1.29,.106,1.02,.14);
   rect(g,ivory,s*1.54,2.096,1.37,.036,.411,.411,.003).rotation.x=.785
  }
  solid(x,z,3.59,7.8,a,4.4);contact(x,z,2.7,5)
 }
 truck(9.51,-199.54,-.8);
 // Field kitchen, stove pipe, stockpot, packed crates and three seats.
 const stove=fixed(-2.48,-205.47,.15);
 rect(stove,iron,0,.62,0,2.07,1.19,1.23);
 drum(stove,0x534444,-.66,2.48,-.21,.147,3.06);drum(stove,dark,-.66,4.08,-.21,.22,.16);
 drum(stove,iron,.31,1.58,.13,.48,.74,.63);drum(stove,dark,.31,1.97,.13,.68,.071);
 drum(stove,oak,.31,2.06,.13,.112,.14);
 rect(stove,dark,0,.49,.67,.91,.64,.12);
 for(let i=-2;i<=2;i++)rect(stove,0xff7431,i*.162,.5,.74,.074,.41,.051,.001);
 solid(-2.48,-205.47,2.25,1.5,.15,1.93);
 for(const [x,z] of [[-3.7,-195],[-4.9,-195],[6,-194],[6,-195.4],[-1.2,-206.4]]){
  const p=fixed(x,z,x*.36);
  rect(p,pine,0,.492,0,1,1,1);for(const s of [-1,1])rect(p,oak,s*.32,.5,0,.1,1.06,1.055);
  solid(x,z,1,1,x*.36,1.04)
 }
 for(const s of [-1,1]){
  for(let j=0;j<9;j++)addTree(s*(20+6*sin(j*8)),-181-5.2*j,.84+.28*cos(j*4),j%2?'poplar':'oak');
  for(let j=0;j<5;j++)addTree(s*(14.31+j*3.92),-221+1.3*cos(j),1.22,j%3?'pine':'poplar')
 }
 for(const [x,z,a] of [[0,-200.35,0],[-2.32,-198.67,1.413],[2.32,-198.67,-1.413]]){
  const seat=fixed(x,z,a);
  drum(seat,oak,0,.21,0,.486,.44,.447);
  drum(seat,0xf3b65b,0,.447,0,.438,.041);
  disc(x,z,.414,.49,false)
 }
 const pit=fixed(0,-198.3);
 for(let j=0;j<11;j++)bulb(pit,j%2?0x84736a:0x9e8d76,.77*sin(j*2.4),.133,.77*cos(j*2.4),.257,.216,.233);
 for(let i=0;i<4;i++)drum(pit,oak,0,.21+i*.042,0,.124,1.21).rotation.set(PI/2,PI*i/4,0,'YXZ');
 disc(0,-198.3,.78,.7,false);disc(1.6,-191,.39,2.4,false);
 c.fire=group(c.yard,0,5.25,-198.3);
 c.hearth=glow(c.fire,0xff9736,0,.57,0,3.35);
 const glowmat=col=>new T.MeshBasicMaterial({color:col});
 for(let i=0;i<7;i++){
  const m=new T.Mesh(new T.OctahedronGeometry(.37),glowmat(i===6?0xfff9a9:i%2?0xffb22c:0xff682b));
  c.fire.add(m);c.flames.push(m)
 }
 const ember=new T.OctahedronGeometry(.025),emberMat=glowmat(0xffdc64);
 for(let j=0;j<16;j++){const spark=new T.Mesh(ember,emberMat);c.fire.add(spark);c.sparks.push(spark)}
 // Stove smoke is translucent against the sky, never an additive light.
 for(let j=0;j<8;j++){
  const puff=glow(c.yard,0xeedcc3,-3,9,-205,2);
  puff.material.blending=T.NormalBlending;
  c.puffs.push(puff)
 }
 c.lamp=new T.PointLight(0xff9b3d,0,9,1.55);scene.add(c.lamp);
 c.lamp.position.set(0,6.57,-198.05);
 seed=keep;
}
// Clone just the anatomical joints and the original face. No shared transforms
// or wardrobe references: a captured, hatless player still meets uniformed men.
function companion35(c,x,z,yaw,style){
 const stand=style===0,base=group(c.yard,x,land(x,z),z),chest=group(base,0,.585,0);
 base.rotation.y=yaw;base.name=['接应哨兵','炊事班','通讯员'][style];
 const skull=group(chest,0,1.147,0),shell=group(skull);
 skull.scale.set(1.262,1.196,1.184);
 for(const item of head.children){
  if(item===beret||item===steelCap||eyes.includes(item)||ears.includes(item))continue;
  if(item.isMesh)shell.add(item.clone())
 }
 if(style!==1){
  const cap=(stand?steelCap:beret).clone();cap.visible=true;shell.add(cap)
 }else{
  oval(shell,0xfbeaca,0,.257,0,.539,.236,.5);
  turned(shell,0xe1bb82,[[.533,.108],[.554,.127],[.534,.204],[.509,.235]],.92,.008)
 }
 const earPair=ears.map(e=>{const m=e.clone();skull.add(m);return m});
 const eyePair=eyes.map(e=>{const m=e.clone();skull.add(m);return fieldKit.rigid(m)});
 fieldKit.rigid(shell);
 const coat=group(chest),tone=stand?green:style===1?0xe0ae5e:0x4c8798;
 const j=jacket.clone();j.material=paints.get(green);j.visible=true;j.scale.set(1.086,.817,1.088);
 if(!stand)j.material=j.material.clone(),j.material.color.setHex(tone);
 coat.add(j);
 for(let k=0;k<3;k++)oval(coat,0xffcc67,0,.097+k*.154,.325-k*.012,.033,.036,.023,.003);
 oval(coat,stand?0x2385ba:style===1?0xb24b36:0xf2b640,0,.679,0,.425,.114,.387);
 box(coat,0x6f4725,0,.15,0,.777,.09,.609,.043,.007);
 box(coat,0xfad176,0,.155,.328,.147,.103,.037,.009,.004);
 fieldKit.rigid(coat);
 const paws=arms.map(a=>{
  const limb={side:a.side,elbow:V(),shoulder:V()};
  for(const key of ['paw','cuff','fore','upper']){
   const p=limb[key]=a[key].clone();chest.add(p);
   if(key==='upper'&&p.children.length>1)p.remove(p.children[p.children.length-1]);
   p.material=p.material.clone();p.material.color.setHex(key==='paw'?fur:key==='cuff'?0x8c7434:tone)
  }
  return limb
 });
 const feet=group(base);
 for(const l of legs){
  const s=l.side,f=l.foot.clone(),knee=stand?V(.192*s,.41,.022):V(.224*s,.433,.318);
  f.position.set(s*.193,.216,stand?0:.42);f.rotation.set(0,s*.092,0);feet.add(f);
  for(const [a,b] of [[V(s*.167,.576,0),knee],[knee,f.position]]){
   joint(oval(feet,olive,0,0,0,.151,.22,.154),a,b,.104)
  }
 }
 fieldKit.rigid(feet);
 let glasses;
 if(stand){
  glasses=group(chest);
  for(const s of [-1,1]){
   for(const [d,r,h,col] of [[.037,.119,.278,0x423838],[.156,.126,.058,0x675542],[.192,.099,.024,0x5db0be]]){
    const tube=mesh(glasses,new T.CylinderGeometry(r,r,h,16),col,.006);tube.rotation.x=PI/2;tube.position.set(s*.25,0,d)
   }
   oval(glasses,0xfff6b2,s*.25-.03,.034,.208,.026,.024,.01,0)
  }
  box(glasses,0x5b4030,0,0,.022,.4,.104,.134);
  fieldKit.rigid(glasses)
 }else disc(x,z,.59,2,false);
 base.traverse(p=>{if(p.isMesh&&p.material!==outline)p.castShadow=true});
 return {base,chest,skull,eyePair,earPair,paws,glasses,bowl:stand?null:soup35(chest,c.soft)}
}
function soup35(owner,mask){
 const cup=group(owner),bowl=group(cup);
 turned(bowl,0xd8522f,[[0,-.161],[.114,-.16],[.152,-.122],[.203,-.065],[.228,-.012],[.226,.009],[.209,.013],[.2,-.066],[0,-.084]],1,.006);
 turned(bowl,0xffdf92,[[.221,-.038],[.233,-.023],[.236,.011],[.218,.019],[.211,.011]],1,.003);
 oval(bowl,0xffb537,0,-.022,0,.212,.019,.211,0);
 for(const [x,z,k] of [[.066,.043,0x78a337],[-.074,.078,0xff7328],[-.089,-.035,0xffedaf],[.094,-.07,0xffdc69]]){
  box(bowl,k,x,-.01,z,.07,.038,.076,.013,.0).rotation.y=x*14
 }
 fieldKit.rigid(bowl);
 const mist=new T.SpriteMaterial({map:mask,color:0xfffbe3,transparent:true,depthWrite:false,opacity:.45});
 for(let i=0;i<4;i++)cup.add(new T.Sprite(mist));
 return cup
}
function shareSoup35(cup,paws,t,u){
 // Grip the bowl at the same two local-space points all the way to the lips.
 const breath=sin(2.03*t);
 cup.visible=true;
 cup.position.set(0,.375+.279*u+.01*breath,.558+.053*u);
 cup.rotation.x=.48*u;
 for(const a of paws){
  const s=a.side,shoulder=V(.336*s,.538,.006);
  const grip=V(.237*s,-.069,-.017).applyQuaternion(cup.quaternion).add(cup.position);
  solveArm352(a,shoulder,grip,V(s,-1,.03))
 }
 for(let j=1;j<=4;j++){
  const cloud=cup.children[j],p=(t*.83+j*.25)%1;
  cloud.position.set(.069*sin(6*p+.3*t),p*.545,.03*p+.046*cos(1.7*t));
  cloud.scale.set(.163+.123*p,.243+.065*p,1).multiplyScalar((1-p**4)*(1-.6*u))
 }
}
function companions35(c,t,arrival){
 if(!c.guard){
  c.guard=companion35(c,1.6,-191,0,0);
  c.friends=[companion35(c,-2.32,-198.67,1.413,1),companion35(c,2.32,-198.67,-1.413,2)];
  c.soup=soup35(torso,c.soft);c.soup.visible=false;
  c.cap=steelCap.clone();c.cap.visible=false;c.yard.add(c.cap);
  c.beret=beret.clone();c.beret.visible=false;c.yard.add(c.beret)
 }
 for(const [i,n] of [c.guard,...c.friends].entries()){
  const u=t+2.16*i,b=sin(u*2.1);
  n.chest.position.y=.582+.01*b;
  n.skull.rotation.set(.014*b,.089*sin(1.34*u),.036*cos(u),'YXZ');
  for(let j=0;j<2;j++){
   n.eyePair[j].scale.y=1.102-Math.pow(Math.max(0,cos(u*1.73)),89);
   n.earPair[j].rotation.set(-.062+.027*b,.07*(2*j-1),(1-2*j)*(.327+.041*sin(3*u+j)));
  }
  if(i){
   const sip=sm(.56,.96,cos(.84*u));n.skull.rotation.x=.19+.055*sip;
   shareSoup35(n.bowl,n.paws,u,sip);continue
  }
  const ready=!!arrival,dx=(ready?0:player.x)-1.6,dz=(ready?-189.6:player.z)+191;
  const distance=Math.hypot(dx,dz),optics=sm(13,18,distance);
  n.base.rotation.y=Math.atan2(dx,dz)+(ready?.186:0);
  const wave=ready?0:sm(15,10,distance)*sm(1.8,4.8,distance);
  const salute=ready?sm(1.4,1.97,arrival.t)*sm(4.85,4.16,arrival.t):0;
  const nod=ready?sm(4.26,4.63,arrival.t)*sm(5.29,4.63,arrival.t):0;
  n.skull.rotation.y*=1-optics;n.skull.rotation.x=.173*nod;
  n.skull.rotation.z*=1-optics;
  n.glasses.position.set(0,.361+.637*optics,.46+.133*optics);
  n.glasses.rotation.x=1.056*(1-optics);
  for(const a of n.paws){
   const s=a.side;
   let hand=V(.445*s,.102,.106).lerp(V(.417*s,.969,.484),optics);
   if(s===1)hand.lerp(V(.71+.088*sin(8*t),.958+.063*cos(8*t),.232),wave);
   if(s===-1)hand.lerp(V(-.599,1.013,.353),salute);
   const shoulder=V(.336*s,.538,.006);
   solveArm352(a,shoulder,hand,V(s,-.86,.07))
  }
 }
}
function lightCamp35(c,t,night){
 const w=weather34().wind;
 for(const {m,w:width,side,uvs} of c.flags){
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const u=uvs[2*i],v=uvs[2*i+1],r=sin(12*u-4*t+v+.7*width)*(.065+.081*w)*u;
   p.setXYZ(i,side*width*u*(.965+.022*cos(9*u-4*t)),width*(.545*v-.113*u*u+.35*r),width*r);
  }
  p.needsUpdate=true
 }
 for(const g of c.lamps)g.material.opacity=.26+.59*night+.035*sin(t*7);
 if(!c.yard.visible)return;
 c.hearth.material.opacity=(.105+.315*night)*(1+.139*sin(t*8.36));
 for(const [j,p] of c.puffs.entries()){
  const u=(.23*t+j*.125)%1;
  p.position.set(-3.17+u*(2.83+4*w)+.23*sin(7*u),9.17+6*u,-205.53+u*.81);
  p.scale.setScalar(.72+u*4);p.material.opacity=.46*(1-u*u)
 }
 for(const [j,f] of c.flames.entries()){
  const k=(j===6?.9:j%2?.77:1.15)*(.85+.22*sin(8*t+j*11)+.16*cos(13*t-j));
  f.position.set(.327*sin(j*2.4),.36*k,j===6?.336:.312*cos(j*2.4));
  f.scale.set(.81,k,.73);f.rotation.z=.29*sin(t*7+j)
 }
 for(const [j,s] of c.sparks.entries()){
  const u=(t*.56+j*.113)%1;
  s.position.set(.29*sin(j*81+u*4)+u*w,.26+u*2,.32*cos(j*91+u*4));
  s.scale.setScalar((1-u)*(1+.32*sin(t*11+j)))
 }
}
function greeting35(c,t){
 const seated=t>=7;
 c.cinema=true;
 for(const o of [bodyFx34.puff,bodyFx34.drops,gun])if(o)o.visible=false;
 steelCap.visible=!seated&&wearing.hat===0;beret.visible=!seated&&wearing.hat===1;
 gear.pack.visible=gear.straps.visible=!seated&&wearing.bag!==2;
 if(seated)fieldKit.belt.visible=fieldKit.tucked.visible=fieldKit.sling.visible=false;
 c.soup.visible=seated;c.cap.visible=seated&&wearing.hat===0;c.beret.visible=seated&&wearing.hat===1;
 const look=(from,at,angle)=>{
  camera.position.copy(from);camera.lookAt(at);camera.fov=angle;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 };
 const h=land(0,-189.6),portrait=camera.aspect<.96;
 if(!seated){
  hero.position.set(0,h,-189.6);hero.rotation.y=2.116;
  const nod=sm(.46,.97,t)*sm(1.56,1,t),lift=sm(1.08,1.54,t)*sm(4,3.38,t);
  torso.rotation.set(.073*nod,0,.009*sin(2.84*t));
  head.rotation.set(.183*nod-.08*lift,.055*sin(t),.029*cos(t),'YXZ');
  poseHand34(arms[0],V(-.619,1.111,.364),lift,true);
  const u=sm(0,6.89,t),a=.53+.36*u,d=(portrait?7.71:6.26)-u*.84;
  look(V(.68+d*sin(a),h+2.48-.82*u,-190.28+d*cos(a)),V(.76,h+1.475,-190.25),portrait?51:37);
  c.lamp.position.set(.42,h+2.42,-188.45);return
 }
 const seconds=t-7,sip=sm(1.45,2.76,seconds)*sm(4.34,3.48,seconds);
 const relax=sm(3.33,5,seconds),breath=sin(seconds*2.15);
 hero.position.set(0,land(0,-200.35),-200.35);hero.rotation.y=.023;
 torso.position.set(0,.58+breath*.011,0);torso.rotation.set(.046-.065*sip,0,0);
 head.rotation.set(.187+.058*sip-.124*relax,.033*breath+.27*relax,.039*cos(seconds*1.32),'YXZ');
 for(const j of [0,1]){
  const ear=ears[j];ear.rotation.x=-.16-.26*relax+.05*sin(2*seconds+j);
  ear.rotation.z=(1-j*2)*(.343+.191*relax);
  eyes[j].scale.y=1.1-1.03*sm(2.66,2.99,seconds)*sm(4.9,4.07,seconds)
 }
 for(const l of legs){
  const s=l.side;
  l.foot.position.set(s*.219,.222,.32);l.foot.rotation.set(-.05,.15*s,0);
  solveLeg352(l,V(.177*s,.526,.076))
 }
 const cap=wearing.hat===0?c.cap:c.beret;
 cap.position.set(.895,h,-200.09);cap.rotation.y=-.5;
 shareSoup35(c.soup,arms,seconds,sip);
 c.lamp.position.set(-.42,h+.86,-198.43);
 // Track the steam and the softening expression, then clear the canopy and
 // look back along the road. All samples are absolute for a low-frame-rate cut.
 const drift=sm(0,5.64,seconds),crane=sm(4.22,13.4,seconds);
 const distance=(portrait?5.23:4.91)+1.89*drift+18*sm(5.7,13.4,seconds);
 const angle=-.243+.625*drift+2.57*crane;
 const high=2.54+.61*drift+8.8*sm(3.44,7.87,seconds)+1.4*crane;
 look(V(distance*sin(angle),h+high,-200.35+distance*cos(angle)),
  V(.018,h+1.49-.028*drift+2.5*crane,-200.22+1.14*drift+4.31*crane),portrait?49:40+5*drift)
}
function resetHome35(){
 const c=camp35;if(!c)return;
 c.lamp.intensity=0;c.gate.visible=c.yard.visible=false;
 if(!c.cinema)return;
 c.cinema=false;c.soup.visible=c.beret.visible=c.cap.visible=false;
 applyLook()
}
function homeFrame35(dt,arrival){
 const c=camp35;if(!c)return;
 if(!arrival&&c.cinema)resetHome35();
 c.gate.visible=!!arrival||!indoors()&&!combat.range&&player.z< -65;
 c.yard.visible=!!arrival||c.gate.visible&&player.z< -142&&Math.abs(player.x)<51;
 if(!c.gate.visible){c.lamp.intensity=0;return}
 const night=1-sm(5.1,7,hourOfDay())+sm(17,20,hourOfDay());
 const t=clock;
 lightCamp35(c,t,night);
 if(!c.yard.visible){c.lamp.intensity=0;return}
 companions35(c,t,arrival);
 const gate=arrival?arrival.t<7:player.z> -194;
 c.lamp.position.set(gate?.51:0,gate?7.48:6.35,gate?-189.03:-198.43);
 // Keep the face in soft daylight. Only the fire-side bounce grows at dusk.
 c.lamp.intensity=(gate?.065:.094)+night*(gate?1.32:1.47)+(.014+.061*night)*sin(t*8.43);
 if(arrival){
  pose(dt,{turn:0,low:0,aim:0,armed:0,move:0,run:0,carry:false,kit:canArm32(),
   step:()=>({lift:0,slope:0,roll:0})});
  greeting35(c,arrival.t)
 }
}

function heavens(){
 scene.fog=new T.FogExp2(0xfff5d8,.0079);
 const globe=new T.Mesh(new T.SphereGeometry(290,32,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;
  void main(){
    vec3 q=normalize(v);float h=q.y;
    vec3 air=mix(vec3(.98,.963,.803),vec3(.36,.815,.993),smoothstep(-.054,.181,h));
    air=mix(air,vec3(.153,.622,.969),smoothstep(.125,.63,h));
    float r=length(q-normalize(vec3(.262,.27,-1.)));
    air+=vec3(.147,.064,.014)*exp(-r*7.);
    air=mix(air,vec3(1.,.945,.639),1.-smoothstep(.042,.044,r));
    gl_FragColor=vec4(air,1.);
  }`
 }));globe.renderOrder=-5;
 scene.add(globe);moving.push((t,dt,eye=camera)=>globe.position.copy(eye.position));
 for(let j=0;j<3;j++){
  const pts=[],ids=[],colors=[];
  const top=new T.Color([0x9ad4dd,0x86c8d2,0x70b6ba][j]),bot=new T.Color(0xe1e9ad);
  for(let i=0;i<=192;i++){
   const a=i/192*TAU,d=207-j*31,base=34-j*8;
   const y=base+4*sin(9*a+j)+5*sin(6*a+2*j)+1.8*cos(16*a+.35)+.88*sin(32*a);
   pts.push(d*sin(a),y,d*cos(a),d*sin(a),-18,d*cos(a));colors.push(top.r,top.g,top.b,bot.r,bot.g,bot.b);
   const k=i*2;if(i)ids.push(k-2,k-1,k,k,k-1,k+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ids);
  const distant=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));scene.add(distant);distant.position.z=-28;
  moving.push((t,dt,eye=camera)=>{
   // Keep every panoramic layer behind the valley, even on the northern ridge.
   distant.position.z=Math.min(-28,eye.position.z+12);
   distant.position.x=eye.position.x*.39
  });
 }
 const cloudMat=new T.ShaderMaterial({vertexShader:`varying vec3 N;void main(){N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 N;
 void main(){float h=normalize(N).y;gl_FragColor=vec4(mix(vec3(.79,.89,.946),vec3(1.,.987,.939),smoothstep(-.85,.3,h)),1.);}`});
 for(let i=0;i<21;i++){
  const a=i*2.4,r=136;
  const cloud=group(scene,r*sin(a),rr(23,55),r*cos(a)-28);
  cloud.rotation.y=a;
  for(let j=-2;j<=2;j++){
   const m=new T.Mesh(new T.SphereGeometry(1,15,9),cloudMat);cloud.add(m);
   m.scale.set(rr(4,6),j===0?6.5:rr(2.01,4.39),4.9);m.position.set(4.2*j,m.scale.y*.67,rr(-1.2,1.2))
  }
  if(cloud.position.z<-65&&cloud.position.x>14&&cloud.position.x<61)cloud.position.x+=34;
  const ref=cloud.position.x,alt=cloud.position.y,baseZ=cloud.position.z;
  moving.push((t,dt,eye=camera)=>{
   cloud.position.z=baseZ+Math.min(0,eye.position.z+50)*.94;
   const b=skyFX34.dCover.value;
   cloud.position.x=ref+sin(t*.018+skyFX34.drift34.value*.047)*(8+13*b);
   cloud.position.y=alt-b*6;
   cloud.scale.set(1+1.43*b,1+.53*b,1+.81*b)
  })
 }
 // A tiny flock circles the steeple.
 for(let i=0;i<9;i++){
  const bird=group(scene), wings=[];
  for(let side of [-1,1]){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.17,.47*side,.137,0,.83*side,.063,.24,.39*side,.103,.14,0,0,.12],3));
    g.setIndex([0,1,4,1,2,3,1,3,4]);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x43586c,side:T.DoubleSide}));bird.add(m);wings.push(m)
  }
  moving.push(t=>{
   const phase=.094*t+1.5+.05*i,rad=27+i*.91;
   bird.position.set(-6+rad*cos(phase),12+sin(.67*t+i)*.53+(i%3)*1.2,-47+rad*sin(phase));
   bird.rotation.y=-phase;
   wings[0].rotation.z=-.14-.38*sin(t*5+i);wings[1].rotation.z=-wings[0].rotation.z
  })
 }
 for(let i=0;i<10;i++){
  const m=new T.Mesh(new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:0xc5c8bf,transparent:true,opacity:.4,depthWrite:false}));scene.add(m);
  moving.push(t=>{const q=(i*.1+t*.063)%1;
    const draft=skyFX34.breeze34.value;
    m.position.set(19.2+q*q*(9+12*draft)+sin(8*q),9.2+(16-5*draft)*q,-66+q*3*draft);m.scale.setScalar(.59+q*2.6);m.material.opacity=.68*(1-q)
  })
 }
}
function wheat(){
 // Alpha-cut ears of grain. Each card bends above its roots.
 const sheet=document.createElement('canvas');sheet.width=320;sheet.height=256;
 const b=sheet.getContext('2d');b.lineCap='round';
 function spear(x,y,w,h,a,col){
   b.beginPath();b.ellipse(x,y,w,h,a,0,TAU);b.fillStyle=col;b.fill()
 }
 for(let i=0;i<16;i++){
  const x=rr(15,305),y=rr(23,129),a=rr(-.32,.32),u=x-(238-y)*sin(a);
  b.strokeStyle='#d38e17';b.lineWidth=6;b.beginPath();b.moveTo(u,265);b.lineTo(x,y);b.stroke();b.strokeStyle='#ffca3b';b.lineWidth=3.1;b.stroke();
  b.save();b.translate(x,y);b.rotate(a);
  for(let j=0;j<3;j++)for(const side of [-1,1]){
    const xx=side*5.2,yy=12.6*j;
    spear(xx,yy,5.6,10,side*.48,'#d2871b');spear(xx,yy-1,4,8.7,side*.48,j?'#ffc238':'#ffe061');
  }
  spear(0,-12,5.5,10.4,0,'#d89221');spear(0,-13,4,9.1,0,'#ffe660');
  b.restore();
  spear((x+u)*.5+rr(-13,13),.5*(y+254),4.4,32,rr(-.8,.8),'#ffc32a')
 }
 const texture=new T.CanvasTexture(sheet);texture.generateMipmaps=true;
 const mat=new T.MeshBasicMaterial({map:texture,alphaTest:.42,vertexColors:true,side:T.DoubleSide});
 const clock={value:0},foot={value:V()};
 moving.push(t=>{clock.value=t;if(indoors())foot.value.set(500,0,500);else foot.value.copy(hero.position)});
 mat.onBeforeCompile=s=>{
  s.uniforms.uT=clock;s.uniforms.uPos=foot;
  Object.assign(s.uniforms,skyFX34);
  s.vertexShader=scalarFX34+'uniform float uT;uniform vec3 uPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
   float gust34=position.x*.8+position.z*.31-uT*1.94-drift34*1.63;
   float roll34=(.09+.095*breeze34)*sin(gust34)+.086*sin(position.x*2.1-uT*3.1);
   float bend34=uv.y*uv.y*(roll34+.36*breeze34);
   transformed.xz+=vec2(1.,.23)*bend34;transformed.y-=.29*bend34*bend34;
   transformed.y-=uv.y*(1.-smoothstep(.3,1.75,distance(position.xz,uPos.xz)))*.68;`)
 };
 for(const [l,t,r,bottom] of plots){
  const g=new T.BufferGeometry(),p=[],c=[],uv=[],ids=[];
  for(let z=t;z<bottom;z+=.94)for(let x=l;x<r;x+=.92){
   const px=x+rr(-.26,.26),pz=z+rr(-.25,.25),y=land(px,pz)-.15;
   if(pathDist(px,pz)<.34)continue;
   for(let j=0;j<(rand()<.32?2:1);j++){
    const h=rr(1.34,1.85),a=rr(-1.15,1.15)+j*1.571,dx=cos(a)*.973,dz=sin(a)*.973;
    const i=p.length/3;
    p.push(px-dx,y,pz-dz,px+dx,y,pz+dz,px+dx,y+h,pz+dz,px-dx,y+h,pz-dz);
    uv.push(0,0,1,0,1,1,0,1);ids.push(i,i+1,i+2,i,i+2,i+3);
    const k=rr(.94,1);c.push(.99,.82,.5,1,.9,.46,1,k,.95,1,k,.94)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ids);
  const grain=new T.Mesh(g,mat);grain.renderOrder=2;scene.add(grain)
 }
}
function water(){
 const g=new T.PlaneGeometry(165,14,128,1);g.rotateX(-PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+river(p.getX(i)));
 const clock={value:0};
 const material=new T.ShaderMaterial({uniforms:{tick:clock},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v; uniform float tick;
 void main(){
 float d=abs(v.z+46.-2.6*sin((v.x-7.)*.094));
 float y=v.z+.09*sin(1.9*v.x+tick)+.16*sin(v.x+.93*tick);
 float ripple=sin(10.*y+tick)*sin(v.x*1.6+tick*1.65)+.38*sin(3.5*v.x+tick+6.*y);
 vec3 base=mix(vec3(.117,.665,.8),vec3(.485,.854,.76),smoothstep(1.8,4.8,d));
 base+=.037*ripple;
 base=mix(base,vec3(1.,.999,.903),smoothstep(1.12,1.23,ripple)*.89+smoothstep(4.25,4.49,d+.13*ripple)*.48);
 gl_FragColor=vec4(base,1.);
 }`});
 const creek=new T.Mesh(g,material);creek.position.y=-1.04;scene.add(creek);
 moving.push(t=>clock.value=t)
}

const canvas=$('#field'), renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:studioMode351,powerPreference:'high-performance'});

let quality=0,slowFrames=0,fastFrames=0;
const down=new Set(),input={mx:0,mz:0},params={sound:true,run:false,carry:true,crouch:false};
const vAngle=x=>Math.atan2(sin(x),cos(x));
const start=Object.freeze({x:0,z:27});
const player={x:start.x,z:start.z,heading:PI,y:land(start.x,start.z)};
const rig={rot:0,targetRot:0,pitch:.082,targetPitch:.082,zoom:1,wanted:1,t:0,dist:6.3,dress:0,zoomW:1,angleW:0,drag:false};
let portrait=false,active=false,dressing=false,prior=null,clock=0;
function icon(parent,label,path,fn){
 const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
 b.onclick=()=>{fn();b.blur()};parent.append(b);return b;
}
function fit(){
 const w=innerWidth,h=innerHeight;
 portrait=w/h<.91;
 const pix=Math.min(devicePixelRatio,1.75,Math.sqrt([1880000,955000,460000][quality]/(w*h)));
 renderer.setPixelRatio(pix);renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.updateProjectionMatrix();
}
function homeView(){
 if(combat.range){resetLine(false);return}
 rig.targetRot=indoors()?0:player.heading-PI;rig.targetPitch=indoors()?.49:.082;rig.wanted=1;
}
function reset(){
 Object.assign(player,{...start,y:land(start.x,start.z),heading:PI});
 hero.position.set(start.x,player.y,start.z);hero.rotation.y=PI;
 motion.move=motion.run=motion.p=0;params.crouch=false;params.run=false;
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.082;rig.zoom=rig.wanted=1;rig.dist=sightDistance();rig.rise=0;
 updateToggles();motion.x=motion.z=0;
}
function useCamera(dt,snap=false){
 const f=snap?1:1-Math.exp(-dt*14);
 const g=snap?1:1-Math.exp(-dt*6.8);
 rig.rot+=vAngle(rig.targetRot-rig.rot)*f;
 rig.pitch=mix(rig.pitch,rig.targetPitch,f);rig.zoom=mix(rig.zoom,rig.wanted,f);
 rig.dress=mix(rig.dress,+dressing,g);
 const q=rig.dress;
 const fov=fieldFov()+2.8*motion.run*motion.move;
 const bottomSheet=innerWidth<=570||innerWidth<960&&innerHeight>570;
 camera.fov=mix(fov,bottomSheet?54:portrait?51:41,q);
 const a=rig.rot,b=rig.pitch,h=player.y;
 // Pull the pivot down for close inspection, while keeping the standard
 // outdoor composition unchanged when drawing or holstering the weapon.
 const level=mix(1.99,sightHeight,sm(.72,1,rig.zoom))-(life.field31?.captive ? .58:0);
 const anchor=V(player.x,h+mix(level,1.48,q),player.z);
 const radius=mix(sightDistance(),portrait?6.35:5.61,q)*rig.zoom;
 const axis=V(sin(a)*cos(b),sin(b),cos(a)*cos(b));
 let wish=anchor.clone().addScaledVector(axis,radius);
 // Arc upward before a wall can force the camera inside the helmet.
 const space=inBarn32()?radius:radius*segmentObstruction(anchor,wish,cutBarn32());
 const arc=Math.min(5.23,radius*.95);
 const rise=space>=arc?0:Math.max(0,Math.acos(clamp((space-.07)/arc,.032,1))-b)*sm(arc,arc-.78,space);
 rig.rise=(!snap&&Number.isFinite(rig.rise)&&rig.rise>rise)?mix(rig.rise,rise,1-Math.exp(-dt*7)):rise;
 let available=space;
 if(rig.rise>.0001){
  const angle=Math.min(b+rig.rise,1.54);
  axis.set(sin(a)*cos(angle),sin(angle),cos(a)*cos(angle));
  anchor.y-=sm(.04,.79,rig.rise)*(.61-.46*q);
  wish=anchor.clone().addScaledVector(axis,radius);
  available=radius*segmentObstruction(anchor,wish,cutBarn32());
  if(available<3.46){
    // A glancing collision with a second wall or a trunk.
    const steep=Math.min(1.555,Math.acos(Math.max(.016,(available-.07)*cos(angle)/4.02)));
    axis.set(sin(a)*cos(steep),sin(steep),cos(a)*cos(steep));
    wish=anchor.clone().addScaledVector(axis,radius);
    available=radius*segmentObstruction(anchor,wish,cutBarn32());
  }
 }
 // Keep the shot below the eaves of low cottages and outside the canopy.
 if(axis.y>.86)available=Math.min(available,mix(radius,3.8,sm(.86,.995,axis.y)));
 const d=Math.max(.38,available-.037);
 rig.dist=snap||d<rig.dist?d:mix(rig.dist,d,1-Math.exp(-dt*5.3));
 camera.position.copy(anchor).addScaledVector(axis,rig.dist);
 camera.position.y=Math.max(camera.position.y,floorAt(camera.position.x,camera.position.z)+.44);
 camera.lookAt(anchor);camera.updateProjectionMatrix();
 camera.projectionMatrix.elements[9]=bottomSheet?-Math.min(.30,176/innerHeight)*q:0;
 if(!bottomSheet)camera.projectionMatrix.elements[8]=-q*Math.min(.33,205/innerWidth);
 camera.updateMatrixWorld();
}
function wardrobeCamera(on){
 if(dressing===on)return;
 dressing=on;
 if(on){
  clearSight();
  routePlan=null;
  document.body.classList.remove("clean");
  prior=[rig.targetRot,rig.targetPitch,rig.wanted];
  rig.targetRot=player.heading-.5;rig.targetPitch=.065;rig.wanted=1;
  down.clear();releasePad();closeGuide();
 }else if(prior){[rig.targetRot,rig.targetPitch,rig.wanted]=prior;prior=null}
}
function playerFrame(dt){
 if(!indoors()&&!combat.range)holdDrain35();
 const key=k=>+down.has(k);
 const engage=gunReady()&&!routePlan;
 if(!locked()){
  const adjust=engage?(combat.aim?.53:1.03)/opticPower():1.94;
  rig.targetRot+=(key('ArrowLeft')-key('ArrowRight'))*dt*adjust;
  if(engage)rig.targetPitch=sightPitch(rig.targetPitch+(key('ArrowDown')-key('ArrowUp'))*dt*adjust*.54)
 }
 let x=key('KeyD')-key('KeyA')+input.mx,z=Math.max(key('KeyW'),engage?0:key('ArrowUp'))-Math.max(key('KeyS'),engage?0:key('ArrowDown'))+input.mz;
 const distance=Math.hypot(x,z);
 if(distance>.15)routePlan=null;
 const waypoint=routePlan?.points[0],path=!!waypoint;
 const walking=(distance>.15||path)&&!locked();
 if(indoors()&&!dressing)rig.targetRot=clamp(rig.targetRot,-.54,.54);
 const run=!combat.range&&!combat.aim&&combat.reloadU<0&&life.energy>=6&&!params.crouch&&walking&&(path&&!indoors()&&gapTo(routePlan.stop)>1.3||params.run||key('ShiftLeft')||key('ShiftRight')||Math.hypot(input.mx,input.mz)>.865);
 const target=task?.bearing!==undefined&&task.kind!=='door'?task.bearing:path?Math.atan2(waypoint.x-player.x,waypoint.z-player.z):walking?rig.rot+PI-Math.atan2(x,z):player.heading;
 if(path&&!indoors()&&gapTo(routePlan.stop)>1.6&&moves.size===0){
  rig.targetRot+=vAngle(target-PI-rig.targetRot)*(1-Math.exp(-dt*3.7));rig.targetPitch=.19
 }
 const faceGoal=engage||survey33&&!walking?rig.rot+PI:target;
 const turn=clamp(vAngle(faceGoal-player.heading),-1,1);
 player.heading+=vAngle(faceGoal-player.heading)*(1-Math.exp(-dt*(engage?28:15)));
 hero.rotation.y=player.heading;
 const c=cos(player.heading),s=sin(player.heading);
 const at=(x,z)=>indoors()?0:floorAt(player.x+x*c+z*s,player.z-x*s+z*c);
 const h=at(0,0),slope=clamp((at(0,.27)-at(0,-.27))/.54,-.35,.35),roll=clamp((at(.27,0)-at(-.27,0))/.54,-.35,.35);
 const step=(x,z)=>({lift:clamp(at(x,z)-h,-.098,.14),slope,roll});
 const old=motion.p;
 const ready=engage&&!run;
 const amt=ready?(combat.range?.93:.77):run?.74:0;
 pose(dt,{move:+walking,run:+run,armed:amt,low:+(params.crouch&&!dressing),aim:ready?Math.max(combat.zoom,combat.raisePose,combat.range?.89:.5):0,carry:canArm32()&&params.carry&&!indoors()&&!locked(),kit:(canArm32()||friendly35()&&!life.field31?.disarmed)&&!indoors()&&!locked(),step,turn,
 strafe:engage?x/Math.max(1,distance):0,forward:engage?z/Math.max(1,distance):1});
 if(!locked()&&motion.move>.015){
  const m=Math.min(path?gapTo(waypoint):10,motion.advance*clamp(1-.28*Math.abs(turn),.1,1)*(combat.aim?.65:1));
  const [nx,nz]=walkable(player.x+m*(path||engage?sin(target):s),player.z+m*(path||engage?cos(target):c));
  const actual=Math.hypot(nx-player.x,nz-player.z);life.trek+=actual;
  if(path)routePlan.stuck=actual<.18*m?routePlan.stuck+dt:0;
  if(Math.hypot(nx-player.x,nz-player.z)<m*.16)motion.move*=Math.exp(-dt*15);
  player.x=combat.range?clamp(nx,-2,2):nx;player.z=combat.range?clamp(nz,14.6,18.5):nz;
  if(path){
   if(gapTo(waypoint)<.055){routePlan.points.shift();if(!routePlan.points.length)finishRoute()}
   else if(routePlan.stuck>.48){routePlan=null;still();say('前面有障碍，试试从侧面接近')}
  }
  if(motion.move>.36&&Math.floor(motion.p*2)!==Math.floor(old*2))footfall(nx,nz);
 }
 const height=indoors()?0:floorAt(player.x,player.z);
 player.y=mix(player.y,height,1-Math.exp(-dt*32));
 hero.position.set(player.x,player.y,player.z);
}
const moves=new Map();let prevDistance=0;
// Touch and the wardrobe turntable use captured pointer coordinates.
// Gameplay mouse buttons are handled separately, including button chords.
canvas.onpointerdown=e=>{
 if(guideUp){closeGuide();return}if(task||panel||!readied)return;
 if(e.pointerType==='mouse'&&!dressing){pointer351.id=e.pointerId;return}
 if(e.pointerType!=='mouse')e.preventDefault();
 if(gunReady())rangePointerStart(e);
 canvas.setPointerCapture(e.pointerId);moves.set(e.pointerId,[e.clientX,e.clientY]);prevDistance=0;awake();
};
function zoomBy(f){if(indoors()&&!dressing){rig.wanted=clamp(rig.wanted*f,.72,1.4);return}rig.wanted=clamp(rig.wanted*f,dressing?.62:.74,dressing?1.26:1.95)}
canvas.onpointermove=e=>{
 const p=moves.get(e.pointerId);if(!p)return;
 const n=[e.clientX,e.clientY];moves.set(e.pointerId,n);
 if(gunReady()&&moves.size===1){panSight(e,n[0]-p[0],n[1]-p[1]);return}
 if(moves.size===1){
   rig.targetRot-=(n[0]-p[0])*4.48/Math.max(510,Math.min(950,innerWidth));
   rig.targetPitch=clamp(rig.targetPitch+(n[1]-p[1])*.0042,indoors()&&!dressing?.24:-.187,indoors()&&!dressing?.92:1.095);
 }else{
   const [a,b]=moves.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(prevDistance&&d)zoomBy(prevDistance/d);prevDistance=d;
 }
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(mouseDrag?.id===e.pointerId&&(e.type==='pointercancel'||e.type==='lostpointercapture'))endMouseDrag();
 endTriggerPointer(e);moves.delete(e.pointerId);prevDistance=0
};
canvas.addEventListener('wheel',wheel351,{passive:false});
const stick=$('#pad');let padID=null;
function joystick(e){
 if(e.pointerId!==padID)return;
 const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
 const l=Math.max(r.width*.348,Math.hypot(dx,dy));
 input.mx=dx/l;input.mz=-dy/l;stick.firstElementChild.style.transform='translate('+input.mx*r.width*.32+'px,'+-input.mz*r.width*.32+'px)'
}
function releasePad(){input.mx=input.mz=0;padID=null;stick.firstElementChild.style.transform=''}
stick.onpointerdown=e=>{padID=e.pointerId;stick.setPointerCapture(padID);joystick(e);awake()};
stick.onpointermove=joystick;
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=releasePad;
window.onkeydown=e=>{
 if(!readied||isDead32()||e.metaKey||e.ctrlKey||e.repeat)return;
 if(e.altKey&&e.code!=='AltLeft'&&e.code!=='AltRight')return;
 const k=e.code;
 if(pointerKey351(e))return;
 if(task?.kind==='plot33'&&/^(Arrow|Key[ASDW]|Escape)/.test(k)){
  cancelSketch33();if(k==='Escape')return
 }
 if(task)return;
 if(fieldKey33(k)){e.preventDefault();return}
 if(k==='Tab')e.preventDefault();
 if(!locked()&&playKey(k)){e.preventDefault();return}
 if(panel){
  if(k==='Escape'||(panel==='bag'&&['KeyI','Tab'].includes(k))||k==='KeyE'&&panel==='loot') {
   if(k==='KeyE')$('#takeAll')?.click();else panelClose()
  }
  return
 }
 if(!dressing&&!guideUp){
  if(k==='KeyE'){e.preventDefault();handleAction();return}
  if(k==='KeyI'||k==='Tab'){bagMenu();return}
  if(k==='KeyT'){clockMenu();return}
  if(k==='Escape'&&routePlan){routePlan=null;still();return}
 }
 if(k==='Escape'){
  if(dressing)$('#close').click();else if(guideUp)closeGuide();else document.body.classList.remove('clean')
 }
 if(k==='KeyH'&&!dressing&&!guideUp)document.body.classList.toggle('clean');
 if(k==='KeyM'&&!dressing&&!combat.range)$('#guide').click();
 if(dressing||guideUp)return;
 if(k==='KeyC')$('#duck').click();
 if(k==='KeyF')homeView();
 
 if(/^(Arrow|Key[ASDW])/.test(k)){e.preventDefault();awake()}
 down.add(k)
};
window.onkeyup=e=>{
 if(e.code==='AltLeft'||e.code==='AltRight')return restoreAlt351();
 if(e.code==='KeyQ'){
  if(holdQ33&&clock>holdQ33&&survey33&&!survey33.quiz)endSurvey33();
  holdQ33=0
 }
 down.delete(e.code);if(['ShiftLeft','ShiftRight'].includes(e.code))combat.steady=false};
function releaseInput(){clearSight();down.clear();releasePad();moves.clear();prevDistance=0}
window.onblur=()=>{endSurvey33();releasePointer351();releaseInput()};
window.addEventListener('pagehide',releaseInput);
window.addEventListener('resize',fit);

// One persistent journey. All durations are in game hours throughout.
const SAVE='homebound.p3.1',departure32=15.25;
let capacity=26;
const supplies={
 pistolBox:['手枪弹盒','拆开后装入腰间弹袋，补充 8 发。'],
 rifleBox:['步枪弹盒','拆开后装入腰间弹袋，补充 10 发。'],
 scopeBox:['狙击枪弹盒','拆开后装入腰间弹袋，补充 5 发。'],
 apple:['苹果','清甜多汁。',{food:13,water:10},'eat'],
 bread:['黑麦面包','随身干粮。',{food:29},'eat'],
 berry:['野莓','小小一把，也能煮成果茶。',{food:8,water:6},'eat'],
 water:['清水','井边可以装满水壶。',{water:38},'drink'],
 potato:['土豆','在火上烤熟，或切块炖汤。'],
 carrot:['胡萝卜','可以直接吃，也能留着煮汤。',{food:12,water:4},'eat'],
 tin:['豆子罐头','直接吃或用火加热。',{food:26},'eat'],
 wood:['干柴','生火要两捆，添一捆能再烧三个小时。'],
 bandage:['绷带','包扎伤处，止血并恢复生命值。',{hp:22},'bandage'],
 herb:['薄荷叶','清新的香气，能让人舒服些。',{health:6,energy:5},'eat'],
 roast:['烤土豆','焦黄酥脆的热土豆。',{food:36,health:5,hp:4},'eat'],
 soup:['田园浓汤','热乎乎的一碗，驱散一路疲惫。',{food:53,water:27,energy:12,health:13,hp:10},'eat'],
 stew:['焖豆子','热腾腾的红烩豆子。',{food:48,health:8,hp:6},'eat'],
 tea:['野莓果茶','一杯温热的果茶。',{water:48,energy:19,health:6},'drink']
};
const cookbook={roast:[{potato:1},.33],soup:[{potato:1,carrot:1,water:1},.65],stew:[{tin:1,carrot:1},.5],tea:[{berry:1,water:1},.25]};
const statNames={hp:'生命',health:'健康',food:'饱腹',water:'水分',energy:'精力'};
const houseNames=['红瓦农舍','花窗小屋','果园小屋','井边人家','白桦小屋','钟楼东舍','村东老宅','教堂侧屋','风铃小院','山坡农舍','松林小屋','麦田西舍','谷仓小屋'];
function freshLife(){return {time:departure32,hp:72,health:80,food:48,energy:54,water:58,bag:{bread:1,water:1,bandage:1},stores:{},burn:{},flags:{},room:-1,home:null,days:0,meals:0,visits:{},trek:0,bleeding:false,trail32:[]}}
let life=freshLife(),canSave=true;
const indoors=()=>life.room>=0, hourOfDay=()=>life.time%24, dayNumber=()=>1+Math.floor(life.time/24), hpMax=()=>Math.round(40+life.health*.6);
const two=n=>String(n).padStart(2,'0'), timeStr=t=>two(Math.floor((t*60+1e-5)/60)%24)+':'+two(Math.floor(t*60+1e-5)%60);
const dayPart=h=>h<5?'深夜':h<7?'破晓':h<11?'清晨':h<15?'正午':h<17?'午后':h<19.5?'黄昏':h<22?'夜晚':'深夜';
const until=h=>(h-hourOfDay()+24)%24||24;
function units(id){return id==='wood'?2:1}
function loadOf(obj=life.bag){return (obj===life.bag?spareLoad34():0)+Object.entries(obj).reduce((a,[k,n])=>a+units(k)*n,0)}
function getQty(id){return life.bag[id]||0}
function changeQty(id,n){mealChange34(id,n);const q=getQty(id)+n;if(q>0)life.bag[id]=q;else delete life.bag[id]}
function gains(delta){
 for(const k of ['food','water','energy','health','hp'])life[k]=clamp(life[k]+(delta[k]||0),0,k==='hp'?hpMax():100);
}
function eatOne(id){
 const v=supplies[id]?.[2];
 if(!v||!getQty(id))return false;
 swallow34(id);changeQty(id,-1);gains(v);
 if(id==='bandage')life.bleeding=false;
 if(id in cookbook){life.flags.meal=true;life.meals++}
 return true
}
function tickLife(hours,mode='idle'){
 if(isDead32())return false;
 if(life.hp<=0){die32(life.bleeding?'重伤失血':'伤重不治');return false}
 const sleep=mode==='sleep',run=mode==='run',walking=mode==='walk';
 while(hours>1e-7){
  const dh=Math.min(hours,.05),climate=thermalStep34(dh,mode),extra=run?1.55:walking?1.16:1;
  const hungry=life.food<17,thirst=life.water<17,tired=life.energy<14&&!sleep;
  const harm=climate.health+(hungry?1.5:0)+(thirst?2:0)+(tired?1.35:0);
  const exhausted=life.energy<1&&!sleep;
  const severe=climate.hp+(life.food<1?2.4:0)+(life.water<1?3.2:0)+(life.health<10?3:0)+(exhausted?1.8:0)+(life.bleeding?5.5:0);
  const cause=climate.hp?climate.cause:life.bleeding?'重伤失血':life.water<1?'脱水':life.food<1?'饥饿':exhausted?'体力耗尽':'身体衰竭';
  const safe=life.food>25&&life.water>25;
  gains({food:-dh*(sleep?1.35:3.45*extra),water:-dh*((sleep?1.55:3.95*extra)+climate.water),energy:dh*((sleep?12:run?-8:walking?-5:-3.55)-climate.energy),
    health:dh*(harm?-harm:sleep&&safe?1.33:0),hp:dh*(severe?-severe:sleep&&safe?3.5:0)});
  life.time+=dh;hours-=dh;
  if(life.hp<=0){die32(cause);return false}
  if(rate>1&&!task&&(body34().temp<35||body34().temp>=38.5)){
   rate=1;say(comfort34(body34().temp)+' · 已恢复正常时间。'+advice34(),4)
  }
  if(task?.kind==='wait'||task?.kind==='sleep'){
   const b=body34(),cold=b.temp<34.65,hot=b.temp>39;
   if(cold||hot||sleep&&task.stop?.kind==='camp'&&!burnLeft(task.stop)){
    task.interrupt=cold?'太冷了，先找火源取暖。':hot?'太热了，先换件薄衣服。':'营火熄灭，兔兵醒来了。';
    return false
   }
  }
 }
 return true
}
function burnLeft(s){const h=s?(life.burn[s.id]||0)-life.time:0;return h>1e-7?h:0}
function stoke(s){
 const left=burnLeft(s),n=left?1:2;
 if(getQty('wood')<n||left>=12)return false;
 changeQty('wood',-n);if(!left)march35().fires++;body34().fuel[s.id]=0;(body34().ignited??={})[s.id]=life.time;life.burn[s.id]=life.time+Math.min(12,left+(left?3:6));life.flags.fire=true;return true
}
function possible(s,id){
 const [cost,h]=cookbook[id];return burnLeft(s)>=h&&Object.entries(cost).every(([k,n])=>getQty(k)>=n)
}
function prepareMeal(s,id){
 if(!possible(s,id))return false;
 const [cost,h]=cookbook[id];for(const [k,n] of Object.entries(cost))changeQty(k,-n);
 if(!tickLife(h))return false;
 if(!burnLeft(s)&&s.kind==='camp'&&!(s.id in life.burn)){
  for(const [k,n] of Object.entries(cost))changeQty(k,n);
  say('火被雨浇灭了，食材已收回。');return false
 }
 changeQty(id,1);heatMeal34(id);life.flags.cooked=true;return true
}
function contents(s){
 const old=life.stores[s.id],daily=s.daily?dayNumber():0;
 if(!old||old.date!==daily)life.stores[s.id]={date:daily,items:{...s.loot}};
 return life.stores[s.id].items;
}
function collect(s,only){
 const src=contents(s),got=[];
 for(const [k,n] of Object.entries(src)){
  if(only&&k!==only)continue;
  const take=Math.min(n,Math.floor((capacity-loadOf())/units(k)));
  if(take<=0)continue;
  changeQty(k,take);src[k]-=take;
  if(!src[k])delete src[k];got.push(supplies[k][0]+' ×'+take);
 }
 if(got.length&&indoors())life.flags.search=true;
 return got
}
function remember(newRun=false){
 if(combat.range||isDead32()||(newRun!==true&&!ownsRun32()))return;
 if(life.hp<=0){die32(life.bleeding?'重伤失血':'伤重不治');return}
 storeAmmo();saveField31();
 try{
  const p={x:player.x,z:player.z,heading:vAngle(player.heading),rot:vAngle(rig.targetRot),pitch:rig.targetPitch,carry:survey33?.carry??params.carry,sound:params.sound};
  writeRun32({life,p,look:confirmedLook34(),lastJourney:lastJourney32},newRun===true);
 }catch{canSave=false}
}
function restore(){
 try{
  const r=JSON.parse(localStorage.getItem(SAVE)||localStorage.getItem('homebound.p3.0')||localStorage.getItem('homebound.p2.1'));
  run32=r?.run||'';
  if(r?.ending){
   ending32=r.ending;params.sound=r.sound!==false;updateToggles();return true
  }
  if(r?.version!==2||!r.life?.bag||!Number.isFinite(r.life.time)||!Number.isFinite(r.p?.x)||!Number.isFinite(r.p.z))return false;
  life={...freshLife(),...r.life};
  delete life.fainted;
  lastJourney32=r.lastJourney;
  if(r.look)setLook32(r.look);
  const p=r.p;Object.assign(player,{x:p.x,z:p.z,y:indoors()?0:floorAt(p.x,p.z),heading:p.heading});
  rig.rot=rig.targetRot=p.rot;rig.pitch=rig.targetPitch=p.pitch;
  params.carry=!!r.life.loadout&&p.carry;params.sound=p.sound;updateToggles();return true;
 }catch{return false}
}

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

// P2 • A painted sky matched to the village materials. No additional render pass.
// Keep the P1 geometry and placement stream intact, including its travelling clouds.
let updateVillageLight;
// X is east and -Z north. The disk and cast shadows share one solar azimuth.
function daylightVector33(hour){
 const t=clamp((hour-5)/14,0,1)*PI;
 return V(cos(t),.15+.76*sin(t),.54*sin(t)).normalize()
}
const polaris33=V(0,.345,-1).normalize();
function initDaylight(){
 const C=h=>new T.Color(h);
 const sunsets=[
 // hour, low sky, mid sky, high sky, cloud shade, cloud light, haze, ridges,
 // sunlight, skylight, bounce, direct, ambient, colour grade, silver fill, ground lift, ink
 [12,0xfaf6cd,0x5cd0fd,0x279ff7,0xc9e3f1,0xfffcef,0xfff5d8,0xffffff,
  0xfff5e9,0xfff9ee,0xffd8b8,.63,.497,0xffffff,0,0x100903,0x50341f],
 [15.9,0xfff0bc,0x70d0fe,0x338ff0,0xc4d3ec,0xfffbe8,0xffedce,0xfff9ee,
  0xffebc9,0xfff6ee,0xffc59e,.685,.493,0xfff5e8,0x070508,0x160a04,0x503122],
 [17.45,0xffc982,0xffcb91,0x7087df,0xcb91ae,0xffeeaf,0xffd39f,0xffc5bd,
  0xffbe69,0xffe4e0,0xf49272,.835,.488,0xffc693,0x0e0414,0x241112,0x593031],
 [18.38,0xff9b6c,0xff9993,0x5658bb,0xad669b,0xffc985,0xeea58c,0xec91ac,
  0xff9261,0xe6c0ed,0xdc7c9d,.795,.435,0xd48c83,0x1b0931,0x28112c,0x4e2541],
 [19.06,0xf5888b,0xb678c3,0x383e94,0x774c96,0xffb595,0xaf7da8,0x996fb0,
  0xff8160,0xacb6fc,0xb572bb,.487,.423,0x895e7f,0x1c1552,0x1d1133,0x301f41],
 [19.8,0x9588cc,0x7469b6,0x272c7a,0x473e80,0xb69acf,0x6e66ab,0x615797,
  0xb69fe9,0x8aaaf7,0x98629e,.291,.424,0x473975,0x251e53,0x110d32,0x21183a],
 [20.6,0x7673b6,0x354e9a,0x121c59,0x24316b,0x687dc1,0x3e548e,0x34498e,
  0x8bc9ff,0x98b5ff,0x877dbf,.31,.425,0x273566,0x192a62,0x090e26,0x0c1731],
 [22.5,0x5b72b8,0x263e82,0x0b134b,0x1d295f,0x536eaf,0x334c81,0x2e4685,
  0x94d8ff,0x9bbfff,0x847abd,.32,.43,0x213263,0x18275f,0x080e22,0x0c132d],
 [24,0x5b72b8,0x263e82,0x0b134b,0x1d295f,0x536eaf,0x334c81,0x2e4685,
  0x94d8ff,0x9bbfff,0x847abd,.32,.43,0x213263,0x18275f,0x080e22,0x0c132d]
 ].map(row=>row.map((v,i)=>i===0||i===11||i===12?v:C(v)));
 const palette=sunsets[0].map(v=>typeof v==='number'?v:v.clone());
 const haze=new T.FogExp2(0xfff5d8,.0079);
 const U={...skyFX34};
 rainCurtain34();
 for(const [key,i] of Object.entries({dLow:1,dMiddle:2,dTop:3,dCloudA:4,dCloudB:5,dTint:13,dSilver:14})){
   U[key]={value:palette[i]};
 }
 for(const k of ['dTime','dNight','dDusk','dSkyPx'])U[k]={value:0};
 for(const k of ['dSun','dMoon','dKey'])U[k]={value:V()};
 const crests=[],birds=[],puffs=[],grain=new Set();
 let globe,clouds,creek,floor;
 scene.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material,g=o.geometry;
   if(g.parameters?.radius===290&&m.isShaderMaterial)globe=o;
   if(g.parameters?.radius===1&&m.isShaderMaterial&&o.parent.children.length===5)clouds=m;
   if(o.position.y===-1.04&&m.isShaderMaterial&&m.uniforms.tick)creek=m;
   if(m.isMeshBasicMaterial&&!m.fog&&m.vertexColors&&g.attributes.position.count===386)crests.push(m);
   if(m.isMeshBasicMaterial&&m.alphaTest===.42&&o.renderOrder===2)grain.add(m);
   if(m.isMeshBasicMaterial&&m.color.getHex()===0x43586c&&g.attributes.position.count===5)birds.push(o);
   if(m.isMeshBasicMaterial&&m.transparent&&m.color.getHex()===0xc5c8bf)puffs.push(m);
   if(m.isMeshLambertMaterial&&m.map?.image===linen)floor=m;
 });
 const skyUniforms='uniform float dTime,dNight,dDusk;uniform vec3 dSun,dMoon;';
 if(globe){
  // Draw behind opaque geometry while skipping sky shading for covered pixels.
  globe.renderOrder=4;
  const m=globe.material;
  Object.assign(m.uniforms,U);
  m.fragmentShader=scalarFX34+noiseFX34+skyUniforms+`
   varying vec3 v;uniform vec3 dLow,dMiddle,dTop,dCloudA,dCloudB;
   void main(){
    vec3 q=normalize(v);
    float y=q.y;
    vec3 col=mix(dLow,dMiddle,smoothstep(-.054,.181,y));
    col=mix(col,dTop,smoothstep(.125,mix(.63,.43,max(dNight,dDusk)),y));
    float d=length(q-dSun);
    float day=1.-smoothstep(.43,.98,dNight);
    vec3 halo=mix(vec3(.147,.064,.014),vec3(.33,.19,.035),dDusk);
    col+=day*halo*(exp(-d*6.)+.36*exp(-d*23.));
    col=mix(col,mix(vec3(1.,.945,.639),vec3(1.,.975,.817),dDusk),
      day*(1.-smoothstep(.042+.009*dDusk,.044+.009*dDusk,d)));
    // A four-point North Star over the northern skyline.
    vec3 ns=normalize(vec3(0.,.345,-1.));
    vec2 starPos=abs(q.xy-ns.xy);
    float star=length(q-ns);
    if(star<.043){
     float rays=exp(-480.*min(starPos.x,starPos.y)-64.*star);
     col+=vec3(1.,.93,.67)*dNight*(rays+1.5*exp(-star*136.));
    }
    float r=length(q-dMoon);
    col+=dNight*vec3(.30,.42,.54)*(.62*exp(-r*7.5)+.5*exp(-r*28.));
    vec2 p=(q-dMoon).xy*27.;
    float sea=.06*(1.-smoothstep(.19,.27,length(p-vec2(-.33,.26))))+
              .045*(1.-smoothstep(.11,.155,length(p-vec2(.27,-.46))))+
              .035*(1.-smoothstep(.08,.14,length(p-vec2(-.57,-.18))));
    col=mix(col,vec3(1.,.99,.866)-sea*dNight,dNight*(1.-smoothstep(.036,.038,r)));
    // Broad, staggered banks of cloud break apart above the travelling puffs.
    if(dCover>.065||dMist>.01){
     vec2 u=q.xz/(max(0.,q.y)+.26)*2.1-vec2(1.,.23)*(.011*dTime+.044*drift34);
     float n=.63*field34(u)+.28*field34(2.36*u)+.09*field34(5.5*u);
     float soft=smoothstep(.3,.73,n);
     float bank=smoothstep(.55,.86,n+dCover*.51);
     vec3 folds=mix(dCloudA,dCloudB,.14+.71*soft);
     float opacity=max(.91*smoothstep(.49,.84,dCover),bank*smoothstep(.0,.48,dCover));
     col=mix(col,folds,opacity);
     col=mix(col,dHorizon,(1.-smoothstep(.02,.54,y))*min(.87,.52*dCover+.77*dMist));
    }
    gl_FragColor=vec4(col,1.);
   }`;
 }
 if(clouds){
  Object.assign(clouds.uniforms,U);
  clouds.fragmentShader=scalarFX34+`varying vec3 N;uniform vec3 dCloudA,dCloudB;uniform float dDusk;
   void main(){vec3 n=normalize(N);
    vec3 col=mix(dCloudA,dCloudB,smoothstep(-.85,.31,n.y));
    col+=dDusk*vec3(.14,.061,.006)*smoothstep(.5,.92,n.y);
    col=mix(col,dHorizon,min(.95,.24*dCover+.69*dMist));
    gl_FragColor=vec4(col,1.);}`;
 }
 if(creek){
  Object.assign(creek.uniforms,U);
  creek.fragmentShader=scalarFX34+rippleFX34+'uniform vec3 dMiddle;uniform float dDusk,dNight;\n'+creek.fragmentShader.replace(
   'gl_FragColor=vec4(base,1.);',`
   float glint=smoothstep(.84,1.14,ripple);
   vec3 reflection=mix(vec3(.69,.45,.51),dMiddle,.32);
   base=mix(base,mix(reflection,vec3(1.,.829,.56),glint),dDusk*.69);
   base=mix(base,vec3(.071,.191,.368)+.29*dMiddle+vec3(.39,.52,.64)*glint+.037*ripple,dNight);
   base=mix(base,dMiddle,.21*dCover);
   if(dRain>.01)base+=vec3(.67,.83,.92)*ring34(v.xz*1.58)*(.57-.31*dNight);
   float distance34=gl_FragCoord.z/gl_FragCoord.w;
   float density34=.014*dRain+.037*dMist;
   base=mix(base,dHorizon,1.-exp(-density34*density34*distance34*distance34));
   gl_FragColor=vec4(base,1.);`);
 }
 // Both the wheat's wind deformation and the house cutaway are needed in every season.
 function tintMaterial(m,isLand){
   const previous=m.onBeforeCompile,oldKey=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>oldKey+'-sky-'+isLand;
   m.onBeforeCompile=(s,r)=>{
     previous.call(m,s,r);Object.assign(s.uniforms,U);
     s.vertexShader=s.vertexShader.replace(scalarFX34,scalarFX34+shadowFX34+'uniform vec3 dKey;uniform float dDusk; varying float dLight;\n').replace('#include <project_vertex>',`
       dLight=passing34(position.xz);
       ${isLand?'dLight*=1.+dDusk*(.365*max(0.,dot(normal,dKey))-.091);':''}
       #include <project_vertex>`);
     s.fragmentShader='uniform vec3 dTint,dSilver;varying float dLight;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       float glow=dot(diffuseColor.rgb,vec3(.32,.55,.13));
       diffuseColor.rgb=diffuseColor.rgb*dTint*dLight+glow*dSilver;`);
   };
 }
 // Fade the distant painted hills into the rain instead of leaving a dark
 // silhouette behind trees that have already disappeared in valley fog.
 for(const m of crests)m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.fragmentShader=scalarFX34+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb=mix(diffuseColor.rgb,dHorizon,clamp(.32*dCover+.47*dRain+.77*dMist,0.,.98));`)
 };
 wetSurface34(floor,U);
 wetSurface34(plankMat,U,true);
 tintMaterial(landscapeMat,true);
 for(const m of grain)tintMaterial(m,false);
 // Two point batches. They have a private generator independent of the map seed.
 let rng=75719;
 const random=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296};
 function sparks(stars){
   const g=new T.BufferGeometry(),positions=[],phases=[];
   for(let i=0;i<(stars?1160:435);i++){
     if(stars){
       const a=random()*TAU,y=.056+random()*.942,d=267*Math.sqrt(1-y*y);
       positions.push(cos(a)*d,267*y,sin(a)*d);
     }else{
       const x=random()*130-65,z=random()*152-106;
       if(pathDist(x,z)<.8)continue;
       positions.push(x,land(x,z)+.78+random()*1.87,z);
     }
     phases.push(random()*TAU,random());
   }
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('phase',new T.Float32BufferAttribute(phases,2));
   const mat=new T.ShaderMaterial({
    uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:scalarFX34+`attribute vec2 phase;uniform float dSkyPx,dTime,dNight;
     uniform vec3 dMoon;varying float shine;
     void main(){
      vec3 p=position;
      float pulse=.5+.5*sin(phase.x+dTime*(.8+phase.y*1.45));
      ${stars?'':'p+=vec3(.69*sin(phase.x+dTime*.33),.38*cos(dTime*.8+phase.x),.91*cos(phase.x+dTime*.43));'}
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      ${stars?`
       gl_PointSize=clamp(dSkyPx*(1.9+4.4*phase.y*phase.y),1.6,10.);
       shine=dNight*(.51+.43*pulse)*smoothstep(.043,.098,length(p/267.-dMoon));
      `:`
       float z=-view.z;
       gl_PointSize=clamp(146.*dSkyPx/max(z,1.),3.,29.);
       shine=dNight*pulse*pulse*smoothstep(1.3,3.,z)*(1.-smoothstep(15.,33.,z));
      `}
      shine*=1.-smoothstep(.28,.76,max(dCover,dMist));
     }`,
    fragmentShader:`varying float shine;
     void main(){
       float a=length(gl_PointCoord-.5)*2.;
       float light=1.-smoothstep(.12,.56,a)+.21*(1.-smoothstep(.17,.96,a));
       gl_FragColor=vec4(${stars?'vec3(.935,.969,1.)':'vec3(1.,.949,.382)'},light*shine);
     }`
   });
   const o=new T.Points(g,mat);o.frustumCulled=false;
   (stars&&globe?globe:world).add(o);
   return o
 }
 const stars=sparks(true),flies=sparks(false);
 const moonLight=V(),amber=V(),lightAim=V();
 const cloudGrade={
   1:0xe6f0e5,2:0xa8c8dc,3:0x7098bb,4:0x8caaca,5:0xe8f2ee,6:0xd5e1de,
   7:0xbacddd,8:0xd3ecff,9:0xe6f3ff,10:0xfbd8b9,13:0xe2eaf9,14:0x03101b,16:0x414049
 };
 for(const i in cloudGrade)cloudGrade[i]=C(cloudGrade[i]);
 const dawn34=C(0xfff1d8),cool34=C(0x9fb7ce),night34=C(0x37507a);
 updateVillageLight=(hour,t,inside)=>{
   if(inside){stars.visible=flies.visible=false;return}
   const w=outdoor34();
   updateAir34(w,t);
   scene.fog=haze;
   const h=((hour%24)+24)%24,mirror=h<12?24-h:h;
   let k=1;while(k<sunsets.length-1&&mirror>sunsets[k][0])k++;
   const a=sunsets[k-1],b=sunsets[k],f=sm(a[0],b[0],mirror);
   for(let j=1;j<palette.length;j++){
     if(j===11||j===12)palette[j]=mix(a[j],b[j],f);
     else palette[j].copy(a[j]).lerp(b[j],f)
   }
   const night=sm(18.65,20.59,mirror);
   const gold=sm(15.9,18.1,mirror)*(1-sm(18.8,20.4,mirror))*(1-.8*w.cloud);
   const shade=clamp(.91*w.cloud+.09*w.rain,0,1);
   // Retain the honey-coloured horizon and warm bounce from the wheat.
   for(const i in cloudGrade)palette[i].lerp(cloudGrade[i],shade*(1-night));
   palette[6].lerp(cool34,(1-night)*w.rain*.69).lerp(night34,night*shade*.67);
   palette[6].lerp(dawn34,w.mist*(1-night)*.73);
   U.dHorizon.value.copy(palette[6]);
   palette[11]*=1-(.69-.43*night)*shade;
   palette[12]+=(.224-.144*night)*shade+.041*w.mist;
   const nightArc=clamp(((h<12?h+24:h)-19)/10,0,1);
   amber.copy(daylightVector33(h));
   U.dSun.value.copy(amber);
   U.dSun.value.y-=.45*sm(18.8,19.8,mirror);U.dSun.value.normalize();
   U.dMoon.value.set(.261+.079*cos(PI*nightArc),.168+.116*sin(nightArc*PI),-1).normalize();
   U.dTime.value=t;U.dNight.value=night;U.dDusk.value=gold;
   U.dSkyPx.value=clamp((typeof renderer==='undefined'?840:renderer.domElement.height)/840,.6,2);
   stars.visible=flies.visible=night>.015;
   const here=indoors()&&life.home?life.home:player;
   const valley=1-sm(3,28,Math.abs(here.z-river(here.x)));
   haze.color.copy(palette[6]);haze.density=.0079+.0016*night+.0014*gold+
     .003*w.cloud+.014*w.rain+w.mist*(.031+.009*valley);
   for(const m of crests)m.color.copy(palette[7]);
   for(const o of birds){o.visible=night<.6&&w.rain<.14;o.material.color.setHex(0x43586c).lerp(palette[16],gold+night*(1-gold))}
   for(const m of puffs)m.color.setHex(0xc5c8bf).multiply(palette[7]);
   contourMat.color.copy(palette[16]);
   if(floor)floor.emissive.copy(palette[15]);
   // Preserve the original midday legibility. Lengthen and turn the cast shadows
   // before dusk, then let moonlight take over after the sun reaches the hills.
   amber.y=Math.max(.38,amber.y);amber.normalize();
   moonLight.set(28,38,-22).normalize();
   lightAim.copy(amber).lerp(moonLight,night).normalize();
   U.dKey.value.copy(lightAim);
   sun.target.position.set(Math.round(hero.position.x*5)/5,0,Math.round(hero.position.z*5)/5);
   sun.position.copy(sun.target.position).addScaledVector(lightAim,60);
   sun.color.copy(palette[8]);sun.intensity=palette[11];
   sky.color.copy(palette[9]);sky.groundColor.copy(palette[10]);sky.intensity=palette[12];
 };
}
function daylight(hour,t,inside){updateVillageLight(hour,t,inside)}

// A single off-axis view spans both rear sashes. Their UVs sample two separate
// openings on the same projection plane, including the gap behind the chimney.
function makeFarmWindows(parent){
 const centres=[-5.69,5.22],y=3.67,z=-5.8,w=3.2,h=3.08;
 const separation=centres[1]-centres[0],span=separation+w,mid=(centres[0]+centres[1])/2;
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false});
 target.texture.generateMipmaps=false;
 const material=new T.MeshBasicMaterial({map:target.texture,fog:false});
 // Rain clings to the glass independently of the view through it. Keep the
 // projection intact, bending only tiny patches of the exterior texture.
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyFX34);
  s.fragmentShader=scalarFX34+noiseFX34+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(dRain>.01){
    vec2 glass34=vUv*vec2(33.,7.);
    float column34=seed34(vec2(floor(glass34.x),13.));
    glass34.y+=column34*4.+phase34*.46*smoothstep(.47,.99,column34);
    float n34=seed34(floor(glass34));
    vec2 r34=fract(glass34)-vec2(.29+.42*n34,.5);
    r34.y*=.73;
    float bead34=1.-smoothstep(.046,.097,length(r34));
    float glint34=1.-smoothstep(.013,.041,length(r34-vec2(-.025,.035)));
    vec3 refract34=texture2D(map,vUv+r34*vec2(.048,.191)).rgb;
    vec3 drop34=refract34*.77+vec3(.084,.147,.16)+glint34*.54;
    diffuseColor.rgb=mix(diffuseColor.rgb,drop34,bead34*smoothstep(.0,.19,dRain*.91-n34*.7));
   }`)
 };
 const panes=centres.map(x=>{
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,(x-centres[0]+uv.getX(i)*w)/span);
  const pane=new T.Mesh(g,material);pane.position.set(x,y,z);parent.add(pane);
  return pane
 });
 const eye=new T.PerspectiveCamera(),clip=new T.Frustum(),view=new T.Matrix4();
 const lastPos=V();
 let last=-Infinity,lastHour=-1;
 function invalidate(){last=-Infinity}
 function project(farm){
  const {x,a,s,sy}=farm;
  // The exterior rear windows are 4.74*s apart. Map the indoor camera to
  // that scale and put the near plane just beyond the outer shutters.
  const k=4.74*s/separation,cam=camera.position;
  const dx=(cam.x-mid)*k,near=Math.max(.15,(cam.z-z)*k);
  const dz=near-4.095*s;
  // The indoor follow camera floats well above a person's eye level. Dampen
  // its vertical excursion so the road stays visible as the player approaches.
  const dy=(cam.y-y)*k*.33;
  eye.position.set(x+dx*cos(a)+dz*sin(a),land(x,farm.z)+1.916*sy+dy,farm.z+dz*cos(a)-dx*sin(a));
  eye.rotation.set(0,a,0);
  eye.near=near;eye.far=360;
  eye.projectionMatrix.makePerspective(-span*k/2-dx,span*k/2-dx,h*k/2-dy,-h*k/2-dy,near,eye.far);
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  eye.updateMatrixWorld();
 }
 function draw(farm,hour,t,dt){
  if(!farm||camera.position.z<z+.03)return;
  const moved=lastPos.distanceToSquared(camera.position)>.00002;
  if(t-last<(moved?1/40:1/12)&&Math.abs(hour-lastHour)<.025)return;
  clip.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const pane of panes)pane.updateWorldMatrix(true,false);
  if(!panes.some(p=>clip.intersectsObject(p)))return;
  project(farm);
  const width=[1280,960,704][quality];
  target.setSize(width,Math.round(width*h/span));
  const prev=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled,visible=hero.visible;
  try{
   // Reuse the actual landscape, animated objects, fire and guards. This
   // pass does not advance the simulation or render the interior recursively.
   hero.visible=houseRoot.visible=false;
   for(const n of outdoors)n.visible=true;
   roomLight.intensity=emberLamp.intensity=0;
   for(const fn of moving)fn(t,dt,eye);
   daylight(hour,t,false);villageFrame(hour,farm);
   for(const f of activeFires)if(!f.indoor)f.advance(t,burnLeft(f.pos)>0?1:0,false);
   for(const e of front31.ai.units){
    const actor=front31.actors[e.id].actor,root=actor.root;
    root.visible=e.hp>0&&sq(e.x-farm.x)+sq(e.z-farm.z)<6400;
    if(!root.visible)continue;
    root.position.set(e.x,e.y,e.z);root.rotation.y=e.yaw;
   }
   renderer.shadowMap.enabled=false;
   renderer.setRenderTarget(target);
   renderer.render(scene,eye);
   last=t;lastHour=hour;lastPos.copy(camera.position);
  }finally{
   renderer.setRenderTarget(prev);renderer.shadowMap.enabled=shadows;
   for(const n of outdoors)n.visible=false;
   for(const a of front31.actors)a.actor.root.visible=false;
   scene.fog=null;hero.visible=visible;houseRoot.visible=true
  }
 }
 return {centres,panes,draw,invalidate,eye}
}

// The farm is a cutaway set. The door opens onto a small yard; only the
// glazed windows render the live village. All scenery is batched once with
// the room, independent of the procedural outdoor random stream.
function cottageYard351(B,O){
 const turf=new T.MeshLambertMaterial({vertexColors:true});
 const horizon=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide});
 const slab=(x,y,z,w,h,d,c,t=0)=>B(x,y,z,w,h,d,c,0,[0,t,0],turf);
 const bush=(x,y,z,w,h,d,c)=>O(x,y,z,w,h,d,c,0,null,turf);
 // A large painted sky, distant tree break and ground plane close the set
 // even above the short cutaway walls on a tablet in portrait orientation.
 O(0,0,0,78,65,78,0xa7dcf1,0,null,horizon);
 slab(0,-.65,0,150,.18,150,0x9eb75d);
 for(let i=0;i<38;i++){
  const t=TAU*i/38,x=sin(t)*29,z=cos(t)*29;
  bush(x,-1,z,8,5.4+2*sin(i*4.61),8,0x9ac49b);
  bush(x*.71,-1.1,z*.71,3.85,3.66+.82*sin(i*7.3),3.85,0x729751)
 }
 // Stone footing, shade under the open front and two steps to the path.
 slab(0,-.527,0,17.8,.085,13.7,0x758943);
 slab(0,-.426,0,16.73,.29,12.73,0x9c8065);
 for(const side of [-1,1]){
  for(let i=0;i<5;i++)slab(side*(2.45+1.27*i),-.31,6.39,1.21,.33,.34,i%2?0xbc9e77:0xcbb38c);
  for(let i=0;i<9;i++)slab(side*8.4,-.31,i*1.37-5.45,.33,.34,1.31,i%2?0xb1936e:0xc9b08a)
 }
 slab(0,-.49,18,2.87,.13,22,0xd8b675);
 for(let i=0;i<2;i++){
  const z=6.45+i*.54;
  slab(0,-.36-i*.093,z,3.44+i*.27,.38-i*.17,.6,0x9b7b56);
  for(let j=-1;j<=1;j++)slab(j*(1.11+i*.1),-.14-i*.19,z,1.085+i*.1,.112,.59,j?0xe4c995:0xeed4a8)
 }
 for(let i=0;i<10;i++)slab(.16*sin(i*2),-.415,7.6+.73*i,1.45+.36*sin(i*1.2),.043,.62,0xe8cf99,.12*sin(i*1.8));
 for(const s of [-1,1]){
  for(let i=0;i<9;i++){
   const x=s*(2.36+i*.746),z=6.87+.32*sin(i*4);
   bush(x,-.38,z,.74,.41+.14*cos(i*5),.55,i%2?0x709837:0x8fac42);
   bush(s*9.08,-.26,i*1.67-6.4,.72,.69,.95,i%2?0x88ae48:0x6b952e);
   for(let j=0;j<3;j++){
    const h=.18+.15*cos(i*2+j);
    slab(x+.19*j,h*.5-.214,z+.29,.032,h+.41,.032,0x607935);
    bush(x+.19*j,h,z+.29,.089,.093,.079,(i+j)%3?0xffeac0:0xf5734c)
   }
  }
  for(let i=-4;i<=5;i++){
   slab(s*11.92,.06,i*2.2,.19,1.19,.19,0x976232);
   for(const y of [-.15,.36])slab(s*11.94,y,i*2.2+1.1,.12,.16,2.2,0xbc884a)
  }
 }
 const day=new T.Color(0xfff5e0),dusk=new T.Color(0xffbc81),night=new T.Color(0x506397);
 const twilight=new T.Color(0xfcb36e),clear=new T.Color(0xfffdfa),dark=new T.Color(0x233973);
 return (light,edge)=>{
  const cloud=outdoor34().cloud;
  turf.color.copy(night).lerp(day,light).lerp(dusk,edge*.34).multiplyScalar(1-.29*cloud);
  horizon.color.copy(dark).lerp(clear,light).lerp(twilight,edge*.44).multiplyScalar(1-.43*cloud)
 }
}

// Keep the doorway low in the frame without forcing the rabbit's feet off
// screen. On the sides, pivot inward and preserve the orbit radius rather
// than letting a clamped X value push the camera through the furniture.
function behindProp351(x,z){
 // Clear the trunk and desk when the rabbit is in the space behind
 // them. Ease up over the prop instead of jumping to a different angle.
 const ahead=x<0?.22:.7;
 return sm(x<0?4.16:3.47,x<0?5.03:4.24,Math.abs(x))*
  sm(ahead-3.9,ahead-.92,z)*(1-sm(ahead,ahead+1.5,z));
}
function frameRoom351(eye,at,x,z){
 const edge=sm(2,5.6,z),side=sm(3.1,7.1,Math.abs(x)),furniture=behindProp351(x,z);
 const pitch=clamp(rig.pitch,.29+.54*furniture,.91);
 const wide=sm(1.45,2.45,camera.aspect);
 const dist=(portrait?8.55:9.05)*mix(rig.zoom,Math.min(1.14,rig.zoom),Math.max(edge,side,wide));
 camera.fov=portrait?56:50-5*wide;
 // Aim toward the room along the optical axis. Offsetting only the
 // world Z coordinate sends the ears out of frame on narrow devices.
 const h=dist*cos(pitch),pull=.59+1.19*edge;
 const reach=h-pull;
 const dx=clamp(mix(sin(rig.rot),-.54*Math.sign(x),furniture*.84)*reach,-6.66-x,6.66-x);
 const sx=clamp(dx/reach,-1,1),sz=Math.sqrt(1-sx*sx);
 at.set(x-sx*pull,1.31,z-sz*pull);
 eye.set(x+dx,at.y+dist*sin(pitch),z+sz*reach)
}

// Restrict reverse close-ups to open angles. A wall, a wardrobe or the
// chimney must never sit between the camera and the rabbit's hands.
function roomDetail351(eye,at,dist,theta,self){
 const x=player.x,z=player.z;
 const yaw=task?.stop?.kind==='rack'?-.76:clamp(vAngle(theta),-1.04,1.04);
 const dx=clamp(sin(yaw)*dist,-6.8-at.x,6.8-at.x);
 eye.set(at.x+dx,at.y+(self?1.3:2.39),at.z+Math.sqrt(Math.max(0,dist*dist-dx*dx)));
 if(Math.abs(x)>4&&z<1&&Math.abs(eye.x)>4.4){
  eye.x=Math.sign(x)*3.72;eye.y+=.45;
  eye.z=at.z+Math.sqrt(Math.max(3,dist*dist-sq(eye.x-at.x)))
 }
 if(self){
  const lift=behindProp351(x,z);
  const yaw=mix(Math.atan2(eye.x-at.x,eye.z-at.z),-1.16*Math.sign(x),lift);
  const radius=dist*(1-.29*lift);
  eye.set(at.x+radius*sin(yaw),at.y+1.3+lift*2.32,at.z+radius*cos(yaw))
 }
}

// An open-front cottage, assembled in local coordinates and batched by finish.
// North (-Z) is the rear wall. All clearances are expressed at rabbit scale.
function makeFarmRoom(interior){
 const sites=[
  {kind:'pantry',x:-5.7,z:-3.33,fx:-5.7,fz:-4.61,y:1.4,label:'食物柜'},
  {kind:'rack',x:-2.42,z:-3.42,fx:-2.42,fz:-4.79,y:.86,label:'柴堆'},
  {kind:'hearth',x:.35,z:-3.25,fx:.35,fz:-4.8,y:.21,label:'壁炉'},
  {kind:'bed',x:3.65,z:-3.3,fx:5.18,fz:-3.3,y:1.04,label:'木床',sleepPose:{x:5.78,y:1.04,z:-2.55,yaw:Math.PI}},
  {kind:'chest',x:-4.7,z:2.16,fx:-6.15,fz:2.16,y:.95,label:'储物箱'}
 ];
 const wood=0x90502b,oak=0xb66b34,rim=0xd6924a,dark=0x56301e,gold=0xf3b248,ivory=0xffefca,brick=0xb85735,blue=0x4c8586;
 const PI=Math.PI,half=PI/2;
 const lit=makeStorybookMat(0xffffff,true);lit.vertexColors=true;
 const board=new T.MeshLambertMaterial({vertexColors:true,emissive:0x090503});
 const fabric=makeStorybookMat(0xffffff,true);fabric.vertexColors=true;
 const ink=new T.MeshBasicMaterial({color:0x4d2818,side:T.BackSide});
 const windows=makeFarmWindows(interior);
 const reflection=new T.MeshBasicMaterial({color:0xffdf86,transparent:true,opacity:.15,depthWrite:false,blending:T.AdditiveBlending});
 const wick=new T.MeshBasicMaterial({color:0xffb735});
 let batches=new Map(),owner=interior;
 const cache=new Map(),u=V(),n=V(),R=new T.Matrix4();
 const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,10,7);
 function geom(g,x,y,z,w,h,d,col,edge=.015,rot=null,mat=lit){
  if(!batches.has(mat))batches.set(mat,{p:[],n:[],c:[],i:[],e:[],j:[]});
  const a=batches.get(mat),start=a.p.length/3,ie=a.e.length/3,c=new T.Color(col);
  if(rot)R.makeRotationFromEuler(new T.Euler(...rot,'YXZ'));else R.identity();
  const attrs=g.attributes;
  for(let k=0;k<attrs.position.count;k++){
   u.fromBufferAttribute(attrs.position,k);
   n.fromBufferAttribute(attrs.normal,k);
   n.set(n.x/w,n.y/h,n.z/d).transformDirection(R);
   u.set(u.x*w,u.y*h,u.z*d);
   if(edge&&g===cube){
    const v=V(u.x+Math.sign(u.x)*edge,u.y+Math.sign(u.y)*edge,u.z+Math.sign(u.z)*edge).applyMatrix4(R);
    a.e.push(v.x+x,v.y+y,v.z+z)
   }
   u.applyMatrix4(R);
   a.p.push(u.x+x,u.y+y,u.z+z);a.n.push(n.x,n.y,n.z);a.c.push(c.r,c.g,c.b);
   if(edge&&g!==cube){u.addScaledVector(n,edge);a.e.push(u.x+x,u.y+y,u.z+z)}
  }
  for(const k of g.index.array){a.i.push(k+start);if(edge)a.j.push(k+ie)}
 }
 const B=(...args)=>geom(cube,...args),O=(...args)=>geom(ball,...args);
 function C(x,y,z,r,h,c,top=1,rot=null,edge=.014,mat=lit){
  if(!cache.has(top))cache.set(top,new T.CylinderGeometry(top,1,1,12));
  geom(cache.get(top),x,y,z,r,h,r,c,edge,rot,mat)
 }
 function put(b,m,outer){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(outer?b.e:b.p,3));
  if(!outer)for(const [key,src] of [['color',b.c],['normal',b.n]])g.setAttribute(key,new T.Float32BufferAttribute(src,3));
  g.setIndex(outer?b.j:b.i);
  const obj=new T.Mesh(g,m);owner.add(obj);
  obj.castShadow=m===lit||m===fabric;obj.receiveShadow=obj.castShadow||m===board;
  if(m===reflection)obj.renderOrder=1
 }
 const movable={};
 function finish(){
  for(const [m,a] of batches){put(a,m,false);if(a.j.length)put(a,ink,true)}
 }
 function articulated(kind,x,y,z,build){
  const original=batches;
  batches=new Map();owner=movable[kind]=group(interior,x,y,z);
  build();finish();
  for(const mesh of owner.children)mesh.position.set(-x,-y,-z);
  owner=interior;batches=original
 }
 const flat=(x,z,w,d,c,y=.008,mat=board,a=0)=>B(x,y,z,w,.006,d,c,0,[0,a,0],mat);
 const yardLight=cottageYard351(B,O);
 // Plaster and mouldings, warm skirting and wide random-length floorboards.
 B(0,-.31,0,16.66,.46,12.55,dark,.035);
 B(0,-.085,0,16.4,.10,12.35,0x754125,0,null,board);
 const colors=[0xbe7f49,0xe3a968,0xd99a57,0xce8e56,0xcd8750,0xd59556,0xe2a76c];
 for(let j=0;j<15;j++){
  const z=j*.8-5.6;
  for(let a=-8.1,k=0;a<8.09;k++){
   const len=Math.min(k?4.59:1.25+(j*7%9)*.39,8.1-a);
   B(a+len/2,-.04,z,len-.021,.08,.778,colors[(j*5+k)%7],0,null,board);
   if(len>1.2){
    for(let s of [-1,1])flat(a+.136,z+s*.204,.044,.048,0x734029,.004);
    flat(a+len*.53,z+.15*Math.sin(j*k),len*.39,.019,0xb47742,.003)
   }
   a+=len
  }
 }
 B(0,3.25,-6.17,16.62,6.56,.36,0xf8d7a3,0);
 B(0,5.98,-5.94,16.55,.38,.47,wood,.024);
 B(0,.89,-5.93,16,1.77,.18,0x93552e,0);
 for(const y of [.19,1.71])B(0,y,-5.773,16,.19,.16,oak);
 for(let i=0;i<=24;i++)B(i*.64-7.68,.88,-5.825,.59,1.4,.067,i%2?0xb77742:0xc0854c,0);
 for(const x of [-7.86,-3.61,2.23,7.86])B(x,3.05,-5.8,.34,6.2,.44,wood,.023);
 for(const s of [-1,1]){
  B(s*8.17,3.24,-1.44,.36,6.56,9.19,0xf6cf95,0);
  B(s*8.17,1.06,4.58,.36,2.17,2.94,0xf6cf95);
  B(s*8,6,-1.48,.49,.36,9.45,wood);
  B(s*7.92,.89,0,.18,1.78,12,0xbc7540);
  for(const y of [.2,1.68])B(s*7.795,y,0,.18,.19,12.09,oak);
  for(const z of [-5.77,-1.68,3.06,5.92])B(7.85*s,z>4?1.08:3.06,z,.36,z>4?2.21:6.27,.38,wood);
  B(s*4.7,.073,6.05,6.85,.22,.31,wood);
  B(s*1.39,.16,6,.22,.38,.39,oak)
 }
 // A wool rug, sawtooth hem and central hooked diamond.
 flat(0,.58,6.35,4.51,0x864727,.01);
 flat(0,.54,6.31,4.38,0xffffff,.018,fabric);
 flat(0,.54,6.08,4.16,0xf6cd8b,.027);
 flat(0,.54,5.87,3.97,0xffffff,.036,fabric);
 flat(0,.54,2.07,2.07,0xffdfa1,.043,board,PI/4);
 flat(0,.54,1.78,1.78,0xffffff,.051,fabric,PI/4);
 flat(0,.54,.88,.88,0xf7c571,.057,board,PI/4);
 for(const s of [-1,1]){
  for(let i=0;i<27;i++)flat(s*3.201,-1.55+.16*i,.21,.093,ivory,.016);
  for(let i=-5;i<=5;i++)flat(i*.46,.54+s*1.68,.16,.16,0xf5bb73,.042,board,PI/4);
  for(const x of [1.76,2.49])flat(x*s,.54,.42,.42,0xf8d194,.052,board,PI/4);
 }
 flat(0,5.22,2.6,1.27,0x77462c,.011);
 flat(0,5.22,2.45,1.12,0xba8250,.019);
 for(const x of [-1,-.88,.88,1]) flat(x,5.22,.04,1.06,0xfbd59e,.027);
 // Sashes and curtains stand in front of the shared view into the village.
 function windowAt(cx){
  for(const y of [2.13,3.52,5.21])B(cx,y,-5.65,3.43,y===3.52?.091:.184,.154,wood,.01);
  for(const x of [-1.6,0,1.6])B(cx+x,3.68,-5.65,.132,3.07,.164,oak,.01);
  B(cx,2.05,-5.55,3.67,.17,.622,rim);
  B(cx,5.45,-5.5,3.85,.103,.11,dark);
  for(const s of [-1,1]){
   C(cx+s*1.355,4.231,-5.45,.161,2.36,0xffffff,2.62,[0,0,-.12*s],.013,fabric);
   C(cx+s*1.481,2.61,-5.44,.342,1.04,0xffffff,.432,null,.015,fabric);
   C(cx+s*1.481,3.16,-5.44,.19,.157,gold);
   C(cx+s*1.481,2.221,-5.442,.332,.085,ivory,.945);
   for(const x of [-.255,0,.255])O(cx+s*1.33+x,5.125,-5.43,.294,.319,.321,0xffedd6,.011);
  }
  for(let j=-2;j<=2;j++)O(cx+.44*j,5.225,-5.476,.36,.265,.2,0xffffff,.008,null,fabric);
 }
 for(const cx of windows.centres)windowAt(cx);
 // Sunlit rectangles on the floor. Animated with daylight intensity.
 for(let i=0;i<2;i++)for(let k=0;k<2;k++)flat(-3.15+i*1.23-.26*k,-1.73+1.66*k,1.10,1.56,0xffffff,.071,reflection,.169);
 function jug(x,y,z,c,s=1){
  C(x,y+.219*s,z,.201*s,.465*s,c,1.115);
  C(x,y+.485*s,z,.209*s,.122*s,c,.731);
  C(x,y+.59*s,z,.146*s,.115*s,rim);
  C(x,y+.274*s,z,.23*s,.128*s,ivory,1,null,.004)
 }
 function plantPot(x,y,z,s){
  C(x,y+.225*s,z,.215*s,.47*s,0xca603b,1.28);
  C(x,y+.455*s,z,.311*s,.092*s,0xf1905d);
  for(let j=-2;j<=2;j++)O(x+j*.152*s,y+(.73-.075*Math.abs(j))*s,z+.141*s*Math.sin(j*3.4),.107*s,.373*s,.105*s,j%2?0x78a044:0x9ab849,.011,[0,0,-j*.545]);
  for(let j=-1;j<=1;j++)O(x+j*.205*s,y+(.99-.136*Math.abs(j))*s,z,.111*s,.11*s,.115*s,j?0xffbe33:0xf86543,.01)
 }
 plantPot(4.64,2.155,-5.36,.87);plantPot(-4.96,2.155,-5.36,.79);
 // Counter under the left window and bread basket.
 B(-5.73,.679,-5.05,3.474,1.327,1.541,wood);
 for(let j=-1;j<=1;j++){
  const x=-5.73+1.09*j;
  B(x,.712,-4.262,1.03,1.058,.098,oak);
  B(x,.712,-4.195,.809,.879,.058,rim);
  O(x,.99,-4.09,.087,.087,.087,gold,.015)
 }
 B(-5.73,1.341,-5.045,3.65,.162,1.729,0xd78d48,.025);
 jug(-6.99,1.431,-5.12,blue,1.28);jug(-6.603,1.431,-4.69,0xb75330,.925);
 jug(-4.364,1.431,-5.139,blue,.864);
 for(let i=0;i<3;i++)O(-5.59,1.515+i*.101,-4.927,.751+i*.031,.111,.543,0xd49035,.013);
 articulated("pantry",-5.59,1.697,-4.927,()=>{
 for(let i=-1;i<=1;i++){
  const x=-5.617+i*.312;
  O(x,1.936,-4.624,.178,.171,.171,i?0xe84424:0x99bd2c,.01);
  O(x+.064,2.098,-4.624,.089,.039,.054,0x639039,.007,[0,0,.52])
 }
 O(-5.71,2.08,-5.106,.682,.289,.27,0xffbb57,.016,[0,0,.191]);
 for(let j=-1;j<=1;j++)O(-5.687+j*.258,2.209+j*.051,-4.91,.046,.123,.037,0xffdc8f,0,[0,0,.51]);
 });
 // Dark firebox framed by limestone voussoirs and a ticking clock.
 B(.35,3.103,-5.75,3.316,6.18,.456,0xc27248,.016);
 B(.35,1.46,-5.435,2.441,2.938,.145,0x402321,.014);
 B(.35,.098,-4.868,3.65,.213,2.15,0x956045,.019);
 for(const s of [-1,1]){
  for(let j=0;j<5;j++)B(.35+s*1.397,.485+j*.475,-4.979,.612,.441,1.346,j%2?0xe0b183:0xecc592,.012);
  for(let j=0;j<6;j++)B(.35+s*(1.241-(j%2)*.2),3.92+j*.32,-5.48,j%2?.79:.644,.28,.081,0xda8f55,.008)
 }
 for(let j=-4;j<=4;j++){
  const a=j*.301;
  B(.35+1.384*Math.sin(a),2.284+.825*Math.cos(a),-4.979,.413,.58,1.35,j===0?ivory:0xeac093,.013,[0,0,-a*.78])
 }
 B(.35,3.523,-5.03,3.765,.255,1.684,wood,.023);
 B(.35,3.677,-5.03,3.916,.12,1.741,oak);
 jug(1.605,3.747,-4.91,blue,.994);jug(1.09,3.747,-4.903,0x9a4441,.65);
 C(.35,4.779,-5.29,.787,.237,dark,1,[half,0,0]);
 C(.35,4.779,-5.125,.673,.161,ivory,1,[half,0,0]);
 for(let j=0;j<12;j++)B(.35+.545*Math.sin(j*PI/6),4.779+.545*Math.cos(j*PI/6),-5.026,.061,.12,.027,wood,0,[0,0,-j*PI/6]);
 const hands=[.312,.467].map(len=>{
  const hand=group(interior,.35,4.779,-4.977);
  const m=new T.Mesh(new T.BoxGeometry(.058,len,.065),new T.MeshBasicMaterial({color:dark}));
  m.position.y=len*.411;hand.add(m);return hand
 });
 const candles=[[-.937,3.747,-4.885],[-.532,3.747,-4.826],[3.241,1.24,-5.04],[5.863,1.427,2.67]];
 for(let j=0;j<candles.length;j++){
  const [x,y,z]=candles[j],h=j%2?.335:.519;
  C(x,y+.058,z,.19,.114,gold);C(x,y+.1+h/2,z,.119,h,ivory);
  O(x,y+h+.21,z,.067,.132,.068,0xfff5a3,0,null,wick)
 }
 // Firewood on an iron rack.
 for(const x of [-3.304,-1.585])B(x,.658,-5.016,.123,1.276,1.069,0x593c30);
 articulated("rack",-2.42,.065,-5.02,()=>{
 for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
  const x=-2.935+i*.509+j*.256,y=.32+j*.439,z=-5.055+i*.044;
  C(x,y,z,.257,1.359,wood,1,[half,0,0]);
  C(x,y,z+.683,.215,.028,0xedb270,1,[half,0,0],0);
  C(x,y,z+.71,.093,.024,0xb7773c,1,[half,0,0],0)
 }
 });
 B(-2.42,.076,-5.02,1.816,.147,1.35,dark);
 // Wrought bedposts and a thick quilt. The pillow sits under the rabbit's head.
 B(5.78,.526,-3.57,2.85,.346,4.13,wood,.02);
 B(5.78,.797,-3.56,2.671,.313,3.98,ivory,.017);
 B(5.78,.943,-3.112,2.736,.19,3.149,0xffffff,.018,null,fabric);
 B(5.78,1.03,-4.392,2.785,.101,.394,ivory,.011);
 B(5.78,1.035,-1.896,2.758,.033,.092,0xf4c57a,.006);
 B(5.78,1.034,-2.05,2.756,.035,.044,ivory,.005);
 for(const x of [4.475,7.085]){
  B(x,.758,-3.119,.156,.503,3.181,0xffffff,.013,null,fabric);
  for(const z of [-5.678,-1.405]){
   const h=z<-2?1.934:1.164;
   C(x,h*.5,z,.126,h,wood);O(x,h,z,.164,.174,.164,rim)
  }
 }
 for(let j=-2;j<=2;j++)B(5.78+j*.465,1.062,-5.677,.452,1.214,.173,j%2?oak:rim,.011);
 B(5.78,1.663,-5.661,2.58,.102,.224,wood);
 O(5.78,1.033,-4.688,1.133,.178,.528,0xfff7e8,.011);
 for(let j=-2;j<=2;j++)for(const z of [-2.452,-3.798]){
  const x=5.78+j*.458;
  flat(x,z,.22,.22,0xffdaa2,1.053,board,PI/4);
  flat(x,z,.123,.123,0xffffff,1.063,fabric,PI/4)
 }
 B(3.278,.593,-5.061,1.296,1.187,1.32,wood);
 B(3.278,1.167,-5.061,1.46,.157,1.477,rim);
 for(const h of [.348,.853]){
  B(3.278,h,-4.378,1.188,.43,.072,oak);
  O(3.278,h,-4.294,.082,.082,.064,gold)
 }
 // Trunk against the west wall. Its lid rotates around the rear hinges.
 B(-6.431,.622,2.16,1.663,1.139,2.788,wood,.025);
 B(-6.431,1.183,2.16,1.51,.047,2.579,0x3e271f);
 B(-6.431,1.219,2.16,1.293,.024,2.339,0x291b1b,0);
 for(const z of [1.312,3.008]){
  B(-5.563,.627,z,.124,1.165,.16,0x5c4333);
  for(let h of [.256,.917])O(-5.486,h,z,.039,.05,.052,gold,.005)
 }
 for(const h of [.431,.753])B(-5.596,h,2.16,.017,.031,2.666,dark,0);
 B(-5.555,.974,2.16,.14,.364,.288,gold);
 C(-5.472,.961,2.16,.056,.056,dark,1,[0,0,half]);
 articulated('chest',-7.215,1.203,2.16,()=>{
  B(-6.431,1.323,2.16,1.736,.241,2.885,oak,.021);
  B(-6.431,1.473,2.16,1.444,.126,2.865,rim,.01);
  for(const z of [1.312,3.008])B(-6.431,1.413,z,1.798,.293,.166,0x5c4333);
  B(-5.513,1.245,2.16,.126,.251,.167,gold,.015)
 });
 // A peg rail with hanging copper pans. Additional framed embroidery near the bed.
 B(-7.75,3.416,-.867,.189,.232,3.86,wood);
 for(const [z,r] of [[-2,.457],[-.916,.357],[.12,.509]]){
  C(-7.587,3.427,z,.065,.384,rim,1,[0,0,half]);
  B(-7.57,3.048,z,.094,.731,.133,dark);
  C(-7.56,2.323,z,r,.173,0xbc6233,1,[0,0,half]);
  C(-7.448,2.323,z,r*.8,.095,0xe39047,1,[0,0,half]);
 }
 B(7.731,3.563,-.153,.172,2.036,2.47,wood);
 B(7.623,3.563,-.153,.065,1.84,2.238,0xffe5b7);
 B(7.568,3.563,-.153,.031,1.526,1.973,0x8fcfca,0);
 O(7.519,3.879,.383,.04,.214,.208,0xffde84,0);
 O(7.519,3.049,-.434,.04,.251,.68,0x8fa845,0);
 O(7.453,3.007,.209,.04,.199,.625,0x70963e,0);
 B(7.41,3.384,-.593,.051,.451,.489,ivory,.009);
 B(7.404,3.65,-.593,.061,.418,.418,brick,.009,[PI/4,0,0]);
 // A small writing table with an enamel mug and a map.
 for(const x of [5.114,6.99])for(const z of [1.451,3.093])B(x,.664,z,.178,1.34,.177,wood);
 B(6.052,1.34,2.297,2.68,.174,2.256,oak,.022);
 flat(6.637,2.321,.818,2.29,0xffffff,1.438,fabric);
 for(const x of [6.317,6.95])flat(x,2.32,.04,2.276,ivory,1.444);
 B(6.635,1.139,3.451,.82,.632,.041,0xffffff,.015,null,fabric);
 flat(5.461,1.956,.896,.727,0xffe6b2,1.446,board,.24);
 for(let j=-2;j<=2;j++)flat(5.461+j*.031,1.956+j*.11,.448+.078*(j%2),.027,0x915b36,1.453,board,.24);
 C(6.696,1.492,2.519,.318,.081,ivory);
 C(6.696,1.712,2.519,.162,.348,blue,1.206);
 C(6.696,1.898,2.519,.199,.036,ivory,1,null,.006);
 C(6.696,1.921,2.519,.171,.012,dark,1,null,0);
 O(6.914,1.718,2.519,.119,.112,.038,blue,.01);
 plantPot(6.574,1.436,1.679,.852);
 C(5.838,.795,4.177,.549,.156,rim);
 for(const s of [-1,1])for(const d of [-1,1])B(5.838+.28*s,.383,4.177+.28*d,.113,.745,.114,wood,.011,[-.115*d,0,.116*s]);
 // Corner storage, brass hoops and climbing flowers.
 for(const h of [.181,.837])C(-6.987,h,4.815,.592,.119,0x534034);
 C(-6.987,.529,4.815,.572,1.058,wood);
 C(-6.987,1.074,4.815,.566,.08,oak);
 plantPot(-6.987,1.11,4.816,1.23);
 for(const [x,z,w,d] of [[-5.61,-4.9,3.82,1.97],[-2.42,-5.02,1.96,1.61],[.35,-4.9,3.824,2.38],[5.78,-3.52,3.1,4.56],[-6.431,2.16,1.97,3.095],[6.052,2.297,2.267,2.068]]){
  flat(x-.044,z+.031,w,d,0x955434,.009)
 }
 finish();
 // Faint light shafts and drifting flour dust during the day, candle bloom at night.
 function veil(points,colors,indices,color){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const mat=new T.MeshBasicMaterial({color,vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const obj=new T.Mesh(geometry,mat);obj.renderOrder=2;interior.add(obj);return mat
 }
 const halos=(()=>{
  const points=[],tint=[],indices=[];
  candles.forEach(([x,y,z],j)=>{
   const base=points.length/3,h=y+(j%2?.335:.519)+.226;
   points.push(x,h+.031,z+.094);tint.push(1,1,1);
   for(let k=0;k<14;k++){
    const a=k*PI/7,s=.646*Math.sin(a);
    points.push(x+.652*Math.cos(a),h+.84*s,z-.46*s);tint.push(0,0,0);
    indices.push(base,base+k+1,base+(k+1)%14+1)
   }
  });
  return veil(points,tint,indices,0xff9b42)
 })();
 const shafts=(()=>{
  const points=[],tint=[],indices=[];
  for(const side of [-1,1])for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
   const h=j*.25,u=(i-2)*.5;
   const l=(1-u*u)*Math.sin(h*PI*.86);
   points.push((side<0?-2.85:2.18)+h*3.02*side+(1.95-.72*h)*u,.08+4.22*h,-.54-4.78*h);
   tint.push(l,l,l);
   const v=points.length/3-1;
   if(j&&i)indices.push(v-6,v-1,v,v-6,v,v-5)
  }
  return veil(points,tint,indices,0xffe6a2)
 })();
 const dustMesh=new T.BufferGeometry(),dustCoord=[];
 for(let i=0;i<47;i++){
  const y=.38+3.14*(i*.618%1);
  dustCoord.push((i%2?1:-1)*(2.45+.717*y)+1.61*Math.sin(i*1.372),y,-.47-y*1.21+.67*Math.cos(i*4.86))
 }
 dustMesh.setAttribute('position',new T.Float32BufferAttribute(dustCoord,3));
 const dust=new T.Points(dustMesh,new T.PointsMaterial({color:0xffefab,size:.045,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 dust.renderOrder=3;interior.add(dust);
 const bounds=[
  [-7.57,-3.884,-5.88,-4.182],[-3.383,-1.484,-5.718,-4.304],[-1.475,2.174,-5.985,-3.791],
  [2.589,3.994,-5.781,-4.369],[4.316,7.257,-5.821,-1.31],[-7.266,-5.497,.702,3.61],
  [-7.581,-6.37,4.204,5.438],[4.687,7.41,1.16,3.452],[5.32,6.35,3.649,4.69]
 ];
 // Leave headroom for the ears beside pans and framed pictures. The
 // previous nearest-face iteration oscillated between overlapping pads
 // (e.g. the chair and desk), allowing a camera to end up inside the desk.
 const walls=bounds.map(([l,r,a,b])=>[l-.493,r+.493,a-.493,b+.493]);
 const legal=(x,z)=>!walls.some(([l,r,a,b])=>x>l&&x<r&&z>a&&z<b);
 const xs=walls.flatMap(w=>w.slice(0,2)).filter(x=>Math.abs(x)<=6.65);
 const zs=walls.flatMap(w=>w.slice(2)).filter(z=>z>=-3.65&&z<=5.61);
 function collide(x,z){
  x=clamp(x,-6.65,6.65);z=clamp(z,-3.65,5.61);
  if(legal(x,z))return [x,z];
  // Closest valid point is a projection to one edge or an intersection.
  let gap=Infinity,px=x,pz=z;
  const test=(u,v)=>{
   const d=sq(x-u)+sq(z-v);
   if(d<gap&&legal(u,v)){px=u;pz=v;gap=d}
  };
  for(const u of xs)test(u,z);
  for(const v of zs)test(x,v);
  for(const u of xs)if(sq(x-u)<gap)for(const v of zs)test(u,v);
  return [px,pz]
 }
 function searched(kind,amount){
  const o=movable[kind];if(!o)return;
  const q=Math.max(0,Math.min(1,+amount||0));
  if(kind==='chest')o.rotation.z=q*1.572;
  else{o.visible=q<.999;o.scale.setScalar(Math.max(.001,1-q))}
 }
 const tints=[0xbf4931,0x3c8191,0x799044,0xb35d3e,0x547399,0x9d4752];
 let previous=-1;
 function update(hour,fire,variant,t,status){
  const daylit=Math.sin((hour-6)*PI/12);
  const daylight=Math.max(0,Math.min(1,(daylit+.155)*2.22));
  const sunset=Math.max(0,1-Math.abs(daylit)*3.2);
  yardLight(daylight,sunset);
  reflection.opacity=.225*daylight*(.54+.46*Math.sin(hour*.41-1.535));
  halos.opacity=(.21+.035*Math.sin(t*4.906))*(1-daylight*.81);
  shafts.opacity=.076*daylight+.011*sunset;
  dust.material.opacity=daylight*.472;dust.visible=daylight>.02;
  dust.position.set(.193*Math.sin(t*.515),.209*Math.cos(t*.462),.139*Math.cos(.339*t));
  wick.color.setRGB(1,.736+.12*Math.sin(t*9),fire?.24:.39);
  hands[0].rotation.z=-hour*PI/6;hands[1].rotation.z=-hour*2*PI;
  const id=variant|0;
  if(id!==previous){
   previous=id;
   fabric.color.setHex(tints[Math.abs(id)%tints.length]);
   for(const key of ['pantry','rack','chest'])searched(key,0)
  }
  if(status)for(const key of ['pantry','rack','chest'])if(status[key]!==undefined)searched(key,status[key])
 }
 update(8,false,0,0);
 return {sites,collide,update,searched,windows}
}

const farmSites=[],orchardSites=[],outsideStops=[],insideStops=[],windowglows=[],props2=[];
let houseRoot,room,outdoors,roomLight,emberLamp,wick,nightFill,savedFog,roomFire,activeFires=[];
const inZone=()=>indoors()?insideStops:outsideStops;
const rigColor=(t)=>new T.Color(t);
function makeCookfire(parent,pos,indoor=false){
 const base=group(parent,pos.fx,pos.y,pos.fz),lit=group(base),steam=group(base);
 const metal=0x42424a,iron=0x27262f;
 if(!indoor){
  for(let i=0;i<12;i++){
   const a=TAU*i/12;
   oval(base,i%2?0x99857a:0xab9e8c,cos(a)*.92,.075,sin(a)*.92,.24,.19+.045*sin(i),.21,.017)
  }
  oval(base,0x5e4233,0,.017,0,.87,.052,.85,0);
 }
 for(let i=0;i<5;i++){
  const a=i*2.52;
  const beam=mesh(base,new T.CylinderGeometry(.098,.116,1.11,7),0x894725,.013);
  beam.position.set(cos(a)*.19,.118+.05*i,sin(a)*.18);beam.rotation.set(1.37,a,.02,'YXZ')
 }
 for(const k of [-1,1]){
  const b=mesh(base,new T.CylinderGeometry(.043,.058,1.6,7),0x5b4035,.01);
  b.position.set(k*.62,.78,0);b.rotation.z=k*.19;
 }
 const bar=mesh(base,new T.CylinderGeometry(.035,.035,1.31,8),iron,.007);bar.rotation.z=PI/2;bar.position.y=1.42;
 const pot=group(base,0,.824,0);
 // Leave an open mouth under the rim for the spoon and the soup.
 turned(pot,metal,[[0,-.314],[.25,-.30],[.394,-.19],[.436,-.038],[.411,.111],[.373,.111],[.386,-.053],[.341,-.16],[0,-.243]],1,.012);
 const lip=mesh(pot,new T.TorusGeometry(.406,.04,7,24),0x696771,.011);lip.position.y=.11;lip.rotation.x=-PI/2;
 const handle=mesh(pot,new T.TorusGeometry(.425,.022,5,18,PI),iron,.006);handle.position.y=.135;
 oval(pot,0x291e1b,0,.032,0,.379,.014,.379,0);
 const soup=oval(steam,0xffb136,0,.95,0,.387,.022,.387,0);
 for(let i=0;i<7;i++)oval(steam,i%2?0xf3712c:0x9abe46,.24*sin(4*i),.974,.23*cos(4*i),.071,.03,.063,0);
 const flames=[],dust=[],puffs=[];
 function glow(g,geo,col,op=1){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:col,fog:false,transparent:op<1,opacity:op,depthWrite:op===1}));
  g.add(m);return m
 }
 for(let j=0;j<13;j++){
  const r=j%2?.28:.44;
  const m=glow(lit,new T.ConeGeometry(j%2?.14:.152,1,6),[0xff7928,0xffd347,0xfff296,0xff9223][j%4]);
  m.position.set(sin(2.4*j)*r,0,cos(2.4*j)*r);flames.push(m)
 }
 for(let j=0;j<12;j++)dust.push(glow(lit,new T.IcosahedronGeometry(.023,0),0xffd969));
 for(let j=0;j<5;j++)puffs.push(glow(steam,new T.IcosahedronGeometry(1,1),0xfff6d9,.44));
 activeFires.push({pos,base,indoor,advance(t,on,hot){
  lit.visible=on>0;lit.scale.y=on;steam.visible=!!hot;
  if(!on)return;
  flames.forEach((m,i)=>{let h=.47+.13*sin(t*10+i*2)+.15*cos(t*6-i);m.scale.y=h;m.position.y=.26+h*.5;m.rotation.z=.23*sin(t*10+i)});
  dust.forEach((m,i)=>{let f=(i*.301+t*.53)%1;m.position.set(.41*sin(i*2.34+f)+f*.23,.4+f*1.65,.46*cos(i*2.31+f*.5));m.scale.setScalar(1.2-f)});
  puffs.forEach((m,i)=>{let f=(i*.2+t*.63)%1;m.position.set(.146*sin(i*1.4+f)+f*.16,1+f*1.1,.121*cos(i));m.scale.setScalar(.058+f*.17);m.material.opacity=(1-f)*.56})
 }});
}
function prepareCountry(){
 const add=(o)=>{o.id=o.id||'field'+outsideStops.length;o.y??=land(o.fx,o.fz);outsideStops.push(o);return o};
 for(const [index,{x,z,a,s,v,sy,paneScale}] of farmSites.entries()){
  const point=(dx,dz)=>({x:x+s*(dx*cos(a)+dz*sin(a)),z:z+s*(dz*cos(a)-dx*sin(a))});
  const flip=v%3===1?-1:1,p=point(-2.346*flip,4.18),q=point(-2.346*flip,5.68);
  const [xx,zz]=displace(q.x,q.z);
  add({id:'home'+index,kind:'door',index,x:xx,z:zz,fx:p.x,fz:p.z,y:land(x,z)+3.12*sy,label:houseNames[index],verb:'进入',reach:2.45});
  for(const [dx,dy,dz,angle] of [[1.92*flip,1.94,3.927,0],[1.867*flip,4.676,3.927,0],[2.37,1.916,-3.927,PI],[-5.227,2,-1.438,-PI/2],[5.227,2,-1.438,PI/2]]){
   const pos=point(dx,dz),mat=new T.MeshBasicMaterial({color:0xffcd76,transparent:true,opacity:0,depthWrite:false,fog:true});
   const w=new T.Mesh(new T.PlaneGeometry(1.18*paneScale,1.35*sy),mat);w.position.set(pos.x,land(x,z)+dy*sy,pos.z);
   w.rotation.y=a+angle;scene.add(w);windowglows.push(w)
  }
 }
 for(const [x,z,size] of [[12.1,-63.4,.96],[16,8.5,.68],[-17,-77,.7]])add({kind:'well',x,z:z+size*1.64+.72,fx:x,fz:z,y:land(x,z)+size*3.2,verb:'取水',label:'石井',reach:2.15});
 for(const {x,z} of orchardSites){
   const [xx,zz]=displace(x,z+1.5);
   add({kind:'apple',x:xx,z:zz,fx:x,fz:z,y:land(x,z)+2.2,verb:'摘苹果',label:'苹果树',loot:{apple:2},daily:true})
 }
 function bundle(x,z,type,loot,name){
  const y=land(x,z);
  const g=group(scene,x,y,z);g.rotation.y=x*3;
  if(type==='wood'){
   for(let i=0;i<5;i++){
    const ax=i<3?i-1:i-3.5,ay=i<3?.13:.324;
    const log=mesh(g,new T.CylinderGeometry(.13,.113,1.23,8),i%2?0x81442b:0xb66830,.015);
    log.position.set(0,ay,ax*.24);log.rotation.z=PI/2
   }
   for(const side of [-1,1]){const loop=mesh(g,new T.TorusGeometry(.333,.032,5,12),0xffd377,.008);loop.position.set(side*.33,.21,0);loop.scale.y=.8;loop.rotation.y=PI/2}
  }else if(type==='berry'){
   for(let j=0;j<3;j++)oval(g,j===1?0x829530:0x548232,.37*sin(j*3.9),.38,.21*cos(j*3.9),.47,.55,.49,.015);
   for(let i=0;i<9;i++)oval(g,0xcd3338,.56*sin(i*2.4),.69+.16*sin(i*1.1),.49*cos(i*2.4),.086,.091,.086,.008)
  }else{
   box(g,0xbd7133,0,.38,0,1.23,.75,.86,.026,.022);
   for(let k of [-1,1])box(g,0x6a4930,.39*k,.38,0,.113,.77,.9,.008,.01);
   box(g,0xedaf60,0,.771,0,1.28,.114,.955,.01,.012)
  }
  const [xx,zz]=displace(x,z+1.04);
  const s=add({kind:type,x:xx,z:zz,fx:x,fz:z,y:y+.76,verb:type==='crate'?'搜寻':'采集',label:name,loot,daily:type!=='crate'});
  if(type==='crate')Object.assign(s.loot,{pistolBox:1,rifleBox:1,scopeBox:1});
  props2.push({g,s});
 }
 for(const [x,z] of [[-2.92,12.64],[3.76,6.02],[9,1],[13.55,8.7],[-8,-17],[-23,-22],[15,-31],[-25,-35],[3,-56],[15,-71.8],[34.8,-23],[-39,3],[-5,26],[-8.15,-83.64]])bundle(x,z,'wood',{wood:2},'干柴');
 for(const [x,z] of [[-3.25,8],[7.64,13],[-16,-11],[-29,-26],[2.3,-37.7],[20,-13],[33,-30],[-27,-57],[3.75,-77.1]])bundle(x,z,'berry',{berry:2,herb:1},'野莓丛');
 for(const [x,z] of [[-19,-26],[19,6],[1,-60],[12,-78],[-31,22]])bundle(x,z,'crate',{bandage:1,tin:1,bread:1},'旧木箱');
 bundle(-47,-125,'crate',{bread:1,water:1,bandage:1,wood:2},'猎人的行囊');
 for(const [fx,fz,label] of [[-1.99,5.24,'麦田营地'],[-22.2,-34.1,'风车营地'],[24,-31,'果园营地'],[1,-54,'河畔营地'],[-43,-125,'林间营地']]){
  // The south bank can be nearly a metre below the stove. Approach
  // from the level side instead of stretching the arm across the slope.
  const x=fx+.35,y=land(fx,fz);
  const z=fz+(y-floorAt(x,fz+1.58)>.25? -1.58:1.58);
  const s=add({x,z,fx,fz,kind:'camp',label,verb:'营火',reach:2.05});
  makeCookfire(scene,s);disc(fx,fz,.57,.53,false);
  const h=land(fx-1.56,fz);
  const matRoll=box(scene,0x738157,fx-1.56,h+.076,fz,.83,.14,2.84,.04,.014);
  const cushion=mesh(scene,new T.CylinderGeometry(.22,.22,.855,10),0xe8d398,.018);cushion.rotation.z=PI/2;cushion.position.set(fx-1.56,h+.207,fz-1.13);combat.sleepingRolls.push(cushion,matRoll)
 }
}
function setupRooms(){
 addSites35();
 savedFog=scene.fog;
 outdoors=scene.children.filter(n=>![sun,sun.target,hero,sky].includes(n));
 houseRoot=group(scene);room=makeFarmRoom(houseRoot);
 for(const s of room.sites){
  s.verb=({bed:'睡觉',hearth:'炉火',rack:'取柴',chest:'搜寻',pantry:'搜寻'})[s.kind];
  if(s.kind==='hearth'){roomFire=s;makeCookfire(houseRoot,s,true)}
  insideStops.push(s)
 }
 insideStops.push({kind:'exit',verb:'出门',x:0,z:4.9,fx:0,fz:5.45,y:.25,label:'回到乡路',reach:1.52});
 letterSite35();
 roomLight=new T.PointLight(0xffdea2,.4,16,1.35);roomLight.position.set(-1,4.5,1);scene.add(roomLight);
 emberLamp=new T.PointLight(0xffad55,0,7.3,1.7);scene.add(emberLamp);
 scene.background=new T.Color(0x352639);
 refreshScene()
}
function refreshScene(){
 const inside=indoors();
 for(const n of outdoors)n.visible=!inside;
 houseRoot.visible=inside;cutawayEnabled.value=!inside;
 room.windows.invalidate();
 scene.fog=inside?null:savedFog;
 document.body.classList.toggle('inside',inside);
 if(!inside){roomLight.intensity=0;return}
 for(const s of insideStops){
  if(s.kind==='sign35')continue;
  s.id='room'+life.room+'-'+s.kind;
  if(s.kind==='rack')s.loot={wood:3};
  if(s.kind==='pantry')s.loot=life.room%3===1?{tin:1,carrot:2,potato:1,berry:1}:{potato:2,carrot:1,water:1,bread:1};
  if(s.kind==='chest'){
   s.loot=life.room%3===2?{bandage:1,wood:1,apple:2}:{bandage:1,tin:1,herb:1};
   s.loot[boxIds[(life.room+1)%3]]=1
  }
 }
}
function villageFrame(hour,observer){
 const day=sm(5,8,hour)*(1-sm(17,20,hour));
 for(const w of windowglows){w.visible=day<.98;w.material.opacity=(1-day)*.87}
 for(const o of props2)o.g.visible=!combat.range&&sq(o.s.fx-observer.x)+sq(o.s.fz-observer.z)<920&&!!loadOf(contents(o.s));
}
function cottageFrame(hour,t){
 const inside=indoors(),day=sm(5,8,hour)*(1-sm(17,20,hour));
 if(inside){
  sun.position.set(-4.2,10,-4);sun.target.position.set(0,0,1);
  sun.intensity=.12+.44*day;sky.intensity=.46+.092*day;
  sun.color.set(0xffdfad);sky.color.set(0xfff3de);sky.groundColor.set(0xffcc9c);
  roomLight.intensity=.52-.25*day;
  let empty={};for(const s of insideStops)if(s.loot)empty[s.kind]=+!loadOf(contents(s));
  room.update(hour,burnLeft(roomFire)>0,life.room,t,empty);
 }else villageFrame(hour,player);
 let nearest=24;emberLamp.intensity=0;
 for(const f of activeFires){
  if(f.indoor!==inside)continue;
  const d=Math.hypot(player.x-f.pos.fx,player.z-f.pos.fz);
  f.base.visible=!combat.range&&d<34;if(!f.base.visible)continue;
  const live=burnLeft(f.pos)>0?1:task?.kind==='light'&&task.stop===f.pos?sm(.54,.95,task.u):0;
  f.advance(t,live,live&&task?.kind==='cook'&&task.stop===f.pos);
  if(live&&d<nearest){
   nearest=d;emberLamp.position.set(f.pos.fx,f.pos.y+1.35,f.pos.fz+.5);emberLamp.intensity=live*(inside?1.05-.31*day:1.42-.39*day)*(.98+.11*sin(9.7*t)+.06*sin(15*t))
  }
 }
}

// Interactions share one path for keyboard, pointer and touch.
let task=null,panel=null,routePlan=null,nearSite=null,rate=1,readied=false,toastTime=0,saveTicker=0;
const locked=()=>!!(task||panel||guideUp||dressing);
const gapTo=s=>Math.hypot(s.x-player.x,s.z-player.z);
const walkable=(x,z)=>indoors()?room.collide(x,z):displace(x,z,blocks,params.crouch);
function still(){
 releaseInput();motion.move=motion.run=0;
}
function toSite(s){
 if(survey33)endSurvey33();
 if(life.field31?.captive&&s?.kind!=='escape32')return;
 if(combat.range)return;
 if(locked())return;
 if(!s)return;
 awake();still();
 // A half-metre grid uses exactly the same collision volumes as manual travel.
 const step=indoors()?.29:.56;
 
 const sectors=new Map();
 function nearBlocks(x,z){
  const i=Math.floor(x/6),j=Math.floor(z/6),key=i*2048+j;
  if(!sectors.has(key))sectors.set(key,blocks.filter(b=>Math.abs(b.x-i*6-3)<b.w+b.d+b.r+3.55&&Math.abs(b.z-j*6-3)<b.w+b.d+b.r+3.55));
  return sectors.get(key)
 }
 const allowed=(x,z)=>{const p=indoors()?walkable(x,z):displace(x,z,nearBlocks(x,z));return Math.abs(x-p[0])+Math.abs(z-p[1])<.0001};
 function direct(a,b){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.22);
  for(let i=1;i<=n;i++)if(!allowed(mix(a.x,b.x,i/n),mix(a.z,b.z,i/n)))return false;
  return true
 }
 let points=[s];
 if(!direct(player,s)){
  const dirs=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]];
  const queue=[{x:player.x,z:player.z,g:0,i:0,j:0,score:0}],seen=new Map([[0,0]]);
  let goal=null; const explored=new Set();
  for(let count=0;queue.length&&count<10500;count++){
   let k=0;for(let j=1;j<queue.length;j++)if(queue[j].score<queue[k].score)k=j;
   const p=queue[k];queue[k]=queue[queue.length-1];queue.pop(); const cur=p.i*2048+p.j; if(explored.has(cur))continue; explored.add(cur);
   if(Math.hypot(p.x-s.x,p.z-s.z)<step*2&&direct(p,s)){goal=p;break}
   for(const [a,b] of dirs){
    const i=p.i+a,j=p.j+b,key=i*2048+j,g=p.g+step*(a*b?1.414:1);
    if(explored.has(key)||seen.has(key)&&seen.get(key)<=g)continue;
    const x=player.x+i*step,z=player.z+j*step;
    if(!allowed(x,z)||a*b&&!allowed(.5*(x+p.x),.5*(z+p.z)))continue;
    seen.set(key,g);queue.push({x,z,i,j,g,p,score:g+1.22*Math.hypot(x-s.x,z-s.z)})
   }
  }
  if(!goal){if(gapTo(s)<1.25){interact(s);return}say('路被挡住了，靠近些再试');return}
  while(goal.p){points.unshift(goal);goal=goal.p}
  let short=[],from=player;
  for(let i=0;i<points.length;){
   let j=i;
   while(j+1<points.length&&direct(from,points[j+1]))j++;
   short.push(points[j]);from=points[j];i=j+1
  }
  points=short
 }
 params.crouch=false;updateToggles();
 routePlan={points,stop:s,stuck:0};if(gapTo(s)<.15)finishRoute()
}
function finishRoute(){
 const s=routePlan.stop;routePlan=null;still();interact(s)
}
function taskStart(kind,seconds,text,stop,item,done,more={}){
 if((kind==='wait'||kind==='sleep')&&fieldDanger31()){
  panelClose();say('附近有追兵，脱离搜索后才能休息或等待。');return
 }
 endSurvey33();
 const fromBag=panel==='bag';
 panelClose();routePlan=null;still();awake();params.crouch=false;updateToggles();
 task={kind,seconds,text,stop,item,done,t:0,u:0,fromBag,...more};
 if(stop)task.bearing=Math.atan2(stop.fx-player.x,stop.fz-player.z);
 document.body.classList.add('busy');
 $('#doing').textContent=text;$('#progress').style.width='0%';
 $('#message').hidden=true;
 if(kind==='sleep'||kind==='door')$('#fade').style.opacity=1;
}
function changeRoom(s){
 const goingIn=s.kind==='door';
 taskStart('door',.87,goingIn?'推开木门':'走出农舍',s,null,null,{transition:()=>{
  if(goingIn){
   life.home={x:s.x,z:s.z,heading:Math.atan2(s.x-s.fx,s.z-s.fz),rot:rig.rot,pitch:rig.pitch};
   life.room=s.index;life.visits[life.room]=1;life.flags.inside=true;
   Object.assign(player,{x:0,z:3.06,heading:PI,y:0});
   rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.49;
   noteHome34();
  }else{
   noteHome34();
   const h=life.home;
   body34().rack=null;
   life.room=-1;Object.assign(player,{x:h.x,z:h.z,heading:h.heading,y:floorAt(h.x,h.z)});
   rig.rot=rig.targetRot=h.heading-PI;rig.pitch=rig.targetPitch=.135;rig.rise=0;
  }
  motion.p=0;rig.zoom=rig.wanted=1;refreshScene();remember();
 }})
}
function stepTask(dt){
 if(!task)return;
 const a=task;
 a.t+=dt;a.u=Math.min(1,a.t/a.seconds);
 if(a.kind==='door'||a.kind==='sleep'){
  $('#fade').style.opacity=a.kind==='door'?String(sm(.04,.39,a.u)*(1-sm(.55,1,a.u))):String(1-sm(.07,.21,a.u)+sm(.83,.94,a.u));
  if(a.u>.39&&a.transition){a.transition();a.transition=null}
 }
 if(a.hours){
  a.startHour??=life.time;
  const q=sm(.14,.87,a.u),prev=a.moved||0;
  if(!tickLife(a.hours*(q-prev),a.kind==='sleep'?'sleep':'idle')){
   if(a.interrupt&&!isDead32()){
    task=null;rate=1;document.body.classList.remove('busy');
    $('#fade').style.opacity=0;$('#actionBar').hidden=true;
    say(a.interrupt,4);remember()
   }
   return
  }
  if(q===1)life.time=Math.round((a.startHour+a.hours)*1e9)/1e9;
  a.moved=q;$('#doing').textContent=a.text+'  ·  '+timeStr(life.time)
 }
 $('#progress').style.width=(a.u*100)+'%';
 if(a.u>=1){
  $('#fade').style.opacity=0;document.body.classList.remove('busy');task=null;
  a.done?.();remember()
 }
}
function interact(s){
 if(!s||locked())return;
 if(life.field31?.captive)return s.kind==='escape32'&&act32(s);
 const k=s.kind;
 if(k==='sign35')return read35(s);
 if(k==='salute35')return meet35();
 if(k==='door'||k==='exit')return changeRoom(s);
 if(k==='well'){
  if(loadOf()>=capacity)return say('背包已满，先腾出一些空间');
  taskStart('water',1.95,'打井水',s,'water',()=>{
   const n=Math.min(2,capacity-loadOf());changeQty('water',n);say('装入清水 ×'+n);
  });return
 }
 if(k==='hearth'||k==='camp')return cookMenu(s);
 if(k==='bed')return bedMenu(s);
 const n=loadOf(contents(s));
 if(!n)return say(s.daily?'明天再来看看吧':'这里已经搜空了');
 if(s.daily||k==='rack'){
  if(loadOf()+units(Object.keys(contents(s))[0])>capacity)return say('背包放不下了，先整理物品');
  taskStart('pick',1.5,'收集'+s.label,s,Object.keys(contents(s))[0],()=>say('获得 '+collect(s).join('、')));
 }else taskStart('search',2.15,'搜寻'+s.label,s,Object.keys(contents(s))[0],()=>lootMenu(s))
}
function handleAction(){
 if(combat.range||recover31())return;
 if(!locked()&&contact35())return interact(contact35());
 if(life.field31?.captive)return act32();
 if(locked())return;
 if(routePlan){routePlan=null;still();return}
 if(nearSite)toSite(nearSite);
 else if(objective().open)objective().open();else if(objective().s)toSite(objective().s);
 else bagMenu()
}
// Present the rabbit in the open part of the room even beside a wall.
const roomLook=()=>clamp(-player.x*.115,-.62,.62);
let bagOpened352;
function animateCharacter(){
 const a=task,k=a?.kind;
 if(k==='sleep'){
  const p=a.stop.sleepPose||{x:a.stop.fx-1.56,z:a.stop.fz+1,y:land(a.stop.fx-1.56,a.stop.fz)+.15,yaw:PI};
  hero.position.set(p.x,p.y,p.z);hero.rotation.y=p.yaw;
 }
 const isBag=panel==='bag';
 if(!isBag)bagOpened352=null;
 else bagOpened352??=clock;
 if(indoors()){
  if(dressing)hero.rotation.y=player.heading+roomLook()-rig.rot;
  else if(isBag||['eat','drink','bandage'].includes(k)){
   const turn=isBag?1:(a.fromBag?1:sm(0,.19,a.u))*(1-sm(.81,1,a.u));
   hero.rotation.y=player.heading+vAngle(roomLook()+.47-player.heading)*turn
  }
 }
 // Account for the slope under the outdoor stove and the raised hearth.
 const cooking=k==='cook'&&a.stop;
 const height=cooking?a.stop.y-player.y:indoors()&&a?.stop?.kind==='hearth'?.21:0;
 const distance=cooking?Math.hypot(a.stop.fx-player.x,a.stop.fz-player.z):indoors()?1.55:1.6;
 gesture(isBag?'bag':k==='sleep'?'sleep':k==='wait'||k==='door'||k==='plot33'||k==='read35'||k?.endsWith('34')?null:k,isBag?Math.min(.5,(clock-bagOpened352)/2.87):k==='sleep'?.5:a?.u||0,a?.item,clock,height,distance)
}
const viewEye=V(),lookAt=V();
function followView(dt,instant=false){
 hero.visible=true;
 if(gunReady()&&!routePlan){gunCamera(dt,instant);return}
 combat.smoothEye=false;
 const home=indoors(),a=task,poseShot=a&&a.kind!=='door'&&a.kind!=='wait',bag=panel==='bag';
 if(!home&&!bag&&!poseShot&&!cameo){useCamera(dt,instant);return}
 const sleep=a?.kind==='sleep';
 const prev=camera.position.clone(),previousQ=camera.quaternion.clone(),oldFov=camera.fov;
 const blend=instant||a?.kind==='door'||sleep?1:1-Math.exp(-dt*7.6);
 if(!home&&!poseShot&&!bag){
  useCamera(dt,instant);cameo=prev.distanceToSquared(camera.position)>.005;
 }else{
  const close=poseShot||dressing||bag;
  camera.projectionMatrix.elements[8]=camera.projectionMatrix.elements[9]=0;
  rig.rot+=vAngle(rig.targetRot-rig.rot)*(1-Math.exp(-dt*11));
  rig.zoom=mix(rig.zoom,rig.wanted,1-Math.exp(-dt*9));
  rig.pitch=mix(rig.pitch,rig.targetPitch,1-Math.exp(-dt*9));
  const x=player.x,z=player.z,y=player.y;
  if(sleep){
   const p=hero.position;lookAt.set(p.x,p.y+.49,p.z-1.35);
   viewEye.copy(lookAt).add(V(home?-3.85:4.6,4.25,portrait?5.5:2.7));
   camera.fov=portrait?53:40;
  }else if(close){
   const drawing=a?.kind==='plot33'||a?.kind==='read35';
   const self=bag||dressing||['eat','drink','bandage','change34','wrap34'].includes(a?.kind);
   let theta=drawing?player.heading-1.18:home&&self?roomLook():dressing?rig.rot:self?player.heading-.61:player.heading+(home&&x<-.1?-2.04:2.04);
   const dist=drawing?(portrait?5.7:4.55):(portrait?6.1:5.18)*(dressing?rig.zoom:1);
   if(drawing&&!home){
    // Choose the clearest view of the page, avoiding a turn through nearby walls.
    const anchor=V(x,y+1.2,z);
    for(const offset of [-1.18,1.18,-.72,.72,1.63,-1.63]){
     const t=player.heading+offset;
     if(segmentObstruction(anchor,V(x+sin(t)*dist,y+3.4,z+cos(t)*dist))>=1){theta=t;break}
    }
   }
   const ux=self?0:.48*sin(player.heading),uz=self?0:.48*cos(player.heading);
   lookAt.set(x+ux,y+(self?1.42:1.1),z+uz);
   if(drawing)lookAt.set(x+.18*sin(player.heading),y+1.28,z+.18*cos(player.heading));
   viewEye.copy(lookAt).add(V(sin(theta)*dist,self?(home?1.17:.76):2.22,cos(theta)*dist));
   if(home)roomDetail351(viewEye,lookAt,dist,drawing?-.92:theta,self);
   camera.fov=portrait?54:43;
  }else{
   frameRoom351(viewEye,lookAt,x,z)
  }
  camera.position.copy(viewEye);camera.lookAt(lookAt);
  if(!home)cameo=true
 }
 camera.position.lerpVectors(prev,camera.position,blend);
 camera.quaternion.slerpQuaternions(previousQ,camera.quaternion.clone(),blend);
 camera.fov=mix(oldFov,camera.fov,blend);camera.updateProjectionMatrix();
 if(dressing&&home){
  if(innerWidth>=960||innerHeight<=570)camera.projectionMatrix.elements[8]=-Math.min(.33,205/innerWidth);
  else camera.projectionMatrix.elements[9]=-.27;
 }
 if(bag&&portrait)camera.projectionMatrix.elements[9]=.59;
 if(bag&&innerWidth>=830)camera.projectionMatrix.elements[8]=Math.min(.52,424/innerWidth);
 camera.updateMatrixWorld()
}
let cameo=false;

// Field journal illustrations. The same silhouettes are used in prompts and inventory.
const fieldIllustrations={
 apple:`<path fill="#e34c32" d="M24 15C7 5 2 21 8 34C13 46 19 43 24 41C30 44 37 44 41 31C45 16 35 8 24 15Z"/>
 <path fill="#ff8060" stroke="none" d="M11 28Q6 12 22 17C24 20 32 15 36 19Q19 18 15 33Z"/>
 <path fill="#ad3424" stroke="none" d="M13 36Q23 42 34 32L40 25Q38 45 24 39Q16 43 13 36"/>
 <path d="M24 18Q24 9 29 5M20 18Q23 20 27 18" fill="none"/>
 <path fill="#8ebc40" d="M23 13Q12 16 10 5Q20 3 23 13Z"/>
 <path d="M13 26Q13 22 16 21" stroke="#fff5d3" fill="none" stroke-width="3"/>`,
 bread:`<path fill="#dc822c" d="M5 30C4 21 24 5 34 6C43 6 47 17 39 27C33 35 19 44 12 41Q4 39 5 30Z"/>
 <path fill="#ffbc52" stroke="none" d="M8 31Q9 20 25 11Q38 3 41 15Q39 24 21 34Q9 40 8 31"/>
 <path fill="#a75924" d="M25 11Q34 13 32 21Q30 16 22 14M17 17Q26 19 24 26L14 20M10 24Q18 26 17 32L8 27" stroke-width="1.5"/>
 <path d="M31 10Q36 9 38 12M11 32L13 34" stroke="#ffe9aa" fill="none" stroke-width="3"/>`,
 berry:`<path fill="#7da833" d="M23 21Q9 18 9 7Q20 5 25 16Q27 6 40 5Q40 19 23 21Z"/>
 <path d="M16 11L24 19L34 11" fill="none" stroke-width="1.6"/>
 <circle cx="23" cy="23" r="9" fill="#aa3870"/><circle cx="35" cy="29" r="8" fill="#844c92"/>
 <circle cx="13" cy="30" r="9" fill="#ce3659"/><circle cx="26" cy="35" r="9" fill="#ba2f50"/>
 <path d="M9 29L11 27M20 21L22 20M23 33L25 32M33 26L35 26" stroke="#ffb9bf" stroke-width="3.2"/>`,
 water:`<path fill="#dea259" d="M19 14L17 5Q23 2 31 5L29 14"/>
 <path fill="#5ab7bd" d="M18 12H30V16Q40 20 40 32Q40 44 24 44Q8 44 8 32Q8 20 18 16Z"/>
 <path fill="#347e94" stroke="none" d="M12 34Q25 43 36 24Q43 44 21 42Q13 41 12 34Z"/>
 <rect x="15" y="9" width="18" height="6" rx="2" fill="#ffca65"/>
 <path fill="#aa6838" d="M8 26Q25 29 40 26L41 32Q24 36 7 32Z"/>
 <path fill="#e4fdff" d="M24 22Q34 35 24 36Q14 35 24 22Z" stroke-width="1.7"/>
 <path d="M14 23L17 20" stroke="#eaffee" stroke-width="3"/>`,
 potato:`<path fill="#c18a48" d="M8 29Q10 19 22 19Q38 18 44 28Q46 40 32 42Q15 43 8 29Z"/>
 <path fill="#e1ae62" d="M6 33Q-1 23 11 12Q22 1 34 9Q43 17 29 26Q26 29 21 34Q11 40 6 33Z"/>
 <path fill="#f4c978" stroke="none" d="M7 29Q4 20 16 11Q30 3 35 15Q24 13 19 24Q12 33 7 29"/>
 <path d="M15 21L17 20M28 14L29 15M13 31L14 31M24 24L25 23M34 34H35M38 29L39 29" stroke="#8a5226" stroke-width="3"/>
 <path d="M12 16L18 12" stroke="#ffe9ae" stroke-width="3"/>`,
 carrot:`<path fill="#84b735" d="M26 18Q18 5 27 4Q31 4 31 12Q36 0 41 6Q45 11 36 15Q46 13 44 20Q41 26 29 22Z"/>
 <path d="M30 19L38 10" stroke-width="1.7"/>
 <path fill="#f88225" d="M5 41Q9 24 19 14Q25 9 33 18Q39 25 33 29Q20 39 8 44Q5 45 5 41Z"/>
 <path fill="#ffb334" stroke="none" d="M8 39Q20 9 28 17Q24 21 22 25Z"/>
 <path d="M15 20L20 23M25 29L29 31M11 30L15 32" stroke="#a94716" stroke-width="1.8"/>
 <path d="M20 17L23 16" stroke="#ffefb0" stroke-width="3"/>`,
 tin:`<path fill="#92ada8" d="M8 11H40V37C40 45 8 45 8 37Z"/>
 <path fill="#f6cd73" d="M8 16Q23 21 40 16V32Q24 38 8 32Z"/>
 <path fill="#d76135" d="M20 30Q15 26 21 22Q28 18 31 24Q33 29 27 28Q24 28 24 30Q22 32 20 30Z" stroke-width="1.8"/>
 <ellipse cx="24" cy="11" rx="16.5" ry="6.4" fill="#d4e2d3"/>
 <path d="M14 11Q21 6 34 10M24 12L29 12M12 37L16 38" stroke-width="2" fill="none" stroke="#607571"/>`,
 wood:`<path fill="#ac6330" d="M5 25L21 8Q27 3 34 10L42 21Q46 25 39 31L26 43L7 36Z"/>
 <path fill="#cd8038" d="M23 27L36 14L26 5L12 19Z"/>
 <path d="M8 30L21 17M21 39L38 22M12 21L25 8" stroke="#733d20" fill="none"/>
 <path d="M17 13L28 21L35 34L31 38L24 25L13 17Z" fill="#f6c366"/>
 <g fill="#f8c97c"><circle cx="11" cy="31" r="7.3"/><circle cx="25" cy="36" r="7.3"/><circle cx="20" cy="22" r="7.3"/></g>
 <path d="M9 33Q6 28 13 30M23 38Q21 34 26 34M18 24Q16 20 21 20" stroke="#bc7739" fill="none" stroke-width="2"/>`,
 bandage:`<path fill="#e7d2a4" d="M19 22Q26 38 43 27V39Q30 47 17 38Z"/>
 <path fill="#fff5d8" d="M5 15H32V33Q31 40 18 40Q5 40 5 32Z"/>
 <path d="M8 29Q18 32 29 28M36 32V38" stroke="#cfad75" fill="none" stroke-width="2"/>
 <ellipse cx="18.5" cy="15" rx="13.5" ry="8.5" fill="#fffbee"/><ellipse cx="18.5" cy="15" rx="6.6" ry="3.7" fill="#be8752"/>
 <path d="M18 26V35M14 30.5H22" stroke="#d64c32" stroke-width="4" stroke-linecap="butt"/>`,
 herb:`<path fill="#669e39" d="M21 38Q0 31 5 14Q24 15 21 38Z"/>
 <path fill="#9dbc35" d="M21 35Q20 19 43 17Q47 34 21 35Z"/>
 <path fill="#8ecd51" d="M23 28Q10 14 25 3Q38 14 23 28Z"/>
 <path d="M19 44L23 28L25 13M21 36L11 22M22 34L37 23" fill="none" stroke="#46612c"/>
 <path d="M20 16L22 11M30 24L34 22M10 18L13 20" stroke="#eaff9d" stroke-width="2.6"/>`,
 roast:`<path fill="#bb682b" d="M6 31C3 17 15 12 28 12Q43 12 44 25Q43 41 22 41Q9 41 6 31Z"/>
 <path fill="#ffc24c" d="M6 26L16 14L22 16L30 11L38 15L43 24L35 22L29 28L20 25L13 30Z"/>
 <path fill="#fff19c" d="M16 17L22 11L32 14L31 20L24 24L16 22Z" stroke-width="1.8"/>
 <path d="M13 34L16 35M34 31L36 29" stroke="#874427"/>
 <path d="M12 13Q8 9 13 5M34 9Q31 6 35 3" stroke="#be7540" fill="none"/>`,
 soup:`<path d="M14 13Q9 10 14 5M23 12Q18 7 23 3M30 13Q26 10 31 6" stroke="#ae693a" fill="none"/>
 <path d="M30 23L40 7Q42 4 44 8L35 25" fill="#e8a152"/>
 <path fill="#79a9a3" d="M4 23H44Q41 40 31 40L30 43H18L17 40Q7 39 4 23Z"/>
 <path d="M9 30Q15 37 22 37" stroke="#c5e8d3" stroke-width="3" fill="none"/>
 <ellipse cx="24" cy="23" rx="20" ry="7.5" fill="#fff6cf"/>
 <ellipse cx="24" cy="23.5" rx="16.5" ry="4.7" fill="#f9ac21" stroke="none"/>
 <path d="M13 23L18 21M25 24L30 22" stroke="#749038" stroke-width="3.6"/><path d="M19 25L22 24M33 24H35" stroke="#df5424" stroke-width="3"/>`,
 stew:`<path d="M15 12Q11 8 16 5M25 11Q20 6 25 3M34 12Q29 9 34 6" stroke="#a76637" fill="none"/>
 <path d="M8 23Q1 19 3 26Q4 30 10 29M40 23Q47 19 45 26Q44 30 38 29" fill="none"/>
 <path fill="#ce5f31" d="M7 20H41L39 36Q36 43 24 43Q12 43 9 36Z"/>
 <ellipse cx="24" cy="21" rx="17.6" ry="7.6" fill="#ffc46c"/>
 <ellipse cx="24" cy="21" rx="14" ry="5" fill="#9f4323" stroke="none"/>
 <path d="M14 21L17 20M26 18L28 19M31 23L34 22M20 23L23 22" stroke="#ffbc61" stroke-width="3.4"/>
 <path d="M13 31L15 35L19 37" stroke="#ffa76e" fill="none" stroke-width="3"/>`,
 tea:`<path d="M14 14Q10 10 16 5M24 13Q19 8 25 4" stroke="#bb7c4b" fill="none"/>
 <path fill="#fff2c9" d="M31 19Q45 14 45 25Q45 36 30 36L31 31Q41 31 40 25Q39 22 32 24Z"/>
 <path fill="#f9da9c" d="M5 20H36L34 37Q31 43 20 43Q10 43 7 37Z"/>
 <ellipse cx="20.5" cy="20" rx="15.5" ry="6.1" fill="#fff1c3"/><ellipse cx="20.5" cy="20.8" rx="12" ry="3.6" stroke="none" fill="#ac3656"/>
 <path d="M5 25Q19 31 36 25" stroke="#529094" stroke-width="3.5" fill="none"/>
 <path d="M11 30L12 35" stroke="#fff8ca" stroke-width="3"/>
 <path d="M23 33Q28 30 29 34Q29 37 23 39Q17 37 17 34Q18 30 23 33Z" fill="#d45a42" stroke="none"/>`,
 fire:`<path d="M24 3Q37 10 34 22Q39 19 39 15C50 38 33 45 23 44Q3 42 8 20Q11 24 14 24Q11 16 20 10Q19 15 22 17Q26 10 24 3Z" fill="#f0692c"/>
 <path d="M22 42Q10 39 15 28L20 31Q19 25 27 17Q26 25 32 28L35 25Q39 39 26 42Z" fill="#ffbe21" stroke="none"/>
 <path d="M25 41Q17 37 25 29Q34 39 25 41" fill="#fff6ac" stroke="none"/>`,
 bed:`<path d="M4 12Q4 7 9 10L11 24H42L44 39H39L38 34H10L9 39H4Z" fill="#b9763d"/>
 <path d="M10 22Q11 11 22 17L25 24H11Z" fill="#fff4d5"/>
 <path d="M7 23H43V31H7Z" fill="#f9d992"/>
 <path d="M20 20Q22 15 29 17H39Q43 17 43 24V31H20Z" fill="#649d9b"/>
 <path d="M24 20V30M29 21L37 21" stroke="#bfddd0" stroke-width="2.8"/>`,
 chest:`<path d="M5 17Q5 8 15 8H34Q43 8 43 17V39Q43 41 40 41H8Q5 41 5 38Z" fill="#ba6d32"/>
 <path d="M8 16Q8 11 16 11H35Q40 11 40 16Z" stroke="none" fill="#e99d47"/>
 <path d="M12 9H17V40H12ZM31 9H36V40H31Z" fill="#ffcb62" stroke-width="1.8"/>
 <path d="M5 23H43M7 33H11M37 33H42"/>
 <rect x="18" y="18" width="12" height="13" rx="3" fill="#ffcf69"/><path d="M24 23V26" stroke-width="3.3"/>`,
 bag:`<path d="M15 11Q15 2 24 3Q33 2 33 11H28Q28 6 24 7Q20 6 20 11Z" fill="#a65f31"/>
 <rect x="4" y="22" width="40" height="18" rx="5" fill="#a86532"/>
 <rect x="8" y="11" width="32" height="33" rx="7" fill="#ec9b37"/>
 <rect x="6" y="10" width="36" height="12" rx="5" fill="#ffda90"/>
 <path d="M14 10H19V26H14ZM29 10H34V26H29Z" fill="#c57b36" stroke-width="1.8"/>
 <path d="M15 30H33V38H15Z" fill="#ffd370" stroke-width="1.8"/>
 <path d="M17 33H31" stroke="#fff2b8"/>`,
 house:`<path d="M7 22L24 8L41 22V42H7Z" fill="#f9dfa5"/>
 <path d="M31 15V5H38V19Z" fill="#af6634"/>
 <path d="M3 22L24 4L45 22L41 27L24 13L7 27Z" fill="#da5d33"/>
 <path d="M9 20L24 8" stroke="#ffa664" stroke-width="2.5"/>
 <path d="M12 42V32Q17 24 22 32V42Z" fill="#a86132"/><path d="M28 27H36V35H28Z" fill="#7fbbbd"/>
 <path d="M4 42H44"/>`,
 clock:`<path d="M24 3V7M24 41V45M3 24H7M41 24H45M9 9L12 12M36 36L39 39M9 39L12 36M36 12L39 9" stroke-width="3.3"/>
 <circle cx="24" cy="24" r="14" fill="#ffbc3a"/><circle cx="24" cy="24" r="11" fill="#ffe483" stroke="none"/>
 <path d="M24 16V24L30 28" fill="none" stroke-width="3"/><circle cx="24" cy="24" r="1.3" fill="#814121"/>`,
 exit:`<path d="M28 16V8H6V40H28V33" fill="#efc27c" stroke-width="3"/>
 <path d="M6 8L21 4V44L6 40Z" fill="#bb7742"/><path d="M16 23V26" stroke="#ffdf8c" stroke-width="3.5"/>
 <path d="M25 20H34V14L45 24L34 34V28H25Z" fill="#8db34c"/>`,
 heart:`<path d="M24 42Q3 30 3 17C3 5 18 2 24 13C32 2 45 6 45 17Q45 29 24 42Z" fill="#ea5440"/>
 <path d="M12 30Q30 38 42 16Q43 26 24 39Z" stroke="none" fill="#b8332a"/>
 <path d="M9 18Q9 12 15 12" stroke="#ffdfba" stroke-width="4" fill="none"/>`,
 health:`<path d="M16 5H32V16H43V32H32V43H16V32H5V16H16Z" fill="#7baa49"/>
 <path d="M19 8H29V19H40V24H8V19H19Z" stroke="none" fill="#a7cf5a"/>
 <path d="M21 16V10H26M10 21H15" stroke="#edf7a8" stroke-width="3" fill="none"/>`,
 energy:`<path d="M24 3H39L28 19H41L15 45L20 28H8Z" fill="#ffd34c"/>
 <path d="M12 25L26 6H33L23 16L19 25Z" fill="#fff2a2" stroke="none"/><path d="M24 27L34 22L20 37Z" fill="#ec922a" stroke="none"/>`
};
function itemIcon(id){
 const shape=Object.prototype.hasOwnProperty.call(fieldIllustrations,id)?fieldIllustrations[id]:fieldIllustrations.bag;
 return '<svg class="itemArt" viewBox="0 0 48 48" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g stroke="#55331e" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" fill="#f4cf87">'+shape+'</g></svg>';
}

let chosen='',missionStamp='',hintAge=0,scenePinStamp='',missionNow=null;
const labelOf=id=>supplies[id][0],roundStat=k=>k==='hp'?Math.ceil(life.hp):Math.round(life[k]);
const yields=id=>Object.entries(supplies[id][2]||{}).map(([k,n])=>statNames[k]+' +'+n).join('　');
const isEmpty=s=>s?.kind==='sign35'?known35(s.id):!!s?.loot&&loadOf(contents(s))===0;
function say(str,dur=3.3){
 $('#message').textContent=str;$('#message').hidden=false;toastTime=dur
}
function panelClose(){
 if(isDead32())return;
 $('#album35').hidden=true;
 panel=null;document.body.classList.remove('looking');$('#shade').hidden=$('#paper').hidden=true;
 $('#paper').innerHTML='';still()
}
function sheet(id,name,art,sub,body,setup){
 endSurvey33();
 if(isDead32()||life.field31?.captive&&!['how3','bag','yield31'].includes(id))return;
 clearSight();
 if(task)return;
 document.body.classList.remove('clean');
 awake();still();routePlan=null;
 panel=id;document.body.classList.add('looking');
 $('#message').hidden=true;
 const p=$('#paper');p.hidden=$('#shade').hidden=false;p.dataset.id=id;
 p.setAttribute('aria-label',name);
 p.innerHTML='<header>'+itemIcon(art)+'<div><h2>'+name+'</h2><small>'+sub+'</small></div><button aria-label="关闭面板" id="backPaper"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M5 19L19 5"/></svg></button></header><article>'+body+'</article>';
 $('#backPaper').onclick=panelClose;$('#shade').onclick=panelClose;
 setup?.()
}
function bagMenu(pick){
 const keys=Object.keys(life.bag);
 chosen=keys.includes(pick)?pick:keys.includes(chosen)?chosen:keys[0];
 const id=chosen,v=supplies[id],ammoKind=boxIds.indexOf(id);
 const stats=['hp','health','food','water','energy'].map(k=>'<div><small>'+statNames[k]+'</small><strong>'+roundStat(k)+(k==='hp'?'<small> / '+hpMax()+'</small>':'')+'</strong><i><b style="width:'+(k==='hp'?100*life.hp/hpMax():life[k])+'%;background:'+({hp:'#d95840',health:'#73a351',water:'#4ba0c0',energy:'#d49336',food:'#c67b42'})[k]+'"></b></i></div>').join('');
 const list=keys.map(k=>'<button class="itemTile '+(k===id?'picked':'')+'" data-key="'+k+'" aria-label="'+labelOf(k)+'">'+itemIcon(k)+'<b>'+getQty(k)+'</b><span>'+labelOf(k)+'</span></button>').join('');
 const slot=v?'<div id="desc">'+itemIcon(id)+'<div><h3>'+labelOf(id)+(cookbook[id]?hotFood34(id)?' · 热食':' · 已凉':'')+'</h3><p>'+v[1]+'</p><b>'+(yields(id)||'每件占 '+units(id)+' 格')+'</b></div></div><footer><button id="drop">丢弃一件</button>'+(ammoKind>=0?'<button class="primary" id="unbox">装入弹袋</button>':v[2]?'<button class="primary" id="consume">'+({eat:'吃掉',drink:'喝下',bandage:'包扎'})[v[3]]+'</button>':'')+'</footer>':'<p class="empty">行囊空空，去农舍找点吃的吧。</p>';
 sheet('bag','行军背包','bag','已用 '+loadOf()+' / '+capacity+' 格　·　时间暂停','<div id="stats">'+stats+'</div>'+comfortPanel34()+'<div id="pockets">'+list+'</div>'+slot,()=>{
  document.querySelectorAll('.itemTile').forEach(b=>b.onclick=()=>bagMenu(b.dataset.key));
  if(!v)return;
  $('#drop').onclick=()=>{const b=$('#drop');b.textContent='确认丢弃';b.onclick=()=>{changeQty(id,-1);remember();bagMenu()}};
  if(ammoKind>=0)$('#unbox').onclick=()=>{
   changeQty(id,-1);combat.rounds[ammoKind][1]+=gunBook[ammoKind].cap;remember();bagMenu();say(gunBook[ammoKind].name+'备弹 +'+gunBook[ammoKind].cap)
  };
  if(v[2])$('#consume').onclick=()=>{
   if(!(hotFood34(id)&&body34().temp<36.9||id==='water'&&body34().temp>37.5)&&!Object.keys(v[2]).some(k=>life[k]<(k==='hp'?hpMax():100)-.05)){say('现在不需要用这件物品');return}
   taskStart(v[3],v[3]==='bandage'?2.25:2.65,({eat:'吃',drink:'喝',bandage:'使用'})[v[3]]+v[0],null,id,()=>{
    eatOne(id);say(v[0]+'  ·  '+yields(id))
   })
  }
 })
}
function lootMenu(s){
 const all=contents(s),items=Object.keys(all);
 if(!items.length){panelClose();return}
 const list=items.map(k=>'<button class="row" data-loot="'+k+'">'+itemIcon(k)+'<div><strong>'+labelOf(k)+' ×'+all[k]+'</strong><small>'+supplies[k][1]+'</small></div><b>收下</b></button>').join('');
 sheet('loot',s.label,'chest','背包还剩 '+(capacity-loadOf())+' 格',list+'<footer><button id="leave">留在这里</button><button id="takeAll" class="primary">全部收下</button></footer>',()=>{
  const take=k=>{
   const got=collect(s,k);remember();
   if(!got.length)return say('容量不足，先整理背包');
   if(!loadOf(all))panelClose();else lootMenu(s);
   say('获得 '+got.join('、')+(loadOf(all)&&!k?' · 放不下的留在了原处':''))
  };
  for(const b of document.querySelectorAll('[data-loot]'))b.onclick=()=>take(b.dataset.loot);
  $('#leave').onclick=panelClose;$('#takeAll').onclick=()=>take()
 })
}
function cookMenu(s){
 const left=burnLeft(s),wood=getQty('wood'),need=left?1:2;
 const status=left?'燃烧中，约剩 '+left.toFixed(1)+' 小时':'还没有点火';
 const recipes=Object.entries(cookbook).map(([id,[cost,h]])=>{
  const ingredient=Object.keys(cost).map(k=>'<span class="'+(getQty(k)?'have':'lack')+'">'+labelOf(k)+' '+getQty(k)+'/1</span>').join('　');
  return '<button class="row recipe" data-meal="'+id+'" '+(!possible(s,id)?'disabled':'')+'>'+itemIcon(id)+'<div><strong>'+labelOf(id)+' <small>'+Math.round(h*60)+' 分钟</small></strong><small>'+ingredient+'</small></div><b>'+(!left?'未点火':left<h?'火候不足':possible(s,id)?'烹饪':'缺料')+'</b></button>'
 }).join('');
 const info=wood<need?'在屋内的柴堆或路边收集干柴。':left>=12?'火已烧得很旺了。':left?'每捆增加 3 小时，最多能烧 12 小时。':'两捆柴可燃烧 6 小时。';
 sheet('fire',s.label,'fire',status,'<div id="fuel">'+itemIcon('wood')+'<div><strong>干柴 ×'+wood+'</strong><small>'+info+'</small></div><button class="primary" id="kindle" '+(wood<need||left>=12?'disabled':'')+'>'+(left?'添柴':'生火')+'</button></div>'+warmOptions34(s)+'<h3>锅边食谱</h3>'+recipes+(s.kind==='camp'?'<footer><button id="campSleep">铺开睡袋</button></footer>':''),()=>{
  bindWarm34(s);
  $('#kindle').onclick=()=>taskStart('light',2.65,left?'添入干柴':'点燃干柴',s,'wood',()=>{stoke(s);cookMenu(s)});
  for(const b of document.querySelectorAll('[data-meal]'))b.onclick=()=>{
   const id=b.dataset.meal;if(!possible(s,id))return;
   taskStart('cook',3.75,'烹饪'+labelOf(id),s,id,()=>{
    if(!prepareMeal(s,id))return;
    sheet('ready',labelOf(id),id,'已放入背包','<div class="served">'+itemIcon(id)+'<p>'+supplies[id][1]+'</p><b>'+yields(id)+'</b></div><footer><button id="later">稍后再吃</button><button class="primary" id="now">'+(id==='tea'?'趁热喝':'趁热吃')+'</button></footer>',()=>{
     $('#later').onclick=panelClose;
     $('#now').onclick=()=>taskStart(supplies[id][3],2.9,'享用'+labelOf(id),null,id,()=>{eatOne(id);say('热乎乎的'+labelOf(id)+'　·　健康 +'+supplies[id][2].health)})
    })
   })
  };
  if($('#campSleep'))$('#campSleep').onclick=()=>bedMenu(s)
 })
}
function bedMenu(s){
 const camp=s.kind==='camp',now=hourOfDay(),dawn=until(6.25);
 const choices=[[2,'打个盹'],[8,'睡一觉']];
 if(dawn<=16&&dawn>.25)choices.push([dawn,'睡到清晨']);
 const opts=choices.map(([h,label],i)=>'<button class="row" data-rest="'+i+'" '+(camp&&h>burnLeft(s)+.0001?'disabled':'')+'>'+itemIcon('bed')+'<div><strong>'+label+'</strong><small>'+h.toFixed(1)+' 小时 · 预计恢复 '+Math.round(Math.min(100-life.energy,h*12))+' 精力</small></div><b>'+(now+h>=24?'次日 ':'')+timeStr(life.time+h)+'</b></button>').join('');
 const tip=camp?'露宿时，营火须能烧到醒来。还剩 '+burnLeft(s).toFixed(1)+' 小时。':'睡眠会消耗饱腹和水分，充足时还能恢复生命与健康。';
 sheet('sleep',camp?'营地睡袋':'木床','bed','现在是 '+timeStr(life.time)+'　·　精力 '+roundStat('energy'),restInfo34(s)+'<p class="advice">'+tip+'</p>'+opts+(camp?'<footer><button id="toFire">回到营火</button></footer>':''),()=>{
  if(camp)$('#toFire').onclick=()=>cookMenu(s);
  for(const b of document.querySelectorAll('[data-rest]'))b.onclick=()=>{
   const h=choices[+b.dataset.rest][0];
   taskStart('sleep',4,'入睡',s,null,()=>{
     life.flags.rested=true;life.days++;rate=1;say('第 '+dayNumber()+' 天　'+timeStr(life.time)+'　·　醒来了')
   },{hours:h})
  }
 })
}
function clockMenu(){
 if(life.field31?.captive)return;
 const moments=[[6.25,'晨曦'],[12,'正午'],[18.25,'晚霞'],[21.5,'星夜']].map(([h,t])=>[until(h),h,t]).sort((a,b)=>a[0]-b[0]);
 const opts=moments.map(([d,h,t],i)=>'<button data-pass="'+i+'"><b>'+t+'</b><small>'+(h<=hourOfDay()?'明日 ':'')+timeStr(h)+'</small></button>').join('');
 sheet('clock','旅途手记','clock','第 '+dayNumber()+' 天　·　'+timeStr(life.time)+'　'+dayPart(hourOfDay()),
 forecast34()+archiveButton35()+'<button class="openNotes33" id="notesTime33">战地手记　·　辨向　绘图　狙击　›</button><p class="advice">走访了 '+Object.keys(life.visits).length+' 间农舍，享用过 '+life.meals+' 份熟食。'+(dayNumber()>=4?'你已经在这里度过三天。':'')+'</p><p>'+(trial34?'天气体验 · 暂停巡逻':'击倒 '+(front31.ai?.units.filter(e=>!e.hp).length||0)+' 名巡逻兵　·　被俘 '+(life.field31?.captures||0)+' 次　·　逃脱 '+(life.field31?.escapes||0)+' 次')+'　·　'+(life.field31?.bridged?'已抵达北岸':'沿村道向北穿过双溪桥')+'</p><h3>原地等到</h3><div class="periods">'+opts+'</div><p class="tip">等待会消耗饱腹、水分和精力。想恢复精力，可以去农舍睡觉。</p><h3>时间流速</h3><div class="periods speeds">'+[1,4,12].map(n=>'<button data-rate="'+n+'" class="'+(rate===n?'primary':'')+'">'+n+' 倍</button>').join('')+'</div><p class="tip">V 收放武器 · G 靶场 · WASD 移动 · Shift 跑 · 鼠标转向 · Alt 光标 · E 互动 · I 背包 · M 地图 · B 换装 · C 蹲伏 · H 隐藏界面</p><footer><button id="newgame">重新开始</button><span>'+(trial34||drill32||frontTrial35?'体验进度不保存':canSave?'本机自动保存':'浏览器未允许本机存档')+'</span></footer>',()=>{
  $('#notesTime33').onclick=()=>{panelClose();notebook33()};
  bindForecast34();bindArchive35();
  for(const b of document.querySelectorAll('[data-rate]'))b.onclick=()=>{rate=+b.dataset.rate;panelClose();say('时间流速 ×'+rate)};
  for(const b of document.querySelectorAll('[data-pass]'))b.onclick=()=>{
    const h=moments[+b.dataset.pass][0];
    taskStart('wait',3.95,'等候',null,null,()=>{rate=1;say('第 '+dayNumber()+' 天　·　'+dayPart(hourOfDay()))},{hours:h})
  };
  $('#newgame').onclick=()=>sheet('reset','重新出发','bag',trial34||drill32||frontTrial35?'只重置此次体验':'本机的旅程进度将重置','<p>当前物资、时间和探索记录会清空，装扮也会重置。</p><footer><button id="cancelReset">取消</button><button id="yesReset" class="primary">确认重开</button></footer>',()=>{
    $('#cancelReset').onclick=clockMenu;
    $('#yesReset').onclick=()=>newRun32()
  })
 })
}
const markFor={sign35:'map',salute35:'house',wood:'wood',well:'water',crate:'chest',apple:'apple',berry:'berry',pantry:'bread',door:'house',exit:'exit',rack:'wood',camp:'fire',hearth:'fire',bed:'bed',chest:'chest'};
function objective(){
 const flags=life.flags,zone=inZone();
 function near(kind,fn=()=>true){return zone.filter(s=>s.kind===kind&&fn(s)).sort((a,b)=>gapTo(a)-gapTo(b))[0]}
 function plan(title,s,art='house',open){return {title,s,art:s?markFor[s.kind]:art,open}}
 const enter=near('door'),exit=near('exit'),bed=near('bed'),fire=indoors()?roomFire:near('camp');
 if(life.water<20&&getQty('water'))return plan('喝点水',null,'water',()=>bagMenu('water'));
 if(life.food<20&&Object.keys(life.bag).some(k=>supplies[k][2]?.food))return plan('吃点东西',null,'bread',()=>bagMenu(Object.keys(life.bag).find(k=>supplies[k][2]?.food)));
 if(!indoors()&&life.field31?.cache&&player.z> -52)return plan('找回遗失装备',null,'chest',()=>$('#guide').click());
 if(!indoors()&&player.z< -48&&!trial34){
  const here=contact35();
  if(here)return plan(here.kind==='salute35'?'向三连报到':here.verb+here.label,here);
  return plan(nextIntel35(),null,'map',openIntel35)
 }
 if(!flags.inside&&enter)return plan('走进'+enter.label,enter);
 const meal=Object.keys(cookbook).find(getQty);
 if(!flags.meal&&meal)return plan('享用'+labelOf(meal),null,meal,()=>bagMenu(meal));
 if(!flags.meal){
  if(!getQty('potato')&&!(getQty('tin')&&getQty('carrot'))&&!(getQty('water')&&getQty('berry'))){
   const p=near('pantry',s=>!isEmpty(s));if(p)return plan('搜寻食物柜',p);
   return enter?plan('去农舍找食材',enter):plan('去别处找食材',exit)
  }
  if(!burnLeft(fire)&&getQty('wood')<2){
   const wood=indoors()?near('rack',s=>!isEmpty(s)):near('wood',s=>!isEmpty(s));
   return plan('收集两捆干柴',wood||exit||enter)
  }
  return plan(burnLeft(fire)?'做一顿热饭':'点燃'+fire.label,fire)
 }
 if(!flags.rested)return bed?plan('在木床上休息',bed):plan('找个住处睡一觉',enter);
 if(indoors())return plan('出门继续探索',exit);
 if(life.water<40&&getQty('water')<1)return plan('去井边打水',near('well'));
 if(!trial34)return plan(nextIntel35(),null,'map',openIntel35);
 const next=near('door',s=>!life.visits[s.index]);
 return next?plan('探访'+next.label,next):plan('查看旅途手记',null,'clock',clockMenu)
}
function bootUI(){
 $('#exitDoor').innerHTML=itemIcon('exit')+'<span>出门</span>';
 $('#exitDoor').onclick=()=>toSite(insideStops.find(s=>s.kind==='exit'));
 $('#bagButton').innerHTML=itemIcon('bag')+'<span>背包</span>';$('#bagButton').onclick=()=>bagMenu();
 $('#hpPic').innerHTML=itemIcon('heart');$('#healthPic').innerHTML=itemIcon('health');$('#dayPic').innerHTML=itemIcon('clock');
 $('#feeling34').onclick=()=>bagMenu();$('#timeButton').onclick=clockMenu;$('#vitals').onclick=()=>bagMenu();$('#use').onclick=handleAction;
 $('#mission').onclick=()=>{
   if(routePlan){routePlan=null;still();return}
   const o=objective();if(o.open)o.open();else if(o.s)toSite(o.s)
 };
 if(!canSave)say('本机存档不可用，请允许浏览器存储数据');
}
const hudCache={};
function put(id,str){if(hudCache[id]!==str){$(id).textContent=str;hudCache[id]=str}}
function paintPins(goal){
 const W=innerWidth,H=innerHeight,max=indoors()?14:26;
 const sites=inZone().filter(s=>gapTo(s)<max&&!isEmpty(s)&&(s.kind!=='salute35'||friendly35()));
 const ordered=sites.sort((a,b)=>(a===goal?-1:b===goal?1:gapTo(a)-gapTo(b)));
 let selected=[],limit=indoors()?6:5;
 for(const s of ordered){
   if(selected.length>=limit)break;
   const y=s.y+(s.kind==='hearth'||s.kind==='camp'?2.13:s.kind==='exit'?.18:.61);
   const p=V(s.fx,y,s.fz).project(camera);
   const x=(p.x+1)*W/2;
   let v=(1-p.y)*H/2;
   if(!indoors()&&Math.abs(x-W/2)<.147*H&&v>H*.39&&v<.98*H){
     if(v>H*.62&&s!==goal&&s!==nearSite)continue;
     v=H*.39
   }
   if(p.z>1||p.z<0||x<20||x>W-20||v<55||v>H-45)continue;
   if(v<133&&(x<210||x>W-260))continue;
   if(selected.some(o=>Math.hypot(o.x-x,o.v-v)<(W<720?39:49)))continue;
   const tagged=(s.kind==='sign35'||s.kind==='salute35'||s===goal)&&(!indoors()||gapTo(s)>2.8);
   selected.push({s,x,v,tagged})
 }
 const stamp=selected.map(o=>o.s.id+(o.tagged?'+':'')).join();
 const root=$('#tags');
 if(scenePinStamp!==stamp){
  scenePinStamp=stamp;root.replaceChildren();
  for(const {s,tagged} of selected){
   const b=document.createElement('button');
   b.title=s.verb+' · '+s.label;b.setAttribute('aria-label',b.title);
   b.className='pin'+(tagged?' tagged':'');
   b.innerHTML=itemIcon(markFor[s.kind])+(tagged?'<span>'+s.label+'</span>':'');
   b.onclick=()=>toSite(s);root.append(b)
  }
 }
 selected.forEach((o,i)=>{
  const b=root.children[i],important=o.s===goal||o.s===nearSite;
  b.style.left=o.x.toFixed(1)+'px';b.style.top=o.v.toFixed(1)+'px';
  b.classList.toggle('hot',important);
  b.classList.toggle('distant',!important&&!indoors()&&gapTo(o.s)>6)
 })
}
function survivalFrame(dt){
 if(toastTime>0&&(toastTime-=dt)<=0)$('#message').hidden=true;
 $('#actionBar').hidden=!task;
 if(locked()||combat.range)return;
 put('#date','第 '+dayNumber()+' 天　'+timeStr(life.time)+(rate!==1?' ×'+rate:''));
 weatherHUD34();
 put('#hpvalue','生命 '+roundStat('hp')+' / '+hpMax());put('#healthvalue','健康 '+roundStat('health'));
 $('#hpbar').style.width=Math.min(100,life.hp/hpMax()*100).toFixed(1)+'%';$('#healthbar').style.width=roundStat('health')+'%';
 if(life.field31?.captive){nearSite=null;return}
 const q=objective(),s=q.s;
 nearSite=inZone().filter(o=>gapTo(o)<(o.reach||1.6)&&!isEmpty(o)).sort((a,b)=>gapTo(a)-gapTo(b))[0];
 const use=$('#use'),b=$('#mission');
 const danger=life.water<17?'口渴':life.food<17?'饥饿':life.energy<14?'疲惫':'';
 const title=routePlan?'前往'+routePlan.stop.label:q.title;
 const dist=routePlan?Math.ceil(gapTo(routePlan.stop)):s?Math.ceil(gapTo(s)):null;
 const hint=(danger?danger+' · ':'')+(routePlan?'点击停止':s?'点击前往':q.open?'点击查看':'')+(dist?'　'+dist+' m':'');
 const stamp=title+hint;
 if(missionStamp!==stamp){
  missionStamp=stamp;b.innerHTML=itemIcon(routePlan?markFor[routePlan.stop.kind]:q.art)+'<span><small>'+hint+'</small><b>'+title+'</b></span>';
  b.classList.toggle('danger',!!danger)
 }
 use.hidden=!nearSite||!!routePlan;
 if(nearSite&&!routePlan){
  const text=nearSite.kind==='exit'?'走出农舍':nearSite.kind==='well'?'井边取水':nearSite.kind==='bed'?'上床休息':nearSite.kind==='door'?'进入'+nearSite.label:nearSite.kind==='camp'||nearSite.kind==='hearth'?'查看'+nearSite.label:nearSite.kind==='apple'?'摘苹果':nearSite.kind==='rack'?'取干柴':nearSite.verb+nearSite.label;
  if(use.dataset.what!==text){use.dataset.what=text;use.innerHTML='<kbd>E</kbd>'+text}
 }
 if(!params.carry&&!document.body.classList.contains('clean'))paintPins(s)
}

// A temporary practice line in the fields. Nothing added here changes the village's
// collision lists, its random sequence, or what the player can loot in story mode.
function createRangeProps(){
 const root=group(scene),fixed=new T.Group(),targets=[],springs=[],flags=[];
 root.name='麦田靶场';
 const wood=0xa55728,pine=0xe79748,bark=0x63351f,band=0x454345,straw=0xf0b544,blue=0x287591,red=0xe83a28,cream=0xffe8ac;
 const primitive=(p,g,x,y,z,c,w=0)=>{const m=env.mesh(p,g,c,w);m.position.set(x,y,z);return m};
 const timber=(p,x,y,z,w,h,d,c=wood,edge=.014)=>primitive(p,new T.BoxGeometry(w,h,d),x,y,z,c,edge);
 const peg=(p,x,y,z,r,h,c,edge=.006)=>primitive(p,new T.CylinderGeometry(r,r,h,10),x,y,z,c,edge);
 const bar=(p,a,b,w,d,c,edge)=>{
  const m=timber(p,0,0,0,w,a.distanceTo(b),d,c,edge);
  m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return m
 };
 // One shared solid mesh with a bevelled wood rim, inset enamel and brass rivets.
 // Local +Z is the shooting side, local z=0 is the exact scoring plane.
 const pos=[],rgb=[],idx=[];
 function vertex(x,y,z,c,k=1){
  pos.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k);return pos.length/3-1
 }
 function ring(r,z,r2,z2,color,shade=0,px=0,py=0,n=72){
  const c=new T.Color(color),begin=pos.length/3;
  for(let i=0;i<=n;i++){
   const t=(i%n)/n*TAU,x=cos(t),y=sin(t),k=1+shade*(.7*y+.3*x-.45);
   vertex(px+x*r,py+y*r,z,c,k);vertex(px+x*r2,py+y*r2,z2,c,k);
   if(i){const j=begin+i*2;idx.push(j-2,j-1,j+1,j+1,j,j-2)}
  }
 }
 ring(1.06,-.153,0,-.153,0x84451f);
 ring(1.095,-.13,1.06,-.153,0x572919);
 ring(1.095,-.016,1.095,-.13,0x874218,.52);
 ring(1.075,.006,1.095,-.016,0x522915,.38);
 ring(1.055,.012,1.075,.006,0xffc364,.4);
 ring(1.012,.012,1.055,.012,0xc86e32,.24);
 ring(1,0,1.012,.012,0x653321,.55);
 let r0=0;
 for(const [r,c] of [[.093,0xffe250],[.105,0xe69414],[.168,0xffd449],[.198,0xfff4c3],[.393,0xee3626],[.411,0xbf261f],[.588,0xfff7d8],[.781,0x22597a],[.8,0x123c59],[.946,0xfff3d6],[.995,0x3e2b24],[1,0x412311]]){
  ring(r0,0,r,0,c);r0=r
 }
 for(let j=0;j<8;j++){
  const a=(j+.5)*TAU/8,x=1.033*cos(a),y=1.033*sin(a);
  ring(0,.018,.021,.012,0x673015,0,x,y,10);
  ring(0,.025,.014,.018,0xffdb8e,.26,x,y,10)
 }
 const plate=new T.BufferGeometry();
 plate.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 plate.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 plate.setIndex(idx);plate.computeVertexNormals();
 const enamel=new T.MeshBasicMaterial({vertexColors:true});
 const sites=[[4.73,3.02,6.05,.75],[-2.88,1.70,0,.81],[.95,1.91,-8,.92],[-1.72,2.10,-18.4,.99],[8.6,2.18,-33.25,1.15]];
 for(const [x,y,z,radius] of sites){
  const center=V(x,y,z),baseY=floorAt(x,z),face=group(root,x,y,z);
  const m=new T.Mesh(plate,enamel);m.scale.setScalar(radius);m.castShadow=true;face.add(m);
  const rig=group(fixed,x,baseY,z-.26),h=y-baseY;
  const foot=radius*.69;
  for(const d of [-1,1]){
   bar(rig,V(d*foot,-.25,0),V(d*radius*.27,h+.23,0),.15,.155,wood,.016);
   bar(rig,V(d*foot,-.20,-1.17),V(d*radius*.31,h-.18,-.1),.137,.127,pine,.015);
   timber(rig,d*foot,.103,-.51,.212,.18,1.56,bark);
  }
  timber(rig,0,h,-.073,1.7*radius,.215,.168,bark);
  const brace=h-radius*1.10-.19;
  timber(rig,0,brace,.112,1.6*radius,.20,.09,pine);
  timber(rig,0,brace,.16,.55,.204,.022,red,.002);
  for(const d of [-1,1])peg(rig,.59*d*radius,brace,.166,.037,.038,band).rotation.x=PI/2;
  const state={face,age:2,size:0,centerZ:z};springs.push(state);
  targets.push({face,center,radius,hit(bull){state.age=0;state.size=bull?.157:.092}})
 }
 // Chalked timber at the firing line, with two little arrows on each side.
 const line=14.88;
 for(let i=-8;i<=8;i++){
  const x=i*.294,y=floorAt(x,line);
  const piece=timber(fixed,x,y+.002,line,.298,.095,.145,Math.abs(i)<5?cream:i%2?red:cream,.003);
  piece.rotation.z=Math.atan2(floorAt(x+.147,line)-floorAt(x-.147,line),.294)
 }
 function ammo(x,z,side){
  const g=group(fixed,x,land(x,z)-.038,z);
  g.rotation.y=side*.21;
  const olive=0x77753b,khaki=0xb9aa5e,iron=0x504136;
  timber(g,0,.414,0,1.44,.8,.905,olive);
  timber(g,0,.839,0,1.49,.127,.949,khaki);
  timber(g,0,.135,0,1.49,.164,.947,khaki);
  for(const s of [-1,1]){
   timber(g,.49*s,.48,0,.092,.864,.958,iron,.006);
   timber(g,.49*s,.712,.487,.125,.202,.064,0x998163,.007);
   timber(g,.49*s,.717,.53,.073,.072,.032,0xe8bf6c,.004);
   timber(g,s*.74,.514,0,.107,.078,.37,iron,.01);
  }
  // A stripe with three vertical cartridge stencils.
  for(let i=-1;i<=1;i++){
   timber(g,i*.13,.46,.46,.062,.163,.015,cream,0);
   peg(g,i*.13,.553,.46,.03,.039,cream,0)
  }
  if(side<0){
   const top=group(g,.06,.905,0);top.rotation.y=.18;
   timber(top,0,.245,0,.86,.49,.54,pine);
   timber(top,0,.481,0,.90,.095,.58,wood);
   for(const s of [-1,1])timber(top,s*.28,.26,0,.057,.549,.594,iron,.008);
   timber(top,0,.34,.291,.12,.16,.052,0xf1c063,.007);
  }else{
   timber(g,-.05,.93,0,.67,.083,.42,0x594538,.008);
   for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const u=-.265+i*.143,v=j*.16-.077;
    peg(g,u,1.079,v,.049,.241,0xf7b04c);
    peg(g,u,1.177,v,.05,.042,0xffdd7b,.003);
    primitive(g,new T.CylinderGeometry(.019,.034,.101,8),u,1.249,v,0xb96231,.006);
   }
  }
 }
 ammo(-3.08,13.74,-1);ammo(3.27,13.84,1);
 // Cotton wind pennants have individual flutter and retain thickness on the edge.
 function pennant(x,z,side){
  const y=floorAt(x,z),pole=group(fixed,x,y,z),h=3.14;
  peg(pole,0,(h-.3)/2,0,.051,h+.3,pine,.01);
  peg(pole,0,.519,0,.079,1.13,wood,.006);
  for(const v of [1.07,2.52,3.08])peg(pole,0,v,0,.077,.084,band);
  peg(pole,0,h+.024,0,.082,.078,0xffc751,.01);
  const pt=[],ix=[],cs=[];
  for(let i=0;i<=10;i++){
   const a=i/10;
   for(const sign of [1,-1]){
    pt.push(side*(.047+a*1.02),sign*.263*(1-.95*a)-a*.069,0);
    const c=new T.Color(i===0||i===3?cream:side>0?red:blue);
    cs.push(c.r,c.g,c.b)
   }
   if(i){const j=i*2;ix.push(j-2,j-1,j,j,j-1,j+1)}
  }
  const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pt,3);
  g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ix);
  const banner=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));banner.position.set(x,y+2.8,z);
  root.add(banner);flags.push({p,pt,side})
 }
 pennant(-3.51,11.35,-1);pennant(4.63,11.17,1);
 // Burlap rests on the margins of the lane. Leave the central sightlines clear.
 function bales(x,z,side){
  const pile=group(fixed,x,land(x,z)-.12,z);pile.rotation.y=-side*.151;if(side<0)pile.scale.x=.72;
  for(const [u,v,a] of [[-.69,.427,0],[.694,.427,0],[-.11,1.121,.167]]){
   const b=group(pile,u,v,0);b.rotation.y=a*side;
   timber(b,0,0,0,1.36,.671,.853,straw,.019);
   timber(b,.011,.247,.43,1.285,.061,.036,0xffd973,0);
   for(const d of [-1,1])timber(b,d*.378,.004,0,.046,.71,.895,bark,.005)
  }
 }
 bales(5.85,4.73,1);bales(-4.02,-1.17,-1);
 // One draw for all static fittings and another for their cocoa outlines.
 const shell=group(root);batch(fixed,shell,true);fixed.clear();
 let time=0;
 function frame(dt){
  if(!root.visible)return;
  time+=dt;
  for(const a of springs)if(a.age<1){
   a.age+=dt;
   a.face.rotation.x=a.age>=1?0:-a.size*sin(a.age*29)*Math.exp(-7*a.age);
   a.face.position.z=a.face.rotation.x*.22+a.centerZ
  }
  for(const {p,pt,side} of flags){
   for(let i=0;i<p.count;i++){
    const f=Math.floor(i/2)/10,phase=side*2+f*6-time*5;
    p.setY(i,pt[i*3+1]+f*.047*sin(phase+.35));
    p.setZ(i,f*(.12*cos(phase)+.091*sin(.6*phase)))
   }
   p.needsUpdate=true
  }
  const daylight=typeof hourOfDay==='function'?sm(5,8,hourOfDay())*(1-sm(17,20,hourOfDay())):1;
  enamel.color.setRGB(.655+.345*daylight,.736+.264*daylight,.847+.153*daylight)
 }
 return {root,targets,frame}
}

// P3 — small, short-lived bursts in the same flat palette as the countryside.
// Every particle uses a reusable transform. No meshes, textures or timers per shot.
const rangeFx=(()=>{
 const rand=(a,b)=>a+(b-a)*Math.random(), UP=V(0,1,0);
 const scratch=new T.Object3D(), ink=new T.Color(), right=V(), forward=V(), delta=V();
 const pool=[],batches=[],sounds=new Map();
 let parent,chip,dart,fume,caseBody,collar,tip,flash,sweep,cursor=0,pending=null,sndCtx,warming=false,live=false;
 function batch(geometry,capacity,opacity=1,add=false){
  const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:opacity<1,opacity,depthWrite:opacity===1,
        blending:add?T.AdditiveBlending:T.NormalBlending,fog:!add});
  const mesh=new T.InstancedMesh(geometry,mat,capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0,ink);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
  batches.push(mesh);parent.add(mesh);return mesh
 }
 function put(batchObj,c){
  if(batchObj.count>=batchObj.instanceMatrix.count)return;
  scratch.updateMatrix();batchObj.setMatrixAt(batchObj.count,scratch.matrix);
  ink.setHex(c);batchObj.setColorAt(batchObj.count++,ink)
 }
 function init(){
  if(parent)return;
  parent=group(scene);parent.name='靶场 · 飞散与烟尘';
  chip=batch(new T.BoxGeometry(1,1,1),140);
  dart=batch(new T.OctahedronGeometry(1),128);
  fume=batch(new T.IcosahedronGeometry(1,0),60,.20);
  caseBody=batch(new T.CylinderGeometry(.89,1,1,8),12);
  collar=batch(new T.CylinderGeometry(1.14,1.14,1,8),12);
  tip=batch(new T.CylinderGeometry(.7,.7,1,8),12);
  flash=batch(new T.IcosahedronGeometry(1,0),8,.24,true);
  sweep=batch(new T.CylinderGeometry(.42,1,1,5),8,.65,true);
  for(let i=0;i<320;i++)pool.push({p:V(),v:V(),axis:V(),spin:V(),alive:false})
 }
 // Long axis of all splinters, streaks and casings is local Y.
 function particle(kind,p,velocity,size,life,color,gravity=0,ratio=1){
  const b=pool[cursor];cursor=(cursor+1)%pool.length;
  b.p.copy(p);b.v.copy(velocity);b.kind=kind;b.life=life;b.size=size;b.color=color;
  b.gravity=gravity;b.t=0;b.fresh=true;b.alive=true;b.ratio=ratio;b.bounces=0;
  b.spin.set(rand(-14,14),rand(-17,17),rand(-21,21));
  b.axis.copy(velocity).normalize();
  return b
 }
 function casing(index,p,d){
  right.crossVectors(d,UP).normalize();
  if(right.lengthSq()<.01)right.set(1,0,0);
  const vel=right.clone().multiplyScalar(rand(1.55,2.05)).addScaledVector(d,rand(-.75,-.24));
  vel.y=rand(1.24,1.9);
  const b=particle('brass',p,vel,[.024,.025,.029][index],2.05,0xffca56,9.8,[2.46,3.8,4.14][index]);
  b.spin.x=rand(17,26);b.spin.z=rand(15,24);
 }
 const marks={
  target:[0xffffdf,0xfb7041,0xffefbd,0xfffaf0],wood:[0xb45927,0xe79c47,0xffdf85,0xf9c970],
  stone:[0xc7b49a,0x8b7867,0xf5dcbd,0xb09787],dirt:[0xa86f3f,0xb5793b,0xe09750,0xfab761]
 };
 function shoot(index,muzzle,eject,point,material,bull){
  if(!parent)init();
  live=parent.visible=true;
  forward.subVectors(point,muzzle);
  const len=Math.max(.01,forward.length());forward.normalize();
  if(!forward.lengthSq())forward.set(0,0,-1);
  const power=[.83,1.03,1.24][index],start=muzzle.clone().addScaledVector(forward,.036);
  // The sight only shows the far field. Keep smoke off the optical reticle.
  const scoped=index===2&&typeof combat!=='undefined'&&combat.zoom>.72;
  right.crossVectors(forward,UP).normalize();
  const top=right.clone().cross(forward);
  if(!scoped){
   // A hot core, tapering petals and little embers off the end of the barrel.
   particle('petal',start,forward,.39*power,.076,0xff891a,0,.31);
   particle('petal',start,forward,.327*power,.084,0xffffb0,0,.223);
   particle('bloom',start,forward,.31*power,.083,0xffab35);
   for(let j=0;j<7;j++){
    const a=j*TAU/7+rand(-.12,.12);
    delta.copy(forward).multiplyScalar(rand(.2,1.25)).addScaledVector(top,cos(a)).addScaledVector(right,sin(a)).normalize();
    particle('petal',start,delta,rand(.115,.195)*power,.066,j%2?0xffb132:0xffec68,0,.209);
    if(j<3)particle('spark',start,delta.multiplyScalar(2.65).addScaledVector(forward,3),.096,.122,0xffde5a,3)
   }
   for(let j=0;j<4;j++){
    delta.copy(forward).multiplyScalar(.47+.46*j);delta.y+=rand(.37,.62);
    particle('smoke',start,delta,rand(.073,.13)*power,rand(.34,.56),0xfff7d7,-.38)
   }
  }
  if(len>1.05&&!scoped){
   const trace=particle('trace',start,forward,Math.min(6.2,len*.42),.057,0xffcf58);
   trace.distance=len;
  }
  if(index===2)pending={eject:eject.clone(),direction:forward.clone(),remaining:.39};
  else casing(index,eject,forward);
  if(material!=='air'){
   const s=clamp(.71+len*.021,.8,1.87);
   const front=point.clone().addScaledVector(forward,-.09);
   const metal=material==='metal',paper=material==='target',stone=material==='stone';
   const colors=marks[material]||marks.dirt;
   for(let j=0;j<(metal?11:8);j++){
    delta.set(rand(-1.91,1.91),rand(.35,2.95),rand(-1.52,1.52)).addScaledVector(forward,rand(-2,-.4)).multiplyScalar(s);
    if(metal||stone&&j<3){
     particle('spark',front,delta.multiplyScalar(1.72),s*rand(.125,.28),rand(.136,.32),j%2?0xffdd46:0xfff7cf,9.8);
    }else{
     particle('chip',front,delta,rand(.024,.054)*s,rand(.29,.62),colors[j%4],paper?4.8:11.4,
      paper?1.42:material==='wood'?3.32:1.1)
    }
   }
   for(let j=0;j<(metal?2:5);j++){
    delta.set(rand(-.93,.93),rand(.36,1.53),rand(-.79,.79)).addScaledVector(forward,-.62);
    particle('smoke',front,delta,s*rand(.12,.24),rand(.32,.62),material==='dirt'?0xf1b47b:stone?0xdddaca:0xfff7d4,-.22)
   }
   if(metal||paper){
    particle('bloom',front,forward,.29*s,.15,bull?0xffee52:0xffbe72);
    if(bull)for(let j=0;j<6;j++){
     delta.copy(top).multiplyScalar(cos(j*TAU/6)).addScaledVector(right,sin(j*TAU/6)).addScaledVector(forward,-.2).normalize();
     particle('petal',front,delta,.38*s,.136,0xffff8e,0,.115)
    }
   }
  }
  audio('fire',index);
  if(material!=='air')audio(bull?'bull':material,index,clamp(len/300,.033,.212),clamp(1.2-len*.009,.59,1))
 }
 function frame(dt,indoor){
  if(!parent)return;
  if(!warming&&typeof requestIdleCallback==='function'&&params.sound&&audioCtx&&bus){
   warming=true;
   const ctx=audioCtx,jobs=[['fire',1],['fire',0],['fire',2],['target',1],['case',0]];
   function preload(){
    if(ctx!==audioCtx||ctx.state==='closed')return;
    try{
     if(sndCtx!==ctx){sounds.clear();sndCtx=ctx}
     sample(ctx,...jobs.shift());
     if(jobs.length)requestIdleCallback(preload)
    }catch{}
   }
   requestIdleCallback(preload)
  }
  parent.visible=!indoor;
  if(!live)return;
  if(indoor){
   for(const b of pool)b.alive=false;pending=null;live=false;
   for(const m of batches)m.visible=false;
   return
  }
  if(pending && (pending.remaining-=dt)<=0){
   const e=typeof ejectWorld==='function'?ejectWorld():pending.eject;
   casing(2,e.distanceToSquared(pending.eject)<1.8?e:pending.eject,pending.direction);pending=null
  }
  for(const m of batches)m.count=0;
  for(const b of pool){
   if(!b.alive)continue;
   // Preserve one frame even on a very slow GPU.
   const h=b.fresh?0:dt;b.fresh=false;b.t+=h;
   if(b.t>=b.life){b.alive=false;continue}
   const t=b.t,u=t/b.life,k=1-u,p=b.p,v=b.v,r=b.size;
   scratch.position.copy(p);
   if(b.kind==='petal'||b.kind==='bloom'||b.kind==='trace'){
    const d=b.axis;
    scratch.quaternion.setFromUnitVectors(UP,d);
    if(b.kind==='trace'){
     const length=r*(.78+.22*k);
     scratch.scale.set(.013*k,length,.013*k);
     scratch.position.addScaledVector(d,.5*length+.8+(b.distance-length-.8)*u);
     put(sweep,b.color)
    }else if(b.kind==='petal'){
     const l=r*(1-u*u);
     scratch.position.addScaledVector(d,l*.85);scratch.scale.set(l*b.ratio,l,l*b.ratio);put(dart,b.color)
    }else{
     scratch.position.addScaledVector(d,r*.44);scratch.scale.setScalar(r*Math.sqrt(k));put(flash,b.color)
    }
    continue
   }
   p.addScaledVector(v,h);p.y-=.5*b.gravity*h*h;v.y-=b.gravity*h;
   scratch.position.copy(p);
   scratch.rotation.set(t*b.spin.x,t*b.spin.y,t*b.spin.z);
   if(b.kind==='brass'){
    const floor=floorAt(p.x,p.z)+.021;
    if(p.y<=floor&&v.y<=0){
     p.y=floor;
     if(!b.bounces)audio('case',0,0,.78);
     v.y=b.bounces++<2?Math.abs(v.y)*.32:0;v.x*=.65;v.z*=.65;
     if(b.bounces>2){v.setScalar(0);b.spin.setScalar(0);b.gravity=0}
    }
    if(b.bounces>2)scratch.rotation.set(Math.PI*.5,p.x*3,0);
    const w=r*Math.min(1,k*6),l=w*b.ratio;
    scratch.position.copy(p);scratch.scale.set(w,l,w);put(caseBody,b.color);
    delta.copy(UP).applyQuaternion(scratch.quaternion);
    scratch.position.addScaledVector(delta,-.41*l);scratch.scale.set(w,.16*l,w);put(collar,0x98501c);
    scratch.position.addScaledVector(delta,.91*l);scratch.scale.set(w,.02*l,w);put(tip,0x5d381e)
   }else if(b.kind==='smoke'){
    v.multiplyScalar(Math.exp(-h*3));v.x+=h*.69;
    const l=r*(.37+1.24*Math.sin(Math.PI*Math.sqrt(u)))*Math.min(1,4*k);
    scratch.scale.set(l,l*.83,l*.92);put(fume,b.color)
   }else if(b.kind==='spark'){
    const l=r*Math.sqrt(k);
    if(v.lengthSq()>.0001)scratch.quaternion.setFromUnitVectors(UP,delta.copy(v).normalize());
    scratch.scale.set(.128*l,l,.128*l);put(dart,b.color)
   }else{
    const l=r*Math.min(1,5*k);
    scratch.scale.set(l,l*b.ratio,l*.5);put(chip,b.color)
   }
  }
  live=!!pending;
  for(const m of batches)if((m.visible=m.count>0)){
   live=true;
   m.instanceColor.needsUpdate=true;m.instanceMatrix.needsUpdate=true
  }
 }
 // Non-musical Foley. Synthesise short, cached PCM from coloured noise and
 // damped resonances on first use. Voice pitch varies slightly on replay.
 function sample(ctx,event,w){
  const key=event+':'+(event==='fire'||event==='bolt'||event==='in'?w:'');
  if(sounds.has(key))return sounds.get(key);
  const hz=ctx.sampleRate;
  const duration=event==='fire'?[.59,.82,1.08][w]:event==='bull'||event==='finish'?.62:event==='metal'||event==='target'?.47:.34;
  const buffer=ctx.createBuffer(1,Math.ceil(duration*hz),hz),wave=buffer.getChannelData(0);
  function noiseHit(at,gain,decay,low,high,rise=.00065){
   const a=1-Math.exp(-TAU*low/hz),b=1-Math.exp(-TAU*high/hz);
   const fall=Math.exp(-1/(hz*decay)),top=Math.min(wave.length,Math.ceil((at+decay*7)*hz));
   let lower=0,upper=0,env=gain,edge=0;
   for(let i=Math.floor(at*hz);i<top;i++){
    const n=2*Math.random()-1;
    lower+=(n-lower)*a;upper+=(n-upper)*b;
    edge=Math.min(1,edge+1/(rise*hz));
    wave[i]+=env*(upper-lower)*edge;env*=fall
   }
  }
  function ring(at,gain,freq,decay,drop=0){
   const fall=Math.exp(-1/(hz*decay)),top=Math.min(wave.length,Math.ceil((at+decay*7)*hz)),settle=Math.exp(-1/(hz*decay*.34));
   let phase=0,env=gain,delta=drop;
   for(let i=Math.floor(at*hz);i<top;i++){
    wave[i]+=env*Math.sin(phase);
    phase+=(freq+delta)*TAU/hz;delta*=settle;env*=fall
   }
  }
  function metal(at,loud,pitch=1){
   noiseHit(at,.4*loud,.008,640,8500);
   ring(at,.145*loud,1080*pitch,.012,125);
   ring(at+.001,.09*loud,2730*pitch,.016);
   ring(at+.001,.072*loud,4107*pitch,.009)
  }
  function clack(at,v,pitch=1){
   noiseHit(at,v*.87,.019,140,2200);
   ring(at,.21*v,248*pitch,.022,93);
   metal(at+.004,v*.74,pitch)
  }
  if(event==='fire'){
   // Dry crack, falling low body, then separated hillside reflections.
   const wide=[.72,1,1.33][w];
   noiseHit(0,1.53,.0056*wide,1720,13200,.00025);
   noiseHit(.001,1.81,.021*wide,530,7600,.0006);
   noiseHit(.003,2.3,.043*wide,130,2100,.001);
   ring(.001,.47,[147,109,74][w],.045*wide,128);
   ring(.003,.19,[342,245,177][w],.028*wide,158);
   noiseHit(.005,1.01,.109*wide,50,570,.012);
   noiseHit(.018,.38,.118*wide,180,2700,.029);
   if(w===0){metal(.028,.47,1.18);clack(.058,.36,1.31)}
   if(w===1){noiseHit(.024,.92,.011,1850,9100);clack(.087,.28,.9)}
   if(w===2){noiseHit(.017,.95,.035,290,8200);ring(.02,.23,58,.091,33)}
   for(let j=0;j<4;j++){
    const t=[.087,.149,.231,.314][j]*wide,amount=.53*Math.pow(.68,j);
    noiseHit(t,amount,.046*wide,272,2400,.003);
    noiseHit(t,amount*.98,.091*wide,72,630,.006)
   }
  }else if(event==='target'||event==='metal'||event==='bull'||event==='finish'){
   const full=event==='bull'||event==='finish',f=full?1348:event==='target'?1044:779;
   if(event==='target'||event==='bull')noiseHit(.001,.48,.033,1300,5700);
   noiseHit(.001,.55,.025,350,2380);
   ring(0,.24,f,full?.126:.086,36);
   ring(.001,.115,f*1.021,full?.092:.068);
   ring(.001,.088,f*2.681,.051);
   ring(.004,.06,f*.427,.074);
   if(full)noiseHit(.049,.21,.045,2400,4900)
  }else if(event==='case'){
   metal(0,.39,1.47);metal(.068,.22,1.64);metal(.134,.15,1.38);
   ring(.002,.073,3210,.048)
  }else if(event==='wood'){
   noiseHit(.001,.8,.027,280,4400);ring(.002,.16,229,.025,30);ring(.008,.09,873,.017)
  }else if(event==='stone'){
   noiseHit(0,.81,.021,790,6200);
   for(let i=0;i<4;i++)ring(i*.015,.079,1670+i*379,.013)
  }else if(event==='dirt'){
   noiseHit(.001,.92,.032,75,1060);noiseHit(.003,.41,.029,1345,6700)
  }else if(event==='empty'){
   metal(0,.91,.85);clack(.034,.44,1.19)
  }else if(event==='out'){
   metal(0,.8);noiseHit(.016,.46,.055,400,4600,.023);clack(.087,.66,.88)
  }else if(event==='in'){
   noiseHit(0,.55,.035,250,3800,.027);clack(.046,1,w===0?1.13:.94);metal(.084,.49,1.24)
  }else if(event==='bolt'){
   const duration=w===2?.193:.106;
   clack(0,.83,.91);noiseHit(.012,.49,duration*.47,1100,6000,.014);
   metal(.038,.79,1.26);noiseHit(duration*.66,.36,.027,470,4110,.017);
   clack(duration,1,.79);metal(duration+.022,.65,.83)
  }else if(event==='start'){
   clack(0,.89,1.12);metal(.087,.81,1.27);noiseHit(.014,.34,.037,350,3200,.015)
  }else{
   noiseHit(.001,.89,.061,370,3100,.036);clack(.138,.58,.82)
  }
  // Local soft knee avoids hard clipping and keeps peak level below the
  // shared volume bus even when a case and a target ring coincide.
  const k=event==='fire'?[.73,.8,.85][w]:.74;
  for(let i=0;i<wave.length;i++)wave[i]=Math.tanh(wave[i]*1.27)*k*Math.min(1,(wave.length-i)/128);
  sounds.set(key,buffer);return buffer
 }
 function audio(event,index=1,delay=0,level=1){
  if(!params.sound)return;
  try{
   if(!audioCtx||!bus)audioOn();
   if(!bus||!audioCtx||audioCtx.state==='closed')return;
   const a=audioCtx;
   if(sndCtx!==a){sounds.clear();sndCtx=a}
   const w=clamp(index|0,0,2);
   const src=a.createBufferSource(),amp=a.createGain();
   src.buffer=sample(a,event,w);src.playbackRate.value=rand(.968,1.035);
   amp.gain.value=level;src.connect(amp);amp.connect(bus);
   src.onended=()=>{src.disconnect();amp.disconnect()};
   src.start(a.currentTime+delay)
  }catch{/* An unavailable audio device should not interrupt play. */}
 }
 return {init,frame,shoot,audio}
})();
function initShotFx(){rangeFx.init()}
function playShotFx(index,muzzle,eject,point,material,bull=false){rangeFx.shoot(index,muzzle,eject,point,material,bull)}
function stepShotFx(dt,indoorsBoolean){rangeFx.frame(dt,indoorsBoolean)}
function gunSfx(event,index){rangeFx.audio(event,index)}

// All distances are metres in the village. Fire and reload timers run on the character clock.
const gunBook=[
 {name:'手枪',tag:'近距 · 快拔',power:28,range:15,cap:8,reload:1.5,gap:.25,mag:1.2,raise:.16,recoil:.039,draw:.43},
 {name:'步枪',tag:'中距 · 均衡',power:55,range:40,cap:10,reload:2.4,gap:.65,mag:1.6,raise:.24,recoil:.033,draw:.64},
 {name:'狙击步枪',tag:'远距 · 4 倍镜',power:85,range:65,cap:5,reload:3.2,gap:1.5,mag:4,raise:.36,recoil:.051,draw:.80}
];
const boxIds=['pistolBox','rifleBox','scopeBox'];
const combat={range:false,sleepingRolls:[],primary:1,weapon:1,rounds:[],aim:false,steady:false,breath:1,winded:false,
 raisePose:0,zoom:0,elevation:0,kick:0,recoil:0,offset:0,
 reloadU:-1,drawU:-1,boltU:-1,boltDelay:0,wait:0,opening:0,queued:null,smoothEye:false,eyeDistance:0,
 calm:0,cool:0,fatigue:0,marks:[],challenge:null,lastShot:null,best:0,bestSaved:true,elapsed:0,folded:false};
const practiceKey='homebound.range.3',gunData=()=>gunBook[combat.weapon];
const gunReady=()=>canArm32()&&!indoors()&&!locked()&&params.carry;
const lens351=gunBook.map(w=>w.mag);
const opticPower=()=>mix(1,lens351[combat.weapon],combat.zoom);
// The camera orbits a point just above the ears. Moving along this same axis
// for zoom keeps the point under the reticle fixed at every target distance.
const sightHeight=3.57;
const sightDistance=()=>portrait?7.95:9.05;
const fieldFov=()=>portrait?64:48;
// The range starts at 11 m. A guard can get much closer than that.
const sightPitch=angle=>clamp(angle,-.32,combat.range?.50:1.05);
const freshStats=()=>({hits:0,count:0,ten:0,sum:0,targets:0});
function storeAmmo(){
 if(!combat.range&&combat.rounds.length)life.loadout={rounds:combat.rounds,weapon:combat.weapon,primary:combat.primary};
}
function restoreAmmo(){
 const game=life.loadout||{};
 combat.primary=game.primary===2?2:1;
 combat.weapon=game.weapon===0?0:combat.primary;
 combat.rounds=gunBook.map((w,i)=>{
  const v=game.rounds?.[i];
  return v&&v.every(n=>Number.isInteger(n)&&n>=0)&&v.length===2&&v[0]<=w.cap?[...v]:[w.cap,[16,20,5][i]]
 });
}
function resetGunTimers(){
 Object.assign(combat,{kick:0,recoil:0,offset:0,wait:0,calm:0,boltDelay:0,zoom:0,raisePose:0,breath:1,winded:false,aim:false,steady:false,queued:null,drawU:-1,reloadU:-1,boltU:-1,opening:0,smoothEye:false,focusDepth:24,elapsed:0,fatigue:0});
}
function rangeAmmo(){combat.rounds=gunBook.map(w=>[w.cap,w.cap*4])}
function leaveHoles(){
 for(const h of combat.marks)h.visible=false;
 combat.holeIndex=0;
}
function resetLine(refill=true){
 clearSight();still();resetGunTimers();
 if(refill){rangeAmmo();leaveHoles();combat.stats=freshStats()}
 const c=combat;
 params.carry=true;params.run=false;params.crouch=false;
 const goal=c.course.targets[2].center;
 Object.assign(player,{x:goal.x,z:16,y:floorAt(goal.x,16),heading:PI});
 hero.position.set(player.x,player.y,player.z);hero.rotation.y=PI;
 const slope=(player.y+sightHeight-goal.y)/(player.z-goal.z);
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=Math.atan(slope);
 rig.zoom=rig.wanted=1;rig.rise=0;
 motion.move=motion.run=motion.p=motion.low=motion.aim=0;motion.armed=.93;
 c.lastShot=null;c.notice=0;$('#message').hidden=true;
 updateToggles()
}
function switchWorld(toRange){
 const c=combat;
 if(isDead32()||toRange===c.range||task||life.field31?.captive)return;
 releasePointer351();endSurvey33();if(panel)panelClose();if(guideUp)closeGuide();
 still();clearSight();routePlan=null;
 document.body.classList.remove('clean','sniping');
 $('#message').hidden=true;$('#actionBar').hidden=true;
 if(toRange){
  remember();
  c.village={life,player:{...player},rig:{...rig},params:{...params},rate,active};
  c.range=true;life=freshLife();life.time=14.68;
  life.health=life.energy=life.food=life.water=life.hp=100;
  c.weapon=1;c.primary=1;c.challenge=null;rate=1;
  resetLine();refreshScene()
 }else{
  const saved=c.village;
  c.range=false;life=saved.life;rate=saved.rate;active=saved.active;
  Object.assign(player,saved.player);Object.assign(rig,saved.rig);
  Object.assign(params,saved.params,{sound:params.sound});
  c.village=null;restoreAmmo();resetGunTimers();c.challenge=null;c.lastShot=null;
  hero.position.set(player.x,player.y,player.z);hero.rotation.y=player.heading;
  motion.move=motion.run=motion.p=motion.low=motion.aim=0;
  refreshScene();updateToggles();remember();say('回到旅程　·　靠近物资可搜寻弹药');
 }
 for(const m of c.sleepingRolls)m.visible=!c.range&&!indoors();
 c.course.root.visible=c.range;
 syncRangeHud();syncCustody32();
 document.body.classList.toggle('training',c.range);
 document.body.classList.remove('armedPlay','glass','trial');
 scenePinStamp='force';c.panelStamp='';c.smoothEye=false;nearSite=null;missionStamp='';
 $('#toField').setAttribute('aria-label',c.range?'返回旅程':'进入靶场');
 $('#toField span').textContent=c.range?'返回旅程':'去靶场';
 c.range?$('#toField').classList.remove('fieldEntry'):$('#toField').classList.add('fieldEntry');
 $('#report').hidden=true;$('#notice3').hidden=true;
}
function selectGun(i){
 const c=combat;
 if(!canArm32()||indoors()||locked()||i<0||i>2||c.drawU>=0)return;
 routePlan=null;
 if(!params.carry){params.carry=true;updateToggles();rig.targetPitch=sightPitch(rig.targetPitch)}
 else if(i===c.weapon)return;
 awake();clearSight();c.reloadU=-1;c.boltU=-1;c.boltDelay=0;
 c.drawU=0;c.dest=i;c.drawSeconds=gunBook[i].draw;
 gunSfx('switch',i);
}
function loadGun(){
 const c=combat;
 if(!gunReady()||c.drawU>=0||c.reloadU>=0)return;
 const [mag,n]=c.rounds[c.weapon];awake();
 if(mag>=gunData().cap){note3('弹匣已满');return}
 if(n<1){note3(c.range?'点补给领取练习弹':'备弹不足，去背包拆开弹盒');return}
 if(c.boltU>=0||c.boltDelay>0){c.reloadNext=true;return}
 c.queued=null;c.reloadNext=false;c.aim=!!mouseDrag?.right;c.steady=false;c.reloadU=0;c.raisePose=0;
}
function clearSight(){
 endMouseDrag();
 const c=combat;c.aim=false;c.steady=false;c.queued=null;c.pendingAim=false;c.taps?.clear();
 c.reloadNext=false;
}
function setAim(on){
 const c=combat;
 if(!on){endMouseDrag();c.aim=c.steady=false;return}
 // Zoom is independently suppressed by draw, reload and bolt animations.
 if(!gunReady()||!mouseDrag?.right&&(c.drawU>=0||c.reloadU>=0))return;
 awake();routePlan=null;
 if(!c.aim){
  const hit=sightTrace3(camera.getWorldDirection(V()),88);
  c.focusDepth=clamp(hit.d-c.eyeDistance,3,70)
 }
 c.aim=true;
}
function requestShot(){
 const c=combat;
 if(!gunReady()||c.drawU>=0||c.reloadU>=0||c.challenge?.done)return;
 awake();routePlan=null;
 if(c.wait>.085||c.queued)return;
 if(!c.rounds[c.weapon][0]){
  gunSfx('empty',c.weapon);
  if(c.rounds[c.weapon][1])loadGun();
  else note3(c.range?'练习弹用完了，点击补给':'没有子弹，打开背包补充');
  return
 }
 // Capture the visible sight line once, before the presentation pose and recoil.
 const dir=camera.getWorldDirection(V());
 const sight=sightTrace3(dir,115);
 c.focusDepth=clamp(sight.d-c.eyeDistance,3,70);
 // Freeze both passes on the displayed frame. Raising the gun, strafing or
 // the guard's next step must not change which shot has just been taken.
 const field=c.range?null:fieldShot3(sight,dir);
 c.queued={sight,field,scoped:scopeShot33(field),delay:c.zoom>.45||c.raisePose>.4?0:gunData().raise*.47};
 c.raisePose=1;c.calm=.48;c.pendingAim=false
}
function updateGuns(dt){
 const c=combat,w=gunData();
 if(!gunReady()||routePlan){
  if(c.aim||c.steady||c.queued||mouseDrag?.right)clearSight();
  c.drawU=c.reloadU=c.boltU=-1;c.reloadNext=false;c.boltDelay=0;
  c.zoom=c.kick=c.raisePose=c.recoil=c.offset=c.calm=0;c.wait=Math.max(0,c.wait-dt);return
 }
 const level=scopeRank33();
 const settle=level>=2&&c.aim&&motion.low>.72&&motion.move<.24?1.2:1;
 c.elapsed+=dt;
 c.wait=Math.max(0,c.wait-dt);c.calm=Math.max(0,c.calm-dt);
 c.kick*=Math.exp(-dt*13);c.recoil*=Math.exp(-dt*(c.weapon===2?4.8*settle:8.4));c.offset*=Math.exp(-dt*8);
 if(c.queued)c.queued.delay-=dt;
 if(c.drawU>=0){
  const prev=c.drawU;c.drawU+=dt/c.drawSeconds;
  if(prev<.5&&c.drawU>=.5){
   c.weapon=c.dest;if(c.dest!==0)c.primary=c.dest;
   c.wait=0;c.calm=0;remember()
  }
  if(c.drawU>=1)c.drawU=-1
 }
 if(c.reloadU>=0){
  const prev=c.reloadU;c.reloadU+=dt/w.reload;
  if(prev<.246&&c.reloadU>=.246)gunSfx('out',c.weapon);
  if(prev<.676&&c.reloadU>=.676)gunSfx('in',c.weapon);
  if(prev<.873&&c.reloadU>=.873)gunSfx('bolt',c.weapon);
  if(c.reloadU>=1){
   const box=c.rounds[c.weapon],take=Math.min(w.cap-box[0],box[1]);
   box[0]+=take;box[1]-=take;c.reloadU=-1;remember()
  }
 }
 if(c.boltDelay>0&&(c.boltDelay-=dt)<=0){c.boltU=0;gunSfx('bolt',c.weapon)}
 if(c.boltU>=0&&(c.boltU+=dt/.76)>=1){c.boltU=-1;if(c.reloadNext)loadGun()}
 const show=c.aim&&c.boltU<0&&c.reloadU<0&&c.drawU<0;
 const steady=show&&!c.winded&&(c.steady||down.has('ShiftLeft')||down.has('ShiftRight'))&&motion.move<.24;
 c.breath=clamp(c.breath+dt*(steady?-1/holdSeconds34():.28*(level>=3?1.15:1)),0,1);
 if(!c.breath)c.winded=true;else if(c.breath>.53)c.winded=false;
 c.hold=!!steady;
 c.fatigue=mix(c.fatigue,motion.run*motion.move,1-Math.exp(-dt*(motion.run>.35?3:1.26*settle)));
 c.zoom=clamp(c.zoom+(show?1:-1)*dt/(show?w.raise:.16),0,1);
 c.raisePose= Math.max(0,Math.min(1,c.raisePose+(c.calm>0?dt*16:-dt*5)));
 // Raise the muzzle toward the sight line from the rabbit's hand height.
 const lift=sightHeight-(1.16-.28*motion.low);
 const depth=c.focusDepth||24;
 c.elevation=Math.atan2(lift-depth*sin(rig.pitch),depth*cos(rig.pitch))+c.recoil
}
function gunCamera(dt,snap){
 const c=combat;
 const s=snap||!c.smoothEye?1:1-Math.exp(-dt*25);
 rig.rot+=vAngle(rig.targetRot-rig.rot)*s;
 rig.targetPitch=sightPitch(rig.targetPitch);
 rig.pitch=sightPitch(mix(rig.pitch,rig.targetPitch,s));
 const a=sm(0,1,c.zoom),sc=c.weapon===2?sm(.57,1,c.zoom):0;
 const anchor=V(player.x,player.y+sightHeight,player.z);
 const power=mix(1,lens351[combat.weapon],a);
 const axis=V(sin(rig.rot)*cos(rig.pitch),sin(rig.pitch),cos(rig.rot)*cos(rig.pitch));
 camera.fov=360/PI*Math.atan(Math.tan(fieldFov()*PI/360)/power);
 if(pointer351.desktop)rig.zoom=mix(rig.zoom,rig.wanted,snap?1:1-Math.exp(-dt*11));
 const span=sightDistance()*(pointer351.desktop?clamp(rig.zoom,.74,1.33):1)-.24*a-.04*c.kick;
 let distance=span;
 if(!c.range){
  const end=anchor.clone().addScaledVector(axis,span);
  const free=segmentObstruction(anchor,end);
  if(free<1)distance=Math.max(.05,span*free-.12);
  // Pull in immediately at a wall. Smooth only the retreat, never the yaw.
  if(c.smoothEye&&!snap&&distance>c.eyeDistance)
   distance=mix(c.eyeDistance,distance,1-Math.exp(-dt*9));
 }
 c.eyeDistance=rig.dist=distance;
 camera.position.copy(anchor).addScaledVector(axis,distance);
 camera.position.y=Math.max(camera.position.y,floorAt(camera.position.x,camera.position.z)+.46);
 c.smoothEye=true;
 const deficit=(100-life.health)*.009+Math.max(0,36-life.energy)*.016+Math.max(0,24-life.water)*.018;
 const breath=(1+strain34().cold*1.45+.58*deficit+c.fatigue*3.3+motion.move*2.9)*(1-.54*motion.low)*(c.hold?.125:1);
 const wide=[.0023,.00155,.00235][c.weapon];
 const sway=(wide+.00065*(1-a))*breath;
 c.wobble=sway;
 const pitch=rig.pitch+sin(clock*2.72)*sway+.0015*motion.move*sin(motion.p*TAU*2)-c.recoil;
 const yaw=rig.rot+sin(clock*1.68+.4)*sway*.76+c.offset;
 camera.rotation.set(-pitch,yaw,0,'YXZ');
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 c.glass=sc>=.42;
 hero.visible=!c.glass&&distance>1.15;
}
// A branch cut away between the chase camera and the avatar cannot stop a
// shot in front of the avatar. Leave real cover beyond the pivot in place.
function sightTrace3(dir,limit){
 const skip=combat.range?0:Math.min(combat.eyeDistance,limit);
 const eye=camera.position.clone().addScaledVector(dir,skip);
 const sight=trace3(eye,dir,limit-skip);
 sight.d+=skip;
 return sight
}
// Resolve the sight first, then trace the barrel to that point to catch near cover.
const shotRay=new T.Raycaster();
function trace3(origin,dir,limit,actors=true){
 const c=combat;
 let d=limit,tg=null,norm=0,kind='air';
 if(c.range&&dir.z<-.001){
  for(const t of c.course.targets){
   const v=(t.center.z-origin.z)/dir.z;
   if(v<=.01||v>d)continue;
   const r=Math.hypot(origin.x+v*dir.x-t.center.x,origin.y+v*dir.y-t.center.y)/t.radius;
   if(r>1.095)continue;
   d=v;norm=r;tg=r<=1?t:null;kind=tg?'target':'wood';
  }
 }
 shotRay.set(origin,dir);shotRay.near=.022;shotRay.far=d;
 const hit=c.range?shotRay.intersectObjects(c.scenery,false)[0]:c.cast353(origin,dir,d);
 if(hit&&hit.distance<d-.001){
  d=hit.distance;tg=null;kind=hit.object.userData.impact||'wood';
  if(hit.object===c.landMesh)kind='dirt';
 }
 const guard=actors&&!c.range&&soldierRay31(origin,dir,d);
 if(guard){d=guard.d;kind='metal'}
 return {d,tg,norm,kind,enemy:guard?.enemy||null,head:!!guard?.head,p:origin.clone().addScaledVector(dir,d),
  source:!guard&&kind!=='air'?hit?.source:null}
}
function fieldShot3(sight,dir){
 const muzzle=muzzleWorld(),start=hero.position.clone();
 start.y+=1.13-.26*motion.low;
 const point=sight.p;
 // At point-blank range the barrel can protrude beyond the target. Trace
 // directly from the shoulder in that case, still respecting close cover.
 const beyond=point.clone().sub(muzzle).dot(dir)<=0;
 function first(a,b){
  const v=b.clone().sub(a),len=v.length();
  if(len<=.001)return null;
  const hit=trace3(a,v.normalize(),len-.001);
  return hit.kind==='air'?null:hit
 }
 const shoulder=!beyond&&first(start,muzzle);
 const block=beyond?first(start,point):shoulder||first(muzzle,point);
 // A different guard can intercept a shot. If both rays reach the selected
 // guard, use the exact part visible under the reticle for damage.
 const result=block&&(!sight.enemy||block.enemy!==sight.enemy)?block:sight;
 const dist=muzzle.distanceTo(result.p);
 // A deliberate near-wall hit is not obstruction. A nearer surface can
 // intercept a shot at scenery as well as at an actor. This tiny tolerance
 // applies to the hint only; damage always uses the actual first contact.
 const sameSurface=block&&block.source!=null&&block.source===sight.source&&result.p.distanceToSquared(point)<=.02*.02;
 const blocked=!!block&&!result.enemy&&!sameSurface;
 const segment=beyond?'direct':shoulder?'shoulder':'barrel';
 const reason=blocked?(shoulder||beyond||dist<1.6?'muzzle':'cover'):
  result.enemy&&result.enemy!==sight.enemy?'intercept':result.kind==='air'?'miss':'direct';
 return {result,dist,blocked,segment,reason}
}
function releaseShot(){
 const c=combat,w=gunData(),pending=c.queued;
 c.queued=null;
 if(!pending||!gunReady()||!c.rounds[c.weapon][0]||c.challenge?.done)return;
 const muzzle=muzzleWorld(),shell=ejectWorld();
 let {result,dist,blocked=false}=pending.field||{};
 if(c.range){
  const f=pending.sight.p.clone().sub(muzzle);
  result=trace3(muzzle,f.clone().normalize(),f.length()+.035,false);
  dist=muzzle.distanceTo(result.p)
 }
 c.rounds[c.weapon][0]--;c.wait=w.gap;c.kick=1;c.recoil=w.recoil*(params.crouch?.66:1)*(c.aim?.68:1);
 c.offset=(Math.random()-.5)*c.recoil*.38;c.calm=.55;
 if(c.weapon===2)c.boltDelay=.345;
 let ring=result.tg?clamp(Math.ceil(10-10*result.norm),1,10):0;
 if(result.tg){
  const target=result.tg;
  target.hit(ring===10);
  const hole=c.marks[c.holeIndex++%c.marks.length];target.face.add(hole);hole.visible=true;
  hole.position.copy(result.p).sub(target.center);hole.position.z=.018
 }
 playShotFx(c.weapon,muzzle,shell,result.p,result.kind,ring===10);
 const damage=Math.round(w.power*clamp(1-.6*Math.max(0,dist/w.range-1),.35,1));
 const id=c.course.targets.indexOf(result.tg);
 const correct=!c.challenge||id===c.challenge.order[c.challenge.seq.length];
 c.lastShot={index:id,ring,dist,pt:result.p,damage,correct,blocked,head:result.head,
  reason:pending.field?.reason,segment:pending.field?.segment};c.shotTime=1.32;
 if(c.range)registerRound(id,ring,correct);
 else {playerShot31(result,damage);scopeHit33(pending.scoped);remember()}
}
function prepBarrel(){
 const c=combat;
 c.physical=[];world.traverse(m=>{
   if(!m.isMesh||m.material===contourMat||m.material===outline)return;
   m.geometry.computeBoundingBox();
   m.userData.impact='wood';c.physical.push(m)
 });
 c.landMesh=scene.children.find(o=>o.isMesh&&o.material.map?.image===linen);
 if(c.landMesh)c.physical.push(c.landMesh);
 c.cast353=makeCover353();
 c.scenery=c.physical.slice();
 c.course.root.traverse(m=>{
  if(!m.isMesh||m.material===contourMat||c.course.targets.some(t=>t.face===m.parent))return;
  c.scenery.push(m)
 });
 // One reusable pool of dark punctures with a torn paper rim.
 const edge=new T.CircleGeometry(.039,12),center=new T.CircleGeometry(.028,12);
 const a=new T.MeshBasicMaterial({color:0xffe7a8}),b=new T.MeshBasicMaterial({color:0x43261f});
 for(let j=0;j<32;j++){
  const hole=new T.Mesh(edge,a),dot=new T.Mesh(center,b);dot.position.z=.002;
  hole.add(dot);hole.visible=false;c.marks.push(hole)
 }
 c.holeIndex=0;scene.updateMatrixWorld(true)
}

// Aiming and vision use the real solid triangles. Character displacement
// and the trailing camera keep their generous original safety margins.
// Static cells are already in world coordinates. Moving/transformed objects
// (e.g. the mill and barn) continue to use the standard Three.js raycaster.
function makeCover353(){
 const bins=new Map(),extra=[],indexSize=6;
 const cell=x=>Math.floor(x/indexSize),key=(i,j)=>i*1024+j;
 const v0=V(),v1=V(),v2=V(),point=V(),ray=new T.Ray();
 const fallback=new T.Raycaster();
 let serial=0;
 function add(mesh,part){
  const g=mesh.geometry,positions=g.attributes.position,indices=g.index.array;
  const box=new T.Box3(),end=part.start+part.count;
  for(let i=part.start;i<end;i++)box.expandByPoint(point.fromBufferAttribute(positions,indices[i]));
  const item={...part,end,positions,indices,mesh,box,stamp:0};
  for(let i=cell(box.min.x);i<=cell(box.max.x);i++){
   for(let j=cell(box.min.z);j<=cell(box.max.z);j++){
    const id=key(i,j);
    if(!bins.has(id))bins.set(id,[]);
    bins.get(id).push(item)
   }
  }
 }
 for(const mesh of combat.physical){
  if(mesh===combat.landMesh){
   // PlaneGeometry emits six indices for each quad, row by row.
   const {widthSegments:w,heightSegments:h}=mesh.geometry.parameters;
   for(let row=0;row<h;row++)for(let x=0;x<w;x+=8)
    add(mesh,{start:(row*w+x)*6,count:Math.min(w-x,8)*6,source:mesh.id});
  }else if(mesh.userData.parts353){
   for(const part of mesh.userData.parts353)add(mesh,part);
   delete mesh.userData.parts353
  }else extra.push(mesh)
 }
 // Walk short portions of the ray, including both cells at each crossing.
 // Stamp primitives that span more than one cell to avoid duplicate checks.
 function cast(origin,dir,limit,eyes=false){
  ray.set(origin,dir);serial++;
  let nearest=limit,hit=null;
  const step=indexSize/Math.max(.001,Math.abs(dir.x),Math.abs(dir.z));
  let x=cell(origin.x),z=cell(origin.z);
  for(let u=0;u<nearest;u+=step){
   const t=Math.min(nearest,u+step);
   const ex=cell(origin.x+dir.x*t),ez=cell(origin.z+dir.z*t);
   for(let i=Math.min(x,ex);i<=Math.max(x,ex);i++)for(let j=Math.min(z,ez);j<=Math.max(z,ez);j++){
    const items=bins.get(key(i,j));if(!items)continue;
    for(const part of items){
     if(part.stamp===serial||eyes&&part.leaves)continue;
     part.stamp=serial;
     const {box,positions,indices}=part;
     if(!ray.intersectBox(box,point)||point.distanceToSquared(origin)>nearest*nearest&&!box.containsPoint(origin))continue;
     for(let n=part.start;n<part.end;n+=3){
      v0.fromBufferAttribute(positions,indices[n]);
      v1.fromBufferAttribute(positions,indices[n+1]);
      v2.fromBufferAttribute(positions,indices[n+2]);
      if(!ray.intersectTriangle(v0,v1,v2,true,point))continue;
      const d=point.distanceTo(origin);
      if(d>=.022&&d<nearest){
       nearest=d;hit={object:part.mesh,distance:d,source:part.source,faceIndex:n/3}
      }
     }
    }
   }
   x=ex;z=ez
  }
  fallback.set(origin,dir);fallback.near=.022;fallback.far=nearest;
  const other=fallback.intersectObjects(extra,false)[0];
  if(other&&other.distance<nearest){other.source=other.object.id;return other}
  return hit
 }
 return cast
}
function segmentClear353(a,b,eyes=false){
 const d=b.clone().sub(a),len=d.length();
 if(len<=.022)return true;
 const hit=combat.cast353(a,d.normalize(),len,eyes);
 return !hit||hit.distance>=len-.001
}
function vision353(a,b){return segmentClear353(a,b,true)}
// With the rifle down and a clear, stationary camera, avoid testing a
// distant sentry's animated silhouette every frame. Retest immediately on
// input. Scope, obstruction and shot queries always use the displayed pose.
let restCover353=null;
function drawCover353(dt=0){
 const c=combat,warning=$('#cover353'),mark=$('#contact353');
 if(c.range||!gunReady()||routePlan||c.reloadU>=0||c.drawU>=0||c.boltU>=0||c.boltDelay>0||c.queued){
  restCover353=null;warning.hidden=mark.hidden=true;return null
 }
 const idle=dt>0&&!c.aim&&!c.zoom&&!c.calm&&!c.raisePose&&motion.move<.01&&
  Math.abs(motion.low-Number(params.crouch))<.01;
 const prev=restCover353;
 if(idle&&prev&&clock-prev.time+dt<.1&&prev.rot===rig.rot&&prev.pitch===rig.pitch&&
    prev.weapon===c.weapon&&prev.low===params.crouch&&prev.eye.distanceToSquared(camera.position)<1e-8)
  return null;
 const dir=camera.getWorldDirection(V());
 const sight=sightTrace3(dir,115),field=fieldShot3(sight,dir);
 restCover353=idle&&!field.blocked?{time:clock,rot:rig.rot,pitch:rig.pitch,weapon:c.weapon,
  low:params.crouch,eye:camera.position.clone()}:null;
 if(warning.hidden===field.blocked)warning.hidden=!field.blocked;
 if(!field.blocked&&!mark.hidden)mark.hidden=true;
 if(field.blocked){
  // At rest, hip-fire sway can skim scenery far behind the actual threat.
  // Retain the live contact marker without flashing a text box while walking.
  const quiet=!c.aim&&!c.zoom&&!sight.enemy&&field.dist>6;
  warning.classList.toggle('compact353',quiet);
  put('#cover353',quiet?'':field.reason==='muzzle'?'枪口被挡':'弹道受阻');
  const p=field.result.p.clone().project(camera);
  const x=p.x*innerWidth/2,y=-p.y*innerHeight/2;
  const distance=Math.hypot(x,y);
  // Offscreen contact is described at the reticle, never marked at a
  // fictitious point on the rim of the scope.
  mark.hidden=p.z<0||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1||distance<10||
    c.glass&&distance>Math.min(.445*innerHeight,.46*innerWidth)-12;
  if(!mark.hidden){
   mark.style.left=Math.round(innerWidth/2+x)+'px';
   mark.style.top=Math.round(innerHeight/2+y)+'px'
  }
 }
 return field
}

function note3(text,duration=1.85){
 const e=$('#notice3');e.textContent=text;e.hidden=false;combat.notice=duration
}
function rangePointerStart(e){
 const c=combat;
 c.taps.set(e.pointerId,{button:e.button,distance:0});
 if(c.taps.size>1)for(const info of c.taps.values())info.distance=100;
}
function endTriggerPointer(e){
 const c=combat,t=c.taps?.get(e.pointerId);
 if(!t)return;
 c.taps.delete(e.pointerId);
 if(e.type==='pointerup'&&t.button===0&&t.distance<6&&gunReady()){
  if(Math.hypot(e.clientX-innerWidth/2,e.clientY-innerHeight/2)<26)requestShot();
  else{
   // A tap re-centres the view on the world point, never scores a hit by itself.
   const p=V(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(camera).sub(camera.position).normalize();
   const at=sightTrace3(p,100).p;
   const dx=at.x-player.x,dz=at.z-player.z;
   const depth=Math.hypot(dx,dz);
   if(depth>.2){
    rig.targetRot=Math.atan2(-dx,-dz);
    rig.targetPitch=sightPitch(Math.atan2(player.y+sightHeight-at.y,depth));
    c.focusDepth=clamp(Math.hypot(depth,player.y+sightHeight-at.y),3,70)
   }else{
    rig.targetRot=Math.atan2(-p.x,-p.z);
    rig.targetPitch=sightPitch(-Math.asin(p.y))
   }
  }
 }
}
function panSight(e,dx,dy){
 const c=combat;
 const tap=c.taps.get(e.pointerId);
 if(tap)tap.distance+=Math.hypot(dx,dy);
 const sens=(e.type==='mousemove'||e.pointerType==='mouse'?1.47:1.82)/Math.max(400,Math.min(920,innerHeight))/opticPower()*(c.aim?.72:1);
 rig.targetRot-=dx*sens;rig.targetPitch=sightPitch(rig.targetPitch+dy*sens)
}
function equipOrPack(){
 if(!canArm32())return;
 if(indoors()||locked()||combat.range)return;
 routePlan=null;clearSight();params.carry=!params.carry;awake();updateToggles();remember();
 if(params.carry)rig.targetPitch=sightPitch(rig.targetPitch)
}
function playKey(k){
 const c=combat;
 if(k==='KeyY'&&canYield32()){$('#giveup31').click();return true}
 if(k==='KeyE'&&!combat.range){handleAction();return true}
 if(life.field31?.captive&&['KeyT','KeyG','KeyH','KeyB'].includes(k))return true;
 if(k==='KeyG'){switchWorld(!c.range);return true}
 if(k==='Slash'){howTo3();return true}
 if(c.range&&['KeyI','Tab','KeyE','KeyT','KeyM','KeyV'].includes(k)){
  if(k==='KeyT')cycleLight();
  else if(k!=='KeyE')note3('按 G 返回旅程，继续探索');
  return true
 }
 if(indoors())return false;
 if(k==='KeyV'){equipOrPack();return true}
 if(/^Digit[123]$/.test(k)){selectGun(+k[5]-1);return true}
 if(!gunReady())return false;
 if(k==='KeyR')loadGun();
 else if(k==='KeyX')setAim(!c.aim);
 else if(k==='Space')requestShot();
 else if(k==='Escape'&&c.aim)setAim(false);
 else if(k==='Enter'&&c.range)challenge3();
 else if(k==='KeyF'&&c.range)resetLine(false);
 else if(k==='KeyE'&&!c.range){equipOrPack();handleAction()}
 else return false;
 return true
}
function cycleLight(){
 const h=hourOfDay();
 life.time=h<17?18.15:h<20?21.45:h>20?6.5:14.68;
 if(h<9)life.time=14.68;
 note3(dayPart(life.time)+'　'+timeStr(life.time))
}
function registerRound(id,ring,correct){
 const c=combat,s=c.stats;
 s.count++;
 if(ring){
  s.hits++;s.sum+=ring;if(ring===10)s.ten++;
  s.targets|=1<<id
 }
 if(c.challenge){
  const a=c.challenge;
  a.seq.push(correct?ring:0);a.sum+=correct?ring:0;
  if(a.seq.length>=10){
   a.done=true;a.rest=1.12;
   a.record=a.sum>c.best;c.best=Math.max(c.best,a.sum);
   try{localStorage.setItem(practiceKey,JSON.stringify({best:c.best}))}catch{c.bestSaved=false}
  }
 }
}
function newChallenge(){
 const c=combat;
 if(panel)panelClose();
 resetLine(true);
 c.challenge={order:[2,0,1,3,4,0,2,4,1,3],seq:[],sum:0,done:false};
 gunSfx('start',c.weapon);note3('瞄准金色标记的靶子，每次开枪计一发',2.6)
}
function freeRange(){
 if(panel)panelClose();combat.challenge=null;resetLine(true);
}
function challenge3(){
 if(!combat.range)return;
 clearSight();
 if(combat.challenge){
  sheet('pause3','十发挑战','clock','已射击 '+combat.challenge.seq.length+' 发　·　共 '+combat.challenge.sum+' 环',
  '<p class="advice">可继续本轮，或重新领取练习弹开始下一轮。</p><footer><button id="free3">自由练习</button><button id="new3">重新开始</button><button id="resume3" class="primary">继续</button></footer>',()=>{
   $('#new3').onclick=newChallenge;$('#free3').onclick=freeRange;$('#resume3').onclick=panelClose
  })
 }else newChallenge()
}
function showResult(){
 const c=combat,a=c.challenge;
 if(!a)return;
 c.challenge=null;clearSight();gunSfx('finish',c.weapon);
 const n=a.seq.filter(Boolean).length;
 sheet('results3',a.record?'新的靶场纪录':'十发成绩单','chest','本机最佳 '+c.best+' 环'+(c.bestSaved?'':'　·　仅本次有效'),
 '<div class="rangetotal"><strong>'+a.sum+'</strong> / 100 环</div><div class="marks3">'+a.seq.map((v,i)=>'<div class="'+(v===10?'perfect':v?'':'miss')+'"><small>'+rangeDistance(a.order[i])+' m</small><b>'+v+'</b></div>').join('')+'</div><p class="advice">命中指定靶 '+n+' 次，打出 '+a.seq.filter(x=>x===10).length+' 个十环。'+(n<10?'脱靶和打错靶均为 0 环。':'')+'</p><footer><button id="free3">自由练习</button><button class="primary" id="next3">再来一轮</button></footer>',()=>{
  $('#free3').onclick=freeRange;$('#next3').onclick=newChallenge
 })
}
function rangeDistance(i){const p=combat.course.targets[i].center;return Math.round(Math.hypot(p.x,p.z-16))}
function syncRangeHud(){
 const c=combat,pins=$('#scorePins');
 // Detach the practice labels when leaving, including a paused challenge.
 pins.hidden=!c.range;
 pins.replaceChildren(...(c.range?c.pins:[]));
 $('#chase3').hidden=true;
 $('#roundText').hidden=!c.range;
 $('#roundText').textContent='';
 $('#pulseHit').style.opacity=0;
 c.shotTime=0
}
function rangeInfo(){
 const c=combat,s=c.stats;
 sheet('record3','麦田靶场','clock','十发挑战最佳 '+c.best+' 环',
 '<div class="rangetotal"><strong>'+(s.count?Math.round(100*s.hits/s.count):0)+'%</strong> 命中率</div><p class="advice">射击 '+s.count+' 发　·　命中 '+s.hits+' 发　·　十环 '+s.ten+' 发<br>命中过 '+(s.targets.toString(2).split('1').length-1)+' 种距离的靶子</p><h3>练习时间</h3><p>选择光线，不会影响旅程进度。</p><div class="periods">'+['清晨','午后','晚霞','星夜'].map((l,i)=>'<button id="light'+i+'">'+l+'</button>').join('')+'</div><footer><button id="clear3">重置练习</button><button class="primary" id="go3">继续</button></footer>',()=>{
  [6.5,14.68,18.15,21.45].forEach((h,i)=>$('#light'+i).onclick=()=>{life.time=h;panelClose()});
  $('#clear3').onclick=freeRange;$('#go3').onclick=panelClose;
 })
}
function howTo3(){
 const m=!pointer351.desktop;
 sheet('how3','射击手记','bag','敌后乡村　·　P3.5.3',
 '<p class="advice">'+(m?'拖动画面转动镜头，轻点远处调整视线。把准星移到靶心，点右下角红色按钮射击。':'点击场景接管鼠标，首次点击不会射击。直接移动鼠标转镜，左键射击，按住右键瞄准。滚轮调镜头距离，瞄准时调倍率。按住 Alt 操作界面，Esc 暂停。窗口不支持锁定时按住右键拖动转镜，方向键也可微调。R 换弹，1 / 2 / 3 换枪。')+'</p><p>'+(m?'瞄准时按住「屏息」稳定准星，松开恢复。左手摇杆移动，点「蹲」降低身位。':'WASD 移动，方向键微调准星。C 蹲伏，瞄准时按住 Shift 屏息，F 归位。')+'</p><h3>穿过巡逻线</h3><p>从麦田向北走，穿过风车岭或村道，去双溪桥北岸。灰狼头上的问号代表警觉，红色叹号代表发现了你。蹲进麦田、利用夜色和墙角避开视线。侧面靠近也可能被看见。脚步和枪声会让哨兵转身搜查，蹲行更安静。</p><p>瞄准时，琥珀色叉号标出挡住枪线的位置。横移到叉号消失再射击。敌人举枪时横移，受伤后在背包里用绷带。点击步枪收枪后可以搜寻农舍。</p><h3>囚徒与生死</h3><p>生命低于 30 时，发现你的敌兵会靠近。按 Y 或点「放下武器」投降。开枪或抵抗满 6 秒，敌兵将继续射击。近身停留过久会被俘。重伤失血要及时包扎。生命归零会清空本局存档。</p><p>被俘后，点谷仓里的物品，或靠近按 E。翻窗快但有声，铁片可以安静拆板。出仓后可投石引开看守。沿东门或篱笆缺口离营，摆脱追击 8 秒。装备可日后循地图找回。</p><h3>三种武器</h3>'+gunBook.map((w,i)=>'<div class="gunrow">'+gunImage(i)+'<div><b>'+w.name+'</b>　'+w.tag+'<small>'+w.mag+'×　·　容量 '+w.cap+' 发　·　换弹 '+w.reload+' 秒</small></div></div>').join('')+
 '<h3>风雨行军</h3><p>点时间查看天色，点爱心看体温。按 B 换装，进农舍可搜衣柜、寄存衣物。湿外套先换下，到壁炉边挂起烘干。夜冷穿大衣，雨天穿风衣，跑热了摘下围巾。</p><h3>战地手记 · N</h3><p>按 Q 或点观察，转动镜头。靠近地物停稳后按 E 速写，按 R 辨北。按 M 展开地图，选择图章后在图上落笔。狙击步枪开镜跟踪 20 米外的巡逻兵可以学习狙击。</p><h3>十发挑战</h3><p>依次击中带金色标记的目标，越接近靶心分数越高。每发最高 10 环，打错靶计 0 环。点左上靶标切换时间。</p><h3>旅程</h3><p>靶场与旅程物资独立。旅程中点步枪图标或按 V 收放武器，收枪后可搜寻物品。弹药在农舍储物箱和野外木箱，需在背包里拆盒。</p><footer><button class="primary" id="howClose">知道了</button></footer>',()=>$('#howClose').onclick=panelClose)
}
function gunImage(i){
 return '<svg class="gun3" viewBox="0 0 99 37" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><g stroke="#472e23" stroke-width="2.3">'+(i===0?
 '<path d="M26 7h48v9H56l-4 5H40l-4 13H22l6-19z" fill="#5c5c57"/><path d="M31 17h10l-6 15H24Z" fill="#b56a38"/><path d="M28 10h43" stroke="#b1b4a1"/><path d="M34 6v4m4-4v4m32-7v4M41 16v6h10l2-6"/>':
 '<path d="M30 13h63v5H41l-4 9h-5v-7H19Z" fill="#6b6861"/><path d="M5 19 26 15h9l4 2h31l-5 5-23 1H25L7 31Z" fill="'+(i===2?'#9c5c30':'#c37a41')+'"/><path d="M36 13h20v7H36zm10 8 1 7h7l-1-7M85 13v-3" fill="#797668"/><path d="M10 22l13-3" stroke="#ffd189"/>'+(i===2?'<path d="M39 3h8v2h14V3h8v8h-8V9H47v2h-8Z" fill="#494a42"/><path d="M49 9v5m8-5v5"/><path d="M66 5v4" stroke="#66c9c4"/>':''))
 +'</g></svg>'
}
function initCombat(){
 const c=combat;
 c.course=createRangeProps();c.course.root.visible=false;c.taps=new Map();
 c.pins=[];c.slots=[];c.stats=freshStats();
 try{c.best=clamp(Number(JSON.parse(localStorage.getItem(practiceKey))?.best)||0,0,100)}catch{}
 for(let i=0;i<3;i++){
  const w=gunBook[i],button=document.createElement('button');
  button.innerHTML='<kbd>'+(i+1)+'</kbd>'+gunImage(i)+'<span>'+w.name+'</span><b></b><div></div>';
  button.title=w.name+' · '+(i+1);button.setAttribute('aria-label',w.name);
  button.onclick=()=>selectGun(i);$('#weapons3').append(button);
  c.slots.push({button,rounds:button.querySelector('b'),bar:button.querySelector('div')});
  fieldIllustrations[boxIds[i]]='<path d="M5 14h38v24H5Z" fill="#839147"/><path d="M8 11h32v8H8Z" fill="#b3b660"/><path fill="#ffdb7a" d="M15 22h18v12H15z"/><path d="M19 25v6m5-6v6m5-6v6"/>'
 }
 c.course.targets.forEach((t,i)=>{
  const b=document.createElement('div');b.textContent=rangeDistance(i)+' m';
  c.pins.push(b)
 });
 syncRangeHud();
 $('#tools').prepend($('#how3'));$('#tools').prepend($('#toField'));
 $('#toField').onclick=()=>switchWorld(!c.range);$('#challenge').onclick=challenge3;$('#how3').onclick=howTo3;
 $('#scorecard').onclick=rangeInfo;
 $('#reset3').onclick=()=>resetLine(false);
 $('#supply3').onclick=()=>{if(!gunReady()||c.reloadU>=0)return;for(let i=0;i<3;i++)c.rounds[i][1]=4*gunBook[i].cap;note3('已领取三种练习弹');gunSfx('in',c.weapon)};
 $('#equip').onclick=equipOrPack;
 $('#fire3').onclick=requestShot;
 $('#aim3').onclick=()=>setAim(!c.aim);
 $('#reload3').onclick=loadGun;
 const steady=$('#breath3');steady.onpointerdown=e=>{e.preventDefault();steady.setPointerCapture(e.pointerId);c.steady=true};
 steady.onpointerup=steady.onpointercancel=steady.onlostpointercapture=()=>c.steady=false;
 // Per-save migration. A previously emptied container stays empty.
 if(!life.loadout){
  const places=Object.entries(life.stores);
  for(const [id,b] of places){
   if(!loadOf(b.items))continue;
   if(id.endsWith('-chest'))b.items[boxIds[(+id.match(/\d+/)[0]+1)%3]]=1;
   else if(outsideStops.some(s=>s.id===id&&s.kind==='crate'))Object.assign(b.items,{pistolBox:1,rifleBox:1,scopeBox:1})
  }
 }
 restoreAmmo();prepBarrel();
 $('#toField').classList.add('fieldEntry');$('#toField').setAttribute('aria-label','进入靶场');
 $('#toField span').textContent='去靶场';
}
function renderSight(dt){
 const c=combat,playing=gunReady()&&!routePlan;
 c.course.frame(dt);
 stepShotFx(dt,indoors());
 const glass=!!(c.glass&&playing);
 document.body.classList.toggle('armedPlay',playing);
 document.body.classList.toggle('glass',glass);
 document.body.classList.toggle('trial',!!c.challenge);
 if(!playing){if(!c.range)$('#combatHUD').hidden=true;return}
 $('#combatHUD').hidden=false;
 if(c.queued?.delay<=0&&c.wait<=0)releaseShot();
 if(c.notice>0&&(c.notice-=dt)<=0)$('#notice3').hidden=true;
 const w=gunData(),box=c.rounds[c.weapon],a=c.challenge,s=c.stats;
 const stamp=[c.weapon,...c.rounds.flat(),c.aim,c.hold,c.winded,c.reloadU>=0,s.count,s.hits,s.ten,c.range,a?.seq.length].join(';');
 if(c.panelStamp!==stamp){
  c.panelStamp=stamp;
  $('#aim3').setAttribute('aria-pressed',String(c.aim));
  $('#breath3').hidden=!c.aim;$('#windBar').hidden=!c.aim;
  $('#breath3').setAttribute('aria-pressed',String(c.hold));$('#breath3').textContent=c.winded?'换气':'屏息';
  $('#reload3').classList.toggle('urgent',!box[0]&&c.reloadU<0);
  for(const [i,item] of c.slots.entries()){
   const [n,reserve]=c.rounds[i];
   item.button.setAttribute('aria-pressed',String(i===c.weapon));
   item.rounds.innerHTML=n+'<small> / '+reserve+'</small>';
   item.bar.style.width=100*n/gunBook[i].cap+'%';
  }
  if(c.range){
   put('#trainingTitle',a?'十发挑战':'麦田靶场');
   put('#trainingScore',a?('第 '+Math.min(a.seq.length+1,10)+' 发　·　'+a.sum+' 环'):'命中 '+s.hits+' / '+s.count+'　十环 '+s.ten);
   put('#challenge span',a?'暂停挑战':'十发挑战');
   $('#chase3').hidden=!a;
   if(a&&!a.done){
    $('#chase3 div').innerHTML=Array.from({length:10},(_,i)=>'<i class="'+(i===a.seq.length?'next':i<a.seq.length?a.seq[i]?'yes':'no':'')+'"></i>').join('')
   }
  }
 }
 if(a?.done){if((a.rest-=dt)<=0){showResult();return}}
 const H=innerHeight,W=innerWidth;
 if(c.range){
  const selected=[];
  const aimId=a?.order[a.seq.length]??-1;
  if(aimId>=0){
   const goal=c.course.targets[aimId].center.clone().applyMatrix4(camera.matrixWorldInverse);
   const offscreen=goal.z>=0;
   const v=goal.clone().applyMatrix4(camera.projectionMatrix);
   const turn=offscreen||Math.abs(v.x)>.9||Math.abs(v.y)>.81||
    glass&&Math.hypot(v.x*W,v.y*H)>Math.min(.80*H,.84*W);
   const arrow=turn?(offscreen||Math.abs(goal.x)>Math.abs(goal.y)?(goal.x<0?'  ←':'  →'):(goal.y<0?'  ↓':'  ↑')):'';
   put('#chase3 b','目标　'+rangeDistance(aimId)+' m'+arrow)
  }
  const list=[0,1,2,3,4].sort((l,r)=>l===aimId?-1:r===aimId?1:l-r);
  for(const i of list){
   const t=c.course.targets[i],b=c.pins[i],focus=i===aimId;
   const p=t.center.clone();p.y+=t.radius*1.12;p.project(camera);
   const x=(1+p.x)*W/2,y=(1-p.y)*H/2-6;
   b.hidden=p.z<0||p.z>=1||x<20||x>W-20||y<36||y>H-80||Math.hypot(x-W/2,y-H/2)<(focus?12:26)||glass&&!focus||selected.some(q=>Math.abs(x-q.x)<46&&Math.abs(y-q.y)<22);
   if(b.hidden)continue;
   selected.push({x,y});b.style.left=x.toFixed(1)+'px';b.style.top=y.toFixed(1)+'px';
   b.classList.toggle('goal3',focus)
  }
 }
 if(c.aim)$('#windBar i').style.width=Math.round(100*c.breath)+'%';
 const reload=c.reloadU>=0,draw=c.drawU>=0,bolt=c.boltU>=0;
 const busy=reload||draw||bolt||!box[0];
 $('#loadTimer').hidden=!busy;
 if(busy){
  put('#loadTimer b',reload?'换弹  '+((1-c.reloadU)*w.reload).toFixed(1)+' s':draw?'切换武器':bolt?'拉栓':!box[1]?c.range?'无备弹 · 点补给':'无备弹 · 搜寻物资':'弹匣已空 · 换弹');
  $('#loadTimer i').style.width=(reload?c.reloadU:draw?c.drawU:bolt?c.boltU:0)*100+'%'
 }
 $('#reticle').style.setProperty('--gap',Math.round(5+Math.min(10,540*c.wobble)+10*c.kick-1.5*c.zoom)+'px');
 const shot=c.lastShot,e=$('#roundText'),flash=$('#pulseHit');
 if(shot&&c.shotTime>0){
  c.shotTime=Math.max(0,c.shotTime-dt);
  const text=!shot.ring?'脱靶':!shot.correct?'非指定靶　+0':shot.ring+' 环　·　'+rangeDistance(shot.index)+' m';
  if(c.range){put('#roundText',text);e.classList.toggle('bull',shot.ring===10&&shot.correct);e.style.opacity=Math.min(1,c.shotTime*4);e.style.transform='translate(-50%,'+(-9+9*c.shotTime)+'px)'}
  flash.style.opacity=shot.ring||shot.enemy!=null?clamp((c.shotTime-.97)*4,0,1):0
 }else{e.style.opacity=flash.style.opacity=0}
}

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
   const ear=group(p,.459*s,.49,-.068);
   ear.rotation.z=-s*.36;
   env.mesh(ear,new T.CylinderGeometry(.02,.222,.647,9).scale(1,1,.58),0x67728c,.014);
   const inner=env.mesh(ear,new T.CylinderGeometry(.009,.119,.402,9).scale(1,1,.38),0xe49279);
   inner.position.set(0,.014,.069);inner.rotation.x=-.14;
   ball(p,cream,s*.313,-.203,.195,.27,.175,.187,.004).rotation.z=.213*s;
   const tuft=env.mesh(p,new T.CylinderGeometry(.01,.149,.247,9),grey,.007);
   tuft.position.set(.518*s,-.071,.139);tuft.rotation.z=-s*1.25;
   const eye=group(p,.225*s,.002,.462);eye.rotation.y=s*.342;
   ball(eye,coal,0,0,0,.055,.077,.031,0);
   ball(eye,0xfff9ed,-.012,.029,.025,.015,.018,.008,0);
   ball(eye,0x423033,0,.088,.004,.103,.026,.028,0).rotation.z=s*.29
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
  const speed=dt>0?distance/dt:0,watch=mode==='aim',run=sm(1.75,3.2,speed);
  const slump=sm(0,1,down),alive=1-slump,side=index%2?1:-1;
  time+=dt*alive;
  const length=1.32+run*.65;
  phase+=TAU*travel/length;
  if(dt>0)gait=mix(gait,Math.min(1,travel/dt*1.16),1-Math.exp(-dt*15));
  aim=mix(aim,watch?1:mode==='chase'?.46:alert?.24:0,1-Math.exp(-dt*12));
  const a=aim*alive,walk=gait*alive,stride=sin(phase)*walk;
  const bob=.043*walk*cos(phase*2)+.012*sin(2.75*time)*alive;
  const tilt=clamp(pitch,-.53,.53),scan=(state.gaze??(sin(time*1.34)*.11))*(1-a)*alive;
  const hip=.694+bob-.066*run-.036*a-.09*hurt-.299*slump;
  body.position.set(-side*.3*slump,hip,-.094*hurt-.25*slump);
  body.rotation.set(.032+.115*run-.164*hurt-.085*fire-.26*slump,
   -.261*a-.139*stride,side*(.166*hurt+1.376*slump)+.036*stride,'YXZ');
  head.rotation.set(-.026-.086*run-.62*tilt*a-.134*hurt-.116*fire+.18*slump,
   .252*a+.121*stride+scan,.051*a+.082*scan+.163*slump,'YXZ');
  tail.rotation.y=.46*stride+.16*sin(time*2.62);
  tail.rotation.x=-.176+.11*walk*cos(phase*2);
  rifle.position.set(-.25-.065*a,.997+bob+.256*a-.148*hurt-.681*slump,.443+.053*a-.104*fire);
  rifle.rotation.set(.26*(1-a)-tilt*a-.197*fire+.077*stride,.981*(1-a)+.63*slump,-.092*(1-a)-.1*hurt,'YXZ');
  for(const {s,upper,fore,thigh,shoe} of limbs){
   const shoulder=V(s*.346,.565,0).applyQuaternion(body.quaternion).add(body.position);
   const wrist=(s<0?V(-.026,-.058,0):V(.045,-.065,.363)).applyQuaternion(rifle.quaternion).add(rifle.position);
   const elbow=bend(shoulder,wrist,V(s*.66,-1,-.36),.325);
   link(upper,shoulder,elbow,.253);link(fore,elbow,wrist,.218);
   // During stance the planted sole slides back relative to the body by
   // exactly the distance covered. Only the returning foot leaves the ground.
   const cycle=(phase/TAU+(s>0?0:.5))%1,plant=.51-.15*run;
   const swing=clamp((cycle-plant)/(1-plant),0,1);
   const lift=sin(PI*swing)*walk;
   const dz=cycle<plant?plant/2-cycle:plant*(sm(0,1,swing)-.5);
   const stepZ=dz*length*walk;
   const z=stepZ*(forward-s*.46*pivot)+s*.082*a+slump*(.31+.21*s);
   const x=s*(.178+.042*a+.057*slump)+clamp(stepZ*lateral,-.11,.11);
   shoe.position.set(x,(.147+.074*run)*lift+.103*slump,z);
   shoe.rotation.set(.406*lift*cos(PI*swing)-slump*.761,.14*s,s*.04*lift,'YXZ');
   const knee=V(0,.333,-.028).applyQuaternion(shoe.quaternion).add(shoe.position);
   const jointTop=V(s*.156,.014,0).applyQuaternion(body.quaternion).add(body.position);
   link(thigh,jointTop,knee,.247)
  }
 }
 const muzzle=()=>{rifle.updateWorldMatrix(true,false);return rifle.localToWorld(V(0,.085,.836))};
 step(0,{mode:'patrol'});
 return {root,head,hitMeshes,step,muzzle}
}

// Perception only reads what a guard could see or hear. Metres, radians,
// seconds. Actual movement, evidence retention and permissions live in patrol31.
function sight353(e,dt,day,light,dx,dz,range,angle,warden){
 const low=motion.low>.55,run=motion.run>.5&&motion.move>.32;
 const hidden=inPlot(player.x,player.z)&&!light;
 const weather=watchDistance34();
 const visibility=weather*(wearing.coat===2&&day>.35&&!hidden?1.08:1)*
   (low?.58:1)*(hidden?(low?.59:.82):1);
 const focused=e.mode!=='patrol',side=sm(.61,PI/2,angle);
 // Preserve peripheral vision and the prison yard's shorter watch radius.
 const base=warden?mix(6.5,11.5,day):mix(8.2,24,day);
 const peripheral=warden?.70:mix(.70,.4375,day);
 const radius=e.lure?6*visibility:(base+(run?3.4:0))*visibility+
   (light?7:0)+(e.hot?4:focused?1:0);
 const edge=e.hot?2.28:focused?2.06:1.91;
 const reach=radius*mix(1,peripheral,side)*(1-sm(PI/2,edge,angle));
 const close=range<(low?1.65:2.4);
 const steps=motion.move>.32?(low?1.75:e.lure?3.5:run?13:5.6)*(1-.46*weather34().rain):0;
 e.reach=reach;
 let body=false,head=false,shoulder=false;
 if(range<reach||close||range<steps){
  const eye=V(e.x,e.y+1.89,e.z);
  const clearAt=(h,k=0)=>vision353(eye,V(player.x+k*dz,player.y+h,player.z-k*dx));
  body=clearAt(1.35-.39*motion.low);
  head=clearAt(1.94-.52*motion.low);
  if(!body&&range>.1){
   const w=.22/range;
   shoulder=clearAt(1.43-.39*motion.low,w)||clearAt(1.43-.39*motion.low,-w)
  }
 }
 const exposed=body||head||shoulder;
 e.sees=exposed&&(range<reach||close&&angle<edge);
 e.exposure=body?(head?1:.85):head?.64:shoulder?.36:0;
 // Look for a raised weapon pointing toward this guard. Equipping it,
 // switching the camera or zooming behind cover cannot trigger this cue.
 const pointed=e.sees&&params.carry&&combat.aim&&combat.zoom>.6&&motion.aim>.65&&
  combat.drawU<0&&combat.reloadU<0&&combat.boltU<0&&(body||shoulder)&&
  -(sin(player.heading)*dx+cos(player.heading)*dz)>.91*range;
 e.threat=pointed?e.threat+dt:0;
 const seconds=range<2.3?.45:.81+.067*range+.5*sm(14,18,range)+2.5*sm(18,24,range);
 const recognition=(run?1.45:low?.7:1)*(1-.56*side)*e.exposure*
  (e.threat>=.35?1.27:1)*(.7+.3*weather)/seconds;
 return {recognition,close:close&&exposed,footstep:range<steps*(exposed?1:.4),run}
}
// The estimated point is fixed for this event. It survives a save and never
// changes with the unseen player's position. No calls to the global RNG.
function hearing353(e,x,z,kind){
 const d=Math.hypot(e.x-x,e.z-z);
 const phase=(body34().seed*.017+e.id*2.4+Math.round(x*2)*.65+Math.round(z*2)*1.73);
 const radius=kind==='impact'?.35:d>20?3.1+2.7*Math.abs(sin(phase)):Math.min(1.8,d*.08);
 return [x+radius*cos(phase),z+radius*sin(phase)]
}
const squad353=e=>e.id<4?0:e.id<6?1:2;

// Guards keep only the last seen position (or the source of a sound).
// All clocks below are in real seconds. The travel clock controls light and fires.
const relief35=()=>life.time%1<1/3;
function makePatrol31(){
 const yard=points=>points.map(([x,z])=>[YARD32.x+x,YARD32.z+z]);
 const routes=[
  [[0,-9],[0,0]],
  [[24,3],[12,4],[8,.5],[8,-10],[14,-14],[22,-10],[23,-1]],
  [[-23,-17],[-27,-22],[-28,-33],[-20,-36],[-17,-28],[-19,-21]],
  [[7,-36],[7,-45],[7,-56],[6,-63],[7,-56],[7,-45]],
  yard([[6,-6]]),
  yard([[-11,-3],[2,-3],[3,12],[12,12],[12,0],[2,-3]]),
  [[-38,-136],[-38,-149],[-41,-158],[-38,-149]],
  [[1,-147]],
  [[-14,-132],[12,-132]],
  [[31,-160],[38,-160],[26,-160]]
 ];
 const camps=outsideStops.filter(s=>s.kind==='camp');
 const units=routes.map((_,id)=>({id,hp:80}));
 function initial(id){
  const start=id>=6&&id!==7?(body34().seed>>>(id-6))%routes[id].length:0;
  const [x,z]=routes[id][start],[xx,zz]=routes[id].length>1?routes[id][(start+1)%routes[id].length]:[x,z+1];
  const yaw=Math.atan2(xx-x,zz-z);
  return {x,z,yaw,hp:80,way:(start+1)%routes[id].length,mode:'patrol',speed:0,alert:0,windup:0,lure:false,
   // Point estimates survive a save. Live line-of-sight and routes never do.
   seenX:x,seenZ:z,soundX:x,soundZ:z,travelYaw:yaw,source:'',subtask:'',
   goalX:x,goalZ:z,scans:0,dwell:0,afterImage:0,radio:0,reportIn:0,reportX:x,reportZ:z,sender:-1,
   cooldown:0,hot:false,lastX:x,lastZ:z,memory:0,pause:0,look:yaw,heard:0,fireSeen:'',checked:0};
 }
 const fields=Object.keys(initial(0));
 function save(){return units.map(e=>Object.fromEntries(fields.map(k=>[k,e[k]])))}
 function live(e,v){
  Object.assign(e,v,{y:floorAt(v.x,v.z),sees:false,route:null,inspectAt:0,cover353:null,
    exposure:0,gaze:0,threat:0,stuck:0,reach:0,windup:0})
 }
 function restore(data){
  for(const e of units){
   const s=data?.[e.id],v=initial(e.id);
   if(s&&Number.isFinite(s.x)&&Number.isFinite(s.z)){
    for(const k of fields)if(typeof s[k]===typeof v[k]&&(typeof v[k]!=='number'||Number.isFinite(s[k])))v[k]=s[k];
    v.way=clamp(Math.floor(v.way),0,routes[e.id].length-1);
    v.hp=clamp(v.hp,0,80);
    if(!['patrol','suspect','search','chase','aim','down'].includes(v.mode))v.mode='patrol';
    [v.x,v.z]=displace(v.x,v.z);
    v.alert=clamp(v.alert,0,1);v.memory=clamp(v.memory,0,36);
    if(!Number.isFinite(s.goalX)||!Number.isFinite(s.goalZ)){
     v.goalX=v.seenX=v.lastX;v.goalZ=v.seenZ=v.lastZ;
     if(v.mode==='search'){v.source=v.heard?'gun':'visual';v.subtask='approach'}
    }
   }
   if(!v.hp||v.mode==='down'){v.hp=0;v.mode='down';v.speed=v.alert=v.windup=0}
   live(e,v)
  }
 }
 function reset(){
  const old=save();
  restore(old.map((s,id)=>s.hp>0?{...initial(id),hp:s.hp}:s))
 }
 const wardens=units.filter(isWarden35);
 function resetWardens(){
  for(const e of wardens)if(e.hp>0){
   const post=initial(e.id);
   live(e,{...post,hp:e.hp})
  }
 }
 restore();

 // Match the player's collision radius, including railings and both bridge decks.
 // Cache local obstacle lists so path checks do not scan every tree in the valley.
 const bins=new Map();
 function nearby(x,z){
  const i=Math.floor(x/6),j=Math.floor(z/6),key=512*i+j;
  if(!bins.has(key))bins.set(key,blocks.filter(b=>Math.abs(b.x-6*i-3)<b.w+b.d+b.r+3.55&&Math.abs(b.z-6*j-3)<b.w+b.d+b.r+3.55));
  return bins.get(key)
 }
 function open(x,z){
  const [u,v]=displace(x,z,nearby(x,z));
  return Math.abs(x-u)+Math.abs(z-v)<.0001
 }
 function clear(a,b){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.24);
  for(let i=1;i<=n;i++)if(!open(mix(a.x,b.x,i/n),mix(a.z,b.z,i/n)))return false;
  return true
 }
 // A* is needed only when the straight path is blocked. Cache the smoothed
 // route until its destination moves or an obstacle interrupts a step.
 function plan(start,goal){
  if(clear(start,goal))return [goal];
  const first={x:start.x,z:start.z,i:0,j:0,g:0,f:0};
  const queue=[first],best=new Map([[0,0]]);
  let end=first,nearest=Infinity;
  for(let n=0;queue.length&&n<4500;n++){
   let m=0;
   for(let k=1;k<queue.length;k++)if(queue[k].f<queue[m].f)m=k;
   const p=queue[m];queue[m]=queue[queue.length-1];queue.pop();
   if(p.g>best.get(512*p.i+p.j))continue;
   const distance=Math.hypot(p.x-goal.x,p.z-goal.z);
   if(distance<nearest){nearest=distance;end=p}
   if(distance<.5)break;
   if(distance<1.6&&clear(p,goal)){end={...goal,prev:p};break}
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    if(!a&&!b)continue;
    const i=p.i+a,j=p.j+b,key=512*i+j,g=p.g+(a*b?1.4142:1);
    if(best.has(key)&&best.get(key)<=g)continue;
    const x=start.x+i*.85,z=start.z+j*.85;
    if(!open(x,z)||!open((x+p.x)/2,(z+p.z)/2))continue;
    best.set(key,g);
    queue.push({i,j,x,z,g,prev:p,f:g+1.22*Math.hypot(x-goal.x,z-goal.z)/.85})
   }
  }
  const raw=[];
  for(let p=end;p.prev;p=p.prev)raw.push(p);
  const path=[];
  for(let i=raw.length-1,from=start;i>=0;i--){
   while(i>0&&clear(from,raw[i-1]))i--;
   path.push(from={x:raw[i].x,z:raw[i].z})
  }
  return path
 }
 function turn(e,yaw,dt,rate){
  const diff=vAngle(yaw-e.yaw);
  e.yaw=vAngle(e.yaw+clamp(diff,-rate*dt,rate*dt));
  return Math.abs(diff)
 }
 function move(e,x,z,speed,dt){
  let r=e.route;
  if(!r||Math.hypot(r.x-x,r.z-z)>1.2&&r.age>.48){
   r=e.route={x,z,path:plan(e,{x,z}),age:0}
  }
  r.age+=dt;
  const p=r.path[0];
  if(!p){e.speed=0;return true}
  const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz);
  if(d<.13){r.path.shift();if(!r.path.length){e.speed=0;return true}return false}
  const angle=turn(e,Math.atan2(dx,dz),dt,e.mode==='patrol'?3:5.4);
  const step=Math.min(d,dt*speed*sm(1.8,.32,angle));
  const [u,v]=displace(e.x+step*dx/d,e.z+step*dz/d);
  const moved=Math.hypot(e.x-u,e.z-v);
  if(step>.01&&moved<step*.3&&r.age>.45)e.route=null;
  e.x=u;e.z=v;e.speed=moved/dt;
  return false
 }
 function patrol(e,dt){
  const track=routes[e.id],p=track[e.way];
  if(e.id===7){
   // The sentry physically leaves the road during the clock's relief period.
   // A search or an engagement overrides the schedule until contact is lost.
   const away=relief35(),goal=away?[10,-137]:p;
   if(e.away!==away){e.away=away;e.route=null}
   if(Math.hypot(e.x-goal[0],e.z-goal[1])>.4)move(e,...goal,away?2.48:2.08,dt);
   else{e.speed=0;e.route=null;turn(e,away?PI/2:.48*sin(life.time*21),dt,2.4)}
   return
  }
  if(track.length===1&&Math.hypot(e.x-p[0],e.z-p[1])<.25){
   e.speed=0;e.route=null;turn(e,-PI/4,dt,2.2);return
  }
  if(e.pause>0){
   e.pause-=dt;e.speed=0;
   turn(e,e.look+.71*sin(3.4*e.pause),dt,2.2);return
  }
  if(move(e,p[0],p[1],e.id>=4?1.05:1.1+.064*e.id,dt)){
   e.route=null;e.way=(e.way+1)%track.length;
   e.look=e.yaw;e.pause=e.id>=4?1.35:1.5+.25*e.id;
  }
 }
 function rememberPoint(e,x,z){
  e.lastX=x;e.lastZ=z;
  e.memory=clamp(6+Math.hypot(x-e.x,z-e.z)/1.96,8,20)
 }
 function setGoal(e,x,z,task){
  e.goalX=x;e.goalZ=z;e.subtask=task;
  e.route=null;e.stuck=0;e.dwell=0
 }
 function investigate(e,x,z,alert,source,heard=false){
  rememberPoint(e,x,z);
  e.lure=source==='lure';e.source=source;e.cover353=null;
  e.mode='search';e.alert=Math.max(e.alert,alert);e.windup=0;
  e.look=Math.atan2(x-e.x,z-e.z);e.pause=0;e.scans=0;
  e.heard=heard?.9:0;
  if(heard){e.soundX=x;e.soundZ=z}
  const d=Math.hypot(x-e.x,z-e.z);
  if(heard&&d>30&&!e.lure){
   // Avoid a futile 40 m dash. Look from a reachable point on our side.
   let step=3.5;
   while(step>.4&&!clear(e,{x:e.x+step*sin(e.look),z:e.z+step*cos(e.look)}))step-=.5;
   step=Math.max(0,step);e.memory=6;
   setGoal(e,e.x+step*sin(e.look),e.z+step*cos(e.look),'observe')
  }else setGoal(e,x,z,'approach')
 }
 // Only report a sighting once. Delivery happens on a subsequent tick,
 // independently of the order in which guards happened to see the rabbit.
 function report(e){
  if(e.radio>0||isWarden35(e)||life.field31?.captive||mercy32())return;
  const zone=squad353(e);
  if(units.some(o=>o.hp&&squad353(o)===zone&&o.radio>0))return;
  let helper=null,nearest=18.001;
  for(const o of units){
   if(o===e||!o.hp||squad353(o)!==zone||o.id===7||o.hot||o.sees||o.mode!=='patrol'||o.reportIn>0)continue;
   const d=Math.hypot(o.x-e.x,o.z-e.z);
   if(d<nearest){helper=o;nearest=d}
  }
  if(!helper)return;
  e.radio=6;helper.reportIn=.42+nearest*.024;
  helper.reportX=Math.round(e.seenX/3)*3;helper.reportZ=Math.round(e.seenZ/3)*3;
  helper.sender=e.id
 }
 function deliver(e){
  e.reportIn=0;
  const sender=units[e.sender];
  if(!sender||!sender.hp||!e.hp||e.hot||e.sees||e.mode!=='patrol'||indoors()||friendly35()||life.field31?.captive)return;
  const x=e.reportX,z=e.reportZ;
  investigate(e,x,z,.36,'report');
  const axis=Math.atan2(e.x-x,e.z-z),side=e.x>=sender.x?1:-1;
  for(const a of [axis+side*.85,axis-side*.85,axis,axis+PI]){
   const px=x+4.5*sin(a),pz=z+4.5*cos(a);
   if(open(px,pz)&&Math.hypot(px-sender.x,pz-sender.z)>1.1){
    setGoal(e,px,pz,'flank');break
   }
  }
 }
 // The barn stays solid. Never route a listener into the local indoor scene.
 function outsideBarn(x,z){
  const a=x-YARD32.x,b=z-YARD32.z;
  if(a< -14||a> -2||b<3||b>15)return [x,z];
  if(Math.abs(a+8)>Math.abs(b-9))return [YARD32.x+(a< -8?-15.2:-.8),z];
  return [x,YARD32.z+(b<9?1.8:16.2)]
 }
 function distract(x,z){
  for(const e of wardens)if(e.hp>0&&!(e.hot&&e.sees)){
   const offset=x+(e.id===4?.8:-.8);
   investigate(e,open(offset,z)?offset:x,z,.62,'lure',true);
   e.memory+=16
  }
 }
 function noise(x,z,radius,shooter,impact){
  for(const e of units){
   if(!e.hp||e===shooter||e.id===shooter||e.hot&&(e.sees||shooter!=null)||e.sees)continue;
   if(shooter!=null&&typeof shooter==='object'&&squad353(shooter)!==squad353(e))continue;
   const shot=Math.hypot(e.x-x,e.z-z)<=radius;
   if(!shot&&(!impact||Math.hypot(e.x-impact.x,e.z-impact.z)>9))continue;
   const sx=shot?x:impact.x,sz=shot?z:impact.z;
   const type=!shot?'impact':shooter!=null?'ally':radius===16?'window':'gun';
   const warden=isWarden35(e);
   if(warden?!atStockade32(sx,sz,7)||e.lure&&radius<18:atStockade32(sx,sz))continue;
   if(e.heard>.35&&(e.source==='hit'||type==='ally'||type==='impact'))continue;
   // A distant impact is local evidence, not a backpointer to the shooter.
   let p=hearing353(e,sx,sz,type);
   if(warden)p=outsideBarn(...p);
   investigate(e,...p,type==='impact'?.4:.66,type,true)
  }
 }
 function alertHit(e){
  if(!e.hp||e.mode==='down')return;
  if(!e.sees)investigate(e,...hearing353(e,player.x,player.z,'hit'),1,'hit',true);
  e.hot=true;e.cooldown=Math.max(.54,e.cooldown)
 }
 function standDown(e){
  e.hot=e.lure=e.sees=false;e.alert=e.windup=e.pause=e.speed=e.memory=e.heard=0;
  e.mode='patrol';e.source='';e.subtask='';e.route=e.cover353=null;
  e.scans=e.threat=e.exposure=e.gaze=e.reportIn=e.afterImage=0
 }
 function nextCorner(e){
  // Only the most recent clue and static geometry may influence this choice.
  // Prefer a reachable edge overlooking ground hidden from the clue.
  if(e.scans>=2||e.memory<1.35)return false;
  let best=null;
  const direction=e.source==='visual'?e.travelYaw:e.look;
  const origin=V(e.x,e.y+1.89,e.z),side=(e.id%2?1:-1)*(e.scans?-1:1);
  for(const delta of [.7,1.46,-.75,-1.48,.12,2.38]){
   const a=direction+delta*side,x=e.lastX+3.1*sin(a),z=e.lastZ+3.1*cos(a);
   const d=Math.hypot(x-e.x,z-e.z);
   if(d<1.2||d>Math.max(3,e.memory*1.95)||!open(x,z)||!clear(e,{x,z}))continue;
   if(units.some(o=>o!==e&&o.hp&&o.mode==='search'&&Math.hypot(o.goalX-x,o.goalZ-z)<2))continue;
   const far=V(x+2*sin(direction),floorAt(x,z)+1.45,z+2*cos(direction));
   const edge=!vision353(origin,far)&&vision353(V(x,floorAt(x,z)+1.89,z),far);
   const score=(edge?5:0)-Math.abs(delta)-d*.09;
   if(!best||score>best.score)best={x,z,score}
  }
  if(!best)return false;
  e.scans++;setGoal(e,best.x,best.z,'scan');return true
 }
 function search(e,dt){
  e.memory-=dt;
  if(e.memory<=0){standDown(e);return}
  e.alert=Math.min(e.alert,.92,Math.max(.1,e.memory*.17));
  if(e.heard>.4&&Math.abs(vAngle(e.look-e.yaw))>.18){
   e.speed=0;turn(e,e.look,dt,6.6);return
  }
  const d=Math.hypot(e.goalX-e.x,e.goalZ-e.z);
  if(!e.dwell&&d>.65){
   const x=e.x,z=e.z,arrived=move(e,e.goalX,e.goalZ,e.hot?2.42:1.96,dt);
   e.stuck=Math.hypot(e.x-x,e.z-z)<dt*.15?e.stuck+dt:0;
   if(!arrived&&e.stuck<.8)return;
   if(d>1&&!e.lure&&nextCorner(e))return
  }
  e.speed=0;e.route=null;
  if(!e.dwell){
   const observe=e.subtask==='observe',linger=e.lure?12:observe?3.8:e.scans>=2?2.2:.86;
   e.dwell=linger;
   if(e.lure||observe||e.scans>=2)e.memory=Math.min(e.memory,linger);
   else if(!e.scans)e.memory=Math.min(e.memory,8.2)
  }
  e.dwell=Math.max(0,e.dwell-dt);
  turn(e,e.look+1.87*sin(e.memory*1.6),dt,2.4);
  if(!e.dwell&&!e.lure&&e.subtask!=='observe'&&!nextCorner(e))standDown(e)
 }
 function advance(e,dt,day,light){
  if(!e.hp||e.mode==='down'){e.mode='down';e.sees=false;e.cover353=null;e.speed=e.windup=e.alert=0;return}
  e.cooldown=Math.max(0,e.cooldown-dt);e.heard=Math.max(0,e.heard-dt);
  const captive=life.field31?.captive,warden=isWarden35(e);
  // Indoor coordinates are local to the room. Guards can still be seen
  // from the windows but have no line of sight to the rabbit inside.
  if(indoors()||captive?.phase==='barn'){
   e.sees=false;e.windup=0;
   if(e.mode!=='patrol'&&e.mode!=='search')investigate(e,e.lastX,e.lastZ,.65,'visual');
   if(e.mode==='search')search(e,dt);else patrol(e,dt);
   return
  }
  // Keep the compound patrol local. Crossing the gate alone does not
  // break pursuit, but running out of the perimeter does.
  if(warden&&!atStockade32(player.x,player.z,7)){
   if(e.mode!=='patrol')standDown(e);
   patrol(e,dt);return
  }
  if(friendly35()){
   if(e.mode!=='patrol')standDown(e);
   patrol(e,dt);return
  }
  const dx=player.x-e.x,dz=player.z-e.z,d=Math.hypot(dx,dz);
  const yaw=Math.atan2(dx,dz),angle=Math.abs(vAngle(yaw-e.yaw-e.gaze));
  const cue=sight353(e,dt,day,light,dx,dz,d,angle,warden);
  if(e.sees){
   if(e.source==='visual'&&Math.hypot(player.x-e.seenX,player.z-e.seenZ)>.0001)
    e.travelYaw=Math.atan2(player.x-e.seenX,player.z-e.seenZ);
   else if(e.source!=='visual')e.travelYaw=yaw;
   e.seenX=player.x;e.seenZ=player.z;
   e.source='visual';e.subtask='';e.afterImage=.4;e.look=yaw;
   e.lure=false;e.reportIn=0;
   if(e.mode!=='chase')e.route=null;
   e.pause=e.heard=0;
   rememberPoint(e,player.x,player.z);
   if(!e.hot){
    e.mode='suspect';e.speed=0;
    e.alert=Math.min(1,e.alert+dt*cue.recognition);
    if(e.alert<1-1e-7){turn(e,yaw,dt,3.3);return}
    e.hot=true;report(e)
   }
   e.alert=1;
   if(captive?.phase==='yard'&&!captive.armed||mercy32()){
    e.mode='chase';e.windup=0;e.cover353=null;
    if(d>1.4)move(e,player.x,player.z,2.8,dt);
    else {e.speed=0;e.route=null;turn(e,yaw,dt,5.5)}
    return
   }
   if(d>(e.mode==='aim'?13.5:11.5)||e.cooldown>0&&d>10.4){
    e.mode='chase';e.windup=0;e.cover353=null;
    move(e,player.x,player.z,2.6+.04*e.id,dt);
    return
   }
   if(!fireLane353(e,units)){blockedMove353(e,dt,open,clear,turn,units);return}
   e.mode='aim';e.speed=0;
   if(turn(e,yaw,dt,5.5)>.19||e.cooldown>0){e.windup=0;return}
   e.windup=Math.min(1,e.windup+dt/(1.25+e.id*.1));
   if(e.windup>=1){
    e.windup=0;e.cooldown=1.74+.065*e.id;
    enemyFire31(e)
   }
   return
  }
  e.windup=0;e.cover353=null;
  if(e.mode==='aim'||e.mode==='chase')investigate(e,e.lastX,e.lastZ,.88,'visual');
  // Footfall pulses do not continuously copy a hidden player's location.
  if(!e.heard&&(cue.close||footfall&&cue.footstep)&&!(e.hot&&e.afterImage>0)){
   const pt=hearing353(e,player.x,player.z,'step');
   investigate(e,...pt,cue.close?.74:cue.run?.59:.38,'step',true)
  }
  if(e.mode==='patrol'){
   for(const s of camps)if(burnLeft(s)>0&&Math.hypot(e.x-s.fx,e.z-s.fz)<mix(20,11,day)){
    const fire=s.id+'-'+(body34().ignited?.[s.id]??s.id);
    if(e.fireSeen!==fire&&vision353(V(e.x,e.y+1.89,e.z),V(s.fx,s.y+.97,s.fz))){
     e.fireSeen=fire;investigate(e,s.x,s.z,.45,'camp');break
    }
   }
  }
  if(e.mode==='suspect'){
   if(e.alert>.43)investigate(e,e.lastX,e.lastZ,e.alert,'visual');
   else{
    if(e.afterImage>0)return;
    e.alert=Math.max(0,e.alert-dt*.42);
    if(e.alert>0)return;
    standDown(e)
   }
  }
  if(e.mode==='search')search(e,dt);else patrol(e,dt)
 }
 // Resolve body separation against the same geometry, never by teleporting.
 function separate(e,other,limit){
  const dx=e.x-other.x,dz=e.z-other.z,d=Math.hypot(dx,dz);
  if(d>=limit)return;
  const s=Math.min(.18,limit-d);
  [e.x,e.z]=displace(e.x+s*(d?dx/d:1),e.z+s*(d?dz/d:0))
 }
 let stepX=0,stepZ=0,walking=false,footfall=false;
 function tick(dt){
  if(!(dt>0))return;
  const h=hourOfDay(),day=sm(5,8,h)*(1-sm(17,20,h));
  const moving=motion.move>.32&&!indoors()&&!inBarn32();
  footfall=moving&&(!walking||Math.hypot(player.x-stepX,player.z-stepZ)>=(motion.run>.5?1.18:.68));
  if(footfall){stepX=player.x;stepZ=player.z}
  walking=moving;
  const light=!indoors()&&(litNorth35(player.x,player.z)||camps.some(s=>burnLeft(s)>0&&
    Math.hypot(player.x-s.fx,player.z-s.fz)<5.5&&vision353(V(s.fx,s.y+.97,s.fz),playerPoint31())));
  // Process only reports already queued at the start of the tick.
  for(const e of units){
   e.radio=Math.max(0,e.radio-dt);
   e.afterImage=Math.max(0,e.afterImage-dt);
   if(e.reportIn>0&&(e.reportIn-=dt)<=0)deliver(e)
  }
  for(const e of units){
   if(e.id>=6&&(indoors()?life.home?.z??0:player.z)>-63&&e.mode==='patrol')continue;
   advance(e,dt,day,light);
   const glance=e.mode==='suspect'?clamp(vAngle(e.look-e.yaw),-.35,.35):
    e.mode==='search'?.26*sin(e.memory*3.1):0;
   e.gaze=mix(e.gaze,glance,1-Math.exp(-dt*12));
   if(!e.hp)continue;
   if(e.id>=6&&e.mode==='patrol'&&!indoors()&&!friendly35()&&clock>=(e.inspectAt||0)){
    e.inspectAt=clock+.7;
    const casualty=units.find(o=>o.id>=6&&!o.hp&&!(e.checked&(1<<o.id))&&Math.hypot(e.x-o.x,e.z-o.z)<10&&
     Math.abs(vAngle(Math.atan2(o.x-e.x,o.z-e.z)-e.yaw))<1.91&&
     vision353(V(e.x,e.y+1.7,e.z),V(o.x,o.y+.39,o.z)));
    if(casualty){
     e.checked|=1<<casualty.id;
     investigate(e,casualty.x,casualty.z,.66,'casualty')
    }
   }
   if(!indoors()&&life.field31?.captive?.phase!=='barn')separate(e,player,1.12);
   for(const peer of units)if(peer!==e&&peer.hp)separate(e,peer,1.02);
   e.y=floorAt(e.x,e.z)
  }
 }
 return {units,tick,noise,distract,alertHit,save,restore,reset,resetWardens}
}

// Patrols live in the journey only. Scene objects never enter the saved game.
const front31={ai:null,actors:[],grace:0,flash:0,hit:0,close:0,banner:0,outsideTime:0,near:null};
function freshField31(){
 return {captures:0,escapes:0,disarmed:false,mercy:0,refused:false,captive:null,cache:null,drops:[],guards:null,evaded:0,bridged:false}
}
function saveField31(){
 if(!front31.ai||combat.range||!life.field31)return;
 life.field31.guards=front31.ai.save()
}
function fieldDanger31(){
 return !!front31.ai&&!indoors()&&!combat.range&&front31.ai.units.some(e=>e.hp>0&&
  (e.mode==='aim'||e.mode==='chase'||e.mode==='search'&&gapTo(e)<24))
}
function initField31(){
 const f=front31;
 f.ai=makePatrol31();
 f.actors=f.ai.units.map((e,i)=>{
  const actor=makeSentry31(i),label=document.createElement('div');
  label.className='guard31';
  const symbol=document.createElement('b'),bar=document.createElement('i');
  label.append(symbol,bar);$('#markers31').append(label);
  return {actor,label,symbol,bar,before:{x:0,z:0,yaw:0},fire:0,hurt:0,down:0,shots:0,lock:null}
 });
 f.boxes=Array.from({length:f.actors.length+1},(_,i)=>supplyCase31(i===0));
 $('#pickup31').onclick=recover31;
 $('#giveup31').onclick=()=>{
  if(!canYield32()||locked())return;
  sheet('yield31','放下武器？','bag','押往西谷仓 · 装备会被收走',
   '<p>看守会为你止血，收走全部枪弹与背包。你需要亲自逃出谷仓，可在东侧棚屋找回装备。继续抵抗有死亡风险，生命归零会清空本局。</p><footer><button id="yield31">放下武器</button><button id="stay31" class="primary">继续抵抗</button></footer>',()=>{
    $('#stay31').onclick=panelClose;
    $('#yield31').onclick=()=>{panelClose();capture31('主动放下武器')}
   })
 };
 loadField31()
}
function loadField31(){
 const f=front31,data=life.field31??=freshField31();
 f.ai.restore(data.guards);
 f.actors.forEach((a,i)=>{
  a.fire=a.hurt=a.shots=a.volley353=0;a.lock=null;a.down=f.ai.units[i].hp>0?0:1
 });
 f.grace=data.guards?2.8:0;f.flash=f.hit=f.close=0;f.outsideTime=life.time;f.near=null;
 f.engaged=false;f.banner=0;f.flashText='';
 if(data.captive&&!data.captive.phase){
  // A P3.1 fall at 0 HP was a capture with a guaranteed recovery.
  // Do not reinterpret a pending rescue from that release as a death.
  if(life.hp<=0)life.hp=Math.min(24,hpMax());
  capture31(data.captive.reason,true)
 }
 if(data.captive)data.captive.free=0;
 syncCustody32()
}
// Compare the last presented pose against the same ray used for the landscape.
// Only test on demand (aim, tap or shot), never on every frame of a patrol.
const soldierCast31=new T.Raycaster();
function soldierRay31(o,d,limit){
 if(!front31.ai||combat.range||indoors())return null;
 const ray=soldierCast31;
 ray.set(o,d);ray.near=.001;
 let best=null;
 for(const e of front31.ai.units){
  const actor=front31.actors[e.id].actor;
  if(e.hp<=0||!actor.root.visible)continue;
  // Broad phase around the last displayed root, including ears and pack.
  // Skip all joint transforms when even the full figure misses the ray.
  const p=actor.root.position,dx=p.x-o.x,dy=p.y+1.35-o.y,dz=p.z-o.z;
  const t=clamp(dx*d.x+dy*d.y+dz*d.z,0,limit);
  if(sq(dx-t*d.x)+sq(dy-t*d.y)+sq(dz-t*d.z)>sq(2.2))continue;
  actor.root.updateWorldMatrix(true,true);
  ray.far=limit;
  const hit=ray.intersectObjects(actor.hitMeshes,false)[0];
  if(!hit||hit.distance>=limit)continue;
  limit=hit.distance;
  best={d:limit,enemy:e,head:hit.object.parent===actor.head}
 }
 return best
}
function playerShot31(result,damage){
 const f=front31,e=result.enemy;
 f.grace=0;
 if(life.hp<30){life.field31.refused=true;life.field31.mercy=0}
 // A new shot supersedes the previous hit even when it misses.
 f.hit=0;f.flashText='';
 combat.lastShot.damage=0;combat.lastShot.enemy=null;
 if(e&&e.hp>0){
  const actual=Math.min(e.hp,Math.round(damage*(result.head?1.55:1)));
  e.hp-=actual;
  const a=f.actors[e.id];a.hurt=1;a.lock=null;
  if(e.hp>0)f.ai.alertHit(e);
  else{
   e.mode='down';e.sees=false;e.alert=e.windup=e.speed=0;
   life.field31.drops.push({id:e.id,x:e.x,z:e.z,items:{rifleBox:1,[['bandage','water','tin','scopeBox'][e.id%4]]:1},ammo:[0,0,0]})
  }
  f.hit=1.15;f.flashText=(e.hp<=0?'击倒':result.head?'要害命中':'命中')+'  −'+actual;
  combat.lastShot.enemy=e.id;combat.lastShot.damage=actual
 }else if(combat.lastShot.blocked){
  f.hit=.85;f.flashText=combat.lastShot.reason==='muzzle'?'枪口被挡':'子弹击中掩体'
 }
 f.ai.noise(player.x,player.z,[19,36,45][combat.weapon],null,result.kind==='air'?null:result.p)
}
function playerPoint31(){
 return V(player.x,player.y+1.35-.39*motion.low,player.z)
}
function enemyFire31(e,committed){
 const f=front31;
 // A separate patrol simulation must never fire the live actor's gun.
 if(f.ai?.units[e.id]!==e)return;
 const a=f.actors[e.id],lockedPoint=committed||a.lock;
 if(f.collect353){f.collect353.push([e,lockedPoint]);return}
 const cancel=()=>{e.cooldown=e.windup=0;a.lock=null};
 if(e.hp<=0||!e.sees||!e.hot||e.mode!=='aim'||f.grace>0||combat.range||indoors()||
  friendly35()||inBarn32()||life.field31.captive&&!life.field31.captive.armed||mercy32()||
  isDead32()||!active)return cancel();
 const start=V(e.x,e.y+1.38,e.z),to=playerPoint31();
 const from=a.actor.muzzle();
 const dist=start.distanceTo(to);
 const aim=(lockedPoint||to).clone(),distance=start.distanceTo(aim);
 // Confirm against the freshly posed muzzle, including somebody walking
 // into the lane *after* the shooter decided to fire.
 const units=f.ai.units;
 if(!segmentClear353(start,from)||!segmentClear353(from,aim)||
   !segmentClear353(from,to)||allyInLane353(e,units,start,from,true)||
   allyInLane353(e,units,from,aim,true))return cancel();
 if(units.some(other=>other!==e&&squad353(other)===squad353(e)&&f.actors[other.id].volley353>0)){
  // Keep the original lock and allow the other rifle's cue to finish.
  a.lock=aim;e.windup=.96;e.cooldown=0;return
 }
 const attempt=a.shots+1;
 const miss=attempt===1&&distance>7||attempt%5===0;
 const spread=(miss?1.28:.065+.009*distance)*(1+.36*motion.run);
 const dx=aim.x-start.x,dz=aim.z-start.z;
 const sign=attempt%2?1:-1;
 aim.x+=sign*spread*dz/Math.max(1,distance);aim.z-=sign*spread*dx/Math.max(1,distance);
 if(!miss)aim.y+=.09*sin(attempt*5);
 const dir=aim.clone().sub(from).normalize();
 const t=Math.max(.01,to.clone().sub(from).dot(dir)),closest=from.clone().addScaledVector(dir,t);
 const hits=closest.distanceTo(to)<.55;
 const result=trace3(from,dir,hits?t:Math.min(t+19,54),false);
 if(allyInLane353(e,units,from,result.p,true))return cancel();
 const struck=hits&&result.kind==='air';
 a.shots=attempt;a.lock=null;a.fire=1;a.volley353=.35;
 playShotFx(1,from,start,result.p,struck?'air':result.kind);
 f.ai.noise(e.x,e.z,18,e);
 if(!struck)return;
 const helmet=wearing.hat===0&&closest.y>player.y+1.4-.39*motion.low&&canArm32();
 const loss=Math.round((dist<8?21:dist<16?17:14)*(helmet?.8:1));
 const taken=Math.min(Math.ceil(life.hp),loss);
 gains({hp:-loss,health:-2,energy:-3});
 f.flash=1;f.loss=taken;rate=1;
 if(life.hp<=0){die32('交火中倒下');return}
 if(life.hp<30)life.bleeding=true;
 remember()
}
function supplyCase31(lost){
 const root=group(scene);
 function block(x,y,z,w,h,d,tint){
  const m=mesh(root,new T.BoxGeometry(w,h,d),tint,.012);m.position.set(x,y,z);m.castShadow=true
 }
 block(0,.26,0,.92,.48,.54,lost?0xbd7026:0x596850);
 block(0,.507,0,.99,.14,.6,lost?0xffc048:0x879767);
 for(const s of [-1,1])block(.31*s,.31,0,.068,.562,.62,0x563929);
 block(0,.404,.308,.19,.15,.056,0xffdd8a);
 const pin=document.createElement('div');pin.className='case31';pin.innerHTML=itemIcon('chest')+'<span></span>';
 $('#markers31').append(pin);return {root,pin}
}
function boxes31(){return [life.field31.cache,...life.field31.drops]}
function withinReach31(s){
 return gapTo(s)<=2.4&&segmentObstruction(V(player.x,player.y+1.26,player.z),V(s.x,floorAt(s.x,s.z)+.83,s.z))>=1
}
function recover31(){
 if(locked()||indoors()||combat.range||inBarn32()||work32)return false;
 const s=boxes31().filter(Boolean).sort((a,b)=>gapTo(a)-gapTo(b)).find(o=>withinReach31(o));
 if(!s)return false;
 const data=life.field31,got=[];
 unpack32(s,got);
 if(s!==data.cache&&learn35('order'))got.push('值勤单 · 北哨整点换防');
 if(s!==data.cache&&!s.needleTaken&&!skills33().compass){
  s.needleTaken=true;skills33().compass=true;got.push('黄铜指南针 · 观察时可用')
 }
 for(const [i,n] of s.ammo.entries())if(n){
  combat.rounds[i][1]+=n;s.ammo[i]=0;got.push(gunBook[i].name+'弹 ×'+n)
 }
 for(const [k,n] of Object.entries(s.items)){
  const take=Math.min(n,Math.max(0,Math.floor((capacity-loadOf())/units(k))));
  if(take){changeQty(k,take);s.items[k]-=take;got.push(labelOf(k)+' ×'+take)}
  if(!s.items[k])delete s.items[k]
 }
 if(!loadOf(s.items)&&!s.clothes?.length){
  if(s===data.cache)data.cache=null;
  else data.drops=data.drops.filter(o=>o!==s)
 }
 if(got.length)remember();
 say(got.includes('武器与行囊')?'已取回地图和装备，按 V 拔枪。看守会开火！':got.length?'收回 '+got.join('、'):'背包已满，剩余物资留在原处');return true
}
function tickField31(dt){
 const f=front31;
 if(!f.ai||combat.range||panel||guideUp||dressing||task?.kind==='door'||dt<=0)return;
 if(life.time-f.outsideTime>1)f.ai.reset();
 f.outsideTime=life.time;
 f.grace=Math.max(0,f.grace-dt);
 f.hit=Math.max(0,f.hit-dt);f.flash=Math.max(0,f.flash-dt*1.75);f.banner=Math.max(0,f.banner-dt);
 const data=life.field31;
 if(life.hp>=30){data.refused=false;data.mercy=0}
 // Measure the resolved move, including sliding along cover and peer
 // separation. Sampling after resets prevents a teleport becoming a stride.
 for(const e of f.ai.units){
  const p=f.actors[e.id].before;
  p.x=e.x;p.z=e.z;p.yaw=e.yaw
 }
 // Decisions precede separation and animation. Resolve all pending rounds
 // together after posing the entire squad, retaining the original lock.
 const volley=[];
 f.collect353=volley;
 f.ai.tick(dt);
 f.collect353=null;
 if(isDead32())return;
 // Advance each visible skeleton on the same clock as the patrol. Neither
 // the barn HUD nor the throttled farmhouse window pass owns animation time.
 const home=indoors(),focus=home?farmSites[life.room]:player;
 for(const e of f.ai.units){
  const a=f.actors[e.id],p=a.before;
  if(e.mode==='aim'&&e.windup>.57){if(!a.lock)a.lock=playerPoint31()}
  else a.lock=null;
  a.hurt=Math.max(0,a.hurt-dt*3.7);a.fire=Math.max(0,a.fire-dt*6.2);
  a.volley353=Math.max(0,(a.volley353||0)-dt);
  if(e.hp===0)a.down=Math.min(1,a.down+dt*1.35);
  const d=Math.hypot(e.x-focus.x,e.z-focus.z);
  if(d>=80||a.down>=1)continue;
  const pitch=home?0:Math.atan2(player.y-.39*motion.low-e.y,Math.max(1,d));
  a.actor.root.position.set(e.x,e.y,e.z);a.actor.root.rotation.y=e.yaw;
  a.actor.step(dt,{mode:e.mode,pitch,gaze:e.gaze,fire:a.fire,hurt:a.hurt,down:a.down,
   dx:e.x-p.x,dz:e.z-p.z,yaw:e.yaw,turn:vAngle(e.yaw-p.yaw)})
 }
 for(const [shooter,lock] of volley){
  enemyFire31(shooter,lock);
  if(isDead32())return
 }
 if(indoors()){
  f.close=0;
  for(const a of f.actors){a.lock=null;a.hurt=a.fire=0}
  return
 }
 if(inBarn32())return;
 if(canYield32()&&active){
  data.mercy=(data.mercy||0)+dt;
  if(data.mercy>=6)data.refused=true
 }
 const danger=fieldDanger31();
 if(danger&&routePlan&&gapTo(routePlan.stop)>2.5){routePlan=null;still();say('发现敌情，已停下。可以蹲伏绕行或拔枪。',2)}
 if(danger)rate=1;
 const seen=f.ai.units.some(e=>e.hp>0&&(e.mode==='aim'||e.mode==='chase'));
 if(seen)f.engaged=true;
 if(!danger&&f.engaged&&!data.captive){
  f.engaged=false;f.banner=3;life.field31.evaded++;remember()
 }
 const cornered=(mercy32()||data.captive&&!data.captive.armed)&&f.ai.units.some(e=>e.hp>0&&e.hot&&e.sees&&gapTo(e)<2.3);
 f.close=cornered?f.close+dt:0;
 if(f.close>=1.8&&!f.grace&&active){capture31(data.captive?'被看守抓回':'负伤后被近身制服');return}
 if(!data.captive&&!life.field31.bridged&&player.z<river(player.x)-5.2){
  life.field31.bridged=true;remember();say('到达北岸。去白石教堂外找撤离留言。')
 }
}
function screenPoint31(p,pad=22){
 p.project(camera);
 const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;
 return p.z>=0&&p.z<=1&&x>pad&&x<innerWidth-pad&&y>pad&&y<innerHeight-pad?{x,y}:null
}
function placeTag31(el,p){
 el.style.left=Math.round(p.x)+'px';el.style.top=Math.round(p.y)+'px';el.hidden=false
}
function bearing31(e){
 const az=vAngle(Math.atan2(player.x-e.x,player.z-e.z)-rig.rot);
 return ['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(az*4/PI)+8)%8]
}
function renderField31(dt){
 const f=front31;
 if(!f.ai)return;
 const out=!indoors()&&!combat.range,show=out&&!locked()&&!inBarn32();
 $('#encounter31').hidden=!show;
 $('#hurt31').hidden=!show||!f.flash;
 if(f.flash)$('#hurt31').style.opacity=String(f.flash);
 const playerEye=V(player.x,player.y+2.1-.36*motion.low,player.z);
 let peak=null,weight=-1;
 for(const e of f.ai.units){
  const a=f.actors[e.id],o=a.actor.root,d=gapTo(e);
  o.visible=out&&d<80&&a.down<1;a.label.hidden=true;
  if(!o.visible)continue;
  o.position.set(e.x,e.y,e.z);o.rotation.y=e.yaw;
  if(e.hp<=0)continue;
  if(!show)continue;
  const projected=screenPoint31(V(e.x,e.y+2.9,e.z));
  const seen=projected&&d<42*watchDistance34()&&vision353(playerEye,V(e.x,e.y+1.94,e.z));
  if(seen){
   if(Math.hypot(projected.x-innerWidth/2,projected.y-innerHeight/2)>16){
    placeTag31(a.label,projected);
    a.symbol.textContent=({aim:'!',suspect:'?',search:'?',chase:'!'})[e.mode]||'';
    a.label.dataset.state=e.mode;
    a.bar.hidden=e.hp>=80;a.bar.style.setProperty('--hp',e.hp/80*100+'%')
   }
  }
  const level={aim:5,chase:4,suspect:3,search:2,patrol:1}[e.mode]||0;
  if(!seen&&level<2||!seen&&e.mode==='search'&&d>21)continue;
  const w=level*100+e.windup*12-d;
  if(w>weight){weight=w;peak=e}
 }
 const list=out?boxes31():[];f.near=null;
 f.boxes.forEach(({root,pin},i)=>{
  const s=list[i];root.visible=false;pin.hidden=true;if(!s)return;
  const d=gapTo(s),y=floorAt(s.x,s.z);
  root.position.set(s.x,y,s.z);root.visible=d<56;
  if(!show)return;
  if(withinReach31(s)&&(!f.near||d<gapTo(f.near)))f.near=s;
  if(d<2.4||i&&d>14||combat.aim)return;
  const p=screenPoint31(V(s.x,y+1.11,s.z));
  if(!p||i&&segmentObstruction(playerEye,V(s.x,y+.7,s.z))<1)return;
  if(Math.hypot(p.x-innerWidth/2,p.y-innerHeight/2)<35)return;
  placeTag31(pin,p);pin.querySelector('span').textContent=i?'补给':'装备 '+Math.ceil(d)+' m'
 });
 if(!show)return;
 const pickup=$('#pickup31'),yieldButton=$('#giveup31');
 pickup.hidden=!f.near;
 if(f.near)pickup.textContent=(innerWidth>850?'E　':'')+(f.near===life.field31.cache?'取回装备':'拾取补给');
 yieldButton.hidden=!canYield32();
 if(!yieldButton.hidden)yieldButton.textContent=(innerWidth>850?'Y　':'')+'放下武器 · '+Math.ceil(6-life.field31.mercy)+' 秒';
 const state=peak?.mode||'quiet',danger=state==='aim'||state==='chase';
 let title='',sub='',amount=0;
 const north=player.z< -98;
 const count=f.ai.units.filter(e=>e.hp>0&&(north?e.id>=6:e.id<4||isWarden35(e)&&atStockade32(player.x,player.z,7))).length;
 if(peak){
  const d=Math.round(gapTo(peak)),bearing=bearing31(peak);
  const search=peak.source==='report'?'同伴支援':peak.heard>0&&!peak.hot?'听见动静':
    peak.subtask==='observe'?'远处观察':'正在搜索';
  const chase=peak.subtask==='angle'?'敌人换位':peak.subtask==='hold'?'敌人守角':'发现了你';
  const text={patrol:'巡逻兵',suspect:'正在辨认',search,chase,aim:peak.windup>0?'敌方瞄准':'正在交火'};
  title=bearing+'  '+text[state]+(state==='search'?'':'  ·  '+d+' m');
  sub=({patrol:'蹲伏绕行，或瞄准射击',suspect:'蹲下，退到掩体后',search:'保持安静，离开原地',chase:'拉开距离，切断视线',aim:'横向移动或寻找掩体'})[state];
  if(state==='search'&&peak.subtask==='flank')sub='留意侧路，安静转移';
  if(state==='chase'&&peak.cover353)sub='蹲下藏好，留意侧方';
  amount=state==='aim'?peak.windup:peak.alert
 }
 if(state==='patrol'&&!params.carry)sub=innerWidth<851?'点步枪拔枪，或蹲伏绕行':'V 拔枪，或按 C 蹲伏绕行';
 if(peak?.id>=6)title=title.replace('巡逻兵','哨兵');
 else if(peak&&isWarden35(peak))title=title.replace('巡逻兵','看守');
 if(!canArm32()&&state==='patrol')sub='蹲下绕过看守，注意脚步声';
 if(f.close>0){title='即将被俘';sub='快拉开距离';amount=f.close/1.8}
 if(!danger&&f.banner>0){title='已脱离交火';sub='可以整理背包和包扎伤口'}
 if(!count&&!peak){title=north?'北坡已安全':'巡逻线已清除';sub=north?'越过山坡寻找蓝白旗':'沿村道向北穿过双溪桥'}
 if(!life.field31.captive&&!danger&&(state==='quiet'||state==='patrol')&&life.field31.cache){title=bearing31(life.field31.cache)+'  遗失装备  ·  '+Math.ceil(gapTo(life.field31.cache))+' m';sub='沿金色箱子标记找回物资'}
 const alert=$('#alert31');alert.hidden=friendly35()||trial34||!title||life.field31.captive&&!danger&&state!=='search'&&state!=='suspect'||(!count&&life.field31.bridged&&!life.field31.cache);
 alert.dataset.tone=f.close||danger?'red':state==='search'||state==='suspect'?'amber':'calm';
 put('#state31',title);put('#tip31',sub);
 $('#gauge31').hidden=!amount;$('#level31').style.width=(100*clamp(amount,0,1)).toFixed(1)+'%';
 const hit=$('#impact31'),wound=$('#wound31');
 hit.hidden=f.hit<=0;wound.hidden=f.flash<=0;
 if(!hit.hidden)hit.textContent=f.flashText;
 if(!wound.hidden)wound.textContent='受伤  −'+f.loss
}

// A sentry can see over a wall that its carbine cannot clear. Planning uses
// the levelled rifle, not the idle animation which points across the body.
function readyMuzzle353(x,y,z,target){
 const dx=target.x-x,dz=target.z-z,d=Math.max(.01,Math.hypot(dx,dz));
 const h=clamp((target.y-y-1.35)/d,-.53,.53);
 return V(x+(1.33*dx-.315*dz)/d,y+1.338+h*.836,z+(1.33*dz+.315*dx)/d)
}

// Use a little clearance for moving allies when choosing a lane. The final
// shot also tests the posed meshes, including arms, packs and helmets.
function allyInLane353(e,units,a,b,exact=false){
 const dx=b.x-a.x,dz=b.z-a.z,dd=dx*dx+dz*dz;
 for(const peer of units){
  if(peer===e||peer.hp<=0)continue;
  const t=clamp(((peer.x-a.x)*dx+(peer.z-a.z)*dz)/(dd||1),0,1);
  const y=mix(a.y,b.y,t)-peer.y;
  if(y<-.1||y>2.9)continue;
  const dist2=sq(a.x+t*dx-peer.x)+sq(a.z+t*dz-peer.z);
  if(dist2<sq(.69))return true;
  if(!exact||dist2>sq(1.35))continue;
  const peerActor=front31.actors[peer.id].actor;
  peerActor.root.updateWorldMatrix(true,true);
  const ray=soldierCast31;
  ray.set(a,b.clone().sub(a).normalize());ray.near=.001;ray.far=a.distanceTo(b);
  if(ray.intersectObjects(peerActor.hitMeshes,false).length)return true
 }
 return false
}

function openLane353(e,units,x,y,z,target){
 const start=V(x,y+1.38,z),barrel=readyMuzzle353(x,y,z,target);
 return !allyInLane353(e,units,start,barrel)&&!allyInLane353(e,units,barrel,target)&&
   segmentClear353(start,barrel)&&segmentClear353(barrel,target)
}

function fireLane353(e,units){
 if(!openLane353(e,units,e.x,e.y,e.z,playerPoint31()))return false;
 if(e.cover353){
  e.cover353=null;e.subtask='';e.route=null
 }
 return true
}

// Short lateral moves only. The same walking disk, bridges and terrain as
// the patrol apply, but the torso keeps sight of the last visible target.
function blockedMove353(e,dt,open,clear,turn,units){
 const c=e.cover353??={wait:.5,point:null},target=playerPoint31();
 const dx=target.x-e.x,dz=target.z-e.z,d=Math.max(.01,Math.hypot(dx,dz));
 e.mode='chase';e.windup=e.speed=0;e.route=null;
 turn(e,Math.atan2(dx,dz),dt,5.5);
 if(!c.point&&(c.wait-=dt)<=0){
  c.wait=.8;
  const first=e.id%2?1:-1;
  for(const step of [1.25,2.1,2.95]){
   for(const side of [first,-first]){
    const x=e.x+side*step*dz/d,z=e.z-side*step*dx/d;
    if(!open(x,z)||!clear(e,{x,z})||units.some(peer=>peer!==e&&peer.hp>0&&
      Math.hypot(peer.x-x,peer.z-z)<1.12))continue;
    const y=floorAt(x,z);
    if(!openLane353(e,units,x,y,z,target)||!vision353(V(x,y+1.89,z),target))continue;
    c.point={x,z};break
   }
   if(c.point)break
  }
 }
 e.subtask=c.point?'angle':'hold';
 if(!c.point)return;
 const u=c.point.x-e.x,v=c.point.z-e.z,r=Math.hypot(u,v);
 if(r<.08){c.point=null;return}
 const k=Math.min(1,dt*1.76/r);
 const [x,z]=displace(e.x+u*k,e.z+v*k);
 if(units.some(peer=>peer!==e&&peer.hp>0&&Math.hypot(peer.x-x,peer.z-z)<1.02)||
    Math.hypot(x-e.x,z-e.z)<k*r*.4){
  c.point=null;c.wait=.4;return
 }
 e.speed=Math.hypot(x-e.x,z-e.z)/dt;e.x=x;e.z=z
}

// Custody is part of the journey. Only completed interactions persist.
const inBarn32=()=>life.field31?.captive?.phase==='barn';
function cutBarn32(){
 // Use the barn cutaway in the narrow strip outside each exit. Farther
 // along the lane the regular collision camera takes over.
 if(life.field31?.captive?.phase!=='yard'||gunReady())return false;
 const x=player.x-YARD32.x,z=player.z-YARD32.z;
 return x>=-2&&x<7.7&&z>3&&z<15||z<=3&&z> -6.7&&x>-14&&x< -2
}
const canArm32=()=>combat.range||!life.field31?.disarmed&&!friendly35();
const mercy32=()=>life.hp>0&&life.hp<30&&!life.field31?.refused&&
 (!life.field31?.captive||life.field31.captive.armed);
const canYield32=()=>!combat.range&&!indoors()&&mercy32()&&
 front31.ai?.units.some(e=>e.hp>0&&e.hot&&e.sees&&gapTo(e)<18);
const spots32=[
 ['window',-9,4.1,-9,3,'撬窗翻出','exit',4],
 ['boards',-3.1,7.5,-2,7.5,'拆下木板','wood',10],
 ['scrap',-4,10.45,-4,12,'拿铁片','chest',.85],
 ['ration',-12,10.45,-12,12,'拿干粮和水','bread',1],
 ['lure',-3,-2,-12,-9,'投石引开看守','wood',1.25],
 ['gap',17.5,-18,17.5,-18,'篱笆缺口','exit',0],
 ['gate',17.5,9.5,17.5,9.5,'东门','exit',0],
 ['barn',-5.3,4.3,-5.3,3,'读刻字','map',1.35]
].map(([id,x,z,fx,fz,label,icon,seconds])=>({id,...yardPoint32(x,z),fx:YARD32.x+fx,fz:YARD32.z+fz,label,icon,seconds,kind:'escape32'}));
let work32=null;
function syncCustody32(){
 const c=life.field31?.captive;
 work32=null;
 document.body.classList.toggle('captive32',!!c);
 document.body.classList.toggle('drill32',drill32);
 document.body.classList.toggle('disarmed32',!canArm32());
 if(!canArm32())params.carry=false;
 if(c){rate=1;active=true;document.body.classList.remove('clean')}
 applyLook();updateToggles();missionStamp=scenePinStamp='';
}
function capture31(reason,migrating=false){
 const data=life.field31;
 if(combat.range||indoors()||isDead32()||inBarn32())return;
 if(life.hp<=0){die32('交火中倒下');return}
 if(task){task=null;document.body.classList.remove('busy');$('#fade').style.opacity=0}
 if(guideUp)closeGuide();if(panel)panelClose();
 still();resetGunTimers();routePlan=nearSite=null;params.carry=params.crouch=params.run=false;
 const repeated=data.captures>0&&!migrating;
 // The escort staunches blood loss but does not replenish life, energy or hunger.
 life.bleeding=false;
 if(!migrating){
  if(!tickLife(repeated?1.5:.5,'escort'))return;
  gains({energy:repeated?-7:-3});data.captures++
 }
 const box=data.cache||{items:{},ammo:[0,0,0]};
 takeChart33(box);params.carry=false;
 body34().rack=null;body34().cooking={};
 captureKit34(box);
 Object.assign(box,yardPoint32(11,-10));
 if(!box.kit){
  box.kit=true;box.weapon=combat.weapon;box.primary=combat.primary;
  box.loaded=combat.rounds.map(r=>r[0])
 }
 combat.rounds.forEach((r,i)=>{box.ammo[i]+=r[0]+r[1];r[0]=r[1]=0});
 for(const [id,n] of Object.entries(life.bag))box.items[id]=(box.items[id]||0)+n;
 life.bag={};data.cache=box;data.disarmed=true;data.mercy=0;data.refused=false;
 data.captive={phase:'barn',reason,armed:false,exit:'',free:0,scrap:false,ration:!!data.rationTaken,lure:false};
 const f=front31;
 Object.assign(f,{flash:0,close:0,hit:0,grace:0,banner:0,near:null,engaged:false,outsideTime:life.time});
 f.ai.resetWardens();f.actors.forEach(a=>{a.lock=null;a.fire=a.hurt=0});
 Object.assign(player,yardPoint32(-8,10.5),{heading:PI,y:YARD32.y});
 hero.position.set(player.x,player.y,player.z);hero.rotation.y=PI;
 motion.move=motion.run=motion.p=motion.low=motion.aim=motion.armed=0;
 rig.rot=rig.targetRot=rig.rise=0;rig.pitch=rig.targetPitch=.23;rig.zoom=rig.wanted=.87;rig.dist=7.6;
 refreshScene();syncCustody32();traceTravel32();remember();
 if(repeated)say('再次被俘，押送耗时 1 小时 30 分。装备仍在东侧棚屋。',4);
 else if(!drill32)say('被押到西谷仓。武器和行囊都在东侧棚屋。',4)
}
function unpack32(box,got){
 const data=life.field31;
 if(box!==data.cache)return;
 recoverKit34(box,got);
 if(!box.kit)return;
 body34().blanket=false;
 returnChart33(box,got);
 data.disarmed=false;box.kit=false;
 combat.weapon=box.weapon;combat.primary=box.primary;
 for(const [i,n] of box.loaded.entries()){
  combat.rounds[i][0]=n;box.ammo[i]-=n
 }
 if(data.captive)data.captive.armed=true;
 // Leave weapons holstered until the player opts to draw.
 got.push('武器与行囊');syncCustody32()
}
function usable32(s){
 const c=life.field31?.captive;
 if(!c||!s.seconds||s.id==='barn'&&known35('barn'))return false;
 if(s.id==='lure')return c.phase==='yard'&&!c.lure&&gapTo(s)<11&&atStockade32(player.x,player.z);
 return inBarn32()&&!c[s.id]
}
function near32(){
 return spots32.filter(s=>usable32(s)&&(s.id==='lure'||gapTo(s)<1.65)).sort((a,b)=>gapTo(a)-gapTo(b))[0]
}
function act32(s=near32()){
 if(locked()||!life.field31?.captive)return;
 if(work32?.waiting){work32.force=true;work32.waiting=false;return}
 if(work32||routePlan){
  work32=routePlan=null;still();say('已停下',1);return
 }
 if(!s||!usable32(s)){say(inBarn32()?'靠近窗户，或先到右侧找铁片。':'沿东门或篱笆缺口离开营地。');return}
 if(s.id==='boards'&&!life.field31.captive.scrap){
  say('木板钉牢了。窗边右后方的箱子上有铁片。');return
 }
 // Approach the right side of the wall before starting the timed animation.
 if(inBarn32()&&gapTo(s)>.32){toSite(s);return}
 still();awake();
 work32={s,t:0,x:player.x,z:player.z};
 player.heading=Math.atan2(s.fx-player.x,s.fz-player.z);
 if(s.id!=='lure'){rig.targetRot=player.heading-PI;rig.targetPitch=.23}
}
function tickEscape32(dt){
 const data=life.field31,c=data?.captive;
 if(!c||locked()||dt<=0)return;
 if(work32){
  const w=work32,{s}=w;
  if(motion.move>.08||gapTo(w)>.12||!usable32(s)){work32=null;say('动作中断',1);return}
  // A quiet exit can be prepared while a guard walks past. At the
  // last board listen before emerging, with E available to risk it.
  const footsteps=s.id==='boards'&&front31.ai.units.some(e=>isWarden35(e)&&e.hp>0&&gapTo(e)<10);
  if(!w.force&&footsteps&&w.t+dt>=s.seconds-.74){
   w.waiting=true;w.t=s.seconds-.74;return
  }
  w.waiting=false;w.t+=dt;
  if(w.t+1e-7>=s.seconds){
   work32=null;
   if(s.id==='barn'){learn35('barn');say(intelText35('barn'),6)}
   if(s.id==='scrap'){c.scrap=true;say('拿到铁片，可以安静地拆下木板。')}
   if(s.id==='ration'){
    c.ration=data.rationTaken=true;changeQty('bread',1);changeQty('water',1);say('拿到面包和水，打开背包即可食用。')
   }
   if(s.id==='lure'){
    c.lure=true;front31.ai.distract(s.fx,s.fz);gunSfx('stone');say('石子落在西北角。趁看守转身，蹲下绕行。')
   }
   if(s.id==='window'||s.id==='boards'){
    const loud=s.id==='window';
    c.exit=s.id;c.phase='yard';still();
    Object.assign(player,loud?yardPoint32(-9,1.5):yardPoint32(-.5,7.5));
    hero.position.set(player.x,player.y,player.z);
    params.crouch=true;updateToggles();front31.grace=1.3;
    if(loud){front31.ai.noise(player.x,player.z,16);gunSfx('case')}else gunSfx('wood')
    say(loud?'窗栓掉了！看守正在赶来。':'木板已拆下。前面是东门，左侧是装备棚。',2.4)
   }
   remember()
  }
 }
 if(c.phase!=='yard')return;
 const safe=!atStockade32(player.x,player.z,.5)&&!front31.ai.units.some(e=>e.hp>0&&e.hot&&e.sees);
 c.free=safe?c.free+dt:0;
 if(c.free>=8-1e-7){
  data.captive=null;data.escapes=(data.escapes||0)+1;
  syncCustody32();remember();say(data.disarmed?'成功脱身。装备仍在西谷仓，可循地图返回。':'成功脱身，装备已取回。',4)
 }
}
function poseEscape32(){
 pebble32.visible=false;
 if(work32&&!locked())animateWork32();
 if(!canArm32()&&life.field31?.captive)gear.pack.visible=gear.straps.visible=steelCap.visible=beret.visible=false
}
function animateWork32(){
 const {s,t}=work32,u=t/s.seconds;
 if(s.id==='lure'){
  gesture('toss32',u,null,clock);
  if(u<.49)work32.release=handScenes.stone32.getWorldPosition(work32.release||V());
  else{
   const v=(u-.49)/.51;
   const start=work32.release??=arms[0].paw.getWorldPosition(V());
   pebble32.visible=true;
   pebble32.position.set(mix(start.x,s.fx,v),mix(start.y,player.y,v)+24*v*(1-v),mix(start.z,s.fz,v))
  }
 }else if(s.seconds<=1)gesture('pick',u,s.id==='ration'?'bread':'iron32',clock);
 else{
  gesture('pry32',u,s.id,clock);
  // Animate the crossing on the render pose. A reload or interruption
  // keeps the physical controller on the safe side until completion.
  const a=sm(s.seconds-.72,s.seconds,t);
  if(s.id==='window'){hero.position.z-=2.6*a;hero.position.y+=1.26*sin(a*PI)}
  else {hero.position.x+=2.6*a;hero.position.y-=.32*sin(a*PI)}
 }
}
function startDrill32(){
 life.hp=26;capture31('脱逃演练')
}
let pebble32;
function initEscape32(){
 pebble32=mesh(scene,new T.DodecahedronGeometry(.115),0x8a7660,.012);
 pebble32.visible=false;
 for(const s of spots32){
  const pin=document.createElement('button');
  pin.innerHTML=itemIcon(s.icon)+'<span>'+s.label+'</span>';
  if(!s.seconds){pin.className='way32';pin.disabled=true}
  else pin.onclick=()=>act32(s);
  pin.hidden=true;$('#pins32').append(pin);s.pin=pin;
  if(['window','scrap','ration'].includes(s.id)){
   const b=document.createElement('button');
   b.innerHTML=itemIcon(s.icon)+'<span>'+(s.id==='window'?'翻窗':s.id==='scrap'?'找铁片':'拿口粮')+'</span>';
   b.onclick=()=>act32(s.id==='scrap'&&life.field31?.captive?.scrap?spots32[1]:s);
   s.shortcut=b;$('#path32').append(b)
  }
 }
 $('#act32').onclick=()=>act32();
 $('#wrap34').onclick=()=>{
  if(!inBarn32()||work32||locked())return;
  taskStart('wrap34',1.8,'裹紧旧毯',null,null,()=>{
   body34().blanket=true;say('披上了旧毯，取回行军背包时会放下。')
  })
 };
 $('#injury32').onclick=()=>bagMenu('bandage')
}
function renderEscape32(){
 const data=life.field31,c=data?.captive,hide=locked()||combat.range||isDead32();
 $('#trial32').hidden=hide||!drill32||!!front31.near;
 $('#injury32').hidden=hide||!(life.bleeding||life.hp<30&&!c);
 if(!$('#injury32').hidden)put('#injury32',(life.bleeding?'正在失血':'生命垂危')+(getQty('bandage')?' · 包扎':' · 归零清档'));
 const hud=$('#escape32');hud.hidden=hide||!c;
 if(hud.hidden)return;
 const barn=inBarn32(),near=near32(),wait=work32||routePlan;
 $('#wrap34').hidden=!barn||!!wait||body34().blanket;
 const safe=c.free>0;
 const exit=gapTo(spots32[5])<gapTo(spots32[6])?spots32[5]:spots32[6];
 const line=s=>bearing31(s)+' '+s.label+' '+Math.ceil(gapTo(s))+' m';
 let title=barn?'被俘 · 西谷仓':safe?'正在脱离追捕　'+Math.ceil(8-c.free)+' 秒':
  atStockade32(player.x,player.z,.5)?line(exit):'甩开追兵';
 let hint=barn?'翻窗 4 秒，有声　·　铁片拆板 10 秒，安静':
  safe?'保持隐蔽，别让看守看见你':c.armed?'装备已取回 · 离营后隐蔽 8 秒':
  data.cache?bearing31(data.cache)+' 装备棚 '+Math.ceil(gapTo(data.cache))+' m　·　也可空手离营':'离营后隐蔽 8 秒';
 if(work32?.waiting){title='板外有脚步声';hint='等看守走远再出去，移动可取消'}
 else if(work32){title=work32.s.label+'　'+Math.max(.1,work32.s.seconds-work32.t).toFixed(1)+' 秒';hint='移动或再按一次即可停止'}
 else if(routePlan){title='前往 · '+routePlan.stop.label;hint='移动即可停止'}
 else if(barn&&c.scrap)hint='已有铁片 · 拆板安静，翻窗会惊动看守';
 else if(!barn&&!safe&&front31.close>0)hint='看守就在身后，快跑！';
 put('#orderTitle32',title);put('#orderHint32',hint);
 const btn=$('#act32');
 btn.hidden=!!front31.near||!wait&&!near;
 if(!btn.hidden)put('#act32',(innerWidth>850?'E　':'')+(work32?.waiting?'冒险钻出':wait?'停止':near.label));
 $('#path32').hidden=!barn||!!wait;
 $('#meter32').hidden=!work32&&!safe;
 if(work32||safe)$('#meter32 i').style.width=100*(work32?work32.t/work32.s.seconds:c.free/8)+'%';
 for(const s of spots32){
  const pin=s.pin;pin.hidden=true;
  if(s.shortcut){
   s.shortcut.hidden=s.id==='ration'&&c.ration;
   if(s.id==='scrap'&&s.prev!==c.scrap){s.prev=c.scrap;s.shortcut.querySelector('span').textContent=c.scrap?'拆木板':'找铁片'}
  }
  if(wait||combat.aim||s===near||safe)continue;
  if(s.seconds?!usable32(s):barn)continue;
  const q=screenPoint31(V(s.id==='lure'?s.x:s.fx,YARD32.y+(s.seconds?(s.seconds>1?3.3:1.6):3.8),s.id==='lure'?s.z:s.fz),62);
  if(q&&q.y>75&&q.y<innerHeight-90)placeTag31(pin,q)
 }
}

// One slot, one generation. Both death and a restart invalidate the old
// generation. A late pagehide from another tab must never revive a soldier.
let run32='',ending32=null,lastJourney32,paused32=false;
function isDead32(){return !!ending32}
function writeRun32(record,rotate=false){
 const run=rotate||!run32?Date.now().toString(36)+'-'+Math.random().toString(36).slice(2):run32;
 localStorage.setItem(SAVE,JSON.stringify({version:2,run,...record}));
 run32=run;canSave=true
}
function ownsRun32(){
 let current;
 try{current=JSON.parse(localStorage.getItem(SAVE))}catch{
  // Unavailable storage may stop persistence, never death or play itself.
  canSave=false;return true
 }
 if((current?.run||'')===run32){
  if(!!current?.ending===!!ending32||!canSave&&ending32&&!current?.ending)return true
 }
 ending32={stale:true};
 showEnding32();return false
}
function traceTravel32(final=false){
 if(combat.range||isDead32())return;
 const at=indoors()?life.home:player;
 if(!at)return;
 const route=life.trail32,point=route[route.length-1];
 if(point&&final!==true&&sq(at.x-point[0])+sq(at.z-point[1])<4)return;
 route.push([Math.round(at.x*10)/10,Math.round(at.z*10)/10]);
 // Bound save size even on multi-day journeys.
 if(route.length>320)route.splice(0,160,...route.slice(0,160).filter((p,i)=>!(i%2)))
}
function die32(reason){
 if(isDead32()||combat.range||!ownsRun32())return;
 traceTravel32(true);
 const {captures,escapes}=life.field31||{};
 ending32={reason,area:region(),time:life.time,steps:Math.round(life.trek),captures:captures||0,escapes:escapes||0,trail:life.trail32};
 // The only durable death record replaces the entire live save atomically.
 const record={ending:ending32,sound:params.sound};
 try{writeRun32(record,true)}catch{
  // Keep the death marker even if storage cannot fit a long trail.
  try{writeRun32({...record,ending:{...ending32,trail:ending32.trail.slice(-1)}},true)}
  catch{canSave=false}
 }
 try{localStorage.removeItem(storageKey)}catch{}
 showEnding32()
}
function showEnding32(){
 releasePointer351();
 if(ending32?.won){restoreAlbum35();return}
 stopHome35();
 endSurvey33();stamp33=0;$('#master33').hidden=true;
 const end=ending32;
 still();task=routePlan=nearSite=null;panel='ending32';
 if(dressing)$('#close').click();
 if(guideUp)closeGuide();
 if(bus)bus.gain.value=0;
 document.body.classList.remove('mouseLook');document.body.classList.add('ended32');
 const page=$('#ending32');
 page.hidden=false;page.classList.toggle('stale32',!!end.stale);
 const again=$('#newRun32');
 again.textContent=end.stale?'读取最新进度':practice35()?'重新演练':'重新出发';
 $('#endTitle32').textContent=end.stale?'旅程已在另一页更新':practice35()?'演练结束':'旅程结束';
 $('#endNote32').textContent=end.stale?'本页已停止存档，请读取最新进度。':
  practice35()?'本次演练已结束，正式旅程的存档不受影响。':
  canSave?'本次旅程的装备、物资、技能与手绘地图已清空。重新出发将从第一天开始。':'浏览器未能保存此次死亡记录。本页的旅程已结束。';
 $('#endTitle32').focus();
 if(end.stale)return;
 life={...freshLife(),hp:0,bag:{},field31:freshField31()};
 combat.rounds=gunBook.map(()=>[0,0]);params.carry=false;setLook32(defaults);
 const elapsed=Math.max(0,Math.floor((end.time-departure32)*60+1e-6));
 $('#endWhere32').textContent='第 '+(1+Math.floor(end.time/24))+' 天　'+timeStr(end.time)+'　·　'+end.area;
 $('#endCause32').textContent=end.reason;
 $('#endTime32').textContent=!elapsed?'不到 1 分钟':elapsed<60?elapsed+' 分钟':(elapsed>=1440?Math.floor(elapsed/1440)+' 天 ':'')+Math.floor(elapsed/60)%24+' 小时';
 $('#endWalk32').textContent=end.steps<1000?end.steps+' 米':(end.steps/1000).toFixed(2)+' 公里';
 $('#endCaught32').textContent=end.captures+' 次';
 $('#endEscaped32').textContent=end.escapes+' 次';
 drawTrail32(end.trail)
}
function newRun32(){
 if(ending32?.stale){window.location.reload();return}
 if(combat.range||!ownsRun32())return;
 if(ending32){
  const {trail,...summary}=ending32;lastJourney32=summary
 }
 endSurvey33();stamp33=0;$('#master33').hidden=true;
 ending32=null;stopHome35();
 panelClose();routePlan=task=nearSite=missionNow=null;chosen='';
 rate=1;active=false;hintAge=saveTicker=toastTime=0;scenePinStamp=missionStamp=loc='';
 document.body.classList.remove('ended32','busy','clean','sniping','glass','trial','armedPlay');
 $('#ending32').hidden=$('#message').hidden=$('#actionBar').hidden=$('#notice3').hidden=true;
 $('#fade').style.opacity=0;$('#hint').style.opacity=1;
 if(bus)bus.gain.value=params.sound?.45:0;
 life=freshLife();params.carry=true;setLook32(defaults);
 resetGunTimers();restoreAmmo();leaveHoles();
 Object.assign(combat,{challenge:null,lastShot:null,notice:0,panelStamp:'',cool:0,elevation:0});
 Object.assign(motion,{t:0,low:0,aim:0,armed:0});rig.dress=0;
 refreshScene();reset();loadField31();traceTravel32();
 remember(true);last=0;
 if(drill32)startDrill32();else if(trial34)startWeather34();else if(frontTrial35)startFront35();
 if(paused32){paused32=false;requestAnimationFrame(game)}
}
function initEnding32(){
 $('#newRun32').onclick=newRun32;
 // Keep browser shortcuts available, but no world input through the report.
 window.addEventListener('keydown',e=>{
  if(!isDead32())return;
  if(ending32?.won&&['Tab','Enter','Space'].includes(e.code))return;
  e.stopImmediatePropagation();
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.code!=='Tab'&&
    !(e.target===$('#newRun32')&&!e.repeat&&['Enter','Space'].includes(e.code)))e.preventDefault()
 },true);
 if(!drill32&&!trial34&&!frontTrial35){
  window.addEventListener('storage',e=>{
   if((e.key===SAVE||e.key===null)&&!ending32?.stale)ownsRun32()
  })
 }
 if(ending32)showEnding32();
 else if(life.hp<=0)die32(life.bleeding?'重伤失血':'伤重不治');
 else traceTravel32()
}
// The endpaper uses the actual roads, fields, river and building footprints.
// Long jumps (capture, return to camp) do not count as walked segments.
function drawTrail32(points){
 const ink=$('#trail32').getContext('2d');
 const mark=(x,z,r,fill)=>{
  ink.fillStyle=fill;ink.beginPath();ink.arc(x,z,r,0,TAU);ink.fill()
 };
 const stroke=(width,color)=>{ink.lineWidth=width;ink.strokeStyle=color;ink.stroke()};
 const northern=points?.some(p=>p[1]< -116);
 ink.save();
 if(northern)ink.setTransform(3.33,0,0,3.33,469,782);
 else ink.setTransform(4.9,0,0,4.9,495,642);
 ink.fillStyle='#ead9a5';ink.fillRect(-156,-244,300,330);
 if(northern){
  ink.fillStyle='#b7bf80';ink.fillRect(-62,-161,124,23);
  ink.fillStyle='#885234';
  for(const [a,b] of [[-62,-41],[-35,-4],[4,34],[40,62]])ink.fillRect(a,-151,b-a,2);
  ink.fillStyle='#305f83';ink.font='bold 5px system-ui';ink.textAlign='center';
  ink.fillText('三连驻地',0,-193);ink.fillText('西林',-38,-155);ink.fillText('公路',0,-155);ink.fillText('水沟',37,-155)
 }
 for(const [x,z,x1,z1] of plots){
  ink.fillStyle='#dfb967';ink.fillRect(x,z,x1-x,z1-z);
  ink.beginPath();
  for(let row=x+1;row<x1;row+=1.8){ink.moveTo(row,z);ink.lineTo(row,z1)}
  stroke(.25,'#f8df9b')
 }
 for(let i=0;i<200;i++){
  const x=sin(i*8.14)*79-13,z=cos(i*4.48)*82-32;
  if(atStockade32(x,z,2)||pathDist(x,z)<4||inPlot(x,z)||Math.abs(z-river(x))<6)continue;
  mark(x,z,2.4,'#abb070');mark(x-.7,z-.6,1.7,'#bbbd84')
 }
 ink.beginPath();
 for(let n=-100;n<80;n+=10){ink.moveTo(n,northern?-240:-135);ink.lineTo(n,75)}
 for(let n=northern?-240:-130;n<80;n+=10){ink.moveTo(-105,n);ink.lineTo(80,n)}
 stroke(.11,'#986b4044');
 ink.beginPath();for(let x=-105;x<=80;x++)ink.lineTo(x,river(x));
 stroke(8,'#769999');stroke(7,'#94b9b4');
 for(const {pts,width} of paths){
  ink.beginPath();for(const p of pts)ink.lineTo(p.x,p.z);
  stroke(width*.57+.4,'#bc955d');stroke(width*.57,'#fff0bf')
 }
 ink.fillStyle='#92603a';
 for(const {x,w} of bridges)ink.fillRect(x-w,river(x)-5,w*2,10);
 for(const b of blocks)if(b.hi-b.lo>7&&b.w>2){
  ink.save();ink.translate(b.x,b.z);ink.rotate(-Math.acos(b.c)*Math.sign(b.s));
  ink.fillStyle='#945130';ink.fillRect(-b.w,-b.d,2*b.w,2*b.d);
  ink.fillStyle='#c67e51';ink.fillRect(-b.w,-b.d,2*b.w,b.d);ink.restore()
 }
 ink.strokeStyle='#8c5f35';ink.lineWidth=.65;ink.strokeRect(YARD32.x-17.5,YARD32.z-22.5,35,45);
 ink.fillStyle='#a75d37';ink.fillRect(YARD32.x-13,YARD32.z+3,11,9);
 ink.font='bold 5px system-ui';ink.textAlign='center';ink.lineJoin='round';
 for(const [name,x,z] of [['西谷仓',YARD32.x,YARD32.z],['白石教堂',9,-96],['风车岭',-23,-34],['双溪桥',-10,-46],['麦田小径',-20,16],['苹果园',34,-20]]){
  ink.strokeStyle='#ffeec4';ink.lineWidth=1.4;ink.strokeText(name,x,z);
  ink.fillStyle='#634529';ink.fillText(name,x,z)
 }
 if(points?.length){
  ink.lineCap='round';ink.beginPath();
  let previous;
  for(const [x,z] of points){
   if(!previous||Math.hypot(x-previous[0],z-previous[1])>7)ink.moveTo(x,z);
   else ink.lineTo(x,z);
   previous=[x,z]
  }
  stroke(1.65,'#fff6d8');ink.setLineDash([1.4,1.7]);stroke(.94,'#963726');
  const [x,z]=previous;
  mark(x,z,3.6,'#88321d');mark(x,z,3,'#fff6db');mark(x,z,2.3,'#c23825')
 }
 ink.restore()
}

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
 $('#master33').hidden=false;
 $('#masterName33').textContent=skillData33[key][0]+' · '+ranks33[level];
 $('#masterDesc33').textContent=skillData33[key][level+1];
 stamp33=4;pencil33();remember();return true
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

// Scoped observations are per sighting. Only learned techniques, patrol
// districts and a pending withdrawal belong to the current journey.
const reticle33={
 run:null,watch:null,observed:false,seconds:0,probe:0,quiet:0,
 relax:0,exhale:0,distance:0
};
const scopePosts33=[['村道',0,-4],['农舍',14,-2],['风车岭',-23,-24],['双溪桥',7,-45],['西谷看守营',YARD32.x,YARD32.z],['松林',-38,-149],['公路检查站',0,-149],['东沟',37,-149]];
function scopeDistrict33(e){
 const d=([,x,z])=>Math.hypot(e.x-x,e.z-z);
 return scopePosts33.reduce((best,p,i)=>d(p)<d(scopePosts33[best])?i:best,0)
}
function scopeRank33(){
 return combat.weapon===2&&!combat.range&&!drill32&&!isDead32()?skills33().sniper:0
}
function scopeTip33(){
 const {sniper,aim}=skills33(),places=(aim.posts||[]).map(i=>scopePosts33[i][0]).join('、');
 if(!sniper)return '换上狙击步枪，停稳后开镜跟住 20 米外的狼兵 1.5 秒。无需开枪。';
 if(sniper===1)return aim.pending?'远射已命中。脱离追击和搜索，在野外保持安全 3 秒。':
   '开镜命中 20 米外的狼兵，再脱离危险 3 秒。蹲伏和屏息能稳住准星。';
 if(sniper===2){
  const next=aim.posts?.length>=2?'两处远射已完成。':'在另一巡区完成 20 米外的开镜射击。';
  return '已命中 '+places+'。'+next+(aim.relocated?'':'射后离开原地 6 米，脱险 3 秒。')
 }
 return '已掌握镜内估距和快速换气。下方读数是观察时的估计距离，随目标移动会改变。'
}
// Capture this alongside the two frozen shot rays, not after recoil or
// movement. Two guards drawn to one location count as a single district.
function scopeShot33(field){
 const c=combat,e=field?.result.enemy;
 if(!e||field.blocked||c.weapon!==2||!c.aim||!c.glass||c.zoom<.95||
    drill32||c.range||life.field31.captive||gapTo(e)<20)return null;
 return {id:e.id,district:scopeDistrict33(e),x:player.x,z:player.z,trek:life.trek,captures:life.field31.captures}
}
function scopeHit33(shot){
 const hit=combat.lastShot;
 if(!shot||hit.enemy!==shot.id||!hit.damage||isDead32()||combat.range||drill32)return;
 const s=skills33();
 if(s.sniper===3)return;
 const a=s.aim;
 a.posts??=[];a.targets??=[];
 if(!a.targets.includes(shot.id)&&!a.posts.includes(shot.district)){
  a.posts.push(shot.district);a.targets.push(shot.id)
 }
 if(!a.relocated||!a.disengaged){
  a.pending=shot;reticle33.quiet=0;
  note3('远射命中 · 离开原地 6 米，脱险 3 秒',2.6)
 }
}
// Observation allows a little framing room for a walking target. Verify a
// real line of sight through the same solid meshes as a shot. No aim assist.
function scopeTarget33(){
 const dir=camera.getWorldDirection(V()),eye=camera.position.clone().addScaledVector(dir,combat.eyeDistance);
 let best=null,end=null,nearest=Infinity;
 for(const e of front31.ai.units){
  if(e.hp<=0||!front31.actors[e.id].actor.root.visible)continue;
  const delta=V(e.x,e.y+1.55,e.z).sub(eye),depth=dir.dot(delta);
  if(depth<=0||depth>=nearest)continue;
  const miss=delta.clone().addScaledVector(dir,-depth);
  if(Math.hypot(miss.x,miss.z)>.83||Math.abs(miss.y)>1.38)continue;
  delta.y-=clamp(miss.y,-.52,.44);
  nearest=depth;best=e;end=delta
 }
 if(!best)return null;
 const d=end.length();
 return trace3(eye,end.normalize(),d+.5).enemy===best?best:null
}
function scopeBreath33(){
 if(!audioCtx||!noise||!bus||!params.sound||audioCtx.state!=='running')return;
 const n=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),v=audioCtx.createGain(),t=audioCtx.currentTime;
 n.buffer=noise;f.type='bandpass';f.Q.value=.82;
 f.frequency.setValueAtTime(1250,t);f.frequency.exponentialRampToValueAtTime(510,t+.61);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.16,t+.095);
 v.gain.exponentialRampToValueAtTime(.0001,t+.66);
 n.connect(f).connect(v).connect(bus);n.start(t,Math.random());n.stop(t+.68)
}
function resetWatch33(){
 Object.assign(reticle33,{watch:null,observed:false,seconds:0,distance:0,probe:0})
}
function tickScope33(dt){
 drawCover353(dt);
 const c=combat,r=reticle33;
 if(r.run!==run32){
  resetWatch33();Object.assign(r,{run:run32,quiet:0,relax:0,exhale:0})
 }
 const open=!c.range&&!drill32&&!isDead32()&&!life.field31?.captive;
 const shown=open&&c.weapon===2&&c.glass&&gunReady()&&!routePlan;
 const hud=$('#scopeData33');
 if(hud.hidden===shown){
  hud.hidden=!shown;
  $('#combatHUD').classList.toggle('sight33',shown)
 }
 if(!shown&&r.watch)resetWatch33();
 if(!open){r.quiet=0;return}
 const s=skills33(),a=s.aim;
 if(a.pending&&life.field31.captures!==a.pending.captures){delete a.pending;r.quiet=0}
 const awakeNow=dt>0&&!document.hidden&&!locked()&&active;
 if(awakeNow&&a.pending&&!indoors()){
  const p=a.pending;
  r.quiet=fieldDanger31()||front31.ai.units.some(e=>e.hp>0&&e.sees&&e.mode==='suspect')?0:r.quiet+dt;
  if(r.quiet>=3){
   const shifted=life.trek-p.trek>=6&&gapTo(p)>=6;
   if(!a.disengaged||shifted){
    a.disengaged=true;
    if(shifted){a.relocated=true;delete a.pending}
    remember()
   }
  }
 }
 if(shown&&awakeNow){
  const still=c.aim&&c.zoom>=.95&&motion.move<.24&&!c.winded&&!c.boltDelay&&c.boltU<0&&c.reloadU<0;
  // Throttle expensive world rays, but verify the final sample live.
  if((r.probe-=dt)<=0||!r.observed&&r.seconds+dt>=1.5-1e-6){
   const target=scopeTarget33();
   if(r.watch!==target){resetWatch33();r.watch=target}
   r.probe=.11;r.distance=target?gapTo(target):0
  }
  const tracked=r.watch?.hp>0&&r.distance>=20;
  if(still&&tracked&&!r.observed){
   r.seconds+=dt;
   if(r.seconds>=1.5-1e-6){
    r.observed=true;
    scout33(r.watch);
    if(!s.sniper)learn33('sniper',1)
   }
  }else if(r.observed)r.seconds+=dt;
  else r.seconds=0;
  if(!c.hold&&(life.energy<14||c.winded)&&clock>r.exhale){
   scopeBreath33();r.exhale=clock+1.65
  }
  r.relax=mix(r.relax,c.hold?1:0,1-Math.exp(-dt*8));
  paintScope33(hud,s.sniper,tracked,still)
 }else r.relax=0;
 if(!awakeNow)return;
 if(s.sniper===1&&a.disengaged)learn33('sniper',2);
 else if(s.sniper===2&&a.posts?.length>=2&&a.relocated)learn33('sniper',3)
}
function paintScope33(hud,rank,tracked,still){
 const r=reticle33,c=combat;
 const low=c.winded||life.energy<14||life.water<24||life.health<35;
 const hint=c.winded?'松开屏息，等待换气':c.boltDelay>0||c.boltU>=0?'正在拉栓':c.reloadU>=0?'正在换弹':
  motion.move>=.24?'停稳脚步':!still?'调整瞄准':
  tracked&&!r.observed?'侦察标记　'+Math.min(1.5,r.seconds).toFixed(1)+' / 1.5 秒':
  tracked&&r.observed&&r.seconds<2.65&&skills33().map?'已在地图记下位置':
  !rank?r.watch?'距离不足 20 米':'侦察条件 · 距离 ≥20 米':
  strain34().cold>.28?'手冷 · 靠近火源取暖':strain34().hot>.32?'过热 · 屏息缩短':life.water<24?'口渴 · 喝水有助稳定':life.energy<14?'疲惫 · 屏息缩短':
  life.health<35?'虚弱 · 热食有助恢复':c.hold?'屏息　'+(c.breath*holdSeconds34()).toFixed(1)+' 秒':
  c.fatigue>.18?'奔跑后 · 等呼吸平复':rank>=2&&motion.low>.72?'蹲伏 · 稳定':'呼吸';
 hud.dataset.tone=low?'low':tracked&&!r.observed?'track':c.hold?'calm':'normal';
 hud.dataset.rank=rank;
 const fraction=tracked&&!r.observed?r.seconds/1.5:c.breath;
 hud.style.setProperty('--full33',Math.round(100*fraction)+'%');
 const spread=(1-r.relax)*(4.6+2.2*cos(clock*2.72));
 hud.style.setProperty('--open33',spread.toFixed(1)+'px');
 put('#scopeHint33',hint);
 const estimate=$('#scopeEstimate33');
 estimate.hidden=rank<3||!r.watch||r.watch.hp<=0;
 if(!estimate.hidden)put('#scopeEstimate33','约 '+Math.max(1,Math.round(r.distance/2)*2)+' 米')
}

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
 // A single folded sheet. The outward face carries the wax seal and the
 // opposite face carries the handwriting. It remains readable in a side shot.
 const letter=p.letter=group(root);
 letter.name='三连信笺';
 box(letter,0xffedbd,0,0,0,.497,.014,.435,.005,.005);
 for(const side of [-1,1]){
  mark(letter,0xbe8a53,side*.114,-.009,.086,.282,.008,-side*.63);
  mark(letter,0xbe8a53,side*.12,-.009,-.084,.302,.008,side*.63)
 }
 mark(letter,0x9b7952,0,.009,0,.483,.006);
 mark(letter,0x337088,-.104,.009,.168,.182,.019);
 for(let i=0;i<5;i++)mark(letter,0x80502d,-.026*(i%3),.009,.094-.057*i,.37-.052*(i%3),.01);
 disc(letter,0xbf4434,0,-.017,.006,.068,.015,.003);
 disc(letter,0xec6941,0,-.026,.006,.045,.005);
 rigid(letter);
 // Tip and ink follow the same arc-length parameter, so even a slow frame
 // reveals the complete stroke without adding new geometry to the scene.
 p.curve=new T.CatmullRomCurve3([[-.082,-.131],[-.174,-.102],[-.15,-.046],
  [-.229,-.026],[-.169,.033],[-.09,.076],[-.118,.123],[-.053,.161]].map(([x,z])=>V(x,.039,z*.52)));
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

// Share the crouch step with drawing, warming, searching and cooking.
function kneel33(w){
 const leg=legs[0],boot=leg.foot;
 const step=trailStep352(w);
 const z=mix(boot.position.z,-.232,step.travel);
 const floor=indoors()?0:clamp(floorAt(player.x+cos(hero.rotation.y)*boot.position.x+sin(hero.rotation.y)*z,
  player.z+cos(hero.rotation.y)*z-sin(hero.rotation.y)*boot.position.x)-player.y,-.09,.13);
 const turn=boot.rotation.x;
 boot.rotation.x=mix(turn,.84,sm(.1,.87,w));
 boot.position.z=z;
 boot.position.y=step.rise+soleHeight352(boot.rotation.x)-soleHeight352(step.tilt)+floor;
 for(const l of legs)solveLeg352(l,V(l.side*.17,0,0).applyQuaternion(torso.quaternion).add(torso.position))
}

function frameFieldPose33(dt,kind,u=0){
 const p=fieldPose33;
 if(p.root)p.root.visible=false;
 if(p.owner!==life){p.owner=life;p.kind=null;p.rise=0}
 if(!kind&&!p.kind)return;
 // Gear is already stowed by the action controller. Never steal the hands
 // from a gun, a survival interaction, dressing, or an escape animation.
 if(gun.visible||isDead32()||work32||combat.range||combat.aim||dressing||handScenes.active||
    life.field31?.captive||panel||(task&&task.kind!=='plot33'&&task.kind!=='read35')||
    (indoors()&&kind!=='map'&&kind!=='letter')){
  p.kind=null;p.rise=0;return
 }
 if(p.kind!==kind){
  p.rise=Math.max(0,p.rise-dt/.31);
  if(!p.rise){p.kind=kind;p.age=p.progress=0}
 }
 if(!p.kind)return;
 if(p.kind===kind){p.rise=Math.min(1,p.rise+dt/.31);p.progress=clamp(u,0,1)}
 p.age+=dt;
 const shade=p.kind==='observe',reading=p.kind==='map',draw=p.kind==='plot',letter=p.kind==='letter';
 const t=p.age,f=p.progress;
 const w=sm(0,1,p.rise)*(draw?sm(0,.177,f)*(1-sm(.817,1,f)):letter?sm(0,.23,f)*(1-sm(.74,.99,f)):1);
 if(!w)return;
 if(!p.root&&!shade)fieldProps33(p);
 if(p.root){p.root.visible=!shade;p.dial.visible=p.book.visible=p.letter.visible=p.pen.visible=false}
 const breath=sin(2.65*t),sweep=sin(2.1*t),write=sm(.218,.765,f);
 const glance=draw?sm(.44,.535,f)*(1-sm(.535,.62,f)):0;
 const low=motion.low;
 const lean=draw?.144+.021*breath-.072*glance:shade?.084+.095*low:.069+.13*low;
 const twist=draw?-.16+.05*sweep:shade?-.428+.046*sweep:letter?-.085+.039*sweep:reading?.011*sweep:-.208+.043*sweep;
 const yaw=shade?.089*sweep+.118:draw?-.111+.03*sweep:letter?.089*sweep:reading?.101*sweep:-.118+.045*sweep;
 const tilt=shade?clamp(rig.pitch*.26-.051,-.104,.058)-.065*low:draw?.302-.31*glance:.287+.029*breath;
 if(draw)torso.position.lerp(V(-.026,.371+.005*breath,.017),w);
 torso.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(lean,twist,draw?.052:.014*sweep,'YXZ')),w);
 if(draw)kneel33(w);
 head.rotation.x=mix(head.rotation.x,tilt,w);head.rotation.y=mix(head.rotation.y,yaw,w);
 head.rotation.z=mix(head.rotation.z,shade?.231:draw?-.055:.022*breath,w);
 // Incline the head toward the hand instead of shifting the shoulder up
 // against the cheek. The elbow stays below the palm even on a low scan.
 if(shade){head.position.y-=.059*w;head.position.z-=.11*w}
 for(let i=0;i<2;i++){
  ears[i].rotation.x+=w*((shade?-.1:.121)+.052*sin(t*4.6+i)-glance*.16);
  ribbons[i].rotation.x+=w*(lean*.22+.058*sin(4*t+i))
 }
 // Rigid props open about their hinges and travel out from the hip.
 // Approach a closed item at belt height first. Unfold along the free
 // dimension only once both paws are in place. The width remains rigid.
 const grip=shade?w:Math.min(1,w/.71),ready=sm(.65,1,w),raise=.097*(1-ready);
 const fold=.26+.74*ready;
 const lifted=w>.675;
 let right,left;
 if(shade){
  // Pin the edge of the raised paw to the brim even as the head scans.
  right=V(-.478,steelCap.visible?-.076:-.069,.411).multiply(head.scale)
   .applyQuaternion(head.quaternion).add(head.position);
  left=V(.427,.262+.015*breath,.279)
 }else if(letter){
  const page=p.letter;
  page.visible=lifted;page.scale.set(1,1,fold);
  page.position.set(.008*sweep,.416+.012*breath-raise,.548-.186*(1-ready));
  page.rotation.set(-.805+.046*breath,.06*sweep,.021*sweep,'YXZ');
  page.updateMatrix();
  left=V(.311,-.081,-.085).applyMatrix4(page.matrix);
  right=V(-.311,-.081,-.085).applyMatrix4(page.matrix)
 }else if(draw||reading){
  const b=p.book;
  b.visible=lifted;b.scale.set(1,1,fold);
  b.position.set(draw?.002:.008,.363+.007*breath-raise,(draw?.556:.547)-.158*(1-ready));
  b.rotation.set((draw?-.286:-.494)+.025*sweep,.015+.036*sweep,.024*breath,'YXZ');
  b.updateMatrix();
  left=V(.261,-.14,-.123).applyMatrix4(b.matrix);
  right=V(-.261,-.14,-.123).applyMatrix4(b.matrix);
  p.stroke.geometry.setDrawRange(0,Math.round((draw?write:1)*48)*30);
  if(draw){
   const lift=.073*(1-sm(.173,.216,f)+sm(.765,.811,f));
   const tip=p.curve.getPointAt(write).add(V(0,lift,0)).applyMatrix4(b.matrix);
   const axis=V(-.744+.089*sin(f*35),.89,-.036+.053*cos(f*39)).normalize().applyQuaternion(b.quaternion);
   right=tip.clone().addScaledVector(axis,.183);
   const size=sm(.88,1,w);
   p.pen.visible=size>.001;p.pen.scale.setScalar(size);
   p.pen.position.copy(right).lerp(tip,size);p.pen.quaternion.setFromUnitVectors(Y,axis)
  }
 }else{
  const d=p.dial;
  d.visible=lifted;d.scale.setScalar(1);
  d.position.set(-.095,.377+.012*breath-raise,.516-.116*(1-ready));
  d.rotation.set(-.19+.052*breath,.06*sweep,.041*breath,'YXZ');
  p.cap.rotation.x=2.24*sm(.55,1,w);
  // Project geographic north into the inclined dial plane, including the
  // hero and torso rotations. A brief overshoot settles after opening.
  const q=d.getWorldQuaternion(new T.Quaternion());
  const ax=V(1,0,0).applyQuaternion(q),az=V(0,0,1).applyQuaternion(q);
  p.needle.rotation.y=Math.atan2(az.x,-ax.x)+.26*sin(15*t)*Math.exp(-8*t);
  d.updateMatrix();
  right=V(-.169,-.133,-.064).applyMatrix4(d.matrix);
  left=V(.309,.013,-.059).applyMatrix4(d.matrix)
 }
 for(const a of arms)reachArm351(a,a.side<0?right:left,grip,shade&&a.side<0)
}

// A north-up field sheet. Drawing uses a private seed so opening the map
// never changes a loot roll or a patrol. Only the unmarked paper is cached.
const atlas33=(()=>{
 let north=false;
 const offset=()=>north?1372:683;
 const N=1024,X=x=>601+x*5.68,Y=z=>offset()+z*5.68,ink='#664527',cream='#fff2c9',red='#b02e24',blue='#1c6464';
 const symbols={
  water:['水源','#21789d','M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2ZM8 15q0 3 3 3'],
  food:['食物','#97501c','M3 13Q4 5 15 4C23 3 23 12 18 17Q12 22 5 20Q1 19 3 13ZM8 8l3 4m2-7 3 4'],
  house:['住处','#924627','M2 11l10-8 10 8m-17-2v12h14V9m-9 12v-7h4v7'],
  camp:['营火','#c44f18','M9 17Q2 14 8 6l2 4q3-4 1-8 5 2 5 8l2-2q4 8-4 9 2-2-2-5-3 3-1 5ZM5 19l14 3M5 22l14-3'],
  danger:['危险','#ab281f','M12 3 2 21h20ZM12 10v4m0 3v.1'],
  patrol:['巡逻','#773331','M3 7Q5 0 10 4l-1 8-5-1ZM4 14l5 1v2q-3 3-5-1ZM14 11Q15 4 20 8l-1 8-5-1ZM14 18l5 1v2q-4 3-5-1Z'],
  look:['瞭望','#476736','M1.5 12Q12-3 22.5 12 12 27 1.5 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  flag:['自定','#643d5b','M12 2v6m-1 8v6M2 12h6m8 0h6M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM12 12h.1']
 };
 const layers=[];
 let g,seed,tool='',selected=null,selection='',sheet,notice='',bound=false;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const wig=n=>(rand()*2-1)*n;
 function paint(fill,stroke,width){
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 function oval(x,y,r,s,c,b,w=1,a=0){
  g.beginPath();g.ellipse(x,y,r,s,a,0,TAU);paint(c,b,w)
 }
 function poly(p,c,b,w=1){
  g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  if(c)g.closePath();
  paint(c,b,w)
 }
 const line=(p,c=ink,w=2)=>poly(p,null,c,w);
 function local(x,y,k,angle,fn){
  g.save();g.translate(x,y);g.scale(k,k);g.rotate(angle);fn();g.restore()
 }
 function text(str,x,y,size,c=ink,rim=cream,width=5){
  g.font='bold '+size+'px STKaiti,KaiTi,"Noto Serif CJK SC",serif';
  g.textAlign='center';g.textBaseline='middle';
  if(rim){g.strokeStyle=rim;g.lineWidth=width;g.strokeText(str,x,y)}
  g.fillStyle=c;g.fillText(str,x,y)
 }
 function setup(ctx){
  g=ctx;g.setTransform(1.5,0,0,1.5,0,0);g.lineCap='round';g.lineJoin='round'
 }
 function wash(x,y,rx,ry,c,n=16){
  const phase=wig(3),p=[];
  for(let i=0;i<n;i++){
   const a=i*TAU/n,r=1+wig(.087)+.047*sin(5*a+phase);
   p.push(x+rx*cos(a)*r,y+ry*sin(a)*r)
  }
  poly(p,c)
 }
 function paper(){
  g.fillStyle='#f5e3b7';g.fillRect(0,0,N,N);
  for(let j=0;j<155;j++)wash(rand()*N,rand()*N,15+rand()*144,18+rand()*84,j%3?'#fffbe21a':'#c2903b0a');
  for(let i=0;i<4;i++)local(512,512,1,i*PI/2,()=>{
   for(let j=0;j<3;j++){
    const p=[-512,-512,512,-512];
    for(let k=512;k>=-512;k-=4)p.push(k,-500+wig(10)+j*5);
    poly(p,'#ad6f3116')
   }
  });
  for(let i=0;i<6;i++)local(i===0||i===3?845:132+i*119,i<3?974:27,1,0,()=>{
   for(let k=0;k<17;k++)wash(wig(44),wig(28),2+rand()*6,rand()*8,'#a0673422')
  })
 }
 function texture(){
  // Cross-folds, a faint printed border, paper fibres and pinpricks.
  for(let i=0;i<2;i++)local(512,512,1,i*PI/2,()=>{
   for(const x of i?[0]:[-170,170]){
    const crease=g.createLinearGradient(x-15,0,x+20,0);
    if(!crease)continue;
    for(const [t,c] of [[0,'#75482000'],[.39,'#75482017'],[.43,'#7548202d'],[.447,'#fffeea60'],[.51,'#fffde233'],[1,'#fffee700']])crease.addColorStop(t,c);
    g.fillStyle=crease;g.fillRect(x-15,-512,35,N)
   }
  });
  for(let k=0;k<5100;k++){
   const x=rand()*N,y=rand()*N;
   line([x,y,x+wig(3),y+wig(2)],k%3?'#5b401818':'#fffcdb70',.5+rand()*1.1)
  }
  for(const gap of [15,21]){
   g.strokeStyle='#754925a6';g.lineWidth=gap===15?2:.9;g.strokeRect(gap,gap,N-2*gap,N-2*gap)
  }
  for(let k=0;k<4;k++)local(512,512,1,k*PI/2,()=>{
   poly([-490,-495,-485,-490,-490,-485,-495,-490],ink);
   for(let i=0;i<15;i++)line([-449+64*i,-497,-449+64*i,-487],ink,1)
  })
 }
 function tree(x,y,k,evergreen){
  local(x,y,k,wig(.08),()=>{
   oval(3,0,13,4,'#7857192d');
   line([0,0,0,-16],'#70512e',2.6);
   if(evergreen){
    poly([0,-39,-8,-25,-5,-26,-11,-15,-7,-16,-15,-6,-4,-9,0,-6,13,-8,8,-14,12,-13,6,-25,8,-23],'#789666','#616137',1.45);
    poly([-1,-33,7,-21,4,-22,10,-14,6,-15,10,-9,1,-10],'#446d53a8');
    line([-8,-12,-3,-16,-7,-15,-3,-23],'#c8ce8a',1.9)
   }else{
    const p=[];
    for(let i=0;i<24;i++){
     const a=i*TAU/24,r=i%3===0?.85:1+wig(.045);
     p.push(15*r*cos(a),-23+18*r*sin(a))
    }
    poly(p,rand()<.5?'#a7b450':'#bed072','#6a6d34',1.3);
    wash(5,-18,9,11,'#637c4280',10);wash(-6,-30,5,6,'#fbeb8b9a',9);
    line([0,-4,1,-18,6,-24],'#564b2d',1.55);line([1,-14,-5,-19],'#584421',1.3)
   }
  })
 }
 function land(){
  for(const [x,z,w,d] of [[-28,-73,44,40],[20,-78,49,39],[-38,-33,54,17],[28,-24,41,26],[-16,15,49,37],[31,19,40,32]]){
   for(let j=0;j<4;j++)wash(X(x)+wig(13),Y(z)+wig(11),w*5.5,d*5.6,'#bcca6b1e',49)
  }
  // Ochre hatching represents wheat, not passability or loot.
  for(const [a,b,c,d] of plots){
   const x=X(a),y=Y(b),w=X(c)-x,h=Y(d)-y;
   poly([x,y,x+w-1,y+wig(4),x+w-2,y+h-3,x+2,y+h],'#e6b13d8f','#bd833faa',1.8);
   for(let i=5;i<w-4;i+=8)line([x+i,y+5+wig(2),x+i-4,y+h-5+wig(3)],i%5?'#ba792c6e':'#fff0a7',2.5);
   for(let j=0;j<w*h/350;j++)local(x+4+rand()*(w-7),y+9+rand()*(h-10),.77,wig(.27),()=>{
    line([-4,-8,0,-3,3,-7],'#9b652f9c',1.5);line([0,-11,0,0],'#956c33',1.5)
   })
  }
  for(const [x,z,r,n] of [[-47,-86,16,52],[-53,-62,8,13],[48,-64,11,25],[41,-35,10,12],[52,24,11,18],[-50,-26,11,19],[-49,26,13,22],[-13,34,7,11],[-13,-52,7,8],[33,-18,8,11]]){
   const group=[];
   for(let i=0;i<4;i++)wash(X(x)+wig(12),Y(z)+wig(4),r*6,r*5,'#789e531f');
   for(let i=0;i<n;i++){
    const a=rand()*TAU,d=r*Math.sqrt(rand());
    group.push([X(x+d*cos(a)),Y(z+d*sin(a))])
   }
   for(const [px,py] of group.sort((a,b)=>a[1]-b[1]))tree(px,py,.6+rand()*.53,z< -50||rand()<.3)
  }
  // A few pencilled contour rings around actual rises.
  for(const [x,z,r] of [[-23,-27,16],[52,21,18],[14,-89,20],[-50,-82,21],[-60,17,17],[-14,49,14]]){
   for(let k=0;k<4;k++){
    const p=[];
    for(let i=0;i<=64;i++){
     const a=i*TAU/64,d=r*5.4*(.51+k*.17+.058*sin(3*a)+.035*cos(5*a)+wig(.015));
     p.push(X(x)+d*cos(a),Y(z)+d*sin(a)*.69)
    }
    line(p,'#98733947',1.6)
   }
  }
  for(let i=0;i<145;i++){
   const px=250+rand()*670,py=67+rand()*858;
   line([px-5,py-4,px,py,px+1,py-6,px+2,py,px+6,py-4],'#7b80265e',1.55)
  }
  const road=[X(-13),N+24];
  for(const p of paths[0].pts)road.push(X(p.x)+wig(.65),Y(p.z));
  road.push(X(36),-24);
  for(const [c,w] of [['#a17238',23],['#e8be74',20],['#fff0be',16]])line(road,c,w);
  g.setLineDash([2,4,4,7]);line(road,'#9573419a',1.5);g.setLineDash([])
 }
 function northland(){
  // The second sheet overlaps the first around the church. Both use the
  // same metres per pixel, including pin input, route tracing and zoom.
  for(const [x,z,size] of [[-38,-199,29],[43,-189,21],[-30,-144,34],[39,-119,18],[0,-103,26]]){
   for(let k=0;k<4;k++){
    const edge=[];
    for(let j=0;j<=62;j++){
     const angle=TAU*j/62,r=size*5.68*(.52+.17*k+.07*sin(angle*4)+wig(.015));
     edge.push(X(x)+r*cos(angle),Y(z)+.9*r*sin(angle))
    }
    wash(X(x),Y(z),size*5.5,size*5.6,'#88a46315',37);
    line(edge,'#9572344e',1.65)
   }
  }
  for(const [x,z,n,d] of [[-46,-134,46,15],[-27,-153,23,14],[-38,-179,31,13],[-20,-206,28,15],[29,-204,23,14],[54,-147,35,13],[20,-115,11,12]]){
   const pts=[];
   for(let i=0;i<n;i++)pts.push([X(x+wig(d)),Y(z+wig(d))]);
   for(const [a,b] of pts.sort((a,b)=>a[1]-b[1]))tree(a,b,.52+rand()*.7,true)
  }
  const road=[[21,-95],[23,-99],[16,-107],[3,-116],[0,-127],[0,-137]].flatMap(([x,z])=>[X(x),Y(z)]);
  for(const [col,width] of [['#ab804c',20],['#f0d197',17],['#ffefbf',13]])line(road,col,width);
  g.setLineDash([2,5]);line(road,'#987041',1.6);g.setLineDash([]);
  text('北 方 山 岭',X(-11),Y(-217),27,'#5e6b40');
  text('松 林',X(-46),Y(-169),22,'#596b46');
  local(X(53),Y(-117),.72,-.12,()=>{
   for(let i=0;i<3;i++)poly([-31+i*29,0,i*29,-60+wig(14),33+i*29,0],'#c3b885','#705333',3)
  })
 }
 function intelRoutes(){
  const q=reportedSites35();
  const pick=id=>q.find(p=>p.report===id);
  if(north&&q.some(p=>p.z< -110)){
   const y=Y(-150);
   g.setLineDash([15,9]);line([X(-62),y,X(62),y],red,3);g.setLineDash([]);
   for(let x=-60;x<62;x+=8){
    line([X(x)-6,y-6,X(x)+6,y+6],red,2);
    line([X(x)-6,y+6,X(x)+6,y-6],red,2)
   }
   text('封 锁 线',X(-14),y-24,19,red)
  }
  function path(id,lead,beyond){
   const p=pick(id);if(!p)return;
   const pts=lead.concat([[p.x,p.z]],p.rumour?[]:beyond).flatMap(([x,z])=>[X(x),Y(z)]);
   line(pts,'#fff4d580',9);
   g.setLineDash(p.rumour?[7,10]:[]);
   line(pts,p.rumour?'#37687ca8':'#266693',p.rumour?4:5);g.setLineDash([])
  }
  if(north){
   path('west',[[-15,-108],[-32,-117],[-42,-131]], [[-38,-150],[-43,-159],[-39,-169]]);
   path('road',[[0,-127]], [[0,-169]]);
   path('drain',[[37,-120]],[[37,-169]]);
   path('flag',[[0,-177]],[])
  }else path('westBridge',[[-24,-29],[-28,-35]],[[-29,-56],[-31,-62]]);
 }
 function stream(memory){
  const course=[];
  for(let i=-112;i<86;i+=.7)course.push(X(i),Y(river(i))+wig(.85));
  for(const [c,w] of [['#b18b4d40',64],['#f7edc6',56],['#5a8371',47],['#afd6bd',43],['#62b0bc',36],['#57a0ad',20]]){
   line(course,memory?'#77796c2a':c,w)
  }
  if(memory)return;
  for(let i=0;i<105;i++){
   const x=-111+rand()*196,y=Y(river(x))+wig(15);
   line([X(x)-8,y+1,X(x),y,X(x)+rand()*20,y+wig(2)],i%2?'#fffcd0ae':'#207585a6',1+rand()*1.3)
  }
  for(let i=0;i<40;i++){
   const x=-107+rand()*190,z=river(x)+(i%2?1:-1)*(4+rand());
   oval(X(x),Y(z),3+rand()*3,2.3,'#deca96','#917443',1)
  }
  local(148,Y(river(-80)),1,-.045,()=>text('双 溪 河',0,1,22,'#275762','#e9f1c8',4))
 }
 function compass(){
  local(136,138,1,0,()=>{
   oval(0,0,71,71,'#fff1c385',ink,2);oval(0,0,61,61,null,ink,1.2);
   for(let j=0;j<48;j++)local(0,0,1,TAU*j/48,()=>line([0,-71,0,j%3?-66:-61],ink,j%3?1.1:1.7));
   for(let j=1;j<=8;j++)local(0,0,1,PI*j/4,()=>{
    const d=j%2?53:84;
    poly([-12,0,0,-d,12,0],j===8?'#e8834b':'#fff7cf',ink,1.8);
    poly([0,0,0,-d,12,0],j===8?red:ink)
   });
   oval(0,0,10,10,'#ffcb62',ink,2);oval(0,0,4,4,ink);
   text('北',0,-98,25,red);text('S',0,99,20);text('W',-96,1,20);text('E',96,1,20)
  })
 }
 function title(memory){
  local(150,884,1,-.057,()=>{
   line([-96,-33,-30,-32,-24,-27,22,-27,29,-32,96,-33],ink,2);
   for(const i of [-1,0,1])poly([i*12,-33,i*12+4,-37,i*12,-41,i*12-4,-37],ink);
   text(memory?'记 忆 草 图':north?'北 坡 小 径':'双 溪 河 谷',0,3,32);
   line([-97,30,0,33,97,30],ink,2);line([-71,36,0,38,71,36],ink,1);
   text('CARNET  DE  ROUTE',0,58,16,'#82572d',null)
  });
  if(memory)return;
  const x=847,y=973;
  for(let i=0;i<4;i++)poly([x+i*28,y,x+(i+1)*28,y,x+(i+1)*28,y+7,x+i*28,y+7],i%2?cream:ink,ink,1.6);
  text('0',x,y-13,19);text('20 m',x+112,y-13,18)
 }
 function underlay(memory){
  const c=document.createElement('canvas');c.width=c.height=1536;setup(c.getContext('2d'));
  seed=north?1795:3751;paper();
  if(north){if(!memory)northland()}
  else{if(!memory)land();stream(memory)}
  compass();title(memory);texture();return c
 }
 function block(x,y,w,h,c,b=ink,l=2){
  poly([x,y,x+w,y-1,x+w-1,y+h,x+1,y+h],c,b,l)
 }
 function mill(){
  oval(5,0,38,7,'#67452b45');
  poly([-25,0,-15,-48,14,-50,26,-1],cream,ink,3);
  poly([10,-43,14,-48,25,-3,9,-2],'#d7a058');
  poly([-23,-44,-20,-52,-6,-62,6,-62,18,-52,23,-45],'#c35b33',ink,3);
  oval(1,-8,7,10,'#965123',ink,2);block(-6,-10,14,9,'#975323');
  line([13,-11,22,-12],'#996136');line([-22,-8,-14,-7],'#996136');
  local(0,-45,1,.595,()=>{
   for(let i=0;i<4;i++)local(0,0,1,i*PI/2,()=>{
    line([0,-1,0,-50],ink,3.7);
    poly([0,-8,0,-50,14,-48,10,-8],'#fff4cc',ink,2.5);
    for(let y=-15;y> -49;y-=9)line([1,y,10,y+1],'#bd8948',1.6)
   });
   oval(0,0,7,7,'#cd632b',ink,2.8);oval(0,0,2,2,ink)
  })
 }
 function church(){
  oval(7,0,50,9,'#544a313f');
  block(-18,-40,56,42,'#ffdf9e',ink,2.6);
  poly([-20,-39,-5,-61,25,-61,43,-37],'#bc593e',ink,2.6);
  for(let i=0;i<3;i++)line([-1+12*i,-56,8+12*i,-43],'#943c29',2);
  for(let x=14;x<40;x+=13)block(x,-29,6,16,'#586f71');
  block(-32,-68,36,71,'#fff5d2',ink,3);block(-2,-66,9,69,'#dcb377');
  poly([-38,-65,-14,-105,11,-66],'#496e7b',ink,3);
  poly([-34,-67,-14,-102,-13,-67],'#88a6a3');
  line([-14,-98,-14,-119],'#694720',3);line([-21,-113,-7,-113],ink,3);
  oval(-14,-45,12,12,'#ffde8a',ink,2);line([-14,-53,-14,-44,-9,-42],ink,2);
  oval(-15,-14,9,11,'#9b5931',ink,2);block(-24,-15,19,16,'#a75f38');line([-15,0,-15,-20])
 }
 function bridge(){
  block(-19,-39,39,77,'#d9994e',ink,3);
  for(let i=-32;i<37;i+=8)line([-17,i,18,i-1],'#865031',1.9);
  for(let x of [-20,20]){
   line([x,-40,x,39],ink,6);line([x-1,-40,x-1,37],'#f0bd72',2);
   for(let i=-36;i<=37;i+=24)oval(x,i,4,4,'#fbdf9a',ink,2.6)
  }
 }
 function house(barn){
  oval(0,0,34,6,'#69461d40');
  block(-26,-26,52,29,barn?'#bd643c':cream,ink,3);
  block(0,-27,26,30,barn?'#9e4d3b':'#deab6b',ink,2);
  block(12,-48,7,20,'#a35c3e');
  poly([-33,-23,-13,-46,13,-46,32,-24,4,-24,-13,-43,-27,-24],'#c25636',ink,2.8);
  poly([-25,-21,-13,-40,0,-22],barn?'#bc6c3a':cream);
  block(-19,-16,13,18,'#79432c');
  if(barn){line([-17,-15,-9,-1],cream);line([-9,-15,-16,0],cream)}
  else block(8,-17,10,11,'#537e7e')
 }
 function well(){
  oval(0,-2,23,7,'#d7b682',ink,2);block(-22,-16,45,14,'#e4d6ac');
  oval(0,-16,22,8,'#f5dea6',ink,2);oval(0,-16,14,5,'#53a6bd',ink,2);
  for(const x of [-14,14])line([x,-14,x,-42],ink,4);
  line([-14,-29,14,-29]);line([-2,-29,-2,-16]);
  poly([-27,-35,-10,-50,9,-50,26,-35],'#b65430',ink,3)
 }
 function chest(){
  block(-23,-29,46,32,'#dfa637',ink,3);
  block(-23,-29,46,11,'#f4c053',ink,3);
  for(const a of [-15,15])line([a,-27,a,0],ink,4);
  block(-4,-21,9,10,cream)
 }
 function pointIcon(p){
  if(p.rumour){
   ring(0,-13,29,'#755838','#fae5b4cb');text('?',0,-12,46,'#775439',cream,4)
  }else if(p.kind==='pennant'){
   line([0,0,0,-61],ink,5);
   poly([0,-60,48,-46,0,-26],'#377495',ink,3);
   poly([1,-51,41,-45,1,-36],'#fef1c9');oval(0,-62,5,5,'#f1bd56',ink,2)
  }else if(p.kind==='forest'){
   tree(-13,2,1.3,true);tree(13,1,1.1,true);
   line([-7,6,4,-9,0,-16,3,-23],cream,5)
  }else if(p.kind==='checkpoint'){
   block(-26,-40,52,41,'#9d4434',ink,3);
   line([-12,-31,11,-8],cream,7);line([11,-31,-12,-8],cream,7)
  }else if(p.kind==='culvert'){
   block(-31,-30,62,32,'#c7a580',ink,3);oval(0,-7,18,17,'#594937');
   poly([-15,-8,15,-8,25,8,-27,8],'#7dabb4',ink,2);line([-10,-1,6,-1],cream,3)
  }else if(p.kind==='house'||p.kind==='barn')house(p.kind==='barn');
  else if(p.kind==='well')well();
  else if(p.kind==='bridge')bridge();
  else if(p.kind==='mill')mill();
  else if(p.kind==='church')church();
  else if(p.kind==='cache'||p.kind==='box')chest();
  else if(p.kind==='wood'){tree(-7,4,.98,true);tree(8,4,1.25,true)}
  else if(p.kind==='fruit'){
   tree(0,4,1.36,false);
   for(const [x,y] of [[-12,-22],[6,-34],[12,-17]])oval(x,y,5,5,'#dd4d31',ink,1.5)
  }else if(p.kind==='camp'){
   poly([-14,-2,-21,-16,-14,-35,-6,-21,-1,-46,14,-26,21,-14,14,-2],'#f07526',ink,2.7);
   poly([-7,-2,-9,-14,-4,-8,2,-25,10,-5],'#ffef84');
   line([-20,3,19,-4],ink,5);line([18,3,-19,-4],ink,5)
  }else symbol('danger',0,-8,.94);
 }
 function symbol(key,x,y,k){
  const [label,c,path]=symbols[key]||symbols.flag;
  local(x,y,k,0,()=>{
   oval(1,2,22,22,'#75472c61');oval(0,0,21.5,21.5,'#fff6d3',c,3.6);
   if(typeof Path2D==='undefined'){text(label[0],0,1,20,c,null);return}
   g.scale(1.37,1.37);g.translate(-12,-12);g.lineWidth=2.2;g.strokeStyle=c;g.stroke(new Path2D(path))
  })
 }
 function flag(x,y){
  local(x,y,1,0,()=>{
   line([0,1,0,-53],cream,9);line([0,0,0,-53],ink,4);
   poly([0,-52,43,-39,0,-23],red,cream,4);
   poly([0,-52,43,-39,0,-23],null,ink,2);oval(0,-53,4,4,'#e4a334',ink,2)
  })
 }
 function ring(x,y,r,c,fill){
  g.setLineDash([9,6]);oval(x,y,r,r,fill,c,3);g.setLineDash([])
 }
 function route(r,live){
  if(!r.points.length)return;
  const [u,v]=r.points[0],a=r.points[r.points.length-1];
  const points=r.points.flatMap(([x,z])=>[X(x),Y(z)]);
  const c=live?'#a45127':blue;
  if(r===selected)line(points,'#f1a12299',20);
  line(points,'#fff9e3ce',10);
  g.setLineDash(live?[4,9]:[10,9]);line(points,c,5);g.setLineDash([]);
  oval(X(u),Y(v),7,7,cream,c,4);
  oval(X(a[0]),Y(a[1]),7,7,c,cream,2)
 }
 const me=()=>indoors()?life.home:player;
 const exact=s=>s.nav>=1||s.compass||s.cart>=2;
 // A well, a wood pile and a berry bush can be less than 3 m apart.
 // Keep their true anchor dots; offset crowded illustrations with leader lines.
 const callouts=[];
 function records(m){
  callouts.length=0;
  const boxes=[[X(-22),Y(7),61,15],...m.pins.map(p=>[X(p.x),Y(p.z),21,21])];
  const blocked=(a,b,w,h)=>a<w+25||b<h+25||a>N-w-25||b>N-h-25||
   boxes.some(([x,y,u,v])=>Math.abs(a-x)<u+w&&Math.abs(b-y)<v+h);
  const signs=landmarks().filter(p=>!m.points.some(q=>q.kind===p.kind&&Math.abs(q.x-p.x)<10));
  // A shelter visited on foot goes on the current sheet. It does not
  // count as a measured drawing or grant any cartography progress.
  const homes=[];
  for(const [i,time] of Object.entries(m.shelters||{})){
   if(!farmSites[i]||m.points.some(p=>p.id==='home'+i))continue;
   const {x,z}=farmSites[i];
   homes.push({id:'home'+i,kind:'house',x,z,time,label:houseNames[i],shelter:true})
  }
  const clues=reportedSites35().filter(p=>!m.points.some(q=>q.id===p.id));
  const all=signs.concat(m.points,homes,clues).filter(p=>Y(p.z)>25&&Y(p.z)<N-22);
  const fixed=p=>!p.rumour&&['church','mill','bridge'].includes(p.kind);
  all.sort((p,q)=>Number(fixed(q))-Number(fixed(p)));
  for(const p of all){
   const x=X(p.x),y=Y(p.z),large=fixed(p),bridge=p.kind==='bridge';
   const height=bridge?0:large?46:16;
   let a=x,b=y-height;
   if(!large&&blocked(a,b,23,23)){
    outer:for(const radius of [38,53,72,94])for(const angle of [0,4,2,6,1,7,3,5]){
     const u=x+radius*cos(angle*PI/4),v=y-height+radius*sin(angle*PI/4);
     if(blocked(u,v,23,23))continue;
     a=u;b=v;break outer
    }
    line([x,y,a,b],cream,4);line([x,y,a,b],ink,2);oval(x,y,4,4,ink,cream,1)
   }
   boxes.push([a,b,bridge?24:large?45:23,large?45:23]);
   callouts.push({p,a,b,h:height,bridge,large,rough:signs.includes(p)})
  }
  text('风 车 麦 田',X(-22),Y(7),23,'#7e5624','#ffe491');
  for(const e of callouts){
   const {p,a,b,h,bridge,large,rough}=e;
   if(same(p,selected))ring(a,b,large?45:31,'#9a4d1e','#ffd358ba');
   g.globalAlpha=p.kind==='post'&&life.time-p.time>5?.45:rough?.84:1;
   local(a,b+h,large?1:.81,0,()=>pointIcon(p));g.globalAlpha=1;
   if(!large&&!p.report&&m.points.length+homes.length>4&&p!==selected)continue;
   const size=large?25:22,w=p.label.length*size/2+4;
   const side=p.x<0?-1:1;
   for(const [tx,ty] of [[a+(bridge?side*(w+25):0),b+(bridge?0:h+22)],[a+side*(w+26),b],[a-side*(w+26),b],[a,b-(large?69:40)]]){
    if(blocked(tx,ty,w,14))continue;
    boxes.push([tx,ty,w,14]);text(p.label,tx,ty,size);e.caption=[tx,ty,w];break
   }
  }
 }
 function chart(s){
  const m=s.map,here=me(),x=X(here.x),y=Y(here.z);
  const cache=life.field31?.cache;
  const bg=layers[2*Number(north)+Number(!m)]??=underlay(!m);
  seed=1861;setup($('#map').getContext('2d'));
  g.scale(zoom,zoom);g.translate(-left,-top);g.drawImage(bg,0,0,N,N);
  const canLocate=exact(s);
  if(!canLocate){
   const u=X(Math.round(here.x/10)*10),v=Y(Math.round(here.z/10)*10);
   ring(u,v,52,'#b43423','#e4543035')
  }
  if(m){
   intelRoutes();
   for(const p of m.captures||[]){
    const a=X(p.x),b=Y(p.z);
    for(const d of [-1,1])oval(a+9*d,b-6*d,11,6,null,'#703520',4,-.6);
    line([a-3,b-12,a+3,b-2,a-1,b+4,a+4,b+13],cream,6)
   }
   for(const p of m.points)if(p.kind==='post'&&s.cart>=3&&life.time-p.time<=5)ring(X(p.x),Y(p.z),18*5.68,'#b73926b0','#b7392623');
   for(const r of m.routes)route(r,false);
   if(m.recording)route(m.recording,true);
   records(m);
   for(const p of m.pins){
    if(same(p,selected))ring(X(p.x),Y(p.z),30,'#b14b29','#ffd264b3');
    symbol(p.kind,X(p.x),Y(p.z),1)
   }
  }
  if(cache){
   const a=X(cache.x),b=Y(cache.z);
   ring(a,b,47,'#b37415','#ffd66664');local(a,b,1,0,chest);text('遗失装备',a,b+23,24)
  }
  if(canLocate){
   local(x,y,1,-here.heading,()=>{
    oval(0,0,25,25,'#fcf4cd99');
    const arrow=[0,24,-17,-19,0,-11,17,-19];
    poly(arrow,'#c54429',cream,8);poly(arrow,'#d94728','#861f17',2.2);
    poly([0,18,-11,-13,0,-7],'#fe8d56')
   })
  }
  if(m?.goal)flag(X(m.goal.x),Y(m.goal.z))
 }
 let zoom=1,left=0,top=0,pan=null,suppress=false;
 function panTo(x,y){
  left=clamp(x,0,N-N/zoom);top=clamp(y,0,N-N/zoom)
 }
 function bindZoom(){
  const map=$('#map'),btn=$('#magnify33');
  btn.onclick=()=>{
   zoom=zoom===1?2:1;
   const target=selected?.x!=null?selected:me();
   panTo(X(target.x)-N/(2*zoom),Y(target.z)-N/(2*zoom));
   draw()
  };
  map.onpointerdown=e=>{
   suppress=false;
   if(zoom===1||e.button!==0||pan)return;
   pan={id:e.pointerId,x:e.clientX,y:e.clientY,left,top};
   map.setPointerCapture(e.pointerId)
  };
  map.onpointermove=e=>{
   if(pan?.id!==e.pointerId)return;
   const dx=e.clientX-pan.x,dy=e.clientY-pan.y,k=N/map.getBoundingClientRect().width/zoom;
   if(!suppress&&Math.hypot(dx,dy)<5)return;
   suppress=true;panTo(pan.left-k*dx,pan.top-k*dy);chart(skills33())
  };
  map.onlostpointercapture=map.onpointerup=map.onpointercancel=e=>{if(pan?.id===e.pointerId)pan=null}
 }
 function reset(){
  north=(me()?.z??0)< -104;zoom=1;left=top=0;pan=null;suppress=false;
  selected=sheet=null;callouts.length=0;tool=selection=notice=''
 }
 const same=(p,q)=>p&&q&&p.x===q.x&&p.z===q.z&&p.label===q.label;
 const markerTime=p=>'第 '+(Math.floor(p.time/24)+1)+' 天 '+timeStr(p.time);
 const stamps=[];
 function bind(){
  if(bound)return;
  bound=true;bindZoom();
  $('#turn35').onclick=()=>{
   const to=!north;reset();north=to;sheet=skills33().map;draw()
  };
  for(const [key,[label,tint,d]] of Object.entries(symbols)){
   const b=document.createElement('button');
   b.setAttribute('aria-label','标记'+label);b.dataset.ink=key;
   b.style.setProperty('--ink',tint);
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'+label;
   b.onclick=()=>{
    selected=null;notice=selection='';tool=tool===key?'':key;draw()
   };
   stamps.push(b);$('#stamps33').append(b)
  }
  $('#map').onclick=onMap;
  $('#removePin33').onclick=()=>{
   const m=skills33().map,i=m?.pins.indexOf(selected);
   if(!m||i<0)return;
   if(same(selected,m.goal))setGoal33(null);
   m.pins.splice(i,1);selected=null;selection='';notice='已擦去手绘标记。';remember();draw()
  };
  $('#setPin33').onclick=()=>{
   const m=skills33().map;if(!m)return;
   const clear=!selected||same(selected,m.goal);
   setGoal33(clear?null:selected);
   selected=null;selection=tool='';notice=clear?'已收起目的地旗帜。':'';
   pencil33();remember();draw()
  }
 }
 const landmarks=()=>[
  {x:-23,z:-29,kind:'mill',label:'风车岭'},
  {x:10,z:-88,kind:'church',label:'白石教堂'},
  {x:7,z:river(7),kind:'bridge',label:'双溪大桥'}
 ];
 function onMap(e){
  if(suppress){suppress=false;return}
  const m=skills33().map;
  if(!m)return;
  const b=$('#map').getBoundingClientRect();
  const a=left+(e.clientX-b.x)*N/b.width/zoom,v=top+(e.clientY-b.y)*N/b.height/zoom;
  if(!Number.isFinite(a+v))return;
  const x=Math.round((a-601)/5.68*10)/10,z=Math.round((v-offset())/5.68*10)/10;
  const inside=x>=-93&&x<=62&&z>=-225&&z<=43&&(x>=-62||z>=-39&&z<=16);
  notice=selection='';selected=null;
  if(tool){
   if(!inside){notice='这处在行军范围外，请换个位置。';draw();return}
   if(m.pins.length>=32){tool='';notice='地图已满，点选旧标记可擦去。';draw();return}
   const p={x,z,time:life.time,kind:tool,label:symbols[tool][0]};
   m.pins.push(p);selection='mark';selected=p;tool='';
   pencil33();remember();draw();return
  }
  // Prioritise nearby pins over a trail beneath them. Tapping on the
  // drawn building as well as on its ground position selects the record.
  let best=Math.max(25,16*N/b.width/zoom);
  function hit(p,type,delta){
   if(delta>=best)return;
   best=delta;selected=p;selection=type
  }
  const d=(p,h=0)=>Math.hypot(a-X(p.x),v-Y(p.z)+h);
  for(const p of m.pins)hit(p,'mark',d(p)*.74);
  for(const {p,a:u,b:t,caption,rough,h} of callouts){
   const type=rough?'landmark':'point';
   hit(p,type,Math.min(d(p),Math.hypot(a-u,v-t),Math.hypot(a-u,v-t+h*.7)));
   if(caption&&Math.abs(a-caption[0])<caption[2])hit(p,type,Math.abs(v-caption[1])+6)
  }
  if(!selected)for(const r of m.routes){
   for(const [x,z] of r.points)hit(r,'route',Math.hypot(a-X(x),v-Y(z)))
  }
  draw()
 }
 function distanceNote(metres){
  const q=body.amount,pace=1.36*1.27*(1-.222*q)*(1+.072*q);
  const hours=metres/pace*rate/36;
  return '步行约 '+Math.ceil(hours*60)+' 分钟，水分 −'+Math.ceil(hours*3.95*1.16)+'，精力 −'+Math.ceil(hours*5)+'。'
 }
 function notes(s){
  const m=s.map,p=selected,goal=m?.goal;
  let title='',note='',prompt=$('#setPin33');
  prompt.hidden=true;
  $('#removePin33').hidden=selection!=='mark';
  if(!m){
   title='行囊里的地图被收走了';
   note=(life.field31?.cache?'金圈是遗失装备的大致位置。':'')+'可回营取回原图，或到农舍领纸重绘。'
  }else if(tool){
   title='落笔 · '+symbols[tool][0];
   note='点地图放置标记。再点一次工具即可收笔。'
  }else if(selection==='route'){
   title=p.label;note=markerTime(p)+' 绘制';
   const metres=trailLength33(p.points);
   if(s.cart>=2)note+=' · '+Math.round(metres)+' 米';
   if(s.cart>=3)note+='。'+distanceNote(metres)
  }else if(p){
   title=(selection==='mark'?'手绘 · ':'')+p.label;
   note=selection==='landmark'?'出发前得到的草图。到附近观察后可以实地测绘。':markerTime(p)+(p.shelter?' 到访':' 记录');
   const intel=p.note35||scoutKey35(p)||scoutKey35({id:p.kind==='bridge'?'main':p.kind});
   if(intel&&known35(intel))note=(p.rumour?'听闻 · 大致位置。':'已确认。')+intelText35(intel);
   if(p.kind==='post'&&life.time-p.time>5)note+=' · 情报过时，请重新侦察。';
   else if(p.kind==='post')note+=s.cart>=3?'。红圈估计巡逻范围，敌人可能已离开。':'。敌人可能已离开。';
   else if(s.cart>=2&&!p.rumour)note+=' · 直线约 '+Math.round(Math.hypot(p.x-me().x,p.z-me().z))+' 米';
   note+=homeNote34(p);
   prompt.hidden=false;prompt.textContent=same(p,goal)?'取消目的地':'设为目的地'
  }else if(goal){
   title='目的地 · '+goal.label;
   note='红旗处是你选定的地点。点别处的图记可更换目的地。';
   prompt.hidden=false;prompt.textContent='取消目的地'
  }else{
   title=Y(me().z)<0||Y(me().z)>N?'你在另一张图上':exact(s)?'红箭头标出所在位置和朝向':'你在红色虚线圈附近';
   note=zoom>1?'拖动查看各处，点图记可指定目的地。':'虚线问号是传闻，按 Q 观察核实，E 速写。点图记设为目的地。'
  }
  $('#place33').textContent=title;
  $('#note33').textContent=notice||note
 }
 function draw(){
  bind();
  const s=skills33(),m=s.map,locked=!!life.field31?.captive;
  if(sheet!==m){reset();sheet=m;$('#guidebook .margin33').scrollTop=0}
  $('#atlasTitle33').textContent=m?(north?'北坡地图':'行军地图'):'记忆草图';
  $('#turn35').textContent=north?'河谷 ↓':'北坡 ↑';
  $('#turn35').title=north?'翻到河谷':'翻到北坡';
  $('#surveyCount33').textContent=m?ranks33[s.cart]+' · 实绘 '+m.points.length+' 处 · 路线 '+m.routes.length+' 段':'西谷仓 · 遗失装备';
  $('#here33').textContent=exact(s)?'位置':'约略位置';
  $('#here33').classList.toggle('exact33',exact(s));
  $('#mapKey33').hidden=!m;
  $('#pinCount33').textContent=(m?.pins.length||0)+' / 32';
  for(const b of stamps)b.setAttribute('aria-pressed',String(tool===b.dataset.ink));
  $('#map').classList.toggle('stamp33',!!tool);
  $('#map').classList.toggle('zoom33',zoom>1);
  const zoomText=zoom===1?'放大地图':'缩回全图';
  $('#magnify33').setAttribute('aria-label',zoomText);$('#magnify33').title=zoomText;
  $('#plus33').style.display=zoom===1?'':'none';
  const r=m?.recording,rec=$('#recordRoute33'),paper=$('#pickPaper33');
  $('#abandon33').hidden=!r;
  rec.hidden=!m;paper.hidden=!!m;
  rec.disabled=!m||s.cart<1||indoors()||locked;
  rec.textContent=r?'收笔 · 整理路线':'开始记录路线';
  rec.setAttribute('aria-pressed',String(!!r));
  paper.textContent=indoors()?'领取绘图纸':'进入农舍领取绘图纸';paper.disabled=!indoors()||locked;
  const tip=$('#routeTip33');
  tip.hidden=!m;
  tip.textContent=!s.cart?'记录 3 类地标后可绘制路线，已记录 '+s.kinds.length+' 类。':indoors()||locked?'回到野外才能记录路线。':
   r?'已走 '+Math.floor(trailLength33(indoors()?r.points:[...r.points,[player.x,player.z]]))+' 米，走满 11 米并离起点 9 米可收笔。':'按下后记录脚步，再打开地图收笔。';
  $('#restart').disabled=locked;
  notes(s);chart(s)
 }
 function locate(id){
  const m=skills33().map;
  const spot=reportedSites35().find(p=>p.report===id)||m?.points.find(p=>p.id===id);
  north=(spot?.z??0)< -104;
  zoom=1;left=top=0;selected=null;tool=selection=notice='';
  draw();
  if(!m)return;
  const e=callouts.find(({p})=>spot?p.id===spot.id:id==='mill'?p.kind==='mill':id==='mainBridge'&&p.kind==='bridge'&&p.x===7);
  if(!e)return;
  selected=e.p;selection=e.rough?'landmark':'point';draw()
 }
 return {draw,reset,locate}
})();
function drawMap(){atlas33.draw()}
function resetAtlas33(){atlas33.reset()}

// Observation never opens a pause menu. The previous carry state is restored
// on every exit, including capture, loss of focus, writing and room changes.
let survey33=null,book33=false,holdQ33=0;
function endSurvey33(){
 const v=survey33;if(!v)return;
 survey33=null;holdQ33=0;
 if(v.life===life){
  params.carry=v.carry&&canArm32();
  rig.wanted=v.zoom;rig.targetPitch=clamp(rig.targetPitch,-.18,1.02);
  updateToggles()
 }
 document.body.classList.remove('survey33');$('#lens33').hidden=true;
 $('#observe33').setAttribute('aria-pressed','false')
}
const compassWord33=angle=>['北','东北','东','东南','南','西南','西','西北'][(Math.round(angle*4/PI)%8+8)%8];
const azimuth33=p=>Math.atan2(p.x-player.x,player.z-p.z);
const atNight33=()=>hourOfDay()>=20||hourOfDay()<4.5;
function toggleSurvey33(){
 if(survey33){endSurvey33();return}
 if(!readied||combat.range||isDead32()||locked()||indoors()||life.field31?.captive)return;
 awake();still();routePlan=null;
 survey33={life,carry:params.carry,zoom:rig.wanted,id:'',elapsed:0,quiz:null,needle:false,target:null,hold:0};
 // Keep the ear tips below the observation bracket at the standard pitch.
 params.carry=false;rig.wanted=.918;rig.targetPitch=clamp(rig.targetPitch,-.15,.26);
 document.body.classList.remove('clean');document.body.classList.add('survey33');updateToggles();
 $('#observe33').setAttribute('aria-pressed','true');
 $('#lens33').hidden=false;$('#message').hidden=true;
 view33(0)
}
function sightSites33(){
 const kinds={door:'house',well:'well',camp:'camp',apple:'fruit',berry:'fruit',crate:'box',wood:'wood'};
 const list=[];
 for(const o of outsideStops){
  const kind=kinds[o.kind];if(!kind)continue;
  const {x,z}=kind==='house'?farmSites[o.index]:{x:o.fx,z:o.fz};
  const size=kind==='house'?7:kind==='fruit'&&o.kind==='apple'?1:.8;
  const prop=props2.find(p=>p.s===o);
  list.push({id:o.id,label:o.label,kind,x,z,size,y:o.y+(kind==='camp'?.93:0),model:prop?.g})
 }
 for(const [id,kind,label,x,z,size,h] of [
  ['mill','mill','风车岭',-23,-29,3.45,8.3],['church','church','白石教堂',10,-88,9,14],
  ['main','bridge','双溪大桥',7,river(7),1,1.5],['west','bridge','西侧小桥',-29,river(-29),1,1.5],
  ['barn','barn','西谷仓',-78,-3,7,5]
 ])list.push({id,kind,label,x,z,size,y:floorAt(x,z)+h});
 return list.concat(scoutSites35())
}
let sites33;
function inSight33(p){
 const d=gapTo(p),eye=V(player.x,player.y+1.95-.42*motion.low,player.z);
 const goal=V(p.x,p.y,p.z);
 if(d>1){
  const t=Math.max(.02,1-(p.size||0)/d);
  goal.lerpVectors(eye,goal,t);
  if(segmentObstruction(eye,goal)<.999)return false;
  for(let i=2;i<d*t-1;i+=1.65){
   const x=mix(eye.x,p.x,i/d),z=mix(eye.z,p.z,i/d);
   if(floorAt(x,z)>mix(eye.y,p.y,i/d)+.2)return false
  }
 }
 return true
}
function targets33(){
 const s=skills33(),list=[],night=atNight33();
 sites33??=sightSites33();
 const all=sites33.concat(front31.ai.units.filter(e=>e.hp>0).map(e=>({...post33(e),y:e.y+1.8,size:.23})));
 for(const p of all){
  if(p.model&&!p.model.visible)continue;
  const d=gapTo(p),offset=Math.abs(vAngle(azimuth33(p)+rig.rot)),post=p.kind==='post';
  const landmark=['mill','church','barn','pennant'].includes(p.kind),place=landmark||p.kind==='house';
  const dist=(night?(landmark?32:post?22:18):landmark?90:post?48:place?45:35)*watchDistance34();
  if(d>dist||offset>(d<3.8?PI:d<8?.78:.33))continue;
  const pos=V(p.x,p.y,p.z).project(camera);
  if(d>=4&&(pos.z>1||pos.z< -1||Math.abs(pos.y)>.96||Math.abs(pos.x)>.98))continue;
  const seen=s.map?.points.some(q=>q.id===p.id);
  const can=post||d<=(s.cart>=2?dist:place?16:12);
  const score=offset*1.8+d*.019+(can?0:.42)+(post?.15:0)+(seen?.37:0)+(d<4?-.68:0);
  list.push({...p,d,pos,post,can,seen,landmark,score})
 }
 return list.sort((a,b)=>a.score-b.score).filter(inSight33)
}
function nextSite33(){
 const v=survey33;
 if(!v||v.quiz||v.needle||v.list.length<2)return;
 const i=v.list.findIndex(p=>p.id===v.id);
 v.choice=v.list[(i+1)%v.list.length].id;view33(0)
}
function blockedSky34(){const w=weather34();return w.cloud>.67||w.mist>.38}
function calibration33(v){
 if(blockedSky34()){
  const p=v.list?.find(p=>p.landmark||p.kind==='bridge'||p.kind==='house'&&life.visits[+p.id.slice(4)]);
  return p?{method:'地标',clue:p.label+'在你'+compassWord33(azimuth33(p))+'方，记住它的位置。'}:
    {method:'地标',ready:false,clue:'天光被遮住了，寻找桥、风车、教堂或去过的农舍。'}
 }
 if(atNight33()){
  const face=v.skyVisible&&Math.abs(vAngle(rig.rot))<.32;
  return {method:'星光',clue:'北极星在北方，是天边有四道光芒的亮星。',ready:face}
 }
 const p=v.list?.find(p=>p.landmark&&Math.abs(vAngle(azimuth33(p)+rig.rot))<.25);
 if(p)return {method:'地标',clue:p.label+'在你'+compassWord33(azimuth33(p))+'方，记住它的位置。'};
 const sun=daylightVector33(hourOfDay());
 const angle=Math.atan2(sun.x,-sun.z);
 if(Math.abs(vAngle(angle+rig.rot))<.4)return {method:'太阳',clue:'此刻太阳在'+compassWord33(angle)+'方，转身找北。'};
 return {method:'影子',clue:'此刻影子指向'+compassWord33(angle+PI)+'方，以它为参照找北。'}
}
function faceNorth33(){
 const v=survey33;if(!v||v.needle)return;
 if(!v.quiz){
  const q=calibration33(v);
  if(q.ready===false)return say(q.clue,2.7);
  v.quiz={...q,start:clock,from:rig.rot};v.hold=0;view33(0);return
 }
 const q=v.quiz,s=skills33();
 if(v.hold<.65)return say('先停稳，等方位线合拢。',1);
 const err=vAngle(rig.rot);
 if(Math.abs(err)>PI/7){
  v.hold=0;
  return say(Math.abs(err)>PI*.7?'方向相反，试试转过身。':err>0?'偏西了，向右转一些。':'偏东了，向左转一些。',1.6)
 }
 const unique=s.fixes.every(f=>gapTo(f)>=15);
 if(unique&&s.fixes.length<2)s.fixes.push({x:player.x,z:player.z});
 if(!s.methods.includes(q.method))s.methods.push(q.method);
 if(q.method==='星光')s.night=true;
 v.quiz=null;v.hold=0;
 checkSkills33();remember();
 say('找准北方 · '+q.method+'辨向'+(s.nav?'':unique?'  1 / 2，换个位置再试':'  离上次地点至少 15 米再试'),2.7)
}
function startSketch33(title,done){
 if(locked()||isDead32()||life.field31.captive||combat.range)return;
 endSurvey33();
 const strain=(life.health<45?.9:0)+(life.energy<14?.7:0);
 taskStart('plot33',3+strain,title,null,null,done,{hp:life.hp});
 pencil33()
}
function cancelSketch33(text='收起画本'){
 if(task?.kind!=='plot33')return;
 $('#abort33').hidden=true;task=null;document.body.classList.remove('busy');$('#actionBar').hidden=true;say(text,1.45)
}
function drawSite33(){
 const v=survey33;if(!v||v.needle)return;
 if(v.quiz){v.quiz=null;view33(0);return}
 const p=v.target;
 if(!skills33().map)return say('地图被收走了，进农舍按 M 领取绘图纸。');
 if(!p||!p.can)return say('靠近目标再记录，熟练后可以远距离测绘。');
 if(v.elapsed<studyTime33())return say('稳住视线，再看一会儿。',1);
 // Freeze the observation, never a live reference to a moving sentry.
 const shot={id:p.id,x:p.x,z:p.z,label:p.label,kind:p.kind};
 startSketch33('绘制 · '+p.label,()=>{
  recordPoint33(shot);
  const n=skills33().kinds.length;
  say('已记下'+p.label+' · '+(n<3&&shot.kind!=='post'?'地点种类 '+n+' / 3 · ':'')+'按 M 查看地图');pencil33()
 })
}
function studyTime33(){return .55+(life.health<45?.45:0)+(life.energy<14?.25:0)+motion.run*.35}
function view33(dt){
 const v=survey33;if(!v)return;
 if(v.life!==life||indoors()||combat.range||locked()||life.field31?.captive||isDead32()){
  endSurvey33();return
 }
 const s=skills33(),q=v.quiz;
 const old=v.id;
 v.list=targets33();
 const chosen=v.choice&&v.list.find(p=>p.id===v.choice);
 if(!chosen)v.choice=null;
 const p=v.target=chosen||v.list[0];v.id=p?.id;
 $('#nextSite33').hidden=!!q||v.needle||v.list.length<2;
 v.elapsed=old===v.id&&motion.move<.25?v.elapsed+dt:0;
 const ready=v.elapsed>=studyTime33();
 if(ready&&p)scoutReport35(v,p);
 const sky=atNight33()?polaris33:daylightVector33(hourOfDay());
 const skyPos=camera.position.clone().addScaledVector(sky,100).project(camera);
 const onSky=v.skyVisible=!blockedSky34()&&skyPos.z>0&&skyPos.z<1&&Math.abs(skyPos.x)<.95&&Math.abs(skyPos.y)<.93;
 const h=$('#target33'),dir=$('#fix33');
 h.hidden=true;
 function mark(pos,label){
  if(Math.abs(pos.y)>.95||Math.abs(pos.x)>.96||pos.z<0||pos.z>=1)return;
  h.hidden=false;h.style.left=clamp(50+pos.x*50,12,88)+'%';h.style.top=clamp(50-pos.y*50,19,75)+'%';h.textContent=label
 }
 const bearing=(Math.round(-rig.rot*180/PI)%360+360)%360;
 dir.hidden=!!q||!(s.nav||v.needle);
 if(!dir.hidden)dir.textContent='◆  '+compassWord33(-rig.rot)+(v.needle||s.nav>=3?'   '+bearing+'°':'')+'  ◆';
 $('#needle33').hidden=!v.needle;
 $('#needle33 svg').style.transform='rotate('+(rig.rot*180/PI)+'deg)';
 const needle=$('#checkNeedle33');needle.hidden=!s.compass||!!q;
 needle.textContent=v.needle?'收起指南针':'指南针';
 let title,hint;
 if(v.needle){
  title='黄铜指南针 · '+compassWord33(-rig.rot)+' '+bearing+'°';
  hint='红针指北。收起指南针再凭地标练习辨向。'
 }else if(q){
  v.hold=motion.move>.12||Math.abs(vAngle(rig.rot-rig.targetRot))>.04?0:v.hold+dt;
  title='转向北方 · '+q.method+'辨向';hint=q.clue;
 }else{
  const clue=calibration33(v);
  if(p&&(chosen||!onSky||Math.abs(skyPos.x)>.21))mark(p.pos,p.label);
  else if(onSky)mark(skyPos,atNight33()?'北极星':'太阳');
  title=p?p.label+(p.seen?' · 已记录':'')+(s.nav>=3?'  '+Math.round(p.d)+' 米':''):'环顾四周';
  if(p&&!p.seen&&known35(scoutKey35(p)))title+=' · 已确认';
  hint=p?.report&&known35(p.report)?intelText35(p.report):!s.map?'进农舍按 M 补领绘图纸。':p&&!p.can?'再靠近些，熟练后可在远处测绘。':
    p?.post?'只记下目击位置，狼兵还会移动。':clue.ready===false?clue.clue:clue.method==='星光'?'寻找有十字光芒的北极星。':(pointer351.desktop?(pointer351.state==='fallback'?'右键拖动观察':'移动鼠标观察'):'拖动观察')+'，借'+clue.method+'辨认北方。'
 }
 put('#viewTitle33',title);put('#viewHint33',hint);
 $('#north33').hidden=$('#plot33').hidden=v.needle;
 $('#north33').disabled=!!q&&v.hold<.65;
 $('#plot33').disabled=!q&&(!p?.can||!s.map||!ready);
 put('#plotName33',q?'返回':!p?.can||!s.map?'速写':!ready?'观察中':p.seen?'更新':'速写');
 put('#northName33',q?v.hold>=.65?'确认北方':'停稳…':'辨北');
 $('#sight33').classList.toggle('steady',q?v.hold>=.65:!!p?.can&&ready)
}

// The field notebook and the map share the same pause, veil and Escape key.
const notes33={
 nav:['换了个地方，抬头再望，还是认得出北方。','沿着认准的方向走，纸上的小点真的出现在眼前。','天黑以后，星星也能领我走回来。'],
 cart:['画了三种地物。现在可以把它们之间的小路也描下来。','沿着铅笔线走回了老地方。远处的屋顶也能当作绘图的参照。','我绕过了巡逻路。涂红的地方，得留出一圈余地。'],
 sniper:['呼气时，远处的狼兵在镜中停稳了片刻。','放完那一枪，我在掩体后等到脚步声远去。','收镜，换个位置。多花一口气，从容得多。']
};
function tips33(k){
 const s=skills33();
 if(k==='sniper')return scopeTip33();
 if(k==='nav')return [
  '在野外按 Q 环顾，按 R 借影子或地标辨向，转向北方再按 R。换到 15 米外再试。已确认 '+s.fixes.length+' / 2 处。',
  '用两种线索找北，再到达地图上选定的实测地点。已用'+s.methods.join('、')+'。'+(s.visited?'已抵达目标。':'从 14 米外出发。'),
  (s.night?'已认出北极星。':'夜里找到十字亮星并用它辨北。')+(s.returned?'已重访旧地。':'在地图上选一处到过的地物，离开 14 米后再走回来。'),
  '观察时可以读出角度和距离。北极星始终指向地图上方。'
 ][s.nav];
 return [
  '靠近水井、木柴、营地等，按 Q 观察并用 E 速写。记录三种地物，已画 '+s.kinds.length+' / 3 种。',
  '在地图上开始记录，走至少 11 米后收笔。'+s.lines.length+' / 2 段不同路线。'+(s.returned?'已重访旧地。':'选到过的地物作目的地，从 14 米外走回去。'),
  s.detour?'已绕开巡逻。':'观察狼兵并速写，或用瞄准镜跟踪。接近到 18 米内，沿侧面绕到另一边，离开警戒区。全程别被追上。',
  '地图会圈出情报点周围的危险地带，并估算路线消耗。那是上次看到狼兵的地方，随时可能变化。'
 ][s.cart]
}
function notebook33(tab='return'){
 if(isDead32()||task||panel||combat.range||dressing)return;
 endSurvey33();still();routePlan=null;guideUp=book33=true;document.body.classList.add('reading');
 $('#guidebook').hidden=true;$('#veil').hidden=$('#journal33').hidden=false;
 const s=skills33(),m=s.map,kinds=['nav','cart','sniper'];
 $('#date33').textContent='第 '+dayNumber()+' 天　'+timeStr(life.time)+'　·　'+region();
 $('#papers33').textContent=(m?'手绘地图 · '+m.points.length+' 处地物 · '+m.routes.length+' 段路线':'图纸被扣 · 农舍可补领')+(s.compass?'　指南针在身':'');
 for(const k of ['return','sum',...kinds]){
  const btn=$('#'+k+'33');btn.setAttribute('aria-pressed',String(k===tab));
  btn.onclick=()=>notebook33(k)
 }
 const page=$('#folio33');
 const art={
  nav:'<circle cx="24" cy="26" r="18"/><path d="M19 8C13-1 35-1 29 8M24 10v4m0 24v4M8 26h4m24 0h4"/><path fill="#d36844" d="m15 37 6-15 12-7-6 15z"/><path fill="#ffedc3" d="m15 37 6-15 6 8z"/>',
  cart:'<path fill="#fce3af" d="M3 10l14-5 14 5 14-5v33l-14 5-14-5-14 5z"/><path d="M17 5v33m14-28v33"/><path stroke="#b74a29" d="M7 33q9-22 14-11t15-7m-2-3 6 5m0-6-6 7"/>',
  sniper:'<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="12"/><circle cx="24" cy="24" r="3" fill="#cb5731"/><path d="M24 1v16m0 14v16M1 24h16m14 0h16"/>'
 };
 const icon=k=>'<svg viewBox="0 0 48 48">'+art[k]+'</svg>';
 if(tab==='return')intelPage35(page,s);
 else if(tab==='sum'){
  const past=s.log.slice(0,3).map(e=>'<p><b>第 '+(1+Math.floor(e.time/24))+' 天 · '+e.area+'</b>　'+notes33[e.key][e.level-1]+'</p>').join('');
  page.innerHTML='<div class="skills33">'+kinds.map(k=>'<button id="leaf'+k+'33">'+icon(k)+'<div><b>'+skillData33[k][0]+'</b><small>'+skillData33[k][s[k]+1]+'</small></div><strong>'+ranks33[s[k]]+'　›</strong></button>').join('')+'</div>'+
   '<aside><h3>沿途见闻</h3>'+(past||'<p>队伍往北走了。只要记住风车和河流，我一定能跟上。</p><p>先找个安全的地方，画下第一处营地。</p>')+'</aside>';
  for(const k of kinds)$('#leaf'+k+'33').onclick=()=>notebook33(k)
 }else{
  const rank=s[tab],data=skillData33[tab];
  const detail=tab==='nav'?'失去地图也能辨北。收取狼兵补给时可以找到一枚指南针。':
    tab==='cart'?'野外作画需要 3 秒，虚弱或疲惫时更慢。移动会停笔。地图被收走后可以在农舍补领。':
    '冲刺后停下来，蹲下再屏息。水分、精力和健康会影响稳定性。靶场不计入旅程。';
  page.innerHTML='<div class="steps33"><h3>'+icon(tab)+data[0]+'</h3>'+ranks33.map((r,i)=>'<div class="'+(rank>=i?'learned33':'')+'"><b>'+r+'</b>'+data[i+1]+'</div>').join('')+'</div><aside><h3>'+(rank===3?'心得':'下一次尝试')+'</h3><p>'+tips33(tab)+'</p><p>'+detail+'</p></aside>'
 }
 page.scrollTop=0;
 $('#toTime33').hidden=!!life.field31?.captive;
 $('#try33').hidden=indoors()||!!life.field31?.captive||tab==='sniper'
}
function openChart33(){
 if(isDead32()||combat.range||task||dressing||panel)return;
 endSurvey33();routePlan=null;still();
 document.body.classList.add('reading');guideUp=true;book33=false;
 $('#journal33').hidden=true;$('#guidebook').hidden=$('#veil').hidden=false;drawMap()
}
function initCraft33(){
 $('#abort33').onclick=()=>cancelSketch33();
 $('#abandon33').onclick=()=>{
  const m=skills33().map;
  if(m?.recording){m.recording=null;remember();drawMap()}
 };
 $('#observe33').onclick=toggleSurvey33;
 $('#exitView33').onclick=endSurvey33;
 $('#nextSite33').onclick=nextSite33;
 $('#plot33').onclick=drawSite33;
 $('#north33').onclick=faceNorth33;
 $('#checkNeedle33').onclick=()=>{if(survey33&&skills33().compass){survey33.needle=!survey33.needle;view33(0)}};
 $('#toNotes33').onclick=()=>notebook33();
 $('#toTime33').onclick=()=>{closeGuide();clockMenu()};
 $('#try33').onclick=()=>{closeGuide();toggleSurvey33()};
 $('#shutNotes33').onclick=closeGuide;
 $('#notesMap33').onclick=openChart33;
 $('#recordRoute33').onclick=toggleRoute33;
 $('#pickPaper33').onclick=()=>{
  const s=skills33();
  if(!s.map&&indoors()&&!life.field31?.captive){
   s.map=blankMap33();remember();pencil33();drawMap()
  }
 }
}
function fieldKey33(k){
 if(combat.range||panel||dressing||isDead32())return false;
 if(k==='KeyN'){
  if(book33)closeGuide();else notebook33();return true
 }
 if(guideUp)return false;
 if(k==='KeyQ'){
  toggleSurvey33();if(survey33)holdQ33=clock+.48;return true
 }
 if(!survey33)return false;
 if(k==='KeyZ'){nextSite33();return true}
 if(k==='KeyE'){drawSite33();return true}
 if(k==='KeyR'){faceNorth33();return true}
 if(k==='Escape'){endSurvey33();return true}
 if(['KeyX','KeyV','Digit1','Digit2','Digit3','Space','KeyG','KeyB','KeyI','KeyT','Tab','KeyH'].includes(k))endSurvey33();
 return false
}
function journalFrame33(dt){
 $('#abort33').hidden=task?.kind!=='plot33';
 if(stamp33>0&&(stamp33-=dt)<=0)$('#master33').hidden=true;
 const bar=$('#navigation33');bar.hidden=true;
 if(combat.range||isDead32())return;
 walkChart33();view33(dt);
 if(indoors()||locked()||life.field31.captive||combat.aim||combat.glass||survey33?.quiz||fieldDanger31())return;
 const s=skills33(),m=s.map,g=m?.goal;
 let msg='';
 if(m?.recording)msg='●  描图中　'+Math.round(trailLength33(m.recording.points))+' 米　·　M 收笔';
 if(g){
  const dir=s.nav>=2||s.compass?bearing31(g)+' '+compassWord33(azimuth33(g))+'　':'';
  msg+=(msg?'　':'')+dir+g.label+(s.nav>=3||s.compass?'　'+Math.round(gapTo(g))+' 米':'')
 }
 if(msg){bar.hidden=false;put('#navigation33',msg)}
}

// A clue is remembered by the soldier. Locations and field sketches stay on
// the sheet he was carrying. Neither one is required to cross the line.
const reports35={
 letter:['窗台上的来信','父亲说，西边风车下还有一座木桥。大桥上有兵，过河前先看一眼。','westBridge'],
 order:['检查站值勤单','北面公路每到整点换岗，交接约二十分钟。别的巡逻兵仍在走动。','road'],
 barn:['木板上的刻字','过了河，往东找石拱下的水沟。蹲低过去，留一件干衣裳。','drain'],
 chapel:['救护站的留言','三连已撤到封锁线北面的山坡。西边松林里有条小径，过了岗，找蓝白旗。','west'],
 west:['林间小径','防线西段，松林间留了条窄路。留神巡逻兵，夜里先备一件暖衣。'],
 road:['公路检查站','路障间留有空隙。观察哨兵走位，夜里避开灯光。'],
 drain:['石拱排水沟','东边的水沟能穿过防线。按 C 蹲伏，淌水后记得换干衣。'],
 flag:['蓝白三角旗','认出来了，是三连的旗子。去营门找哨兵。'],
 westBridge:['西侧小桥','风车岭以北有座小桥。过桥后可以沿岸向东找白石教堂。'],
 mainBridge:['双溪大桥','大桥正对村道，北岸有口井。上桥前先观察两端。'],
 mill:['风车岭','站在风车旁朝北看，可以侦察河岸，找一座能过的桥。']
};
function known35(id){return Number.isFinite(life.intel35?.[id])}
function intelCount35(){return Object.keys(life.intel35||{}).length}
function intelText35(id){return reports35[id]?.[1]||''}
function learn35(id){
 if(!Object.prototype.hasOwnProperty.call(reports35,id)||combat.range||isDead32()||known35(id))return false;
 (life.intel35??={})[id]=life.time;
 // Fold the duty roster into the map case. A recovered original may be
 // merged with a replacement sheet, while the timetable stays in memory.
 const map=skills33().map;
 if(id==='order'&&map)map.roster35=true;
 refineGoal35(map);
 return true
}
function refineGoal35(map){
 const g=map?.goal;
 if(!g?.rumour35||!known35(g.rumour35))return;
 const p=reportedSites35().find(q=>q.report===g.rumour35);
 if(!p)return;
 g.x=p.x;g.z=p.z;delete g.rumour35
}
function nextIntel35(){
 const at=indoors()?life.home:player,z=at?.z??16;
 if(life.field31?.captive)return inBarn32()?'在谷仓里找出口':'先摆脱追兵';
 if(z< -181)return Math.abs(at.x)>12?(at.x<0?'向东找蓝白旗':'向西找蓝白旗'):z< -195?'回南侧营门向哨兵报到':'去营门向哨兵报到';
 if(z< -155)return Math.abs(at.x)>12?(at.x<0?'向东北找蓝白旗':'向西北找蓝白旗'):'去蓝白旗下找哨兵';
 if(z< -104||known35('chapel')&&z< -55){
  if(z< -125&&at.x>24&&known35('barn'))return '在东沟蹲下穿过石拱';
  if(z< -125&&at.x< -22&&known35('west'))return '沿松林小径穿过防线';
  return '侦察北坡，寻找通路'
 }
 if(z<river(at?.x??0)-4)return '查看白石教堂外的留言';
 if(known35('letter')||known35('westBridge'))return at.x< -10?'沿风车岭找西桥过河':'向北过河，西桥也能走';
 return '往北寻找白石教堂'
}
function openIntel35(){notebook33('return')}

// Physical sight lines terminate at the entrance on the near side. A
// soldier behind the stonework must see it, even with the camera raised.
const crossings35={
 west:[-38,-146,2.15,1.6,'forest'],
 road:[0,-146,2.55,1.25,'checkpoint'],
 drain:[37,-146.7,1.7,.9,'culvert'],
 flag:[-2.85,-191.5,9.6,.65,'pennant']
};
function scoutSites35(){
 return Object.entries(crossings35).map(([id,[x,z,h,size,kind]])=>
  ({id:'north-'+id,x,z,y:floorAt(x,z)+h,size,kind,label:reports35[id][0],report:id}))
}
function scoutKey35(p){
 return p?.report||({mill:'mill',west:'westBridge',main:'mainBridge','north-west':'west','north-road':'road','north-drain':'drain','north-flag':'flag'})[p?.id]
}
function scoutReport35(v,p){
 const key=scoutKey35(p);
 if(!key||v.noted===key||v.needle||v.quiz||motion.move>.15||
    v.elapsed<studyTime33()+.24||Math.abs(vAngle(rig.rot-rig.targetRot))>.04)return;
 v.noted=key;
 if(learn35(key)){
  remember();pencil33();say('确认 · '+reports35[key][0]+'　手记已更新',2.1)
 }
}
// Hearsay is deliberately off-centre. It remains an estimate until
// observation or a crossing. Pencil marks never grant surveying XP.
function reportedSites35(){
 const points=[];
 function mark(id,source,x,z,dx,dz,kind,key){
  const certain=known35(id),heard=known35(source);
  if(!certain&&!heard)return;
  const key35=certain?id:source;
  points.push({id:key,kind,x:x+(certain?0:dx),z:z+(certain?0:dz),
   label:reports35[id][0],time:life.intel35[key35],report:id,note35:key35,rumour:!certain})
 }
 mark('westBridge','letter',-29,river(-29),-4,1,'bridge','west');
 mark('west','chapel',-38,-146,3,7,'forest','north-west');
 mark('road','order',0,-146,2,8,'checkpoint','north-road');
 mark('drain','barn',37,-146.7,-3,6,'culvert','north-drain');
 mark('flag','chapel',0,-189.6,8,3,'pennant','north-flag');
 return points
}
function where35(id){
 if(id==='chapel')return 'flag';
 return reports35[id]?.[2]||id
}
function recorded35(){
 return Object.keys(life.intel35||{}).filter(id=>Object.prototype.hasOwnProperty.call(reports35,id))
  .sort((a,b)=>life.intel35[b]-life.intel35[a])
}
function intelPage35(page,s){
 const ids=recorded35(),noMap=!s.map,pos=indoors()&&life.home?life.home:player;
 const over=pos.z<river(pos.x)-4,wet=weather34().rain>.2;
 const day=t=>'第 '+(Math.floor(t/24)+1)+' 天 · '+timeStr(t);
 const left='<section class="letter35"><div class="post35">'+
 '<i>第三连 · 未寄</i><h3>给家里的信</h3>'+
 '<p>妈妈，</p><p>今天路过一片麦田，风一吹，和我们家门前的一样。</p>'+
 '<p>我跟队伍走散了。连长说过，过了河就能看见白石教堂。我想先去那里找找。</p>'+
 '<p>等我回来，想喝你做的胡萝卜汤。</p></div>'+
 '<h3>下一步</h3><p>'+nextIntel35()+'。'+
 (life.field31?.captive?'东西被扣下了，之前见过的路还记得。':
 noMap?'找间农舍领张纸，把记得的线索补上。':
 pos.z< -159?'留点力气，向山坡上的三角旗走。':
 wet?'雨声能掩护脚步，别忘了换干衣服。':
 over?'沿围栏侦察，三条路都能绕到北坡。':'在风车或桥附近按 Q，站稳看清地标。')+'</p>'+
 '<button id="chart35">查看'+(noMap?'记忆草图':pos.z< -104?'北坡地图':'河谷地图')+'　›</button></section>';
 const card=id=>{
  const [name,line,link]=reports35[id],t=life.intel35[id],date=day(t);
  const status=id==='order'?(s.map?.roster35?'原件在图袋':life.field31?.cache?.chart?.roster35?'原件被扣':'凭记忆'):id==='chapel'?'撤离告示':link&&!known35(link)?'听闻':link?'已核实':'亲眼所见';
  return '<button data-clue="'+id+'" class="story35" data-tone="'+(link&&!known35(link)?'hint':'seen')+'">'+
   '<span><b>'+name+'</b><i>'+status+'</i></span><small>'+date+(noMap?'　·　记忆草图 ›':'　·　展开地图 ›')+'</small><span>'+line+'</span></button>'
 };
 const sightings=(s.map?.points||[]).filter(p=>p.kind==='post').sort((a,b)=>b.time-a.time);
 const posts=sightings.map(p=>{
  const old=life.time-p.time>5;
  return '<button data-clue="'+p.id+'" class="story35" data-tone="'+(old?'old':'seen')+'">'+
   '<span><b>'+scopePosts33[scopeDistrict33(p)][0]+' · 狼兵</b><i>'+(old?'已过时':'目击')+'</i></span><small>'+day(p.time)+'　·　展开地图 ›</small></button>'
 }).join('');
 const right='<aside class="findings35"><h3>沿路的线索</h3>'+
 (ids.length?ids.map(card).join(''):'<p>在农舍里找信件，看看桥头和教堂的墙上有没有记号。</p><p>站稳观察可确认地点。地图上的虚线问号是听来的大致位置。</p>')+
 (posts?'<h3>最后目击</h3><p>狼兵会移动，五小时后的标记将褪色。</p>'+posts:'')+'</aside>';
 page.innerHTML=left+right;
 $('#chart35').onclick=openChart33;
 for(const el of page.querySelectorAll('[data-clue]'))el.onclick=()=>{
  openChart33();atlas33.locate(where35(el.dataset.clue))
 }
}

// Every garment lives in one place. The three scarf tints share one item.
// A packed garment occupies space only when it is not being worn.
const sizes34={coat0:3,coat1:5,coat2:3,hat0:2,hat1:2,scarf0:1,bag0:0,bag1:0};
const bare34={coat:3,scarf:3,hat:2,bag:2};
function item34(k,i){
 return i===bare34[k]?null:k+(k==='scarf'?0:i)
}
function titleKit34(id){
 return id==='scarf0'?'围巾':wardrobe[id.slice(0,-1)].labels[+id.slice(-1)]
}
function confirmedLook34(){return {...wearing}}
function capacity34(look=wearing){return [26,16,8][look.bag]}
function kit34(){
 if(life.kit34)return life.kit34;
 const state=life.kit34={wet:[0,0,0,0],stock:{},searched:{}};
 for(const k in bare34){
  const id=item34(k,wearing[k]);
  if(id)state.stock[id]='pack'
 }
 // Older journeys hid hats and backpacks while disarmed. Move the hidden
 // equipment to its real destination before allowing a replacement outfit.
 const f=life.field31;
 if(f?.disarmed&&f.cache?.kit)captureKit34(f.cache);
 return state
}
function supplyTrial34(){
 const stock=kit34().stock;
 for(const id in sizes34)stock[id]??='pack'
}
function locker34(room){
 const stock=kit34().stock;
 return Object.keys(stock).filter(id=>stock[id]===room).map(titleKit34)
}
function carriedCoats34(){
 const stock=kit34().stock;
 return [0,1,2,3].filter(i=>i===3||stock['coat'+i]==='pack')
}
function spareLoad34(look=wearing,stock=kit34().stock){
 let n=0;
 for(const id in stock){
  const k=id.slice(0,-1);
  if(stock[id]==='pack'&&id!==item34(k,look[k]))n+=sizes34[id]
 }
 return n
}
function captureKit34(box){
 const {stock}=kit34();
 box.clothes??=[];
 box.worn34??={};
 for(const k of ['hat','bag']){
  if(item34(k,wearing[k]))box.worn34[k]??=wearing[k];
  wearing[k]=bare34[k]
 }
 for(const id in stock){
  if(stock[id]!=='pack'||id===item34('coat',wearing.coat)||id===item34('scarf',wearing.scarf))continue;
  stock[id]='cache';if(!box.clothes.includes(id))box.clothes.push(id)
 }
 applyLook()
}
function recoverKit34(box,got=[]){
 const {stock}=kit34();
 if(!box.clothes?.length)return;
 // Bring back the larger bag first. Never push current supplies or replacement
 // clothes out of an overfull pack when the original items are reclaimed.
 for(const k of ['bag','hat']){
  const i=box.worn34?.[k];
  if(i==null||stock[item34(k,i)]!=='cache')continue;
  if(k==='hat'?wearing.hat===bare34.hat:capacity34({bag:i})>capacity34())wearing[k]=i
 }
 applyLook();
 box.clothes=box.clothes.filter(id=>{
  if(stock[id]!=='cache')return false;
  const k=id.slice(0,-1),worn=item34(k,wearing[k])===id;
  if(!worn&&sizes34[id]>0&&loadOf()+sizes34[id]>capacity34())return true;
  stock[id]='pack';got.push(titleKit34(id));return false
 });
 delete box.worn34;
 if(!box.clothes.length)delete box.clothes
}
function searchLocker34(){
 const state=kit34();
 if(!indoors()||life.field31?.captive||state.searched[life.room])return null;
 const id=['coat2','coat1','bag1','hat1','coat0','hat0','scarf0','bag0'].find(id=>state.stock[id]===undefined);
 state.searched[life.room]=true;
 if(id)state.stock[id]=life.room;
 remember();return id||null
}
function dryingKit34(id){return !!id?.startsWith('coat')&&drying34(+id.slice(-1))}
function locationKit34(id){
 if(!id)return '随时可用';
 const loc=kit34().stock[id];
 const k=id.slice(0,-1);
 if(loc==='cache')return '营地装备箱';
 if(loc==='pack'){
  if(dryingKit34(id))return '烘干中';
  if(id===item34(k,wearing[k]))return '穿着中';
  return sizes34[id]?'包内 · '+sizes34[id]+' 格':'已折叠'
 }
 if(loc===undefined)return '待寻找';
 return loc===life.room?'本屋衣柜':houseNames[loc]
}
// Build a proposed transfer without changing the stored outfit. This also
// handles a full bag when exchanging a coat directly at a cottage wardrobe.
function planKit34(k,i,action='wear'){
 const state=kit34(),stock={...state.stock},look=confirmedLook34();
 const id=item34(k,i),old=item34(k,look[k]),loc=stock[id];
 const plan={stock,look,k,i,action};
 const fail=msg=>({...plan,error:msg});
 if(combat.range||isDead32()||life.field31?.captive)return fail('现在无法换装');
 if(dryingKit34(id)||dryingKit34(old))return fail('这件外套还在烘干，请先去火边收回。');
 if(action==='wear'){
  if(look[k]===i)return fail('已穿戴');
  if(id&&loc!=='pack'&&!(indoors()&&loc===life.room)){
   return fail(loc===undefined?'进入农舍，打开试衣间翻找衣柜。':loc==='cache'?'衣物被扣在看守营的装备箱里。':'留在'+houseNames[loc]+'，回去后可以取回。')
  }
  if(id)stock[id]='pack';
  look[k]=i
 }else if(action==='store'){
  if(!indoors()||!id||loc!=='pack')return fail('请在农舍寄存随身衣物。');
  stock[id]=life.room;
  if(id===old)look[k]=bare34[k]
 }else if(action==='take'){
  if(!indoors()||!id||loc!==life.room)return fail('这件衣物不在这里。');
  stock[id]='pack'
 }else return fail('不能这样整理衣物。');
 const occupied=loadOf()-spareLoad34();
 plan.load=occupied+spareLoad34(look,stock);
 plan.capacity=capacity34(look);
 // When the old coat won't fit, show the player where it will be kept.
 if(plan.load>plan.capacity&&action==='wear'&&old&&old!==id&&indoors()&&sizes34[old]){
  stock[old]=life.room;
  plan.store=titleKit34(old);
  plan.load=occupied+spareLoad34(look,stock)
 }
 if(plan.load>plan.capacity&&!(plan.load<=loadOf()&&plan.capacity>=capacity34())){
  return fail('还需腾出 '+(plan.load-plan.capacity)+' 格，先整理背包。')
 }
 plan.changed=look[k]!==wearing[k];
 return plan
}
function commitKit34(plan){
 if(plan.error)return;
 const {k,i,action}=plan,owner=life;
 function finish(){
  if(life!==owner||isDead32()||life.field31?.captive)return;
  const p=planKit34(k,i,action);
  if(p.error){say(p.error);return}
  kit34().stock=p.stock;
  Object.assign(wearing,p.look);applyLook();
  say(action==='store'?'已寄存到'+houseNames[life.room]:action==='take'?'已放入背包':p.store?p.store+'已留在本屋衣柜':'已换好 · '+wardrobe[k].labels[i]);
  remember()
 }
 if(plan.changed)taskStart('change34',1.6,'整理衣物',null,null,finish,{newLook:plan.look,part:k});
 else finish()
}

// One forecast shared by sky, campfires, wet cloth, sight lines and travel.
// Weather is evaluated in game hours. Pausing or loading cannot re-roll it.
const trial34=typeof location!=='undefined'&&!drill32&&new URLSearchParams(location.search).get('weather')==='1';
const skyNames34={sun:'晴朗',cloud:'多云',overcast:'阴天',rain:'小雨',storm:'大雨',mist:'晨雾'};
const skyValues34={
 sun:[0,.15,.05,0,0],cloud:[0,.36,.43,0,-2],overcast:[0,.66,.84,.05,-4.2],
 rain:[.41,.64,.90,.11,-6.4],storm:[1,1,1,.25,-9.6],mist:[0,.08,.48,1,-2.4]
};
const opening34=[[0,'sun'],[4.7,'mist'],[7.8,'cloud'],[10,'sun'],[15.72,'cloud'],[16.22,'overcast'],
 [16.7,'rain'],[17.28,'storm'],[17.94,'rain'],[18.42,'cloud'],[18.91,'sun']];
const days34=[
 [[9,'sun'],[13,'cloud'],[14,'overcast'],[14.8,'rain'],[16.5,'cloud'],[17.8,'sun']],
 [[9,'cloud'],[11,'sun'],[15,'cloud'],[18,'overcast'],[18.7,'rain'],[19.7,'storm'],[20.7,'rain'],[21.6,'cloud'],[22.6,'sun']],
 [[8.5,'sun'],[11.5,'cloud'],[13,'sun'],[17.4,'cloud'],[19,'sun']],
 [[9,'overcast'],[10,'rain'],[11,'storm'],[12,'rain'],[13.2,'cloud'],[15,'sun'],[18,'cloud'],[19,'sun']]
];
function body34(){
 return life.climate34??={temp:36.8,wet:0,heat:0,shelter:false,blanket:false,seed:Math.floor(Math.random()*65536),
  cooking:{},rack:null,warmUntil:0,visits:{},fuel:{},sleepDebt:0}
}
let calendar34,season34;
function weatherAt34(time,forced){
 const b=body34(),day=Math.floor(time/24),h=time-day*24;
 const token=day*65536+b.seed;
 if(token!==season34){
  season34=token;
  const i=(Math.imul(day,41)+b.seed)>>>0;
  calendar34=day===0?opening34:[[0,'sun'],[4.65,i%3===0?'cloud':'mist'],[7.4,'cloud'],...days34[i%days34.length]]
 }
 let i=0;while(i+1<calendar34.length&&calendar34[i+1][0]<=h)i++;
 const [start,k]=calendar34[i],a=skyValues34[calendar34[Math.max(0,i-1)][1]],v=skyValues34[k];
 const alt=skyValues34[forced],f=sm(0,.38,h-start);
 const [rain,wind,cloud,mist,offset]=alt||v.map((x,j)=>mix(a[j],x,f));
 const kind=alt?forced:f<.42&&i>0?calendar34[i-1][1]:k;
 // Ground remains dark after a shower. Derive wetness from the forecast
 // so waiting and reloading give identical puddles.
 let ground=rain;
 if(!alt)for(let j=0;j<=i;j++){
  const [t,key]=calendar34[j],r=skyValues34[key][0];
  if(r>0)ground=Math.max(ground,r*sm(0,.42,h-t)*(1-sm(.1,2.22,h-(calendar34[j+1]?.[0]??24))))
 }
 const temp=clamp(16.1+9.2*cos((h-14.35)*PI/12)+offset+(day?(b.seed%7-3)*.56:0),3,29);
 return {kind,rain,wind,cloud,mist,ground,temp}
}
let instant34;
function weather34(){
 const force=combat.range?'sun':trial34?body34().force:null;
 if(instant34?.life===life&&instant34.time===life.time&&instant34.force===force)return instant34.w;
 const w=weatherAt34(life.time,force);
 instant34={life,time:life.time,force,w};return w
}
function rating34(look=wearing){
 const i=look.coat,hat=look.hat,neck=look.scarf!==3;
 return {warm:Math.min(5,[1.6,4.25,1.55,.45][i]+(neck?.62:0)+(hat===1?.46:hat===0?.14:0)),
  rain:Math.min(5,[.84,1.62,4.78,.19][i]+(hat===0?.22:0)),air:Math.max(.5,[5,1.35,2.4,5][i]-(neck?.27:0)-(hat===0?.26:0))}
}
function comfort34(t){
 return t>=40?'严重过热':t>=38.5?'过热':t>=37.5?'偏热':t<33?'严重失温':t<35?'寒冷':t<36?'偏冷':'舒适'
}
function strain34(){
 const t=combat.range?36.8:body34().temp;
 return {cold:sm(36,33,t),hot:sm(37.5,40,t)}
}
function protected34(){
 if(underArch35(player.x,player.z)||Math.abs(player.x+49)<4.2&&Math.abs(player.z+129)<3.83)return true;
 if(indoors()||inBarn32()||Math.abs(player.x+59)<4.45&&Math.abs(player.z+22.5)<4.99)return true;
 // Only the strip under the awning counts. No rainfall protection through walls.
 for(const f of farmSites){
  const x=player.x-f.x,z=player.z-f.z;
  if(Math.abs(x)>11||Math.abs(z)>11)continue;
  if(Math.abs(x*cos(f.a)-z*sin(f.a))<5.78*f.s&&Math.abs(x*sin(f.a)+z*cos(f.a))<4.98*f.s)return true
 }
 return false
}
function nearbyHeat34(){
 if(combat.range||inBarn32())return 0;
 let heat=0;
 for(const s of activeFires){
  if(s.indoor!==indoors()||burnLeft(s.pos)<=0)continue;
  const d=Math.hypot(player.x-s.pos.fx,player.z-s.pos.fz);
  heat=Math.max(heat,indoors()?mix(1,.5,sm(1.8,8,d)):1-sm(2.4,5,d))
 }
 return heat
}
function drying34(i){
 const rack=body34().rack;
 return !!rack&&rack.coat===i
}
function damp34(){
 return Math.max(body34().wet,kit34().wet[wearing.coat])
}
function campRain34(w,dh){
 const b=body34();
 for(const f of activeFires){
  if(f.indoor)continue;
  const s=f.pos;
  if(!burnLeft(s)){delete b.fuel[s.id];continue}
  if(w.rain>.01)life.burn[s.id]-=dh*w.rain*.83;
  b.fuel[s.id]=Math.max(0,(b.fuel[s.id]||0)+dh*(w.rain>.73?1:-2));
  if(b.fuel[s.id]>.47){
   delete life.burn[s.id];delete b.fuel[s.id];
   if(!indoors()&&gapTo(s)<6)say('大雨浇灭了营火，先去农舍避雨。')
  }
 }
}
function thermalStep34(dh,mode){
 const b=body34(),k=kit34(),w=weather34(),r=rating34();
 const trip=march35();
 if(w.rain>.21&&!trip.seenRain){trip.showers++;trip.seenRain=true}
 if(w.rain<.04)trip.seenRain=false;
 const sleep=mode==='sleep',run=mode==='run',walking=mode==='walk',escort=mode==='escort',barn=inBarn32()||escort;
 const shelter=b.shelter=protected34()||escort;
 campRain34(w,dh);
 const fire=b.heat=escort?0:nearbyHeat34();
 const seated=task?.kind==='warm34'&&fire>.2;
 const air=indoors()?Math.max(15,w.temp*.55+8)+fire*5:barn?Math.max(w.temp,13):w.temp;
 const rain=shelter?0:w.rain,wind=shelter?0:w.wind;
 const wet=k.wet,coat=wearing.coat;
 const rainLoad=rain*107*(1-.174*r.rain);
 const dry=(shelter?15:9+wind*8)+Math.max(0,air-15)*1.25+fire*(seated?138:55);
 // Each coat carries its own water. A closed pack slows natural drying.
 for(let i=0;i<4;i++){
  if(drying34(i)){
   const rack=b.rack;
   if(life.burn[rack.id]>life.time)wet[i]=Math.max(0,wet[i]-dh*138);
   if(wet[i]<=0||!(life.burn[rack.id]>life.time+dh)){
    b.rack=null;
    if(indoors()&&rack.room===life.room)say(wet[i]<=0?'外套已烘干，收回行囊。':'壁炉熄灭了，外套还没全干。')
   }
  }else if(coat===i){
   wet[i]=clamp(wet[i]+dh*(rainLoad-(1-sm(.03,.32,rain))*dry*[1,.48,1.36,1.2][i]+(run&&b.temp>=38.5?7:0)),0,100)
  }else wet[i]=Math.max(0,wet[i]-dh*2)
 }
 // Wade through the culvert. A shell protects the torso, not the boots.
 if(!indoors()&&!escort&&inDrain35(player.x,player.z)){
  wet[coat]=Math.min(100,wet[coat]+dh*(coat===2?23:69));
  b.wet=Math.min(100,b.wet+dh*48)
 }
 const soak=wet[coat]/100;
 b.wet=clamp(b.wet+dh*(rainLoad*(.26+soak*.62)+soak*10-(1-sm(.1,.45,rain))*dry*.9+(run&&b.temp>=38.5?9:0)),0,100);
 const warm=r.warm*(1-.52*soak)+(b.blanket?1.35:0);
 const motionHeat=run?7+2*(5-r.air):walking?3:0;
 const chill=wind*3+soak*6+b.wet*.052;
 const env=air+warm*3.35+motionHeat-chill+(sleep?4:0)+(b.warmUntil>life.time?3:0)+fire*(seated?18:11);
 // Neutral zone supports ordinary play without outfit micromanagement.
 const cold=Math.max(0,19-env),hot=Math.max(0,env-35);
 let goal=36.8-cold*.29+hot*.23;
 if(fire>.08||indoors()||sleep)goal=clamp(goal,31.3,37.25);
 if(barn)goal=clamp(goal,35.55,37.25);
 const rate=seated?4.1:fire>.4?1.7:indoors()?1.28:run?1.03:.81;
 b.temp=clamp(mix(b.temp,clamp(goal,31.45,41.5),1-Math.exp(-rate*dh)),31.4,41.6);
 if(barn||life.field31?.captive&&life.field31.disarmed)b.temp=clamp(b.temp,34.3,38.8);
 const stress=strain34();
 const danger=b.temp<33||b.temp>=40;
 return {health:stress.cold*3.5+stress.hot*3.1,hp:danger?11:0,water:stress.hot*8,energy:stress.cold*4.8+(run?[0,-.8,-1.65][wearing.bag]:0),
  cause:b.temp<33?'严重失温':'严重过热'}
}
function holdSeconds34(){
 return (2.25+life.energy*.027)*(1-.37*strain34().hot)
}
function watchDistance34(){
 const w=weather34();
 return clamp(1-.26*w.rain-.47*w.mist,.4,1)
}
function mealChange34(id,n){
 const b=body34();if(!cookbook[id])return;
 const batch=b.cooking[id]??=[];
 if(n<0)batch.splice(0,-n);
 else for(let i=0;i<n;i++)batch.push(0)
}
function hotFood34(id){
 return (body34().cooking[id]?.[0]||0)>life.time
}
function heatMeal34(id){
 const a=body34().cooking[id]=body34().cooking[id]||[];
 while(a.length<getQty(id))a.push(0);
 a[a.length-1]=life.time+1.75;a.sort((a,b)=>b-a)
}
function swallow34(id){
 const b=body34();
 if(hotFood34(id)){
  const n={roast:.32,tea:.85,soup:1.02,stew:.58}[id]||0;
  if(b.temp<37)b.temp=Math.min(37,b.temp+n);
  b.warmUntil=life.time+(id==='soup'?1.45:id==='stew'?1:.48)
 }else if(b.temp>37&&['water','apple','berry'].includes(id))b.temp=Math.max(37,b.temp-(id==='water'?.68:.25))
}

// Shared lighting uniforms for the travelling camera and both farm windows.
// No second simulation or random draws from the village layout / loot stream.
const clearSky34={kind:'sun',rain:0,wind:0,cloud:0,mist:0,ground:0};
const outdoor34=()=>typeof weather34==='function'?weather34():clearSky34;
const skyFX34={
 dCover:{value:0},dRain:{value:0},dWet:{value:0},dMist:{value:0},
 drift34:{value:0},breeze34:{value:0},phase34:{value:0},
 dHorizon:{value:new T.Color(0xfff5d8)}
};
const scalarFX34='uniform float dCover,dRain,dMist,dWet,drift34,breeze34,phase34;uniform vec3 dHorizon;\n';
const noiseFX34=`
 float seed34(vec2 q){
  vec3 s=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
  s+=dot(s,s.yzx+33.33);
  return fract((s.x+s.y)*s.z);
 }
 float field34(vec2 p){
  vec2 i=floor(p),a=fract(p);
  a=a*a*(3.-2.*a);
  return mix(mix(seed34(i),seed34(i+vec2(1.,0.)),a.x),
             mix(seed34(i+vec2(0.,1.)),seed34(i+1.),a.x),a.y);
 }`;
// The same travelling patch of shade crosses roofs, ears of wheat, and
// road. Cancel it under solid cloud, when only diffuse light remains.
const shadowFX34=`
 float passing34(vec2 pos){
  if(dCover<.1||dCover>.94)return 1.;
  float t=phase34*.16+drift34*.52;
  float cover=smoothstep(.1,.5,dCover)*(1.-smoothstep(.53,.94,dCover));
  float n=sin(dot(pos,vec2(.212,.076))-t)+.57*sin(dot(pos,vec2(.112,-.137))-t*.66);
  return 1.-.16*cover*smoothstep(-.24,.8,n);
 }`;
// Split rings in the road paint and on the actual river mesh.
const rippleFX34=noiseFX34+`
 float ring34(vec2 pos){
  vec2 i=floor(pos);
  float n=seed34(i);
  vec2 r=fract(pos)-.5+vec2(n-.5,fract(9.3*n)-.5)*.29;
  float t=fract(phase34*(1.42+.53*n)+n*31.);
  float d=abs(length(r)-(.032+t*.31));
  return (1.-smoothstep(.006,.029,d))*(1.-t*t)*smoothstep(.03,.12,t)
         *smoothstep(.0,.32,dRain-.75*n);
 }`;
// Work in metres so a puddle stays put as the player turns. A cool reflection
// of the painted sky glances off the ruts beside the darker wet earth.
function wetSurface34(mat,U,bridge=false){
 if(!mat)return;
 const first=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'-sheen34-'+bridge;
 mat.onBeforeCompile=(s,r)=>{
  first.call(mat,s,r);Object.assign(s.uniforms,U);
  s.vertexShader=scalarFX34+shadowFX34+'varying vec3 lane34;varying float shadow34;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   lane34=(modelMatrix*vec4(position,1.)).xyz;shadow34=passing34(lane34.xz);`);
  s.fragmentShader=scalarFX34+rippleFX34+`
   uniform vec3 dMiddle,dKey,dLow;
   uniform float dNight;
   varying vec3 lane34;varying float shadow34;
   `+s.fragmentShader.replace('#include <envmap_fragment>',`
    #include <envmap_fragment>
    outgoingLight*=shadow34;
    if(dWet>.002){
      vec3 eye34=normalize(cameraPosition-lane34);
      float edge34=clamp(1.-abs(eye34.y),0.,1.);
      vec2 a34=lane34.xz;
      float path34=${bridge?'1.':'smoothstep(.04,.19,diffuseColor.r-diffuseColor.g)'};
      float p34=field34(a34*vec2(.9,1.47))*.76+field34(a34*3.8)*.24;
      float puddle34=smoothstep(.74-dWet*.19,.79-dWet*.19,p34)*path34;
      float sheen34=(.1+.29*edge34*edge34)*path34+puddle34*.49;
      float r34=ring34(a34*1.45)*path34;
      vec3 mirror34=mix(dMiddle,dLow,edge34*.54);
      outgoingLight=mix(outgoingLight*vec3(.79,.84,.91),
        mirror34*(.77+.19*p34),sheen34*dWet)*dWet+outgoingLight*(1.-dWet);
      float spec34=max(0.,dot(reflect(-dKey,vec3(0.,1.,0.)),eye34));
      outgoingLight+=vec3(1.,.92,.74)*(1.-dCover)*dWet*pow(spec34,48.)*(.29+.6*puddle34);
      outgoingLight+=vec3(.56,.75,.94)*r34*dWet*(.31-.13*dNight);
    }`)
 };
}
// A top-down mask built once. This also keeps rain out of the west barn
// when the near wall and most of the roof are cut away by the camera.
function roofMap34(){
 const side=512,buf=new Uint8Array(side*side*4);
 function cover(x,z,a,w,d){
  const c=cos(a),s=sin(a),r=w+d;
  for(let j=Math.floor((z+128-r)*2);j<=(z+128+r)*2;j++){
   for(let i=Math.floor((x+128-r)*2);i<=(x+128+r)*2;i++){
    const u=i*.5-127.75-x,v=j*.5-127.75-z;
    if(Math.abs(u*c-v*s)<w&&Math.abs(u*s+v*c)<d)buf[4*(j*side+i)]=255
   }
  }
 }
 for(const {x,z,s,a} of farmSites)cover(x,z,a,5.78*s,4.98*s);
 cover(-78,-3,0,7.06,7.03);cover(-59,-22.5,0,4.45,4.99);
 cover(10,-88,.04,5.06,8.31);
 const roof=new T.DataTexture(buf,side,side,T.RGBAFormat);
 roof.magFilter=roof.minFilter=T.NearestFilter;roof.needsUpdate=true;
 return roof
}
let drops34,windAt34=0;
function rainCurtain34(){
 const count=5100,g=new T.BufferGeometry();
 let seed=81242;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pos=new Float32Array(count*6),stroke=new Float32Array(count*6);
 for(let i=0;i<count;i++){
  const x=random(),y=random(),z=random(),length=random(),speed=random();
  for(let k=0;k<2;k++){
   const j=i*6+k*3;
   pos[j]=x;pos[j+1]=y;pos[j+2]=z;
   stroke[j]=k;stroke[j+1]=length;stroke[j+2]=speed
  }
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3));
 g.setAttribute('stroke34',new T.BufferAttribute(stroke,3));
 const m=new T.ShaderMaterial({
  uniforms:{...skyFX34,roofs34:{value:roofMap34()},dryView34:{value:0}},
  transparent:true,depthWrite:false,
  vertexShader:scalarFX34+`
   attribute vec3 stroke34;uniform float dryView34;
   varying vec2 mask34;
   varying float alpha34;
   void main(){
    float len=.117+(.105+.125*dRain)*stroke34.y;
    float tail=stroke34.x;
    vec3 span=vec3(37.,15.,37.);
    float pace=.85+.31*stroke34.z;
    vec3 fall=vec3(drift34*3.6,-phase34*10.7,drift34*.84)*pace;
    // Wrap in world coordinates. Camera movement reveals neighbouring drops,
    // never drags the existing curtain along with the player.
    vec3 p=mod(position*span+fall-cameraPosition+span*.5,span)-span*.5;
    p+=cameraPosition+vec3(-.33*breeze34,1.,-.08*breeze34)*tail*len;
    mask34=p.xz/256.+.5;
    vec4 eye=viewMatrix*vec4(p,1.);
    float depth=-eye.z;
    float fade=smoothstep(1.9,5.,depth)*(1.-smoothstep(12.,19.,depth));
    alpha34=smoothstep(dryView34,dryView34+.5,depth)*fade*(.24+stroke34.y*.44)*(1.-tail*.77)*smoothstep(0.,.16,dRain);
    if((abs(p.x-37.)<2.22 && abs(p.z+150.)<3.1 && p.y<5.1)||(abs(p.x+49.)<4.2 && abs(p.z+129.)<3.83 && p.y<10.)) alpha34=0.;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec2 mask34;
   varying float alpha34;
   uniform sampler2D roofs34;
   void main(){
    if(texture2D(roofs34,mask34).r>.5)discard;
    gl_FragColor=vec4(.84,.946,1.,alpha34);
   }`
 });
 drops34=new T.LineSegments(g,m);
 drops34.name='雨丝';drops34.frustumCulled=false;drops34.visible=false;
 drops34.renderOrder=5;scene.add(drops34)
}
function updateAir34(w,t){
 // Integrate wind speed rather than multiplying world time by a changing
 // value. A front passing at sunset cannot make the blades spin backwards.
 const u=skyFX34,dt=clamp(t-windAt34,0,.25);
 windAt34=t;
 u.dCover.value=w.cloud;u.dMist.value=w.mist;
 u.dWet.value=w.ground;u.dRain.value=w.rain;
 u.breeze34.value=w.wind;
 u.phase34.value=t;u.drift34.value+=dt*w.wind;
 if(drops34){
  drops34.visible=w.rain>.002;
  // Ignore the exposed air between an orbiting camera and a cutaway wall.
  drops34.material.uniforms.dryView34.value=inBarn32()?camera.position.distanceTo(hero.position):0;
  drops34.geometry.setDrawRange(0,Math.floor([5100,4150,3500][quality]*w.rain)*2)
 }
}
function weatherFX34(w,dt){
 if(indoors()){
  if(drops34)drops34.visible=false;
  // Keep the fire and candlelight warm against a cooler view outdoors.
  const shade=.28*w.cloud+.12*w.rain;
  sun.intensity*=1-shade;
  sky.color.lerp(skyFX34.dHorizon.value,.26*shade);
  roomLight.intensity+=shade*.27
 }else if(clock!==windAt34)updateAir34(w,clock)
}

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
function poseHand34(a,target,w,high=false,twist=0){
 if(!w)return;
 const s=a.side,arc=sin(PI*w);
 const shoulder=V(s*.309*(1+.086*body.amount),.658*(1-.183*body.amount),.006);
 const point=a.paw.position.clone().lerp(target,w);
 point.x+=s*(high?.153:.086)*arc;
 point.z+=.056*arc;
 // The bulky rounded jackets require an outward elbow guide and a sweep
 // around the silhouette as each paw comes up from its backward swing.
 const guide=high?V(s*1.19,-.91,.42):V(s*.86,-1,.04);
 const origin=a.shoulder.clone().lerp(shoulder,w);
 const pole=a.elbow.clone().sub(a.shoulder).normalize().lerp(guide,sm(0,.68,w));
 solveArm352(a,origin,point,pole);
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
  kneel33(k)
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
   head.rotation.z+=k*(wipe?.127:.203);
   head.position.y-=.057*k;
   head.position.z-=.074*k;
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

// Watercoloured icons for the small travel watch and the forecast.
function iconSky34(k,h){
 const night=h<5||h>=19.6,storm=k==='storm',sun=k==='sun',fog=k==='mist';
 const cx=sun?24:17,cy=sun?24:17;
 const orb=night?'<path fill="#ffe492" d="M30 6a17 17 0 1 0 11 23A17 17 0 0 1 30 6Z"/><path fill="#fff1bb" d="m36 8 2 5 5 2-5 1-2 6-2-6-4-1 4-2z"/>':
  '<g transform="translate('+cx+' '+cy+')"><g stroke="#db9135" stroke-width="2.8">'+Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+')" d="M0-17V-21"/>').join('')+'</g><circle fill="#ffce4f" r="13.7"/><path stroke="#fff7c6" stroke-width="3" d="M-8-3Q-6-8 0-9"/></g>';
 const cloud='<path fill="'+(storm?'#8da5b9':'#e9f5f8')+'" d="M11 32a8 8 0 1 1 1-16c4-13 23-12 25 1a7.5 7.5 0 0 1 0 15Z"/><path stroke="'+(storm?'#d7ecf1':'white')+'" stroke-width="3" d="M17 16q4-7 12-4"/>';
 return '<svg class="itemArt sky34" viewBox="0 0 48 48" fill="none" stroke="#694537" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+
  (sun||k==='cloud'?orb:'')+(sun?'':'<g transform="translate(0 '+(k==='cloud'?6:1)+')">'+cloud+'</g>')+
  (k==='rain'||storm?'<path stroke="#3694bd" stroke-width="3" d="M14 37l-3 5m13-5-4 7m14-7-3 5'+(storm?'M8 36l-2 4m34-4-3 6':'')+'"/>':fog?'<path stroke="#6e9592" stroke-width="3" d="M5 27h25m-15 7h29M4 41h26"/>':'')+'</svg>'
}
const nameSky34=(k,h)=>k==='sun'&&(h<5||h>=19.6)?'晴夜':k==='mist'&&h>10?'雾气':skyNames34[k];
function advice34(){
 const w=weather34(),b=body34();
 if(b.temp>=37.9)return '慢下来，喝水或换薄衬衫。';
 if(b.temp<35.8)return '换干衣、靠近炉火，或喝热汤。';
 if(b.blanket)return '旧毯挡风保暖，取回装备时放下。';
 if(damp34()>=25)return '湿衣会带走热量。在壁炉边烘干备用外套。';
 if(indoors())return '按 B 翻找衣柜，可换装或寄存衣物。';
 if(w.rain>.07)return '雨声能掩盖脚步。换风衣或进屋避雨。';
 if(w.mist>.38)return '雾中能见度低，留意桥梁与屋顶。';
 return '靠近农舍，进屋后按 B 翻找衣柜。'
}
function weatherHUD34(){
 const w=weather34(),b=body34(),h=hourOfDay();
 const icon=$('#dayPic'),key=w.kind+(h<5||h>=19.6?'moon':'day');
 if(icon.dataset.sky!==key){icon.dataset.sky=key;icon.innerHTML=iconSky34(w.kind,h)}
 const short=innerWidth<800||innerHeight<550;
 put('#place',(short?'':region()+' · ')+nameSky34(w.kind,h)+' '+Math.round(w.temp)+'°');
 const cold=b.temp<36,hot=b.temp>=37.5,wet=damp34()>18,tag=$('#feeling34');
 tag.hidden=!(wet||cold||hot||b.blanket);
 if(!tag.hidden){
  tag.dataset.tone=hot?'hot':cold?'cold':'damp';
  put('#feeling34',(cold||hot?comfort34(b.temp):b.blanket?'披着旧毯':'衣物潮湿')+
   (wet?'　'+Math.round(damp34())+'%':'　'+b.temp.toFixed(1)+'°'))
 }
 $('#trialSky34').hidden=!trial34||!!life.field31?.captive;
 if(indoors())noteHome34()
}
function noteHome34(){
 const b=body34(),i=life.room;
 // Visits note only the player's own deposits, never the contents of unopened chests.
 const sig=Object.keys(kit34().stock).filter(k=>kit34().stock[k]===i).join('|');
 const v=b.visits[i];
 if(!v||v.sig!==sig||life.time-v.time>.05)b.visits[i]={time:life.time,sig,items:locker34(i)};
 const m=skills33().map;
 if(m)(m.shelters??={})[i]=b.visits[i].time
}
function homeNote34(p){
 if(p.kind!=='house'||!p.id)return '';
 const i=+p.id.slice(4),v=body34().visits[i];
 if(!v&&!life.visits[i])return '';
 return '。可避雨 · 有壁炉和木床'+(v?.items.length?'。寄存了'+v.items.join('、'):'')
}
function comfortPanel34(){
 const b=body34(),w=weather34(),t=b.temp;
 const wet=Math.round(kit34().wet[wearing.coat]);
 return '<div class="core34" data-tone="'+(t>=37.5?'hot':t<36?'cold':'fine')+'">'+
  '<div><b>体温 '+t.toFixed(1)+'° · '+comfort34(t)+'</b><span>'+ (b.heat>.15?'靠近火源':b.shelter?'避雨中':skyNames34[w.kind]+' '+Math.round(w.temp)+'°')+'</span></div>'+
  '<div class="tempBar34"><i style="left:'+clamp((t-32)/10*100,2,98)+'%"></i></div>'+
  '<small>'+wardrobe.coat.labels[wearing.coat]+' 湿 '+wet+'%　身体 '+Math.round(b.wet)+'%'+(b.warmUntil>life.time?'　热食暖身':'')+'</small><p>'+advice34()+'</p></div>'
}
function forecast34(){
 const w=weather34(),t=life.time;
 const times=[0,.5,1,2];
 let content='<div class="forecast34">'+times.map((d,i)=>{
  const v=weatherAt34(t+d,trial34?body34().force:null);
  return '<div><small>'+(i?timeStr(t+d):'此刻')+'</small>'+iconSky34(v.kind,(t+d)%24)+'<b>'+Math.round(v.temp)+'°</b><span>'+nameSky34(v.kind,(t+d)%24)+'</span></div>'
 }).join('')+'</div>';
 if(trial34){
  content+='<h3>天气体验 · 不影响正式旅程</h3><div class="trialGrid34">'+
   Object.entries(skyNames34).map(([k,n])=>'<button data-weather="'+k+'" aria-pressed="'+(body34().force===k)+'">'+n+'</button>').join('')+'</div>'
 }
 return content
}
function bindForecast34(){
 if(!trial34)return;
 for(const button of document.querySelectorAll('[data-weather]'))button.onclick=()=>{
  const b=body34();b.force=button.dataset.weather;
  panelClose();awake();say('体验 · '+skyNames34[b.force]+'　按 T 切换天气',2)
 }
}
function startWeather34(){
 document.body.classList.add('weatherTrial34');
 const b=body34();b.force='rain';params.carry=false;
 for(const e of front31.ai.units){e.hp=0;e.mode='down';front31.actors[e.id].down=1}
 supplyTrial34();updateToggles();
 $('#trialSky34').onclick=clockMenu;
 say(innerWidth<850?'天气体验 · 点左上角切换天气 · 不存档':'天气体验 · T 切换天气　B 换衣　此处不存档',3.5)
}
function restInfo34(s){
 const w=weather34(),b=body34(),camp=s.kind==='camp',fire=camp?s:roomFire;
 const heat=burnLeft(fire),danger=camp&&[0,.5,1,1.5,2].some(d=>weatherAt34(life.time+d,trial34?b.force:null).rain>.7);
 return '<div class="core34"><div><b>'+nameSky34(w.kind,hourOfDay())+' '+Math.round(w.temp)+'°</b><span>体温 '+b.temp.toFixed(1)+'°</span></div>'+
 '<small>'+(camp?'营火':'壁炉')+(heat?'剩 '+heat.toFixed(1)+' 小时':'已熄灭')+'　衣物湿度 '+Math.round(damp34())+'%</small>'+
 '<p>'+(danger?'大雨可能浇灭营火，建议进屋。':damp34()>30?'建议先换干衣或烤火。':'体温异常或露宿时火灭会提前醒来。')+'</p></div>'
}
function warmOptions34(s){
 const b=body34(),room=s.kind==='hearth',lit=burnLeft(s)>0;
 let options='<div class="fireside34"><button id="warm34" '+(!lit?'disabled':'')+'>坐下烤火 · 20 分钟</button>';
 if(room){
  const clothes=carriedCoats34().filter(i=>i<3&&i!==wearing.coat&&kit34().wet[i]>1);
  if(b.rack)options+='<button id="collect34">收回'+wardrobe.coat.labels[b.rack.coat]+' · 湿 '+Math.ceil(kit34().wet[b.rack.coat])+'%</button>';
  else if(!clothes.length)options+='<small>换下湿外套后，可在壁炉旁挂起烘干。</small>';
  else for(const i of clothes)options+='<button data-dry="'+i+'" '+(!lit?'disabled':'')+'>挂起'+wardrobe.coat.labels[i]+' · '+Math.round(kit34().wet[i])+'%</button>'
 }else if(weather34().rain>.12)options+='<small>雨中柴火消耗更快，大雨会浇灭营火。</small>';
 for(const id of Object.keys(cookbook)){
  if(getQty(id)&&!hotFood34(id))options+='<button data-reheat="'+id+'" '+(burnLeft(s)<.12?'disabled':'')+'>加热'+labelOf(id)+'</button>'
 }
 return options+'</div>'
}
function bindWarm34(s){
 if(s.kind==='hearth'&&body34().rack)$('#collect34').onclick=()=>{
  const rack=body34().rack;
  if(!rack)return;
  taskStart('dry34',1.4,'收回'+wardrobe.coat.labels[rack.coat],s,null,()=>{
   body34().rack=null;say('已收回 · '+wardrobe.coat.labels[rack.coat])
  },{coat:rack.coat})
 };
 $('#warm34').onclick=()=>{
  if(!burnLeft(s))return;
  if(fieldDanger31())return say('先甩开附近的追兵。');
  taskStart('warm34',4.5,'伸手取暖',s,null,()=>say((burnLeft(s)?'暖和了一些':'火已熄灭')+' · 体温 '+body34().temp.toFixed(1)+'°'),{hours:1/3})
 };
 for(const el of document.querySelectorAll('[data-dry]'))el.onclick=()=>{
  const coat=+el.dataset.dry;
  if(!indoors()||!burnLeft(s)||body34().rack||wearing.coat===coat||!carriedCoats34().includes(coat))return;
  taskStart('dry34',2.1,'挂起'+wardrobe.coat.labels[coat],s,null,()=>{
   body34().rack={room:life.room,id:s.id,coat};say('烘干后自动收回。可以坐下烤火，或在屋内休息。')
  },{coat})
 };
 for(const el of document.querySelectorAll('[data-reheat]'))el.onclick=()=>{
  const id=el.dataset.reheat;
  if(!getQty(id)||burnLeft(s)<.12)return;
  taskStart('cook',2.8,'热一热'+labelOf(id),s,id,()=>{
   if(tickLife(.1)){
    if(burnLeft(s))heatMeal34(id);
    say(burnLeft(s)?'热好了 · '+labelOf(id):'火熄灭了，食物还是凉的。')
   }
  })
 }
}
let dryingProp34;
function dryingFrame34(){
 if(dryingProp34)dryingProp34.visible=false;
 if(!indoors())return;
 const a=body34().rack||((task?.kind==='dry34'&&task.u>=.72)?task:null);
 if(!a||a.room!=null&&a.room!==life.room)return;
 if(!dryingProp34){
  const rack=dryingProp34=group(houseRoot,-1.05,0,-4.16);
  const post=0x865635;
  for(const side of [-1,1]){
   box(rack,post,side*.5,.79,0,.074,1.57,.08);
   box(rack,post,side*.5,.063,0,.12,.12,.5)
  }
  box(rack,post,0,1.56,0,1.18,.082,.074);
  rack.userData.fabric=[0x828039,0x456882,0xe5a337].map(col=>{
   const g=group(rack);
   box(g,col,0,1.017,0,.634,1.088,.225,.044,.012);
   for(const side of [-1,1]){
    const arm=box(g,col,side*.36,1.18,.08,.197,.64,.18,.035,.009);arm.rotation.z=side*.19;
    box(g,0xc58e54,side*.215,1.54,.132,.075,.142,.057)
   }
   box(g,0x825339,0,1,.12,.024,1.015,.02);
   for(let j=0;j<4;j++)oval(g,0xf3c880,0,.61+j*.216,.14,.037,.037,.02,.004);
   return g
  })
 }
 dryingProp34.visible=true;
 dryingProp34.userData.fabric.forEach((g,i)=>g.visible=i===a.coat)
}

// Weather Foley follows audio time rather than the accelerated travel clock.
// Keep a single stereo rain bed for the entire trip. Each channel reads a
// different section of the shared noise buffer at a slightly different rate.
let airSound34;
function pan34(a,node,pan){
 if(!a.createStereoPanner)return node;
 const p=a.createStereoPanner();p.pan.value=pan;node.connect(p);return p
}
function openSound34(a){
 const layers=[];
 for(const [rate,pan,freq] of [[.917,-.78,2600],[1.063,.78,2880],[.634,.05,340]]){
  const n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
  n.buffer=noise;n.loop=true;n.playbackRate.value=rate;
  f.type='bandpass';f.Q.value=.81;f.frequency.value=freq;g.gain.value=0;
  n.connect(f).connect(g);pan34(a,g,pan).connect(bus);n.start(0,Math.random()*2);
  layers.push({g,f})
 }
 return {a,layers,next:0,drop:0,ember:0}
}
// Short filtered transients for close drops, the brim, eaves and puddles.
function tap34(at,hz,q,level,len,pan,end=hz){
 const a=audioCtx,n=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();
 n.buffer=noise;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,at);
 f.frequency.exponentialRampToValueAtTime(end,at+len*.7);
 const v=g.gain;v.setValueAtTime(0,at);v.linearRampToValueAtTime(level,at+.002);
 v.exponentialRampToValueAtTime(.0001,at+len);
 n.connect(f).connect(g);pan34(a,g,pan).connect(bus);
 n.start(at,Math.random()*2);n.stop(at+len+.01)
}
function splash34(){
 const w=weather34();
 if(!noise||audioCtx.state!=='running'||w.ground<.08||protected34())return;
 const t=audioCtx.currentTime,side=Math.random()-.5,g=w.ground*(.09+.075*motion.run);
 tap34(t+.012,1260,.76,g,.18,side,4400);
 tap34(t+.053,3470,2.3,g*.62,.12,-side,1150)
}
function weatherSound34(w,b){
 if(!params.sound||!noise||!bus||audioCtx?.state!=='running'||document.hidden)return;
 const a=audioCtx,t=a.currentTime;
 if(airSound34?.a!==a)airSound34=openSound34(a);
 const air=airSound34;if(t<air.next)return;
 air.next=t+.08;
 const room=indoors()||inBarn32(),cover=room||b.shelter,rain=w.rain;
 const gust=.83+.105*Math.sin(.69*t)+.065*Math.sin(1.72*t+.2);
 const patter=Math.pow(rain,.74)*(.058+.017*gust)*(room?.43:cover?.72:1);
 for(let i=0;i<3;i++){
  const {g,f}=air.layers[i];
  const hz=i===2?175+gust*w.wind*260:(room?880:cover?1600:2820)+i*225+rain*310;
  const vol=i===2?(.084*w.wind+.091*rain)*gust*(room?.35:1):patter*(1+.055*Math.sin(i*3+t*.85));
  g.gain.setTargetAtTime(vol,t,.19);f.frequency.setTargetAtTime(hz,t,.17)
 }
 if(b.heat>.18&&t>=air.ember){
  air.ember=t+.11+Math.random()*.58;fireCrackle()
 }
 // A few drips persist after the last shower. No catch-up bursts on resume.
 const drops=rain*6+w.ground*.65;
 if(drops>.06&&t>=air.drop){
  air.drop=t+(.26+Math.random()*1.29)/drops;
  const brim=!cover&&wearing.hat===0&&rain>.1&&Math.random()<.18;
  const hz=brim?1980:cover?600+870*Math.random():1280+Math.random()*3010;
  const level=(.056+.063*Math.random())*(room?.68:1);
  tap34(t,hz,brim?12:cover?5:2.2,level,brim?.126:cover?.145:.062,(2*Math.random()-1)*(brim?.18:.94),hz*(brim?1.01:1.42))
 }
}

// The check point gates are physical. Knowing a report is never a prerequisite.
const frontTrial35=typeof location!=='undefined'&&!trial34&&!drill32&&new URLSearchParams(location.search).get('front')==='1';
const routeNames35={west:'西侧林道',road:'公路检查站',drain:'东侧排水沟'};
const isWarden35=e=>e.id===4||e.id===5;
function friendly35(){return !indoors()&&!combat.range&&player.z<=-178}
function march35(){
 return life.march35??={side:null,crossing:null,seenRain:false,showers:0,fires:0,bridge:'',tookRoad:false}
}
let signs35=[],lastSite35='',atHome35=false;
const messageFlag35='<path d="M11 42V6" stroke="#55331e" stroke-width="4"/><path d="M12 7C22 2 30 14 43 11L43 31C28 36 25 22 12 28Z" fill="#397a9a"/><path d="M14 15C23 11 32 23 42 19" stroke="#fff6d9" stroke-width="5" fill="none"/>';
fieldIllustrations.map='<path d="M3 11L17 5L30 11L44 5V37L30 43L17 37L3 43Z" fill="#ffe5ac"/><path d="M17 5V37M30 11V43" stroke="#ba8a4f"/><path d="M7 32Q14 17 24 26T41 13" stroke="#538270" stroke-dasharray="3 4" fill="none"/><path d="M34 11L41 18M34 18L41 11" stroke="#b54b36"/>';
fieldIllustrations.flag35=messageFlag35;
function addSites35(){
 const note=(id,x,z,fx,fz,y,label)=>({id,kind:'sign35',x,z,fx,fz,y,label,verb:'阅读',reach:1.85});
 const chapel=note('chapel',11,-78.12,11,-79.4,land(11,-79.4)+2.15,'救护站留言');
 const order=note('order',-1,-57.2,-1,-57.87,land(-1,-57.87)+1.56,'值勤单');
 const meet={id:'sentry35',kind:'salute35',x:0,z:-189.6,fx:1.6,fz:-191,y:7.45,label:'三连哨兵',verb:'向哨兵报到',reach:3.3};
 outsideStops.push(chapel,order,meet);
 signs35=[chapel,order,meet];
 // A hand-painted blue cross and a posted note in front of the former aid station.
 for(const s of [chapel,order]){
  const large=s===chapel,root=group(scene,s.fx,land(s.fx,s.fz),s.fz),y=large?1.45:1.1;
  box(root,0x84522e,0,y/2,0,.135,y,.13);
  box(root,0x916038,0,y,0,large?1.65:.95,large?1:.69,.12);
  box(root,0xffe9af,large?.28:0,y,.08,.54,.57,.03);
  for(let i=0;i<4;i++)box(root,0x836242,large?.28:0,y+.11-.082*i,.101,i%2?.23:.35,.017,.015,0);
  if(large){
   box(root,0xe7e3b8,-.4,y,.08,.59,.62,.04);
   box(root,0x397a99,-.4,y,.111,.14,.466,.024);
   box(root,0x397a99,-.4,y,.128,.46,.147,.024)
  }
  solid(s.fx,s.fz,.18,.16,0,y)
 }
}
// The same letter can be found on the sill in any unsearched cottage, once per run.
function letterSite35(){
 const letter=noteLetter35();
 insideStops.push(letter);
 const root=group(houseRoot,letter.fx,1.365,letter.fz);
 box(root,0xfce4b5,0,0,0,.53,.36,.039);
 for(const side of [-1,1])box(root,0xbb9253,side*.12,.07,.03,.30,.013,.01,0).rotation.z=side*.56;
 oval(root,0xc84331,0,0,.042,.059,.059,.02);
 letter.prop=root;signs35.push(letter)
}
function noteLetter35(){
 return {id:'letter',kind:'sign35',x:2.2,z:-3.15,fx:2.2,fz:-4.6,y:1.68,label:'窗台来信',verb:'阅读',reach:1.5}
}
function contact35(){
 if(combat.range||life.field31?.captive||isDead32())return null;
 return signs35.find(s=>indoors()===(s.id==='letter')&&!isEmpty(s)&&gapTo(s)<s.reach)||null
}
function read35(s){
 if(known35(s.id))return openIntel35();
 taskStart('read35',1.7,'展开纸条',s,null,()=>{
  learn35(s.id);remember();
  sheet('mail35',reports35[s.id][0],'map',region()+'　·　'+timeStr(life.time),
   '<p class="excerpt35">'+intelText35(s.id)+'</p><p class="tip">已记入战地手记。'+nextIntel35()+'。</p><footer><button id="trace35">查阅手记</button><button class="primary" id="pack35">收好</button></footer>',()=>{
    $('#trace35').onclick=()=>{panelClose();openIntel35()};
    $('#pack35').onclick=panelClose
   })
 })
}
function startFront35(){
 document.body.classList.add('frontTrial35');
 supplyTrial34();changeQty('wood',2);changeQty('bread',1);
 Object.assign(life,{time:15.86,energy:91,water:80,food:75});
 life.field31.bridged=true;learn35('chapel');learn35('order');
 params.carry=false;updateToggles();front31.grace=3;
 spawnFront35('road');frontMenu35()
}
function spawnFront35(path){
 const [x,z]={west:[-32,-117],road:[0,-117],drain:[37,-119]}[path];
 still();panelClose();params.carry=false;params.crouch=false;params.run=false;rate=1;
 Object.assign(player,{x,z,y:floorAt(x,z),heading:PI});
 hero.position.set(x,player.y,z);hero.rotation.y=PI;
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.16;rig.dist=7.4;rig.zoom=rig.wanted=1;
 life.trail32=[];march35().side='south';traceTravel32();updateToggles();
 front31.grace=3;last=0;
 say('北坡演练 · '+routeNames35[path]+'　越过封锁线，去蓝白旗下报到。',4)
}
function frontMenu35(){
 sheet('front35','北坡演练','flag35','独立体验 · 不影响正式存档',
  '<p class="tip">绕过或击退守军，找到北坡的蓝白旗。选择出发地，途中仍可改道。</p>'+
  ['west','road','drain'].map((id,i)=>'<button class="row" data-front="'+id+'">'+itemIcon(['wood','clock','water'][i])+'<div><strong>'+routeNames35[id]+'</strong><small>'+['顺林径绕行，猎人小屋旁有补给。','整点哨兵离岗，留意横向巡逻。','靠近石拱，蹲低穿过积水。'][i]+'</small></div><b>›</b></button>').join(''),()=>{
   for(const b of document.querySelectorAll('[data-front]'))b.onclick=()=>spawnFront35(b.dataset.front)
  })
}
function journeyFrame35(dt){
 const b=$('#story35'),s=contact35(),hint=$('#touch35');
 const inPlay=!combat.range&&!life.field31?.captive&&!locked()&&!survey33&&!trial34;
 b.hidden=!inPlay;
 hint.hidden=!(inPlay&&s);
 if(!hint.hidden){
  put('#touch35',(innerWidth>=850?'E　':'')+(s.kind==='salute35'?'向三连报到':s.verb+s.label));
  hint.onclick=()=>interact(s)
 }
 if(indoors())signs35[signs35.length-1].prop.visible=!known35('letter');
 if(!inPlay)return;
 const trip=march35(),z=player.z,x=player.x;
 if(!indoors()&&dt>0){
  if(z> -145)trip.side='south';
  if(trip.side==='south'&&z<=-150&&z> -156)trip.crossing=routeNorth35(x);
  if(z< -155&&trip.side==='south'&&trip.crossing){
   trip.side='north';trip.path=trip.crossing;learn35(trip.path);
   say('已穿过'+routeNames35[trip.path]+'，向北坡的蓝白旗靠拢。',3);
   remember()
  }
  if(z<river(x)-5.1&&!trip.bridge){
   trip.bridge=x< -11?'westBridge':'mainBridge';learn35(trip.bridge)
  }
  if(friendly35()){
   if(!atHome35){
    atHome35=true;learn35('flag');clearSight();if(routePlan?.stop?.kind!=='salute35')routePlan=null;
    params.carry=params.crouch=params.run=false;rate=1;updateToggles();
    say('蓝白旗，是自己人。靠近营门的哨兵报到。',4);
    playScore35();remember()
   }
  }else if(atHome35){atHome35=false;syncMusic35()}
 }
 const road=z< -114&&z> -153&&Math.abs(x)<18&&!indoors()&&known35('order');
 const label=road&&front31.ai.units[7]?.hp>0?(relief35()?'换防中 · 注意巡逻':'公路守哨 · 整点换防'):nextIntel35();
 if(label!==lastSite35){lastSite35=label;$('#story35 span').textContent=label}
}

// The crossing is free play. Only the sentry's acknowledgement ends a run.
let arrival35=null,replay35=false,keepsake35=null;
const practice35=()=>frontTrial35||drill32||trial34;
function syncMusic35(){
 const a=$('#score35');
 $('#mute35').textContent=params.sound?'静音':'开启声音';
 if(!a?.play)return;
 if(document.hidden||!params.sound||!(arrival35||atHome35)){
  a.pause();return
 }
 a.volume=.76;
 if(a.paused&&!a.ended)a.play()?.catch(()=>{})
}
function playScore35(film=false){
 const a=$('#score35');
 if(a?.play){
  // Let a short approach carry straight into the first shot. If the player
  // stayed outside listening, return to the lead-in for the reunion.
  if(!film||a.currentTime>11||a.ended)a.currentTime=film?6:0
 }
 syncMusic35()
}
function stopHome35(){
 arrival35=null;replay35=atHome35=false;
 document.body.classList.remove('arrival35');
 $('#scene35').hidden=$('#album35').hidden=true;
 resetHome35();syncMusic35()
}
function meet35(){
 if(isDead32()||locked()||!friendly35()||life.field31?.captive||
  Math.hypot(player.x,player.z+189.6)>3.3||!ownsRun32())return;
 traceTravel32(true);
 const trip=march35(),f=life.field31;
 ending32={won:true,area:'三连驻地',reason:'平安归队',path:trip.path,bridge:trip.bridge,
  time:life.time,steps:Math.round(life.trek),captures:f.captures||0,escapes:f.escapes||0,
  trail:life.trail32,meals:life.meals||0,fires:trip.fires,showers:trip.showers,
  intel:intelCount35(),points:skills33().map?.points.length||0,empty:!!f.disarmed,
  look:confirmedLook34(),seed:body34().seed,
  down:front31.ai.units.filter(e=>e.hp<=0).length,letter:known35('letter')};
 // Retire the slot before the first shot, even if the tab closes mid-film.
 try{writeRun32({ending:ending32,sound:params.sound},true)}
 catch{canSave=false}
 keepsake35=ending32;
 try{localStorage.setItem(SAVE+'.win35',JSON.stringify(ending32))}catch{}
 endSurvey33();still();task=routePlan=nearSite=null;
 resetGunTimers();params.carry=params.run=params.crouch=false;updateToggles();
 document.body.classList.remove('clean','armedPlay','looking','mouseLook','sniping','glass');
 replay35=true;startFilm35()
}
function startFilm35(){
 releasePointer351();
 if(!ending32?.won||!replay35)return;
 if(!atHome35){
  life.time=ending32.time;
  body34().seed=ending32.seed;
  setLook32(ending32.look);
  Object.assign(player,{x:0,z:-189.6,y:floorAt(0,-189.6)});
  hero.position.set(0,player.y,player.z);
  atHome35=true
 }
 arrival35={t:0,last:null,burn:0};
 panel='cinema35';document.body.classList.add('arrival35');
 $('#album35').hidden=$('#title35').hidden=true;$('#scene35').hidden=false;
 $('#dip35').style.opacity=0;$('#line35').textContent='';
 $('#skip35').focus();if(bus)bus.gain.value=params.sound?.19:0;
 playScore35(true);
 if(paused32){paused32=false;requestAnimationFrame(game)}
}
function film35(t){
 const a=arrival35;
 if(!a){paused32=true;return}
 if(document.hidden){a.last=null;requestAnimationFrame(game);return}
 const dt=a.last==null?0:clamp((t-a.last)/1000,0,1);
 a.last=t;a.t+=dt;clock+=dt;
 const u=a.t;
 if(u>=23){restoreAlbum35();paused32=true;return}
 for(const fn of moving)fn(clock,dt);
 homeFrame35(dt,a);updateCutaway();
 daylight(hourOfDay(),clock,false);
 const w=weather34(),settle=clamp((u-4)/5,0,1);
 weatherFX34({...w,rain:w.rain*(1-.90*settle),mist:w.mist*(1-.80*settle)},dt);
 if(u>7&&params.sound&&(a.burn-=dt)<0){a.burn=.28+Math.random()*.52;fireCrackle()}
 $('#dip35').style.opacity=clamp(1-Math.abs(u-7)*1.65,0,1);
 $('#line35').textContent=u<.42?'':u<2.43?'「是三连的吗？」':u<4.33?'「三连一排，归队。」':
  u<6.4?'「回来就好。」':u>7.8&&u<10.48?'「快，趁热喝。」':'';
 $('#title35').hidden=u<16.9;$('#title35').style.opacity=clamp((u-16.9)/2.3,0,1);
 renderer.shadowMap.needsUpdate=true;
 renderer.render(scene,camera);requestAnimationFrame(game)
}
function restoreAlbum35(){
 if(!ending32?.won)return;
 arrival35=null;panel='album35';
 replay35=!!ending32.look;
 document.body.classList.add('arrival35');
 $('#scene35').hidden=true;
 if(bus)bus.gain.value=0;
 showAlbum35(ending32,false)
}
function archiveButton35(){
 return keepsake35?.won&&!practice35()?'<button id="archive35" class="openNotes33">上次归队的纪念册　›</button>':''
}
function bindArchive35(){
 const b=$('#archive35');
 if(b&&keepsake35)b.onclick=()=>showAlbum35(keepsake35,true)
}
function showAlbum35(e,archive){
 const path=Object.hasOwn(routeNames35,e.path)?routeNames35[e.path]:'北坡',
  point=(name,n,unit=' 次')=>'<div><dt>'+name+'</dt><dd>'+Math.max(0,Math.round(n)||0)+unit+'</dd></div>';
 $('#album35').hidden=false;
 $('#where35').textContent='第 '+(1+Math.floor(e.time/24))+' 天　'+timeStr(e.time)+'　·　'+path;
 $('#letter35').textContent=(e.letter?'爸，信我收到了。':'家里一切都好吗？')+
  (e.escapes?'从谷仓逃出来的时候，我以为再也见不到大伙了。':e.showers?'雨把衣服浇透了，走到这儿才觉得暖和。':'过了'+path+'，我又看见了咱们的蓝白旗。')+
  (e.empty?'枪没能带回来，大伙却只顾着给我盛汤。':'大伙挪了挪，给我空出了火堆旁的老位置。')+'我平安到了。';
 $('#counts35').innerHTML=point('走过',e.steps,' 米')+point('收集情报',e.intel,' 条')+point('地图标记',e.points,' 处')+
  point('遇雨',e.showers)+point('生火',e.fires)+point('吃过热饭',e.meals,' 顿')+
  point('被俘',e.captures)+point('逃脱',e.escapes)+point('击退守军',e.down,' 名');
 $('#storage35').textContent=archive?'上次归队的记录。本次旅程仍在继续。':practice35()?'本次为独立演练，正式存档不变。':
  canSave?'纪念册已保存在此浏览器。重新出发后可从时钟页回看。':'此浏览器暂时无法保存，离开前请保留纪念册截图。';
 $('#path35').innerHTML=sketch35(e);
 $('#repeat35').hidden=archive||!replay35;
 $('#again35').textContent=archive?'返回旅程':practice35()?'重新演练':'重新出发';
 $('#again35').onclick=archive?()=>{$('#album35').hidden=true;panelClose()}:newRun32;
 $('#album35').scrollTop=0;$('#caption35').focus()
}
function initReturn35(){
 try{keepsake35=JSON.parse(localStorage.getItem(SAVE+'.win35'))}catch{}
 $('#status').append($('#story35'));
 $('#story35').onclick=()=>{if(!locked()&&!isDead32())openIntel35()};
 // Give the score a second chance if a mobile browser required a tap.
 document.addEventListener('pointerdown',()=>{if(atHome35&&$('#score35').paused)syncMusic35()},{passive:true});
 $('#mute35').onclick=()=>{
  params.sound=!params.sound;
  if(params.sound)audioOn();if(bus)bus.gain.value=params.sound?.19:0;
  updateToggles();syncMusic35()
 };
 $('#repeat35').onclick=startFilm35;$('#skip35').onclick=restoreAlbum35;
 document.addEventListener('visibilitychange',()=>{
  if(arrival35)arrival35.last=null;
  syncMusic35()
 })
}
// Draw real samples on a north-up endpaper. Don't join teleports to the barn.
function sketch35(e){
 const xy=(x,z)=>[Math.round(196+x*1.85),Math.round(392+z*1.76)];
 const trail=(Array.isArray(e.trail)?e.trail:[]).filter(p=>Number.isFinite(p?.[0])&&Number.isFinite(p?.[1]));
 let route='',shore='',wood='',cottages='';
 for(const [i,p] of trail.entries()){
  const q=trail[i-1];route+=(!q||Math.hypot(q[0]-p[0],q[1]-p[1])>10?'M':'L')+xy(...p)
 }
 for(let x=-90;x<66;x+=2)shore+=(shore?' L':'M')+xy(x,river(x));
 for(const [x,z] of [[-60,-159],[-42,-167],[-45,-148],[-24,-151],[-27,-132],[-49,-120],[33,-168],[51,-133],[-61,-62],[44,-47],[51,-35],[-57,14],[-48,18],[39,17]]){
  wood+='<g transform="translate('+xy(x,z)+')"><path d="M0 -12L8 3H-8Z" fill="#5c8568" stroke="#597258"/><path d="M0 2V7" stroke="#805234" stroke-width="2"/></g>'
 }
 for(const [x,z] of [[-70,-12],[14,-6],[24,-9],[-8,-64],[11,-80],[23,-65],[34,-76]])
  cottages+='<g transform="translate('+xy(x,z)+')" stroke="#915437"><rect x="-8" y="-4" width="16" height="11" fill="#f1cf91"/><path d="M-10 -3L-1 -12L10 -3Z" fill="#b66545"/></g>';
 const start=trail.length?xy(...trail[0]):[196,420];
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 476" role="img" aria-label="旅程足迹">'+
 '<defs><pattern id="grid35" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M0 19V0H19" stroke="#a28252" stroke-width=".7" fill="none"/></pattern></defs>'+
 '<rect width="340" height="476" rx="6" fill="url(#grid35)" opacity=".33"/>'+
 '<path d="M19 126Q35 38 115 30T297 47Q365 94 281 166T39 174Z" fill="#9cae79" opacity=".36"/>'+
 '<path d="M28 392Q81 296 164 350T300 358L298 438Q130 525 28 392Z" fill="#ecbd5e" opacity=".4"/>'+
 '<path d="M92 132H300" stroke="#8a553a" stroke-width="4" stroke-dasharray="12 5"/>'+
 '<path d="M196 53V154Q192 194 207 255L209 311Q200 381 196 424" stroke="#dbb170" stroke-width="8" fill="none"/>'+
 '<path d="'+shore+'" stroke="#6aa8b6" stroke-width="12" opacity=".82" fill="none"/>'+
 bridges.map(b=>'<path d="M'+xy(b.x,b.z-6)+'v21" stroke="#896443" stroke-width="10"/>').join('')+
 wood+cottages+'<g fill="#664b32" font-size="14" font-weight="600"><text x="35" y="293">双溪河</text><text x="245" y="251">白石教堂</text><text x="33" y="401">西谷仓</text><text x="27" y="114">北坡</text><text x="228" y="447">风车麦田</text><text x="284" y="35">北</text><path d="M291 39L299 69L291 62L283 69Z"/></g>'+
 '<path fill="none" stroke="#fff7d3" stroke-width="6" d="'+route+'"/><path fill="none" stroke="#b34429" stroke-width="3.2" d="'+route+'" stroke-linecap="round" stroke-dasharray="5 5"/>'+
 '<circle cx="'+start[0]+'" cy="'+start[1]+'" r="5" fill="#d56042" stroke="#fff0bc" stroke-width="2"/>'+
 '<g transform="translate(185 16)">'+messageFlag35+'</g><text x="120" y="48" fill="#35676b" font-weight="bold" font-size="16">三连驻地</text></svg>'
}

// The browser, not the pressed buttons, owns the mouse-look session.
// A request can complete after a menu, blur or quick Alt release.
const pointer351={
 desktop:false,id:1,state:'free',ticket:0,alt:false,resume:false,age:0,denied:false
};
let mouseDrag=null;
function ownsMouse351(){return pointer351.state==='look'&&document.pointerLockElement===canvas}
function pointerMenu351(){return panel||guideUp||dressing||isDead32()}
function playMouse351(){return readied&&!document.hidden&&!pointerMenu351()&&!pointer351.alt}
function endMouseDrag(){
 const drag=mouseDrag;
 if(!drag)return;
 mouseDrag=null;
 if(drag.right)combat.aim=combat.steady=false;
 if(drag.id!=null&&canvas.hasPointerCapture?.(drag.id))canvas.releasePointerCapture(drag.id);
 if(!ownsMouse351())document.body.classList.remove('mouseLook')
}
function releasePointer351(){
 const p=pointer351;
 p.ticket++;p.state='free';p.alt=p.resume=false;
 document.body.classList.remove('mouseLook');
 endMouseDrag();
 if(document.pointerLockElement===canvas)document.exitPointerLock()
}
function pauseMouse351(){
 releasePointer351();releaseInput();
 if(routePlan){routePlan=null;still()}
 if(survey33){endSurvey33();return}
 if(task?.kind==='plot33'){cancelSketch33();return}
 if(!playMouse351()||task)return;
 panel='pause351';
 document.body.classList.remove('clean');
 $('#pausedTip351').textContent=pointer351.denied?'右键拖到边缘可持续转镜，方向键微调':'移动鼠标转镜　·　按住 Alt 使用光标';
 $('#retry351').hidden=!pointer351.denied||!canvas.requestPointerLock;
 $('#pause351').hidden=false;$('#continue351').focus()
}
function resumeMouse351(){
 if(panel!=='pause351')return;
 $('#pause351').hidden=true;panel=null;
 if(pointer351.denied)pointer351.state='fallback';
 else takeMouse351()
}
function takeMouse351(returning=false){
 const p=pointer351;
 if(!playMouse351()||p.state==='pending'||document.pointerLockElement)return;
 p.state='pending';p.age=0;p.resume=returning;
 const ticket=++p.ticket;
 const failed=()=>{if(p.ticket===ticket)deniedMouse351()};
 if(!canvas.requestPointerLock){failed();return}
 try{canvas.requestPointerLock()?.catch(failed)}catch{failed()}
}
function deniedMouse351(){
 const p=pointer351;
 if(p.state!=='pending')return;
 // Alt key-up may not qualify for activation. The next click only retries.
 if(p.resume){p.state='free';p.resume=false;return}
 p.state='fallback';p.denied=true;
 say('浏览器未锁定鼠标。按住右键拖到边缘可持续转镜，方向键也能调整。左键只射击。',5)
}
function changedMouse351(){
 const p=pointer351;
 if(document.pointerLockElement===canvas){
  if(p.state==='look')return;
  if(p.state!=='pending'||!playMouse351()){document.exitPointerLock();return}
  p.state='look';p.denied=p.resume=false;
  document.body.classList.add('mouseLook')
 }else if(p.state==='look'){
  // Escape may be eaten by the browser and never reach keydown.
  if(document.hidden||document.hasFocus?.()===false){releasePointer351();releaseInput()}
  else pauseMouse351()
 }
}
function pointerKey351(e){
 const p=pointer351;
 if(panel==='pause351'){
  if(e.code==='Escape'||e.code==='Enter'||e.code==='Space')resumeMouse351();
  e.preventDefault();return true
 }
 if(e.code==='Escape'&&!pointerMenu351()&&(p.state!=='free'||p.alt)){
  e.preventDefault();
  pauseMouse351();
  return true
 }
 if((e.code==='AltLeft'||e.code==='AltRight')&&playMouse351()){
  e.preventDefault();
  const resume=ownsMouse351()||p.state==='pending'||p.state==='fallback';
  releasePointer351();clearSight();p.alt=true;p.resume=resume;
  return true
 }
 return false
}
function restoreAlt351(){
 const p=pointer351;
 if(!p.alt)return;
 const resume=p.resume;p.alt=p.resume=false;
 if(!resume||!playMouse351())return;
 if(p.denied)p.state='fallback';
 else takeMouse351(true)
}
function pressMouse351(e){
 const p=pointer351;
 if(e.target!==canvas||e.sourceCapabilities?.firesTouchEvents||!playMouse351()||task||e.button!==0&&e.button!==2)return;
 e.preventDefault();p.desktop=true;awake();
 if(p.state==='free'){
  if(p.denied)p.state='fallback';
  else takeMouse351();
  return
 }
 if(!ownsMouse351()&&p.state!=='fallback')return;
 if(e.button===0){
  if(gunReady()&&!routePlan)requestShot();
  return
 }
 const fallback=p.state==='fallback';
 mouseDrag={right:gunReady()&&!routePlan,id:fallback?p.id:null,x:e.clientX,y:e.clientY,
  edgeX:0,edgeY:0,edgeTime:0};
 if(mouseDrag.right)setAim(true);
 if(fallback){
  try{canvas.setPointerCapture(p.id)}catch{}
  document.body.classList.add('mouseLook')
 }
}
function moveMouse351(e){
 const p=pointer351;
 if(!playMouse351())return;
 if(mouseDrag&&!(e.buttons&2))endMouseDrag();
 if(task||routePlan)return;
 let dx=e.movementX,dy=e.movementY;
 if(!ownsMouse351()){
  if(!mouseDrag||p.state!=='fallback')return;
  dx=e.clientX-mouseDrag.x;dy=e.clientY-mouseDrag.y;
  // Only an outward drag engages edge panning. Simply pressing the
  // button at a corner must leave the sight still, even at high zoom.
  const edge=(pos,span,delta,old)=>pos<=4?(delta<0?-1:delta>0?0:old):
    pos>=span-5?(delta>0?1:delta<0?0:old):0;
  const ex=edge(e.clientX,innerWidth,dx,mouseDrag.edgeX);
  const ey=edge(e.clientY,innerHeight,dy,mouseDrag.edgeY);
  if(ex!==mouseDrag.edgeX||ey!==mouseDrag.edgeY)mouseDrag.edgeTime=0;
  Object.assign(mouseDrag,{x:e.clientX,y:e.clientY,edgeX:ex,edgeY:ey})
 }
 rotateMouse351(e,dx,dy)
}
function rotateMouse351(e,dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 if(gunReady()){panSight(e,dx,dy);return}
 const sens=1.47/Math.max(400,Math.min(920,innerHeight));
 rig.targetRot-=dx*sens;
 rig.targetPitch=clamp(rig.targetPitch+dy*sens,indoors()?.24:-.187,indoors()?.92:1.095)
}
function wheel351(e){
 if(!readied||panel||guideUp||task||isDead32()||pointer351.alt||e.ctrlKey||!e.deltaY)return;
 e.preventDefault();
 const amount=clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1),-140,140);
 if(!gunReady()){zoomBy(Math.exp(amount*.00088));return}
 if(!combat.aim){
  rig.wanted=clamp(rig.wanted*Math.exp(amount*.00088),.74,1.33);return
 }
 const i=combat.weapon,step=[.1,.1,.25][i];
 lens351[i]=clamp(Math.round((lens351[i]-Math.sign(amount)*step)*100)/100,i===2?1.5:1,gunData().mag);
 $('#lens em').textContent=lens351[2]+'×';
 if(i!==2)note3('瞄准　'+lens351[i].toFixed(1)+'×',.85)
}
function pointerFrame351(dt){
 const p=pointer351;
 if((p.state!=='free'||p.alt)&&(pointerMenu351()||document.hidden))releasePointer351();
 if(p.state==='pending'&&(p.age+=dt)>3)deniedMouse351();
 const drag=mouseDrag;
 if(p.state==='fallback'&&drag&&(drag.edgeX||drag.edgeY)&&playMouse351()&&!task&&!routePlan){
  drag.edgeTime+=dt;
  const speed=sm(.07,.32,drag.edgeTime)*Math.max(400,Math.min(920,innerHeight))*dt;
  rotateMouse351({type:'mousemove'},drag.edgeX*speed,drag.edgeY*speed*.76)
 }
 if(panel!=='pause351'&&!$('#pause351').hidden)$('#pause351').hidden=true;
 const label=p.state==='look'?'移动转镜 · Alt 光标 · Esc 暂停':p.alt?'松开 Alt 返回':p.state==='pending'?'正在接管…':p.state==='fallback'?'右键拖动 · 方向键转镜':'点击接管视角';
 put('#turn351',p.desktop?label:'拖动转向');
 const hint=$('#mouseHint351');
 hint.hidden=!p.desktop||!!(pointerMenu351()||task||routePlan||survey33)||gunReady()&&innerWidth>850&&!combat.challenge&&!combat.glass||p.state==='look';
 if(!hint.hidden)put('#mouseHint351',label)
}
function bootPointer351(){
 const p=pointer351;
 p.desktop=!window.matchMedia?.('(pointer: coarse)').matches;
 $('#continue351').onclick=resumeMouse351;
 $('#retry351').onclick=()=>{p.denied=false;resumeMouse351()};
 document.addEventListener('pointerlockchange',changedMouse351);
 document.addEventListener('pointerlockerror',deniedMouse351);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releasePointer351()});
 window.addEventListener('pagehide',releasePointer351);
 window.addEventListener('mousedown',pressMouse351,true);
 window.addEventListener('mouseup',e=>{if(e.button===2)endMouseDrag()},true);
 window.addEventListener('mousemove',moveMouse351,true);
 window.addEventListener('contextmenu',e=>{
  if(e.target===canvas||ownsMouse351()||mouseDrag)e.preventDefault()
 });
 // Modal actions must release the HUD immediately even on a slow rendering frame.
 window.addEventListener('keydown',()=>{if(pointerMenu351())releasePointer351()});
 pointerFrame351(0)
}

// Grip checks use the solid surface in prop coordinates. Distances are in
// torso units, independent of camera zoom, avatar scale or preview angle.
function checkProps352(c,index,state,report){
 const {id,item}=c,u=index/(c.frames-1),p=fieldPose33,h=handScenes;
 const visible=o=>!!(o?.visible&&o.parent?.visible);
 const local=(o,j)=>o.worldToLocal(arms[j].paw.getWorldPosition(V()));
 const distance=(o,j,nearest)=>{
  const at=local(o,j);
  const a=torso.worldToLocal(o.localToWorld(at.clone()));
  const b=torso.worldToLocal(o.localToWorld(nearest(at)));
  return a.distanceTo(b)
 };
 const boxGap=(o,j,x,y,z)=>distance(o,j,v=>v.clamp(V(-x,-y,-z),V(x,y,z)));
 const axisGap=(o,j,lo,hi)=>distance(o,j,v=>V(0,clamp(v.y,lo,hi),0));
 const required=(o,start,end,name)=>{
  if(!visible(o)&&u>=start&&u<=end)report(3,name+'缺失');
  return visible(o)
 };
 // Paws have a skin radius of .113–.127 plus a narrow outline.
 const contact=(d,j,name)=>{
  if(!Number.isFinite(d)||d>.148)report(3,name+'脱手',arms[j].side)
 };
 if(id==='observe'&&u>.14&&u<.86){
  const palm=local(head,0);
  if(palm.z<eyes[0].position.z-.056||palm.y<eyes[0].position.y-.006||palm.x>-.22)
   report(3,'遮光手停在眼后或低于视线',-1)
 }
 if(['letter','map','plot','compass'].includes(id)){
  const dial=id==='compass',letter=id==='letter',plot=id==='plot';
  const o=dial?p.dial:letter?p.letter:p.book;
  const name=dial?'指北针':letter?'信笺':'地图';
  if(required(o,.29,.70,name)){
   for(const j of plot?[1]:[0,1]){
    if(dial)contact(distance(o,j,v=>{
     const k=Math.min(1,.2/Math.max(1e-6,Math.hypot(v.x,v.z)));
     return V(v.x*k,clamp(v.y,-.037,.058),v.z*k)
    }),j,name);
    else contact(letter?boxGap(o,j,.2485,.01,.2175):boxGap(o,j,.338,.048,.232),j,name)
   }
  }
  if(plot&&required(p.pen,.22,.76,'铅笔')){
   contact(axisGap(p.pen,0,.06,.455),0,'铅笔');
   if(u>.22&&u<.76){
    const tip=p.book.worldToLocal(p.pen.getWorldPosition(V()));
    if(tip.distanceTo(p.curve.getPointAt(sm(.218,.765,u)))>.012)report(3,'笔尖离开笔迹',-1)
   }
  }
 }
 if(id==='drink'||id==='eat'){
  const o=h[item]||h[id==='drink'?'water':'bread'];
  if(required(o,.25,.68,id==='drink'?'水壶':'食物')){
   // Food ranges from thin herb sprigs to bowls and a mug with a handle.
   // Check the actual mesh in torso space, including the visibility and
   // changing size of individual bites, rather than a generic box.
   const mouth=torso.worldToLocal(head.localToWorld(V(0,-.222,.427)));
   const points=[arms[0].paw.position,arms[1].paw.position,mouth];
   const gaps=[Infinity,Infinity,Infinity],at=V();
   const inverse=torso.matrixWorld.clone().invert();
   o.traverseVisible(node=>{
    if(!node.isMesh||node.material===outline)return;
    const matrix=new T.Matrix4().multiplyMatrices(inverse,node.matrixWorld);
    const vertices=node.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
     at.fromBufferAttribute(vertices,i).applyMatrix4(matrix);
     for(let j=0;j<3;j++)gaps[j]=Math.min(gaps[j],at.distanceToSquared(points[j]))
    }
   });
   for(let j=0;j<2;j++)contact(sqrt(gaps[j]),j,id==='drink'?'水壶':'食物');
   if(Math.abs(u-.5)<.015&&sqrt(gaps[2])>.085)report(3,'食物或杯口未触嘴')
  }
 }
 if(id==='pry32'&&item==='boards'&&required(h.iron32,.23,.77,'铁片'))
  contact(boxGap(h.iron32,0,.045,.027,.27),0,'铁片');
 if(id==='toss32'&&required(h.stone32,.22,.46,'石子')){
  const d=local(h.root,0).distanceTo(h.stone32.position);
  if(d<.105)report(3,'石子完全藏在手掌内',-1);
  if(d>.133+.102*h.stone32.scale.x)report(3,'石子提前脱手',-1)
 }
 if(id==='bag'&&required(h.bag,.32,.68,'行囊'))
  contact(boxGap(h.bag,0,.29,.17,.16),0,'行囊');
 if(id==='bandage'){
  if(required(h.bandage,.25,.65,'绷带卷'))contact(boxGap(h.bandage,0,.116,.077,.116),0,'绷带卷');
  if(required(h.wrap,.35,.8,'敷料')){
   const pt=torso.worldToLocal(h.wrap.getWorldPosition(V()));
   if(new T.Line3(arms[1].elbow,arms[1].paw.position).closestPointToPoint(pt,true,V()).distanceTo(pt)>.025)
    report(3,'敷料脱离手臂',1)
  }
 }
 if(id==='light'&&required(h.spark,.25,.68,'火柴'))contact(axisGap(h.spark,0,0,.2),0,'火柴');
 if(id==='cook'&&required(h.spoon,.30,.72,'木勺'))contact(axisGap(h.spoon,0,.70,1),0,'木勺')
}

// Hero-local rehearsal fixtures. Keep these reference volumes independent
// of the animated spoon, match and pry tool so a bad reach is measurable.
const stageMarks352={pot:[0,.93,1.58],stove:[-.10,.33,1.23],board:[-.24,1.04,1.15],
 drawer:[-.06,.29,.579],fruit:[-.30,.28,.68],
 drawerBase:[0,-.214,.041,1.29,.072,.601],slot:[0,0,.037]};
function checkSet352(c,index,state,report){
 const u=index/(c.frames-1),id=c.id,h=handScenes;
 const local=(o,p=V())=>hero.worldToLocal(o.localToWorld(p));
 if(id==='cook'&&h.root?.visible&&h.spoon?.visible){
  const centre=V(...stageMarks352.pot),tip=local(h.spoon).sub(centre);
  if(u>.295&&u<.726&&(Math.hypot(tip.x,tip.z)>.235||tip.y>.02||tip.y<-.16))report(3,'勺尖离开锅内',-1);
  const handle=local(h.spoon,V(0,1,0)).sub(centre);
  if(crossesPot352(tip,handle))report(3,'勺柄穿过锅沿',-1)
 }
 if(id==='light'&&u>.45&&u<.635){
  if(!h.ember.visible||local(h.ember).distanceTo(V(...stageMarks352.stove))>.153)report(3,'火柴未碰到引火物',-1)
 }
 if(id==='pry32'&&u>.20&&u<.81){
  const slot=V(...stageMarks352.board).add(V(...stageMarks352.slot));
  if(local(h.iron32,V(0,0,.3245)).distanceTo(slot)>.009)report(3,'撬尖离开木板槽',-1)
 }
 if(id==='search'){
  // Measure visible surface vertices, including the boot sole when
  // kneeling. A hand-centre-only volume misses the drawer bottom.
  const [x,y,z,w,b,d]=stageMarks352.drawerBase;
  const centre=V(...stageMarks352.drawer).add(V(x,y,z));
  const inverse=hero.matrixWorld.clone().invert(),pt=V();
  function penetrates(o){
   let hit=false;
   o.traverseVisible(m=>{
    if(hit||!m.isMesh||m.material===outline)return;
    const vertices=m.geometry.attributes.position;
    const matrix=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld);
    for(let i=0;i<vertices.count;i++){
     pt.fromBufferAttribute(vertices,i).applyMatrix4(matrix).sub(centre);
     if(Math.abs(pt.x)<w/2-.002&&Math.abs(pt.y)<b/2-.002&&Math.abs(pt.z)<d/2-.002){hit=true;break}
    }
   });
   return hit
  }
  for(const leg of legs)if(penetrates(leg.foot))report(1,'靴子穿入抽屉底板',leg.side);
  for(const a of arms)if(penetrates(a.paw))report(1,'手掌穿入抽屉底板',a.side);
  if(h.root.visible&&h.wood.visible&&penetrates(h.wood))report(1,'木柴穿入抽屉底板',-1)
 }
 if(id==='search'&&u>.25&&u<.53){
  for(const a of arms){
   const pt=local(a.paw).sub(V(...stageMarks352.drawer));
   if(Math.abs(pt.x)>.574||Math.abs(pt.z)>.26||pt.y<-.09||pt.y>.21)report(3,'手未伸入抽屉',a.side)
  }
 }
 if(id==='pick'&&u>.34&&u<.43){
  if(!h.apple.visible||local(h.apple).distanceTo(V(...stageMarks352.fruit))>.075)report(3,'采集点偏离苹果',-1)
 }
}

// Include the whole approach and recovery. The bowl can be inside the pot
// even when the shaft reaches it through the wall. Allow for shaft radius.
function crossesPot352(tip,end,inner=.293,outer=.333,lip=.039){
 const axis=end.clone().sub(tip);
 const steps=Math.max(1,Math.ceil(axis.length()/.02));
 for(let k=0;k<=steps;k++){
  const f=k/steps,y=tip.y+axis.y*f;
  if(y>lip+.026||y<-.39)continue;
  const radius=Math.hypot(tip.x+axis.x*f,tip.z+axis.z*f);
  if(radius>inner-.026&&radius<outer+.026)return true
 }
 return false
}

// Run the same geometric tests on the studio, game and previous release.
// The receiver is a merged mesh. Cache its actual upper vertices, excluding
// the ink outline, and test against the radial profile of the rabbit's chin.
const sightVertices352=new WeakMap();
function clipsChin352(model){
 const mesh=model.children[0],geo=mesh.geometry;
 let probes=sightVertices352.get(geo);
 if(!probes){
  const pos=geo.attributes.position;
  probes=[];
  for(let i=0;i<pos.count;i++)
   if(pos.getY(i)>.11)probes.push(V().fromBufferAttribute(pos,i));
  sightVertices352.set(geo,probes)
 }
 const toFace=face.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
 const p=V(),rings=face.geometry.parameters.points;
 for(const v of probes){
  p.copy(v).applyMatrix4(toFace);
  if(p.y<=rings[0].y||p.y>=rings[rings.length-1].y)continue;
  let k=1;while(k<rings.length-1&&rings[k].y<p.y)k++;
  const a=rings[k-1],b=rings[k],r=mix(a.x,b.x,(p.y-a.y)/(b.y-a.y));
  // Allow contact and the slight difference between lathed and faceted skin.
  if(Math.hypot(p.x,p.z/.9)+.012<r)return true
 }
 return false
}
function checkWeapon352(c,index,state,report){
 if(!gun.visible||!fieldKit){if(c.group===2)report(3,'手持武器缺失');return}
 const k=fieldKit,i=combat.weapon,model=k.models[i],load=combat.reloadU,bolt=combat.boltU;
 const at=(node,p)=>torso.worldToLocal(node.localToWorld(p));
 const [right,left]=state.hands;
 if(c.group===2){
  const anchor=(paw,pt)=>gun.worldToLocal(torso.localToWorld(paw.clone())).distanceTo(pt);
  if((bolt<=0||bolt>=1)&&(!i||load<=.742||load>=.992)&&anchor(right,V(-.049,!i?-.046:-.034,0))>.018)
   report(3,'右手脱离枪托',-1);
  if(combat.drawU<0&&(!motion.run||i)&&Math.max(motion.armed,motion.aim)>=.69&&(load<.094||load>=(i?.80:.98))&&anchor(left,!i?V(.158,-.106,.081):V(.117,-.066,i===2?.181:.212))>.018)
   report(3,'左手脱离枪托',1)
 }
 if(i===2){
  if(clipsChin352(model))report(1,'瞄准镜穿入脸部');
  if(motion.aim>.97&&load<0&&bolt<0&&combat.drawU<0){
   const eye=model.worldToLocal(eyes[0].getWorldPosition(V()));
   const ocular=k.ocular||V(0,.234,-.211);
   if(Math.hypot(eye.x-ocular.x,eye.y-ocular.y)>.11||eye.z>ocular.z+.015||eye.z<ocular.z-.26)
    report(3,'眼睛未对准目镜',-1)
  }
 }
 if(load>.22&&load<.75){
  const mag=k.mags[i].mag,local=mag.worldToLocal(arms[1].paw.getWorldPosition(V()));
  const g=mag.children[0].geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  if(!mag.visible||g.boundingBox.distanceToPoint(local)>.13)report(3,'左手脱离弹匣',1)
 }
 // Contact is required through both strokes. Test the moving knob rather
 // than the centre of the weapon, and use the slide on a pistol.
 if(load>=.82&&load<=.885){
  if(!i){
   if(left.distanceTo(at(k.slide,V(.068,.146,.046)))>.136)report(3,'左手未握套筒',1)
  }else{
   const knob=at(k.bolts[i],V(-.117,0,0));
   if(right.distanceTo(knob)>.164)report(3,'换弹未握拉柄',-1)
  }
 }
 if(i&&bolt>=.145&&bolt<=.86&&right.distanceTo(at(k.bolts[i],V(-.117,0,0)))>.164)
  report(3,'右手未握拉柄',-1)
}

// Preserve speed while keeping the stance inside the short-legged rig's
// reach. At sprint speed a shorter plant leaves a distinct flight interval.
function stepSupport352(run){
 return mix(.68,.625,run)/mix(1.36,2.84,run)
}
const loopClip352=c=>['idle','walk','run','sneak','march'].includes(c.id);
// The rig scales with the body profile. Measure actual centres, not mesh
// extents (knees and boots overlap at their hems). Keep one anchor for
// each uninterrupted plant and one independent snapshot for loop closure.
function checkStride352(c,index,state,prior,report){
 const delta=prior?.id===c.id?index-prior.index:0;
 const contiguous=delta===1;
 const len=.255*(1-.222*body.amount);
 state.knees=[];state.contacts=[];
 for(const [j,leg] of legs.entries()){
  const side=leg.side,label=side<0?'右':'左';
  const foot=state.ankles[j];
  const knee=leg.calf.position.clone().multiplyScalar(2).sub(foot);
  const hip=leg.thigh.position.clone().multiplyScalar(2).sub(knee);
  state.knees.push(knee);
  for(const [end,name] of [[hip,'大腿'],[foot,'小腿']]){
   if(Math.abs(knee.distanceTo(end)-len)>.003)report(2,label+name+'伸缩',side)
  }
  // Use actual sole clearance on both frames. A slowing stride may
  // release its trailing boot before the nominal support interval ends.
  if(delta>0&&delta<=3&&motion.move>.001&&state.plant[j]<.035&&prior.plant[j]<.035){
   const offset=side===1?.5:0,from=(prior.phase+offset)%1,to=(state.phase+offset)%1;
   if(to>from&&to<stepSupport352(motion.run)){
    const stride=mix(1.36,2.84,motion.run)*(1-.32*motion.low)*(1-.222*body.amount);
    const travel=contiguous&&motion.advance>0?motion.advance:stride*(to-from);
    if(Math.abs(foot.z-prior.ankles[j].z+travel)>.012)report(2,label+'支撑脚滑移',side)
   }
  }
  // A stationary planted boot cannot move a fraction each frame until
  // it has slid a full boot length. Reset only after the sole lifts.
  const planted=motion.move<.001&&state.plant[j]<.035;
  const anchor=planted?((contiguous&&prior.contacts?.[j])||foot.clone()):null;
  state.contacts.push(anchor);
  if(anchor&&Math.hypot(anchor.x-foot.x,anchor.z-foot.z)>.018)report(2,label+'脚原地滑移',side);
  if(contiguous&&prior.knees&&prior.knees[j].distanceTo(knee)>.235)report(4,label+'膝跳变',side)
 }
 if(!loopClip352(c))return;
 const gait=c.id!=='idle';
 state.loopStart=index===0?{
  phase:state.phase,eyes:eyes.map(e=>e.scale.y),ears:ears.map(e=>e.quaternion.clone()),
  ankles:state.ankles,head:head.quaternion.clone(),hands:state.hands
 }:contiguous?prior.loopStart:null;
 const first=state.loopStart;
 if(index!==c.frames-1||!first)return;
 if(gait){
  const delta=(first.phase-state.phase+1)%1;
  const normal=(state.phase-prior.phase+1)%1;
  if(delta<.001||first.ankles.every((p,j)=>p.distanceTo(state.ankles[j])<.001))report(4,'步态首尾重复');
  else if(Math.abs(delta-normal)>.002)report(4,'步态接缝变速')
 }
 if(first.eyes.some((scale,i)=>Math.abs(scale-eyes[i].scale.y)>.12))report(4,'眼睑循环跳变');
 if(first.ears.some((q,i)=>q.angleTo(ears[i].quaternion)>(gait?.111:.04)))report(4,'耳朵循环跳变');
 if(first.head.angleTo(head.quaternion)>.09)report(4,'头部循环跳变');
 if(first.hands.some((p,j)=>p.distanceTo(state.hands[j])>.19))report(4,'手部循环跳变')
}

// Interpolate in torso space after the gameplay controllers have decided who
// owns each hand. An interruption starts from the last *rendered* pose.
// This never delays aiming, changes the reticle, consumes inputs or edits saves.
const liveHands352={};
function finishHands352(cache,seconds){
 const armed=gun.visible,key=armed?'gun':panel==='bag'?'bag':'free';
 if(cache.owner!==life||seconds>.18){
  cache.owner=life;cache.previous=cache.source=null
 }
 // A number key can abort a magazine or bolt stroke without changing the
 // hand owner. Carry the previous grip through just the lowering phase.
 const abort=armed&&cache.working&&combat.drawU>=0;
 cache.working=armed&&(combat.reloadU>=0||combat.boltU>=0);
 if(cache.previous&&(key!==cache.key||abort)){
  cache.source=cache.previous;
  cache.elapsed=0;
  cache.duration=abort?.206:armed?.33:key==='bag'?.27:.23
 }
 cache.key=key;
 if(cache.source){
  cache.elapsed+=seconds;
  const w=sm(0,cache.duration,cache.elapsed);
  if(w>=1)cache.source=null;
  else{
   const delta=V();
   for(const [i,a] of arms.entries()){
    const start=cache.source[i],target=a.paw.position.clone();
    const from=start.tip.clone(),point=from.lerp(target,w);
    // Keep the wrists out in front as the supporting paw leaves the stock.
    const arc=sin(w*PI);
    point.x+=a.side*.062*arc;point.z+=.08*arc;
    const pole=start.pole.clone().lerp(a.elbow.clone().sub(a.shoulder),w);
    pole.x+=a.side*.093*arc;
    const shoulder=start.shoulder.clone().lerp(a.shoulder,w);
    solveArm352(a,shoulder,point,pole);
    if(!i)delta.subVectors(a.paw.position,target)
   }
   // A drawn weapon moves with the trigger hand even during a cancelled draw.
   if(armed)gun.position.add(delta)
  }
 }
 cache.previous=arms.map(a=>({tip:a.paw.position.clone(),shoulder:a.shoulder.clone(),pole:a.elbow.clone().sub(a.shoulder)}))
}

// A directed cut may be scrubbed backwards, sampled out of order by the
// checker, or played at low FPS. Reconstruct the short warm-up when needed.
let chain352=null;
function sampleChain352(c,index){
 const key=[c.id,wearing.hat,wearing.coat,wearing.bag].join('/');
 if(chain352?.key!==key||index!==chain352.next){
  chain352={key,next:0};
  Object.assign(fieldPose33,{owner:life,kind:null,rise:0,age:0,progress:0});
  handScenes.bagPose=null;
  Object.assign(motion,{x:0,z:0,p:0,t:0,move:0,run:0,low:0,aim:0,armed:0})
 }
 const step=()=>({lift:0,slope:0,roll:0});
 while(chain352.next<=index){
  const n=chain352.next++,t=n/30,dt=1/30;
  const patrol=c.id==='watch352',stride=c.id==='pace352',medic=c.id==='medic352',drill=c.id==='service352';
  const observe=patrol&&n>=18&&n<89;
  const carry=drill||patrol&&!observe;
  const move=stride&&n>5&&n<118,run=move&&n>=33&&n<70,low=stride&&n>=82&&n<132;
  const reload=drill&&n>=39&&n<111?(n-39)/72:-1;
  const aim=drill&&n>=10&&n<131&&reload<0?1:carry?.5:0;
  const inputs={move:+move,run:+run,low:+low,aim,armed:carry?.77:run?.74:0,carry,kit:true,turn:0,step};
  if(!n)Object.assign(motion,{aim,armed:inputs.armed});
  Object.assign(combat,{weapon:1,primary:1,boltU:-1,reloadU:reload,drawU:-1,elevation:0,kick:drill&&n>=27?Math.exp(-(n-27)*.63):0});
  rig.pitch=.09;clock=t;
  pose(dt,inputs);
  const bag=medic&&n<37,wrap=medic&&!bag&&n<105;
  gesture(bag?'bag':wrap?'bandage':null,bag?Math.min(.5,n/86):wrap?(n-36)/68:0,wrap?'bandage':null,t,0,1.6);
  frameFieldPose33(dt,observe?'observe':null,0);
  finishHands352(chain352,dt);
  hero.updateWorldMatrix(true,true)
 }
}

// The studio and headless checker sample the production rig. Times are
// integral, 30 frames per second, so scrubbing never depends on render FPS.
const clips351=[
 ['观察','observe',90,0],['读信','letter',51,0],['查看地图','map',90,0],['指北针','compass',85,0],['蹲下速写','plot',96,0],
 ['站立','idle',96,1],['行走','walk',66,1],['奔跑','run',58,1],['蹲伏','duck',78,1],['蹲行','sneak',54,1],
 ['手枪','pistol',72,2],['步枪','rifle',72,2],['狙击瞄准','scope',80,2],['步枪射击','fire',60,2],['换弹','reload',72,2],['拉栓','bolt',23,2],['持枪行走','march',66,2],
 ['包扎','bandage',80,3,'bandage'],['进食','eat',78,3,'bread'],['喝水','drink',72,3,'water'],['打开行囊','bag',90,3],
 ['采集','pick',65,3,'apple'],['搜寻','search',92,3,'wood'],['生火','light',88,3],['搅拌浓汤','cook',114,3],['撬开木板','pry32',90,3,'boards'],['投掷石子','toss32',51,3],
 ['手枪换弹','reloadPistol',45,2],['狙击枪换弹','reloadScope',96,2],
 ['持枪与观察','watch352',120,4],['行走跑蹲','pace352',150,4],['行囊与包扎','medic352',117,4],['射击与换弹','service352',144,4]
].map(([label,id,frames,group,item])=>({label,id,frames,group,item}));
const clip351=id=>clips351.find(c=>c.id===id);
function sampleClip351(c,index){
 if(c.group===4)return sampleChain352(c,index);
 chain352=null;
 const {id,group,item,frames}=c;
 // Only one side of a loop owns its seam. Non-loops keep the last pose.
 const periodic=loopClip352(c);
 const u=clamp(index/(frames-(periodic?0:1)),0,1),t=u*frames/30;
 const loop=id==='run'?4:id==='sneak'?2:3;
 const move=+['walk','run','sneak','march'].includes(id),run=+(id==='run');
 const low=id==='duck'?sm(0,.24,u)*sm(1,.78,u):+(id==='sneak');
 const carry=group===2;
 const aim=carry?(id==='march'?.5:id==='fire'?1:sm(.05,.31,u)*sm(.97,.79,u)):0;
 const armed=carry?.77:run*.74,weapon=id==='pistol'||id==='reloadPistol'?0:id==='scope'||id==='bolt'||id==='reloadScope'?2:1;
 const kick=uid=>u<uid?0:Math.exp(-22*(u-uid));
 Object.assign(combat,{weapon,primary:weapon===2?2:1,reloadU:id.startsWith('reload')?u:-1,
  drawU:-1,boltU:id==='bolt'?u:-1,elevation:0,kick:id==='fire'?kick(.23)+kick(.68):0});
 const state={move,run,low,armed,aim,carry,kit:true,turn:0,step:()=>({lift:0,slope:0,roll:0})};
 if(periodic)state.loopPhase=u*TAU;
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
  if(Math.abs(upper-.255)>.003||Math.abs(fore-.266)>.003)
   report(0,which+'臂长度异常',side);
  if(drift>.151)report(0,which+'肩偏移',side);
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
  // Sample the actual boot sole, not the ankle centre.
  const base=l.foot.children[0],pos=base.geometry.attributes.position;
  let bottom=Infinity;
  for(let n=0;n<pos.count;n++)bottom=Math.min(bottom,V().fromBufferAttribute(pos,n).applyMatrix4(base.matrix).applyMatrix4(l.foot.matrix).y);
  state.plant.push(bottom);
  if(bottom<-.038)report(2,which+'脚陷入地面',side);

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
   const meal=hand[c.item]||(id==='drink'?hand.water:hand.bread);
   if(!meal?.visible||meal.getWorldPosition(V()).distanceTo(arms[1].paw.getWorldPosition(V()))>.34)report(3,'食物或水壶脱手')
  }
 }
 checkProps352(c,index,state,report);
 checkSet352(c,index,state,report);
 checkStride352(c,index,state,prior,report);
 checkWeapon352(c,index,state,report);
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

// Studio only. Model the interaction surfaces in local units and keep them
// separate from campaign props. A transparent cutaway avoids hiding the paws.
function rehearsal352(){
 const marks=stageMarks352,root=group(hero),wood=0xba7241,edge=0x6e402e,iron=0x46535d,gold=0xe6ab51;
 root.name='交互参照物';
 const at=key=>group(root,...marks[key]);
 const stove=at('stove'),pan=at('pot'),drawer=at('drawer'),board=at('board'),fruit=at('fruit');
 const flight=group(root);
 const sets={light:stove,cook:pan,search:drawer,pry32:board,pick:fruit,toss32:flight};
 for(const pit of [stove,pan]){
  const y=pit===stove?-.33:-.93;
  for(let j=0;j<10;j++){
   const a=j/10*TAU;
   oval(pit,j%2?0x847972:0x9c8d7a,.4*cos(a),y+.081,.39*sin(a),.153,.104,.145,.006)
  }
  for(let j=0;j<3;j++){
   const log=group(pit,0,y+.128+j*.057,0);log.rotation.y=(j-1)*1.05;
   const trunk=mesh(log,new T.CylinderGeometry(.074,.073,.64,10),edge,.005);trunk.rotation.z=PI/2;
   for(const s of [-1,1])oval(log,0xe4ad65,.32*s,0,0,.008,.056,.056,0)
  }
 }
 const flames=[pan,stove].map(pit=>{
  const g=group(pit,0,pit===pan?-.64:-.045,.032);
  for(let i=-1;i<=1;i++){
   const fire=mesh(g,new T.ConeGeometry(.123,i?.29:.417,7),i?0xf48136:0xffb331,0);
   fire.position.set(.122*i,.101,.035*i);fire.rotation.z=-.263*i
  }
  return g
 });
 turned(pan,iron,[[0,-.39],[.23,-.36],[.325,-.21],[.333,.029],[.293,.039],[.28,-.17],[0,-.29]],1,.007);
 turned(pan,0xe5a341,[[0,-.042],[.289,-.04],[.289,-.011],[0,-.01]],1,0);
 for(const s of [-1,1]){
  box(pan,iron,s*.348,-.045,0,.191,.038,.136,.016);
  const leg=box(pan,iron,s*.288,-.6,.035,.069,.642,.071);
  leg.rotation.z=s*.16
 }
 for(let i=0;i<6;i++){
  oval(pan,i%2?0x93ac50:0xf7da93,.213*cos(i*1.047),-.005,.213*sin(i*1.047),.043,.018,.036,.002)
 }
 // Low open drawer, brass pull and the back of the cabinet.
 // The near edge clears the toes. Leave room below the deepest reach
 // for the knuckles and the bundle of wood on its way out.
 box(drawer,wood,...marks.drawerBase,.018);
 for(const s of [-1,1])box(drawer,edge,.616*s,-.104,0,.047,.191,.679);
 box(drawer,wood,0,-.11,.349,1.28,.233,.072);
 box(drawer,gold,0,-.085,.409,.22,.049,.06);
 box(drawer,edge,0,-.018,.595,1.31,.54,.41,.026);
 box(drawer,wood,0,.255,.595,1.402,.084,.513,.018);
 for(const s of [-1,1]){
  box(drawer,0xd79351,.335*s,-.01,.811,.615,.351,.04);
  oval(drawer,gold,.33*s,.014,.849,.054,.053,.044,.003)
 }
 // Two short planks and a nail. Show the fulcrum without a solid barn wall.
 for(let j=0;j<2;j++){
  const post=group(board,-.38+.875*j,-.386,.125);
  box(post,edge,0,0,0,.127,1.32,.122,.016)
 }
 const slat=group(board);
 // A recessed steel strike plate and cheeks around the pry slot.
 box(board,edge,0,0,marks.slot[2]+.027,.242,.144,.054,.009);
 for(const side of [-1,1]){
  box(board,iron,side*.097,0,.017,.047,.181,.053,.009);
  oval(board,gold,side*.097,0,-.015,.013,.013,.009,.002)
 }
 for(const s of [-1,1]){
  box(s<0?board:slat,wood,.043,s*.161,.04,1.112,.225,.074,.014);
  for(const x of [-.386,.48])oval(s<0?board:slat,iron,x,s*.143,.083,.029,.03,.019,.003)
 }
 for(const x of [-.53,.24,.51]){
  oval(fruit,0x8eae59,x,-.227,.067,.21,.061,.169,.004)
 }
 const apple=handScenes.apple.clone();fruit.add(apple);apple.scale.setScalar(.86);
 const pebble=handScenes.stone32.clone();flight.add(pebble);pebble.visible=true;pebble.scale.setScalar(1);
 // Build each station once. Update visibility and joint poses on seek.
 let enabled=true;
 const update=(c,index)=>{
  const u=index/(c.frames-1);
  root.visible=enabled&&!!sets[c.id];
  if(!root.visible)return;
  for(const [id,node] of Object.entries(sets))node.visible=c.id===id;
  apple.visible=!handScenes.apple.visible&&u<.38;
  flames[1].visible=u>.483;
  flames.forEach((g,i)=>g.scale.y=(i?sm(.48,.75,u):1)*(.93+.16*sin(u*39)));
  slat.rotation.x=-.22*sm(.53,.85,u);
  flight.visible=c.id==='toss32'&&u>=.49;
  if(flight.visible){
   const f=(u-.49)/.51;
   pebble.position.set(-.756+.62*f,1.085*(1-f)+2.28*f*(1-f)+.09*f,.442+1.64*f)
  }
 };
 return {root,update,toggle(){return enabled=!enabled}}
}

// A separate boot path. No village generation, player input, clocks or save handling.
function bootStudio351(){
 document.body.classList.add('studioMode351');
 document.title='归途 · 角色动作检验场 P3.5.3';
 const studio=$('#studio351'),host=$('#canvasHost351');
 studio.hidden=false;host.append(canvas);
 window.removeEventListener?.('resize',fit);
 initArmory();initGestures();setLook32(defaults);
 const station=rehearsal352();
 const world351=new T.Scene();
 world351.add(hero,sun,sky);sun.intensity=.68;sky.intensity=.56;sun.position.set(-4,6,3.5);
 // A small enamel turntable, engraved ticks and contact shadows.
 const base=group(world351);
 const disc=(rad,h,y,col)=>{
  const o=new T.Mesh(new T.CylinderGeometry(rad,rad,h,96),new T.MeshLambertMaterial({color:col}));
  o.position.y=y;base.add(o);return o
 };
 disc(1.74,.15,-.161,0x634932);disc(1.77,.05,-.092,0xf2c078);
 disc(1.735,.07,-.041,0xffe0a5);
 const ring=(rad,thickness,y,color)=>{
  const o=new T.Mesh(new T.RingGeometry(rad-thickness,rad,112),new T.MeshBasicMaterial({color}));
  o.rotation.x=-PI/2;o.position.y=y;base.add(o)
 };
 ring(1.69,.012,-.004,0xb99d66);ring(1.51,.012,-.004,0xc5a675);
 const ticks=[];
 for(let i=0;i<72;i++){
  const t=i*TAU/72;
  for(const r of [i%6?1.605:1.54,1.66])ticks.push(sin(t)*r,-.003,cos(t)*r)
 }
 const tg=new T.BufferGeometry();
 tg.setAttribute('position',new T.Float32BufferAttribute(ticks,3));
 base.add(new T.LineSegments(tg,new T.LineBasicMaterial({color:0xb39661})));
 const texture=document.createElement('canvas');texture.width=texture.height=96;
 const ctx=texture.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'#422811b8');g.addColorStop(.56,'#5133195c');g.addColorStop(1,'#55422b00');ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const shadowMap=new T.CanvasTexture(texture);
 function blot(x,y,z,w,l,o){
  const m=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:o,depthWrite:false}));
  m.rotation.x=-PI/2;m.position.set(x,y,z);base.add(m);return m
 }
 blot(.12,-.26,-.08,5.35,4.53,.88);blot(.11,.001,-.15,2.3,1.6,.48);
 const feet=legs.map(()=>blot(0,.003,0,.68,.91,.63));
 const bones=group(world351);
 const bead=new T.SphereGeometry(.034,10,8),tube=new T.CylinderGeometry(.013,.013,1,8);
 const link=()=>{const pair=[tube,bead,bead].map(geo=>{
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({depthTest:false,depthWrite:false,transparent:true}));
  m.renderOrder=geo===bead?23:22;bones.add(m);return m
 });return pair};
 const links=Array.from({length:8},link);
 function overlay(report){
  report.lines.forEach(({a,b,side,leg},i)=>{
   const [m,start,end]=links[i],dir=b.clone().sub(a);
   m.position.lerpVectors(a,b,.5);m.scale.y=dir.length();m.quaternion.setFromUnitVectors(Y,dir.normalize());
   start.position.copy(a);end.position.copy(b);
   const hot=report.issues.some(p=>(!p.side||p.side===side)&&(p.category===2?leg:!leg));
   m.material.color.setHex(hot?0xd8281a:side<0?0x047e84:0xdc5319);
   for(const dot of [start,end])dot.material.color.setHex(hot?0xff4632:side<0?0x66ffff:0xffd267)
  })
 }
 const ico=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 const btn=(html,attr='')=>'<button '+attr+'>'+html+'</button>';
 const flag=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
 let cat=0,c=clips351[0],index=35,playing=true,speed=1,elapsed=0,prior=null,dirty=true,
  yaw=-.55,pitch=.187,zoom=1,seq=0,lastTime=null,scanning=false,report={};
 let triple=false,advance=false;
 const categories=['探索','移动','战斗','生存','连续动作'],angles=[['正面',0],['侧面',-PI/2],['背面',PI],['斜侧',-.55]];
 const two=n=>String(n).padStart(2,'0');
 const wardrobe351=[defaults,{...defaults,hat:1,coat:1,bag:1,scarf:1},{...defaults,hat:2,scarf:3,bag:2,coat:3},{...defaults,coat:2,scarf:1}];
 $('#total351').textContent=clips351.length+' 项';
 $('#categories351').innerHTML=categories.map((n,j)=>btn(n,'id="cat351-'+j+'"')).join('');
 $('#views351').innerHTML=angles.map(([n],j)=>btn(n,'id="view351-'+j+'"')).join('');
 const refreshViews=()=>angles.forEach((v,i)=>flag('#view351-'+i,!triple&&Math.abs(vAngle(v[1]-yaw))<.02));
 angles.forEach(([n,angle],j)=>$('#view351-'+j).onclick=()=>{
  multi(false);yaw=angle;zoom=1;pitch=.187;dirty=true;refreshViews()
 });
 function multi(value){
  triple=value;
  $('#heads352').hidden=!triple;
  flag('#multi352',triple);
  refreshViews();dirty=true
 }
 $('#multi352').onclick=()=>multi(!triple);
 $('#set352').onclick=()=>{flag('#set352',station.toggle());dirty=true};
 $('#auto352').onclick=()=>{advance=!advance;flag('#auto352',advance);if(advance)setPlaying(true)};
 function setPlaying(on){
  playing=on;lastTime=null;
  $('#play351').setAttribute('aria-label',on?'暂停':'播放');
  $('#play351').innerHTML=ico(on?'M6 4H10V20H6ZM14 4H18V20H14Z':'M6 3L21 12 6 21Z');
  $('#live351').textContent=on?'实时':'定格'
 }
 function seek(i){
  setPlaying(false);index=(i+c.frames)%c.frames;
  elapsed=0;prior=null;dirty=true
 }
 function choose(entry,frame){
  c=entry;cat=c.group;prior=null;elapsed=0;dirty=true;
  $('#clipName351').textContent=c.label;
  $('#set352').hidden=!['cook','light','toss32','pick','pry32','search'].includes(c.id);
  $('#clipNo351').textContent=categories[cat]+'  /  '+(c.frames/30).toFixed(2)+' 秒';
  $('#frame351').max=c.frames-1;
  if(frame!==undefined)seek(frame);else{index=Math.floor(c.frames*.42);setPlaying(true)}
  list()
 }
 function list(){
  const box=$('#clipList351'),scroll=box.scrollTop,x=box.scrollLeft;
  const entries=clips351.filter(v=>v.group===cat);
  box.innerHTML=entries.map(v=>{
   const result=report[v.id];
   return btn('<b>'+two(clips351.indexOf(v)+1)+'</b>'+v.label+'<i class="'+(result?.first?'warn351':'')+'">'+(result?.first?'!':result?'✓':v===c?'›':'')+'</i>',
     'id="clip351-'+v.id+'" aria-pressed="'+(v===c)+'" aria-label="'+v.label+'"')
  }).join('');
  for(const entry of entries)$('#clip351-'+entry.id).onclick=()=>choose(entry);
  categories.forEach((n,j)=>flag('#cat351-'+j,j===cat));
  box.scrollTop=scroll||0;box.scrollLeft=x||0
 }
 categories.forEach((n,j)=>$('#cat351-'+j).onclick=()=>{
  if(cat!==j){
   $('#clipList351').scrollLeft=$('#clipList351').scrollTop=0;
   choose(clips351.find(v=>v.group===j))
  }
 });
 function resetReport(){
  report={};seq++;scanning=false;
  $('#report351').innerHTML='<b>拖动旋转 · 滚轮缩放</b><br>空格暂停，方向键逐帧查看。<br>「三视图」同步查看三个角度。<br>「场景」切换抽屉、营火等参照物。';
  $('#scan351').disabled=false;
  $('#scan351').innerHTML=ico('M2 8V3H7M17 3H22V8M22 16V21H17M7 21H2V16M7 12L10 15L17 8')+'检查全部动作';
  list()
 }
 $('#look351').onchange=()=>{
  setLook32(wardrobe351[$('#look351').selectedIndex]);prior=null;
  resetReport();dirty=true
 };
 function closeReport(token){
  if(token!==seq)return;
  scanning=false;
  const summary=Object.values(report);
  const issues=summary.filter(r=>r.frames);
  const total=clips351.reduce((s,c)=>s+c.frames,0);
  $('#report351').innerHTML='<b>'+summary.length+' 个动作 · '+total+' 帧</b><br>'+
   (issues.length?issues.map(r=>btn(clip351(r.id).label+' · '+r.first.note+' · 第 '+(r.first.index+1)+' 帧','id="jump351-'+r.id+'"')).join(''):'逐帧检查完成，未触发异常规则。');
  for(const r of issues)$('#jump351-'+r.id).onclick=()=>{choose(clip351(r.id),r.first.index);showBones(true)};
  $('#scan351').disabled=false;$('#scan351').textContent='重新检查';
  list()
 }
 $('#scan351').onclick=()=>{
  if(scanning)return;
  scanning=true;report={};const token=++seq;
  $('#scan351').disabled=true;
  $('#report351').textContent='正在检查臂长、关节、道具接触与动作连续性…';
  let pos=0;
  function work(){
   if(token!==seq)return;
   const clip=clips351[pos++];
   report[clip.id]=inspectClip351(clip);
   // Batch samples must never become the visible pose.
   sampleClip351(c,index);prior=null;dirty=true;
   $('#scan351').textContent='检查中　'+pos+' / '+clips351.length;
   if(pos<clips351.length)setTimeout(work,0);else closeReport(token)
  }
  setTimeout(work,0)
 };
 function showBones(on){bones.visible=on;flag('#bones351',on);dirty=true}
 $('#bones351').onclick=()=>showBones(!bones.visible);
 $('#play351').onclick=()=>setPlaying(!playing);
 $('#prior351').onclick=()=>seek(index-1);
 $('#next351').onclick=()=>seek(index+1);
 $('#speed351').onchange=e=>speed=+e.target.value;
 $('#frame351').oninput=e=>seek(+e.target.value);
 const drawer=$('#audit351'),expand=$('#audit351 h2');
 expand.setAttribute('role','button');expand.tabIndex=0;
 expand.onclick=()=>{drawer.classList.toggle('expanded351');expand.setAttribute('aria-expanded',String(drawer.classList.contains('expanded351')))};
 window.onkeydown=e=>{
  if(e.target?.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Enter'&&e.target===expand){expand.onclick();return}
  if(e.code==='Space')setPlaying(!playing);
  else if(e.code==='ArrowRight'||e.code==='ArrowLeft')seek(index+(e.code==='ArrowRight'?1:-1));
  else return;
  e.preventDefault()
 };
 window.onkeyup=null;
 let drag=null;
 canvas.onpointerdown=e=>{
  if(triple)return;
  if(!drag){canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}}
 };
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  yaw-=.011*(e.clientX-drag.x);pitch=clamp(pitch+.007*(e.clientY-drag.y),.016,1.12);
  drag.x=e.clientX;drag.y=e.clientY;dirty=true;refreshViews()
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.00087),.62,1.35);dirty=true},{passive:false});
 const status=$('#signal351'),metrics=$('#metrics351');
 const labels=checkNames351.map((name,i)=>'<div id="metric351-'+i+'"><b>'+name+'</b><span></span></div>').join('');
 metrics.innerHTML=labels;
 const numbers=checkNames351.map((name,i)=>$('#metric351-'+i+' span'));
 function showFrame(v){
  const ok=!v.issues.length;
  if(status.dataset.state!==String(ok)){
   status.dataset.state=String(ok);
   status.classList.toggle('warn351',!ok);
   status.innerHTML=ico('M21.5 12A9.5 9.5 0 1 1 2.5 12A9.5 9.5 0 1 1 21.5 12'+(ok?'M7.5 12 10.8 15.4 16.8 9':'M12 7V13M12 16V17'))+(ok?'当前帧正常':'发现异常')
  }
  const data=[v.lengths[0].toFixed(3)+' / '+v.lengths[1].toFixed(3),'无异常',v.plant.every(y=>y>.077)?'腾空':'落地',c.group===1?'自然摆臂':'正常',prior&&index>prior.index&&index-prior.index<=3?'平稳':'单帧'];
  numbers.forEach((el,j)=>{
   const issue=v.issues.find(k=>k.category===j);
   $('#metric351-'+j).classList.toggle('warn351',!!issue);
   el.textContent=issue?.note||data[j]
  });
  $('#metric351-0').title='右上臂 / 前臂长度（模型单位）';
  $('#frame351').value=index;$('#ruler351').style.setProperty('--u',index*100/(c.frames-1)+'%');
  $('#counter351').textContent=two(index+1)+' / '+c.frames
 }
 function size(){
  const r=host.getBoundingClientRect();
  camera.aspect=r.width/Math.max(1,r.height);
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,Math.sqrt(1180000/Math.max(1,r.width*r.height))));
  renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);dirty=true
 }
 function paint(stamp){
  if(!document.hidden){
   if(playing&&lastTime!=null){
    elapsed+=clamp((stamp-lastTime)/1000,0,.16)*30*speed;
    if(elapsed>=1){
     const next=index+Math.floor(elapsed);
     if(advance&&next>=c.frames){
      const start=next-c.frames,entry=clips351[(clips351.indexOf(c)+1)%clips351.length];
      choose(entry);index=start;
      $('#clip351-'+entry.id).scrollIntoView?.({block:'nearest',inline:'nearest'})
     }else{index=next%c.frames;elapsed%=1}
     dirty=true
    }
   }
   if(dirty){
    // Also inspect the preceding sample on scrub or a slow GPU.
    if(index>0&&prior?.index!==index-1){
     sampleClip351(c,index-1);
     prior=checkRig351(c,index-1)
    }
    // A scrub (or a dropped frame) can discard frame zero. Reconstruct
    // its loop reference without exposing the comparison pose on screen.
    if(index===c.frames-1&&loopClip352(c)&&!prior.loopStart){
     sampleClip351(c,0);
     prior.loopStart=checkRig351(c,0).loopStart
    }
    sampleClip351(c,index);
    const state=checkRig351(c,index,prior);
    if(bones.visible)overlay(state);
    for(const [i,l] of legs.entries()){
     feet[i].position.set(l.foot.position.x,.003,l.foot.position.z);
     feet[i].material.opacity=.6*sm(.18,.006,state.plant[i])
    }
    station.update(c,index);
    const frame=host.getBoundingClientRect(),width=Math.max(1,frame.width),height=Math.max(1,frame.height);
    function draw(angle,aspect){
    camera.aspect=aspect;
    const dist=zoom*Math.max(7.85,(triple?4.32:4.78)/camera.aspect);
    const target=V(0,1.30,0);
    camera.position.copy(target).addScaledVector(V(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch)),dist);
    camera.fov=29;camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    renderer.render(world351,camera)
    }
    if(triple){
     renderer.setScissorTest(true);
     for(let j=0;j<3;j++){
      const left=Math.round(j*width/3),w=Math.max(1,Math.round((j+1)*width/3)-left);
      renderer.setViewport(left,0,w,height);
      renderer.setScissor(left,0,w,height);
      draw(angles[j][1],w/height)
     }
     renderer.setScissorTest(false);renderer.setViewport(0,0,width,height)
    }else draw(yaw,width/height);
    showFrame(state);
    dirty=false;prior=state
   }
   lastTime=stamp
  }else lastTime=null;
  requestAnimationFrame(paint)
 }
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(size).observe(host);
 window.addEventListener('resize',size);
 size();showBones(false);resetReport();refreshViews();choose(c);
 paint(0);$('#loading').hidden=true
}

// Opt-in, ephemeral QA session. No listeners, overlay or scene queries in play.
const debugFrame353=typeof location!=='undefined'&&!studioMode351&&
 new URLSearchParams(location.search).get('debug353')==='1'?makeDiagnostics353():null;
function makeDiagnostics353(){
 const surface=document.createElement('canvas'),ctx=surface.getContext('2d');
 const box=document.createElement('section'),toggle=document.createElement('button');
 const body=document.createElement('div'),next=document.createElement('button');
 const stats=document.createElement('div'),shot=document.createElement('div');
 const badge=document.createElement('div'),legend=document.createElement('div');
 surface.id='rays353';surface.setAttribute('aria-hidden','true');
 surface.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:3;pointer-events:none';
 box.id='debug353';box.setAttribute('aria-label','感知与射界检查');
 box.style.cssText='position:fixed;right:var(--edge);top:clamp(94px,17vh,146px);max-width:calc(100vw - 2 * var(--edge));z-index:3;background:#20322eef;color:#fff8da;box-shadow:0 2px 10px #19180955;border:1px solid #e1d3a58f;border-radius:13px;font:600 12px/1.6 system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none';
 body.style.cssText='padding:0 12px 10px;white-space:pre-line;min-width:216px';
 for(const btn of [toggle,next]){
  btn.style.cssText='justify-content:space-between;width:100%;padding:7px 12px;pointer-events:auto';
  btn.type='button'
 }
 next.style.cssText+=';padding:4px 0;border-block:1px solid #f4e7bc3b;color:#c9eab4';
 stats.style.cssText='padding:5px 0';shot.style.color='#ffd586';
 badge.style.color='#b5e9ff';legend.style.cssText='font-size:11px;color:#e3e6d4;padding-top:3px';
 legend.textContent='眼线实线通、虚线挡  ·  紫圈为记忆点';
 box.append(toggle,body);body.append(next,stats,shot,badge,legend);
 document.body.append(surface,box);
 const sourceNames={visual:'目击',step:'脚步',gun:'枪声',ally:'友军枪声',report:'通报',lure:'投石',
  impact:'弹着',camp:'营火',hit:'受击',casualty:'倒地同伴',window:'窗栓落地'};
 const modes={patrol:'巡逻',suspect:'辨认',search:'搜索',chase:'追击',aim:'瞄准',down:'倒地'};
 const jobs={approach:'前往查探',flank:'侧翼',observe:'观察',scan:'扫视',hold:'守角',angle:'换位'};
 const reasonNames={muzzle:'枪口被挡',cover:'途中受阻',intercept:'角色截获',direct:'直达',miss:'打空'};
 const pos=p=>p.x.toFixed(1)+' / '+p.z.toFixed(1);
 const pct=f=>Math.round(f*100)+'%';
 let folded=innerWidth<680||innerHeight<530,selected=-1,elapsed=1,shown=false;
 box.hidden=true;
 function present(){
  body.hidden=folded;surface.hidden=folded||box.hidden;
  toggle.textContent=folded?'诊断  ＋  F8':'感知检查　·　临时档　−  F8';
  toggle.setAttribute('aria-expanded',String(!folded));elapsed=1
 }
 function cycle(){
  const ids=[-1,...front31.ai.units.filter(e=>e.hp>0).map(e=>e.id)];
  selected=ids[(ids.indexOf(selected)+1)%ids.length];
  folded=false;present()
 }
 toggle.onclick=()=>{folded=!folded;present()};
 next.onclick=cycle;
 window.addEventListener('keydown',ev=>{
  if(!readied||ev.repeat||box.hidden||!['F8','F9'].includes(ev.code))return;
  ev.preventDefault();ev.stopPropagation();
  if(ev.code==='F9')cycle();else toggle.onclick()
 },true);
 present();
 // Keep the coordinates in CSS pixels at all render quality levels.
 function project(p){
  const v=p.clone().project(camera);
  if(!(v.z>=-1&&v.z<=1))return null;
  return [innerWidth*(1+v.x)*.5,innerHeight*(1-v.y)*.5]
 }
 function ring(p,color,r=5){
  const point=project(p);if(!point)return;
  ctx.beginPath();ctx.arc(...point,r,0,TAU);ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()
 }
 function line(a,b,color,dashed=false){
  const start=project(a),end=project(b);if(!start||!end)return;
  ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(...end);
  ctx.setLineDash(dashed?[6,4]:[]);
  ctx.lineWidth=1.8;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([])
 }
 function plotGuard(){
  let e=front31.ai.units[selected];
  if(!e?.hp){
   selected=-1;
   for(const other of front31.ai.units)if(other.hp>0&&(!e?.hp||gapTo(other)<gapTo(e)))e=other
  }
  if(!e?.hp){next.textContent='无存活守卫';stats.textContent='';return}
  const eye=V(e.x,e.y+1.89,e.z),chest=playerPoint31();
  const head=V(player.x,player.y+1.94-.52*motion.low,player.z);
  const dx=player.x-e.x,dz=player.z-e.z,d=Math.hypot(dx,dz);
  const angle=Math.abs(vAngle(Math.atan2(dx,dz)-e.yaw-e.gaze))*180/PI;
  const trace=p=>{
   const open=vision353(eye,p);
   line(eye,p,open?'#97ffe3':'#ff9971',!open);
   return open
  };
  ring(eye,'#97ffe3');
  line(eye,eye.clone().add(V(2*sin(e.yaw+e.gaze),0,2*cos(e.yaw+e.gaze))),'#fff');
  const torso=trace(chest);
  const label=open=>open?'通':'挡';
  let rays='头 '+label(trace(head))+'　胸 '+label(torso);
  if(!torso&&d>.1){
   const side=k=>label(trace(V(player.x+k*dz,player.y+1.43-.39*motion.low,player.z-k*dx)));
   rays+='　肩 '+side(.22/d)+side(-.22/d)
  }
  const target=V(e.lastX,floorAt(e.lastX,e.lastZ)+.13,e.lastZ);
  if(e.memory>0){line(eye,target,'#e4baff',true);ring(target,'#e4baff',7)}
  next.textContent=(selected<0?'最近 ':'选定 ')+'#'+e.id+'　'+gapTo(e).toFixed(1)+' m　'+angle.toFixed(0)+'°　切换 F9';
  stats.textContent=[
   [modes[e.mode],sourceNames[e.source]||e.source||'无新线索',jobs[e.subtask],e.hot?'敌对':''].filter(Boolean).join(' · '),
   '视距 '+(e.reach??0).toFixed(1)+' m　暴露 '+pct(e.exposure),
   '警觉 '+pct(e.alert)+'　蓄力 '+pct(e.windup),
   rays+'　'+(e.sees?'已目视':'未目视'),
   '记忆 '+(e.memory>0?pos(target)+'　'+e.memory.toFixed(1)+' s':'—'),
   '兔兵 '+pos(player)
  ].join('\n')
 }
 function plotWeapon(){
  if(!gunReady()||routePlan){shot.textContent='';badge.textContent='';return}
  const dir=camera.getWorldDirection(V()),sight=sightTrace3(dir,115);
  const preview=fieldShot3(sight,dir),from=muzzleWorld(),p=preview.result.p;
  const shoulder=hero.position.clone();shoulder.y+=1.13-.26*motion.low;
  const color=preview.blocked?'#ff9850':'#ffdb78';
  if(preview.segment==='barrel')line(shoulder,from,color);
  line(preview.segment==='barrel'?from:shoulder,p,color);
  ring(sight.p,'#b5e9ff',8);ring(p,color,4);
  const range=a=>a.kind==='air'?'—':from.distanceTo(a.p).toFixed(2)+' m';
  shot.textContent='首碰 '+range(preview.result)+'　'+(reasonNames[preview.reason]||preview.reason);
  badge.textContent='准星 '+range(sight)+'　'+(sight.enemy?'#'+sight.enemy.id:sight.kind==='air'?'远空':'地物');
  if(combat.lastShot&&combat.shotTime>0){
   ring(combat.lastShot.pt,'#fff',11);
   badge.textContent+='\n上发 '+combat.lastShot.dist.toFixed(2)+' m　伤害 '+combat.lastShot.damage
  }
 }
 return dt=>{
  const visible=!(indoors()||inBarn32()||combat.range||pointerMenu351()||document.hidden);
  if(visible!==shown){shown=visible;box.hidden=!visible;present()}
  if(!visible||folded)return;
  elapsed+=dt;
  if(elapsed<1/30)return;
  elapsed=0;
  if(surface.width!==innerWidth||surface.height!==innerHeight){
   surface.width=innerWidth;surface.height=innerHeight
  }else ctx.clearRect(0,0,innerWidth,innerHeight);
  ctx.shadowColor='#1a1321';ctx.shadowBlur=3;
  plotGuard();plotWeapon()
 }
}

let guideUp=false;
function closeGuide(){
 $('#guidebook').hidden=$('#journal33').hidden=$('#veil').hidden=true;
 guideUp=book33=false;resetAtlas33();document.body.classList.remove('reading')
}
$('#shut').onclick=$('#veil').onclick=closeGuide;
$('#guide').onclick=()=>guideUp&&!book33?closeGuide():openChart33();
$('#restart').onclick=()=>{if(life.field31?.captive||isDead32())return;if(fieldDanger31()){closeGuide();say('先甩开追兵才能返回营地');return}breakRoute33();body34().rack=null;life.room=-1;refreshScene();reset();closeGuide();remember()};
$('#hide').onclick=()=>document.body.classList.add('clean');
$('#show').onclick=()=>document.body.classList.remove('clean');
$('#center').onclick=homeView;
const flag=(id,name)=>$(id).setAttribute('aria-pressed',String(params[name]));
function updateToggles(){
 for(const [id,name] of Object.entries({'#dash':'run','#duck':'crouch','#equip':'carry','#sound':'sound'}))flag(id,name);
 $('#signal').setAttribute('d',params.sound?'M14 8q4 4 0 8m3-11q7 7 0 14':'M15 9l6 6m0-6-6 6');
 $('#equip').style.opacity=params.carry?1:.71;
}
for(const [id,name] of Object.entries({'#dash':'run','#duck':'crouch','#equip':'carry','#sound':'sound'})){
 $(id).onclick=()=>{params[name]=!params[name];if(name==='sound'){if(params.sound)audioOn();if(bus)bus.gain.value=params.sound?.45:0;syncMusic35()}updateToggles()}
}
let audioCtx,bus,noise,wind,stream,nextBird=2;
function audioOn(){
 if(!params.sound)return;
 try{
  if(audioCtx){if(audioCtx.state==='suspended')audioCtx.resume();return}
  audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  const a=audioCtx;bus=a.createGain();bus.gain.value=.45;bus.connect(a.destination);
  noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate);
  const arr=noise.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
  function bed(freq){
   const n=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain();
   n.loop=true;n.buffer=noise;f.frequency.value=freq;v.gain.value=.013;n.connect(f).connect(v).connect(bus);n.start();return v;
  }
  wind=bed(610);stream=bed(3500)
 }catch{}
}
function footfall(x,z){
 if(!params.sound||!noise)return;
 splash34();
 const a=audioCtx,n=a.createBufferSource(),v=a.createGain(),f=a.createBiquadFilter(),now=a.currentTime;
 n.buffer=noise;f.type='lowpass';f.frequency.value=inPlot(x,z)?1830:760;
 n.connect(f).connect(v).connect(bus);v.gain.setValueAtTime(.0001,now);
 v.gain.exponentialRampToValueAtTime(.37,now+.009);v.gain.exponentialRampToValueAtTime(.001,now+.155);n.start(now,Math.random());n.stop(now+.17)
}
function ambience(w){
 if(!audioCtx||audioCtx.state!=='running'||!params.sound||!wind||!stream)return;
 const a=audioCtx,t=a.currentTime;
 wind.gain.setTargetAtTime(indoors()||inBarn32()?.007:(.038+.019*sin(clock*.55))*(1-.68*w.mist),t,.18);
 stream.gain.setTargetAtTime(indoors()?0:.084*(1-sm(3,18,Math.abs(player.z-river(player.x)))),t,.17);
 if(!indoors()&&!inBarn32()&&w.rain<.15&&hourOfDay()>5&&hourOfDay()<20&&clock>nextBird){
  nextBird=clock+3+6*Math.random();
  for(let i=0;i<2;i++){
   const v=a.createGain(),n=a.createOscillator(),st=t+.165*i;
   n.frequency.setValueAtTime(2430+130*i,st);n.frequency.linearRampToValueAtTime(3580,st+.045);n.frequency.linearRampToValueAtTime(2750,st+.122);
   v.gain.setValueAtTime(0,st);v.gain.linearRampToValueAtTime(.022,st+.027);v.gain.linearRampToValueAtTime(0,st+.124);
   n.connect(v).connect(bus);n.start(st);n.stop(st+.14)
  }
 }
}
function awake(){if(active){audioOn();return}active=true;$('#hint').style.opacity=0;audioOn()}
document.addEventListener('pointerdown',audioOn,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)audioCtx?.suspend();else if(params.sound)audioCtx?.resume()});
function region(){
 if(indoors())return houseNames[life.room];
 if(atStockade32(player.x,player.z))return inBarn32()?'西谷仓':'西谷看守营';
 const {x,z}=player;
 if(z< -103)return z<=-178?'三连驻地':z< -159?'北坡草甸':x< -18?'杉林小径':x>19?'石拱水沟':'北路哨卡';
 return Math.abs(z-river(x))<7?(ford(x)?'双溪桥':'溪畔草地'):z<-79&&x>-10&&x<22?'白石教堂':z<-54&&x<-29?'银杉松林':z<-51?'钟声小镇':
 Math.hypot(x+23,z+29)<16?'风车岭':x>20&&z<-7?'苹果园':x>6&&z<12&&z>-16?'红瓦农舍':'风车麦田'
}
let last=0,loc='',counter=0;
function game(t){
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 const gap=t-last;
 if(last&&counter>2&&!document.hidden){
  slowFrames=gap>47?slowFrames+1:Math.max(0,slowFrames-1);
  fastFrames=gap<23?fastFrames+1:0;
  if((slowFrames>12||gap>220&&slowFrames>=3)&&quality<2){
   quality=gap>220?2:quality+1;fit();slowFrames=fastFrames=0;
  }else if(fastFrames>320&&quality>0){
   quality--;fit();fastFrames=slowFrames=0;
  }
 }
 let dt=last?clamp(gap/1000,0,.126):0;last=t;clock+=dt;
 if(document.hidden)dt=0;
 if((!locked()||task?.kind==='plot33'||task?.kind==='change34'||task?.kind==='dry34'||task?.kind==='wrap34')&&!combat.range&&active&&dt>0)tickLife(dt*rate/36,motion.run>.4?'run':motion.move>.3?'walk':'idle');
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 if(task?.kind==='plot33'&&(life.hp<task.hp||Math.hypot(input.mx,input.mz)>.15))cancelSketch33();
 if(task?.kind!=='plot33')stepTask(dt);
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 pointerFrame351(dt);
 updateGuns(dt);
 const samples=Math.max(1,Math.ceil(dt*36));
 for(let i=0;i<samples;i++)playerFrame(dt/samples);
 tickField31(dt);
 if(isDead32()){if(ending32.won)return film35(t);paused32=true;return}
 if(task?.kind==='plot33'){
  if(life.hp<task.hp)cancelSketch33('挨了一枪，速写中断。');
  else stepTask(dt)
 }
 tickEscape32(dt);traceTravel32();journeyFrame35(dt);
 animateCharacter();poseEscape32();
 const poseKind=task?.kind==='read35'?'letter':task?.kind==='plot33'?'plot':guideUp&&skills33().map?'map':survey33?(survey33.needle?'compass':'observe'):null;
 frameFieldPose33(dt,poseKind,task?.u||0);
 const climate=weather34(),core=body34();
 core.shelter=protected34();core.heat=nearbyHeat34();
 frameBody34(climate,core,dt);
 finishHands352(liveHands352,dt);
 followView(dt,t===0);
 homeFrame35(dt,null);
 updateCutaway();
 const area=region();if(loc!==area){$('#area').textContent=loc=area}
 if(indoors())room.windows.draw(farmSites[life.room],hourOfDay(),clock,dt);
 else for(let fn of moving)fn(clock,dt);
 weatherSound34(climate,core);
 if(++counter%6===0)ambience(climate);
 daylight(hourOfDay(),clock,indoors());cottageFrame(hourOfDay(),clock);
 weatherFX34(climate,dt);dryingFrame34();
 survivalFrame(dt);
 renderSight(dt);renderField31(dt);tickScope33(dt);renderEscape32();journalFrame33(dt);
 if((saveTicker+=dt)>4&&!task){saveTicker=0;remember()}
 renderer.shadowMap.autoUpdate=quality<2||indoors();
 if(quality===2)renderer.shadowMap.needsUpdate=counter%2===0;
 const focus=indoors()?farmSites[life.room]:player;
 for(const o of world.children)if(o.userData.ink){
  const center=o.geometry.boundingSphere.center;
  o.visible=sq(center.x-focus.x)+sq(center.z-focus.z)<sq(quality===2?39:68);
 }
 debugFrame353?.(dt);
 renderer.render(scene,camera);requestAnimationFrame(game)
}
async function runP1(){
 if(studioMode351)return bootStudio351();
 const stageFrame=label=>new Promise(resolve=>{
  $('#loading span').textContent=label;
  requestAnimationFrame(()=>setTimeout(resolve,0))
 });
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.castShadow=true;scene.add(sun.target);
 const size=innerWidth<960?1024:1536;sun.shadow.mapSize.set(size,size);
 Object.assign(sun.shadow.camera,{left:-29,right:29,bottom:-29,top:29,near:1,far:110});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00038;sun.shadow.normalBias=.047;
 sun.intensity=.63;sky.intensity=.497;
 hero.traverse(o=>{if(o.isMesh&&o.material!==outline){o.castShadow=true}});
 camera.far=360;
 initWardrobe();initGestures();initArmory();fit();reset();heavens();water();
 drawFields();
 await stageFrame('正在搭建村庄和风车…');
 construct();buildNorth35();buildHome35();terrain();
 await stageFrame('正在描绘山坡与树影…');
 batch(stage,world);stage.clear();wheat();initDaylight();
 await stageFrame('正在布置农舍和营火…');
 prepareCountry();if(!restore()){params.carry=true;updateToggles()}setupRooms();bootUI();initShotFx();initCombat();initField31();initReturn35();initEnding32();initEscape32();initCraft33();readied=true;
 bootPointer351();
 if(!isDead32()){kit34();if(trial34)startWeather34();else if(frontTrial35)startFront35()}
 if(drill32&&!isDead32())startDrill32()
 game(0);
 $('#loading').hidden=true
}
window.addEventListener('pagehide',()=>{if(readied)remember()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&readied){releaseInput();remember();}last=0});
 function fireCrackle(){
  if(!noise)return;const a=audioCtx,n=a.createBufferSource(),v=a.createGain(),f=a.createBiquadFilter(),now=a.currentTime;
  n.buffer=noise;f.type='bandpass';f.frequency.value=1400+Math.random()*2100;
  n.connect(f).connect(v).connect(bus);v.gain.setValueAtTime(.125,now);
  v.gain.exponentialRampToValueAtTime(.002,now+.064);n.start(now,Math.random());n.stop(now+.075)
 }
 requestAnimationFrame(()=>requestAnimationFrame(()=>runP1().catch(e=>{
  $('#loading').hidden=false;$('#loading span').textContent='加载未完成 · '+e.message;console.error(e)
 })))
