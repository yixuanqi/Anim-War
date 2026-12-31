import {litter} from '../r8/litter.mjs';
// The kiln is on the south bank. North of the inspection bridge, the
// west ramp climbs to a radio loft and the east path runs through reeds.
const {PI,sin,cos,hypot,abs,min,max}=Math;
const wood=0x8a5840,ink=0x423636,cream=0xffedc7,blue=0x397b86,
  gold=0xe8ac45,brick=0x9f4837,slate=0x425c63,reed=0x919451;
const clamp=x=>min(1,max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const height=z=>2.4*clamp(min((-9-z)/6,(z+28)/6));
const ground=(x,z)=>abs(x+6)<3?height(z):0;

// Bake the static masonry, reed clumps and boards in a few draws. Moving
// paper, indicator needles, the patrol and the cast stay independent.
function scenery(ctx) {
  const {T,root,sign,wall,tree,npc}=ctx;
  const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16),
    rock=new T.DodecahedronGeometry(.5),sets=new Map();
  function piece(g,x,y,z,w,h,l,color,rx=0,ry=0,rz=0){
    const m=new T.Object3D();m.position.set(x,y,z);m.scale.set(w,h,l);
    m.rotation.set(rx,ry,rz,'YXZ');m.updateMatrix();
    if(!sets.has(g))sets.set(g,[]);
    sets.get(g).push([m.matrix,new T.Color(color)]);
  }
  const b=(...a)=>piece(cube,...a),drum=(...a)=>piece(round,...a),stone=(...a)=>piece(rock,...a);
  function post(x,z,h=3,y=0){
    b(x,y+h/2,z,.16,h,.16,wood);b(x,y+h-.27,z,.21,.1,.21,ink);
  }
  function lantern(x,y,z){
    drum(x,y,z,.35,.55,.35,gold);for(const dy of [-.29,.29])drum(x,y+dy,z,.43,.09,.43,ink);
    for(let i=-1;i<=1;i++)drum(x,y+i*.11,z,.36,.035,.36,0xffdf93);
  }
  function roof(x,y,z,w,l){
    for(const s of [-1,1]){
      b(x+s*w/4,y,z,w*.535,.18,l,slate,0,0,-s*.27);
      for(let j=0;j<=l;j++)b(x+s*w/4,y+.1,z-l/2+j,w*.54,.08,.09,0x648286,0,0,-s*.27);
    }
    drum(x,y+w*.07+.1,z,.31,l+.32,.31,ink,PI/2);
  }
  const carried=ctx.s.entry==='stretcher';
  b(0,.002,-7,29,.01,52,0xb29267);
  for(let i=0;i<27;i++){
    const z=18-i*2;
    for(const side of [-1,1]){
      const x=side*6;
      b(x,.009,z,4,.012,1.99,i%2?0xcbb48a:0xc6ad82);
      for(let j=0;j<4;j++)stone(x+2.4*sin(j*7+i),.019,z+j*.41,.36,.04,.22,0x988158,0,i);
      if(i%3===0)tree(side*(14.8+1.8*abs(sin(i*3))),z,1+.2*cos(i),false);
    }
  }
  // Clay hive, vent bands, bordered arch and the handover table.
  // Keep the doorway far enough behind spawn for a full-length camera arm.
  const kilnZ=26;
  b(0,.002,21,29,.01,5,0xb29267);
  drum(0,2,kilnZ,11,4,8,brick);wall(0,kilnZ,11,8,6);
  for(let i=0;i<10;i++)drum(0,4+i*.32,kilnZ,11-.076*i*i,.34,8-.063*i*i,i%2?brick:0xb95738);
  for(const s of [-1,1]){
    drum(3.3*s,5.5,kilnZ+1,1.45,11,1.45,brick);
    for(const y of [8,10.7,11])drum(3.3*s,y,kilnZ+1,1.68,.17,1.68,ink);
    post(s*4,15,4);post(s*4,10,4);
    wall(s*4,15,.16,.16,4);wall(s*4,10,.16,.16,4);
    lantern(s*3.5,3.2,10);lantern(s*1.73,2.05,kilnZ-4.39);
  }
  b(0,1.15,kilnZ-4,2.8,2.3,.16,ink);drum(0,2.26,kilnZ-4,2.8,.17,2.8,ink,PI/2);
  for(let i=0;i<=12;i++){
    const a=i*PI/12;b(1.54*cos(a),2.27+1.54*sin(a),kilnZ-4.1,.37,.44,.4,cream,0,0,a);
  }
  roof(0,4.35,13,9,7);
  b(0,3.85,10,8.5,.29,.22,ink);
  sign(0,3.25,10,'旧窑 · 接应棚',3.05);
  b(1.58,.92,12,1.7,.11,1.02,wood);wall(1.58,12,1.7,1.02,1);
  for(const x of [.93,2.2])for(const z of [11.64,12.36])post(x,z,.88);
  b(1.39,.99,12,.68,.025,.54,cream,0,.22);
  for(let i=0;i<4;i++)b(1.39,1.008,11.85+i*.08,.36,.01,.017,ink,0,.22);
  b(-1.9,.46,12,.96,.16,2.25,cream);wall(-1.9,12,1,2.3,.74);
  for(const x of [-2.34,-1.46]){
    b(x,.47,12,.08,.08,2.72,wood);for(const z of [11.1,12.9])post(x,z,.49);
  }
  let breathe;
  if(carried){
    const patient=npc(0,0,0,0xa5aa72);patient.name='xiaohuai';
    const bed=new T.Group();bed.name='stretcher';root.add(bed);
    bed.position.set(-1.9,.75,13.26);
    breathe=litter(ctx,ctx,bed,patient);
  }else b(-1.89,.62,11.4,.84,.17,.56,blue);

  // Drying shed, two rain channels and the timber patrol bridge.
  for(const side of [-1,1]){
    const x=side*6;
    roof(x,4.3,5,5.7,6);
    for(const offset of [-2.26,2.26]){
      const xx=x+offset;
      for(const z of [2.2,7.8])post(xx,z,4);
      b(xx,2.75,5,.12,.14,5.92,ink);
      for(let j=0;j<5;j++){
        b(xx,1.76,2.77+j*1.11,.048,1.9,1.02,j%2?cream:0xf1d29b,.017*j);
        b(xx,2.72,2.81+j*1.11,.1,.17,.08,wood);
      }
      wall(xx,5,.18,5.8,3.7);
      b(xx,.48,-1.2,.43,.96,5.8,0x998268);wall(xx,-1.2,.43,5.8,.96);
      b(xx,1,-1.2,.54,.1,5.8,0xb39c78);
    }
    sign(x,3.39,7.9,side<0?'纸帘  ·  西楼':'雨沟  ·  东堤',2.92);
    b(x+1,.024,4,.42,.013,8,0x47858c);
    for(let j=0;j<12;j++)b(x+1,.033,7.66-j*.64,.26,.01,.051,0x88bfba,0,.36*cos(j));
    for(const z of [-6,3,9]){
      post(side*12,z,3);wall(side*12,z,.16,.16);
      lantern(side*12,3,z);
    }
  }
  // The sentry has a separate level. All paths pass underneath.
  b(0,3.15,-5.4,31,.28,1.84,wood);
  for(let j=-15;j<=15;j++)b(j,3.31,-5.4,.96,.06,1.93,j%3?0xa7764b:wood);
  for(const x of [-14,-9,-3,3,9,14]){
    post(x,-5.4,4.32);wall(x,-5.4,.24,.24,4.32);
    b(x,2.83,-5.4,1.1,.34,.48,ink);
  }
  b(0,4.24,-6.25,31,.14,.14,ink);
  // Both inner aisles fit a crouching soldier, including collision padding.
  for(let i=-1;i<=1;i++){
    b(i*1.1,1,1,1,.07,1.3,cream,0,i*.05);post(i*1.1,1,.99);
    for(let j=0;j<4;j++)b(i*1.1,1.13+.15*j,1,1,.13,1.31,0xd6bb83);
  }
  wall(0,1,3.24,1.36,1.69);sign(0,2.29,1,'西楼 ←　→ 芦苇沟',3.18);

  // West loft, level centre and two opposing 1:2.5 ramps.
  for(let j=0;j<38;j++){
    const z=-9.25-j*.5,slant=z>-15?.4:z<-22?-.4:0;
    b(-6,height(z)-.064,z,6,.13,slant?.536:.499,j%3?0x9d7453:0xb78a60,Math.atan(slant));
  }
  for(const x of [-9,-3]){
    for(let i=0;i<=9;i++){
      const z=-9.5-i*2;post(x,z,height(z)+1.14);
      if(i===9)continue;
      b(x,height(z-1)+1,z-1,.15,.13,2.2,ink,Math.atan((height(z-2)-height(z))*.5));
    }
    wall(x,-18.5,.22,18.5,3.55);
    for(const z of [-15,-22])post(x,z,6.55);
    b(x,3.37,-18.5,.2,1.95,7,cream);
    for(let i=0;i<=8;i++)b(x,5.27,-15-i*.87,.1,2.16,.09,wood);
    b(x,6.38,-18.5,.27,.28,7.33,ink);
  }
  roof(-6,6.7,-18.5,7,8);
  post(-8.8,-18,10.3);
  for(let j=0;j<4;j++)b(-8.8,9.94-j*.5,-18,1.52+j*.42,.1,.11,ink);
  sign(-6,5.9,-15,'短波台',2.53);
  b(-7.98,3.28,-18.6,1.94,.13,5.1,wood);wall(-7.98,-18.6,1.94,5.1,3.42);
  for(const x of [-8.7,-7.22])for(const z of [-16.37,-20.81])post(x,z,.88,2.4);
  b(-8,3.77,-20,1.14,.87,1.62,slate);b(-7.42,3.81,-20,.041,.28,.66,cream);
  for(let i=0;i<3;i++)drum(-7.36,3.55,-20.47+i*.46,.19,.15,.19,ink,0,0,PI/2);
  for(let i=0;i<9;i++)b(-7.4,3.8,-19.78+i*.038,.06,.23,.021,ink);
  b(-7.2,3.38,-19.62,.22,.06,.28,ink);
  drum(-7.2,3.58,-19.62,.052,.38,.052,ink);
  drum(-7.2,3.81,-19.62,.16,.26,.16,0x4e5049);
  for(let j=0;j<4;j++)drum(-7.2,3.74+j*.05,-19.62,.17,.018,.17,ink);
  // A miniature open watch on the table. Hour at 2:50, minute at ten.
  for(const [y,size,c] of [[3.38,.52,gold],[3.403,.46,cream]])drum(-7.35,y,-17,size,.04,size,c);
  for(let i=0;i<12;i++){
    const a=i*PI/6;b(-7.35+.197*sin(a),3.428,-17-.197*cos(a),.012,.01,.039,ink,0,-a);
  }
  for(const [a,len,c] of [[17*PI/36,.12,ink],[5*PI/3,.176,ink],[.57,.18,brick]])
    b(-7.35+len*sin(a)/2,3.44+(c===brick?.01:0),-17-len*cos(a)/2,c===brick?.008:.021,.01,len,c,0,-a);
  drum(-7.35,3.43,-16.87,.064,.01,.064,gold);
  drum(-7.88,3.39,-17,.52,.046,.52,gold,0,0,-.09);

  // White stones visible above the reed beds lead to the northern relay.
  for(let i=0;i<220;i++){
    const x=6+(i%2?-1:1)*(1.76+5.5*abs(cos(i*41))),z=-10-(i*1.13)%21;
    const h=.72+.65*abs(sin(i*.29));
    b(x,h/2,z,.061,h,.063,i%3?reed:0xb4ab5b,0,0,.25*sin(i));
    if(i%3===0)stone(x-.12*h*sin(i),h,z,.14,.44,.15,0xe4bd74,0,0,.27*sin(i));
  }
  for(const z of [-14,-22,-30]){
    stone(4.74,.36,z,1.08,.95,1.22,cream);wall(4.74,z,.75,.88,.72);
    b(4.75,.57,z+.41,.12,.26,.07,blue,0,0,-.54);
  }
  for(const x of [4.1,7.9]){post(x,-14,3.1);wall(x,-14,.18,.18)}
  b(6,3.04,-14,4,.15,.18,wood);sign(6,3.38,-14,'芦苇沟',2.04);
  b(6,.014,-24,2.2,.02,13,0x917253);
  for(let i=0;i<19;i++)b(6,.039,-17.8-i*.68,2.16,.04,.57,0xb1926b,0,.034*cos(i));
  roof(0,4.7,-32,18,5);
  for(const x of [-9,-3,3,9]){
    post(x,-30.1,4.5);post(x,-33,4.5);lantern(x,3,-30.1);
    wall(x,-30.1,.17,.17,4.5);wall(x,-33,.17,.17,4.5);
  }
  b(0,3.88,-30,18,.25,.2,ink);sign(0,3.27,-30,'北坡  ·  废驿棚',3.74);
  for(const [g,list] of sets){
    const m=new T.InstancedMesh(g,new T.MeshLambertMaterial({color:0xffffff}),list.length);
    list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});
    m.castShadow=m.receiveShadow=true;root.add(m);
  }
  return breathe;
}

