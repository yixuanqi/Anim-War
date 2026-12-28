// The comparison wrapper alone compiles this module. Standalone builds have no
// touring flag, scenario jumps, transport API, benchmark or altered sensing code.
const deckB=__ISB__;
let deckMode='menu',deckOff=false,deckLens=0,deckTick=0;
const deckViews=[
 ['过秤房',[19.65,4.45,16.95],[15.95,2.92,3.1],47],
 ['晒谷院',[12.7,12.9,22.2],[-2,1.4,0],54],
 ['修车棚',[-3.18,3.6,4.17],[3.1,2,13],54],
 ['柴房',[-4.12,5.33,4.62],[-12.85,2.24,.12],56],
 ['箱与路单',[15.89,2.64,2.28],[18.88,.9,-1.99],59],
 ['水塔与粮车',[-9.89,5.07,6.95],[7,2.6,-2.5],49]
];
function deckCam(i){
 const [name,eye,at,fov]=deckViews[deckLens=i];
 camera.position.set(...eye);camera.lookAt(...at);camera.fov=portrait?Math.min(92,fov*1.48):fov;camera.updateProjectionMatrix();
 hero.visible=false;sun.target.position.set(at[0],0,at[2]);sun.position.set(at[0]-23,36,at[2]+18);
 for(let fn of moving)fn(0,0)
}
function deckStill(i){
 deckMode='menu';document.body.dataset.walk='no';deckOff=false;sxPage='start';sxPanel.hidden=sxHud.hidden=true;
 sxKeys.clear();sxWait=sxAcc=0;sxHold=false;
 if(deckB)m6Clear();
 sx=freshSX();if(deckB)sx.m6.gate=0;
 dynamicSX(sx);deckLens=i;sxRender(0)
}
function deckJump(i){
 if(deckMode!=='tour'||sxPage||deckOff||deckReason())return false;
 const q=sx.player;
 const [x,z,deg,pitch]=[[18,5.92,180,.08],[2.62,12.56,0,.22],[-9.4,.1,-90,.06],[7.1,-4.1,112,.03],[18,-.25,180,.22],[20.0,1.62,59,.17]][i];
 if(blockSX(x,z,2.45,.51))return false;
 Object.assign(q,{x,z,view:deg*PI/180,yaw:deg*PI/180,pitch,stance:0,prone:0,crouch:0,aim:0,move:0,armed:false,lift:0,vault:0,run:0,damage:0,press:0,wrap:0,tuck:null});
 sxAct.yaw=q.yaw;sxWait=sxAcc=0;sxHold=sxFocus=sxMouse=sxAim=false;sxKeys.clear();sxRender(0);
 noteSX(['过秤房 · '+(deckB?'F 操作移门，进门后直走':'入口敞开，桌上有路单'),'修车棚 · '+(deckB?'靠近蓝箱按 F':'从棚下看向断渠'),'柴房 · 蓝门留给搬运班','井台方向 · 横路在院北',deckB?'急救箱 · 掀盖后再按 F 翻找':'过秤房 · 净纱在门边','柜台 · 看砝码旁的纸'][i]);return true
}
function deckPlay(mode,load){
 if(deckB)m6Clear();deckMode=mode;document.body.dataset.walk=mode==='tour'?'yes':'no';deckOff=false;sxHold=false;sxWait=0;
 const d=(load&&mode==='normal'?readSX()?.d:null)||freshSX();
 if(deckB&&mode==='tour')d.m6.gate=0;
 audioStartSX();beginSX(d);if(mode==='tour')deckJump(0)
}
function deckReason(){
 if(deckMode==='menu')return '';
 if(sxPage&&sxPage!=='pause')return '回到对照页可重新选择版本';
 if(deckB&&m6Job)return '动作尚未结束，请稍候切换';
 const p=sx.player;
 if(p.hp<=0||p.bleed||p.damage>.1||p.recoil||p.dive||p.press||p.wrap||p.vault||p.tuck||sxWait||sxHold||sxMouse||sxAim||p.aim>.05)return '请先处理伤势或结束当前动作';
 if(deckMode==='normal'&&(dangerSX()||pursuedSX()||sx.truck.phase==='depart'||sx.units.some(e=>idleAbleSX(e)&&gapSX(p,e)<5.5)))return '敌人太近或仍在搜查，暂时不能切换';
 return ''
}
function deckExport(){
 const reason=deckReason();if(reason)return {reason};
 return {d:JSON.stringify(sx),pause:sxPage==='pause',mute:sxMute,focus:sxFocus,mode:deckMode};
}
function deckImport(o){
 const d=JSON.parse(o.d);
 if(!validSX(d))return '当前记录无法跨版本保留';
 if(deckB){
  d.m6??=m6Rest();dynamicSX(d);
  const p=d.player;
  if([p,...d.units.filter(presentDutySX)].some(e=>{
   const r=e===p?.5:.33;
   return transientSX.some(t=>(t.id==='sliding'||t.id==='lid'||m6Static.includes(t))&&t.b<2.45&&
    (overlapSX(t,e.x,e.z,r)||e===p&&p.prone>.5&&[.46,-.84].some((s,i)=>overlapSX(t,e.x+sin(p.yaw)*s,e.z+cos(p.yaw)*s,i?.38:.68))))
  }))return '新物件挡住了当前位置，请先移到空地'
 }
 for(const u of d.units)u.nav=null;
 deckMode=o.mode;document.body.dataset.walk=o.mode==='tour'?'yes':'no';deckOff=false;sxMute=o.mute;sxWait=0;sxHold=false;beginSX(d);sxFocus=o.focus;
 if(o.pause)panelSX('pause');else {sxRender(0);noteSX(deckB?'B · 晒谷院 M6':'A · 晒谷院 01b',1.6)}
 return ''
}
function deckFreeze(){
 deckOff=true;sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=false;sxDrag=null;sxLast=sxAcc=0;
 if(sxAudio?.state==='running')sxAudio.suspend().catch(()=>{})
}
function deckResume(){
 deckOff=false;sxLast=0;
 if(sxAudio?.state==='suspended'&&!sxMute)sxAudio.resume().catch(()=>{})
}
function deckHot(e){
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return false;
 const k=e.code;
 if(k==='KeyJ'||k==='KeyL'||deckMode==='menu'&&['ArrowLeft','ArrowRight','Enter','Escape'].includes(k)){
  e.preventDefault();window.parent.YardKey(k);return true
 }
 if(deckMode==='tour'&&/^Digit[1-6]$/.test(k)){
  e.preventDefault();if(!deckJump(+k.slice(-1)-1))window.parent.YardNotice('请先完成动作或合上家书');return true
 }
 return deckMode==='menu'
}
function deckBench(i){
 deckCam(i);const gl=renderer.getContext(),buf=new Uint8Array(4);
 const t=performance.now();renderer.render(scene,camera);gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
 const delta=performance.now()-t;
 return {delta,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,w:canvas.width,h:canvas.height}
}
function deckMount(){
 window.deck={edition:deckB?'B':'A',lens:deckStill,play:deckPlay,pause:deckFreeze,resume:deckResume,send:deckExport,accept:deckImport,
  bench:deckBench,canLoad:()=>!!readSX(),jump:deckJump,blocked:deckReason,
  home:()=>{if(deckMode==='normal'&&!sxPage)saveSX();deckStill(deckLens)},
  state:()=>[deckMode,sxPage,timeSX(),sx.tick,sx.player.x,sx.player.z,sx.bag.roll,sx.bag.water,sx.bag.road,deckB?m6Job?.id:'',sx.m6?.gate,deckB?sx.m6.meds:null]};
 deckStill(0);deckFreeze()
}