// Studio only. Model the interaction surfaces in local units and keep them
// separate from campaign props. A transparent cutaway avoids hiding the paws.
function rehearsal352(){
 const marks=stageMarks352,root=group(hero),wood=0xba7241,edge=0x6e402e,iron=0x46535d,gold=0xe6ab51;
 root.name='交互参照物';
 const at=key=>group(root,...marks[key]);
 const stove=at('stove'),pan=at('pot'),drawer=at('drawer'),board=at('board'),fruit=at('fruit');
 const flight=group(root);
 const sets={light:stove,cook:pan,search:drawer,pry32:board,pick:fruit,toss32:flight};
 for(const pit of [stove,pan]){
  const y=pit===stove?-.33:-.93;
  for(let j=0;j<10;j++){
   const a=j/10*TAU;
   oval(pit,j%2?0x847972:0x9c8d7a,.4*cos(a),y+.081,.39*sin(a),.153,.104,.145,.006)
  }
  for(let j=0;j<3;j++){
   const log=group(pit,0,y+.128+j*.057,0);log.rotation.y=(j-1)*1.05;
   const trunk=mesh(log,new T.CylinderGeometry(.074,.073,.64,10),edge,.005);trunk.rotation.z=PI/2;
   for(const s of [-1,1])oval(log,0xe4ad65,.32*s,0,0,.008,.056,.056,0)
  }
 }
 const flames=[pan,stove].map(pit=>{
  const g=group(pit,0,pit===pan?-.64:-.045,.032);
  for(let i=-1;i<=1;i++){
   const fire=mesh(g,new T.ConeGeometry(.123,i?.29:.417,7),i?0xf48136:0xffb331,0);
   fire.position.set(.122*i,.101,.035*i);fire.rotation.z=-.263*i
  }
  return g
 });
 turned(pan,iron,[[0,-.39],[.23,-.36],[.325,-.21],[.333,.029],[.293,.039],[.28,-.17],[0,-.29]],1,.007);
 turned(pan,0xe5a341,[[0,-.042],[.289,-.04],[.289,-.011],[0,-.01]],1,0);
 for(const s of [-1,1]){
  box(pan,iron,s*.348,-.045,0,.191,.038,.136,.016);
  const leg=box(pan,iron,s*.288,-.6,.035,.069,.642,.071);
  leg.rotation.z=s*.16
 }
 for(let i=0;i<6;i++){
  oval(pan,i%2?0x93ac50:0xf7da93,.213*cos(i*1.047),-.005,.213*sin(i*1.047),.043,.018,.036,.002)
 }
 // Low open drawer, brass pull and the back of the cabinet.
 // The near edge clears the toes. Leave room below the deepest reach
 // for the knuckles and the bundle of wood on its way out.
 box(drawer,wood,...marks.drawerBase,.018);
 for(const s of [-1,1])box(drawer,edge,.616*s,-.104,0,.047,.191,.679);
 box(drawer,wood,0,-.11,.349,1.28,.233,.072);
 box(drawer,gold,0,-.085,.409,.22,.049,.06);
 box(drawer,edge,0,-.018,.595,1.31,.54,.41,.026);
 box(drawer,wood,0,.255,.595,1.402,.084,.513,.018);
 for(const s of [-1,1]){
  box(drawer,0xd79351,.335*s,-.01,.811,.615,.351,.04);
  oval(drawer,gold,.33*s,.014,.849,.054,.053,.044,.003)
 }
 // Two short planks and a nail. Show the fulcrum without a solid barn wall.
 for(let j=0;j<2;j++){
  const post=group(board,-.38+.875*j,-.386,.125);
  box(post,edge,0,0,0,.127,1.32,.122,.016)
 }
 const slat=group(board);
 // A recessed steel strike plate and cheeks around the pry slot.
 box(board,edge,0,0,marks.slot[2]+.027,.242,.144,.054,.009);
 for(const side of [-1,1]){
  box(board,iron,side*.097,0,.017,.047,.181,.053,.009);
  oval(board,gold,side*.097,0,-.015,.013,.013,.009,.002)
 }
 for(const s of [-1,1]){
  box(s<0?board:slat,wood,.043,s*.161,.04,1.112,.225,.074,.014);
  for(const x of [-.386,.48])oval(s<0?board:slat,iron,x,s*.143,.083,.029,.03,.019,.003)
 }
 for(const x of [-.53,.24,.51]){
  oval(fruit,0x8eae59,x,-.227,.067,.21,.061,.169,.004)
 }
 const apple=handScenes.apple.clone();fruit.add(apple);apple.scale.setScalar(.86);
 const pebble=handScenes.stone32.clone();flight.add(pebble);pebble.visible=true;pebble.scale.setScalar(1);
 // Build each station once. Update visibility and joint poses on seek.
 let enabled=true;
 const update=(c,index)=>{
  const u=index/(c.frames-1);
  root.visible=enabled&&!!sets[c.id];
  if(!root.visible)return;
  for(const [id,node] of Object.entries(sets))node.visible=c.id===id;
  apple.visible=!handScenes.apple.visible&&u<.38;
  flames[1].visible=u>.483;
  flames.forEach((g,i)=>g.scale.y=(i?sm(.48,.75,u):1)*(.93+.16*sin(u*39)));
  slat.rotation.x=-.22*sm(.53,.85,u);
  flight.visible=c.id==='toss32'&&u>=.49;
  if(flight.visible){
   const f=(u-.49)/.51;
   pebble.position.set(-.756+.62*f,1.085*(1-f)+2.28*f*(1-f)+.09*f,.442+1.64*f)
  }
 };
 return {root,update,toggle(){return enabled=!enabled}}
}
