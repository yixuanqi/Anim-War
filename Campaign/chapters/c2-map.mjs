// North Village. Distances are metres. The washhouse and the cart road
// meet at the drying stand, before a single, shared field of view.
const {PI, sin, cos, hypot, min, max, abs} = Math;
const clamp = x=>min(1,max(0,x));
const ease = x=>clamp(x)**2*(3-2*clamp(x));
const wood=0x8b5b39, dark=0x523f31, clay=0xbb6944, cream=0xf5deae,
      blue=0x387e8b, white=0xfff5d2, ember=0xe7aa56, leaf=0x708044;

// Instance static details by geometry. Keep the moving hands, cloth, wheel,
// gates and cart separate so a film never mutates the world collision data.
function kit({T,root}) {
  const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,12),
    stone=new T.DodecahedronGeometry(.5), batches=new Map(), paints=new Map();
  const mat=new T.MeshLambertMaterial({color:0xffffff});
  function group(x,y,z,parent=root) {
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function piece(shape,x,y,z,w,h,l,c,yaw=0,parent=null,bank=0,pitch=0) {
    let m;
    if(parent){
      if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c}));
      m=new T.Mesh(shape,paints.get(c));parent.add(m);m.castShadow=m.receiveShadow=true;
    } else {
      m=new T.Object3D();
      if(!batches.has(shape))batches.set(shape,[]);
      batches.get(shape).push([m,c]);
    }
    m.position.set(x,y,z);m.scale.set(w,h,l);m.rotation.set(pitch,yaw,bank,'YXZ');return m;
  }
  function bake() {
    for(const [geometry,list] of batches) {
      const m=new T.InstancedMesh(geometry,mat,list.length);
      list.forEach(([v,c],i)=>{v.updateMatrix();m.setMatrixAt(i,v.matrix);m.setColorAt(i,new T.Color(c));});
      m.receiveShadow=true;m.castShadow=true;root.add(m);
    }
    batches.clear();
  }
  return {group,bake,box:(...a)=>piece(cube,...a),drum:(...a)=>piece(rod,...a),rock:(...a)=>piece(stone,...a)};
}

