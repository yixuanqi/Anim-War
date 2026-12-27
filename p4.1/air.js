function heavens(){
 scene.fog=new T.FogExp2(0xfff5d8,.0079);
 const globe=new T.Mesh(new T.SphereGeometry(290,32,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;
  void main(){
    vec3 q=normalize(v);float h=q.y;
    vec3 air=mix(vec3(.98,.963,.803),vec3(.36,.815,.993),smoothstep(-.054,.181,h));
    air=mix(air,vec3(.153,.622,.969),smoothstep(.125,.63,h));
    float r=length(q-normalize(vec3(.262,.27,-1.)));
    air+=vec3(.147,.064,.014)*exp(-r*7.);
    air=mix(air,vec3(1.,.945,.639),1.-smoothstep(.042,.044,r));
    gl_FragColor=vec4(air,1.);
  }`
 }));globe.renderOrder=-5;
 scene.add(globe);moving.push((t,dt,eye=camera)=>globe.position.copy(eye.position));
 for(let j=0;j<3;j++){
  const pts=[],ids=[],colors=[];
  const top=new T.Color([0x9ad4dd,0x86c8d2,0x70b6ba][j]),bot=new T.Color(0xe1e9ad);
  for(let i=0;i<=192;i++){
   const a=i/192*TAU,d=282-j*27,base=49-j*9;
   const y=base+4*sin(9*a+j)+5*sin(6*a+2*j)+1.8*cos(16*a+.35)+.88*sin(32*a);
   pts.push(d*sin(a),y,d*cos(a),d*sin(a),-18,d*cos(a));colors.push(top.r,top.g,top.b,bot.r,bot.g,bot.b);
   const k=i*2;if(i)ids.push(k-2,k-1,k,k,k-1,k+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ids);
  const distant=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));scene.add(distant);distant.position.z=-28;
  moving.push((t,dt,eye=camera)=>{
   // Keep every panoramic layer behind the valley, even on the northern ridge.
   distant.position.z=eye.position.z;
   distant.position.x=eye.position.x
  });
 }
 const cloudMat=new T.ShaderMaterial({vertexShader:`varying vec3 N;void main(){N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 N;
 void main(){float h=normalize(N).y;gl_FragColor=vec4(mix(vec3(.79,.89,.946),vec3(1.,.987,.939),smoothstep(-.85,.3,h)),1.);}`});
 for(let i=0;i<21;i++){
  const a=i*2.4,r=136;
  const cloud=group(scene,r*sin(a),rr(23,55),r*cos(a)-28);
  cloud.rotation.y=a;
  for(let j=-2;j<=2;j++){
   const m=new T.Mesh(new T.SphereGeometry(1,15,9),cloudMat);cloud.add(m);
   m.scale.set(rr(4,6),j===0?6.5:rr(2.01,4.39),4.9);m.position.set(4.2*j,m.scale.y*.67,rr(-1.2,1.2))
  }
  if(cloud.position.z<-65&&cloud.position.x>14&&cloud.position.x<61)cloud.position.x+=34;
  const ref=cloud.position.x,alt=cloud.position.y,baseZ=cloud.position.z;
  moving.push((t,dt,eye=camera)=>{
   cloud.position.z=baseZ+Math.min(0,eye.position.z+50)*.94;
   const b=skyFX34.dCover.value;
   cloud.position.x=ref+sin(t*.018+skyFX34.drift34.value*.047)*(8+13*b);
   cloud.position.y=alt-b*6;
   cloud.scale.set(1+1.43*b,1+.53*b,1+.81*b)
  })
 }
 // Keep the wings above the overlook and out of the chase camera.
 for(let i=0;i<9;i++){
  const bird=group(scene), wings=[];
  for(let side of [-1,1]){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.17,.47*side,.137,0,.83*side,.063,.24,.39*side,.103,.14,0,0,.12],3));
    g.setIndex([0,1,4,1,2,3,1,3,4]);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x43586c,side:T.DoubleSide}));bird.add(m);wings.push(m)
  }
  moving.push(t=>{
   const phase=.094*t+1.5+.05*i,rad=27+i*.91;
   bird.position.set(-24+rad*cos(phase),30+sin(.67*t+i)*.53+(i%3)*1.2,-114+rad*sin(phase));
   bird.rotation.y=-phase;
   wings[0].rotation.z=-.14-.38*sin(t*5+i);wings[1].rotation.z=-wings[0].rotation.z
  })
 }
 const chimneyY=Math.max(land(25,-62),land(19,-65.5),land(19,-58.5),land(31,-65.5),land(31,-58.5))+6.58;
 for(let i=0;i<10;i++){
  const m=new T.Mesh(new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:0xc5c8bf,transparent:true,opacity:.4,depthWrite:false}));scene.add(m);
  moving.push(t=>{const q=(i*.1+t*.063)%1;
    const draft=skyFX34.breeze34.value;
    m.position.set(27.76+q*q*(9+12*draft)+sin(8*q),chimneyY+(16-5*draft)*q,-63.26+q*3*draft);m.scale.setScalar(.59+q*2.6);m.material.opacity=.68*(1-q)
  })
 }
}
function wheat(){
 // Alpha-cut ears of grain. Each card bends above its roots.
 const sheet=document.createElement('canvas');sheet.width=320;sheet.height=256;
 const b=sheet.getContext('2d');b.lineCap='round';
 function spear(x,y,w,h,a,col){
   b.beginPath();b.ellipse(x,y,w,h,a,0,TAU);b.fillStyle=col;b.fill()
 }
 for(let i=0;i<16;i++){
  const x=rr(15,305),y=rr(23,129),a=rr(-.32,.32),u=x-(238-y)*sin(a);
  b.strokeStyle='#d38e17';b.lineWidth=6;b.beginPath();b.moveTo(u,265);b.lineTo(x,y);b.stroke();b.strokeStyle='#ffca3b';b.lineWidth=3.1;b.stroke();
  b.save();b.translate(x,y);b.rotate(a);
  for(let j=0;j<3;j++)for(const side of [-1,1]){
    const xx=side*5.2,yy=12.6*j;
    spear(xx,yy,5.6,10,side*.48,'#d2871b');spear(xx,yy-1,4,8.7,side*.48,j?'#ffc238':'#ffe061');
  }
  spear(0,-12,5.5,10.4,0,'#d89221');spear(0,-13,4,9.1,0,'#ffe660');
  b.restore();
  spear((x+u)*.5+rr(-13,13),.5*(y+254),4.4,32,rr(-.8,.8),'#ffc32a')
 }
 const texture=new T.CanvasTexture(sheet);texture.generateMipmaps=true;
 const mat=new T.MeshBasicMaterial({map:texture,alphaTest:.42,vertexColors:true,side:T.DoubleSide});
 const clock={value:0},foot={value:V()};
 moving.push(t=>{clock.value=t;if(indoors())foot.value.set(500,0,500);else foot.value.copy(hero.position)});
 mat.onBeforeCompile=s=>{
  s.uniforms.uT=clock;s.uniforms.uPos=foot;
  Object.assign(s.uniforms,skyFX34);
  s.vertexShader=scalarFX34+'uniform float uT;uniform vec3 uPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
   float gust34=position.x*.8+position.z*.31-uT*1.94-drift34*1.63;
   float roll34=(.09+.095*breeze34)*sin(gust34)+.086*sin(position.x*2.1-uT*3.1);
   float bend34=uv.y*uv.y*(roll34+.36*breeze34);
   transformed.xz+=vec2(1.,.23)*bend34;transformed.y-=.29*bend34*bend34;
   transformed.y-=uv.y*(1.-smoothstep(.3,1.75,distance(position.xz,uPos.xz)))*.68;`)
 };
 for(const [l,t,r,bottom] of plots){
  const g=new T.BufferGeometry(),p=[],c=[],uv=[],ids=[];
  for(let z=t;z<bottom;z+=.94)for(let x=l;x<r;x+=.92){
   const px=x+rr(-.26,.26),pz=z+rr(-.25,.25),y=land(px,pz)-.15;
   if(pathDist(px,pz)<.34)continue;
   for(let j=0;j<(rand()<.32?2:1);j++){
    const h=rr(1.34,1.85),a=rr(-1.15,1.15)+j*1.571,dx=cos(a)*.973,dz=sin(a)*.973;
    const i=p.length/3;
    p.push(px-dx,y,pz-dz,px+dx,y,pz+dz,px+dx,y+h,pz+dz,px-dx,y+h,pz-dz);
    uv.push(0,0,1,0,1,1,0,1);ids.push(i,i+1,i+2,i,i+2,i+3);
    const k=rr(.94,1);c.push(.99,.82,.5,1,.9,.46,1,k,.95,1,k,.94)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ids);
  const grain=new T.Mesh(g,mat);grain.renderOrder=2;scene.add(grain)
 }
}
function water(){
 const g=new T.PlaneGeometry(165,14,128,1);g.rotateX(-PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+river(p.getX(i)));
 const clock={value:0};
 const material=new T.ShaderMaterial({uniforms:{tick:clock},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v; uniform float tick;
 void main(){
 float d=abs(v.z+46.-2.6*sin((v.x-7.)*.094));
 float y=v.z+.09*sin(1.9*v.x+tick)+.16*sin(v.x+.93*tick);
 float ripple=sin(10.*y+tick)*sin(v.x*1.6+tick*1.65)+.38*sin(3.5*v.x+tick+6.*y);
 vec3 base=mix(vec3(.117,.665,.8),vec3(.485,.854,.76),smoothstep(1.8,4.8,d));
 base+=.037*ripple;
 base=mix(base,vec3(1.,.999,.903),smoothstep(1.12,1.23,ripple)*.89+smoothstep(4.25,4.49,d+.13*ripple)*.48);
 gl_FragColor=vec4(base,1.);
 }`});
 const creek=new T.Mesh(g,material);creek.position.y=-1.04;scene.add(creek);
 moving.push(t=>clock.value=t)
}
