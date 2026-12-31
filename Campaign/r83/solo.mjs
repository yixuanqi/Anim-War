// Replay independent full-speed walking cycles without touching the saves or the game clock.
import {actor as previewActor} from 'aw/web/actors.mjs';
export function preview(s){
  const carry=replay(s),cast=[s.parts.bed,...s.parts.party.slice(0,2).map(p=>p.a)];
  const solo=previewActor(s.root,0x939439,true);
  const nodes=[];
  solo.traverse(o=>nodes.push(o));
  const archive=[];
  function take(pain){
    // New rig per take. The renderer reuses the first rig, applying local poses only.
    const model=pain<.5?solo:previewActor(s.root,0x939439,true);
    const mesh=[];
    model.traverse(o=>mesh.push(o));
    if(mesh.length!==nodes.length)throw Error('walk preview topology');
    model.rotation.y=Math.PI;
    let amount=0;
    const frames=[];
    for(let i=0;i<=60;i++){
      model.position.set(-6,0,4.5-i*.1);
      if(i)amount+=(1-amount)*.42;
      model.userData.walk(.1*i*Math.PI/.51,amount,0,i/30,{mode:i?'walk':'rest',pain,dt:i?1/30:0});
      const pose=new Float32Array(mesh.length*11);
      mesh.forEach((o,k)=>{
        o.position.toArray(pose,11*k);o.quaternion.toArray(pose,11*k+3);
        o.scale.toArray(pose,11*k+7);pose[11*k+10]=+o.visible;
      });
      frames.push(pose);
    }
    if(model!==solo)s.root.remove(model);
    archive.push(frames);
  }
  take(.27);take(.95);solo.visible=false;
  return (t,v,index=0)=>{
    cast.forEach(o=>o.visible=!index);
    solo.visible=!!index;
    if(!index)return carry(t,v);
    const pose=archive[index-1][Math.round(t*30)];
    nodes.forEach((o,k)=>{
      o.position.fromArray(pose,11*k);o.quaternion.fromArray(pose,11*k+3);
      o.scale.fromArray(pose,11*k+7);o.visible=!!pose[11*k+10];
    });
    for(const l of solo.userData.legs)l.calf.userData.tuck(l.foot);
    const name=({film:'fore',front:'fore',boots:'detail',hands:'hands',reverse:'reverse'})[v]||v;
    const center=['fore','detail','hands','sleeve'].includes(name)?0:1.24;
    s.draw(name,{x:solo.position.x,z:solo.position.z+center});
    return (index===1?'正常步行':'负伤步行')+'　·　同速 3 米 / 秒，切换两种步态时保留当前帧';
  };
}
