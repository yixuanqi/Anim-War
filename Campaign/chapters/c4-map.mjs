import {litter} from '../r8/litter.mjs';

const {PI,sin,cos,abs,max,min}=Math;
const clamp=u=>min(1,max(0,u));
const ease=u=>clamp(u)**2*(3-2*clamp(u));
const oak=0x805335,bark=0x4e382f,linen=0xffe7ac,teal=0x387473,iron=0x364147,
      amber=0xffb849,brick=0xb34831,slate=0x68716a;
const bounds=[-15,15,-22,21];

// The cross slope levels off before the two portals. The eastern grade
// continues all the way to the last pole. One sampler for ground and props.
function ground(x,z){
  return .045+clamp((x+3)/9)*(2.16+2.64*clamp((2-z)/16));
}

function hillside(ctx){
  const {root,T,wall,box,tree,sign}=ctx;
  const pos=[],rgb=[],indices=[],geo=new T.BufferGeometry();
  let seed=72;
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  for(let z=-32;z<=28;z+=.5)for(let x=-22;x<=22;x+=.5){
    const i=pos.length/3;
    const fork=abs(z-10)<1.9&&abs(x)<10 || abs(x)<2&&z>10;
    const road=abs(z+7)<2&&x>4;
    const path=abs(abs(x)-9+sin(z*.6)*.26)<1.96&&z<10;
    const drain=x< -3&&x> -7.5&&z< -1;
    const color=road?0xaa906a:drain?0xbda77a:path&&x<0&&z<1&&z> -11?0x78a69b:
      path||fork?0xcfac70:x>3?0x81954d:0x9bab5b;
    const c=new T.Color(color).multiplyScalar(.88+random()*.18);
    pos.push(x,ground(x,z),z);rgb.push(c.r,c.g,c.b);
    if(x> -22&&z> -32)indices.push(i-90,i-1,i-89,i-1,i,i-89);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
  root.add(mesh);mesh.receiveShadow=true;

  // A single instanced layer of banks, lichen, scree and windblown seed heads.
  const pebbles=[];
  function rock(x,z,w,h,d,c,y=ground(x,z)){
    const a=new T.Object3D();
    a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(.18*random(),PI*random(),.23*random());
    a.updateMatrix();pebbles.push([a.matrix,c]);
  }
  for(let i=0;i<650;i++){
    const x=random()*34-17,z=random()*46-23;
    if(abs(z-10)<2.2||abs(abs(x)-9)<2||abs(x)<2&&z>0||x< -3&&x> -11&&z<0)continue;
    rock(x,z,.14,.18+random()*.3,.15,i%3?0x758b45:0xbdb553);
    if(i%4===0)rock(x,z,.055,.17,.06,i%8?linen:amber,ground(x,z)+.26);
  }
  for(let i=0;i<42;i++){
    const z=3-i*.68;
    rock(0,z,3.25,2.2+random()*1.85,1.53,[slate,0x858872,0x566658][i%3]);
    if(i%5===0)tree(.2,z,.82,false).position.y=ground(0,z)+1.22;
  }
  wall(0,-10,5.72,27,6.7);
  for(let i=0;i<21;i++)for(const side of [-1,1]){
    const x=side*(13+random()*5),z=20-2.15*i;
    if(side>0&&abs(z+7)<2.8)continue;
    tree(x,z,.8+random()*.69,false).position.y=ground(x,z);
    if(abs(x)<15.3)wall(x,z,.48,.48,ground(x,z)+4);
    rock(side*16,z,1.2,1.3,1.4,slate);
    if(i%2===0)tree(side*(i*.75),-24-random()*2,1.14,false).position.y=ground(side*i*.75,-24);
  }
  for(const side of [-1,1])for(let i=0;i<90;i++){
    const z=8-i*.31,x=side*(10.88+random()*.5);
    rock(x,z,.12+random()*.3,.16,.2,i%3?0x82765d:0xdcc697);
  }
  const bank=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial(),pebbles.length);
  pebbles.forEach(([matrix,c],i)=>{bank.setMatrixAt(i,matrix);bank.setColorAt(i,new T.Color(c))});
  root.add(bank);bank.receiveShadow=true;bank.castShadow=true;
  // Remains of the relay shed and a broken crossarm at the fork.
  for(const x of [-3.6,3.6])for(const z of [16.36,20]){
    wall(x,z,.24,.24,5.6);box(x,2.74,z,.22,5.5,.22,bark);
    box(x,5.22,z,.32,.32,.36,oak);
  }
  for(let i=0;i<8;i++)if(i!==3&&i!==6)
    box(-3.57+i*1.03,5.48,17.55,1,.19,6.93,i%2?teal:0x455954).rotation.x=.076;
  for(const z of [16.36,20])box(0,5.05,z,8,.2,.2,bark);
  wall(-1.44,8.11,.26,.26,5);
  const y=ground(-1.44,8.11);
  box(-1.44,y+2.27,8.11,.23,4.55,.23,bark);
  box(-1.48,y+4,8.11,2.83,.16,.23,oak).rotation.z=-.18;
  for(const side of [-1,1]){
    box(-1.44+side,y+4.15-side*.18,8.11,.12,.22,.12,linen);
    box(-1.44+side,y+3.19-side*.18,8.11,.032,2,.032,iron);
  }
  sign(-4.9,2.05,8.33,'← 低 涵',1.86);
  sign(5.1,3.98,8.33,'山 脊 →',1.86);
}

