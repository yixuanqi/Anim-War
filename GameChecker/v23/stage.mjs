// A second, read-only use of the shipped field modules. Inputs are world metres.
export async function tableau(canvas){
  const [{actor},{buildC2},{makeStage}]=await Promise.all([
    import('aw/web/actors.mjs'),import('aw/chapters/c2-map.mjs'),import('aw/web/stage.mjs')]);
  const stage=makeStage(canvas,4986),{root,T}=stage;
  const hero=actor(root,0x939439,true),p={x:-6,z:4.5,yaw:0},points={};
  let shot,caption='';
  const ctx={...stage,p,hero,s:{world:{aid:'laundry'},entry:'laundry',known:[]},d:{rack:true},
    point(a){points[a.id]=a},film(f){shot=f},tell(){},sound(){},say(text){caption=text}};
  const scene=buildC2(ctx);
  const ground=root.children.filter(o=>o.geometry?.type==='BoxGeometry'&&(o.isInstancedMesh||
    o.scale.x>1&&o.scale.z>1&&o.position.y+o.scale.y*.5<.15));
  root.updateMatrixWorld(true);stage.horizon(scene.bounds);
  hero.position.set(p.x,0,p.z);scene.update(0,0);
  await points.lift.run();
  if(!shot?.frame||shot.duration!==9)throw Error('missing lift film');
  const bed=root.getObjectByName('stretcher'),patient=root.getObjectByName('xiaohuai'),nurse=root.getObjectByName('ahe');
  const actors=[hero,nurse,patient];
  const party=actors.map(a=>({a,head:a.userData.head.children[0],sides:[-1,1].map(d=>{
    const boot=a.getObjectByName('boot'+d);
    return {boot,sole:boot.getObjectByName('sole'),vamp:boot.getObjectByName('vamp'),palm:a.getObjectByName('palm'+d),
      upper:a.getObjectByName('upper'+d),fore:a.getObjectByName('fore'+d)};
  })}));
  const parts={bed,party,ground,rails:[-1,1].map(d=>bed.getObjectByName('rail'+d)),
    mat:bed.getObjectByName('mattress'),cushion:bed.getObjectByName('pillow'),cover:bed.getObjectByName('cover')};
  let walking=false;
  function pose(t,at){
    if(t<=9){
      p.x=-6;p.z=4.5;hero.position.set(p.x,0,p.z);shot.frame(t);
    }else{
      if(!walking){shot.frame(9);shot.finish?.();walking=true}
      p.x=at?.x??-6;p.z=at?.z??4.5-1.6*(t-9);
      hero.position.set(p.x,0,p.z);hero.rotation.y=Math.PI;
      hero.userData.walk((t-9)*6.1,.69,0,t);
      scene.update(1/30,t);
    }
    for(const o of [bed,hero,nurse])o.updateMatrixWorld(true);
    return caption;
  }
  const views={
    side:[[3.95,1.41,-1.24],[0,.96,-1.24],39],
    reverse:[[-3.94,1.7,-1.24],[0,.94,-1.24],41],
    high:[[.36,4.95,-.88],[0,.65,-1.26],43],
    front:[[1.86,1.44,-4.75],[0,.92,-1.60],47],
    boots:[[1.54,.34,-.45],[0,.27,0],32],
    hands:[[1.04,1.04,-.68],[.27,.75,0],40],
    sleeve:[[1.45,.97,-.99],[0,.84,0],48],
    low:[[2.75,.38,-1.5],[0,.63,-1.35],48]
  };
  function draw(view='film',origin=p){
    if(view!=='film'){
      const base=a=>[origin.x+a[0],a[1],origin.z+a[2]];
      const [eye,look,fov]=views[view];stage.shot(base(eye),base(look),fov);
    }
    stage.draw();
  }
  return {parts,pose,draw,duration:9,T,root,p,scene,resize:stage.resize,close:stage.dispose};
}
