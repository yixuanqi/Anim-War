// Shared lighting uniforms for the travelling camera and both farm windows.
// No second simulation or random draws from the village layout / loot stream.
const clearSky34={kind:'sun',rain:0,wind:0,cloud:0,mist:0,ground:0};
const outdoor34=()=>typeof weather34==='function'?weather34():clearSky34;
const skyFX34={
 dCover:{value:0},dRain:{value:0},dWet:{value:0},dMist:{value:0},
 drift34:{value:0},breeze34:{value:0},phase34:{value:0},
 dHorizon:{value:new T.Color(0xfff5d8)}
};
const scalarFX34='uniform float dCover,dRain,dMist,dWet,drift34,breeze34,phase34;uniform vec3 dHorizon;\n';
const noiseFX34=`
 float seed34(vec2 q){
  vec3 s=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
  s+=dot(s,s.yzx+33.33);
  return fract((s.x+s.y)*s.z);
 }
 float field34(vec2 p){
  vec2 i=floor(p),a=fract(p);
  a=a*a*(3.-2.*a);
  return mix(mix(seed34(i),seed34(i+vec2(1.,0.)),a.x),
             mix(seed34(i+vec2(0.,1.)),seed34(i+1.),a.x),a.y);
 }`;
// The same travelling patch of shade crosses roofs, ears of wheat, and
// road. Cancel it under solid cloud, when only diffuse light remains.
const shadowFX34=`
 float passing34(vec2 pos){
  if(dCover<.1||dCover>.94)return 1.;
  float t=phase34*.16+drift34*.52;
  float cover=smoothstep(.1,.5,dCover)*(1.-smoothstep(.53,.94,dCover));
  float n=sin(dot(pos,vec2(.212,.076))-t)+.57*sin(dot(pos,vec2(.112,-.137))-t*.66);
  return 1.-.16*cover*smoothstep(-.24,.8,n);
 }`;
// Split rings in the road paint and on the actual river mesh.
const rippleFX34=noiseFX34+`
 float ring34(vec2 pos){
  vec2 i=floor(pos);
  float n=seed34(i);
  vec2 r=fract(pos)-.5+vec2(n-.5,fract(9.3*n)-.5)*.29;
  float t=fract(phase34*(1.42+.53*n)+n*31.);
  float d=abs(length(r)-(.032+t*.31));
  return (1.-smoothstep(.006,.029,d))*(1.-t*t)*smoothstep(.03,.12,t)
         *smoothstep(.0,.32,dRain-.75*n);
 }`;