function buildVillage(ctx,k) {
  const {wall,tree,sign}=ctx,{box,rock,drum}=k;
  const post=(x,z,h=2.1)=>box(x,h/2,z,.17,h,.17,dark);
  // Hand-laid paths. Thin highlights indicate wheel cuts, not navigation lines.
  box(-6,.006,-11,5.8,.03,64,0xc5a76e);
  box(6,.008,-11,6.5,.03,64,0xc5a16b);
  for (const z of [15,-14,-36])box(0,.013,z,46,.03,z===-14?4.5:5,0xb79162);
  for(let i=0;i<66;i++){
    const z=19-i*.92;
    for(const dir of [-1,1]){
      const x=dir*(8.8+(i%3)*.21);
      rock(x,.02,z,.29+.12*(i%4),.08,.71,i%2?0xc4ac71:0x999451,i);
      rock(dir*3.15,.05,z,.28,.32*(1.4+sin(i)),.52,i%3?leaf:0xb2a64c,i*.73);
      if(i%6!==2)box(6+dir*.84,.036,z,dir<0?.16:.26,.022,.97,dir<0?0x9f7c4c:0x815c3c);
    }
    if(i<13)for(const dir of [-1,1])box(6+dir*.84+i*.54,.034,11-i*.91,.11,.015,1.08,0xad834f,-.53);
  }
  // Orchard and fieldstone verges leave the middle crossroads unobstructed.
  for(let i=0;i<17;i++){
    for(const dir of [-1,1]){
      const z=18-i*3.7;if(abs(z+14)<3)continue;
      tree(dir*(17+3*cos(i*7.93)),z,.8+.55*(.5+.5*sin(i*11)));
      for(let j=0;j<6;j++){
        const x=dir*(18+2.8*sin(j*2.73+i)),v=z+.45*j-1;
        rock(x,.17,v,.6+.14*(j%3),.66,.8,0x7e914f,i);
        rock(x,.45,v,.22,.29,.26,(j+i)%3?cream:ember,i*.45);
      }
    }
  }
  for(let i=0;i<14;i++) {
    const x=-22+i*3.2; tree(x,-46.2+.6*sin(i),1.15+.25*cos(i*7));
  }
  function house(x,z,w,h,l,roof) {
    wall(x,z,w,l,h+1);
    box(x,h/2,z,w,h,l,cream);
    box(x,.32,z,w+.08,.64,l+.08,0x9a856b);
    for(let j=0;j<8;j++){
      const a=1-j/8;box(x,h+.12+j*.235,z,w*a,.25,l,cream);
    }
    for(const side of [-1,1]){
      const angle=Math.atan2(1.9,w/2),slope=hypot(w/2,1.9);
      box(x+side*w/4,h+.95,z,slope+.86,.22,l+.78,roof,0,null,-side*angle);
      box(x+side*(w*.5-.07),h*.5,z+l*.5,.16,h,.17,wood);
      box(x+w*side*.29,1.67,z+l*.5+.06,1.05,1.23,.14,dark);
      box(x+w*side*.29,1.67,z+l*.5+.14,.89,.99,.06,ember);
      box(x+w*side*.29,1.67,z+l*.5+.18,.07,1,.03,dark);
      for(let off=-1;off<=1;off++){
        box(x+side*(w*.5+.02),1.78,z+off*l*.31,.12,1.3,.97,dark);
        box(x+side*(w*.5+.09),1.78,z+off*l*.31,.05,1.08,.76,off?0x637770:ember);
      }
    }
    box(x,1.13,z+l*.5+.05,1.26,2.24,.19,blue);
    box(x+.75,h+1.8,z-.6,.74,1.8,.88,clay);
    box(x+.75,h+2.72,z-.6,.89,.19,1,wood);
  }
  house(-15,13,5.4,3.7,6,0x975341);
  house(14,6,6,3.9,7,0xaf5736);
  house(14,-6,6.2,3.2,6,0x526456);
  house(-14,-28,6,3.4,7,0x875442);
  house(14,-32,6.2,4,7,0x854938);
  // Washhouse: open gables for a shoulder camera, missing poles and patched eaves.
  box(-7,.025,3,12,.038,12,0xd0bd90);
  for(let i=0;i<13;i++)box(-7,.047,8.6-i*.92,12,.012,.038,0x9a835e);
  for(const x of [-13,-1]){
    wall(x,3,.32,12,3);box(x,.72,3,.32,1.44,12,0xd4c39c);
    for(const z of [-2.9,.05,3,6,8.9]){
      post(x,z,4.6);box(x,3.42,z,.2,.32,2.98,dark);
    }
    box(x,4.46,3,.3,.29,12.45,dark);
  }
  for(const side of [-1,1]) {
    const x=-7+side*3;
    box(x,5.31,3,6.95,.24,13,0x4b6760,0,null,-side*.281);
    for(let j=0;j<10;j++)box(x,5.45,-3+j*1.34,6.95,.09,.11,0x638073,0,null,-side*.281);
  }
  for(const z of [-3,9]){
    box(-7,4.28,z,12.45,.32,.28,dark);
    box(-7,5.2,z,.22,2,.26,wood);
    for (const [x,w] of [[-10.8,4.4],[-2.2,2.4]]){
      wall(x,z,w,.32,3);box(x,1.35,z,w,2.7,.31,cream);
      box(x,2.67,z,w,.14,.4,wood);
      box(x,1.28,z+.18,.85,1.35,.05,blue);
      box(x,1.3,z+.23,.19,.82,.05,white);box(x,1.3,z+.23,.62,.18,.06,white);
    }
  }
  sign(-6,3.55,9.12,'北村洗衣房',3.05);
  // Laundry lines pinned on the east edge; leave the twin ruts readable.
  for(const z of [8.8,3,-3.2]){
    post(1,z,2.6);post(3,z,2.6);box(2,2.52,z,2.08,.03,.04,dark);
    for(let j=0;j<3;j++)box(1.39+j*.61,1.91,z,.56,1.24,.05,j===1?blue:white,0,null,0,.05*(j-1));
    wall(2,z,2,.16,2.6);
  }
  // A gate and a person-wide sluice. Two halves operate on a common hinge.
  for(const [x,w] of [[-15.25,13.5],[-3.14,.72],[.56,3.46],[16,13.8]]){
    wall(x,-20,w,.38,1.8);
    box(x,.82,-20,w,1.64,.38,0xa59378);box(x,1.67,-20,w+.05,.19,.48,0x6a6654);
  }
  for(const x of [-8.46,-3.52,-2.8,-1.21,2.3,9.08])post(x,-20,2.14);
  for (const x of [3.7,7.98]){
    const length=x<6?2.95:2.2;
    box(x,.48,-20,length,.96,.53,0xa59378);
    box(x,.98,-20,length,.14,.59,0x80654f);
    wall(x,-20,length,.54,1.06);
  }
  for(const x of [5.04,7.02]){
    post(x,-20,1.48);
    box(x,1.32,-20,.193,.18,.18,cream);
  }
  for(const x of [-2.8,-1.2])box(x,.15,-20,.15,.28,5,0x887758);
  box(-2,.032,-20,1.51,.024,4.9,0x78a9a4);
  for(let j=0;j<5;j++)box(-2,.056,-18.2-j*.84,1.22,.038,.55,0xbda477,0);
  // Old kiln. Arched tunnel cut into a stepped earthen beehive, with two vent stacks.
  const kiln=-39.5;
  drum(0,1.8,kiln,9.4,3.6,8,0xa95234);
  for(let j=0;j<10;j++){
    drum(0,3.75+j*.32,kiln,9.4-.056*j*j,.36,8-.054*j*j,j%2?0xb95834:0x964635);
  }
  wall(0,kiln,8.85,7.85,5);
  for(const x of [-3.2,3.2]){
    drum(x,5.5,kiln-1.6,1.22,10,1.22,0x873d2f);
    drum(x,10.4,kiln-1.6,1.47,.4,1.47,0x513634);
  }
  box(0,1.2,-35.48,3.08,2.4,.12,0x493530);
  drum(0,2.34,-35.48,3.05,.12,3.05,0x493530,0,null,0,PI/2);
  for(let i=0;i<=12;i++) {
    const t=i*PI/12;box(1.74*cos(t),2.34+1.74*sin(t),-35.34,.56,.41,.45,i%3?cream:0xd8b587,0,null,t);
  }
  sign(0,4.85,-35.5,'旧窑  ·  临时接应',4);
  for(const side of [-1,1]){
    const x=side*6;
    box(x,3.65,-39.3,4.7,.16,4.2,0x6a7751);
    for(const dir of [-1,1]) {
      post(x+dir*2,-37.3,3.65);post(x+dir*2,-41.2,3.65);
      wall(x+dir*2,-39.3,.18,3.9,3.65);
    }
    box(x,1.7,-41.1,4,3.4,.17,cream);wall(x,-41.1,4,.2,3.4);
    box(x-.95,.45,-39.85,1.9,.9,.74,wood);
    box(x-.95,.94,-39.85,2,.1,.85,dark);
    box(x-.82,1.02,-39.85,.56,.08,.74,cream,.1);
    wall(x-.95,-39.85,1.9,.74,1);
    sign(x,3,-37.25,side<0?'伤员接应':'车夫登记',2.8);
    ctx.npc(x+.87,-39.83,-.45,0x7d875a);
  }
  // Keep the driver road and the drainage shortcut easy to distinguish.
  post(8.9,8.7,2.35);wall(8.9,8.7,.16,.16,2.35);
  sign(8.9,2.22,8.7,'旧窑车道  ↑',2.5);
  sign(-9.6,2.55,-9.6,'干台',1.27);post(-9.6,-9.6,2.25);
  box(-6,.045,-10,5.5,.06,3.8,0xbea47a);
  for(let i=0;i<12;i++)box(-8.53+i*.46,.082,-10,.04,.02,3.78,0x867151);
  for(const z of [-8,-28,-33])for(const x of [-10,10]) {
    post(x,z,2.8);box(x,2.8,z,.49,.12,.49,dark);box(x,2.5,z,.33,.55,.33,ember);
  }
}


