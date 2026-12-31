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
    // Maintain a clear aisle even in the smallest row. Change only the
    // branching height and crown. Preserve the original trunk footprint, fruit size and random stream.
    const lower=apple?2.13:2.45;
    const lowerEdge=3.86-.41-lower*.81;
    const rise=apple?Math.max(0,3.35/parent.scale.y-lowerEdge):0;
    trunk(parent,apple?.35:.47,apple?3.97+rise:5.88,b);
    const dark=pair(0x507d36,0x577a2d), mid=pair(0x829b2b,0x779928);
    const light=pair(0xb8c42b,0xa7be2b);
    const y=apple?3.86+rise:5.94;
    crown(parent,0,y-.41,0,lower*.91,lower*.81,lower*.94,dark,.051,9,5);
    const colors=[mid,light,0x709632,0x97b632];
    for(let i=0;i<4;i++) {
      const a=rot+i*tau/4+jitter(.15);
      const u=sin(a),v=cos(a),r=apple?1.45:1.54;
      const h=y+(i%2?.29:-.24)+jitter(.12);
      const d=(apple?1.50:1.73)*(1+jitter(.055));
      branch(parent,[b*.2,(apple?1.56+rise:2.66)+i*.18,0],[u*r*1.13,h-.19,v*r*1.13],apple?.15:.234);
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
    const topY=y+(apple?1.16:1.31),topR=apple?1.49:1.77;
    crown(parent,b,topY,.08,apple?1.66:2.06,topR,apple?1.78:2.07,light,.06,10,6);
    return apple?topY+topR:9;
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
    let h;
    if(type==='poplar'){poplar(p);h=11;}
    else if(type==='pine'){pine(p);h=8;}
    else h=orchardTree(p,type==='apple');
    const tree34={y:p.position.y,h:scale*h,k:type==='apple'?.6:1};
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
