// 白石教堂。主路在正门前分叉，两座有蓝布的窄门通往同一间接收站。
// Place small static shapes directly into one indexed buffer. Animated props and
// readable handwriting stay separate so a cut can be cancelled at any frame.
function masonry(T,root) {
  const pos=[],norm=[],rgb=[],idx=[];
  const shapes={block:new T.BoxGeometry(),stone:new T.IcosahedronGeometry(1,0),
    shaft:new T.CylinderGeometry(1,1,1,12),spire:new T.ConeGeometry(1,1,8),
    window:new T.CylinderGeometry(1,1,1,28),rim:new T.TorusGeometry(1,.08,5,28)};
  const mat=new T.Matrix4(),rot=new T.Euler(),normal=new T.Matrix3();
  const scale=new T.Vector3(),point=new T.Vector3(),q=new T.Quaternion(),paint=new T.Color();
  function add(name,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
    const g=shapes[name],offset=pos.length/3,{position,normal:normals}=g.attributes;
    mat.compose(point.set(x,y,z),q.setFromEuler(rot.set(rx,ry,rz)),scale.set(w,h,d));
    normal.getNormalMatrix(mat);
    paint.setHex(color);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(mat);
      pos.push(point.x,point.y,point.z);
      point.fromBufferAttribute(normals,i).applyMatrix3(normal).normalize();
      norm.push(point.x,point.y,point.z);
      rgb.push(paint.r,paint.g,paint.b);
      if(!g.index)idx.push(offset+i);
    }
    if(g.index)for(const n of g.index.array)idx.push(n+offset);
  }
  function bake(floor=false){
    const g=new T.BufferGeometry();
    for(const [key,data] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    g.setIndex(idx);
    const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));
    mesh.name=floor?'白石 · 道路':'白石 · 旧接收站';mesh.receiveShadow=true;mesh.castShadow=!floor;
    root.add(mesh);
    if(!floor)for(const shape of Object.values(shapes))shape.dispose();
    pos.length=norm.length=rgb.length=idx.length=0;
  }
  return {add,bake};
}
const {PI,sin,cos}=Math;
const blend=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};

