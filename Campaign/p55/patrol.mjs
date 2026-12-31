// The two lookouts watch the drying yard from the bridge. They can turn
// towards a noise, but only a sustained sighting in a beam costs health.
const {sin,cos,PI,abs,min,max}=Math;
const amber=0xffce67,red=0xff5636,ink=0x38342e,brass=0xb27631;
const rx=3.45,rz=6.24,cz=.38,grace=4;
const defaults={alert:0,side:0,aim:0,turn:0,seen:0,cool:0,off:0,cut:false};
const range=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
function valid(q,d,seconds){
  return Object.keys(q).length===Object.keys(defaults).length&&
    range(q.alert,0,2.4)&&[-1,0,1].includes(q.side)&&range(q.aim,-14,14)&&range(q.turn,0,1)&&
    range(q.seen,0,1)&&range(q.cool,0,grace)&&range(q.off,0,seconds)&&typeof q.cut==='boolean'&&
    (!q.cut||d.handover===true)&&(!q.off||q.cut)&&
    (q.side!==0||(!q.alert&&!q.turn&&!q.seen))&&(!q.seen||q.alert>0&&!q.cool&&!q.off);
}
const blackout=s=>7+(s.entry==='tracks'?3:0)+(s.history.includes('pickWire')?5:0);
const inYard=({z})=>z>-5.86&&z<6.62;
function cover({p:{x,z},d,isLow}){
  if(isLow()){
    if(abs(abs(x)-6)<2.26)return '矮墙';
    if(abs(x)<1.5&&z>1.67&&z<4.6)return '纸垛';
  }
  if(z>-.6&&z<7.9){
    if(d.shade&&abs(x+6)<2.22)return '纸帘';
    if(d.drain&&abs(x-6)<2.22)return '雨沟';
  }
  return '';
}

// A sheared cone keeps the base exactly on the tested ellipse even when
// a guard is aiming obliquely. Only its apex moves relative to the base.
function lookout({T,root,npc,box},side){
  const man=npc(0,-5,0,0x50473e);
  man.name=side<0?'bridge-sentry-west':'bridge-sentry-east';
  man.position.y=3.34;
  const y=1.01,hand=.34,front=.41;
  const lantern=box(hand,y-.165,front,.19,.26,.19,brass,0,man);
  lantern.material=new T.MeshBasicMaterial({color:amber});
  for(const h of [y-.035,y-.305])box(hand,h,front,.24,.054,.24,ink,0,man);
  const veil=(opacity)=>new T.MeshBasicMaterial({color:amber,opacity,transparent:true,
    depthWrite:false,side:T.DoubleSide});
  const n=36,geo=new T.BufferGeometry(),vertices=new T.BufferAttribute(new Float32Array(3*(n+1)),3);
  const index=[];
  for(let i=0;i<n;i++){
    const a=2*PI*i/n;
    vertices.setXYZ(i+1,rx*cos(a),0,rz*sin(a));
    index.push(0,i+1,1+(i+1)%n);
  }
  geo.setAttribute('position',vertices);geo.setIndex(index);
  const beam=new T.Mesh(geo,veil(.11)),spot=new T.Mesh(new T.CircleGeometry(1,n),veil(.39)),
    rim=new T.Mesh(new T.RingGeometry(.977,1,n),veil(.87));
  beam.frustumCulled=false;
  for(const m of [spot,rim]){m.rotation.x=-PI/2;m.scale.set(rx,rz,1)}
  root.add(beam,spot,rim);
  const lamp=new T.PointLight(amber,1.5,5);root.add(lamp);
  const top=new T.Vector3();
  function paint(t,q){
    const tracking=q.side===side&&q.alert>0,lit=!q.off;
    const phase=t*.44+(side<0?0:1.85);
    man.position.x=side*(7+5.76*sin(phase));
    const walk=side*cos(phase);
    man.rotation.y=Math.atan2(this.x-man.position.x,5.4)+(tracking?0:walk*.85);
    man.userData.walk(t*8.25,.85*abs(walk),0,t);
    man.userData.reach(1,hand,y,front);
    const color=tracking?red:amber;
    lantern.material.color.setHex(lit?color:ink);
    lamp.intensity=lit?(tracking?2.1:1.52):0;
    beam.visible=spot.visible=rim.visible=lit;
    if(!lit)return;
    for(const m of [beam,spot,rim])m.material.color.setHex(color);
    spot.material.opacity=tracking?.38+.24*q.seen:.38;
    lamp.color.setHex(color);lamp.position.set(this.x,1.24,cz);
    beam.position.set(this.x,.065,cz);
    spot.position.copy(beam.position);rim.position.set(this.x,.071,cz);
    lantern.getWorldPosition(top).sub(beam.position);
    vertices.setXYZ(0,top.x,top.y,top.z);vertices.needsUpdate=true;
  }
  return {side,x:0,paint};
}