function lamp(ctx,x,y,z){
  const {T,root,box}=ctx,g=new T.Group();root.add(g);g.position.set(x,y,z);
  for(const h of [0,.39])box(0,h,0,.35,.062,.32,iron,0,g);
  const glass=box(0,.19,0,.25,.34,.24,amber,0,g);
  for(const a of [-1,1])box(a*.12,.48,0,.03,.2,.03,bark,0,g);
  box(0,.57,0,.26,.025,.03,bark,0,g);
  if(glass.material){
    glass.material=glass.material.clone();glass.material.emissive.setHex(0xffad38);
  }
  const light=new T.PointLight(0xffb152,1.28,4);light.position.y=.24;g.add(light);
  return g;
}

function culvert(ctx){
  const {T,root,wall,box,point,p,d,sign,tell,sound}=ctx;
  const roof=[];
  for(const [x,w] of [[-13.35,5.65],[-7.32,.76],[-3.21,.92]]){
    wall(x,-7.4,w,6.5,3.2);box(x,1.52,-7.4,w,3.04,6.5,slate);
    for(const z of [-4.1,-10.71])for(let i=0;i<7;i++){
      const band=box(x,.22+i*.425,z,w-.024,.408,.19,i%2?0x8a806f:0x989382);
      if(i===6)band.scale.x+=.12;
    }
  }
  roof.push(box(-9,2.37,-7.4,2.96,1.26,6.5,0x766e63));
  roof.push(box(-5.28,2.81,-7.4,3.33,.38,6.5,slate));
  roof.push(box(-9.42,3.08,-7.4,12.78,.19,6.86,0xb59969));
  for(const z of [-4.06,-10.76]){
    roof.push(box(-9,1.84,z,3.05,.24,.22,oak));
    roof.push(box(-9.42,3.54,z,12.7,.13,.14,bark));
    for(let x=-15;x< -3;x+=2)roof.push(box(x,3.33,z,.14,.83,.13,bark));
  }
  for(let i=0;i<17;i++)box(-9+.8*sin(i),.052,-3-.48*i,.58,.008,.052,0xc9e3bd,.1);
  for(let j=0;j<10;j++)box(-5.33,.041,-4.44-.63*j,3.13,.025,.6,j%2?0xae8254:0xbb9567);
  const grate=new T.Group(),gate=new T.Group();root.add(grate,gate);
  grate.position.set(-10.52,.06,-4.19);gate.position.set(-6.97,.05,-10.51);
  for(let i=0;i<8;i++){
    box(.14+i*.365,.76,0,.14,1.54,.13,oak,0,grate);
    box(.18+i*.41,1.17,0,.389,2.34,.13,i%2?teal:0x396665,0,gate);
  }
  for(const h of [.36,1.13]){
    box(1.42,h,.09,2.81,.12,.16,bark,0,grate);
    box(1.65,h*1.6,-.08,3.29,.16,.15,oak,0,gate);
  }
  box(2.6,1,-.24,.79,.1,.13,amber,0,gate);
  const barrier=wall(-9,-4.16,3.1,.22,1.71),door=wall(-5.33,-10.5,3.34,.28,2.46);
  lamp(ctx,-6.44,.8,-3.96);lamp(ctx,-3.62,1.07,-10.91);
  const atGate=sign(-5.33,2.39,-4.04,'检修门 · 里开',2.32);
  const atHole=sign(-9,2.32,-4.03,'低 涵',1.63);
  sign(-5,2.34,-20.86,'伤员接应',2.46);
  const receiver=ctx.npc(-6.21,-18.68,.59,0x527761);
  receiver.position.y=ground(-6.21,-18.68);
  wall(-6.21,-18.68,.41,.41,1.62);
  const low=()=>!!ctx.isLow?.();
  point({id:'grate',x:-9,z:-3,r:1.95,label:'拔掉木楔，卸下活动栅',when:()=>!d.grate,
    run(){d.grate=true;sound('gate');tell('按 C 或点蹲下，沿浅水穿过低涵。检修门的闩在另一头。',7)}});
  point({id:'gate',x:-5,z:-12,r:2.05,label:'从背面抽闩，给担架让出宽廊',
    when:()=>!!d.grate&&!d.gate&&p.z< -10.8,
    run(){d.gate=true;sound('knock');tell('门开了。北面有人等你搭手。也可以往南折回废电杆。',6)}});
  point({id:'culvert',x:-5,z:-18,r:2.18,label:'接过担架，送往松湾',when:()=>!!d.gate,
    confirm:()=>d.splice?'陪这班伤员去松湾？山脊的线已经接好，来不及回前哨核对位置了。':
      '陪这班伤员走宽廊去松湾？一旦交接，就来不及回山脊接线了。',
    async run(){await ctx.commit('culvert');await handover(ctx,receiver)}});
  return {
    update(t){
      grate.visible=barrier.enabled=!d.grate;
      gate.visible=door.enabled=!d.gate;
      const cover=p.x<-.6&&p.z<.4&&p.z> -15.1;
      for(const m of roof)m.visible=!cover;
      atGate.visible=atHole.visible=!cover;
      receiver.userData.walk?.(0,0,0,t);
    },
    clear(x,z){
      // Check entry on either side of the low passage. If the player
      // stands mid-way, they can crouch again without losing progress.
      return x< -10.6||x> -7.58||z>=-3.98||z<=-10.8||!!(d.grate&&low());
    }
  };
}