export function buildC1(ctx){
  const {T,root,d,p}=ctx;
  const {add,bake}=masonry(T,root);
  const box=(x,y,z,w,h,depth,col,rz=0,rx=0,ry=0)=>add('block',x,y,z,w,h,depth,col,rx,ry,rz);
  const wall=(...a)=>ctx.wall(...a);
  const chalk=0xffeac3,stone=0xddc6a7,oak=0x794e34,beam=0x4d392e,cream=0xfff6d7,
    amber=0xe7af59,blue=0x397e9b,glass=0x529bab,dark=0x254957,clay=0xb95a3c,moss=0x638053;
  const group=(x,y,z,parent=root)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const part=(parent,x,y,z,w,h,depth,color)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,depth),new T.MeshLambertMaterial({color}));
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  function art(parent,x,y,z,w,h,paint,rx=0,ry=0){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');
    canvas.width=896;canvas.height=Math.round(canvas.width*h/w);
    const g=canvas.getContext('2d');g.scale(896,896);paint(g,h/w);
    const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
    m.position.set(x,y,z);m.rotation.set(rx,ry,0);parent.add(m);
  }
  function sign(x,y,z,w,text,bg='#275665',ry=0){
    const h=w*.222;
    box(x,y,z,w+.08,h+.08,.09,beam,0,0,ry);
    art(root,x+.051*sin(ry),y,z+.051*cos(ry),w,h,(g,hh)=>{
      g.fillStyle=bg;g.fillRect(0,0,1,hh);g.strokeStyle=g.fillStyle='#fff1bf';
      g.lineWidth=.004;g.strokeRect(.016,.016,.968,hh-.032);
      g.font='bold 108px "Microsoft YaHei",sans-serif';g.textBaseline='middle';g.textAlign='center';
      g.scale(.001,.001);g.fillText(text,500,116,905);
    },0,ry);
  }
  function post(x,z,left,right){
    box(x,1.2,z,.14,2.4,.14,oak);wall(x,z,.21,.21,2.4);
    sign(x-.25,2.1,z+.13,2.1,left);
    sign(x+.25,1.51,z+.13,2.1,right,'#913f2b');
  }
  function table(x,z,w,depth){
    box(x,1,z,w,.1,depth,oak);box(x,.89,z,w-.12,.15,depth-.12,beam);
    for(const sx of [-1,1])for(const sz of [-1,1])box(x+sx*(w*.5-.12),.42,z+sz*(depth*.5-.12),.12,.85,.12,oak);
    wall(x,z,w,depth,1.05);
  }
  function planks(x,z,w,depth){
    for(let i=0;i<4;i++)box(x,.045,z+(i-1.5)*depth/4,w,.05,depth/4-.012,i%2?0xcda976:0xe0ba83);
  }
  function road(x,z,w,depth,y=0){
    box(x,.01+y,z,w,.022,depth,0xb99059);
    for(let i=1;i<depth*1.4;i++){
      const a=(i%2?-1:1)*(w/2-.12+.25*sin(i*5.52));
      box(x+a,.023+y,z-depth/2+i/1.4,.72,.01,.82,i%3?0xb38e51:0xcaac70,0,0,i*.78);
    }
  }
  // Keep the approach sufficiently wide for a crouched player to read the two
  // directions before deciding. The flags are visible even without a marker.
  road(0,18.4,5.3,16);road(-10,-1,4.8,45,.004);road(12,7.1,4.8,31,.006);
  box(1,.028,19,26,.024,6.3,0xc6a570);
  box(.7,.022,-5,22.4,.027,3.34,0xbb9557);
  box(0,.024,11.69,19,.031,3.1,0xbf9b62);
  box(-10,.024,-16,7,.035,5.7,0xb99154);
  for(let i=0;i<21;i++)for(const x of [-10,12])for(const side of [-1,1]){
    const z=15-i*1.51;if(x>0&&z< -8)continue;
    box(x+side*.79+.04*sin(i),.043,z,.092,.006,1.44,0xc29b61,0,0,.04*cos(i));
  }
  for(let i=0;i<58;i++){
    const x=-11.6+25*((i*31)%59)/59,z=16.42+5.37*((i*13)%37)/37;
    add('stone',x,.042,z,.078+.15*sin(i)**2,.013,.043+.09*sin(i*1.7)**2,i%4?0xb49561:0xd5b77a,0,i,0);
  }
  bake(true);
  post(-3.12,15.26,'← 后巷 · 抄近路','邮亭 · 报信 →');
  post(3.05,15.3,'← 后院 · 接收站','旧邮路 →');
  // The chapel envelope and buttresses. Doors at z=-5 stay uncovered at
  // breathing height; neither the lintels nor the rafters block the floor.
  function block(x,z,w,depth,h,col=chalk){
    box(x,h*.5,z,w,h,depth,col);
    wall(x,z,w,depth,h);
  }
  block(0,9.5,13.5,.42,6.3);block(0,-9.5,13.5,.42,6.3);
  box(0,.048,0,13,.03,18.9,0xcab69a);
  for(let i=0;i<18;i++)box(0,.061,i-8.5,12.95,.02,.983,i%2?0xe2caa0:0xe9d1a5);
  box(0,.078,1.2,2.5,.01,14.7,0xa55138);
  for(const side of [-1,1]){
    const x=side*6.5;
    block(x,-8.22,.42,2.58,6.32);block(x,3.2,.42,12.65,6.32);
    box(x,4.75,-5,.45,3.1,3.82,stone);
    for(const z of [-6.87,-3.14])block(x,z,.64,.24,3.34,oak);
    box(side*6.78,3.13,-5,.74,.21,4.13,beam);
    // Side door tacked flat to the wall.
    box(side*6.75,1.46,-1.57,.09,2.89,2.76,blue);
    for(const y of [.42,2.3])box(side*6.8,y,-1.57,.035,.16,2.74,dark);
    for(const z of [-8.92,-2.72,2.95,8.84]){
      block(side*6.68,z,1.02,.73,5.52,stone);
      box(side*6.68,5.54,z,1.10,.26,.83,clay);
      box(side*6.6,5.92,z,1.0,.32,.38,oak);
      box(0,5.75,z,13.1,.28,.24,oak);
    }
    for(const z of [-.08,5.86]){
      for(const x0 of [side*6.273,side*6.74]){
        box(x0,3.26,z,.048,2.55,2.15,dark);
        add('window',x0,4.53,z,1.073,.054,1.073,dark,0,0,PI/2);
        for(let i=-1;i<=1;i++){
          box(x0,3.21,z+i*.655,.069,2.29,.56,i===0?0xe7c773:glass);
          box(x0,4.45,z+i*.655,.071,.08,.57,amber);
        }
        box(x0,1.93,z,.51,.16,2.37,stone);
      }
    }
    box(side*3.46,7.86,0,8.28,.32,20.42,clay,-side*.485);
    for(let n=0;n<9;n++)box(side*(.25+n*.865),9.68-n*.456,0,.13,.15,20.5,0x8d4530,-side*.485);
    for(const z of [9.61,-9.61]) {
      for(let i=0;i<12;i++)box(side*(3.21-i*.272),6.41+i*.28,z,6.48-i*.544,.29,.27,chalk);
      box(side*3.46,7.74,z+.49,8.3,.26,.38,beam,-side*.485);
    }
    box(side*6.55,6.1,0,.36,.37,20.24,beam);
    box(side*1.09,.087,1.2,.043,.012,14.65,amber);
  }
  // Front tower, weathered slate spire, bell and stained rose.
  for(const side of [-1,1]){
    const x=side*4.68;
    block(x,9.77,.68,.5,6.1,stone);
    box(x,6.18,9.77,.84,.21,.73,clay);
    box(x-side*1.22,2.89,9.725,1.18,2.44,.07,dark);
    for(const i of [-1,1])box(x-side*1.22+i*.229,2.9,9.77,.379,2.23,.04,glass);
    box(x-side*1.22,2.5,9.813,1.31,.084,.049,amber);
    box(x-side*1.22,1.55,9.79,1.45,.23,.39,stone);
    for(let i=0;i<4;i++)box(side*5.87,.38+i*.88,9.745,1.2,.33,.095,stone);
  }
  box(0,7.53,7.55,4.12,7.24,4.21,chalk);
  box(0,10.32,7.55,4.58,.38,4.66,stone);
  for(const x of [-1.67,1.67])for(const z of [5.82,9.24])box(x,12.25,z,.73,2.8,.73,chalk);
  box(0,13.72,7.55,4.8,.38,4.82,beam);
  add('spire',0,17,7.55,3.02,6.57,3.02,dark,0,PI/8);
  add('shaft',0,20.45,7.55,.15,2.41,.15,amber);
  box(0,20.86,7.55,1.58,.19,.16,amber);
  const bell=group(0,13.46,7.53);
  const bronze=new T.MeshLambertMaterial({color:0xd5a158});
  const shell=new T.Mesh(new T.CylinderGeometry(.43,.78,1.43,14),bronze);
  shell.position.y=-.86;bell.add(shell);
  const lip=new T.Mesh(new T.CylinderGeometry(.84,.95,.24,14),bronze);
  lip.position.y=-1.58;bell.add(lip);
  part(bell,0,-1.9,0,.26,.36,.26,beam);
  add('window',0,6.22,9.75,1.53,.16,1.53,dark,PI*.5);
  add('rim',0,6.22,9.84,1.55,1.55,1.55,cream);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    add('window',.87*cos(a),6.22+.87*sin(a),9.84,.31,.08,.31,i%2?0xe79a47:0x76c3bf,PI*.5);
    add('rim',.87*cos(a),6.22+.87*sin(a),9.89,.345,.345,.35,cream);
  }
  add('window',0,6.22,9.86,.45,.16,.45,amber,PI*.5);
  box(0,1.64,9.8,3.1,3.28,.18,stone);
  add('window',0,3.15,9.8,1.55,.17,1.55,stone,PI*.5);
  add('window',0,3,9.86,1.31,.2,1.31,oak,PI*.5);
  for(let i=-4;i<4;i++)box(i*.33+.165,1.55,9.95,.321,3.1,.119,i%2?0x684835:oak);
  box(0,1.44,10.05,3.03,.28,.14,beam,.18);
  box(0,1.75,10.16,3.04,.21,.11,beam,-.18);
  ctx.wall(0,9.96,3.1,.52,3.28);
  sign(0,2.64,10.08,2.07,'撤站 · 请走侧门','#7c4733');
  // Back wall triptych, empty bed frames and ambulance blankets.
  box(0,3.53,-9.245,4.65,4.25,.16,blue);
  for(let i=-3;i<=3;i++)box(i*.62,3.48,-9.115,.49,3.92,.14,i===0?0xe1ae4e:glass);
  box(0,3.51,-8.986,.23,3.02,.1,cream);box(0,4.05,-8.987,1.79,.23,.11,cream);
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*4.42,z=-1.52+i*2.69;
    wall(x,z,2.82,1.33,.95);
    for(const k of [-1,1]){
      for(const j of [-1,1])box(x+k*1.29,.49,z+j*.61,.094,.98,.094,beam);
      box(x+k*1.29,.86,z,.093,.095,1.32,beam);
      box(x,.54,z+k*.6,2.71,.118,.11,oak);
    }
    for(let n=-3;n<=3;n++)box(x+n*.365,.53,z,.24,.08,1.15,oak);
    if(i===0&&side<0)continue;
    box(x,.62,z,2.44,.135,1.11,cream);
    box(x+side*.87,.737,z,.64,.113,.97,0xdaced2);
    if(i%2!==0)box(x-side*.61,.755,z,1.11,.165,1.12,moss);
  }
  // A courier's discarded pencil and three forms. A page slides away in 1B.
  table(0,-6.78,3.8,1.48);
  for(let i=0;i<4;i++)box(-1.28,1.06+i*.028,-6.71,.65,.027,.86,i%2?0xd5b37d:0xceb17d,0,0,.15-i*.047);
  box(1.34,1.134,-6.92,.43,.162,.56,blue);
  sign(0,1.26,-7.43,1.63,'接 收 联','#315c54');

  // Green shutters, a dormer and a blue thread lead from the laundry alcove
  // through the broken wall. The red post road stays on the opposite side.
  function cottage(x,z,w,h,depth,roof){
    block(x,z,w,depth,h,stone);
    for(const side of [-1,1]){
      box(x+w*.256*side,h+w*.14,z,w*.675,.23,depth+.9,roof,-side*.51);
      box(x+w*.455*side,h*.5,z+depth*.5,.19,h,.16,beam);
      box(x+w*.20*side,h*.56,z+depth*.5,1.42,1.45,.18,dark);
      for(const k of [-1,1])box(x+w*.2*side+k*.864,h*.56,z+depth*.5,.38,1.47,.2,moss);
      for(const yy of [.23,.69])box(x+w*.503*side,h*.55,z+depth*(yy-.42),.095,1.64,1.08,dark);
    }
    for(let i=0;i<7;i++)box(x,h+.13+i*w*.039,z,w*(1-i/7),w*.04,depth-.08,stone);
    box(x-w*.32,h+1.6,z,.61,3.32,.62,clay);
    box(x-w*.32,h+3.32,z,.76,.19,.79,beam);
    box(x,h-.16,z+depth*.49,w,.19,.42,beam);
  }
  cottage(-16,6,6.4,4.15,7.8,0x47716e);
  cottage(-15.9,-14.4,6.7,3.9,8.78,clay);
  cottage(17.25,2.1,5.6,4.81,8.1,clay);
  cottage(5,-21.9,6.9,4.21,5.3,clay);
  cottage(-20.5,18.6,8.6,5.31,6.7,dark);
  cottage(24,-15.1,7.3,5.5,8.6,clay);
  cottage(23,18.7,9.5,4.4,9.91,clay);
  // Folding shelf at the west eaves. A steady hand can match the two creases.
  table(-12.08,8.97,1.25,2.41);
  box(-11.95,2.89,6.3,2.38,.16,6.66,dark,-.14);
  box(-10.92,2.66,6.3,.16,.22,6.66,oak);
  for(const z of [3,9.51])block(-11.24,z,.13,.13,2.72,oak);
  sign(-11.97,2.28,9.56,1.74,'纸 铺','#315c54');
  box(-12.13,1.088,8.17,.81,.067,.28,amber);
  // Postal counter. The receiving clerk changes at dusk.
  box(12,2.99,-10.93,6.91,.28,4.41,clay,0,.16);
  box(12,3.31,-10.88,6.87,.21,4.2,0xca714a,0,.16);
  for(const x of [9.18,14.82])for(const z of [-12.55,-9.21])block(x,z,.23,.23,3.16,oak);
  for(let i=0;i<16;i++)box(8.8+i*.426,2.48,-8.77,.413,.36,.11,i%2?cream:0xd87240);
  block(12,-12.55,5.56,.19,2.94,oak);
  wall(12,-10.87,5.9,3.46,1.03);
  box(12,.445,-9.64,5.75,.89,.73,stone);
  box(12,.956,-9.61,5.9,.15,.94,beam);
  box(12,.109,-11.24,5.7,.218,2.48,oak);
  sign(12,2.85,-8.62,2.59,'北 村  邮 亭','#913d31');
  for(let row=0;row<3;row++)for(let i=0;i<7;i++){
    const x=9.8+i*.727,y=1.25+row*.45;
    box(x,y,-12.29,.66,.385,.22,beam);
    if((row+1)*i%3)box(x,y-.098,-12.08,.48,.112,.37,cream);
  }
  block(15.9,-9.31,.12,.12,6.3,beam);
  const flag=group(15.9,5.57,-9.31);
  part(flag,1,.0,0,2,1.19,.054,0xba472b);
  part(flag,1,0,.04,1.08,.58,.021,cream);
  for(const k of [-1,1])part(flag,1+k*.24,.075,.06,.63,.035,.017,clay).rotation.z=k*.52;
  // The staffed NPC stands behind a counter. Reserve space for their feet.
  const clerk=ctx.npc(12.06,-10.34,0,0x5b6551);
  clerk.position.y=.218;
  const lin=ctx.npc(2.39,-7.12,-1.22,0x556778);
  const early=()=>ctx.s.world.tick<15300;
  lin.visible=early();
  const linWall=wall(2.39,-7.12,.73,.73,1.46);
  linWall.enabled=lin.visible;
  const receipt=part(root,11.26,1.048,-9.57,.74,.028,.46,cream);
  receipt.rotation.y=.08;
  const seal=group(.09,.016,-.093,receipt);
  art(seal,0,0,0,.226,.17,(g,h)=>{
    g.fillStyle='#fff9d8';g.fillRect(0,0,1,h);g.scale(.001,.001);
    g.strokeStyle=g.fillStyle='#b54f38';g.lineWidth=38;g.strokeRect(31,46,938,652);
    g.font='bold 368px serif';g.fillText('核收',121,489);
  },-PI/2);
  seal.visible=false;
  const stamp=group(11.7,1.044,-9.99);
  part(stamp,0,.037,0,.25,.074,.22,clay);
  part(stamp,0,.121,0,.108,.128,.11,beam);
  part(stamp,0,.213,0,.19,.064,.16,oak);
  // West gate and washing lines, with torn cloth flapping at each turn.
  for(const x of [-12.23,-7.77])block(x,-18.99,.37,.42,3.36,oak);
  box(-10,3.22,-18.99,4.9,.29,.45,beam);
  box(-10,3.57,-18.99,5.4,.21,1.62,dark);
  sign(-10,2.93,-18.68,2.32,'后 巷 · 北 村');
  for(const [x,label] of [[-11.99,'名册 · 进侧门 →'],[13.76,'← 侧门 · 名册']]){
    sign(x,1.91,-6.82,2.41,label,'#385959');
    block(x,-6.98,.135,.135,2.22,oak);
    sign(x,1.28,-6.82,1.63,x<0?'↑ 后巷':'↑ 邮亭',x<0?'#285776':'#923e28');
  }
  const tags=[];
  for(const [x,y,z] of [[-7.39,2.23,8.55],[-7.39,2.44,-2.92],[-7.58,2.7,-10.89],[-8.08,2.92,-18.65]]){
    if(z===8.55||z===-10.89)block(x,z,.1,.1,y,oak);
    const g=group(x,y,z);
    part(g,-.25,-.46,0,.55,.98,.042,blue);
    part(g,-.235,-.27,.026,.37,.093,.021,cream);
    part(g,-.235,-.27,.026,.093,.39,.021,cream);
    part(g,-.13,-1.063,0,.2,.28,.041,blue).rotation.z=-.2;
    tags.push(g);
  }
  box(-10,2.68,-14.22,5.5,.044,.042,oak);
  block(-7.36,-14.22,.12,.12,2.75,beam);
  for(const x of [-11.9,-8.16])box(x,2.17,-14.23,1.08,1.03,.067,cream);
  for(const z of [-10.5,-12.01,-16.65])planks(-10,z,3.89,1.45);
  // Low boundary stonework and a garden on the front approach.
  function fence(x,z,w,depth){
    block(x,z,w,depth,1.13,stone);
    box(x,1.16,z,w+.09,.18,depth+.09,0x92846a);
    const amount=Math.round(Math.max(w,depth)/3);
    for(let j=0;j<=amount;j++){
      const f=j/amount-.5;
      box(x+(w>depth?w:0)*f,.66,z+(w>depth?0:depth)*f,.69,1.33,.72,0xd2ba92);
      box(x+(w>depth?w:0)*f,1.39,z+(w>depth?0:depth)*f,.77,.17,.78,0x938267);
    }
  }
  fence(-14.04,12.54,5.46,.47);fence(16.5,11.65,5.24,.5);
  fence(-16.58,15.4,.42,6);fence(18.8,14.95,.47,6.3);
  fence(-17.2,-2.28,.47,18);fence(18.81,-4,.47,20);
  fence(-3,-19.12,9,.44);fence(14.2,-19.12,12.1,.44);
  fence(-14.46,-19.12,4.25,.45);fence(1.2,25.88,35.92,.51);
  fence(-16.82,24.51,.46,3.58);fence(18.84,24.1,.47,3.38);
  fence(18.83,-16.36,.46,5.87);fence(18.84,9.08,.47,5.66);
  fence(-16.81,11.42,.46,2.94);
  for(const x of [-11.11,-8.89]){
    block(x,-18.99,2.17,.19,.96,oak);
    for(const y of [.11,.87])box(x,y,-18.84,2.16,.106,.08,beam);
    box(x,.48,-18.823,2.14,.095,.09,amber,x<-10?.34:-.34);
  }
  // Mail boxes also mark the long route when the player approaches from
  // behind the nave. The crumpled slip in the cot belongs to a different unit.
  for(const [x,z] of [[9.61,13.26],[9.61,.34],[15.01,-6.48]]){
    block(x,z,.14,.19,1.49,beam);
    box(x,1.5,z,.66,.78,.56,0xb64232);
    box(x,1.91,z,.77,.11,.66,clay);
    box(x,1.65,z+.29,.43,.078,.041,beam);
    box(x,1.4,z+.31,.39,.22,.026,cream);
  }
  const tag=part(root,-4.31,.618,-1.47,.48,.011,.27,cream);tag.rotation.y=.51;
  tag.visible=!d.cot;
  for(const [x,z,k] of [[-14.28,-4.61,1.1],[-13.92,-.6,.8],[8.48,18.43,.79],
    [-14.12,16.17,.97],[-6.12,13.72,.91],[15.7,13.94,.95],[16.1,9.31,.82],
    [14.33,20.64,.83],[7.04,-14.73,.93],[-4.45,-15.62,1.17],[4.35,-16.22,1.1],
    [-14.85,24.19,.86],[-6,24.51,.83],[16.72,-15.6,1.05]])ctx.tree(x,z,k);
  for(let i=0;i<105;i++){
    const q=i*5.704;
    let x=sin(q)*1.25,z=cos(q)*1.04;
    const [a,b]=[[-5.46,14.3],[5.55,13.68],[-14.35,14.3],[15.21,13.8],[-14.2,-6],[4.65,-15.48],[8.39,4.6]][i%7];
    x+=a;z+=b;
    add('stone',x,.19,z,.48,.27+.047*sin(i),.45,i%2?0x7d9347:0x809c63,0,q,.15);
    if(i%2)add('stone',x,.45,z,.10,.1,.12,i%3?amber:0xe16439,q,q,q);
  }
  bake();

  // Printed strokes are generated here (as a texture, never as a screen UI).
  // Camera, hands, paper and pen are all in the same space as the furniture.
  const board=group(0,1.057,-6.73);
  part(board,0,0,0,1.69,.026,1.036,0xa98961);
  art(board,0,.017,0,1.61,.99,(g,h)=>{
    g.fillStyle='#f8e7bd';g.fillRect(0,0,1,h);
    g.scale(.001,.001);g.fillStyle='#403b2e';g.font='bold 50px serif';
    g.fillText('双溪河 • 伤员接收联',38,75);
    g.font='38px serif';g.fillText('末车',550,72);g.fillText('本人签收',740,72);
    g.strokeStyle='#8b7257';g.lineWidth=3;g.beginPath();
    for(let n=0;n<5;n++){g.moveTo(30,109+n*116);g.lineTo(970,109+n*116);}
    for(let x of [30,730,970]){g.moveTo(x,109);g.lineTo(x,573);}g.stroke();
    g.font='bold 56px serif';
    for(const [i,line] of ['17   阿穗','18   小槐','19   老柏'].entries()){
      const y=302+116*i;
      g.fillText(line,60,y);
      g.fillRect(49,y-22,304,4);
    }
    g.translate(422,207);g.rotate(-.115);g.lineWidth=7;g.strokeStyle=g.fillStyle='#a34230';
    g.strokeRect(-12,-70,242,95);g.font='bold 66px serif';g.fillText('已送达',0,0);
  },-PI/2);
  const cover=group(0,1.099,-6.68);
  part(cover,0,0,0,1.31,.014,.91,0xe9cc93);
  art(cover,0,.008,0,1.3,.89,(g,h)=>{
    g.fillStyle='#eed6a2';g.fillRect(0,0,1,h);g.scale(.001,.001);g.fillStyle='#674731';
    g.font='bold 95px serif';g.fillText('撤 站 单',310,169);
    for(let i=0;i<6;i++)g.fillRect(120,238+56*i,i===5?331:750,6);
  },-PI/2);
  const hand=group(0,0,0),pencil=group(0,.07,-.09,hand);
  function paw(x,y,z,w,h,depth,color) {
    const m=new T.Mesh(new T.DodecahedronGeometry(1,1),new T.MeshLambertMaterial({color}));
    m.position.set(x,y,z);m.scale.set(w,h,depth);hand.add(m);
  }
  paw(0,.006,.447,.116,.085,.32,0x8c8b3e);
  paw(0,.006,.245,.11,.082,.106,0x565c35);
  paw(0,.005,.098,.09,.065,.129,0xfff5d7);
  paw(-.044,-.009,-.011,.04,.046,.09,0xfff5d7);
  paw(.064,.004,.049,.048,.051,.066,0xfff5d7);
  part(pencil,0,.116,0,.025,.37,.025,0xe9b451);
  part(pencil,0,-.079,0,.023,.02,.025,0x342d29);
  pencil.rotation.z=-.38;
  const cap=group(1.01,1.109,-6.44);
  part(cap,0,0,0,.07,.08,.239,dark);
  const slip=group(-1.21,1.197,-6.61);
  part(slip,0,0,0,.63,.012,.85,cream);
  const copied=['阿穗','小槐','老柏'].map((name,i)=>{
    const stripe=group(0,.012,-.232+i*.216,slip);
    art(stripe,0,0,0,.56,.192,(g,h)=>{
      g.fillStyle='#fff0cb';g.fillRect(0,0,1,h);g.fillStyle='#584431';
      g.font='bold 211px serif';g.scale(.001,.001);g.fillText((17+i)+'  '+name,15,257);
    },-PI/2);
    return stripe;
  });
  const paper=group(-12,1.07,9);
  part(paper,-.218,0,0,.434,.011,.66,cream);
  const leaf=group(0,.009,0,paper);
  part(leaf,.216,0,0,.433,.01,.66,cream);
  art(paper,-.219,.007,0,.42,.64,(g,h)=>{
    g.fillStyle='#fee8b5';g.fillRect(0,0,1,h);
    g.scale(.001,.001);g.font='113px serif';g.fillStyle='#544432';
    ['妈，','麦子熟的时候，','我想喝你做的','胡萝卜汤……'].forEach((txt,i)=>g.fillText(txt,71,226+i*198));
    g.strokeStyle='#ae9673';g.lineWidth=28;g.beginPath();g.arc(945,1294,297,3.26,4.62);g.stroke();
  },-PI/2);
  art(leaf,.216,-.006,0,.424,.64,(g,h)=>{
    g.fillStyle='#f7dfa7';g.fillRect(0,0,1,h);g.scale(.001,.001);
    g.font='bold 229px serif';g.fillStyle='#a86246';g.fillText('请回话',128,502);
    g.lineWidth=38;g.strokeStyle='#ab8b64';g.beginPath();g.arc(102,1321,317,-1.44,-.32);g.stroke();
    g.beginPath();g.arc(102,1321,317,.09,.66);g.stroke();
  },-PI/2);
  function restore(){
    cover.visible=!ctx.s.history.includes('readRoster');
    hand.visible=slip.visible=false;
    cap.position.set(1.01,1.109,-6.44);cap.rotation.x=0;
    leaf.rotation.z=0;ctx.hero.visible=true;
  }
  restore();
  const own=id=>ctx.s.history.includes(id);
  async function receiptScene(){
    if(!own('readRoster'))await ctx.commit('readRoster');
    ctx.hero.visible=false;hand.visible=cover.visible=slip.visible=true;
    ctx.sound('paper');
    let sounded=false;
    await ctx.film({duration:12,frame(t){
      // Slide the top sheet aside, follow the line beyond the stamp, linger on
      // the unfilled box. Copy what can be verified and no more.
      cover.position.x=1.48*blend(t/.96);cover.rotation.y=-.062*blend(t/.96);
      const u=blend((t-1)/3),v=blend((t-7)/1.4),i=Math.min(2,Math.max(0,Math.floor(t-8.4)));
      const f=Math.max(0,Math.min(1,t-8.4-i));
      const x=-.56+u*1.17;
      pencil.visible=v>.78;hand.visible=t<11.67;
      hand.position.set(x*(1-v)+(-1.36+.41*f)*v,1.154+.14*v+.025*sin(36*t)*v,
        -6.652+v*(-.076+i*.216+.021*sin(19*t)));
      for(let j=0;j<3;j++)copied[j].visible=t>=9.16+j;
      if(!sounded&&t>8.36){ctx.sound('paper');sounded=true;}
      if(!lin.visible){
        const a=blend((t-8)*.42);
        cap.position.z=-6.44+.414*a;cap.rotation.x=10*a;
      }
      const cx=.105*u-1.11*v;
      ctx.shot([cx,2.38+.17*(1-v),-6.056],[cx,1.11,-6.716],46);
      ctx.say(t<4?'十七，阿穗。十八，小槐。十九，老柏。':t<7.2?'已经送达。可我……没签过字。':
        lin.visible?t<9.8?'林墨　“我交过去的时候，他们说车马上就到。”':'阿穗　“后来谁接的？”':
        '空笔帽滚到了桌边。没有人能告诉我，后来谁接的。');
    },finish:restore});
  }
  ctx.point({id:'readRoster',x:0,z:-5.45,r:1.93,label:()=>own('readRoster')?'再看接收联':'拨开撤站单，核对接收联',run:receiptScene});
  ctx.point({id:'fold',x:-10.79,z:9,r:1.97,label:()=>own('fold')?'再折一次家书':'借纸铺的裁边折回家书',
    async run(){
      if(!own('fold'))await ctx.commit('fold');
      ctx.sound('paper');ctx.hero.visible=false;
      await ctx.film({duration:5.4,frame(t){
        const q=blend((t-.93)/2.42);
        leaf.rotation.z=q*3.129;
        ctx.shot([-12-.21*q,2.15,9.54],[-12-.21*q,1.08,9],41);
        ctx.say(t<2.67?'“妈总嫌我收纸收得早。”':'纸背透出三个反着的铅字。“请回话”。');
      },finish:restore});
    }});
  ctx.point({id:'front',x:0,z:10.69,r:2.32,label:'看门缝里的纸条',run(){
    ctx.tell('正门封了。沿西墙的蓝布走，侧门进去就是接收站。',5);
  }});
  ctx.point({id:'cot',x:-3.24,z:-1.56,r:1.42,label:()=>d.cot?'看床架上的结':'拾起名条和床杆上的旧布',run(){
    if(!d.cot&&!ctx.bag?.padding)ctx.pad?.();
    d.cot=true;tag.visible=false;ctx.sound('paper');
    ctx.tell('床单担架，一人，已交北村。是别的番号。\n带上旧布，等会儿抬人时能垫手。',6);
  }});
  ctx.point({id:'alley',x:-10,z:-17.45,r:2.09,label:'沿蓝布去北村后巷',
    confirm:()=>own('readRoster')?'从后巷赶去洗衣房？走得快些，但这三行名字还没人接收。':'走近路去北村？你将离开教堂，绕过邮亭收信点。',
    async run(){await ctx.commit('alley')}});
  ctx.point({id:'post',x:12,z:-8.38,r:2.12,label:()=>own('readRoster')?'请值班员核收三个人的名字':'向值班员报自己的名字',
    confirm:()=>own('readRoster')?'递交抄件，再走旧邮路？会绕远一些，收信人会为三人登记。':'只报自己的平安，再走旧邮路？没有接收联，其他人还得去北村问。',
    async run(){
      const roster=own('readRoster');
      let sealed=false;
      const clerkLine=early()?'值班员':'接班人';
      ctx.hero.visible=false;
      await ctx.film({duration:4.6,frame(t){
        const u=blend(t/1.13),v=blend((t-2.71)/1.57);
        receipt.position.set(11.52+.3*u,1.048,-9.4-.417*u+.42*v);
        stamp.position.set(11.7+.15*(u-v),1.061+.145*sin(PI*blend((t-.4)/1.54))+.128*sin(PI*v),-9.99+.057*(u-v));
        clerk.userData.reach?.(-1,stamp.position.x-clerk.position.x,stamp.position.y+.172-clerk.position.y,
          stamp.position.z-clerk.position.z-.051);
        if(t>=1.94&&!sealed){sealed=seal.visible=true;ctx.sound('knock');}
        ctx.shot([10.86,1.86,-8.19],[11.97,1.3,-10.23],42);
        ctx.say(t<1.6?roster?'“这张纸，三个人。”':'“三连一排，我叫阿穗。”':
          clerkLine+(roster?'　“三个人。我照抄一份。原件你带好。”':'　“我能记下你来过。其他人，得去北村问。”'));
      },finish(){
        clerk.userData.walk(0,0);
        ctx.hero.visible=true;seal.visible=false;
        receipt.position.set(11.26,1.048,-9.57);stamp.position.set(11.7,1.044,-9.99);
      }});
      await ctx.commit('post');
    }});
  return {
    spawn:[0,22,0],bounds:[-16.53,18.66,-18.87,25.53],
    update(dt,t){
      bell.rotation.z=.039*sin(1.58*t);
      flag.rotation.y=.091*sin(3.57*t)+.133*sin(1.98*t);
      for(const [i,g] of tags.entries())g.rotation.x=.088*sin(2.86*t+i)+.06*sin(1.21*t+.87);
      lin.visible=linWall.enabled=early();
      if(lin.visible){lin.userData.walk(0,0,0,t);lin.userData.reach?.(-1,-.13,.98+.06*sin(t*5),.45);}
      clerk.userData.walk(0,0,0,t);
    },
    objective(){
      if(Math.abs(p.x)<6.4&&Math.abs(p.z)<9.47)
        return own('readRoster')?'抄件在手。穿西门抄近路，或出东门到邮亭报信。':'后墙的接收桌上，还压着最后一张单子。';
      if(p.x< -6&&p.z< -12)return '沿晾布走到木门前，按 F 去北村。';
      if(p.x< -6&&p.z< -1&&p.z> -9&&!own('readRoster'))return '蓝布旁的侧门开着。横穿进去，桌上有最后一张接收联。';
      if(p.x< -6&&p.z<0)return own('readRoster')?'蓝布通后巷。想核收三个人，先去东边的邮亭。':'蓝布通后巷。教堂侧门里还有一张接收联。';
      if(p.x>6&&p.z<9)return own('readRoster')?'沿红邮筒向北村邮亭报信。':'红邮筒通向邮亭。也可以从侧门进教堂查名册。';
      return '查名册走蓝布侧门。左边后巷近，右边邮亭能报信。';
    },
    validate(){return Object.keys(d).every(k=>k==='cot'&&d.cot===true)}
  };
}
