// P2 • A painted sky matched to the village materials. No additional render pass.
// Keep the P1 geometry and placement stream intact, including its travelling clouds.
let updateVillageLight;
// X is east and -Z north. The disk and cast shadows share one solar azimuth.
function daylightVector33(hour){
 const t=clamp((hour-5)/14,0,1)*PI;
 return V(cos(t),.15+.76*sin(t),.54*sin(t)).normalize()
}
const polaris33=V(0,.345,-1).normalize();
function initDaylight(){
 const C=h=>new T.Color(h);
 const sunsets=[
 // hour, low sky, mid sky, high sky, cloud shade, cloud light, haze, ridges,
 // sunlight, skylight, bounce, direct, ambient, colour grade, silver fill, ground lift, ink
 [12,0xfaf6cd,0x5cd0fd,0x279ff7,0xc9e3f1,0xfffcef,0xfff5d8,0xffffff,
  0xfff5e9,0xfff9ee,0xffd8b8,.63,.497,0xffffff,0,0x100903,0x50341f],
 [15.9,0xfff0bc,0x70d0fe,0x338ff0,0xc4d3ec,0xfffbe8,0xffedce,0xfff9ee,
  0xffebc9,0xfff6ee,0xffc59e,.685,.493,0xfff5e8,0x070508,0x160a04,0x503122],
 [17.45,0xffc982,0xffcb91,0x7087df,0xcb91ae,0xffeeaf,0xffd39f,0xffc5bd,
  0xffbe69,0xffe4e0,0xf49272,.835,.488,0xffc693,0x0e0414,0x241112,0x593031],
 [18.38,0xff9b6c,0xff9993,0x5658bb,0xad669b,0xffc985,0xeea58c,0xec91ac,
  0xff9261,0xe6c0ed,0xdc7c9d,.795,.435,0xd48c83,0x1b0931,0x28112c,0x4e2541],
 [19.06,0xf5888b,0xb678c3,0x383e94,0x774c96,0xffb595,0xaf7da8,0x996fb0,
  0xff8160,0xacb6fc,0xb572bb,.487,.423,0x895e7f,0x1c1552,0x1d1133,0x301f41],
 [19.8,0x9588cc,0x7469b6,0x272c7a,0x473e80,0xb69acf,0x6e66ab,0x615797,
  0xb69fe9,0x8aaaf7,0x98629e,.291,.424,0x473975,0x251e53,0x110d32,0x21183a],
 [20.6,0x7673b6,0x354e9a,0x121c59,0x24316b,0x687dc1,0x3e548e,0x34498e,
  0x8bc9ff,0x98b5ff,0x877dbf,.31,.425,0x273566,0x192a62,0x090e26,0x0c1731],
 [22.5,0x5b72b8,0x263e82,0x0b134b,0x1d295f,0x536eaf,0x334c81,0x2e4685,
  0x94d8ff,0x9bbfff,0x847abd,.32,.43,0x213263,0x18275f,0x080e22,0x0c132d],
 [24,0x5b72b8,0x263e82,0x0b134b,0x1d295f,0x536eaf,0x334c81,0x2e4685,
  0x94d8ff,0x9bbfff,0x847abd,.32,.43,0x213263,0x18275f,0x080e22,0x0c132d]
 ].map(row=>row.map((v,i)=>i===0||i===11||i===12?v:C(v)));
 const palette=sunsets[0].map(v=>typeof v==='number'?v:v.clone());
 const haze=new T.FogExp2(0xfff5d8,.0079);
 const U={};
 for(const [key,i] of Object.entries({dLow:1,dMiddle:2,dTop:3,dCloudA:4,dCloudB:5,dTint:13,dSilver:14})){
   U[key]={value:palette[i]};
 }
 for(const k of ['dTime','dNight','dDusk','dSkyPx'])U[k]={value:0};
 for(const k of ['dSun','dMoon','dKey'])U[k]={value:V()};
 const crests=[],birds=[],puffs=[],grain=new Set();
 let globe,clouds,creek,floor;
 scene.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material,g=o.geometry;
   if(g.parameters?.radius===290&&m.isShaderMaterial)globe=o;
   if(g.parameters?.radius===1&&m.isShaderMaterial&&o.parent.children.length===5)clouds=m;
   if(o.position.y===-1.04&&m.isShaderMaterial&&m.uniforms.tick)creek=m;
   if(m.isMeshBasicMaterial&&!m.fog&&m.vertexColors&&g.attributes.position.count===386)crests.push(m);
   if(m.isMeshBasicMaterial&&m.alphaTest===.42&&o.renderOrder===2)grain.add(m);
   if(m.isMeshBasicMaterial&&m.color.getHex()===0x43586c&&g.attributes.position.count===5)birds.push(o);
   if(m.isMeshBasicMaterial&&m.transparent&&m.color.getHex()===0xc5c8bf)puffs.push(m);
   if(m.isMeshLambertMaterial&&m.map?.image===linen)floor=m;
 });
 const skyUniforms='uniform float dTime,dNight,dDusk;uniform vec3 dSun,dMoon;';
 if(globe){
  // Draw behind opaque geometry while skipping sky shading for covered pixels.
  globe.renderOrder=4;
  const m=globe.material;
  Object.assign(m.uniforms,U);
  m.fragmentShader=skyUniforms+`
   varying vec3 v;uniform vec3 dLow,dMiddle,dTop;
   void main(){
    vec3 q=normalize(v);
    float y=q.y;
    vec3 col=mix(dLow,dMiddle,smoothstep(-.054,.181,y));
    col=mix(col,dTop,smoothstep(.125,mix(.63,.43,max(dNight,dDusk)),y));
    float d=length(q-dSun);
    float day=1.-smoothstep(.43,.98,dNight);
    vec3 halo=mix(vec3(.147,.064,.014),vec3(.33,.19,.035),dDusk);
    col+=day*halo*(exp(-d*6.)+.36*exp(-d*23.));
    col=mix(col,mix(vec3(1.,.945,.639),vec3(1.,.975,.817),dDusk),
      day*(1.-smoothstep(.042+.009*dDusk,.044+.009*dDusk,d)));
    // A four-point North Star over the northern skyline.
    vec3 ns=normalize(vec3(0.,.345,-1.));
    vec2 starPos=abs(q.xy-ns.xy);
    float star=length(q-ns);
    if(star<.043){
     float rays=exp(-480.*min(starPos.x,starPos.y)-64.*star);
     col+=vec3(1.,.93,.67)*dNight*(rays+1.5*exp(-star*136.));
    }
    float r=length(q-dMoon);
    col+=dNight*vec3(.30,.42,.54)*(.62*exp(-r*7.5)+.5*exp(-r*28.));
    vec2 p=(q-dMoon).xy*27.;
    float sea=.06*(1.-smoothstep(.19,.27,length(p-vec2(-.33,.26))))+
              .045*(1.-smoothstep(.11,.155,length(p-vec2(.27,-.46))))+
              .035*(1.-smoothstep(.08,.14,length(p-vec2(-.57,-.18))));
    col=mix(col,vec3(1.,.99,.866)-sea*dNight,dNight*(1.-smoothstep(.036,.038,r)));
    gl_FragColor=vec4(col,1.);
   }`;
 }
 if(clouds){
  Object.assign(clouds.uniforms,U);
  clouds.fragmentShader=`varying vec3 N;uniform vec3 dCloudA,dCloudB;uniform float dDusk;
   void main(){vec3 n=normalize(N);
    vec3 col=mix(dCloudA,dCloudB,smoothstep(-.85,.31,n.y));
    col+=dDusk*vec3(.14,.061,.006)*smoothstep(.5,.92,n.y);
    gl_FragColor=vec4(col,1.);}`;
 }
 if(creek){
  Object.assign(creek.uniforms,U);
  creek.fragmentShader='uniform vec3 dMiddle;uniform float dDusk,dNight;\n'+creek.fragmentShader.replace(
   'gl_FragColor=vec4(base,1.);',`
   float glint=smoothstep(.84,1.14,ripple);
   vec3 reflection=mix(vec3(.69,.45,.51),dMiddle,.32);
   base=mix(base,mix(reflection,vec3(1.,.829,.56),glint),dDusk*.69);
   base=mix(base,vec3(.071,.191,.368)+.29*dMiddle+vec3(.39,.52,.64)*glint+.037*ripple,dNight);
   gl_FragColor=vec4(base,1.);`);
 }
 // Both the wheat's wind deformation and the house cutaway are needed in every season.
 function tintMaterial(m,isLand){
   const previous=m.onBeforeCompile,oldKey=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>oldKey+'-sky-'+isLand;
   m.onBeforeCompile=(s,r)=>{
     previous.call(m,s,r);Object.assign(s.uniforms,U);
     if(isLand){
       s.vertexShader='uniform vec3 dKey;uniform float dDusk; varying float dLight;\n'+s.vertexShader.replace('#include <project_vertex>',`
         dLight=1.+dDusk*(.365*max(0.,dot(normal,dKey))-.091);
         #include <project_vertex>`);
     }
     s.fragmentShader='uniform vec3 dTint,dSilver;\n'+(isLand?'varying float dLight;\n':'')+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       float glow=dot(diffuseColor.rgb,vec3(.32,.55,.13));
       diffuseColor.rgb=diffuseColor.rgb*dTint${isLand?'*dLight':''}+glow*dSilver;`);
   };
 }
 tintMaterial(landscapeMat,true);
 for(const m of grain)tintMaterial(m,false);
 // Two point batches. They have a private generator independent of the map seed.
 let rng=75719;
 const random=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296};
 function sparks(stars){
   const g=new T.BufferGeometry(),positions=[],phases=[];
   for(let i=0;i<(stars?1160:435);i++){
     if(stars){
       const a=random()*TAU,y=.056+random()*.942,d=267*Math.sqrt(1-y*y);
       positions.push(cos(a)*d,267*y,sin(a)*d);
     }else{
       const x=random()*130-65,z=random()*152-106;
       if(pathDist(x,z)<.8)continue;
       positions.push(x,land(x,z)+.78+random()*1.87,z);
     }
     phases.push(random()*TAU,random());
   }
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('phase',new T.Float32BufferAttribute(phases,2));
   const mat=new T.ShaderMaterial({
    uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec2 phase;uniform float dSkyPx,dTime,dNight;
     uniform vec3 dMoon;varying float shine;
     void main(){
      vec3 p=position;
      float pulse=.5+.5*sin(phase.x+dTime*(.8+phase.y*1.45));
      ${stars?'':'p+=vec3(.69*sin(phase.x+dTime*.33),.38*cos(dTime*.8+phase.x),.91*cos(phase.x+dTime*.43));'}
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      ${stars?`
       gl_PointSize=clamp(dSkyPx*(1.9+4.4*phase.y*phase.y),1.6,10.);
       shine=dNight*(.51+.43*pulse)*smoothstep(.043,.098,length(p/267.-dMoon));
      `:`
       float z=-view.z;
       gl_PointSize=clamp(146.*dSkyPx/max(z,1.),3.,29.);
       shine=dNight*pulse*pulse*smoothstep(1.3,3.,z)*(1.-smoothstep(15.,33.,z));
      `}
     }`,
    fragmentShader:`varying float shine;
     void main(){
       float a=length(gl_PointCoord-.5)*2.;
       float light=1.-smoothstep(.12,.56,a)+.21*(1.-smoothstep(.17,.96,a));
       gl_FragColor=vec4(${stars?'vec3(.935,.969,1.)':'vec3(1.,.949,.382)'},light*shine);
     }`
   });
   const o=new T.Points(g,mat);o.frustumCulled=false;
   (stars&&globe?globe:world).add(o);
   return o
 }
 const stars=sparks(true),flies=sparks(false);
 const moonLight=V(),amber=V(),lightAim=V();
 updateVillageLight=(hour,t,inside)=>{
   if(inside){stars.visible=flies.visible=false;return}
   scene.fog=haze;
   const h=((hour%24)+24)%24,mirror=h<12?24-h:h;
   let k=1;while(k<sunsets.length-1&&mirror>sunsets[k][0])k++;
   const a=sunsets[k-1],b=sunsets[k],f=sm(a[0],b[0],mirror);
   for(let j=1;j<palette.length;j++){
     if(j===11||j===12)palette[j]=mix(a[j],b[j],f);
     else palette[j].copy(a[j]).lerp(b[j],f)
   }
   const night=sm(18.65,20.59,mirror);
   const gold=sm(15.9,18.1,mirror)*(1-sm(18.8,20.4,mirror));
   const nightArc=clamp(((h<12?h+24:h)-19)/10,0,1);
   amber.copy(daylightVector33(h));
   U.dSun.value.copy(amber);
   U.dSun.value.y-=.45*sm(18.8,19.8,mirror);U.dSun.value.normalize();
   U.dMoon.value.set(.261+.079*cos(PI*nightArc),.168+.116*sin(nightArc*PI),-1).normalize();
   U.dTime.value=t;U.dNight.value=night;U.dDusk.value=gold;
   U.dSkyPx.value=clamp((typeof renderer==='undefined'?840:renderer.domElement.height)/840,.6,2);
   stars.visible=flies.visible=night>.015;
   haze.color.copy(palette[6]);haze.density=.0079+.0016*night+.0014*gold;
   for(const m of crests)m.color.copy(palette[7]);
   for(const o of birds){o.visible=night<.6;o.material.color.setHex(0x43586c).lerp(palette[16],gold+night*(1-gold))}
   for(const m of puffs)m.color.setHex(0xc5c8bf).multiply(palette[7]);
   contourMat.color.copy(palette[16]);
   if(floor)floor.emissive.copy(palette[15]);
   // Preserve the original midday legibility. Lengthen and turn the cast shadows
   // before dusk, then let moonlight take over after the sun reaches the hills.
   amber.y=Math.max(.38,amber.y);amber.normalize();
   moonLight.set(28,38,-22).normalize();
   lightAim.copy(amber).lerp(moonLight,night).normalize();
   U.dKey.value.copy(lightAim);
   sun.target.position.set(Math.round(hero.position.x*5)/5,0,Math.round(hero.position.z*5)/5);
   sun.position.copy(sun.target.position).addScaledVector(lightAim,60);
   sun.color.copy(palette[8]);sun.intensity=palette[11];
   sky.color.copy(palette[9]);sky.groundColor.copy(palette[10]);sky.intensity=palette[12];
 };
}
function daylight(hour,t,inside){updateVillageLight(hour,t,inside)}
