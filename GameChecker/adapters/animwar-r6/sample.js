// Read only. Installed in a temporary copy of the closure, after the first menu draw.
const rx={frames:[],events:[],shots:[],ticks:[],n:0,id:0};
window.r6Read=rx;
function rxInput(type,values){
 const p=sx.player;
 rx.events.push({id:++rx.id,frame:rx.n+1,t:performance.now(),tick:sx.tick,aim:p.aim,focus:sxFocus,type,...values})
}
function rxFrame(dt,anchor,end,h){
 if(sxPage)return;
 const p=sx.player,c=camera.position,dir=camera.getWorldDirection(V()),n=camera.near;
 const m=camera.matrixWorld.elements,prev=rx.frames.at(-1),g=renderer.domElement.getBoundingClientRect(),r=document.querySelector('#sxRet').getBoundingClientRect();
 const corner=(i,j)=>V(i,j,-1).unproject(camera), corners=[corner(1,1),corner(-1,1),corner(-1,-1),corner(1,-1)];
 const path=prev?traceSX(V(...prev.pos),c,0):null,clip=corners.map((q,i)=>traceSX(q,corners[(i+1)%4],0).id||traceSX(c,q,0).id).find(Boolean);
 const bv=hero.position.clone(),project=y=>bv.clone().add(V(0,y,0)).project(camera).toArray();
 const box=new T.Box3().setFromObject(hero),pts=[];
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])pts.push(V(x,y,z).project(camera));
 const fg=heightSX(c.x,c.z), prefs=typeof r6Prefs==='undefined'?null:r6Prefs;
 rx.frames.push({i:++rx.n,t:performance.now(),dt,tick:sx.tick,input:rx.id,lock:!!document.pointerLockElement,focus:document.hasFocus(),
  x:p.x,z:p.z,stance:p.stance,prone:p.prone,crouch:p.crouch,view:p.view,pitch:p.pitch,body:p.yaw,model:hero.rotation.y,noise:p.noise,move:p.move,run:p.run,layer:p.layer,
  vault:p.vault,press:p.press,wrap:p.wrap,dive:p.dive,job:m6Job?.kind||m6Job?.type,aim:p.aim,ads:sxMouse||sxAim,read:sxFocus,zoom:focusLensSX,ammo:p.ammo,hp:p.hp,time:sx.time,
  pos:c.toArray(),anchor:anchor.toArray(),end:end.toArray(),quat:camera.quaternion.toArray(),matrix:m.slice(),proj:camera.projectionMatrix.elements.slice(),
  ray:dir.toArray(),yaw:Math.atan2(dir.x,dir.z),dip:-Math.asin(dir.y),roll:Math.atan2(m[1],m[5]),fov:camera.fov,aspect:camera.aspect,
  dist:anchor.distanceTo(c),ground:fg,floor:floorAtSX(p),clear:c.y-fg,visible:hero.visible,bounds:['x','y'].flatMap(k=>[Math.min(...pts.map(a=>a[k])),Math.max(...pts.map(a=>a[k]))]),ref:project(1),
  source:h.id,frac:h.f,clip:clip||'',path:path?.id||'',inside:traceSX(c,c,.04).id,wall:traceSX(anchor,c,0).id,
  canvas:[g.x,g.y,g.width,g.height],ret:r.width?[r.x+r.width/2,r.y+r.height/2]:null,side:prefs?tpsRig?.side:null,arm:prefs?tpsRig?.arm:null,
  tip:sxTipTime>0?sxTip:'',world:[sx.seed,sx.river?.phase,sx.units.map(e=>[e.x,e.z,e.hp,e.mode])].flat(1)})
}
function rxGun(a,dir,m,q,hit,actor){
 const solid=traceSX(m,q);
 rx.shots.push({t:performance.now(),frame:rx.n,tick:sx.tick,a:a.toArray(),dir:dir.toArray(),m:m.toArray(),q:q.toArray(),solid:solid.id,hit:hit.id,actor:actor?.id,ammo:sx.player.ammo,damage:actor?.hp})
}