// Replaces only the P5 bridge guard in the new build. Keep the kiln, the
// stretcher and every original point and collision volume in the map.
export function bridgePatrol(api){
  const {d,local:q,p,box,sound}=api;
  if(!Object.keys(q).length)Object.assign(q,defaults);
  const pair=[lookout(api,-1),lookout(api,1)];
  const shade=box(-4.31,2.58,2.57,.14,2.51,4.98,0x397b86);
  const prints=Array.from({length:9},(_,i)=>box(6+.15*(i%2?1:-1),.032,7-i*.68,.15,.012,.31,0x795d45));
  const coat=api.s.history.includes('pickCoat'),carry=api.s.entry==='stretcher';
  const dial=breaker(api);
  const searching=()=>q.alert>0&&inYard(p)&&!cover(api);
  function update(dt,t){
    shade.scale.y=d.shade?2.51:.22;shade.position.y=d.shade?1.52:2.66;
    for(const m of prints)m.visible=!d.drain&&api.s.world.wet;
    const shelter=cover(api),yard=inYard(p),open=yard&&!shelter;
    const low=api.isLow(),gait=api.motion();
    if(dt){
      q.cool=max(0,q.cool-dt);q.off=max(0,q.off-dt);q.alert=max(0,q.alert-dt);
      q.turn=q.alert?min(1,q.turn+dt*2.4):max(0,q.turn-dt*1.3);
      if(!q.turn)q.side=0;
    }
    let found=null,nearest=null;
    for(const lamp of pair){
      const side=lamp.side;
      const sweep=side*(6.85+6.18*sin(t*.44+(side<0?0:1.85)))+sin(t*1.5)*.74;
      lamp.x=side===q.side?sweep+(q.aim-sweep)*q.turn:sweep;
      const dist=abs(lamp.x-p.x);
      if(!nearest||dist<abs(nearest.x-p.x))nearest=lamp;
      if(!q.off&&open&&(dist/rx)**2+((p.z-cz)/rz)**2<1&&(!found||side===q.side))found=lamp;
    }
    // Running on clay carries across the yard. The wet stone and loose
    // boards in the inner aisles give away walking feet too. No aiming
    // through cover: the light stays on the last sighting or footstep.
    const heard=open&&!q.off&&!low&&(gait==='run'||
      gait==='walk'&&(!carry||api.s.world.wet||abs(p.x)<3.7));
    if(dt){
      if(found||heard){
        if(!q.alert)sound('knock');
        const target=found||(!q.alert?nearest:null);
        if(target&&target.side!==q.side){q.side=target.side;q.turn=0}
        q.aim=p.x;q.alert=2.4;
      }
      const speed=low?(coat?.27:.36):gait==='run'?1.14:.78;
      q.seen=found&&!q.cool?min(1,q.seen+speed*dt):max(0,q.seen-dt*(shelter?2.8:1.1));
      if(q.seen>=1){
        q.seen=0;q.cool=grace;
        sound('gate');api.hit();
        api.tell('桥上传来枪响，左臂又伤了。先找掩护，再看手记。',3.2);
      }
    }
    dial();for(const lamp of pair)lamp.paint(t,q);
    const tip=q.off?'巡灯熄灭 · 还剩 '+Math.ceil(q.off)+' 秒':
      shelter==='纸垛'?(q.cut?'纸垛掩护 · 灯闸失灵':d.handover?'纸垛掩护 · 蹲着靠近灯闸':'纸垛掩护 · 先回旧窑交接'):
      shelter?shelter+'掩护 · 贴墙蹲行':
      q.cool&&found?'仍在灯下 · 快离开红圈':
      q.seen>0&&found?'暴露 '+Math.ceil(q.seen*100)+'% · 离开红光或躲到矮墙下':
      q.alert?'哨兵在找声源 · 蹲下转移':
      low?'低姿无声 · 绕开亮圈':
      carry&&!api.s.world.wet&&abs(p.x)>=3.7?'布裹鞋底 · 轻走无声，避开亮圈':'贴矮墙蹲行 · 脚步会引来巡灯';
    api.warn(yard?tip:'');
  }
  return {update,canMove:()=>true,inYard:()=>inYard(p),concealed:()=>!!cover(api),searching};
}

