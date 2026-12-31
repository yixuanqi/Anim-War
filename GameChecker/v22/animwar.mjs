// Only this adapter knows the campaign's roles, timing and scene layout.
// Render the actual game modules in a second scene, never a player's save.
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
  root.updateMatrixWorld(true);
  stage.horizon(scene.bounds);
  hero.position.set(p.x,0,p.z);
  scene.update(0,0);
  await points.lift.run();
  if(!shot?.frame||!(shot.duration>0))throw Error('no lift film');
  const bed=root.getObjectByName('stretcher'),patient=root.getObjectByName('xiaohuai'),nurse=root.getObjectByName('ahe');
  const main=o=>o.isMesh&&o.material.side!==T.BackSide;
  function role(o,key,legacy){
    const result=o.getObjectByName(key)||legacy;
    if(!result)throw Error('missing part '+key);
    return result;
  }
  function rig(a){
    const {torso,head}=a.userData,skin=torso.parent;
    const arms=torso.children.filter(main),feet=skin.children.filter(o=>o.isGroup&&o!==torso);
    const sides=[-1,1].map((d,i)=>{
      const foot=role(a,'boot'+d,feet[i]);
      return {sole:role(foot,'sole',foot.children[0]),vamp:role(foot,'vamp',foot.children[1]),
        palm:role(a,'palm'+d,arms[i*4+3]),upper:role(a,'upper'+d,arms[i*4]),fore:role(a,'fore'+d,arms[i*4+1])};
    });
    return {a,sides,head:role(head,'face',head.children.find(main))};
  }
  const party=[hero,nurse,patient].map(rig);
  const pieces=bed.children.filter(main);
  const parts={bed,party,ground,rails:['rail-1','rail1'].map((k,i)=>role(bed,k,pieces.filter(o=>o.scale.z>3)[i])),
    mat:role(bed,'mattress',pieces.find(o=>o.scale.z===1.81)),
    cushion:role(bed,'pillow',pieces.find(o=>o.scale.z===.42)),
    cover:role(bed,'cover',pieces.find(o=>o.geometry.type==='DodecahedronGeometry'))};
  function pose(t){
    if(t<=shot.duration){
      p.x=-6;p.z=4.5;hero.position.set(p.x,0,p.z);
      shot.frame(t);
    }else{
      const seconds=t-shot.duration;
      p.z=4.5-1.6*seconds;hero.position.set(p.x,0,p.z);hero.rotation.y=Math.PI;
      hero.userData.walk(seconds*6.1,.69,0,t);
      scene.update(1/30,t);
    }
    for(const o of [bed,hero,nurse])o.updateMatrixWorld(true);
    return caption;
  }
  // Eye and focus are in one stable frame relative to the rear carrier.
  const views={
    side:[[3.95,1.41,-1.24],[0,.96,-1.24],39],
    reverse:[[-3.94,1.7,-1.24],[0,.94,-1.24],41],
    high:[[.36,4.45,-.88],[0,.65,-1.26],42],
    front:[[1.86,1.44,-4.75],[0,.92,-1.60],47],
    boots:[[1.03,.31,-.67],[0,.22,0],32],
    hands:[[1.04,1.04,-.68],[.27,.75,0],40],
    sleeve:[[1.45,.97,-.99],[0,.84,0],48],
    low:[[2.75,.38,-1.5],[0,.63,-1.35],48]
  };
  const base=(a)=>[p.x+a[0],a[1],p.z+a[2]];
  function draw(view='film'){
    if(view!=='film'){
      const [eye,look,fov]=views[view];
      stage.shot(base(eye),base(look),fov);
    }
    stage.draw();
  }
  return {parts,pose,draw,duration:shot.duration,T,resize:stage.resize,close:stage.dispose};
}

