// Discrete user input and interrupts, with fixed 30 Hz world step.
for(const [name,actions] of [
 ['出渠 · 站蹲 · 奔跑 · 急卧',[[3,'KeyZ'],[32,'KeyW'],[73,'KeyC'],[95,'KeyC'],[113,'ShiftLeft'],[155,'KeyQ'],[191,'-ShiftLeft'],[201,'-KeyW'],[235,'KeyZ'],[276,'KeyC']]],
 ['侧移 · 听声 · 切枪 · 速射',[[1,'KeyA'],[23,'-KeyA'],[25,'KeyD'],[42,'-KeyD'],[43,'KeyE'],[65,'KeyV'],[86,'KeyX'],[111,'Space'],[129,'Space'],[159,'KeyZ'],[189,'Space'],[216,'KeyC'],[237,'Space'],[268,'KeyV']]],
 ['负伤 · 压迫 · 包扎中断与恢复',[[3,'KeyR'],[43,'KeyR'],[48,'KeyB'],[83,'KeyW'],[91,'-KeyW'],[103,'KeyB'],[235,'KeyY'],[248,'KeyG']]],
 ['往返翻窗',[[2,'KeyF'],[45,'KeyF'],[84,'KeyF'],[128,'KeyF']]]
]){
 m6Clear();sx=freshSX();sxKeys.clear();sxPage='';sxMute=true;sxHold=sxMouse=sxAim=sxFocus=false;
 sxWait=sxStamp=0;sxAxis=[0,0];setupDutySX(sx);resetQA();
 if(name.startsWith('负伤')){Object.assign(sx.player,{pain:.8,bleed:1});sx.bag.food=true}
 if(name.startsWith('往返'))Object.assign(sx.player,{x:-23.4,z:.1});
 dynamicSX(sx);seriesQA('input','hero',name);
 const seen=new Set();
 for(let i=0;i<300;i++){
  for(let [tick,act] of actions)if(i===tick){
   const key=act.replace('-','');inputSX(key,!act.startsWith('-'));
   if(!['KeyW','KeyA','KeyD','ShiftLeft'].includes(key))inputSX(key,false)
  }
  stepSX();sxRender(qaDt);heroQA(sx.player);
  if(sxFocus)seen.add('focus');
  for(const key of ['dive','vault','aim','wrap','press','bound','recoil','armed','run','crouch','prone','listen'])if(sx.player[key])seen.add(key)
 }
 (resultQA.inputs??={})[name]=[...seen]
}
m6Clear();sx=freshSX();sxPage='';sxKeys.clear();
for(const hz of [20,30,60])for(let j=0;j<12;j++){
 const x=-16+3.2*j,z=34+1.15*sin((x-6)*.145),side=j%2===0?1:-1;
 resetQA();seriesQA('stress','hero',hz+'Hz / '+j);
 for(let i=0;i<hz*4;i++){
  const t=i/hz,aim=sm(.1,.9,sin(2*t));
  const p={...sx.player,x,z:z+side*(3.1+.94*t),yaw:TAU*t/4+j*.7,prone:1,move:1,forward:1,cold:.6,pain:.47,aim,armed:aim>.05,pitch:.29*sin(5*t),coat:side===1};
  heroFrame(p,1/hz);heroQA(p,30/hz)
 }
}