// Work in metres so a puddle stays put as the player turns. A cool reflection
// of the painted sky glances off the ruts beside the darker wet earth.
function wetSurface34(mat,U,bridge=false){
 if(!mat)return;
 const first=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'-sheen34-'+bridge;
 mat.onBeforeCompile=(s,r)=>{
  first.call(mat,s,r);Object.assign(s.uniforms,U);
  s.vertexShader=scalarFX34+shadowFX34+'varying vec3 lane34;varying float shadow34;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   lane34=(modelMatrix*vec4(position,1.)).xyz;shadow34=passing34(lane34.xz);`);
  s.fragmentShader=scalarFX34+rippleFX34+`
   uniform vec3 dMiddle,dKey,dLow;
   uniform float dNight;
   varying vec3 lane34;varying float shadow34;
   `+s.fragmentShader.replace('#include <envmap_fragment>',`
    #include <envmap_fragment>
    outgoingLight*=shadow34;
    if(dWet>.002){
      vec3 eye34=normalize(cameraPosition-lane34);
      float edge34=clamp(1.-abs(eye34.y),0.,1.);
      vec2 a34=lane34.xz;
      float path34=${bridge?'1.':'smoothstep(.04,.19,diffuseColor.r-diffuseColor.g)'};
      float p34=field34(a34*vec2(.9,1.47))*.76+field34(a34*3.8)*.24;
      float puddle34=smoothstep(.74-dWet*.19,.79-dWet*.19,p34)*path34;
      float sheen34=(.1+.29*edge34*edge34)*path34+puddle34*.49;
      float r34=ring34(a34*1.45)*path34;
      vec3 mirror34=mix(dMiddle,dLow,edge34*.54);
      outgoingLight=mix(outgoingLight*vec3(.79,.84,.91),
        mirror34*(.77+.19*p34),sheen34*dWet)*dWet+outgoingLight*(1.-dWet);
      float spec34=max(0.,dot(reflect(-dKey,vec3(0.,1.,0.)),eye34));
      outgoingLight+=vec3(1.,.92,.74)*(1.-dCover)*dWet*pow(spec34,48.)*(.29+.6*puddle34);
      outgoingLight+=vec3(.56,.75,.94)*r34*dWet*(.31-.13*dNight);
    }`)
 };
}
// A top-down mask built once. This also keeps rain out of the west barn
// when the near wall and most of the roof are cut away by the camera.
function roofMap34(){
 const side=512,buf=new Uint8Array(side*side*4);
 function cover(x,z,a,w,d){
  const c=cos(a),s=sin(a),r=w+d;
  for(let j=Math.floor((z+128-r)*2);j<=(z+128+r)*2;j++){
   for(let i=Math.floor((x+128-r)*2);i<=(x+128+r)*2;i++){
    const u=i*.5-127.75-x,v=j*.5-127.75-z;
    if(Math.abs(u*c-v*s)<w&&Math.abs(u*s+v*c)<d)buf[4*(j*side+i)]=255
   }
  }
 }
 for(const {x,z,s,a} of farmSites)cover(x,z,a,5.78*s,4.98*s);
 cover(-78,-3,0,7.06,7.03);cover(-59,-22.5,0,4.45,4.99);
 cover(10,-88,.04,5.06,8.31);
 const roof=new T.DataTexture(buf,side,side,T.RGBAFormat);
 roof.magFilter=roof.minFilter=T.NearestFilter;roof.needsUpdate=true;
 return roof
}
let drops34,windAt34=0;
function rainCurtain34(){
 const count=5100,g=new T.BufferGeometry();
 let seed=81242;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pos=new Float32Array(count*6),stroke=new Float32Array(count*6);
 for(let i=0;i<count;i++){
  const x=random(),y=random(),z=random(),length=random(),speed=random();
  for(let k=0;k<2;k++){
   const j=i*6+k*3;
   pos[j]=x;pos[j+1]=y;pos[j+2]=z;
   stroke[j]=k;stroke[j+1]=length;stroke[j+2]=speed
  }
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3));
 g.setAttribute('stroke34',new T.BufferAttribute(stroke,3));
 const m=new T.ShaderMaterial({
  uniforms:{...skyFX34,roofs34:{value:roofMap34()},dryView34:{value:0}},
  transparent:true,depthWrite:false,
  vertexShader:scalarFX34+`
   attribute vec3 stroke34;uniform float dryView34;
   varying vec2 mask34;
   varying float alpha34;
   void main(){
    float len=.117+(.105+.125*dRain)*stroke34.y;
    float tail=stroke34.x;
    vec3 span=vec3(37.,15.,37.);
    float pace=.85+.31*stroke34.z;
    vec3 fall=vec3(drift34*3.6,-phase34*10.7,drift34*.84)*pace;
    // Wrap in world coordinates. Camera movement reveals neighbouring drops,
    // never drags the existing curtain along with the player.
    vec3 p=mod(position*span+fall-cameraPosition+span*.5,span)-span*.5;
    p+=cameraPosition+vec3(-.33*breeze34,1.,-.08*breeze34)*tail*len;
    mask34=p.xz/256.+.5;
    vec4 eye=viewMatrix*vec4(p,1.);
    float depth=-eye.z;
    float fade=smoothstep(1.9,5.,depth)*(1.-smoothstep(12.,19.,depth));
    alpha34=smoothstep(dryView34,dryView34+.5,depth)*fade*(.24+stroke34.y*.44)*(1.-tail*.77)*smoothstep(0.,.16,dRain);
    if((abs(p.x-37.)<2.22 && abs(p.z+150.)<3.1 && p.y<5.1)||(abs(p.x+49.)<4.2 && abs(p.z+129.)<3.83 && p.y<10.)) alpha34=0.;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec2 mask34;
   varying float alpha34;
   uniform sampler2D roofs34;
   void main(){
    if(texture2D(roofs34,mask34).r>.5)discard;
    gl_FragColor=vec4(.84,.946,1.,alpha34);
   }`
 });
 drops34=new T.LineSegments(g,m);
 drops34.name='雨丝';drops34.frustumCulled=false;drops34.visible=false;
 drops34.renderOrder=5;scene.add(drops34)
}
function updateAir34(w,t){
 // Integrate wind speed rather than multiplying world time by a changing
 // value. A front passing at sunset cannot make the blades spin backwards.
 const u=skyFX34,dt=clamp(t-windAt34,0,.25);
 windAt34=t;
 u.dCover.value=w.cloud;u.dMist.value=w.mist;
 u.dWet.value=w.ground;u.dRain.value=w.rain;
 u.breeze34.value=w.wind;
 u.phase34.value=t;u.drift34.value+=dt*w.wind;
 if(drops34){
  drops34.visible=w.rain>.002;
  // Ignore the exposed air between an orbiting camera and a cutaway wall.
  drops34.material.uniforms.dryView34.value=inBarn32()?camera.position.distanceTo(hero.position):0;
  drops34.geometry.setDrawRange(0,Math.floor([5100,4150,3500][quality]*w.rain)*2)
 }
}
function weatherFX34(w,dt){
 if(indoors()){
  if(drops34)drops34.visible=false;
  // Keep the fire and candlelight warm against a cooler view outdoors.
  const shade=.28*w.cloud+.12*w.rain;
  sun.intensity*=1-shade;
  sky.color.lerp(skyFX34.dHorizon.value,.26*shade);
  roomLight.intensity+=shade*.27
 }else if(clock!==windAt34)updateAir34(w,clock)
}