function vertices(mesh){
  const pos=mesh.geometry.attributes.position;
  return Array.from({length:pos.count},(_,i)=>[pos.getX(i),pos.getY(i),pos.getZ(i)]);
}
export function analyze(table,shape,checks,snapshot){
  const {T,parts:{party,bed,mat,cushion,cover,rails},pose}=table;
  const first={},frames=[],events=[],grasp=[];
  const report=(id,hit,t,details)=>{
    if(!hit)return;
    if(!first[id])first[id]={time:t,details};
    events.push(id);
  };
  const form={};
  pose(0);
  for(const [i,who] of party.entries())for(const [j,s] of who.sides.entries()){
    form['shoe.'+i+'.'+j]=shape.inspectForm('shoe',[vertices(s.sole),vertices(s.vamp)]);
    form['sleeve.'+i+'.'+j]=shape.inspectForm('sleeve',[vertices(s.upper),vertices(s.fore)]);
  }
  form.cover=shape.inspectForm('cover',[vertices(cover)]);
  const {head,sides}=party[2];
  const pair=(id,a,b,t,opts={})=>{
    const v=checks.intersect(a,b,{tolerance:.002,...opts});
    report(id,v.hit,t,v);
  };
  for(let frame=0;frame<=Math.round((table.duration+1.5)*30);frame++){
    const time=frame/30,start=events.length;
    pose(time);
    const grips=[];
    for(const [i,who] of party.entries()){
      const [a,b]=who.sides;
      pair('self.palms.'+i,a.palm,b.palm,time);
      pair('self.soles.'+i,a.sole,b.sole,time);
      for(const [j,s] of who.sides.entries()){
        pair('self.face-hand.'+i+'.'+j,who.head,s.palm,time);
        if(i===2)continue;
        const sole=new T.Box3().setFromObject(s.sole,true);
        const foot=sole.getCenter(new T.Vector3());
        const down=new T.Raycaster(new T.Vector3(foot.x,.25,foot.z),new T.Vector3(0,-1,0),0,.4);
        const surface=down.intersectObjects(table.parts.ground,false)[0];
        if(!surface)throw Error('missing floor under carrier');
        const depth=surface.point.y-sole.min.y;
        report('ground.sole.'+i+'.'+j,depth>.008,time,{depth});
        // Only hands under load have a grip constraint. The lead hand is
        // released and retaken during the slip. Both bear weight after rise.
        if(i===0&&time<5.6)continue;
        const rod=rails[1-j];
        const anchor=new T.Vector3(j===0?.4:-.4,.059,i===0?-.08:-2.49).applyMatrix4(bed.matrixWorld);
        const g=checks.grip(s.palm,rod,{allowGap:.025,tolerance:.002,anchor,maxDrift:.09});
        report('grip.'+i+'.'+j,g.hit,time,g);
        grips.push(g);
      }
    }
    if(grips.length===4)grasp.push({time,grips});
    pair('support.head',head,mat,time);
    pair('pillow.head',head,cushion,time,{tolerance:.014});
    pair('fabric.head',head,cover,time,{openB:true});
    for(const [i,s] of sides.entries()){
      pair('fabric.shoe.'+i,s.vamp,cover,time,{openB:true});
      pair('support.sole.'+i,s.sole,mat,time);
      for(const part of ['palm','upper','fore']){
        pair('fabric.'+part+'.'+i,s[part],cover,time,{openB:true});
        pair('support.'+part+'.'+i,s[part],mat,time);
      }
    }
    const pos=bed.getWorldPosition(new T.Vector3());
    if(![pos.x,pos.y,pos.z,...grips.flatMap(g=>g.center)].every(Number.isFinite))throw Error('non-finite rig');
    frames.push({time,problems:events.slice(start),grips:grips.map(g=>[g.gap,g.embedded])});
    snapshot?.(frame);
  }
  const motion=checks.sequence(grasp,{maxSpanChange:.09,maxJump:.14});
  const discontinuity=motion.issues.find(i=>i.kind==='span'||i.kind==='jump');
  if(discontinuity)report('team.drift',true,discontinuity.time,discontinuity);
  const counts={};
  for(const id of events)counts[id]=(counts[id]||0)+1;
  return {fps:30,frames,counts,first,form,motion,risks:Object.keys(form).filter(k=>form[k].risk)};
}
