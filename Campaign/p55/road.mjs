// The road has two exposed stretches. Lorry right-of-way stays with the
// village map. The watchman changes sides, leaving time to carry the litter.
export function sightline(x,z,t,low){
  const u=t%18,west=x<0;
  const phase=west?u:(u+9)%18;
  const lit=phase<5.5;
  const danger=lit&&!low&&z<-11.4&&z>-16.55&&Math.abs(x)<11.5;
  return {danger,lit,seconds:Math.ceil((lit?5.5:18)-phase)};
}
export function road(a,map){
  const {T,p,box,wall,root,local:q}=a;
  if(!Object.keys(q).length)Object.assign(q,{risk:0,cool:0});
  const known=a.s.known.includes('receipt');
  const ox=.55,oz=-20;
  box(ox,2.58,oz,2.76,.22,1.98,0x63483a);
  for(const x of [-.53,1.63]){
    box(x,2.8,oz,.17,3.32,.19,0x704631);
    box(x,3.49,oz+.68,.1,1.59,.09,0x624730);
  }
  wall(ox,oz,2.76,.38,4.3).cameraSoft=true;
  box(ox,3.44,oz+.68,2.72,.11,.1,0x73513b);
  const guard=a.npc(ox,oz,0,0x4f5d45);guard.position.y=2.69;
  const lamp=box(.35,1.02,.44,.23,.26,.23,0xffbd65,0,guard);
  lamp.material=new T.MeshBasicMaterial({color:0xffac45});
  const zones=[-1,1].map(side=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(11.5,5.15),new T.MeshBasicMaterial({
      color:0xff853a,transparent:true,opacity:.32,depthWrite:false
    }));
    mesh.rotation.x=-Math.PI/2;mesh.position.set(side*5.75,.082,-13.975);root.add(mesh);
    return mesh;
  });
  // Keep the timber rails solid for the player. Only soften the rendering
  // when the active leaf lies across the camera ray, on either side of the gate.
  const rails=a.timberGate.children;
  for(const rail of rails){
    rail.material=rail.material.clone();
    rail.material.transparent=true;
  }
  map.frame=eye=>{
    const helper=a.attendant;
    helper.visible=true;
    if(eye){
      const x=helper.position.x-p.x,z=helper.position.z-p.z;
      const dx=eye.x-p.x,dz=eye.z-p.z,dist=Math.hypot(dx,dz)||1;
      const forward=(x*dx+z*dz)/dist;
      if(forward>0&&forward<dist+.25&&Math.abs(x*dz-z*dx)/dist<.59)helper.visible=false;
    }
    const open=a.d.gate,side=v=>open?v.x+8.5:v.z+20,along=v=>open?v.z+22.5:v.x+6;
    let alpha=1;
    if(eye&&side(p)*side(eye)<=0){
      const t=side(p)/(side(p)-side(eye)||1);
      const offset=Math.abs(along(p)+(along(eye)-along(p))*t);
      const edge=Math.min(1,Math.max(0,(offset-2.7)/.4));
      const eyeDistance=Math.min(1,Math.abs(side(eye))/.4);
      alpha=1-.93*(1-edge)*eyeDistance;
    }
    for(const rail of rails){
      rail.material.opacity=alpha;rail.material.depthWrite=alpha===1;
    }
  };
  const update=map.update;
  map.validateExtras=()=>Object.keys(q).length===2&&Number.isFinite(q.risk)&&q.risk>=0&&q.risk<1&&
    Number.isFinite(q.cool)&&q.cool>=0&&q.cool<=6;
  map.update=(dt,t)=>{
    update(dt,t);
    const low=a.isLow(),carry=map.carrying(),k=sightline(p.x,p.z,t,low);
    const phase=t%18;
    zones[0].visible=phase<5.5;zones[1].visible=phase>=9&&phase<14.5;
    const turning=!(zones[0].visible||zones[1].visible);
    const u=Math.min(1,Math.max(0,(t%9-5.5)/3.5));
    guard.rotation.y=(phase<9?-1:1)*(.77-1.54*u*u*(3-2*u));
    guard.userData.walk(0,0,0,t);guard.userData.reach(1,.35,1.02,.44);
    lamp.material.color.setHex(turning?0x7c634b:k.danger?0xff4520:0xffcc6a);
    if(dt){
      q.cool=Math.max(0,q.cool-dt);
      const perSecond=a.motion()==='run'?1.21:carry?.54:.72;
      q.risk=Math.max(0,q.risk+dt*(k.danger&&!q.cool?perSecond:-2));
      if(q.risk>=1){
        q.cool=6;q.risk=0;a.hit();a.sound('gate');
        a.tell('路口岗哨发现了你。离开橙色路面，再找地方包扎。',4);
      }
    }
    if(p.z> -21.8&&p.z< -6&&Math.abs(p.x)<12){
      const timing=known?'邮亭报时 · '+k.seconds+' 秒后'+(k.lit?'转开':'扫来')+'　':'';
      a.warn(timing+(k.danger&&q.cool?'枪声未停 · 快离开橙区':k.danger?'路口暴露 '+Math.ceil(q.risk*100)+'% · '+(carry?'快过马路':'马上蹲下'):
          low?'低姿通过 · 注意让车':k.lit?carry?'担架不能蹲 · 等岗哨转开':'橙区有哨兵 · 蹲下或等候':'这段路暂时安全 · 注意来车'));
    }
  };
  return map;
}