// A small physical mill. Counting is tied to staying by the stopped wheel,
// never to seeing the lake, pressing a key on spawn or hearing the soundtrack.
function wash(ctx,k) {
  const {d,p,point,tell,sound}=ctx,{box,drum,group}=k;
  const rack=group(-8.51,0,8.96),rackWall=ctx.wall(-6,8.96,5,.32,2);
  const openRack=ctx.wall(-8.51,6.45,.15,5,1.91);
  for(const x of [0,5])box(x,1,0,.13,2,.17,wood,0,rack);
  box(2.5,1.85,0,5.15,.13,.14,wood,0,rack,0);
  for(const x of [.41,4.54]){
    box(x,1.34,.04,.59,1.17,.08,blue,0,rack,0,.17);
    for(const y of [.65,1.17])box(x<1?0:5,y,.09,.19,.13,.05,dark,0,rack);
  }
  box(2.5,.99,.02,4.65,.087,.11,wood,0,rack,.31);
  const roll=group(-10.78,1.22,2.34);
  for(const z of [-.26,.26]){
    drum(0,0,z,.46,.12,.46,dark,0,roll,0,PI/2);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      box(.92*sin(a),.92*cos(a),z,.81,.13,.083,wood,0,roll,-a);
      box(.48*sin(a),.48*cos(a),z,.082,.9,.079,wood,0,roll,-a);
    }
  }
  for(let j=0;j<8;j++){
    const a=j*PI/4;
    box(.82*sin(a),.82*cos(a),0,.15,.4,.58,cream,0,roll,-a);
  }
  box(-10.78,1.14,1.93,.23,2.22,.24,dark);
  drum(-10.78,.28,2.4,2.25,.46,2.25,wood);
  drum(-10.78,.52,2.4,2.07,.08,2.07,0x67adb1);
  ctx.wall(-10.78,2.31,2.15,1.88,2.33);
  const rings=[0,1,2].map(()=>{
    const m=new ctx.T.Mesh(new ctx.T.RingGeometry(.93,1,24),new ctx.T.MeshBasicMaterial({color:0xfff3be}));
    ctx.root.add(m);m.position.set(-10.9,.577,2.87);m.rotation.x=-PI/2;return m;
  });
  let listening=false,wait=0;
  const clue=()=>ctx.s.known.includes('echo');
  const back=ctx.s.entry==='laundry';
  point({id:'rack',x:-6,z:10.25,r:2.1,label:back?'顶住缺杆的晾布架':'搬开斜倒的晾布架',
    when:()=>!d.rack&&!d.carry,run(){
      d.rack=true;sound('knock');
      tell(ctx.bag?.padding?'旧布裹住了磨手的横杆。':ctx.bag?.spared&&!ctx.bag.roll?
        '最后一卷纱布留给了绒生。阿禾把床单往横杆上绕了一圈。':
        back?'缺的两根横杆，刚好够抬一个人。':'门槛磨出了两条槽，一直通向干台。');
    }});
  point({id:'wheel',x:-10,z:4,r:1.83,label:'按住拧水轮，停下听一会儿',
    when:()=>!d.carry&&!clue()&&!listening,run(){
      wait=0;listening=true;sound('water');tell('轮子停住了。看盆里的水，走开会松手。',3);
    }});
  point({id:'echo',x:-10,z:4,r:1.83,label:'记下两短一长的节奏',
    when:()=>!d.carry&&!clue()&&listening&&wait>=3,async run(){
      await ctx.commit('echo');listening=false;tell('翻车前，轮轴也这样响过。');
    }});
  return (dt)=>{
    rackWall.enabled=!d.rack;
    openRack.enabled=!!d.rack;
    rack.rotation.y=d.rack?PI/2:0;
    if(listening&&(hypot(p.x+10,p.z-4)>1.88||d.carry||clue()))listening=false;
    if(!listening)roll.rotation.z-=dt*.8;
    const last=wait;wait+=dt;
    for (let i=0;i<3;i++){
      const at=[.38,.81,2.24][i],e=wait-at;
      rings[i].visible=listening&&e>=0&&e<.91;
      rings[i].scale.setScalar(.09+clamp(e)*.42);
      if(listening&&last<at&&wait>=at){
        sound('knock');tell(['笃。','笃、笃。','笃、笃。　吱——'][i],i===2?3:1.5);
      }
    }
  };
}

