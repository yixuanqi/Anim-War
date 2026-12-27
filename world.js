// Homebound • P1  /  metres in the rabbit's local scale, north = -Z.
const $=s=>document.querySelector(s);
let seed=123487;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rr=(a,b)=>mix(a,b,rand()), one=a=>a[Math.floor(rand()*a.length)];
const sq=x=>x*x,sm=(a,b,v)=>{const f=clamp((v-a)/(b-a),0,1);return f*f*(3-2*f)};
const wave=(x,z,dx,dz,w,d)=>Math.exp(-sq((x-dx)/w)-sq((z-dz)/d));
const river=x=>-46+2.6*sin((x-7)*.094);
const bridges=[{x:7,w:3.65},{x:-29,w:2.28}];
const ford=(x)=>bridges.find(b=>Math.abs(x-b.x)<b.w-.47);
function land(x,z){
 const bank=Math.abs(z-river(x));
 let h=.12*sin(x*.16+z*.029)+.15*cos(z*.16)+.26*sin(.18*x+z*.106);
 h+=5.25*wave(x,z,-23,-27,16,17)+2.4*wave(x,z,-60,17,16,28)+3.2*wave(x,z,51,21,26,17);
 h+=4.4*wave(x,z,14,-89,27,22)+4.6*wave(x,z,-50,-80,26,23)+3.1*wave(x,z,52,-75,19,21)+3.5*wave(x,z,-14,48,23,13);
 h+=sm(50,85,Math.abs(x))*6+sm(39,62,z)*5+sm(-91,-119,z)*4;
 return mix(-1.77,h,sm(2.9,7.05,bank));
}
function floorAt(x,z){
 const h=land(x,z),b=ford(x);
 if(b){
  const dy=Math.abs(z-river(b.x));
  if(dy<9.57){
   const u=clamp(.5+(x-b.x)/(2*b.w-.96),0,1);
   const deck=mix(.53,mix(land(b.x-b.w+.48,z),land(b.x+b.w-.48,z),u),sm(6.9,9.58,dy));
   return mix(deck,h,sm(9.21,9.58,dy))
  }
 }
 return h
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
const cutaway={value:V()},cutawayEnabled={value:true};
// In tight spots a roof overhang or a low branch can still eclipse the avatar.
// Only remove geometry in front of the rabbit, feathering a tunnel in world units.
for(const material of [landscapeMat,contourMat]){
 material.onBeforeCompile=s=>{
  s.uniforms.bunnyFocus=cutaway;s.uniforms.cutawayEnabled=cutawayEnabled;
  s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    localPoint=(modelMatrix*vec4(position,1.)).xyz;`);
  s.fragmentShader='varying vec3 localPoint; uniform vec3 bunnyFocus; uniform bool cutawayEnabled;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    vec3 dir=bunnyFocus-cameraPosition;
    vec3 v=localPoint-cameraPosition;
    float t=dot(v,dir)/dot(dir,dir);
    if(cutawayEnabled&&t<.93&&localPoint.y>bunnyFocus.y-1.36){
     float radius=length(v-t*dir);
     float edge=smoothstep(.65,1.0,t);
     float border=mix(1.64,.82,edge);
     if(radius<border) discard;
     if(radius<border+.38 && radius-border < .38*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
    }`);
 }
}