function breaker(api){
  const {box,d,local:q,s}=api;
  const seconds=blackout(s),tracks=s.entry==='tracks',wire=s.history.includes('pickWire');
  // Mount the box flush with the south side of the existing central table.
  box(0,.81,1.58,.74,.86,.18,ink);
  box(0,.83,1.68,.6,.7,.04,brass);
  const lever=box(0,.86,1.76,.34,.1,.2,0xa33829);
  const light=box(0,1.06,1.715,.21,.09,.04,amber);
  const sign=api.sign(0,1.46,1.77,'灯闸',.93);
  if(tracks)for(let j=0;j<5;j++)for(const side of [-1,1])
    box(.19*side,.026,3.24+j*.9,side>0?.088:.049,.014,.57,0x458194);
  api.point({id:'blackout',x:0,z:2.24,r:1.46,
    when:()=>d.handover&&!q.cut&&!d.guiding&&!d.signal,
    label:(wire?'用剪钳剪断灯线':'拉下灯闸')+' · 熄灯 '+seconds+' 秒',
    run(){
      if(q.cut)return;
      Object.assign(q,{off:seconds,cut:true,alert:0,aim:0,turn:0,side:0,seen:0});
      api.sound('gate');api.tell('灯灭了。绕过纸垛，从桌子两边穿过去！',3);
    }});
  return ()=>{
    lever.rotation.x=q.off?.8:-.8;lever.position.y=q.off?.69:.89;
    light.visible=!q.off;sign.visible=!q.cut&&d.handover&&api.p.z>1.8&&api.p.z<9;
  };
}

export function patrol(api,map){
  if(api.s.chapter!=='c3')return map;
  // The narrow bridge pillars stay solid underfoot. Fade only pillars
  // between the player and the camera instead of collapsing the camera arm.
  const pillars=api.bridgePosts||[];
  for(const m of pillars){
    m.material=m.material.clone();m.material.transparent=true;
  }
  map.frame=eye=>{
    const p=api.p;
    for(const m of pillars){
      let alpha=1;
      if(eye){
        const dx=eye.x-p.x,dz=eye.z-p.z,len=Math.hypot(dx,dz)||1;
        const x=m.position.x-p.x,z=m.position.z-p.z;
        const along=(x*dx+z*dz)/len,away=abs(x*dz-z*dx)/len;
        if(along>0&&along<len+.4)alpha=min(1,max(.03,(away-.26)/.48));
      }
      m.material.opacity=alpha;m.material.depthWrite=alpha>=1;
    }
  };
  map.validateExtras=()=>valid(api.local,api.d,blackout(api.s));
  const objective=map.objective;
  map.objective=()=>{
    const {p,s,d,local:q}=api;
    if(q.off&&inYard(p))return p.z>1.8?'巡灯已灭，绕过纸垛，从桌旁穿过桥洞':'趁灯灭穿过桥洞，左去电台，右走东堤';
    if(d.handover&&!d.guiding&&!d.signal&&p.z>1.8&&abs(p.x)<3.6&&!q.cut){
      if(p.z<6.62)return '蹲到纸垛背后拉灯闸，或退回两侧纸棚';
      return s.entry==='tracks'?'老柏的蓝辙指向灯闸。左去电台，右走东堤':
        '阿禾帮你裹了鞋。沿两侧干地轻走无声，左去电台，右走东堤';
    }
    return objective();
  };
  return map;
}