// An empty return lorry sweeps the unprotected crossing at the driver's bell.
// It yields to anybody already in the lane. Nobody is pushed by a vehicle
// or can slip between the stretcher and the front carrier.
function crossing(ctx,k) {
  const {p,d}=ctx,{group,box,drum}=k;
  const car=group(-28,0,-14),mats=[0x59614b,0x687051,0x626646];
  box(0,.77,0,4.62,.33,1.84,dark,0,car);
  box(1.53,1.29,0,1.47,1.08,1.86,mats[0],0,car);
  box(1.55,1.84,0,1.28,.45,1.73,0x648287,0,car);
  box(1.51,2.11,0,1.58,.15,1.92,mats[0],0,car);
  box(1.52,1.84,0,.1,.5,1.8,dark,0,car);
  box(-.78,1.27,0,2.98,.66,1.7,mats[0],0,car);
  box(-.78,1.83,0,2.98,1.32,1.67,0x9e9671,0,car);
  const tires=[];
  for(const side of [-1,1]){
    for(const x of [-1.46,1.46]){
      drum(x,.52,side*.88,1,.24,1,0x303830,0,car,0,PI/2);
      drum(x,.52,side*1.03,.55,.08,.55,mats[1],0,car,0,PI/2);
      tires.push(box(x,.52,side*1.08,.09,.42,.05,wood,0,car));
    }
    box(2.28,1.25,side*.64,.16,.28,.27,0xffecad,0,car);
    for(let j=0;j<3;j++)box(-2+j*1.2,1.9,side*.85,.097,1.23,.049,dark,0,car);
  }
  let x=-28,stopped=false,first=true;
  // A walker waiting on the shoulder cannot give way if the approaching
  // lorry also regards the shoulder as occupied road.
  const edge=()=>d.carry?-10.03:-12.46;
  const inRoad=z=>z>-15.54&&z<edge();
  function update(dt,t) {
    const heading=Math.floor(t/19)%2===0?1:-1;
    const wanted=heading*(min(29,(t%19)*4.6-29));
    // A queued vehicle holds short of the path and resumes from the same place.
    const delta=first?wanted-x:max(-dt*4.6,min(dt*4.6,wanted-x));
    first=false;
    const near=inRoad(p.z);
    const blocked=near&&abs(x+delta-p.x)<3.35&&abs(x+delta-p.x)<abs(x-p.x);
    if(!blocked)x+=delta;
    if(near&&!stopped&&blocked){ctx.sound('bell');ctx.tell('返程车停了，看清路面再过。',2);}
    stopped=blocked;
    car.position.x=x;car.rotation.y=heading<0?PI:0;
    if(!blocked)for(const wheel of tires)wheel.rotation.z-=abs(delta)*2;
    car.visible=abs(x)<28.5;
  }
  const clear=(px,pz)=>{
    const top=edge(),width=d.carry?3.23:2.84;
    if(!inRoad(pz)||abs(px-x)>=width)return true;
    // A short stop can extend the poles into the crossing. Backing out must
    // always be possible, even after reloading while the vehicle is yielding.
    return inRoad(p.z)&&abs(p.x-x)<width&&
      (abs(px-x)>abs(p.x-x)||abs(pz-(top-15.54)/2)>abs(p.z-(top-15.54)/2));
  };
  return {update,clear};
}