function circuit(ctx,contact){
  const {T,root,box,wall,p,d,sign,sound,tell,point}=ctx;
  function span(points,r,color){
    const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
    const line=new T.Mesh(new T.TubeGeometry(curve,24,r,7,false),new T.MeshLambertMaterial({color}));
    root.add(line);return line;
  }
  function post(x,z,h){
    const y=ground(x,z);
    box(x,y+h/2,z,.22,h,.22,bark);
    box(x,y+h-.31,z,2.35,.16,.18,oak);
    for(const s of [-1,1]){
      box(x+s*.92,y+h-.16,z,.1,.28,.11,iron);
      box(x+s*.92,y+h-.08,z,.17,.15,.17,linen);
    }
    box(x,y+1.16,z,.236,.26,.237,amber);
    wall(x,z,.24,.24,y+h);
    return y+h;
  }
  const top=post(10.7,-18.25,5.08),low=post(7.33,4.21,4.24);
  span([[-.48,4.39,8.11],[3.21,3.83,7.67],[6.41,low,4.21]],.024,iron);
  span([[8.25,low,4.21],[9.3,low-.62,1],[10,ground(10,-2)+.19,-2.1]],.036,iron);
  span([[9.78,top,-18.25],[8.64,top-1,-15.71],[7.7,ground(7.7,-13)+.45,-13]],.038,iron);
  span([[11.63,top,-18.25],[13.1,top-.94,-23],[14,top-.21,-29]],.03,iron);
  // Fallen pole, cable drum and a narrow green bandage visibly mark the repair.
  const rise=ground(11,-2);
  wall(11,-2.1,.43,5.05,rise+.64);
  box(11,rise+.24,-2.1,.29,.32,5.06,bark).rotation.x=.163;
  box(10.61,rise+.56,-3.86,1.71,.19,.17,oak);
  const reel=new T.Group();root.add(reel);
  reel.position.set(10,rise+.37,-2);
  for(const [x,w,r,c] of [[0,.37,.248,iron],[-.21,.07,.37,oak],[.21,.07,.37,oak],[0,.51,.073,amber]]){
    const m=new T.Mesh(new T.CylinderGeometry(r,r,w,12),new T.MeshLambertMaterial({color:c}));
    m.rotation.z=PI/2;m.position.x=x;reel.add(m);
  }
  const upper=ground(7.7,-13);
  wall(7.7,-13,.55,.66,upper+.73);
  box(7.7,upper+.26,-13,.58,.65,.66,bark);
  box(7.7,upper+.61,-13,.3,.13,.29,amber);
  const wrap=box(7.7,upper+.69,-13,.35,.13,.32,linen);
  const cable=span([[10,rise+.2,-2],[10.82,rise+.76,-5],[10.66,rise+1.43,-9],[8.6,upper,-12.66],[7.7,upper+.63,-13]],.035,iron);
  // Road checkpoints close both shoulders, leaving a visible gap beneath
  // the crossbar. The light sweeps the gap, then returns behind the blind.
  const y=ground(9,-7.5);
  for(const [x,w] of [[5,4.31],[13.36,4.82]]){
    wall(x,-7.45,w,1.1,y+1.8);
    for(let i=0;i<5;i++){
      const xx=x-w*.4+i*w*.2;
      box(xx,ground(xx,-7.45)+.8,-7.45,w*.19,1.81,.58,i%2?bark:oak);
    }
    box(x,y+1.41,-7.15,w,.21,.16,iron);
  }
  for(const side of [-1,1]){
    box(9+side*1.93,y+1.65,-7.45,.23,3.47,.24,oak);
    for(let i=0;i<4;i++)box(9+side*1.93,y+.84+i*.32,-7.31,.24,.13,.04,linen);
  }
  box(9,y+3.19,-7.45,4.8,.26,.38,bark);
  const blind=box(10.58,y+2.74,-7.45,.12,.66,3.1,teal);
  const strip=box(10.56,y+2.39,-7.45,.16,.065,3.1,linen);
  const bell=sign(9,y+3.46,-7.12,'林 门',2.14);
  const patrol=new T.Group();root.add(patrol);
  patrol.position.set(13.04,y+1.55,-7.51);
  box(0,-.38,0,.62,.79,.54,0x4b5253,0,patrol);
  box(0,.24,0,.48,.51,.4,0x94734f,0,patrol);
  box(0,.46,0,.65,.22,.55,iron,0,patrol);
  box(-.11,.22,0,.35,.12,.5,bark,0,patrol);
  box(-.4,-.11,0,.41,.28,.32,iron,0,patrol);
  box(-.624,-.11,0,.064,.237,.28,linen,0,patrol);
  const beam=new T.Mesh(new T.ConeGeometry(1.12,6,24,1,true),
    new T.MeshBasicMaterial({color:0xffe892,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}));
  beam.rotation.z=-PI/2;beam.position.set(-3.6,-.11,0);patrol.add(beam);
  const pool=new T.Mesh(new T.CircleGeometry(1.42,22),new T.MeshBasicMaterial({
    color:0xffe4a5,transparent:true,opacity:.49,depthWrite:false}));
  pool.rotation.x=-PI/2+.1635;pool.scale.x=1.38;root.add(pool);
  const line=ground(9,-18);
  wall(10.53,-18.15,.97,.82,line+1.12);
  box(10.53,line+.44,-18.15,.97,.88,.82,oak);
  box(10.51,line+.96,-18.14,.61,.22,.44,teal);
  box(10.51,line+1.06,-17.91,.13,.087,.07,linen);
  const phone=new T.Group();root.add(phone);phone.position.set(10.51,line+1.2,-18);
  box(0,0,0,.42,.062,.075,iron,0,phone);
  for(const x of [-.18,.18])box(x,.024,0,.103,.14,.124,bark,0,phone);
  const flagX=8.27;
  box(flagX,line+2.91,-23.61,.12,5.82,.12,bark);
  const pennant=box(flagX+.98,line+5.1,-23.61,1.96,1.14,.036,brick);
  const crest=box(flagX+.72,line+5.1,-23.58,.42,.42,.028,linen);
  crest.rotation.z=PI/4;
  const lantern=lamp(ctx,7.13,line+1.96,-19.62);
  box(7.13,line+1,-19.85,.1,2.47,.1,oak);
  point({id:'wire',x:9,z:-2,r:1.92,label:'捡起驿棚这头的断线',when:()=>!d.wire,
    run(){d.wire=true;sound('paper');tell('顺着绝缘皮找北边的断头。林门口有巡灯，右边垂着一截帘绳。',6)}});
  point({id:'lookout',x:9,z:-5,r:1.56,label:'拉下右侧的遮光帘，掩护过路',when:()=>!!d.wire&&!d.lookout&&!d.splice,
    run(){d.lookout=true;sound('gate');tell('光被挡住了。穿过林门，找左手缠黄布的树桩。',5)}});
  point({id:'splice',x:9,z:-13,r:2,label:'拧紧两个端头，用布条裹好',
    when:()=>!!d.wire&&!d.splice,
    run(){d.splice=true;sound('bell');tell(contact?'“三连一排，核对一下接应位置。” 去前头的线杆下接听。':'听筒响了。还没人复诵地点，去北面线杆下接听。',6)}});
  point({id:'ridge',x:9,z:-18,r:2.16,label:contact?'向前哨核对接应位置':'送出驿棚口信，等接线人复诵',
    when:()=>!!d.splice,confirm:'接通前哨，确认位置后去松湾？这班伤员将由涵洞的人接手。',
    async run(){await ctx.commit('ridge');await answer(ctx,phone,lantern,contact)}});
  let lit=false;
  return {
    lit:()=>lit,
    clear(x,z){
      // No lock-in if the light returns after stepping into the crossing.
      return !(x>3&&z< -6.25&&p.z>=-6.25&&(!d.wire||lit));
    },
    update(t){
      reel.visible=!d.wire;wrap.visible=cable.visible=!!d.splice;
      blind.scale.y=d.lookout?2.8:.66;blind.position.y=y+3.07-blind.scale.y/2;
      strip.position.y=y+3.07-blind.scale.y;
      const a=t*2*PI/7;
      const sweep=.85-.89*cos(a);
      patrol.rotation.set(0,sweep,.33,'YXZ');
      const z=-7.51+4.3*sin(sweep);
      pool.position.set(13.04-4.3*cos(sweep),ground(9,z)+.052,z);
      lit=!d.lookout&&sweep<.55;
      pool.visible=beam.visible=!d.lookout&&sweep<1.22;
      bell.visible=p.z> -6.65;
      pennant.rotation.y=.073*sin(t*2.2);crest.position.z=-23.58+.26*sin(pennant.rotation.y);
    }
  };
}

