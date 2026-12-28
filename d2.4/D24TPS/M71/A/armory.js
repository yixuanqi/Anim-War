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