// A patrol tracks the last exposed patch of ground. The beam swings away
// after a single search even if the player stands still. Retreat is always
// possible and neither crouching nor a particular inventory is required.
function patrol(ctx){
  const {T,root,npc,box,p,d,tell,sound}=ctx;
  const sentry=npc(0,-5,0,0x635849);sentry.name='bridge-sentry';
  sentry.position.y=3.34;
  const cone=new T.Mesh(new T.ConeGeometry(1,1,24,1,true),
    new T.MeshBasicMaterial({color:0xffdc89,opacity:.16,transparent:true,depthWrite:false,side:T.DoubleSide}));
  const spot=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({
    color:0xffd272,opacity:.47,transparent:true,depthWrite:false}));
  spot.rotation.x=-PI/2;root.add(cone,spot);
  const lamp=new T.PointLight(0xffc85b,1.75,6);root.add(lamp);
  const lantern=box(0,0,0,.21,.28,.19,gold);
  const shade=box(-4.31,2.58,2.57,.14,2.51,4.98,blue);
  const prints=Array.from({length:9},(_,i)=>box(6+.15*(i%2?1:-1),.032,7-i*.68,.15,.012,.31,0x795d45));
  const yAxis=new T.Vector3(0,1,0),dir=new T.Vector3();
  const low=()=>!!ctx.isLow?.();
  const concealed=()=>low()&&abs(abs(p.x)-6)<2.22||d.shade&&abs(p.x+6)<2.15&&p.z>-.6||
    d.drain&&abs(p.x-6)<2.15&&p.z>-.6;
  const searching=()=>d.search>0;
  const inYard=()=>p.z>-6.1&&p.z<6.3;
  function update(dt,t){
    shade.scale.y=d.shade?2.51:.22;shade.position.y=d.shade?1.52:2.66;
    for(const m of prints)m.visible=!d.drain&&ctx.s.world.wet;
    if(d.search>0){
      d.search=max(0,d.search-dt);
      if(!d.search){d.relief=4;delete d.at;delete d.last;tell('灯转开了。趁现在穿过桥洞。',3)}
    }else if(d.relief>0)d.relief=max(0,d.relief-dt);
    const watch=searching(),moving=12*sin(t*.31),x=watch?d.at:moving;
    const dx=watch?d.last-x:1.35*sin(t*1.7);
    sentry.position.x=x;sentry.rotation.y=watch?Math.atan2(dx,6):cos(t*.31)>0?1.1:-1.1;
    sentry.userData.walk?.(t*9,watch?0:.76*abs(cos(t*.31)),0,t);
    sentry.userData.reach?.(1,.33,1.12,.38);
    const cx=x+dx,cz=1.12,rx=watch?3.65:2.86,rz=5.54;
    const lit=!d.relief&&inYard()&&!concealed()&&((p.x-cx)/rx)**2+((p.z-cz)/rz)**2<1;
    if(dt&&!watch){
      const before=d.exposed||0;
      d.exposed=lit?min(.63,before+dt):max(0,before-dt*2.3);
      if(lit&&!before)tell('灯扫过来了！蹲到纸架旁，或退开亮处。',1.8);
      if(d.exposed>=.63){
        d.at=x;d.last=p.x;d.search=2.6;d.exposed=0;sound('knock');
        tell('桥上有人探头。能往旁边躲，也能等他转身。',2.6);
      }
    }
    const ox=x+.38*sin(sentry.rotation.y)+.33*cos(sentry.rotation.y);
    lantern.position.set(ox,4.46,-4.63);
    cone.visible=spot.visible=!d.relief;
    spot.position.set(cx,.067,cz);spot.scale.set(rx,rz,1);
    spot.material.color.setHex(watch?0xff7e47:0xffd272);
    lamp.position.set(cx,1.3,cz);lamp.intensity=d.relief?0:watch?2.4:1.62;
    dir.subVectors(lantern.position,spot.position);
    cone.position.copy(spot.position).lerp(lantern.position,.5);
    cone.scale.set(rx,dir.length(),rx);
    cone.quaternion.setFromUnitVectors(yAxis,dir.normalize());
  }
  function canMove(x,z){
    return !(searching()&&z<p.z&&p.z>-5.2&&abs(x-d.last)<3.65&&!concealed());
  }
  return {update,canMove,inYard,concealed,searching};
}

