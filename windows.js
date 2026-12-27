// A single off-axis view spans both rear sashes. Their UVs sample two separate
// openings on the same projection plane, including the gap behind the chimney.
function makeFarmWindows(parent){
 const centres=[-5.69,5.22],y=3.67,z=-5.8,w=3.2,h=3.08;
 const separation=centres[1]-centres[0],span=separation+w,mid=(centres[0]+centres[1])/2;
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false});
 target.texture.generateMipmaps=false;
 const material=new T.MeshBasicMaterial({map:target.texture,fog:false});
 // Rain clings to the glass independently of the view through it. Keep the
 // projection intact, bending only tiny patches of the exterior texture.
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyFX34);
  s.fragmentShader=scalarFX34+noiseFX34+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(dRain>.01){
    vec2 glass34=vUv*vec2(33.,7.);
    float column34=seed34(vec2(floor(glass34.x),13.));
    glass34.y+=column34*4.+phase34*.46*smoothstep(.47,.99,column34);
    float n34=seed34(floor(glass34));
    vec2 r34=fract(glass34)-vec2(.29+.42*n34,.5);
    r34.y*=.73;
    float bead34=1.-smoothstep(.046,.097,length(r34));
    float glint34=1.-smoothstep(.013,.041,length(r34-vec2(-.025,.035)));
    vec3 refract34=texture2D(map,vUv+r34*vec2(.048,.191)).rgb;
    vec3 drop34=refract34*.77+vec3(.084,.147,.16)+glint34*.54;
    diffuseColor.rgb=mix(diffuseColor.rgb,drop34,bead34*smoothstep(.0,.19,dRain*.91-n34*.7));
   }`)
 };
 const panes=centres.map(x=>{
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,(x-centres[0]+uv.getX(i)*w)/span);
  const pane=new T.Mesh(g,material);pane.position.set(x,y,z);parent.add(pane);
  return pane
 });
 const eye=new T.PerspectiveCamera(),clip=new T.Frustum(),view=new T.Matrix4();
 const lastPos=V();
 let last=-Infinity,lastHour=-1;
 function invalidate(){last=-Infinity}
 function project(farm){
  const {x,a,s,sy}=farm;
  // The exterior rear windows are 4.74*s apart. Map the indoor camera to
  // that scale and put the near plane just beyond the outer shutters.
  const k=4.74*s/separation,cam=camera.position;
  const dx=(cam.x-mid)*k,near=Math.max(.15,(cam.z-z)*k);
  const dz=near-4.095*s;
  // The indoor follow camera floats well above a person's eye level. Dampen
  // its vertical excursion so the road stays visible as the player approaches.
  const dy=(cam.y-y)*k*.33;
  eye.position.set(x+dx*cos(a)+dz*sin(a),land(x,farm.z)+1.916*sy+dy,farm.z+dz*cos(a)-dx*sin(a));
  eye.rotation.set(0,a,0);
  eye.near=near;eye.far=360;
  eye.projectionMatrix.makePerspective(-span*k/2-dx,span*k/2-dx,h*k/2-dy,-h*k/2-dy,near,eye.far);
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  eye.updateMatrixWorld();
 }
 function draw(farm,hour,t,dt){
  if(!farm||camera.position.z<z+.03)return;
  const moved=lastPos.distanceToSquared(camera.position)>.00002;
  if(t-last<(moved?1/40:1/12)&&Math.abs(hour-lastHour)<.025)return;
  clip.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const pane of panes)pane.updateWorldMatrix(true,false);
  if(!panes.some(p=>clip.intersectsObject(p)))return;
  project(farm);
  const width=[1280,960,704][quality];
  target.setSize(width,Math.round(width*h/span));
  const prev=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled,visible=hero.visible;
  try{
   // Reuse the actual landscape, animated objects, fire and guards. This
   // pass does not advance the simulation or render the interior recursively.
   hero.visible=houseRoot.visible=false;
   for(const n of outdoors)n.visible=true;
   roomLight.intensity=emberLamp.intensity=0;
   for(const fn of moving)fn(t,dt,eye);
   daylight(hour,t,false);villageFrame(hour,farm);
   for(const f of activeFires)if(!f.indoor)f.advance(t,burnLeft(f.pos)>0?1:0,false);
   for(const e of front31.ai.units){
    const actor=front31.actors[e.id].actor,root=actor.root;
    root.visible=e.hp>0&&sq(e.x-farm.x)+sq(e.z-farm.z)<6400;
    if(!root.visible)continue;
    root.position.set(e.x,e.y,e.z);root.rotation.y=e.yaw;
   }
   renderer.shadowMap.enabled=false;
   renderer.setRenderTarget(target);
   renderer.render(scene,eye);
   last=t;lastHour=hour;lastPos.copy(camera.position);
  }finally{
   renderer.setRenderTarget(prev);renderer.shadowMap.enabled=shadows;
   for(const n of outdoors)n.visible=false;
   for(const a of front31.actors)a.actor.root.visible=false;
   scene.fog=null;hero.visible=visible;houseRoot.visible=true
  }
 }
 return {centres,panes,draw,invalidate,eye}
}