function trace(ctx,k) {
  const {point,d}=ctx,{group,box,drum}=k;
  const faded=ctx.s.world.aid==='relay';
  // Under the awning the blue mark on the axle points at the old kiln.
  drum(8.5,.55,-6,2.02,.86,2.02,0xafa691);
  drum(8.5,1.04,-6,1.87,.13,1.87,0x877e69);
  drum(8.5,1.16,-6,.46,.3,.46,dark);
  ctx.wall(8.5,-6,1.96,1.97,1.15);
  for(const x of [8.2,8.66])box(x,.69,-5.01,.08,.42,.082,blue,0,null,-.35);
  if(faded)for(let i=0;i<9;i++)box(6+.46*sin(i),.06,-5-i*.46,3.3,.039,.45,0x968865,.25*cos(i));
  ctx.sign(8.46,1.75,-6,'旧磨盘',1.83);
  const paper=group(7.68,1.12,-26.57);
  box(8.82,.91,-26.12,2.21,1.82,.62,0x968369);
  box(8.82,1.84,-26.12,2.42,.12,.72,0x655946);
  ctx.wall(8.82,-26.12,2.25,.72,1.88);
  box(8.36,1.09,-25.78,.094,1.21,.047,blue,0,null,.22);
  box(8.83,1.38,-25.78,.096,.53,.046,blue,0,null,.22);
  const marker=ctx.sign(8.72,2.14,-26,'两道蓝线',1.8);
  box(0,0,0,.033,.6,.89,cream,0,paper);
  if(typeof document!=='undefined'){
    const T=ctx.T,c=document.createElement('canvas');c.width=512;c.height=344;
    const g=c.getContext('2d');
    g.fillStyle='#f3e1b8';g.fillRect(0,0,c.width,c.height);
    g.strokeStyle='#b39969';g.strokeRect(14,14,484,316);
    g.fillStyle='#416765';g.font='bold 32px Microsoft YaHei, sans-serif';
    g.fillText('旧 窑  ·  末 车    19',44,65);
    g.fillRect(22,84,468,3);g.fillStyle='#463a2b';g.font='bold 44px KaiTi,serif';
    g.fillText('我去岔口等后头那辆。',34,156,444);
    g.fillText('别把空车算进去。',34,223);g.fillText('老柏',337,292);
    const ink=new T.Mesh(new T.PlaneGeometry(.88,.59),
      new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));
    ink.rotation.y=-PI/2;ink.position.x=-.018;paper.add(ink);
  }
  point({id:'ruts',x:6,z:-6,r:2.32,label:faded?'磨盘上还有两道蓝线':'比对磨盘上的粉笔印',
    when:()=>!d.carry&&!d.ruts,run(){
      d.ruts=true;ctx.sound('paper');ctx.tell('右边那道更深。老柏跟的是重车。找水沟北面的蓝记号。',6);
    }});
  point({id:'ticket',x:6,z:-26,r:2.3,label:'翻看石墙背后的半张车票',
    when:()=>!d.carry&&!d.ticket&&!!d.ruts,async run(){
      d.ticket=true;let sounded=false;
      const hero=ctx.hero,before=hero.position.clone(),yaw=hero.rotation.y;
      marker.visible=false;hero.visible=true;
      await ctx.film({duration:9,frame(t){
        const turn=ease((t-.4)/3.5);
        hero.position.set(7.13+.05*turn,0,-24.81-1.05*turn);
        hero.rotation.y=PI;
        hero.userData.walk?.(t*5,t<4?.4:0,0,t);
        if(t<4){
          ctx.shot([6.64,1.68,-22.93],[8.31,1.2,-25.85],43);
          ctx.say('迎雨这一面，右边那道快被冲干净了。');
        } else {
          if(!sounded){sounded=true;ctx.sound('paper');}
          const u=ease((t-4)/2);
          paper.position.x=7.68-u*.4;paper.rotation.z=.09*u;
          hero.userData.reach?.(-1,-.5+u*.4,1.01,.33);
          ctx.shot([5.86,1.27,-27.24],[7.4,1.09,-26.57],38);
          ctx.say('老柏写道，“我去岔口等后头那辆。别把空车算进去。”');
        }
      },finish(){
        marker.visible=true;hero.position.copy(before);hero.rotation.y=yaw;hero.userData.walk?.(0,0);
        paper.rotation.z=0;paper.position.x=7.68;
      }});
      ctx.tell('只找到了纸条。去旧窑车夫登记处，把老柏的话带过去。',6);
    }});
  point({id:'trace',x:6,z:-36,r:2.1,label:'在车夫簿上留下老柏的口信',
    when:()=>!!d.ticket&&!d.carry,confirm:'把老柏的留言转交给接应站？这里没有小槐的签收条，之后由别人接手。',
    run:()=>ctx.commit('trace')});
}