export function buildC3(ctx){
  const breathe=scenery(ctx);
  const {root,T,d,p,hero,npc,box,shot,say,tell,sound,point}=ctx;
  const guard=patrol(ctx),carried=ctx.s.entry==='stretcher';
  const clerk=npc(.91,11.07,-.63,0x658769),tail=npc(7.08,-14.8,-.76,0x8f7343);
  clerk.name='kiln-clerk';tail.name='rear-walker';
  const cloth=box(7.37,2.02,-14,.64,2,.05,blue);
  const curtain=box(5.05,2.1,-14,.96,1.73,.04,cream);
  const meter=box(-7.38,3.8,-20,.04,.216,.02,brick);
  const light=new T.PointLight(0xffc070,.76,4.2);
  light.position.set(-7,4,-19.3);root.add(light);
  const timeLamp=box(-7.56,3.53,-17.55,.16,.26,.16,gold);
  const timeLight=new T.PointLight(0xffcf64,0,1.9);
  timeLight.position.set(-7.4,3.77,-17.46);root.add(timeLight);
  const station=ctx.sign(-7.76,4.41,-17,'只听报时',1.83);
  const hasWatch=()=>ctx.s.known.includes('watch');
  const free=()=>!!d.handover&&!d.signal&&!d.guiding;
  const fact=carried?'小槐，到过旧窑。':'老柏，岔口留过字。';
  async function scene(duration,frame){
    const pos=hero.position.clone(),yaw=hero.rotation.y,visible=hero.visible;
    hero.visible=true;
    await ctx.film({duration,frame,finish(){
      hero.position.copy(pos);hero.rotation.y=yaw;hero.visible=visible;hero.userData.walk?.(0,0);
      light.position.set(-7,4,-19.3);light.intensity=.76;meter.rotation.x=0;
      timeLight.intensity=0;curtain.rotation.z=0;curtain.position.y=2.1;
      station.visible=!hasWatch();
    }});
  }
  point({id:'handover',x:0,z:12,r:1.95,when:()=>!d.handover,
    label:carried?'听接应员复核小槐的名字':'把车票上的留言抄给接应员',async run(){
      await scene(6,t=>{
        const take=ease((t-1.3)/2);breathe?.(t);
        hero.position.set(0,0,12.2);hero.rotation.y=1.63-.85*take;
        hero.userData.walk?.(0,0,.22*(1-take),t);
        hero.userData.reach?.(1,.1,.99-.24*take,.69-.44*take);
        clerk.userData.walk?.(0,0,.3*sin(t*.52),t);
        shot([2.5-.5*take,1.84,14.34],[carried?-.39:.63,1,11.99],carried?53:42);
        say(carried?(t<3?'接应员　“十八号，小槐。交给我了。”':'鞋带还系得紧紧的。阿穗这才松手。'):
          (t<3?'阿穗　“我去岔口等后头那辆。老柏。”':'接应员　“他等的人经过这儿了吗？”'));
      });
      d.handover=true;tell('接应员　“桥那边，西楼有电台。东边还有人在等人领路。”',6);
    }});
  point({id:'shade',x:-6,z:5,r:1.9,when:()=>free()&&!d.shade,
    label:'放下旧纸帘，遮住亮窗',run(){
      d.shade=true;sound('paper');tell('帘下可以歇脚。等灯扫过去，或蹲着沿矮墙走到桥下。',5);
    }});
  point({id:'drain',x:6,z:5,r:1.9,when:()=>free()&&!d.drain,
    label:()=>ctx.s.world.wet?'把潮湿的脚印引入雨沟':'掀开雨沟边的芦席藏身',run(){
      d.drain=true;sound('water');tell('雨沟能藏住脚步。沿沟蹲行，桥那头有蓝布条。',5);
    }});
  point({id:'watch',x:-6,z:-17,r:1.68,when:()=>free()&&!hasWatch(),
    label:'打开怀表，只收听两轮报时',async run(){
      await ctx.commit('watch');station.visible=false;
      let last=-1;
      await scene(7,t=>{
        hero.position.set(-6.46,2.4,-17);hero.rotation.y=-PI/2;
        hero.userData.walk?.(0,0,.27,t);
        const pulse=t<3?0:1;
        if(pulse!==last){sound('bell');last=pulse}
        timeLight.intensity=2.6*(1-clamp((t-pulse*3)/1.3));
        timeLamp.scale.y=.2+.05*timeLight.intensity;
        shot([-7.44,4.49-.18*ease(t/7),-16.88],[-7.44,3.41,-17.03],54);
        say(t<3?'短波台　“第一轮报时。”　午后，十四点五十。':
          t<5?'短波台　“第二轮报时。”　秒针还在原处。':'表壳摔凹了。阿穗把表盖轻轻合上。');
      });
      tell('还没有发报。向北移到话筒前，或退下南坡，去东边领路。',6);
    }});
  point({id:'transmit',x:-6,z:-20,r:1.63,when:free,
    label:'按住话筒，等候复诵',
    confirm:()=> '开机报出亲眼确认的消息？窗子会亮，收到回话后必须从北坡撤离。'+
      (hasWatch()?'':'南边桌上的怀表还没核对。'),async run(){
      let click=false;
      await scene(13,t=>{
        const release=ease((t-11.3)/1.7);
        hero.position.set(-6.66,2.4,-19.84);hero.rotation.y=-PI/2;
        hero.userData.walk?.(0,0,.16,t);
        hero.userData.reach?.(1,.21,1.28-.31*release,.5-.27*release);
        meter.rotation.x=(.25+.47*sin(t*14))*(1-release);
        light.position.z=-21.3+3.4*ease(t/5);light.intensity=.53+.36*sin(t*.54);
        if(t>=10&&!click){sound('bell');click=true}
        if(t<5)shot([-7.23,4.16,-18.16],[-6.86,3.8,-19.87],44);
        else if(t<10)shot([-5.72-.18*ease((t-5)/5),4.23,-18.48],[-6.97,3.83,-19.87],46);
        else shot([-6.74,3.98,-20.18],[-7.41,3.79,-20],39);
        say(t<5?'阿穗　“三连一排，阿穗。”':t<10?'阿穗　“'+fact+'”':'短波台　“收到。'+fact+'”');
      });
      d.signal=true;tell('楼下响起了脚步。走北面的下坡，直奔驿棚。',5);
    }});
  point({id:'cloth',x:6,z:-14,r:1.85,when:free,label:'收起蓝布条，示意队伍跟上',
    confirm:()=> '带队走东堤？一旦领路，就不能再返回西楼发报。'+(hasWatch()?'':'西楼的怀表还没核对。'),async run(){
    await scene(8,t=>{
      const raise=ease((t-1.72)/1.43),second=ease((t-5.36)/1.85);
      hero.position.set(5.73,0,-13.48);hero.rotation.y=-2.32;
      hero.userData.walk?.(0,0,.45*raise,t);
      hero.userData.reach?.(-1,-.21,.98+.43*raise,.46);
      cloth.scale.y=2-1.83*raise;cloth.position.y=3-cloth.scale.y/2;
      curtain.rotation.z=-.41*raise-.29*second;curtain.position.y=2.1+.29*raise+.22*second;
      tail.position.set(6.74-.96*second,0,-14.78);tail.rotation.y=-.56;
      tail.userData.walk?.(t*6,second*(1-second)*3,.65,t);
      tail.userData.reach?.(-1,-.27,.77+.67*second,.52);
      shot([7.76-.64*second,1.55,-11.58],[5.94,1.24,-14.21],42);
      say(t<2?'有人搓着手，想擦一根火柴。':t<5?'阿穗　“别点。看桥上。”':'后头那只手把纸角又掀高了一点。');
    });
    d.guiding=true;d.tailZ=-14;tell('跟白石走。在第二块白石旁回身招呼队尾。',5);
  }});
  point({id:'stone',x:6,z:-22,r:2,when:()=>!!d.guiding&&!d.stone,
    label:'借白石的反光，回身接队尾',run(){
      d.stone=true;sound('paper');tell('队尾看清了你的手势。沿木板继续向北。');
    }});
  point({id:'radio',x:-6,z:-30,r:2.4,when:()=>!!d.signal,
    label:'把复诵的消息带上北坡',confirm:'已经收到复诵。离开旧窑，去北坡？',
    run:()=>ctx.commit('radio')});
  point({id:'dark',x:6,z:-30,r:2.4,when:()=>!!d.stone,
    label:'清点队尾，静默上北坡',confirm:'没有发出电报。和队伍一起离开旧窑，前往北坡？',
    run:()=>ctx.commit('dark')});
  function guide(){
    if(!d.handover)return [0,12,'到旧窑接应棚，交代北村的消息'];
    if(d.guiding&&p.x<0&&p.z<-12)return [6,d.stone?-30:-22,'队伍已在东堤，不能再开电台。沿坡回东堤接应'];
    if(d.signal)return [-6,-30,'已收到复诵，沿北面下坡撤到驿棚'];
    if(d.stone)return [6,-30,'沿木板向北，带队走到驿棚'];
    if(d.guiding)return [6,-22,'向北走到第二块白石，回身接队尾'];
    if(guard.searching())return [p.x,-6,'守卫正在查看亮处，蹲下通行或等灯转开'];
    if(p.z>6.3)return p.x<=0?[-6,5,'左穿纸棚去西楼电台，右沿雨沟去东堤带路']:[6,5,'右沿雨沟去东堤，左穿纸棚去西楼电台'];
    if(guard.inYard())return [p.x<=0?-6:6,-7,guard.concealed()?'身影已藏好，沿矮墙蹲行穿过桥洞':'避开巡灯，沿两侧矮墙蹲行或等灯转开'];
    if(p.x<0)return hasWatch()||p.z<-18.6?[-6,-20,'到西楼话筒前发报，或下南坡去东堤带路']:
      [-6,-17,'沿西坡上楼。可先核表再发报，或转往东堤'];
    return [6,-14,'东堤蓝布条下有人等你。也可到西楼收听报时'];
  }
  function update(dt,t){
    breathe?.(t);guard.update(dt,t);
    clerk.userData.walk?.(0,0,0,t);clerk.visible=!d.handover;
    station.visible=!hasWatch()&&!d.signal&&!d.guiding;
    cloth.visible=!d.guiding;
    if(d.guiding){
      const target=max(d.stone?-29:-20,min(-14,p.z+1.95));
      const delta=max(-3.1*dt,min(3.1*dt,target-d.tailZ));
      d.tailZ+=delta;tail.position.set(6.42,0,d.tailZ);
      tail.rotation.y=delta>0?0:PI;
      tail.userData.walk?.(t*9,abs(delta)>.001?.87:0,.2,t);
    }
    const [x,z]=guide();ctx.mark?.(x,z,z===-30?'北坡驿棚':z===-14?'引路布':z===-22?'白石':
      z===-20?'话筒':z===-17?'怀表':z===12?'交接':z===5?x<0?'纸帘':'雨沟':'桥洞');
  }
  function validate(){
    const flags=['handover','shade','drain','signal','guiding','stone'];
    const ranges={tailZ:[-29,-14],at:[-12,12],last:[-14,14],search:[0,2.6],relief:[0,4],exposed:[0,.63]};
    return Object.entries(d).every(([k,v])=>flags.includes(k)?typeof v==='boolean':
      Object.hasOwn(ranges,k)&&Number.isFinite(v)&&v>=ranges[k][0]&&v<=ranges[k][1])&&
      (!(d.shade||d.drain||d.signal||d.guiding)||!!d.handover)&&!(d.guiding&&d.signal)&&
      (!d.stone||!!d.guiding)&&!!d.guiding===Object.hasOwn(d,'tailZ')&&
      (d.search>0)===(Object.hasOwn(d,'at')&&Object.hasOwn(d,'last'));
  }
  return {spawn:[0,16,0],bounds:[-14,14,-33,16.6],ground,update,validate,
    objective:()=>guide()[2],canMove:guard.canMove};
}