// Perform only after the ledger accepted the hand-off. The active field is
// retired after the film, so the incoming team is never spawned on a retry.
async function handover(ctx,receiver){
  const {T,hero,root,shot,say}=ctx,prior=ctx.s.known.includes('kiln');
  const rear=ctx.npc(-5,-12,PI,0x77644b),patient=ctx.npc(0,0,0,0x82684c);
  const bed=new T.Group();root.add(bed);bed.rotation.y=PI;
  patient.name='north-slope-patient';bed.name='north-slope-litter';
  // Reuse the campaign sling, rails, dressing and breathing pose.
  const breathe=patient.userData.skin?litter(ctx,ctx,bed,patient):()=>{};
  const x=-5,y=ground(x,-17);
  hero.visible=true;hero.rotation.y=PI;receiver.rotation.y=0;
  let caught=false;
  await ctx.film({duration:11,frame(t){
    const walk=ease(t/4.7),stride=sin(PI*clamp(t/4.7)),catching=ease((t-5)/1.56);
    const letGo=ease((t-8.18)/1.44),z=-13.5-walk*3.67;
    const h=.709+.021*stride*sin(t*7)-.029*ease((t-5.2)/1.6)+.04*letGo;
    bed.position.set(x,y+h,z);breathe(t);
    rear.position.set(x,y,z+2.5);rear.userData.walk?.(walk*22,stride*.71,0,t);
    hero.position.set(x-letGo*.79,y,z+.18*letGo);
    hero.userData.walk?.(walk*22,stride*.73,.13,t);
    receiver.position.set(x,y,-18.51+.88*catching);
    receiver.userData.walk?.(catching*6,.5*sin(PI*catching),.24*catching,t);
    for(const side of [-1,1]){
      rear.userData.reach?.(side,side*.4,h,.01,true);
      hero.userData.reach?.(side,side*(.4-.115*letGo),h-.24*letGo,-.08+.14*letGo,letGo<.13);
      receiver.userData.reach?.(side,side*(.29+.11*catching),.47+catching*(h-.47),.08+.146*catching,catching>.97);
    }
    if(t<2.8){
      shot([-3.65,y+.89,z-.42],[-4.88,y+.86,z+.76],38);
      say('宽廊里先出来一只鞋。鞋带打了两个结。');
      }else if(t<4.72){
      shot([-3.61,y+1.69,z+1.33],[-5,y+.99,z+1.64],42);
      say('阿穗没见过这张脸。');
    }else{
        // Hold the near rail in frame while the two carriers lean in.
        // Return to the two-shot only after the helmet clears the receiver.
        if(t<5.91)shot([-2.57,y+1.27,-17.77],[-5,y+1.03,-17.77],44);
        else if(t<9.3)shot([-3.57,y+.71,-17.29],[-4.61,y+.675,-17.28],27);
        else shot([-3.62,y+1.34,-14.88],[-5.37,y+1.03,-17.31],38);
        if(t<8.16)say(prior?'阿穗  “你说一声，我才放。”':'接应员  “手别松，等我抓牢。”');
        else{
          if(!caught){caught=true;ctx.sound('step')}
          say('接应员  “接住了。”');
        }
    }
  },finish(){say('')}});
}

