// The same rounded ears, scarf, pack, boots and clothes as the valley.
const T=window.THREE,Y=new T.Vector3(0,1,0);
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {sin,cos}=Math;
function span(mesh,from,to,diameter){
  const dir=to.clone().sub(from);
  mesh.position.copy(from).lerp(to,.5);
  mesh.scale.y=Math.max(.15,dir.length()/diameter+.19);
  mesh.quaternion.setFromUnitVectors(Y,dir.normalize());
}
function bend(from,to,length,hint){
  const axis=to.clone().sub(from),h=axis.length()*.5;
  axis.normalize();hint.addScaledVector(axis,-hint.dot(axis)).normalize();
  return from.clone().lerp(to,.5).addScaledVector(hint,Math.sqrt(Math.max(.002,length*length-h*h)));
}
export function actor(root,color,lead=false){
  const {hero:skin,torso,head,ears,eyes,arms,legs,ribbons,gear,steelCap}=window.fieldActor(color,lead?0xe3432d:0x537e80);
  const scale=.614;
  const a=new T.Group();root.add(a);a.add(skin);skin.scale.setScalar(scale);
  skin.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=mesh.material.side!==T.BackSide});
  if(!lead){gear.pack.visible=gear.straps.visible=false;steelCap.visible=false}
  const blob=new T.Mesh(new T.CircleGeometry(.415,20),new T.MeshBasicMaterial({
    transparent:true,color:0x203321,opacity:.31,depthWrite:false}));
  blob.scale.y=.77;blob.rotation.x=-Math.PI/2;blob.position.y=.092;a.add(blob);
  function arm(k,to){
    const {side,upper,fore,cuff,paw}=k;
    const pivot=v(side*.327,.64,0),elbow=bend(pivot,to,.355,v(side*.68,-.43,-.9));
    span(upper,pivot,elbow,.44);span(fore,elbow,to,.38);
    cuff.position.copy(elbow).lerp(to,.78);cuff.quaternion.copy(fore.quaternion);
    paw.position.copy(to);
  }
  function reach(side,x,y,z){
    const local=v(x,y,z).divideScalar(scale).sub(torso.position).applyQuaternion(torso.quaternion.clone().invert());
    arm(arms.find(k=>k.side===side),local);
  }
  function walk(phase,amount=1,low=0,t=phase){
    const sway=sin(phase)*amount, lift=Math.abs(cos(phase))*amount;
    const hip=.713+.05*lift-.22*low+.011*sin(t*3);
    torso.position.set(.024*sway,hip,0);
    torso.rotation.set(.12*amount+.30*low,.095*sway,-.026*sway);
    head.rotation.set(-.078*amount-.18*low+.014*sin(t*2),-.05*sway,.025*sin(t*1.67));
    for(const k of legs){
      const {side,foot,thigh,calf}=k;
      const swing=side*sin(phase),toe=Math.max(0,side*cos(phase))*amount;
      const start=v(side*.155,hip-.018,0),ankle=foot.position;
      ankle.set(side*.166,.204+toe*.15,.407*amount*swing);
      foot.rotation.set(-toe*.18,.065*side,0);
      const knee=bend(start,ankle,.326,v(0,0,1));
      span(thigh,start,knee,.448);span(calf,knee,ankle,.38);
    }
    for(const k of arms)arm(k,v(k.side*.46,.025+.11*amount+.15*low,.09-k.side*.35*sway+.14*low));
    for(let i=0;i<2;i++){
      eyes[i].scale.y=(t+i*.008)%4.5>4.386?.09:1;
      ears[i].rotation.set(-.38-.12*amount+.058*sin(t*4+i)+.067*lift,0,(i?-.24:.24)+.052*sway);
      ribbons[i].rotation.set(-.53+amount*.58+.12*sin(t*6+i),.44*i+.15,.21*sway);
    }
  }
  Object.assign(a.userData,{walk,reach,head,torso,ears});
  walk(0,0);return a;
}
