const farmSites=[],orchardSites=[],outsideStops=[],insideStops=[],windowglows=[],props2=[];
let houseRoot,room,outdoors,roomLight,emberLamp,wick,nightFill,savedFog,roomFire,activeFires=[];
const inZone=()=>indoors()?insideStops:outsideStops;
const rigColor=(t)=>new T.Color(t);
function makeCookfire(parent,pos,indoor=false){
 const base=group(parent,pos.fx,pos.y,pos.fz),lit=group(base),steam=group(base);
 const metal=0x42424a,iron=0x27262f;
 if(!indoor){
  for(let i=0;i<12;i++){
   const a=TAU*i/12;
   oval(base,i%2?0x99857a:0xab9e8c,cos(a)*.92,.075,sin(a)*.92,.24,.19+.045*sin(i),.21,.017)
  }
  oval(base,0x5e4233,0,.017,0,.87,.052,.85,0);
 }
 for(let i=0;i<5;i++){
  const a=i*2.52;
  const beam=mesh(base,new T.CylinderGeometry(.098,.116,1.11,7),0x894725,.013);
  beam.position.set(cos(a)*.19,.118+.05*i,sin(a)*.18);beam.rotation.set(1.37,a,.02,'YXZ')
 }
 for(const k of [-1,1]){
  const b=mesh(base,new T.CylinderGeometry(.043,.058,1.6,7),0x5b4035,.01);
  b.position.set(k*.62,.78,0);b.rotation.z=k*.19;
 }
 const bar=mesh(base,new T.CylinderGeometry(.035,.035,1.31,8),iron,.007);bar.rotation.z=PI/2;bar.position.y=1.42;
 const pot=group(base,0,.824,0);
 // Leave an open mouth under the rim for the spoon and the soup.
 turned(pot,metal,[[0,-.314],[.25,-.30],[.394,-.19],[.436,-.038],[.411,.111],[.373,.111],[.386,-.053],[.341,-.16],[0,-.243]],1,.012);
 const lip=mesh(pot,new T.TorusGeometry(.406,.04,7,24),0x696771,.011);lip.position.y=.11;lip.rotation.x=-PI/2;
 const handle=mesh(pot,new T.TorusGeometry(.425,.022,5,18,PI),iron,.006);handle.position.y=.135;
 oval(pot,0x291e1b,0,.032,0,.379,.014,.379,0);
 const soup=oval(steam,0xffb136,0,.95,0,.387,.022,.387,0);
 for(let i=0;i<7;i++)oval(steam,i%2?0xf3712c:0x9abe46,.24*sin(4*i),.974,.23*cos(4*i),.071,.03,.063,0);
 const flames=[],dust=[],puffs=[];
 function glow(g,geo,col,op=1){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:col,fog:false,transparent:op<1,opacity:op,depthWrite:op===1}));
  g.add(m);return m
 }
 for(let j=0;j<13;j++){
  const r=j%2?.28:.44;
  const m=glow(lit,new T.ConeGeometry(j%2?.14:.152,1,6),[0xff7928,0xffd347,0xfff296,0xff9223][j%4]);
  m.position.set(sin(2.4*j)*r,0,cos(2.4*j)*r);flames.push(m)
 }
 for(let j=0;j<12;j++)dust.push(glow(lit,new T.IcosahedronGeometry(.023,0),0xffd969));
 for(let j=0;j<5;j++)puffs.push(glow(steam,new T.IcosahedronGeometry(1,1),0xfff6d9,.44));
 activeFires.push({pos,base,indoor,advance(t,on,hot){
  lit.visible=on>0;lit.scale.y=on;steam.visible=!!hot;
  if(!on)return;
  flames.forEach((m,i)=>{let h=.47+.13*sin(t*10+i*2)+.15*cos(t*6-i);m.scale.y=h;m.position.y=.26+h*.5;m.rotation.z=.23*sin(t*10+i)});
  dust.forEach((m,i)=>{let f=(i*.301+t*.53)%1;m.position.set(.41*sin(i*2.34+f)+f*.23,.4+f*1.65,.46*cos(i*2.31+f*.5));m.scale.setScalar(1.2-f)});
  puffs.forEach((m,i)=>{let f=(i*.2+t*.63)%1;m.position.set(.146*sin(i*1.4+f)+f*.16,1+f*1.1,.121*cos(i));m.scale.setScalar(.058+f*.17);m.material.opacity=(1-f)*.56})
 }});
}
function prepareCountry(){
 const add=(o)=>{o.id=o.id||'field'+outsideStops.length;o.y??=land(o.fx,o.fz);outsideStops.push(o);return o};
 for(const [index,{x,z,a,s,v,sy,paneScale}] of farmSites.entries()){
  const point=(dx,dz)=>({x:x+s*(dx*cos(a)+dz*sin(a)),z:z+s*(dz*cos(a)-dx*sin(a))});
  const flip=v%3===1?-1:1,p=point(-2.346*flip,4.18),q=point(-2.346*flip,5.68);
  const [xx,zz]=displace(q.x,q.z);
  add({id:'home'+index,kind:'door',index,x:xx,z:zz,fx:p.x,fz:p.z,y:land(x,z)+3.12*sy,label:houseNames[index],verb:'进入',reach:2.45});
  for(const [dx,dy,dz,angle] of [[1.92*flip,1.94,3.927,0],[1.867*flip,4.676,3.927,0],[2.37,1.916,-3.927,PI],[-5.227,2,-1.438,-PI/2],[5.227,2,-1.438,PI/2]]){
   const pos=point(dx,dz),mat=new T.MeshBasicMaterial({color:0xffcd76,transparent:true,opacity:0,depthWrite:false,fog:true});
   const w=new T.Mesh(new T.PlaneGeometry(1.18*paneScale,1.35*sy),mat);w.position.set(pos.x,land(x,z)+dy*sy,pos.z);
   w.rotation.y=a+angle;scene.add(w);windowglows.push(w)
  }
 }
 for(const [x,z,size] of [[12.1,-63.4,.96],[16,8.5,.68],[-17,-77,.7]])add({kind:'well',x,z:z+size*1.64+.72,fx:x,fz:z,y:land(x,z)+size*3.2,verb:'取水',label:'石井',reach:2.15});
 for(const {x,z} of orchardSites){
   const [xx,zz]=displace(x,z+1.5);
   add({kind:'apple',x:xx,z:zz,fx:x,fz:z,y:land(x,z)+2.2,verb:'摘苹果',label:'苹果树',loot:{apple:2},daily:true})
 }
 function bundle(x,z,type,loot,name){
  const y=land(x,z);
  const g=group(scene,x,y,z);g.rotation.y=x*3;
  if(type==='wood'){
   for(let i=0;i<5;i++){
    const ax=i<3?i-1:i-3.5,ay=i<3?.13:.324;
    const log=mesh(g,new T.CylinderGeometry(.13,.113,1.23,8),i%2?0x81442b:0xb66830,.015);
    log.position.set(0,ay,ax*.24);log.rotation.z=PI/2
   }
   for(const side of [-1,1]){const loop=mesh(g,new T.TorusGeometry(.333,.032,5,12),0xffd377,.008);loop.position.set(side*.33,.21,0);loop.scale.y=.8;loop.rotation.y=PI/2}
  }else if(type==='berry'){
   for(let j=0;j<3;j++)oval(g,j===1?0x829530:0x548232,.37*sin(j*3.9),.38,.21*cos(j*3.9),.47,.55,.49,.015);
   for(let i=0;i<9;i++)oval(g,0xcd3338,.56*sin(i*2.4),.69+.16*sin(i*1.1),.49*cos(i*2.4),.086,.091,.086,.008)
  }else{
   box(g,0xbd7133,0,.38,0,1.23,.75,.86,.026,.022);
   for(let k of [-1,1])box(g,0x6a4930,.39*k,.38,0,.113,.77,.9,.008,.01);
   box(g,0xedaf60,0,.771,0,1.28,.114,.955,.01,.012)
  }
  const [xx,zz]=displace(x,z+1.04);
  const s=add({kind:type,x:xx,z:zz,fx:x,fz:z,y:y+.76,verb:type==='crate'?'搜寻':'采集',label:name,loot,daily:type!=='crate'});
  if(type==='crate')Object.assign(s.loot,{pistolBox:1,rifleBox:1,scopeBox:1});
  props2.push({g,s});
 }
 for(const [x,z] of [[-2.92,12.64],[3.76,6.02],[9,1],[13.55,8.7],[-8,-17],[-23,-22],[15,-31],[-25,-35],[3,-56],[15,-71.8],[34.8,-23],[-39,3],[-5,26],[-8.15,-83.64]])bundle(x,z,'wood',{wood:2},'干柴');
 for(const [x,z] of [[-3.25,8],[7.64,13],[-16,-11],[-29,-26],[2.3,-37.7],[20,-13],[33,-30],[-27,-57],[3.75,-77.1]])bundle(x,z,'berry',{berry:2,herb:1},'野莓丛');
 for(const [x,z] of [[-19,-26],[19,6],[1,-60],[12,-78],[-31,22]])bundle(x,z,'crate',{bandage:1,tin:1,bread:1},'旧木箱');
 bundle(-47,-125,'crate',{bread:1,water:1,bandage:1,wood:2},'猎人的行囊');
 for(const [fx,fz,label] of [[-1.99,5.24,'麦田营地'],[-22.2,-34.1,'风车营地'],[24,-31,'果园营地'],[1,-54,'河畔营地'],[-43,-125,'林间营地']]){
  // The south bank can be nearly a metre below the stove. Approach
  // from the level side instead of stretching the arm across the slope.
  const x=fx+.35,y=land(fx,fz);
  const z=fz+(y-floorAt(x,fz+1.58)>.25? -1.58:1.58);
  const s=add({x,z,fx,fz,kind:'camp',label,verb:'营火',reach:2.05});
  makeCookfire(scene,s);disc(fx,fz,.57,.53,false);
  const h=land(fx-1.56,fz);
  const matRoll=box(scene,0x738157,fx-1.56,h+.076,fz,.83,.14,2.84,.04,.014);
  const cushion=mesh(scene,new T.CylinderGeometry(.22,.22,.855,10),0xe8d398,.018);cushion.rotation.z=PI/2;cushion.position.set(fx-1.56,h+.207,fz-1.13);combat.sleepingRolls.push(cushion,matRoll)
 }
}
function setupRooms(){
 addSites35();
 savedFog=scene.fog;
 outdoors=scene.children.filter(n=>![sun,sun.target,hero,sky].includes(n));
 houseRoot=group(scene);room=makeFarmRoom(houseRoot);
 for(const s of room.sites){
  s.verb=({bed:'睡觉',hearth:'炉火',rack:'取柴',chest:'搜寻',pantry:'搜寻'})[s.kind];
  if(s.kind==='hearth'){roomFire=s;makeCookfire(houseRoot,s,true)}
  insideStops.push(s)
 }
 insideStops.push({kind:'exit',verb:'出门',x:0,z:4.9,fx:0,fz:5.45,y:.25,label:'回到乡路',reach:1.52});
 letterSite35();
 roomLight=new T.PointLight(0xffdea2,.4,16,1.35);roomLight.position.set(-1,4.5,1);scene.add(roomLight);
 emberLamp=new T.PointLight(0xffad55,0,7.3,1.7);scene.add(emberLamp);
 scene.background=new T.Color(0x352639);
 refreshScene()
}
function refreshScene(){
 const inside=indoors();
 for(const n of outdoors)n.visible=!inside;
 houseRoot.visible=inside;cutawayEnabled.value=!inside;
 room.windows.invalidate();
 scene.fog=inside?null:savedFog;
 document.body.classList.toggle('inside',inside);
 if(!inside){roomLight.intensity=0;return}
 for(const s of insideStops){
  if(s.kind==='sign35')continue;
  s.id='room'+life.room+'-'+s.kind;
  if(s.kind==='rack')s.loot={wood:3};
  if(s.kind==='pantry')s.loot=life.room%3===1?{tin:1,carrot:2,potato:1,berry:1}:{potato:2,carrot:1,water:1,bread:1};
  if(s.kind==='chest'){
   s.loot=life.room%3===2?{bandage:1,wood:1,apple:2}:{bandage:1,tin:1,herb:1};
   s.loot[boxIds[(life.room+1)%3]]=1
  }
 }
}
function villageFrame(hour,observer){
 const day=sm(5,8,hour)*(1-sm(17,20,hour));
 for(const w of windowglows){w.visible=day<.98;w.material.opacity=(1-day)*.87}
 for(const o of props2)o.g.visible=!combat.range&&sq(o.s.fx-observer.x)+sq(o.s.fz-observer.z)<920&&!!loadOf(contents(o.s));
}
function cottageFrame(hour,t){
 const inside=indoors(),day=sm(5,8,hour)*(1-sm(17,20,hour));
 if(inside){
  sun.position.set(-4.2,10,-4);sun.target.position.set(0,0,1);
  sun.intensity=.12+.44*day;sky.intensity=.46+.092*day;
  sun.color.set(0xffdfad);sky.color.set(0xfff3de);sky.groundColor.set(0xffcc9c);
  roomLight.intensity=.52-.25*day;
  let empty={};for(const s of insideStops)if(s.loot)empty[s.kind]=+!loadOf(contents(s));
  room.update(hour,burnLeft(roomFire)>0,life.room,t,empty);
 }else villageFrame(hour,player);
 let nearest=24;emberLamp.intensity=0;
 for(const f of activeFires){
  if(f.indoor!==inside)continue;
  const d=Math.hypot(player.x-f.pos.fx,player.z-f.pos.fz);
  f.base.visible=!combat.range&&d<34;if(!f.base.visible)continue;
  const live=burnLeft(f.pos)>0?1:task?.kind==='light'&&task.stop===f.pos?sm(.54,.95,task.u):0;
  f.advance(t,live,live&&task?.kind==='cook'&&task.stop===f.pos);
  if(live&&d<nearest){
   nearest=d;emberLamp.position.set(f.pos.fx,f.pos.y+1.35,f.pos.fz+.5);emberLamp.intensity=live*(inside?1.05-.31*day:1.42-.39*day)*(.98+.11*sin(9.7*t)+.06*sin(15*t))
  }
 }
}
