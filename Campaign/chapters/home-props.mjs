// Station carpentry. Static pieces are batched, moving props have a local origin.
export const oak=0x925634, tea=0x52362b, brass=0xeca746, paper=0xffefc6, sea=0x337577;
const {PI,sin,cos}=Math;
export const ease=(t,a,b)=>{const k=Math.min(1,Math.max(0,(t-a)/(b-a)));return k*k*(3-2*k)};
export function props({T,root}){
  const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(.5,.5,1,16),stone=new T.DodecahedronGeometry(.5);
  const statics=new Map(),paints=new Map();
  function group(x=0,y=0,z=0,parent=root){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function part(shape,x,y,z,w,h,d,c,parent){
    let m;
    if(parent){
      if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c}));
      m=new T.Mesh(shape,paints.get(c));m.castShadow=m.receiveShadow=true;parent.add(m);
    }else{
      m=new T.Object3D();
      if(!statics.has(shape))statics.set(shape,[]);
      statics.get(shape).push([m,c]);
    }
    m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  const box=(...a)=>part(cube,...a),disc=(...a)=>part(tube,...a),rock=(...a)=>part(stone,...a);
  function bake(){
    for(const [shape,items] of statics){
      const batch=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),items.length);
      items.forEach(([m,c],i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);batch.setColorAt(i,new T.Color(c))});
      batch.castShadow=batch.receiveShadow=true;root.add(batch);
    }
    statics.clear();
  }
  function lamp(x,y,z,power=1.7){
    const g=group(x,y,z);
    for(const h of [.04,.37])disc(0,h,0,.24,.075,.24,tea,g);
    const bulb=disc(0,.205,0,.16,.264,.16,0xffc366,g);
    bulb.material.emissive.setHex(0xffad38);
    for(const s of [-1,1])box(s*.098,.21,0,.018,.34,.018,tea,g);
    const light=new T.PointLight(0xffab45,power,4.7,1.5);g.add(light);light.position.set(0,.32,.1);
    return {g,light};
  }
  function table(x,z,w=2,d=.86,h=.68,parent){
    box(x,h-.05,z,w,.10,d,oak,parent);
    box(x,h-.124,z,w-.13,.07,d-.07,tea,parent);
    for(const side of [-1,1])for(const end of [-1,1])
      box(x+side*(w/2-.09),h*.46,z+end*(d/2-.09),.094,h*.92,.094,tea,parent);
  }
  function bowl(x,y,z,large=false){
    const g=group(x,y,z);
    for(const [r,h,c] of [[.17,.02,paper],[.236,.05,sea],[.26,.08,paper],[.27,.1,sea]])
      disc(0,h,0,r,.033,r,c,g);
    disc(0,.115,0,.243,.017,.243,0xe3a139,g);
    const n=large?4:11,a=large?.062:.022;
    for(let i=0;i<n;i++)box(.065*sin(i*1.7),.125,.065*cos(i*1.7),a,a*.72,a,0xe7581e,g).rotation.y=i;
    return g;
  }
  function page(x,y,z){
    const g=group(x,y,z);
    box(0,0,0,.405,.009,.292,paper,g);
    box(0,.005,0,.003,.002,.287,0xd6ae78,g);
    for(let i=0;i<5;i++)box(-.10,.006,i*.037-.09,i===4?.066:.148,.002,.007,0x826447,g);
    return g;
  }
  function watch(x,y,z,parent){
    const g=group(x,y,z,parent);
    disc(0,0,0,.155,.024,.155,brass,g);
    disc(0,.013,0,.133,.004,.133,paper,g);
    disc(0,.02,0,.012,.009,.012,tea,g);
    box(0,.003,-.083,.023,.018,.024,brass,g);
    for(let i=0;i<12;i++){
      const a=PI*i/6;
      box(.056*sin(a),.016,-.056*cos(a),.003,.002,.009,tea,g).rotation.y=-a;
    }
    for(const [a,len] of [[10*PI/6,.051],[(2+50/60)*PI/6,.033]])
      box(sin(a)*len/2,.019,-cos(a)*len/2,.005,.004,len,tea,g).rotation.y=-a;
    return g;
  }
  function van(x,z){
    const g=group(x,0,z);
    box(0,.63,0,4.9,.5,2,sea,g);
    box(-1.95,1,0,1.05,.5,1.94,sea,g);
    box(.46,1.22,0,3.99,.75,1.98,0x3b827d,g);
    box(.46,1.94,0,3.9,.73,1.85,0x264444,g);
    box(.46,2.39,0,4.22,.22,2.14,paper,g);
    for(const s of [-1,1]){
      box(0,1.17,s*1.002,4.87,.12,.032,brass,g);
      for(let i=0;i<=5;i++)box(-1.49+i*.78,1.95,s*.96,.086,.77,.08,paper,g);
      disc(-2.5,.861,s*.66,.29,.08,.29,0xffce6c,g).rotation.z=PI/2;
      for(const u of [-1,1])for(const [size,depth,c] of [[.87,1,0x302c2b],[.49,1.08,0xb7ac84],[.24,1.12,sea]])
        disc(u*1.64,.436,s*depth,size,.14,size,c,g).rotation.x=PI/2;
    }
    return g;
  }
  return {box,disc,rock,group,bake,lamp,table,bowl,page,watch,van};
}
