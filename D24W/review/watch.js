// A fixed observational camera only in the comparison. The guard runs its
// own duty, sight, heat, alert, aim and firing logic in both versions.
function watchWolves(){
 const app=window.frameElement,clip=app.dataset.scene;
 if(clip==='story')return false;
 if(clip==='yard'){
  const d=freshSX(),yaw=2.62;
  Object.assign(d.player,{x:-9.4,z:12,view:yaw,yaw,pitch:.12,stance:0,prone:0,crouch:0});
  beginSX(d);noteSX('向柴房右侧看 · 右键瞄准，左键开火',4);
  return false
 }
 const [start,length]=({patrol:[239,350],alert:[0,158],pass:[545,170],cot:[0,315],
   mill:[0,0],clerk:[305,155]})[clip];
 let frame=0,run=app.dataset.pause!=='1',speed=Number(app.dataset.speed)||1,stamp=0,clocked=0;
 sxMute=true;hero.visible=false;$('#sx').style.display='none';
 function advance(){
  if(clip==='alert'&&frame===38){
   // Exposure only. Never set a guard's mode, weapon state, target or yaw.
   Object.assign(sx.player,{x:13.5,z:4.5,yaw:0,view:0,aim:1,prone:0,stance:0,pain:0})
  }
  frame++;
  if(frame%2===0)stepSX();
  sxAcc=frame%2/60;
  // Apply the production recoil and tracer lifetime on every sampled frame.
  // Only the actual camera draw is deferred until the frame will be shown.
  if(clip==='alert'){
   const draw=renderer.render;
   try{renderer.render=()=>{};sxRender(1/60)}finally{renderer.render=draw;hero.visible=false}
  }else{prepareMotionSX(1/60);drawDutySX(sx,1/60)}
 }
 function reset(){
  for(const fx of sxEffects){scene.remove(fx.l);fx.l.material.dispose();fx.l.geometry.dispose()}
  sxEffects.length=0;
  // A spectator has no pointer lock, input tape or chapter save.
  sx=freshSX();sxPage='';sxLog.length=0;setupDutySX(sx);dynamicSX(sx);
  hero.visible=false;frame=0;clocked=0;
  for(let n=0;n<start;n++)stepSX();
  resetMotionSX();sxAcc=0;drawDutySX(sx,1/60)
 }
 function cameraAt(eye,focus,angle){
  camera.position.set(...eye);camera.lookAt(...focus);camera.fov=angle;camera.updateProjectionMatrix();
  sun.target.position.set(...focus);sun.position.set(focus[0]-23,36,focus[2]+18)
 }
 function paint(){
  if(clip==='patrol'){
   const z=3-clamp((frame-64)/60,0,5)*1.47;
   cameraAt([13.2,1.62,z-3.56],[8.78,1.32,z],35)
  }
  if(clip==='alert')cameraAt([13.2,1.66,.22],[9,1.32,3],35);
  if(clip==='pass')cameraAt([-5.74,3.55,-6.28],[-4.58,1.19,-1.21],38);
  if(clip==='cot')cameraAt([-16,1.82,8.1],[-5,1.3,4],23);
  if(clip==='clerk')cameraAt([15.7,1.83,9.1],[18.55,1.38,4],35);
  if(clip==='mill')cameraAt([-24,1.38,-19],[-55,8.5,.5],17);
  renderer.render(scene,camera);
  app.dataset.frame=frame;app.dataset.length=length;
  app.dispatchEvent(new Event('progress'))
 }
 function show(n){
  if(n<frame||n>length)reset();
  while(frame<n&&frame<length)advance();
  paint()
 }
 function animate(t){
  const dt=stamp?clamp(t-stamp,0,100):0;stamp=t;
  if(run&&length){
   clocked+=dt*.06*speed;
   if(clocked>=1){
    const next=frame+Math.floor(clocked);clocked%=1;
    show(next>length?0:next)
   }
  }
  requestAnimationFrame(animate)
 }
 window.reviewControl=(cmd,value)=>{
  if(cmd==='play')run=value;
  if(cmd==='speed')speed=value;
  if(cmd==='step')show(frame===length?0:frame+1)
 };
 reset();show(Number(app.dataset.start)||0);
 if(length)requestAnimationFrame(animate);
 window.addEventListener('resize',()=>{fit();paint()});
 return true
}
