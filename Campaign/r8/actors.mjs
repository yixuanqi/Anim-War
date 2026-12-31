// Field poses use metres outside the model and tailoring units below the jacket.
const T=window.THREE,Y=new T.Vector3(0,1,0),{sin,cos,PI,abs,max,min,sqrt}=Math;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const decks=new WeakMap();
// Keep the load-bearing top faces before static geometry is merged or instanced.
export function markFloor(root,x,y,z,w,h,d){
  const top=y+h/2;
  if(top<=0||top>.12||w<.5||d<.5)return;
  if(!decks.has(root))decks.set(root,[]);
  decks.get(root).push({x,z,w:w/2,d:d/2,top});
}
function floor(root,{x,z}){
  let height=0;
  for(const o of decks.get(root)??[])if(abs(x-o.x)<=o.w&&abs(z-o.z)<=o.d)height=max(height,o.top);
  return height;
}
function span(mesh,from,to,overlap){
  const dir=to.clone().sub(from);
  mesh.position.copy(from).lerp(to,.5);
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  mesh.scale.y=(dir.length()*.5+overlap)/mesh.geometry.boundingBox.max.y;
  mesh.quaternion.setFromUnitVectors(Y,dir.normalize());
}
function hinge(from,to,a,b,pole){
  const axis=to.clone().sub(from),d=max(.0001,axis.length());
  axis.divideScalar(d);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const u=(a*a-b*b+d*d)/(2*d);
  return from.clone().addScaledVector(axis,u).addScaledVector(pole,sqrt(max(.00025,a*a-u*u)));
}
export function actor(root,color,lead=false){
  const {hero:skin,torso,head,ears,eyes,arms,legs,ribbons,gear,steelCap}=window.fieldActor(color,lead?0xe3432d:0x537e80);
  const scale=.614;
  const a=new T.Group();root.add(a);a.add(skin);skin.scale.setScalar(scale);
  skin.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=mesh.material.side!==T.BackSide});
  if(!lead){gear.pack.visible=gear.straps.visible=false;steelCap.visible=false}
  const blob=new T.Mesh(new T.CircleGeometry(.38,24),new T.MeshBasicMaterial({
    transparent:true,color:0x203321,opacity:.23,depthWrite:false}));
  blob.scale.y=.73;blob.rotation.x=-PI/2;blob.position.y=.075;a.add(blob);
  function arm(k,to,load=false,dip=0){
    const {side,upper,fore,cuff,paw}=k;
    const pivot=v(side*.322,load?.687:.642,.008);
    const delta=to.clone().sub(pivot);
    // Roll the shoulder forward for the final part of the reach.
    const distance=delta.length();
    pivot.addScaledVector(delta.normalize(),min(load?.077:.14,max(0,distance-.572)));
    const elbow=hinge(pivot,to,.287,.303,v(side*.58,-.67,-.91));
    k.shoulder.copy(pivot);k.elbow.copy(elbow);
    const wrist=to.clone().lerp(elbow,min(.47,.086/max(.001,to.distanceTo(elbow))));
    span(upper,pivot,elbow,load?.116:.092);span(fore,elbow,wrist,.081);
    cuff.position.copy(wrist);cuff.quaternion.copy(fore.quaternion);
    paw.position.copy(to);paw.userData.grip(load);
    if(load)paw.quaternion.copy(torso.quaternion).invert().multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),-dip));
    else paw.quaternion.copy(fore.quaternion);
  }
  function reach(side,x,y,z,load=false,dip=0){
    const local=v(x,y-skin.position.y,z).divideScalar(scale).sub(torso.position).applyQuaternion(torso.quaternion.clone().invert());
    arm(arms.find(k=>k.side===side),local,load,dip);
  }
  function walk(phase,amount=1,low=0,t=phase){
    skin.position.y=floor(root,a.position);
    blob.position.y=skin.position.y+.004;
    const sway=sin(phase)*amount,lift=abs(cos(phase))*amount;
    const hip=.713+.038*lift-.208*low+.008*sin(t*3);
    torso.position.set(.023*sway,hip,-.033*low);
    torso.rotation.set(.112*amount+.27*low,.095*sway,-.026*sway);
    head.rotation.set(-.078*amount-.18*low+.014*sin(t*2),-.05*sway,.025*sin(t*1.67));
    for(const k of legs){
      const {side,foot,thigh,calf}=k;
      const u=((phase/(2*PI)+(side<0?.5:0))%1+1)%1;
      const f=max(0,(u-.52)/.48),swing=sin(PI*f)*amount;
      const stride=(u<.52?1-u/.26:-cos(PI*f))*.397*amount;
      const heel=max(0,sin(PI*(f-.6)/.4))*swing;
      const start=v(side*.155,hip-.01,-.033*low),ankle=foot.position;
      const tilt=swing*.36-heel*.51;
      // Account for both the ink edge of the sole and the raised plank seams.
      ankle.set(side*(.166+.027*low),.213+swing*.196,stride);
      foot.rotation.set(tilt,.068*side,0,'YXZ');
      const knee=hinge(start,ankle,.309,.306,v(.24*side,0,1));
      span(thigh,start,knee,.102);span(calf,knee,ankle,.077);
      calf.userData.tuck?.(foot);
    }
    for(const k of arms)arm(k,v(k.side*.465,.07+.105*amount+.18*low,.103-k.side*.29*sway+.13*low));
    for(let i=0;i<2;i++){
      eyes[i].scale.y=(t+i*.008)%4.5>4.386?.09:1;
      ears[i].rotation.set(-.38-.12*amount+.058*sin(t*4+i),0,(i?-.24:.24)+.052*sway);
      ribbons[i].rotation.set(-.53+amount*.58+.12*sin(t*6+i),.44*i+.15,.21*sway);
    }
  }
  Object.assign(a.userData,{walk,reach,head,torso,ears,eyes,ribbons,arms,legs,skin});
  walk(0,0);return a;
}