function evacuation(ctx,k) {
  const {p,d,hero,point,sound,tell}=ctx,{box,rock,group}=k;
  const late=()=>ctx.s.world.aid==='relay'&&!d.started;
  const resting=()=>late()||!!d.rest;
  const bed=group(-6,.26,4.5),nurse=ctx.npc(-6,1.83,0,0x7f9570);
  const patient=ctx.npc(0,0,0,0xa5aa72);
  patient.name='xiaohuai';nurse.name='ahe';bed.name='stretcher';
  for(const child of patient.children)if(child.geometry?.type==='CircleGeometry')child.visible=false;
  patient.scale.setScalar(.82);patient.rotation.set(-PI/2,0,0);patient.position.set(0,.21,-.53);bed.add(patient);
  for(const side of [-1,1]) {
    box(side*.4,0,-1.26,.068,.077,3.12,wood,0,bed);
    for(const z of [-.08,-2.49])box(side*.4,0,z,.081,.09,.26,cream,0,bed);
    for(const z of [-.43,-2.09])box(side*.4,-.11,z,.081,.22,.08,dark,0,bed);
  }
  box(0,-.03,-1.26,.806,.074,1.81,cream,0,bed);
  box(0,.07,-1.68,.6,.12,.42,white,0,bed);
  const blanket=rock(0,.19,-1.08,.95,.46,1.11,0x607d81,0,bed);
  box(0,.39,-1.11,.65,.07,.09,0x96b1ac,0,bed);
  const knot=rock(-.23,0,-.26,.13,.143,.13,cream,0,bed);
  const gate=group(-8.5,0,-20),bar=ctx.wall(-6,-20,5,.28,1.58);
  const openGate=ctx.wall(-8.5,-22.5,.32,5,1.55);
  for(const y of [.37,1.35])box(2.5,y,0,4.96,.18,.17,wood,0,gate);
  for(const x of [.18,1.55,3.25,4.8])box(x,.89,0,.18,1.28,.16,dark,0,gate);
  box(2.48,.85,.05,4.74,.12,.22,wood,0,gate,-.2);
  box(4.85,1.15,.13,.75,.14,.15,ember,0,gate);
  ctx.sign(-2,2.52,-20,'侧门闩',1.65);
  const note=ctx.sign(-6,1.65,3,'北行 · 干台换手',2.36);
  const stretcherWall=ctx.wall(-6,3.18,1.07,2.42,.73);
  let walkPhase=0,lastX=p.x,lastZ=p.z;
  function hold(actor,y,loose=0) {
    const reach=actor.userData.reach;
    if(!reach)return;
    reach(1,.4,y+loose*.12,-loose*.16);reach(-1,-.4,y,0);
  }
  function arrange(x,z,h,amount=0,t=0,dip=0) {
    bed.position.set(x,h,z);bed.rotation.x=dip;
    nurse.position.set(x,0,z-2.53);
    nurse.rotation.y=d.carry?PI:0;
    nurse.userData.walk(walkPhase,amount,d.carry?0:1,t);
    if(d.carry)hold(nurse,h+2.53*sin(dip));
    if(!d.carry)nurse.position.x+=.63;
    note.visible=resting()&&!d.carry;
    blanket.scale.y=.455+.014*sin(2*t);
    patient.userData.walk(0,0,0,t);
  }
  async function take(){
    d.started=true;d.carry=true;d.rest=false;
    const footX=p.x,footZ=p.z;
    hero.visible=true;hero.rotation.y=PI;
    arrange(footX,footZ,.315);
    await ctx.film({duration:9,frame(t){
      const catchup=ease((t-.22)/1.96),slip=ease((t-2.18)/.65)*(1-ease((t-4.52)/1.02));
      const rise=ease((t-5.1)/2.03),h=.315+.405*rise-.075*slip;
      const dip=(.72-h)/2.53;
      arrange(footX,footZ,h,0,t,dip);
      const glance=ease((t-2.5)/1.2)*(1-ease((t-5.08)/1.25));
      if(nurse.userData.head)nurse.userData.head.rotation.y-=glance*1.19;
      knot.position.x=-.23-.17*ease((t-4.25)/1.55);
      hero.userData.walk?.(0,0,1-rise,t);
      hold(hero,h+.16*(1-catchup),slip);
      // Keep the camera on the aisle side of the litter. The player's
      // approach may put the western reverse angle inside the opened rack.
      if(t<3){
        ctx.shot([footX+1.5,1.41,footZ+.95],[footX+.16,.62,footZ-.58],41);
        ctx.say('左手一滑，横杆沉了下去。');
      } else if(t<6) {
        ctx.shot([footX+2.4,1.64,footZ-.66],[footX,1.02,footZ-2.35],38);
        ctx.say('阿禾  “你说一声，我才放。”');
      } else {
        ctx.shot([footX+2.31,1.36,footZ-.14],[footX,.97,footZ-1.31],54);
        ctx.say('阿穗把绳结推到一旁。“接住了。”');
      }
    },finish(){knot.position.x=-.4;arrange(footX,footZ,.72);hero.userData.walk?.(0,0);hold(hero,.72);}});
    tell('往北抬。遇到返程车，先在干台放下担架。',5);
  }
  point({id:'lift',x:-6,z:4.5,r:1.85,
    when:()=>!!d.rack&&!d.started&&!late(),label:'接过阿禾手里的横杆',
    run:take});
  point({id:'rest',x:-6,z:-10,r:2.4,label:()=>d.gate?'在干台暂放担架':'在干台放下小槐，腾手开门',
    when:()=>!!d.carry,run(){
      d.rest=true;d.carry=false;sound('step');
      tell(d.gate?'阿禾在这等你。再接起担架就能去旧窑。':'阿禾留在干台。沿右手水沟去掀门闩，留意横穿的车。',6);
    }});
  point({id:'relay',x:-6,z:-10,r:2.25,label:()=>d.started?'回来接起担架':'在换手点接替抬担架',
    when:()=>!d.carry&&resting(),async run(){
      if(!d.started)return take();
      d.rest=false;d.carry=true;tell(d.gate?'阿禾  “这边能过去了。”':'门还没开。需要在干台腾出双手。');
    }});
  point({id:'latch',x:-2,z:-18.5,r:2.16,label:'抬起木闩，推开侧门',
    when:()=>!d.gate&&!d.carry,run(){
      d.gate=true;bar.enabled=false;sound('knock');tell('门开了。回干台接小槐，或者去东边找车印。');
    }});
  point({id:'carry',x:-6,z:-36,r:2.02,label:'把小槐交给旧窑救护组',
    when:()=>!!d.carry&&!!d.gate,confirm:()=>d.ticket?'先替小槐登记？车票留在你手里，老柏的口信还没人接。':'确认交接小槐？等你腾出手，车印就会被盖掉。老柏的下落要等下一班人去查。',
    run:()=>ctx.commit('carry')});
  return (dt,t)=>{
    gate.rotation.y=d.gate?PI/2:0;
    bar.enabled=!d.gate;
    openGate.enabled=!!d.gate;
    stretcherWall.z=(resting()?-10:4.5)-1.64;
    // If the player put it down slightly off the stand's centre, allow
    // them to step away before activating the stationary obstacle.
    stretcherWall.enabled=!d.carry&&(abs(p.x+6)>.85||abs(p.z-stretcherWall.z)>1.54);
    const amount=dt?clamp(hypot(lastX-p.x,lastZ-p.z)/dt/1.6):0;
    walkPhase+=dt*amount*6.1;
    if(d.carry) {
      arrange(p.x,p.z,.72,amount,t);
      hold(hero,.72);
    } else arrange(-6,resting()?-10:4.5,resting()?.32:.3,0,t);
    lastX=p.x;lastZ=p.z;
  };
}