function barrier(x,z,w,d,angle,y0,y1,r=0,cam=true){
 blocks.push({x,z,w:w/2,d:d/2,c:cos(angle),s:sin(angle),lo:y0,hi:y1,r,cam});
}
function disc(x,z,r,h,cam=true){const y=land(x,z);barrier(x,z,0,0,0,y-1,y+h,r,cam)}
function solid(x,z,w,d,angle,h,cam=true){const y=land(x,z);barrier(x,z,w,d,angle,y-1.7,y+h,0,cam)}
function local(p,x,z) {const a=x-p.x,b=z-p.z;return [a*p.c-b*p.s,a*p.s+b*p.c]}
function displace(x,z,objs=blocks){
 for(let i=0;i<3;i++){
   for(const b of objs){
    if(Math.abs(b.x-x)>b.w+b.d+b.r+.55 || Math.abs(b.z-z)>b.w+b.d+b.r+.55)continue;
    const [a,c]=local(b,x,z),dx=a-clamp(a,-b.w,b.w),dz=c-clamp(c,-b.d,b.d);
    const dist=Math.sqrt(dx*dx+dz*dz),limit=b.r+.465;
    if(dist>=limit)continue;
    if(dist<.00001){x+=b.c*limit;z-=b.s*limit;continue}
    const amount=(limit-dist)/dist;
    x+=amount*(b.c*dx+b.s*dz);z+=amount*(-b.s*dx+b.c*dz);
   }
   const delta=z-river(x);
   if(Math.abs(delta)<5.1&&!ford(x)){
    const near=bridges.find(b=>Math.abs(x-b.x)<b.w+.3);
    if(near&&Math.abs(delta)<4.75)x=near.x+Math.sign(x-near.x)*(near.w-.48);
    else z=river(x)+Math.sign(delta||1)*5.1;
   }
   x=clamp(x,-62,62);z=clamp(z,-103,43);
 }
 return [x,z]
}
function segmentObstruction(a,b){
 let limit=1;
 for(const p of blocks){
   if(!p.cam)continue;
   if(Math.abs(p.x-a.x)>p.w+p.d+p.r+14||Math.abs(p.z-a.z)>p.w+p.d+p.r+14)continue;
   if(p.r>0){
    const dx=b.x-a.x,dz=b.z-a.z,dx0=a.x-p.x,dz0=a.z-p.z;
    const A=dx*dx+dz*dz,B=dx*dx0+dz*dz0,C=dx0*dx0+dz0*dz0-sq(p.r+.245);
    const disc=B*B-A*C;
    if(disc>0&&A>1e-8){
     const k=(-B-Math.sqrt(disc))/A;
     if(k>=0&&k<limit&&mix(a.y,b.y,k)<p.hi+.27)limit=k
    }
    continue
   }
   const [x,z]=local(p,a.x,a.z),[xx,zz]=local(p,b.x,b.z);
   let u=0,v=limit;
   const w=p.w+.24,d=p.d+.24;
   for(const [val,delta,low,high] of [[x,xx-x,-w,w],[z,zz-z,-d,d],[a.y,b.y-a.y,p.lo-.2,p.hi+.2]]){
     if(Math.abs(delta)<.0001){if(val<low||val>high){u=2;break}}
     else{
      let l=(low-val)/delta,h=(high-val)/delta;
      if(l>h){const temp=l;l=h;h=temp}
      u=Math.max(u,l);v=Math.min(v,h);
      if(u>v)break;
     }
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
    nmat.getNormalMatrix(mat);const start=a.pi/3,k=a.ei/3;
    for(let j=0;j<pos.count;j++){
      temp.fromBufferAttribute(pos,j).applyMatrix4(mat);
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
   const m=new T.Mesh(g,isInk?contourMat:a.plank?plankMat:dynamic?base:landscapeMat);m.castShadow=!isInk&&!a.plank;m.receiveShadow=!!a.plank&&!isInk; if(isInk&&!dynamic){m.userData.ink=true}parent.add(m)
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
const plots=[[-36,-8,-5.28,23],[-33,8,-13,24],[10,10,37,33],[44,-21,59,12],[-50,-70,-36,-51],[25,-93,50,-79],[12,-40,30,-36]];
function inPlot(x,z){return plots.some(([l,t,r,b])=>l<x&&r>x&&t<z&&b>z)}
const linen=document.createElement('canvas');linen.width=linen.height=globalThis.innerWidth<960?2048:3072;
const pen=linen.getContext('2d'), span=204.8, texScale=linen.width/span;
pen.setTransform(texScale,0,0,texScale,linen.width/2,linen.height/2+texScale*28);
function spot(x,z,w,d,col,rotate=0){
 pen.fillStyle=col;pen.beginPath();pen.ellipse(x,z,w,d,rotate,0,TAU);pen.fill()
}
function contact(x,z,w,d){
 spot(x,z,w,d,'#613d2133');spot(x,z,w*1.23,d*1.23,'#8354131f')
}
function drawFields(){
 pen.fillStyle='#97b633';pen.fillRect(-104,-132,210,210);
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
 const g=new T.PlaneGeometry(span,span,207,207);g.rotateX(-PI/2);g.translate(0,0,-28);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,land(p.getX(i),p.getZ(i)));
 g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map:tex,emissive:0x100903}));
 m.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('getShadowMask()', '(.24+.76*getShadowMask())');
 };
 m.receiveShadow=true;scene.add(m)
}
