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
const atStockade32=()=>false;
const river=()=>460;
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
function land(x,z){return land41(x,z)}
function floorAt(x,z){return land41(x,z)}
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
  // Preserve the authored surface flag on the paint and the ink. A stone
  // and foliage can share the same batched draw call and material.
  s.vertexShader='attribute float intact415; varying vec4 cutPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    cutPoint=vec4((modelMatrix*vec4(transformed,1.)).xyz,intact415);`);
  breezeShader34(s);
  s.fragmentShader=`varying vec4 cutPoint;
   uniform vec3 bunnyFocus,chaseEye,chaseForward;
   uniform bool cutawayEnabled;
   `+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(cutawayEnabled&&cutPoint.w<.5){
     vec3 toBody=bunnyFocus-chaseEye;
     vec3 offset=cutPoint.xyz-chaseEye;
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
   x=clamp(x,-95.2,95.2);z=clamp(z,-196,-21);
   if(!duck&&underArch35(x,z))z=z< -93?-96.61:-89.39;
 }
 return [x,z]
}
function segmentObstruction(a,b,barnCutaway=false,boom415=false){
 let limit=1;
 const minX=Math.min(a.x,b.x)-.25,maxX=Math.max(a.x,b.x)+.25;
 const minZ=Math.min(a.z,b.z)-.25,maxZ=Math.max(a.z,b.z)+.25;
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const p of blocks){
   if(!p.cam||barnCutaway&&p.barn32)continue;
   // The same test serves both the close camera and long guard sightlines.
   const pad=p.w+p.d+p.r;
   if(p.x<minX-pad||p.x>maxX+pad||p.z<minZ-pad||p.z>maxZ+pad)continue;
   // The rear boom can skim the top of the sign beside the timber.
   // Keep the wider cylinder for walking, sight and the ballistic origin.
   // Only ease a long orbit that is already clear. Do not enter this
   // path while raising the scope. The two slope limits avoid flip-flop.
   if(boom415&&p.stockSign415&&gunReady()&&!task&&!routePlan){
    const pastLip=combat.eyeDistance>combat.shotSpan415+.02;
    const run=Math.hypot(dx,dz),slope=run>.01?(b.y-a.y)/run:0;
    const gap=Math.max(0,Math.hypot(a.x-p.x,a.z-p.z)-(p.r+.07));
    const margin=pastLip?0:.035;
    if((pastLip||(!combat.aim&&!combat.zoom))&&slope>0&&
       a.y>=p.hi-.012&&a.y+(slope-margin)*gap>=p.hi+.037)continue
   }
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
   // Do not mistake the padded space above a crate for its vertical face
   // when the rear camera ray climbs away from the player. The lens itself
   // still needs full clearance, as do every AI, projectile and aim query.
   const lid=boom415&&p.lid415&&dy>0&&y+dy>=p.hi+.24;
   // An overhead look still needs the full vertical margin. Ease it
   // back in as the boom ceases to skim the top and turns upwards.
   let extra=.2;
   if(lid){
    // Only preserve a clear orbit. At a grazing angle a lid may rise
    // across the character again a few degrees later. Require space for
    // the helmet silhouette (.74 m) and clearance at the closest yaw too.
    const horizontal=Math.max(.001,Math.hypot(dx,dz)),slope=dy/horizontal;
    const gap=Math.hypot(Math.max(0,Math.abs(a.x-p.x)-p.w-.24),Math.max(0,Math.abs(a.z-p.z)-p.d-.24));
    if(gap>=.74&&y+slope*gap>=p.hi+.045)
     extra=mix(.045,.2,sm(.21,.44,slope))
   }
   const lo=p.lo-.2,hi=p.hi+(p.r?.27:extra);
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
    if(!dynamic&&!a.plank)a.intact=new Uint8Array(a.pN);
    if(a.eN)a.inkIntact=new Uint8Array(a.eN);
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
    if(o.userData.intact415){
     a.intact?.fill(1,start,start+pos.count);
     if(ink>0)a.inkIntact.fill(1,k,k+pos.count)
    }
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
     a.parts353??=[];
     const leaves=!!o.userData.softSight353;
     // Surface glints share the static draw call but have no thickness in play.
     if(!o.userData.ripple412)a.parts353.push({start:a.ii,count,source:o.id,leaves})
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
   if(isInk||a.intact)g.setAttribute('intact415',new T.BufferAttribute(isInk?a.inkIntact:a.intact,1));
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
const plots=[];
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