async function answer(ctx,phone,lantern,contact){
  const {hero,shot,say}=ctx;
  const x=9.53,z=-18.23,y=ground(x,z);
  hero.visible=true;hero.position.set(x,y,z);hero.rotation.y=0;
  let rang=false;
  await ctx.film({duration:10,frame(t){
    const lift=ease(t/1.65),dim=ease((t-5.02)/1.89);
    hero.userData.walk?.(0,0,.14,t);
    if(hero.userData.head)hero.userData.head.rotation.y=-.17*lift;
    phone.position.set(x+.6-.245*lift,y+.93+.164*lift,z+.24-.19*lift);
    phone.rotation.z=-1.1*lift;phone.rotation.y=.54*lift;
    hero.userData.reach?.(1,phone.position.x-x,phone.position.y-y,phone.position.z-z);
    lantern.position.y=y+1.96-1.63*dim;
    if(t<2.9){
      shot([8.37,y+1.7,-15.74],[x,y+1.11,z],42);
      say('前哨  “你看得见旗吗？”');
    }else if(t<5.48){
      shot([10.07,y+1.46,-16.64],[8.94,y+2.22,-20.31],57);
      say('阿穗  “看得见。你看得见我吗？”');
    }else if(t<7.59){
      shot([8.05,y+.63,-16.8],[9.3,y+.25,-18.43],43);
      say(contact?'阿穗  “三连一排，核对接应点。北坡废驿棚。”':'阿穗  “三连一排，队伍到了北坡废驿棚。”');
    }else{
      if(!rang){rang=true;ctx.sound('bell')}
      shot([10.19,y+1.2,-16.93],[x+.08,y+1.07,z],43);
      say('前哨  “三连一排，北坡废驿棚。松湾收到。”');
    }
  },finish(){say('')}});
}

