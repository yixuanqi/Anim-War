import {actor} from './actors.mjs';
const T=window.THREE;
let renderer;
const category=(tick)=>{
  const m=(940+Math.floor(tick/90))%1440;
  return m<330||m>=1148?2:m<390||m>1040?1:0;
};
export function makeStage(canvas,tick){
  if(!renderer){
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
  }
  const root=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.064,235),walls=[];
  let seed=7951;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sun=new T.DirectionalLight(0xfff0c5,.81);
  const sky=new T.HemisphereLight(0xfffef3,0xc5ba92,.71);
  sun.position.set(-33,54,23);sun.target.position.set(0,0,-10);
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-49,right:49,top:49,bottom:-49,near:1,far:135});
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.028;
  root.add(sun,sun.target,sky);
  const colors=new Map(),cube=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,8);
  const sphere=new T.DodecahedronGeometry(1,0),disc=new T.CircleGeometry(1,12);
  function piece(parent,g,x,y,z,w,h,d,c){
    if(!colors.has(c))colors.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}));
    const m=new T.Mesh(g,colors.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);
    m.castShadow=y>.04&&h>.15;m.receiveShadow=true;parent.add(m);return m;
  }
  function box(x,y,z,w,h,depth,color,ry=0,parent=root){
    const m=piece(parent,cube,x,y,z,w,h,depth,color);m.rotation.y=ry;return m;
  }
  function wall(x,z,w,depth,height=3){
    const a={x,z,w,depth,height,enabled:true};walls.push(a);return a;
  }
  function tree(x,z,s=1,solid=true){
    const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);root.add(g);
    const pine=rand()<.6;
    piece(g,cube,0,1.6,0,.34,3.2,.35,0x745337);
    const greens=pine?[0x35634d,0x477c54,0x619455]:[0x718344,0x91a448,0xb7bb55];
    for(let j=0;j<3;j++){
      const r=pine?1.48-.27*j:1.38-j*.11;
      const leaf=piece(g,pine?cone:sphere,pine?0:(j-1)*.8,pine?2.5+j*1.08:3.2+(j===1?.89:0),0,
        r,pine?2.9:r*1.23,r,greens[j]);leaf.rotation.y=rand();
      if(!solid)leaf.castShadow=false;
    }
    if(solid)wall(x,z,.38*s,.38*s,4.8*s);
    return g;
  }
  function sign(x,y,z,text,width=2,color='#fff1bd'){
    const c=document.createElement('canvas');c.width=640;c.height=144;
    const g=c.getContext('2d');g.fillStyle='#422f20';g.fillRect(0,0,c.width,c.height);
    g.fillStyle='#674830';g.fillRect(3,5,634,130);
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='bold 78px Microsoft YaHei, sans-serif';
    g.fillText(text,320,73,596);
    const tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));
    tag.position.set(x,y,z);tag.scale.set(width,width*144/640,1);root.add(tag);return tag;
  }
  const ground=box(0,-.16,0,400,.32,400,0x94ae62);
  let day=-1;
  function light(t){
    const n=category(t);if(n===day)return;day=n;
    const skyColor=[0x91c9e6,0xf4bc8d,0x4a6185][n];
    root.background=new T.Color(skyColor);root.fog=new T.FogExp2(skyColor,[.0108,.012,.017][n]);
    sky.color.setHex([0xfffef3,0xffe5cd,0xacc9fc][n]);sun.color.setHex([0xffedc8,0xffcf9b,0xa9bdf8][n]);
    sun.intensity=[.86,.72,.37][n];sky.intensity=[.64,.62,.63][n];
    ground.material.color.setHex([0x93ad57,0x9f9c52,0x587875][n]);
  }
  light(tick);
  function horizon(bounds){
    const [xmin,xmax,zmin,zmax]=bounds,dx=(xmax-xmin)*.5,dz=(zmax-zmin)*.5,cx=xmin+dx,cz=zmin+dz;
    for(let i=0;i<34;i++){
      const a=i*.89,r=61+rand()*40,h=13+rand()*29;
      const m=piece(root,cone,cx+Math.sin(a)*(dx+r),h*.5-2,cz+Math.cos(a)*(dz+r),41,h,42,
        [0x567955,0x809779,0x7c9892][i%3]);m.castShadow=false;
    }
    for(let i=0;i<75;i++){
      const side=i%4,offset=3+rand()*10;
      tree(side<2?(side===0?xmin-offset:xmax+offset):xmin+2*dx*rand(),
        side<2?zmin+2*dz*rand():(side===2?zmin-offset:zmax+offset),.9+rand()*1.32,false);
    }
    for(let i=0;i<19;i++){
      const cloud=piece(root,sphere,cx+(rand()-.5)*170,18+rand()*13,cz+(rand()-.5)*160,
        6+rand()*8,.75+rand()*.7,3+rand()*3,0xfffce7);cloud.castShadow=false;
    }
  }
  function npc(x,z,yaw=0,color=0x887859){
    const a=actor(root,color);a.position.set(x,0,z);a.rotation.y=yaw;return a;
  }
  function shot(eye,look,fov=44){
    camera.position.fromArray(eye);camera.lookAt(...look);
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  function resize(){
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  function dispose(){
    const objects=new Set(colors.values());objects.add(disc);
    root.traverse(m=>{
      if(m.geometry)objects.add(m.geometry);
      for(const mat of [].concat(m.material||[])){
        objects.add(mat);if(mat.map)objects.add(mat.map);
        if(mat.gradientMap)objects.add(mat.gradientMap);
      }
    });
    for(const item of objects)item.dispose();
    sun.shadow.map?.dispose();renderer.renderLists.dispose();
  }
  resize();
  return {T,root,box,wall,walls,tree,sign,npc,horizon,shot,camera,light,resize,dispose,draw:()=>renderer.render(root,camera)};
}
