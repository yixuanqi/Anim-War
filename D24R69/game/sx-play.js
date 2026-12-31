// A fixed simulation step is used by free play, waiting, replays and resume.
const SX_STEP=1/30,SX_KEY='animwar.shuangxi.d24.r6.'+(D24BANK?'banks.'+study24+'.':'yard.')+motionSavePrefixSX+SX_TRIAL,sxKeys=new Set(),sxTape=[],sxLog=[];
let sxHold=false,sx,sxPage='start',sxTip='',sxTipTime=0,sxText='',sxStamp=0,sxMute=false,sxAxis=[0,0],sxLoadError='',sxWait=0,sxAim=false,sxMouse=false;
function freshSX(){
 let d={ver:24,sec:0,tick:0,time:940,seed:38293,story:[],bag:{coat:false,letter:true,food:false,road:false,water:1,roll:1},player:{
  x:6.42,z:34,yaw:startYawSX(),view:startYawSX(),pitch:.10,stance:2,crouch:0,prone:1,hp:52,max:76,health:60,energy:68,pain:.32,bleed:0,bound:false,cold:.15,ammo:4,armed:false,aim:0,move:0,run:0,forward:0,strafe:0,dive:0,recoil:0,cool:0,wrap:0,press:0,vault:0,lift:0,noise:0,damage:0}};
 d.m6=m6Rest();initDutySX(d);d.trial=SX_TRIAL;if(SX_GOODS)initGoodsSX(d);
 if(D24BANK){d.player.layer='land';riverInit24(d);initHaul24(d)}
 return d
}
function randomSX(){sx.seed=(Math.imul(sx.seed,1664525)+1013904223)>>>0;return sx.seed/4294967296}
function timeSX(t=sx.time){return [Math.floor(t/60)%24,Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':')}
let sxAccessHint=false,sxPostureTarget='';
function noteSX(s,duration=3,access=false,postureTarget=''){
 sxTip=s;sxTipTime=duration;sxAccessHint=access;sxPostureTarget=postureTarget
}
function canSpareSX(){
 const b=sx.bag,t=sx.units[5],p=sx.player;
 return SX_GOODS&&b.readTag&&!b.spared&&b.roll>0&&t.hp>0&&!t.transferred&&gapSX(t,p)<2.5&&
 !p.bleed&&!p.wrap&&!p.press&&!p.vault&&!traceSX(targetSX(p),V(t.x,heightSX(t.x,t.z)+(sx.door.onBoard?1.4:.8),t.z)).id
}
function giveRollSX(){
 if(!canSpareSX())return;
 const b=sx.bag;b.spared=true;b.roll--;if(!b.roll)b.clean=false;
 eventSX('leftRoll',b.roll);rememberSX('给绒生的毯子边留了一卷纱布。');
 noteSX('把纱布搁在毯边，没吵醒他。');noiseSX(sx.player,4,'rummage')
}
function eventSX(type,detail){
 if(sx.haul)recordHaul24(sx,type,detail);
 sxLog.push({tick:sx.tick,time:sx.time,type,detail});
 if(sxLog.length>500)sxLog.shift();
 // Work on the other side of the valley does not wake a hidden player.
 if(sxWait){
  if(['hammer','doorOff','patientLift','depart','yardExit'].includes(type)){
   const source=type==='depart'||type==='yardExit'?sx.truck:sx.door;
   if(gapSX(source,sx.player)<31)sxWait=0
  }else if(['confirm','notice','shot','hear'].includes(type)){
   const e=sx.units.find(u=>u.id===(detail?.who||detail));
   if(e&&localThreatSX(e))sxWait=0
  }
 }
 if(type==='hammer'||type==='depart'||type==='doorOff'){
  let dist=gapSX(sx.player,type==='depart'?sx.truck:sx.door);
  if(dist<31){
   if(type==='depart'){sx.heardEngine=true;rememberSX('院里响起了发动机声。')}
   sx.busyUntil=sx.tick+94;soundSX(type==='depart'?'motor':'hammer');noteSX(type==='depart'?'院里传来发动机的轰鸣。':type==='hammer'?'木头响了三下。有人在敲钉子。':SX_LOOK?'一阵木板落地的闷响。':'蓝门被抬走了。',4)}
 }
}
function rememberSX(txt){if(!sx.story.includes(txt))sx.story.push(txt)}
// Never suppress a genuine line of sight. A search of an old, distant
// position can continue without freezing the whole chapter.
function localThreatSX(e){
 if(!idleAbleSX(e))return false;
 const r=gapSX(e,sx.player);
 if(r<=24)return true;
 if(r>38)return false;
 return e.mode==='contact'||e.mode==='notice'||e.heat>.06&&e.mode==='duty'||!!e.fact&&sx.sec<e.fact.until&&gapSX(e.fact,sx.player)<8
}
function dangerSX(){return sx.units.some(e=>localThreatSX(e)&&(e.mode!=='duty'||e.heat>.06))}
let sxSaveOrigin=null;
function validProgressSX(d){
 const b=d.bag,p=d.player,w=d.river;
 if(!Number.isInteger(b.water)||b.water<0||b.water>1+Number(b.flask===true)||
    !Number.isInteger(b.roll)||b.roll<0||b.roll>1+Number(b.gauze===true)||
    !Number.isFinite(p.energy)||p.energy<0||p.energy>100||!d.story.every(t=>typeof t==='string'))return false;
 if(!D24BANK)return true;
 const heard=d.haul?.known?.engine;
 return Array.isArray(w?.journey)&&w.side===(w.journey.at(-1)?.to??'south')&&
   w.journey.every((leg,i)=>leg?.to===(i%2?'south':'north')&&Number.isInteger(leg.tick)&&leg.tick>=0&&leg.tick<=d.tick)&&
   (heard===undefined||Number.isInteger(heard)&&heard>0&&heard<=d.tick)&&
   d.story.includes('隔着河风，听到了引擎声。')===!!heard
}
function validSX(d){
 let p=d?.player;
 if(!p||!d.bag||!Array.isArray(d.story)||!validProgressSX(d))return false;
 if(Array.isArray(d.units)&&d.units.some(e=>
  e?.fallenAt!==undefined&&(e.hp!==0||!Number.isSafeInteger(e.fallenAt)||e.fallenAt<0||e.fallenAt>d.tick)||
  e?.looted!==undefined&&(e.looted!==true||!fallenDutySX(d,e))))return false;
 return d?.ver===24&&(d.run24===undefined||typeof d.run24==='string'&&d.run24.length>0)&&m6Valid(d)&&d.trial===SX_TRIAL&&Number.isInteger(d.tick)&&d.tick>=0&&Number.isFinite(d.time)&&d.time===940+d.tick/90&&Number.isFinite(p?.x)&&Number.isFinite(p.z)&&p.hp>0&&p.hp<=76&&Number.isInteger(p.ammo)&&p.ammo>=0&&p.ammo<=4&&d.bag&&Array.isArray(d.story)&&d.truck&&d.door&&d.freight&&Array.isArray(d.units)&&['guard','driver','man','oak','clerk','patient'].every((id,i)=>d.units[i]?.id===id)&&d.units.every(u=>Number.isFinite(u.x)&&Number.isFinite(u.z)&&typeof u.id==='string')&&new Set(d.units.map(u=>u.id)).size===d.units.length&&(D24BANK?riverValid24(d)&&validHaul24(d):!d.river)
}
function readSX(run){
 sxLoadError='';
 try{
  let db=window.localStorage,i=db.getItem(SX_KEY);
  for(let n of i==='1'?[1,0]:[0,1]){
   let v=db.getItem(SX_KEY+'.'+n);if(v===null)continue;
   try{let d=JSON.parse(v);if(validSX(d)){if(run!==undefined&&d.run24!==run)continue;if(String(n)!==i)sxLoadError='最近记录异常，已找到另一份有效记录';return {d,n,raw:v}}}catch{}
   sxLoadError='记录损坏或版本不兼容，未清除原件';
  }
 }catch{sxLoadError='浏览器禁止本地记录，本局可继续游玩'}
 return null
}
// A historical record is never a fallback for the two live slots.
function historySX(){
 const rec=readSX();
 if(rec&&rec.d.run24!==sx.run24)return rec.d;
 try{
  const d=JSON.parse(window.localStorage.getItem(SX_KEY+'.history'));
  if(d&&d.run24&&d.run24!==sx.run24&&validSX(d))return d
 }catch{}
 return null
}
function saveSX(){
 if(m6Job)return false;
 if(!sx||sx.player.tuck||sx.player.bleed||sx.player.hp<=0||dangerSX()||sx.player.vault||sx.player.wrap||sx.player.press||(sx.truck.phase==='depart'||sx.truck.speed24>0)&&gapSX(sx.player,sx.truck)<10||sx.units.some(e=>idleAbleSX(e)&&gapSX(sx.player,e)<6))return false;
 let prev=readSX();if(!prev&&sxLoadError)return false;
 const base=sxSaveOrigin;
 // A damaged current run may have been restored while playing from its origin.
 const recovered=base?.run!==sx.run24&&prev?.d.run24===sx.run24&&prev.d.tick<sx.tick;
 // A corrupt active slot may fall back to our own unchanged previous checkpoint.
 // A valid update by another tab must never qualify for this recovery.
 const ourBackup=sxLoadError&&prev&&prev.n===base?.backupSlot&&prev.raw===base.backupRaw;
 if(base?.owner===sx&&prev?.raw!==base.raw&&!recovered&&!ourBackup){
  sxLoadError='另一页已更新记录，本页暂停保存。请刷新后继续。';
  noteSX(sxLoadError);return false
 }
 const changes=[];
 try{
  const db=window.localStorage,n=prev?.n===0?1:0,key=SX_KEY+'.'+n,s=JSON.stringify(sx);
  if(!validSX(sx))return false;
  function write(k,value){
   const old=db.getItem(k);
   db.setItem(k,value);changes.push([k,old,value]);
   if(db.getItem(k)!==value)throw Error()
  }
  if(prev?.d.run24&&sx.run24&&prev.d.run24!==sx.run24){
   // Keep the last safe result of the previous life, including after both
   // active slots have been rewritten by the new one.
   write(SX_KEY+'.history',prev.raw)
  }
  write(key,s);write(SX_KEY,String(n));
  sxSaveOrigin={owner:sx,run:sx.run24,raw:s,backupSlot:prev?.n,backupRaw:prev?.raw};
  sxStamp=sx.sec;sxLoadError='';return true
 }catch{
  // Only undo writes still containing our value. Another page may have moved on.
  for(const [k,old,value] of changes.reverse())try{
   const db=window.localStorage;
   if(db.getItem(k)===value){if(old===null)db.removeItem(k);else db.setItem(k,old)}
  }catch{}
  sxLoadError='记录失败，存储空间不足或写入被拒绝';noteSX(sxLoadError);return false
 }
}
function cancelAidSX(){
 let p=sx.player;
 if(p.wrap||p.press)noteSX(p.press?'已停止按压':'停手了 · 绷带还在');
 p.wrap=0;p.press=0
}
function hurtSX(loss,e){
 m6Cancel();
 let p=sx.player;cancelAidSX();sxWait=0;p.damage=1;p.struck=Math.atan2(e.x-p.x,e.z-p.z);p.hp=Math.max(0,p.hp-loss);p.pain=1;p.bleed=1;p.bound=false;
 noteSX(sx.bag.roll?(sxTouch?'左臂渗血 · 停下包扎':'左臂又在渗血 · 静止按 B 包扎'):(sxTouch?'绷带用完了 · 家书里可按压止血':'绷带用完了 · 停下按 R 压住伤口'));eventSX('hurt',{hp:p.hp,from:e.id});
}
function pursuedSX(){
 return sx.units.some(e=>localThreatSX(e)&&(e.mode==='contact'||e.mode==='notice'||e.fact?.why==='see'&&sx.sec-e.fact.at<2))
}
function nearActionSX(){
 if(m6Job&&m6Job.owner===sx&&!m6Job.npc)return m6Near();
 const p=sx.player;
 let pick=null,range=2.15;
 for(const e of sx.units){
  if(!ammoCaseSX(sx,e))continue;
  const dist=gapSX(p,e),y=floorAtSX(e);
  if(dist>=range||Math.abs(floorAtSX(p)-y)>1.1)continue;
  if(traceSX(targetSX(p,false),V(e.x,y+.36,e.z)).id)continue;
  pick=e;range=dist
 }
 if(pick&&p.ammo<4)return ['ammoCase','打开弹药箱 · 手枪弹 ×1',pick];
 // A full pistol must never prevent a vault, a search or a story interaction.
 return nearLocationSX()||(pick?['ammoCase','弹药箱 · 手枪已满',pick]:null)
}
function nearLocationSX(){
 let p=sx.player,b=sx.bag,x=p.x,z=p.z;
 if(sx.haul&&sx.door.phase==='aboard'&&Math.hypot(p.x-2.6,p.z-11.6)<2.4)return ['shed24','看看空下来的棚位'];
 if(SX_GOODS){let nearby=nearGoodsSX();if(nearby)return nearby}
 const work=m6Near();if(work)return work;
 if(Math.abs(x+22)<2.1&&Math.abs(z)<1.18)return ['window',x< -22?'从后窗翻进柴房':'越窗离开柴房'];
 if(!b.coat&&x> -21.8&&z<4.85&&Math.hypot(x+20.5,z-3.6)<2.25)return ['coat','拿走旧外套'];
 if(Math.hypot(x+20,z+3)<1.9&&x> -22&&z> -4)return ['stove','查看冷炉'];
 if(Math.hypot(x+12,z)<1.8&&sx.door.phase==='shut')return ['door','试推蓝门'];
 if(!b.food&&!b.foodGone&&Math.hypot(x+8,z+6.4)<2.1)return ['food','收起半块冷饼'];
 if(!b.road&&Math.hypot(x-22,z-2.8)<2.72&&x>18.9&&z<3.9&&x<23.9)return ['ledger',p.stance===2?'伏低记下路线':'翻阅砝码下的路单'];
 if(D24BANK&&(z< -12||x< -38||x>39))return riverAction24(p);
 if(z< -12)return ['out',pursuedSX()?'先摆脱目击，再离开院区':'沿河道离开院区'];
 if(gapSX(p,sx.units[5])<2.5&&presentDutySX(sx.units[5])&&!sx.units[5].transferred)return ['patient','看看担架旁的布条'];
 return null
}
function useSX(){
 const action=nearActionSX(),a=action?.[0],p=sx.player;
 if(a==='ammoCase'){
  if(p.ammo>=4){noteSX('手枪已满 · 子弹留在箱里');return}
  const e=action[2];
  e.looted=true;p.ammo++;
  noteSX('收起手枪弹 ×1 · 还剩 '+p.ammo+' 发');
  soundSX('click');noiseSX(p,6,'rummage');eventSX('takeAmmo',e.id);return
 }
 if(D24BANK&&riverUse24(a))return;
 if(!a){if(!edgeHintSX(p))noteSX('得靠近能拿到的东西。',3,true);return}
 if(['gate','meds','parts','medssearch','partssearch','ledger'].includes(a)){m6Start(a);return}
 if(a==='out'){if(pursuedSX()){noteSX('甩掉追兵再上河道');return}saveSX();panelSX('end');return}
 if(a==='window'){
  let x=p.x< -22?-20.76:-23.28;
  if(blockSX(x,0,2.46,.57)||sx.units.some(e=>idleAbleSX(e)&&Math.hypot(e.x-x,e.z)<1.1)){noteSX('窗外落脚处被挡住了');return}
  tpsBeginVault(p,x);p.vault=.001;p.srcX=p.x;p.srcZ=p.z;p.destX=x;p.yaw=x>p.x?PI/2:-PI/2;p.stance=1;noiseSX(p,9,'window');soundSX('boot');return
 }
 if(a==='patient'){sx.bag.readTag=true;noteSX('布条上写着「绒生」。有人给他盖了件军服。');rememberSX('狼军也有一名伤员，叫绒生。');return}
 if(a==='door'){noteSX('门轴钉死了。西墙的窗够宽。');noiseSX(p,7,'door');soundSX('hammer');return}
 if(a==='stove'){noteSX('灰是冷的。烟会把人招来。');return}
 if(SX_GOODS&&useGoodsSX(a)){
  soundSX('click');noiseSX(p,6,'rummage');eventSX('take',a);return
 }
 if(a==='coat'){sx.bag.coat=true;noteSX('披上旧外套 · 身上慢慢暖起来了')}
 if(a==='food'){sx.bag.food=true;noteSX('半块冷饼放进了挎包 · 按 G 吃掉')}
 if(a==='paper'){
  sx.bag.road=true;rememberSX('路单上写着「粮袋送井台」。出院后，沿横路能听见河水。');
  noteSX('「送往井台」 · 纸角画着过河的路。抄在家书背面。',5)
 }
 soundSX('click');noiseSX(p,6,'rummage')
}
function stanceSX(k,dive=false){
 let p=sx.player;
 if(p.vault||p.dive>.2)return;
 cancelAidSX();
 // Lower into the stance requested by the player, without inheriting
 // a sidestep's visual heading. This is an action, never an idle look.
 if(k===2&&p.prone<.01&&r6TurnAllowed(p,vAngle(p.view-p.yaw)))p.yaw+=vAngle(p.view-p.yaw);
 if(k===2&&bodyBlockedSX(p,p.x,p.z,1,0)){
  // Tuck back from a parapet before putting down hands. Check the entire short step.
  outer:for(let i=1;i<=8;i++)for(let a of [PI,PI/2,-PI/2,0,PI*.75,-PI*.75]){
   let x=p.x+.10*i*sin(p.yaw+a),z=p.z+.10*i*cos(p.yaw+a);
   if(D24BANK&&riverLane24(x,z,p.layer,sx.river)!==p.layer)continue;
   if(D24BANK&&sx.river.phase==='warning'&&p.layer==='ford'&&underFall24(x,z)&&!underFall24(p.x,p.z))continue;
   if(!bodyBlockedSX(p,x,z,1,0)&&!bodyBlockedSX(p,x,z,0,0)&&clearWalkSX(p,x,z)){
    p.tuck={x,z};break outer
   }
  }
 }
 if(!p.tuck&&bodyBlockedSX(p,p.x,p.z,+(k===2),+(k===1))){
  if(k===0&&!bodyBlockedSX(p,p.x,p.z,0,1)){k=1;noteSX('顶太低，只能蹲着')}
  else {if(k===2&&p.stance===0)p.stance=1;noteSX(k===2?'身旁空间不够，先挪开一点':'上面有东西，先爬出去');return}
 }
 if(dive&&p.prone<.7){p.dive=.68;p.energy=Math.max(0,p.energy-8);sxAim=false;sxMouse=false;noiseSX(p,14,'drop');soundSX('boot')}
 p.stance=k
}
function actionSX(code){
 const p=sx.player,b=sx.bag;
 if(code==='KeyM'||code==='KeyI'||code==='Escape'||code==='KeyH'){panelSX('pause');return}
 if(sxHold){sxHold=false;if(code==='KeyT'){noteSX(waitReasonSX(p)||'恢复行动');return}}
 if(sxWait){sxWait=0;if(code==='KeyT'){noteSX('停止等候 · '+timeSX(),2.1);return}}
 if(p.vault)return;
 if(m6Job&&!m6Job.npc){
  if(['KeyF','KeyT','KeyE','KeyG','KeyY'].includes(code))return;
  if(['KeyB','KeyR','Space','KeyX','KeyV','KeyC','KeyQ','KeyZ'].includes(code))m6Cancel('动作中断')
 }
 if(SX_LOOK&&code==='KeyE'){
  if(p.wrap||p.press||p.dive)return;
  sxFocus=!sxFocus;sxAim=sxMouse=false;p.armed=false;
  eventSX('focus',sxFocus);return
 }
 if(['KeyQ','Space','KeyV','KeyX','KeyB','KeyR'].includes(code))sxFocus=false;
 if(code==='KeyC')stanceSX(p.stance===1?0:1);
 if(code==='KeyZ')stanceSX(p.stance===2?0:2,sxKeys.has('ShiftLeft'));
 if(code==='KeyQ')stanceSX(2,true);
 if(code==='KeyX'){sxAim=!sxAim;if(sxAim)p.armed=true}
 if(code==='KeyV'){p.armed=!p.armed;sxAim=sxMouse=false}
 if(code==='Space')shotSX();
 if(code==='KeyF'&&!p.wrap&&!p.press){useSX();sx.busyUntil=sx.tick+130}
 if(code==='KeyB'||code==='KeyR'){
  if(p.wrap||p.press){cancelAidSX();return}
  if(code==='KeyB'&&!b.roll){noteSX('用完了 · 按 R 压住伤口');return}
  if(code==='KeyB'&&p.bound){noteSX('绷带已经扎紧');return}
  sxAim=sxMouse=false;
  if(code==='KeyB')p.wrap=.001;else p.press=.001
 }
 if(code==='KeyG'&&SX_GOODS)eatGoodsSX();
 else if(code==='KeyG'&&b.food&&!b.ate){b.ate=true;p.energy=99;noteSX('咽下干饼 · 恢复精力')}
 if(code==='KeyY'&&b.water){b.water--;p.energy=Math.min(100,p.energy+28);noteSX(b.water?'喝了半壶水 · 还剩一份':'喝完了最后半壶水')}
 if(code==='KeyT'){
  const why=waitReasonSX(p);
  if(why){sx.busyUntil=sx.tick+100;noteSX(why);return}
  sxWait=sx.tick+2700;sxTipTime=0
 }
 if(['Digit2','Digit3'].includes(code))noteSX('长枪随翻车丢了。')
}
// Local overheard lines are tied to the speaker's task. No map coordinates or mission markers.
function hearWorkSX(){
 if(sx.sec<(sx.talkAgain||0)||dangerSX()||sxTipTime>0||sxWait)return;
 const p=sx.player,[g,driver,man,oak,clerk,patient]=sx.units;
 function line(e,tag,msg,dist=14){
  if(!freeDutySX(e)||gapSX(p,e)>dist||sx[tag])return false;
  const blocked=traceSX(eyeSX(e),targetSX(p)).id;
  if(blocked&&gapSX(p,e)>dist*.64)return false;
  sx[tag]=true;sx.talkAgain=sx.sec+11;noteSX(msg,4.1);eventSX('overheard',{who:e.id,tag});return true
 }
 if(man.pose==='tend'&&patient.hp>0&&line(man,'heardWater','「绒生，先抿一口。我陪你等车回来。」'))return;
 if(patient.hp>0&&sx.door.phase==='shut'&&man.sack&&line(man,'heardPatient','「绒生，先别动。等我们把粮搬完。」',19))return;
 if(oak.sack&&line(oak,'heardGrain','「小满，这趟先送粮。担架呢？」',18))return;
 if(man.sack&&line(man,'heardBoard','「担架没来，拆了那扇蓝门吧。」',18))return;
 if(clerk.pose==='stamp'&&line(clerk,'heardLedger','「再过一遍秤。井台那边少了两袋。」'))return;
 if(driver.pose==='tie'&&line(driver,'heardTruck','「轮子快好了，别让他们在河边空等。」',16))return;
 if(sx.door.phase==='bed'&&line(man,'heardStay','「我不走。要走一起走。」'))return;
 if(sx.truck.phase==='gone'&&line(g,'heardWatch','「过了横路就是河岸，再查一趟。」'))return
}
// The collision footprint follows real displacement or deliberate aim only.
// Sample turns as well as their endpoints (especially the long prone footprint).
function r6TurnAllowed(p,delta){
 if(p.tuck||p.vault)return false;
 const n=Math.max(1,Math.ceil(Math.abs(delta)/.035));
 for(let i=1;i<=n;i++){
  const y=p.yaw+delta*i/n;
  if(bodyBlockedSX(p,p.x,p.z,p.prone,p.crouch,y)||
     p.stance===2&&p.prone<1&&bodyBlockedSX(p,p.x,p.z,1,0,y))return false
 }
 return true
}
function stepSX(){
 if(sxPage||sxHold)return;
 const waiting=sxWait;
 const p=sx.player,dt=SX_STEP;tpsSampleStep(p);sx.tick++;sx.sec=sx.tick/30;sx.time=940+sx.tick/90;
 if(D24BANK)westClock24(sx);
 const occupiedBefore=D24BANK&&sx.river.phase==='warning'&&occupiesBreach24(sx);
 function key(c){return Number(sxKeys.has(c))}
 let f=key('KeyW')-key('KeyS')+sxAxis[1],side=key('KeyD')-key('KeyA')+sxAxis[0],m=Math.hypot(f,side);
 p.view+=dt*1.94*(key('ArrowLeft')-key('ArrowRight'));
 p.pitch=clamp(p.pitch+dt*(key('ArrowDown')-key('ArrowUp'))*(r6Prefs.invert?-1:1),-.78,1);
 if(m>.1){if(sxWait)noteSX('停止等候 · 继续走',1.8);sxWait=0;cancelAidSX();if(key('ShiftLeft')||key('ShiftRight'))sxFocus=false}
 if(p.vault){
  p.vault=Math.min(1,p.vault+dt/.96);let k=sm(0,1,p.vault);
  p.x=mix(p.srcX,p.destX,k);p.z=mix(p.srcZ,0,k);p.lift=sin(k*PI)*.96;m=0;
  if(p.vault>=1){p.vault=0;p.lift=0}
 }
 p.dive=Math.max(0,p.dive-dt);p.damage=Math.max(0,p.damage-dt*.95);
 p.recoil=Math.max(0,p.recoil-5*dt);p.cool=Math.max(0,p.cool-dt);
 let approach=(v,t,r)=>v+clamp(t-v,-r*dt,r*dt);
 // Prone side/back steps translate the long footprint like the existing
 // strafe animation. Only an active crawl or aim can steer it.
 const low=p.prone>.5;
 if(low&&!p.tuck&&!p.vault&&(m>.1||sxAim||sxMouse||p.recoil>.25)){
  const turn=clamp(vAngle(p.view-p.yaw),-dt*3.1,dt*3.1);
  if(r6TurnAllowed(p,turn))p.yaw+=turn
 }
 p.prone=approach(p.prone,+(p.stance===2),p.dive?3.7:1.35);
 p.crouch=approach(p.crouch,+(p.stance===1),2.8);p.crouch=Math.min(p.crouch,1-p.prone);
 if(m>.1&&p.stance===0&&p.energy>2&&(key('ShiftLeft')||key('ShiftRight')))tpsDropAim();
 p.aim=approach(p.aim,+((sxAim||sxMouse||p.recoil>.25)&&!p.wrap&&!p.press&&!p.dive&&!p.vault),6);
 let run=m>.1&&(key('ShiftLeft')||key('ShiftRight'))&&p.energy>2&&p.stance===0&&p.aim<.2;
 p.run=approach(p.run,+!!run,6);
 let speed=(2.88+2.46*p.run-1.11*p.crouch-1.76*p.prone)*(1-.33*p.aim)*(p.energy<9?.7:1)*(p.pain>.7?.81:1);
 if(m>1){f/=m;side/=m}if(m<=.1)f=side=0;
 if(p.dive>.25){f=1;side=0;speed=3.8}
 if(p.stance===2&&p.prone<1&&!p.dive){f=0;side=0}
 if(p.tuck){
  f=side=0;
  p.x=mix(p.x,p.tuck.x,.61);p.z=mix(p.z,p.tuck.z,.61);
  if(gapSX(p,p.tuck)<.007){p.x=p.tuck.x;p.z=p.tuck.z;p.tuck=null}
 }
 let px=p.x,pz=p.z;
 if(!p.vault&&!(p.stance===2&&p.prone<1&&bodyBlockedSX(p,p.x+sin(p.view)*f*dt*speed,p.z+cos(p.view)*f*dt*speed,1,0)))moveSX(p,(sin(p.view)*f-cos(p.view)*side)*dt*speed,(cos(p.view)*f+sin(p.view)*side)*dt*speed);
 let moved=Math.hypot(p.x-px,p.z-pz)>dt*.045;
 const aiming=(sxAim||sxMouse||p.recoil>.25)&&!p.wrap&&!p.press&&!p.dive;
 // Interacting is an explicit facing intent. Latch the direction once,
 // so a later glance cannot rotate an occupied footprint.
 const job=m6Job?.owner===sx&&!m6Job.npc?m6Job:null;
 if(job&&job.heading==null)job.heading=p.view;
 if(!p.vault&&!p.tuck&&(!low&&(aiming||moved)||job)){
  const goal=aiming?p.view:moved&&!low?Math.atan2(p.x-px,p.z-pz):job.heading;
  const rate=dt*(p.prone>.5?3.1:aiming?21:10.8);
  const change=clamp(vAngle(goal-p.yaw),-rate,rate);
  if(r6TurnAllowed(p,change))p.yaw+=change
 }
 p.move=approach(p.move,moved?Math.min(1,m):0,7);p.forward=f;p.strafe=side;
 p.noise-=dt;
 if(moved&&p.noise<=0){
  p.noise=.5-.18*p.run+.4*p.prone;soundSX(p.prone>.5?'rustle':'step');
  noiseSX(p,p.run>.35?17:p.prone>.5?1.9:p.crouch>.45?4.1:8.4,'step')
 }
 if(run&&!moved)run=false;
 p.energy=clamp(p.energy+dt*(run?-10:moved?.34:2),0,100);
 const wet=p.z>33&&p.z<35.7&&heightSX(p.x,p.z)<-1||D24BANK&&riverWet24(p);
 p.cold=clamp(p.cold+dt*(wet?.014:sx.bag.coat?-.032:-.004),0,1);
 p.pain=clamp(p.pain+dt*(p.bleed?.08:run?.019:-.017),p.bound?.035:.27,1);
 if(p.wrap&&(p.wrap+=dt/3.45)>=1){
  p.wrap=0;p.bound=true;p.bleed=0;p.pain=.08;sx.bag.roll--;p.hp=Math.min(76,p.hp+13);noteSX('左臂扎紧了 · 还得省着用力')
 }
 if(p.press&&(p.press+=dt/4.1)>=1){p.press=0;p.bleed=0;p.pain=.32;noteSX('暂时压住了出血')}
 if(SX_GOODS)tickGoodsSX(p,dt,run,moved,wet);
 if(p.bleed&&!p.press&&!p.wrap)p.hp=Math.max(0,p.hp-dt*.53);
 if(D24BANK)releaseSpan24(sx,occupiedBefore);
 dynamicSX(sx);
 for(let e of sx.units)senseSX(e,p,dt);
 tickDutySX(sx,dt);dynamicSX(sx);
 m6Tick(dt,m>.1||moved);if(m6Job)dynamicSX(sx);
 if(sxWait&&(sx.tick>=sxWait||dangerSX()||sx.units.some(e=>idleAbleSX(e)&&gapSX(e,p)<5.5)))sxWait=0;
 if(waiting&&!sxWait&&(dangerSX()||sx.units.some(e=>idleAbleSX(e)&&gapSX(e,p)<5.5))){
  sxHold=true;eventSX('wakeAlarm',p.hp);soundSX('alarm')
 }
 if(SX_LOOK){if(sx.tick%6===0){watchYardSX();watchHaul24(sx)}}
 if(waiting&&!sxWait&&!sxHold&&sxTipTime<=0)noteSX(waiting<=sx.tick?'等了半小时 · '+timeSX():'有动静，停止等候 · '+timeSX(),2.8);
 else if(sx.tick%15===0)hearWorkSX();
 if(!SX_LOOK&&sx.tick%251===0&&sx.truck.phase==='parked')soundSX('metal');
 if(sx.tick%379===6)soundSX('far');
 if(D24BANK)riverStep24();
 if(p.hp<=0)panelSX('dead');
 else if(!D24BANK&&sx.time>=1140)panelSX('dusk');
 else if(sx.sec-sxStamp>=36&&!sxWait&&sx.tick%30===0)saveSX()
}