export function buildC4(ctx){
  const {p,d,point,sound,tell}=ctx,contact=!!ctx.s.world.contact;
  hillside(ctx);
  const west=culvert(ctx),east=circuit(ctx,contact);
  lamp(ctx,-1.37,ground(-1.37,8.11)+.07,8.5);
  point({id:'pole',x:0,z:10,r:2.31,label:'在废电杆下听接应口令',
    run(){
      d.pole=true;sound(contact?'bell':'knock');
      tell(contact?'北边传来呼号。“三连一排，松湾在等。” 左边有人搬石头，右边的线断了。':
        '北边只有换班的哨声。左边的涵洞有人挪担架，右边的线垂在坡上。',7);
    }});
  function route(){
    if(abs(p.x)<3.19&&p.z>3.48){
      if(!d.pole)return [0,10,'废电杆','先到驿棚北面的断线下，听一听林门那头'];
      return [null,null,null,'西下低涵接人，或东上山脊接线。交接前都能折回'];
    }
    if(p.x<0){
      if(!d.grate)return [-9,-3,'活动栅','向北下到低涵，拆左孔的木栅'];
      if(p.z> -10.8&&(!d.gate||p.x< -7.58)){
        return [-9,-11.59,'浅水出口',ctx.isLow?.()?'沿浅水向北，穿出去再右转':'按 C 或点蹲下，从左孔穿过低涵'];
      }
      if(!d.gate)return [-5,-12,'检修门','到东边宽廊背面抽门闩，让担架过来'];
      return [-5,-18,'接应员','到北面的接应员身边交接，或向南折回驿棚'];
    }
    if(!d.wire)return [9,-2,'断线轴','顺着东坡电线往北，查看倒下的线杆'];
    if(p.z>=-6.25&&!d.lookout&&!d.splice)return [9,-5,'遮光帘绳',
      east.lit()?'巡灯照着路口。等灯移开，或拉下右侧帘子':'灯移开了，穿过林门。也可以先拉遮光帘'];
    if(!d.splice)return [9,-13,'北端线头','过林门继续向北，接上黄布树桩的另一头'];
    return [9,-18,'松湾前哨',contact?'到北面线杆下核对位置，或向南折回驿棚':'带着驿棚口信去北面接电话，或向南折回驿棚'];
  }
  return {
    spawn:[0,18,0],bounds,ground,
    objective:()=>route()[3],
    canMove:(x,z)=>west.clear(x,z)&&east.clear(x,z),
    update(dt,t){
      west.update(t);east.update(t);
      const [x,z,label]=route();ctx.mark?.(x,z,label);
    },
    validate(){
      return Object.keys(d).every(k=>['pole','grate','gate','wire','lookout','splice'].includes(k)&&typeof d[k]==='boolean')
        &&(!d.gate||!!d.grate)&&(!(d.lookout||d.splice)||!!d.wire);
    }
  };
}
