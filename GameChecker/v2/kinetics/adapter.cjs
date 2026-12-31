'use strict';

// Stringified and installed at the simulation QA seam in a disposable page.
// Only this module knows local entity names, rig sockets and perception APIs.
// The scorer never sees either identifiers or positions when classifying.
function probe() {
  const capabilities={
    simulation:typeof sx!=='undefined' && typeof sxPage!=='undefined' && typeof freshSX==='function' &&
      typeof stepSX==='function' && typeof beginSX==='function' && typeof SX_STEP==='number',
    rig:typeof dutyActorsSX!=='undefined' && typeof dutyActorsSX?.get==='function' &&
      typeof drawDutySX==='function' && typeof V==='function' &&
      (typeof riverFloor24==='function'||typeof heightSX==='function'),
    prepare:typeof prepareMotionSX==='function',setup:typeof setupDutySX==='function',
    perception:typeof seeSX==='function' && typeof sxLog!=='undefined' &&
      typeof gapSX==='function' && typeof riverLane24==='function' && typeof bodyBlockedSX==='function',
    inspection:typeof sxRender==='function' && typeof camera!=='undefined' && typeof renderer!=='undefined' &&
      typeof traceSX==='function' && typeof scene!=='undefined',
    corridor:typeof validSX==='function' && typeof blockSX==='function' &&
      typeof heightSX==='function' && typeof eyeSX==='function' && typeof targetSX==='function' &&
      typeof traceSX==='function' && typeof T!=='undefined' && typeof T.Triangle==='function'
  };
  window.gcKinetics={capabilities};
  if(!capabilities.simulation || !capabilities.rig) return;
  const dt=SX_STEP, round=n=>Math.round(n*1e5)/1e5;
  const floorFor=e=>typeof riverFloor24==='function'?riverFloor24(e):heightSX;
  const point=e=>[round(e.x),round(e.z)];
  const actor=e=>dutyActorsSX.get(e.id);
  const job=e=>e.role==='guard'?'combat':e.role==='patient'?'civilian':'support';
  const capable=e=>(typeof idleAbleSX==='function'?idleAbleSX(e):
    e.hp>0&&!e.gone&&!e.riding&&e.role!=='patient') && !!actor(e)?.root?.visible;
  const hasRig=a=>{
    const mesh=node=>node?.children?.some(c=>c.isMesh&&c.geometry?.attributes?.position);
    return !!a?.body && mesh(a.head) && mesh(a.rifle) && a.arms?.length===2 &&
      a.arms.every(v=>mesh(v.bootSX) && mesh(v.upper) && v.paw?.position);
  };
  const props=a=>['bag','hammer','book','stamp','cup','rifle'].filter(k=>a?.[k]?.visible);
  const gear=e=>actor(e)?.rifle?.visible?'ranged':'none';
  const mark=e=>({tick:sx.tick,at:point(e),bearing:round(e.yaw),pose:e.pose,
    action:e.job,state:e.mode,gear:props(actor(e))});
  const ref=e=>({actor:e.id,name:e.name,role:e.role,job:job(e)});
  const tick=()=>{stepSX();if(capabilities.prepare) prepareMotionSX(dt);drawDutySX(sx,dt)};
  function reset(){
    if ((typeof sxKeys!=='undefined'&&sxKeys.size) || (typeof sxAim!=='undefined'&&sxAim) ||
        (typeof sxMouse!=='undefined'&&sxMouse) || (typeof sxHold!=='undefined'&&sxHold) ||
        (typeof sxWait!=='undefined'&&sxWait)) throw Error('需要独立、无输入的测试页');
    const d=freshSX();
    if(capabilities.setup) setupDutySX(d);
    beginSX(d);
  }
  // Determine heel, toe, butt-plate and sleeve radius from the currently
  // rendered meshes. The cuff and joint socket conventions belong to this rig.
  function shape(node) {
    const geom=node.children.find(c=>c.isMesh)?.geometry;
    if (!geom) throw Error('缺少骨骼绑定网格 '+node.name);
    if(!geom.boundingBox) geom.computeBoundingBox();
    return geom.boundingBox;
  }
  const cache=new WeakMap();
  function rig(a) {
    if(cache.has(a)) return cache.get(a);
    const foot=shape(a.arms[0].bootSX), upper=shape(a.arms[0].upper);
    const butt=shape(a.rifle), extent=shape(a.head);
    const base=foot.min.y, width=(foot.max.x-foot.min.x)*.36, inset=(foot.max.z-foot.min.z)*.16;
    const corners=[-width,width].flatMap(x=>[foot.min.z+inset,foot.max.z-inset].map(z=>V(x,base,z)));
    const tail=[], rear=[];
    const p=a.rifle.children.find(c=>c.isMesh).geometry.attributes.position;
    for(let i=0;i<p.count;i++) if(p.getZ(i)<butt.min.z+.01) {
      tail.push(p.getY(i));
      if(p.getZ(i)<butt.min.z+.0001) rear.push([p.getX(i),p.getY(i),p.getZ(i)]);
    }
    const stock=V(0,(Math.min(...tail)+Math.max(...tail))*.5,butt.min.z);
    const radius=(upper.max.x-upper.min.x)*.5;
    const height=a.body.position.y+a.head.position.y+extent.max.y;
    const data={corners,stock,radius,height,rear};
    cache.set(a,data);
    return data;
  }
  function shoulder(e) {
    const a=actor(e), b=a.body, rifle=a.rifle;
    if(!rifle.visible) return null;
    const {stock,radius}=rig(a);
    const end=stock.clone().applyQuaternion(rifle.quaternion).add(rifle.position);
    const shoulders=a.arms.map(arm=>V(arm.s*.346,.565,0).applyQuaternion(b.quaternion).add(b.position));
    const i=Number(shoulders[1].distanceTo(end)<shoulders[0].distanceTo(end));
    const offset=end.clone().sub(shoulders[i]);
    // Point-to-triangle distance from the rendered butt-plate centre.
    // The nearest jacket/sleeve surface need not be the shoulder socket.
    let skin=Infinity, nearest;
    const tri=new T.Triangle(), tmp=V();
    for (const node of [a.arms[i].upper,b]){
      const geometry=node.children.find(c=>c.isMesh).geometry;
      const p=geometry.attributes.position, indices=geometry.index;
      const read=(v,j)=>v.fromBufferAttribute(p,indices?indices.getX(j):j)
        .multiply(node.scale).applyQuaternion(node.quaternion).add(node.position);
      for(let j=0;j<(indices?.count??p.count);j+=3){
        read(tri.a,j);read(tri.b,j+1);read(tri.c,j+2);
        if(tri.getArea()<1e-12) continue;
        tri.closestPointToPoint(end,tmp);
        const length=tmp.distanceTo(end);
        if(length<skin){skin=length; nearest=node===b?'torso':'sleeve'}
      }
    }
    return {side:i,stock:end.toArray().map(round),shoulder:shoulders[i].toArray().map(round),
      offset:offset.toArray().map(round),socket:round(offset.length()),sleeveRadius:round(radius),
      nearest,surface:Number.isFinite(skin)?round(skin):null};
  }
  function corridor(e) {
    if(gear(e)!=='ranged' || e.watch24 || e.mode!=='duty') return null;
    const choices=[];
    for(let i=0;i<24;i++) {
      const yaw=e.yaw+i*Math.PI/12,dx=Math.sin(yaw),dz=Math.cos(yaw);
      const range=27, x=e.x+range*dx,z=e.z+range*dz;
      const player={x,z,layer:'land',view:yaw,yaw,prone:1,stance:2,crouch:0,pitch:-.12};
      if(sx.units.some(u=>u!==e && capable(u) && gapSX(u,player)<=range+1)) continue;
      if(bodyBlockedSX({...sx.player,...player},x,z) || traceSX(eyeSX(e),targetSX({...sx.player,...player})).id) continue;
      const heights=[];
      for(let j=0;j<=range+1;j++) {
        const a=e.x+j*dx,b=e.z+j*dz;
        if(riverLane24(a,b,'land',sx.river)!=='land'||blockSX(a,b,2.5,.85)) break;
        heights.push(heightSX(a,b));
      }
      if(heights.length!==range+2) continue;
      const score=Math.max(...heights)-Math.min(...heights);
      choices.push({...ref(e),...mark(e),player,score,range});
    }
    return choices.sort((a,b)=>a.score-b.score)[0]||null;
  }
  function skeleton(e) {
    const a=actor(e), b=a.body, root=a.root, torso=b.position;
    const {corners,stock,radius,height}=rig(a);
    const floor=floorFor(e);
    const head=a.head.position.clone().applyQuaternion(b.quaternion).add(torso);
    const butt=stock.clone().applyQuaternion(a.rifle.quaternion).add(a.rifle.position);
    const feet=[],soles=[],tilt=[],reach=[];
    let gap=Infinity;
    for(const arm of a.arms){
      const shoe=arm.bootSX;
      const shoulder=V(arm.s*.346,.565,0).applyQuaternion(b.quaternion).add(torso);
      gap=Math.min(gap,shoulder.distanceTo(butt)-radius);
      reach.push(round(arm.paw.position.distanceTo(shoulder)));
      let low=Infinity;
      for(const c of corners) {
        const w=c.clone().applyQuaternion(shoe.quaternion).add(shoe.position)
          .multiply(root.scale).applyQuaternion(root.quaternion).add(root.position);
        low=Math.min(low,w.y-floor(w.x,w.z));
      }
      const sole=shoe.position.clone().multiply(root.scale).applyQuaternion(root.quaternion).add(root.position);
      feet.push(round(low)); soles.push(point(sole)); tilt.push(round(shoe.rotation.x));
    }
    return {tick:sx.tick, height:round(height), x:round(root.position.x),z:round(root.position.z),
      facing:round(root.rotation.y),speed:round(e.speed||0),sim:point(e),state:e.mode,pose:e.pose,
      lateral:round(torso.x),lift:round(torso.y),fore:round(torso.z),
      roll:round(b.rotation.z),pitch:round(b.rotation.x),yaw:round(b.rotation.y),
      feet,soles,tilt,reach,head:[round(head.x),round(head.y),round(head.z)],
      stock:a.rifle.visible?round(Math.max(gap,0)):null};
  }
  function fixture(e) {
    // Search the current field of view. No level waypoints or identities.
    for(const range of [10,8,12,6,15]) for(const offset of [0,.27,-.27,.62,-.62,.83,-.83]){
      const angle=e.yaw+offset;
      const x=e.x+Math.sin(angle)*range,z=e.z+Math.cos(angle)*range;
      const layer=riverLane24(x,z,e.layer||'land',sx.river);
      if(!layer || bodyBlockedSX(sx.player,x,z,0,0,angle+Math.PI,layer) ||
         sx.units.some(u=>!u.gone && !u.riding && Math.hypot(u.x-x,u.z-z)<1.7)) continue;
      const facing=angle+Math.PI;
      const player={x,z,layer,view:facing,yaw:facing,stance:0,prone:0,crouch:0,pitch:0};
      const visibility=seeSX(e,{...sx.player,...player});
      if(visibility>.56) return {...ref(e),...mark(e),player,range,offset,visibility:round(visibility)};
    }
    return null;
  }
  function survey(seconds,animationSeconds) {
    reset();
    const tracks=[], roster=sx.units.map(e=>({...ref(e),start:mark(e),active:capable(e),rig:!!hasRig(actor(e))}));
    let lane=null;
    const runs=sx.units.filter(e=>capable(e)&&hasRig(actor(e))).map(e=>({e,path:[],activity:[],frames:[],fixture:null}));
    for(let i=0;i<Math.ceil(seconds/dt) && !sxPage;i++) {
      if(i*dt<animationSeconds) tick(); else stepSX();
      for(const r of runs) {
        const {e}=r;
        if(!capable(e)) continue;
        if(i*dt<animationSeconds) {
          r.frames.push(skeleton(e));
          if(capabilities.perception && sx.river) {
            if(!r.fixture && i%15===6 && e.mode==='duty') r.fixture=fixture(e);
            if(capabilities.corridor && !lane && i%15===0) lane=corridor(e);
          }
        }
        if(i%15===0) {
          const m=mark(e);
          if(i*dt>=animationSeconds) delete m.gear;
          r.path.push(point(e));
          const prev=r.activity.at(-1);
          if(!prev || prev.action!==m.action || prev.pose!==m.pose || prev.state!==m.state)
            r.activity.push(m);
        }
      }
    }
    for(const {e,path,activity,frames,fixture} of runs)
      tracks.push({...ref(e),path,activity,frames,fixture});
    return {roster,tracks,dt,elapsed:sx.tick*dt,animationSeconds,pathDt:dt*15,lane};
  }
  function stage(t) {
    reset();
    for(let i=0;i<t.tick && !sxPage;i++) tick();
    const subject=sx.units.find(e=>e.id===t.actor);
    if(sx.tick!==t.tick || !subject || Math.hypot(subject.x-t.at[0],subject.z-t.at[1])>.001)
      throw Error('无法复现接敌起点');
    Object.assign(sx.player,t.player);
    return subject;
  }
  function encounter(t, seconds) {
    const subject=stage(t), player=sx.player;
    const trace=[], events=[], nearby=sx.units.filter(capable).map(e=>({...ref(e),...mark(e)}));
    let lastShot=subject.shots||0;
    for(let i=0;i<Math.ceil(seconds/dt) && !sxPage;i++) {
      tick();
      const e=subject, seen=seeSX(e,player);
      const fired=(e.shots||0)-lastShot;
      lastShot=e.shots||0;
      const rescue=/救|护送|照看|抬门|担架/.test(e.job) && ['bear','tend'].includes(e.pose);
      trace.push({tick:sx.tick,at:point(e),yaw:round(e.yaw),visibility:round(seen),
        distance:round(gapSX(e,player)),weapon:gear(e),shots:fired,
        state:e.mode,action:e.job,pose:e.pose,props:props(actor(e)),
        confirmed:e.mode==='contact'&&e.fact?.why==='see',rescue,
        fact:e.fact?.why||null,frame:skeleton(e)});
      if(gapSX(player,t.player)>.001) throw Error('威胁在测试期间移动');
    }
    for(const v of sxLog) if(v.tick>t.tick && ['notice','confirm','shot','report','lost','resume','hear',
      'interrupted','grainDown','doorDown'].includes(v.type)) events.push({...v});
    return {fixture:t,nearby,events,trace,end:sxPage||'elapsed',seconds};
  }
  function prepareSearch(t) {
    const e=stage(t);
    // Configure only the stationary listener stimulus. Re-open the staged
    // state to align the player's camera before the page-level virtual shot.
    beginSX(sx);
    const a=actor(e);
    return {valid:validSX(sx)&&!bodyBlockedSX(sx.player,t.player.x,t.player.z),
      mode:e.mode,ammo:sx.player.ammo,stockCentre:rig(a).stock.toArray(),
      rear:rig(a).rear,input:'Space',player:point(sx.player),actor:point(e)};
  }
  function search(t,seconds) {
    const e=sx.units.find(x=>x.id===t.actor);
    const frames=[];
    let shots=e.shots||0;
    for(let i=0;i<Math.ceil(seconds/dt) && !sxPage;i++){
      tick();
      const fired=(e.shots||0)-shots;
      shots=e.shots||0;
      const f=skeleton(e);
      frames.push({...f,gear:gear(e),fired,distance:round(gapSX(e,sx.player)),
        visibility:round(seeSX(e,sx.player)),fact:e.fact?.why||null,
        stockFit:e.mode==='contact' || i%6===0?shoulder(e):null});
    }
    return {frames,events:sxLog.slice(),end:sxPage||'elapsed',ammo:sx.player.ammo};
  }
  function photo(t,frame) {
    const e=stage(t);
    while(sx.tick<frame && !sxPage) tick();
    if(sx.tick!==frame) throw Error('无法重现截图时刻');
    // Draw the actual game camera and HUD. No forced visibility or model edits.
    sxRender(0);
    return {...mark(e),player:point(sx.player),eye:camera.position.toArray(),angle:camera.quaternion.toArray()};
  }
  function inspect({actor:id,from,to,side,frames}) {
    reset();
    const e=sx.units.find(u=>u.id===id);
    const a=frames[0], b=frames.at(-1);
    if(a.tick!==from || b.tick!==to) throw Error('取证片段时钟错误');
    const outputs=[];
    let cam;
    for(const f of [a,b]){
      while(sx.tick<f.tick && !sxPage) tick();
      const r=skeleton(e);
      if(sx.tick!==f.tick || Math.hypot(...r.soles[side].map((n,i)=>n-f.soles[side][i]))>.001)
        throw Error('重跑鞋底位置不一致');
      sxRender(0);
      if(!cam) {
        // Fixed inspection camera. Keep the live player, scene, props, poses
        // and occluders intact. Never substitute this for a gameplay view.
        cam=camera.clone();
        const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
        const target=V(x,floorFor(e)(x,z)+a.height*.38,z);
        const lateral=a.facing+(side?1:-1)*Math.PI/2;
        for(const angle of [0,.45,-.45,.9,-.9,Math.PI]) {
          const yaw=lateral+angle;
          const eye=target.clone().add(V(Math.sin(yaw)*a.height*1.35,a.height*.23,Math.cos(yaw)*a.height*1.35));
          if(traceSX(eye,target).id || traceSX(eye,target.clone().add(V(0,-.32*a.height,0))).id) continue;
          cam.position.copy(eye);
          break;
        }
        cam.fov=50;cam.updateProjectionMatrix();cam.lookAt(target);
      }
      renderer.render(scene,cam);
      outputs.push({tick:sx.tick,sole:r.soles[side],eye:cam.position.toArray(),angle:cam.quaternion.toArray(),
        fov:cam.fov,jpg:renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]});
    }
    return outputs;
  }
  window.gcKinetics={capabilities,survey,encounter,photo,inspect,prepareSearch,search};
}
module.exports={probe};
