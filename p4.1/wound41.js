// A temporary field dressing only comes loose on the injured start.
// Strain is measured in seconds of actual running, independent of game hours.
function initWound41(hp){
 const injured=hp===34;
 if(injured)Object.assign(life,{health:55,energy:65});
 ridge41.wound={injured,stable:false,strain:0,tight:false,trek:life.trek,run:0}
}
function tickWound41(dt){
 const w=ridge41.wound;
 if(!w?.injured||w.stable||life.bleeding||ridge41.status!=='play'||locked()||!active||dt<=0)return;
 // Ignore input against walls and the fading run animation after releasing sprint.
 const moving=motion.stepping&&life.trek-w.trek>.25*dt;
 const running=moving&&motion.run>.4&&motion.run>=w.run;
 w.trek=life.trek;w.run=motion.run;
 w.strain=clamp(w.strain+dt*(running?1:moving?-2:-3),0,10);
 if(w.strain>=6)w.tight=true;
 else if(w.strain<=4)w.tight=false;
 if(w.strain>=10)life.bleeding=true // tickLife owns all blood loss.
}
function settleWound41(){
 const w=ridge41.wound;
 if(w?.injured){w.stable=true;w.strain=0;w.tight=false}
}
function woundInfo41(){
 const w=ridge41.wound;
 if(life.bleeding){
  if(!getQty('bandage')){
   if(ridge41.aid&&!ridge41.aid.taken)return {label:'流血',warning:'绷带耗尽 · 晒场可能有补给',hint:'生命正缓慢下降，可去晒场找蓝色急救包。'};
   return {label:'流血',warning:'仍在流血 · 尽快赶到蓝白旗',hint:'绷带用完了，生命会缓慢下降，沿掩体尽快赶到蓝白旗。'}
  }
  const button=pointer351.desktop?'按 B 包扎':'点绷带包扎';
  return {label:'流血',warning:task?.kind==='bandage'?'':'正在流血 · '+button,hint:'走停都不能止血，找好掩体再用绷带包扎。'}
 }
 if(!w?.injured)return {label:'生命',warning:'',hint:'受重伤流血时，用绷带止血。'};
 if(w.stable)return {label:'已包扎',warning:'',hint:'旧伤已包扎稳妥，可以放心奔跑。'};
 if(w.tight)return {label:'伤口绷紧',warning:'伤口绷紧 · 改走或停下',hint:'再跑会流血，停步或走一段，等伤口放松。'};
 return {label:'旧伤',warning:'',hint:'旧伤只做了临时包扎，短跑后走几步，别一直奔跑。'}
}
