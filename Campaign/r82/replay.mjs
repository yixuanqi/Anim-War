// Re-scrubbing a stateful stepper changes its support foot. Simulate once
// in order, cache local transforms, then pose the same meshes on either seek.
// This module only runs in the two comparison iframes.
export function replay(s){
  const {bed,party}=s.parts,objects=[],frames=[];
  for(const node of [bed,party[0].a,party[1].a])node.traverse(o=>objects.push(o));
  const legs=party.slice(0,2).flatMap(p=>p.a.userData.legs);
  let n=0,x=-6,z=4.5;
  s.pose(9);
  function segment(count,vx,vz,label){
    for(let i=0;i<count;i++){
      x+=vx/30;z+=vz/30;
      s.pose(9+(++n)/30,{x,z});
      const values=new Float32Array(objects.length*11);
      objects.forEach((o,j)=>{
        o.position.toArray(values,j*11);
        o.quaternion.toArray(values,j*11+3);
        o.scale.toArray(values,j*11+7);
        values[j*11+10]=+o.visible;
      });
      frames.push({x,z,values,label});
    }
  }
  const d=1.6/Math.SQRT2;
  segment(12,0,0,'起步前');
  segment(30,1.6,0,'横移　·　观察支撑脚与地板的相对位置');
  segment(30,-d,d,'斜退　·　观察两人换脚的时机');
  segment(14,0,0,'急停　·　观察重心和担架的余动');
  segment(16,0,-1.6,'再起步');
  segment(18,-1.6,0,'左移　·　观察双手是否贴住横杆');
  segment(9,1.6,0,'反向换步');
  segment(82,0,-1.6,'直行　·　观察鞋底经过凸起的板缝');
  segment(20,0,0,'收步');
  return (time,view)=>{
    const frame=Math.round(time*30);
    if(view==='hands'&&frame<=270)view='wrists';
    if(view==='reverse')view='bystander';
    if(view==='boots')view='pivot';
    if(frame<=270){
      const caption=s.pose(frame/30);
      s.draw(view);
      return caption;
    }
    const {x,z,values,label}=frames[frame-271];
    objects.forEach((o,j)=>{
      o.position.fromArray(values,j*11);
      o.quaternion.fromArray(values,j*11+3);
      o.scale.fromArray(values,j*11+7);
      o.visible=!!values[j*11+10];
    });
    for(const l of legs)l.calf.userData.tuck(l.foot);
    s.draw(view==='film'?'front':view,{x,z});
    return label;
  };
}
