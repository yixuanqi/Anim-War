// Aiming and vision use the real solid triangles. Character displacement
// and the trailing camera keep their generous original safety margins.
// Static cells are already in world coordinates. Moving/transformed objects
// (e.g. the mill and barn) continue to use the standard Three.js raycaster.
function makeCover353(){
 const bins=new Map(),extra=[],indexSize=6;
 const cell=x=>Math.floor(x/indexSize),key=(i,j)=>i*1024+j;
 const v0=V(),v1=V(),v2=V(),point=V(),ray=new T.Ray();
 const fallback=new T.Raycaster();
 let serial=0;
 function add(mesh,part){
  const g=mesh.geometry,positions=g.attributes.position,indices=g.index.array;
  const box=new T.Box3(),end=part.start+part.count;
  for(let i=part.start;i<end;i++)box.expandByPoint(point.fromBufferAttribute(positions,indices[i]));
  const item={...part,end,positions,indices,mesh,box,stamp:0};
  for(let i=cell(box.min.x);i<=cell(box.max.x);i++){
   for(let j=cell(box.min.z);j<=cell(box.max.z);j++){
    const id=key(i,j);
    if(!bins.has(id))bins.set(id,[]);
    bins.get(id).push(item)
   }
  }
 }
 for(const mesh of combat.physical){
  if(mesh===combat.landMesh){
   // PlaneGeometry emits six indices for each quad, row by row.
   const {widthSegments:w,heightSegments:h}=mesh.geometry.parameters;
   for(let row=0;row<h;row++)for(let x=0;x<w;x+=8)
    add(mesh,{start:(row*w+x)*6,count:Math.min(w-x,8)*6,source:mesh.id});
  }else if(mesh.userData.parts353){
   for(const part of mesh.userData.parts353)add(mesh,part);
   delete mesh.userData.parts353
  }else extra.push(mesh)
 }
 // Walk short portions of the ray, including both cells at each crossing.
 // Stamp primitives that span more than one cell to avoid duplicate checks.
 function cast(origin,dir,limit,eyes=false){
  ray.set(origin,dir);serial++;
  let nearest=limit,hit=null;
  const step=indexSize/Math.max(.001,Math.abs(dir.x),Math.abs(dir.z));
  let x=cell(origin.x),z=cell(origin.z);
  for(let u=0;u<nearest;u+=step){
   const t=Math.min(nearest,u+step);
   const ex=cell(origin.x+dir.x*t),ez=cell(origin.z+dir.z*t);
   for(let i=Math.min(x,ex);i<=Math.max(x,ex);i++)for(let j=Math.min(z,ez);j<=Math.max(z,ez);j++){
    const items=bins.get(key(i,j));if(!items)continue;
    for(const part of items){
     if(part.stamp===serial||eyes&&part.leaves)continue;
     part.stamp=serial;
     const {box,positions,indices}=part;
     if(!ray.intersectBox(box,point)||point.distanceToSquared(origin)>nearest*nearest&&!box.containsPoint(origin))continue;
     for(let n=part.start;n<part.end;n+=3){
      v0.fromBufferAttribute(positions,indices[n]);
      v1.fromBufferAttribute(positions,indices[n+1]);
      v2.fromBufferAttribute(positions,indices[n+2]);
      if(!ray.intersectTriangle(v0,v1,v2,true,point))continue;
      const d=point.distanceTo(origin);
      if(d>=.022&&d<nearest){
       nearest=d;hit={object:part.mesh,distance:d,source:part.source,faceIndex:n/3}
      }
     }
    }
   }
   x=ex;z=ez
  }
  fallback.set(origin,dir);fallback.near=.022;fallback.far=nearest;
  const other=fallback.intersectObjects(extra,false)[0];
  if(other&&other.distance<nearest){other.source=other.object.id;return other}
  return hit
 }
 return cast
}
function segmentClear353(a,b,eyes=false){
 const d=b.clone().sub(a),len=d.length();
 if(len<=.022)return true;
 const hit=combat.cast353(a,d.normalize(),len,eyes);
 return !hit||hit.distance>=len-.001
}
function vision353(a,b){return segmentClear353(a,b,true)}
// With the rifle down and a clear, stationary camera, avoid testing a
// distant sentry's animated silhouette every frame. Retest immediately on
// input. Scope, obstruction and shot queries always use the displayed pose.
let restCover353=null;
function drawCover353(dt=0){
 const c=combat,warning=$('#cover353'),mark=$('#contact353');
 if(c.range||!gunReady()||routePlan||c.reloadU>=0||c.drawU>=0||c.boltU>=0||c.boltDelay>0||c.queued){
  restCover353=null;warning.hidden=mark.hidden=true;return null
 }
 const idle=dt>0&&!c.aim&&!c.zoom&&!c.calm&&!c.raisePose&&motion.move<.01&&
  Math.abs(motion.low-Number(params.crouch))<.01;
 const prev=restCover353;
 if(idle&&prev&&clock-prev.time+dt<.1&&prev.rot===rig.rot&&prev.pitch===rig.pitch&&
    prev.weapon===c.weapon&&prev.low===params.crouch&&prev.eye.distanceToSquared(camera.position)<1e-8)
  return null;
 const dir=camera.getWorldDirection(V());
 const sight=sightTrace3(dir,115),field=fieldShot3(sight,dir);
 restCover353=idle&&!field.blocked?{time:clock,rot:rig.rot,pitch:rig.pitch,weapon:c.weapon,
  low:params.crouch,eye:camera.position.clone()}:null;
 if(warning.hidden===field.blocked)warning.hidden=!field.blocked;
 if(!field.blocked&&!mark.hidden)mark.hidden=true;
 if(field.blocked){
  // At rest, hip-fire sway can skim scenery far behind the actual threat.
  // Retain the live contact marker without flashing a text box while walking.
  const quiet=!c.aim&&!c.zoom&&!sight.enemy&&field.dist>6;
  warning.classList.toggle('compact353',quiet);
  put('#cover353',quiet?'':field.reason==='muzzle'?'枪口前有障碍':field.result.kind==='dirt'?'开枪会打到地面':'开枪会打到掩体');
  const p=field.result.p.clone().project(camera);
  const x=p.x*innerWidth/2,y=-p.y*innerHeight/2;
  const distance=Math.hypot(x,y);
  // Offscreen contact is described at the reticle, never marked at a
  // fictitious point on the rim of the scope.
  mark.hidden=p.z<0||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1||distance<10||
    c.glass&&distance>Math.min(.445*innerHeight,.46*innerWidth)-12;
  if(!mark.hidden){
   mark.style.left=Math.round(innerWidth/2+x)+'px';
   mark.style.top=Math.round(innerHeight/2+y)+'px'
  }
 }
 return field
}