export function buildC2(ctx) {
  const k=kit(ctx),{p,d}=ctx;
  const postal=ctx.s.entry==='postal',hasReceipt=ctx.s.known.includes('receipt');
  buildVillage(ctx,k);
  const mill=wash(ctx,k),van=crossing(ctx,k),team=evacuation(ctx,k);
  trace(ctx,k);
  k.bake();
  const carrying=()=>!!d.carry;
  const ready=()=>d.rest||(!d.started&&ctx.s.world.aid==='relay');
  function objective() {
    if(d.carry) {
      if(!d.gate)return p.z>-7.6?'向北抬到干台，先放下担架':'门闩在水沟边，先回干台放下小槐';
      return '走宽门，送到旧窑左侧的伤员接应棚';
    }
    if(d.ticket)return '老柏留了话。向北去旧窑右侧的车夫登记处';
    if(ready()&&p.x<0)return d.gate?'回到干台接起担架，或改走东边的车道':'看好返程车，去干台东北的水沟边掀门闩';
    if(d.ruts)return '循右边的深车辙向北，找石墙上的两道蓝线';
    if(ready()) {
      if(!d.gate)return '先到干台东北的水沟开门，或去东边查车辙';
      return '回干台接抬，或去东边查老柏的车辙';
    }
    if(!d.rack&&postal)return (hasReceipt?'三行名字已经核收。':'只报了自己的名字。')+'沿车辙找磨盘，或向左进洗衣房';
    if(!d.rack)return '扶起蓝布下的晾衣架，或走右手车道追老柏';
    return '接过担架，或沿东边的车辙找老柏';
  }
  function guide() {
    let id;
    if(d.carry)id=d.gate?'carry':'rest';
    else if(d.ticket)id='trace';
    else if(ready()&&p.x<0)id=d.gate?'relay':'latch';
    else if(d.ruts)id='ticket';
    else if(p.x>0)id='ruts';
    else id=d.rack?'lift':'rack';
    const target=landmarks[id];
    ctx.mark?.(...target);
  }
  const landmarks={
    carry:[-6,-36,'伤员接应'],rest:[-6,-10,'干台'],relay:[-6,-10,'接回担架'],
    trace:[6,-36,'车夫登记'],latch:[-2,-18.5,'侧门闩'],ticket:[6,-26,'蓝记号'],
    ruts:[6,-6,'旧磨盘'],lift:[-6,4.5,'接替抬运'],rack:[-6,10.25,'晾布架']
  };
  function canMove(x,z) {
    if(!van.clear(x,z))return false;
    if(!d.carry)return true;
    // The two hands need room to clear both ends of a long pole. Use the
    // real walls, including the opened gate. No invisible centre-line rail.
    if(z< -40.06)return false;
    if(ctx.walls?.some(a=>a.enabled&&a.height>.5&&abs(x-a.x)<a.w*.5+.55&&
      z+ .32>a.z-a.depth*.5&&z-2.9<a.z+a.depth*.5))return false;
    if(z<-16.66&&z>-20.55&&(!d.gate||abs(x+6)>1.76))return false;
    return true;
  }
  return {spawn:[postal?6:-6,16,0],bounds:[-22,22,-43,20],objective,canMove,carrying,
    update(dt,t){mill(dt);van.update(dt,t);team(dt,t);guide();},
    validate(){
      return Object.keys(d).every(a=>['rack','started','carry','rest','gate','ruts','ticket'].includes(a)&&typeof d[a]==='boolean')
        &&(!d.ticket||!!d.ruts)&&(!d.rest||!d.carry)&&(!d.carry||!!d.started)
        &&(!d.started||!!d.rest||!!d.carry)
        &&(!d.started||!!d.rack||ctx.s.world.aid==='relay');
    }};
}
