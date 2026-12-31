// Compiled into the valley module only. The host owns time, body and sequencing.
// The two marked sections come from the verified R7.1 overlay. No output-page patching.
const advanceValley = parent.WarSystems.makeStep({
  blocked:()=>sxPage||sxHold,
  sample:tpsSampleStep,
  before(d){
    const waiting=sxWait;
    westClock24(d);
    return {waiting,occupied:d.river.phase==='warning'&&occupiesBreach24(d)};
  },
  move(d,p,dt){
    /* R71_MOTION */
    const wet=p.z>33&&p.z<35.7&&heightSX(p.x,p.z)<-1||riverWet24(p);
    return {moved,run,wet,active:m>.1||moved};
  },
  survival(d,p,dt,motion){
    parent.WarSystems.stepBody(p,d.bag,dt,motion,noteSX,tickGoodsSX);
  },
  map(d,{occupied}){
    releaseSpan24(d,occupied);
    dynamicSX(d);
  },
  ai(d,p,dt){
    for(const unit of d.units)senseSX(unit,p,dt);
    tickDutySX(d,dt);
    dynamicSX(d);
  },
  events(d,p,dt,{active},{waiting}){
    m6Tick(dt,active);
    if(m6Job)dynamicSX(d);
    /* R71_PERCEPTION */
    riverStep24();
  },
  finish(d,p){
    if(p.hp<=0)panelSX('dead');
    else if(d.sec-sxStamp>=36&&!sxWait&&d.tick%30===0)saveSX();
  }
});
function stepSX(){advanceValley(sx)}
function offerHandoff(){
  if(study24!=='chapter')return;
  if(sx.player.bleed){
    sxPanel.querySelector('aside').textContent='左臂在流血。先回河谷包扎或按压止血，再辨认岔路。';
    return;
  }
  const aside=sxPanel.querySelector('aside');
  aside.textContent='进入教堂后将离开河谷。也可先折返，准备好再来。';
  for(const [id,text] of [['rehearse','仅看文字推演'],['handoff','走进教堂后院']]){
    const b=document.createElement('button');
    b.id=id;b.textContent=text;
    b.onclick=event=>{
      event.stopPropagation();
      if(!validSX(sx)||pursuedSX())return;
      parent.WarSystems.handoff(window,JSON.stringify(sx),study24,id==='handoff');
    };
    sxPanel.querySelector('footer').prepend(b);
  }
}
