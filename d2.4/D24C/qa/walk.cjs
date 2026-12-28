// Fixed-step input only. Same world as live play, no teleport, no AI overrides, no inventory grants.
const probe=require('./probe.cjs'),fs=require('node:fs');
async function run(){
 let summary=[],failures=[],records=[];
 for(const name of ['left','right','damp','coat','detourE','detourW','W-E','E-W','ford-W','W-ford','sweepW','sweepE']){
  sxMute=true;beginSX(freshSX());const p=sx.player,w=sx.river;
  const path=[],trouble=[];let length=0;
  const pos=()=>[+p.x.toFixed(2),+p.z.toFixed(2),sx.tick,Math.ceil(p.hp),p.stance,p.layer,Math.round(p.energy)];
  function step(n=1){for(let i=0;i<n&&!sxPage;i++){
   const {x,z}=p;if(sxHold)act('KeyT');stepSX();length+=Math.hypot(p.x-x,p.z-z)
  }}
  function act(code){if(!sxPage){inputSX(code);inputSX(code,false)}}
  function face(x,z){lookSX(vAngle(p.view-Math.atan2(x-p.x,z-p.z))/.0045,0)}
  function go(x,z,run=false){
   if(sxPage||trouble.length)return;
   face(x,z);let best=1e3,stall=0;
   inputSX('KeyW');if(run)inputSX('ShiftLeft');
   for(let i=0;i<3200&&gapSX(p,{x,z})>.17&&!sxPage;i++){
    const r=gapSX(p,{x,z});
    if(r<best-.006){best=r;stall=0}else if(++stall>35){trouble.push([[x,z],pos()]);break}
    if(i%6===0)face(x,z);step()
   }
   inputSX('KeyW',false);inputSX('ShiftLeft',false);path.push(pos())
  }
  const stand=()=>{if(p.stance!==0){act(p.stance===1?'KeyC':'KeyZ');step(25)}};
  const low=()=>{if(p.stance!==2){act('KeyZ');step(25)}};
  const use=()=>{path.push([nearActionSX()?.[0]||'none',...pos()]);act('KeyF')};
  const aid=()=>{if(p.bleed&&sx.bag.roll){act('KeyB');step(122)}};
  const via=(...a)=>a.forEach(pt=>go(...pt));
  const wc=()=>via([-43.7,-25],[-43.67,-31.3]);
  const ec=()=>via([65.4,-25],[66,-31.3]);
  function west(returning=false){
   if(!returning){wc();low();go(-43.7,-38);go(-43.68,-58.7);go(-43.34,-64);stand();go(-43,-68,true)}
   else {go(-43.3,-65);low();go(-43.38,-60);go(-43.7,-33.8);go(-43.7,-27);go(-44,-24);stand()}
   aid()
  }
  function east(returning=false){
   if(!returning){low();ec();go(65.7,-35);go(66,-46);stand();go(66,-68,true)}
   else{go(66,-61);go(66,-46);low();go(65.6,-35);go(65.3,-24);stand();go(65,-20,true)}
   aid()
  }
  function ford(back=false){
   const pts=[[-49,-29],[-49,-40.55],[-44,-40.55],[-44,-51.55],[-49,-51.55],[-49,-62]];
   via(...(back?pts.reverse():pts));aid()
  }
  function fork(fromWest){
   if(fromWest)via([-40,-72],[-30,-71.7],[-13,-69],[0,-71.6],[2,-74]);
   else via([56,-68],[40,-68],[22,-68],[10,-68],[2,-74]);
   use();if(sxPage==='pause')panelSX('')
  }
  function across(fromWest){
   const pts=[[-43.5,-68],[-40,-72],[-30,-71.7],[-13,-69],[0,-71.6],[2,-74],[10,-68],[22,-68],[40,-68],[56,-68],[66,-68]];
   if(fromWest)via(...pts);else{
    via(...pts.slice(4).reverse());low();via(...pts.slice(0,4).reverse())
   }
  }
  function south(fromWest){
   let pts=[[-43.7,-24],[-38,-24],[-27,-24],[-13,-24.1],[0,-26],[13,-26],[25,-26],[40,-23],[49,-24.7],[55,-26.45],[60,-26.69],[65.4,-26.69]];
   via(...(fromWest?pts:pts.reverse()))
  }
  const startEast=['right','detourW','E-W','sweepE'].includes(name);
  stand();
  if(name==='coat'){
   via([6.4,36.4],[-26.05,36.4,true],[-26.05,15]);low();
   via([-26.05,6.5],[-26.05,.25],[-23.45,.1]);use();step(38);go(-20.68,3.28);use();go(-20.81,0);use();step(39);
   via([-26.08,0],[-26.05,6.6],[-34.23,6.6],[-34.23,-13]);stand();go(-44,-17)
  }else if(startEast){via([37.73,34],[64,34],[65,-20])}
  else {via([6.4,36.4],[-44,36.4],[-44,-17])}
  switch(name){
   case 'sweepW':wc();go(-44,-60,true);go(-43,-65,true);break;
   case 'sweepE':ec();go(66.5,-64,true);break;
   case 'detourE':low();wc();go(-43.6,-38);south(true);east();fork(false);break;
   case 'detourW':low();ec();go(66,-38);south(false);stand();west();fork(true);break;
   case 'left':west();fork(true);break;
   case 'right':east();fork(false);break;
   case 'damp':case 'coat':if(name==='coat')act('KeyY');ford();go(-49,-65.5);go(-43,-68);fork(true);break;
   case 'W-E':west();across(true);east(true);break;
   case 'E-W':east();across(false);west(true);break;
   case 'ford-W':ford();go(-49,-65);west(true);break;
   case 'W-ford':west();go(-49,-65);ford(true);break
  }
  const row={name,x:Math.round(p.x),z:Math.round(p.z),sec:Math.round(sx.sec),m:Math.round(length),hp:Math.ceil(p.hp),energy:Math.floor(p.energy),wetAtBank:w.journey[0]?.wet,watch:sxLog.filter(e=>e.type==='confirm').length,cross:w.journey.map(c=>c.by),finish:!!w.finish,trouble};
  summary.push(row);
  if(!name.startsWith('sweep')&&(p.hp<=0||trouble.length||p.ammo!==4||(name.includes('-')?w.journey.length!==2:!w.finish)||name==='coat'&&!sx.bag.coat))failures.push(name);
  records.push({name,path,bag:sx.bag,river:w,tape:sxTape.slice(),log:sxLog.slice()})
 }
 return {summary,records,failures}
}
probe('dist/river.html',run,'evidence/banks/'+(process.argv[2]||'walk')+'.json')
