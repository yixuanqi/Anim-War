// P4.1-D1. A reaction cue is not a target marker. Off-screen directions come
// from a confirmed line of sight / an actual aim, never from a search path.
// Hits and footsteps keep the original world bearing. For active contact
// use the last known point so walking past a sentry does not reverse the HUD.
// Never poll a hidden guard's current position to update a stored contact.
function newWarning41(){
 return {known:new Map(),lastRound:null,lastHurt:null,firstSee:null,firstAim:null,firstRound:null,firstHurt:null}
}
function threatAngle41(e){return Math.atan2(player.x-e.x,player.z-e.z)}
function sector41(angle){
 const i=(Math.round(vAngle(angle-rig.rot)*4/PI)+8)%8;
 return ['↑ 前方','↖ 左前','← 左侧','↙ 左后','↓ 后方','↘ 右后','→ 右侧','↗ 右前'][i]
}
function rememberPost415(m,e){
 m.x=e.x;m.z=e.z;m.angle=threatAngle41(e);m.noted=ridge41.elapsed
}
function noteContact41(){
 const w=ridge41.warning,t=ridge41.elapsed;
 if(!w)return;
 for(const e of front31.ai.units){
  if(!e.present41||e.hp<=0||!e.sees){w.known.delete(e.id);continue}
  if(w.firstSee===null)w.firstSee=t;
  let m=w.known.get(e.id);
  if(!m){m={aim:false,hot:false};w.known.set(e.id,m)}
  const hot=e.hot,aim=e.mode==='aim'&&(e.windup>0||e.burst41>0);
  if(hot&&!m.hot||aim&&!m.aim)rememberPost415(m,e);
  if(hot&&!m.hot)m.since=t;
  if(aim&&w.firstAim===null)w.firstAim=t;
  m.hot=hot;m.aim=aim
 }
}
function noteRound41(e,struck,loss){
 const w=ridge41.warning;
 if(!w||!e.present41||ridge41.status!=='play')return;
 const t=ridge41.elapsed,angle=threatAngle41(e);
 w.firstRound??=t;w.lastRound={t,angle};
 const m=w.known.get(e.id);
 if(m)rememberPost415(m,e);
 if(struck){w.firstHurt??=t;w.lastHurt={t,angle,loss};w.hurtSide415=sector41(angle)}
}
function chooseWarning41(e,visible,d){
 const w=ridge41.warning,m=w?.known.get(e.id);
 if(!e.present41||e.hp<=0)return null;
 const hot=e.sees&&e.hot;
 // Sound-only investigations and undetected searches provide no live compass.
 if(!visible&&!hot&&!(e.sees&&e.mode==='suspect'))return null;
 const code=guardInfo41(e),r=e.duty41;
 if(visible&&hot&&m)rememberPost415(m,e);
 const recent=hot&&m?.angle!=null&&ridge41.elapsed-m.noted<=2.5&&gapTo(m)>.5;
 const facing=visible?sector41(threatAngle41(e)):recent?sector41(threatAngle41(m)):'';
 const cue=(stage,rank,title,sub,amount=0,tone='red')=>({
  id:e.id,stage,score:rank-d*.001,title:(facing?facing+'  ':'')+title,sub,amount,tone
 });
 if(hot&&e.mode==='aim'){
  if(e.burst41>0)return cue('burst',105,'机枪扫射','回到硬掩体后',1);
  if(e.windup>0){
   const seconds=(1-e.windup)*(r?.aim||(1.25+e.id*.1));
   // Prioritise the shortest windup. Do not promise an exact time to hit.
   return cue('aim',100-Math.max(seconds,e.cooldown),r===weapon41.belt?'机枪架起':'正在瞄准',
    visible?code.label+' · 找掩体':'横移，切断视线',e.windup)
  }
  if(e.cooldown>(r?.aim||0)){
   if(!visible)return null;
   const pause=cue('cooldown',50,'火力间歇',code.label+' · 注意下一发',0,'amber');
   // Never label a second direction as the origin of that last round.
   pause.title=code.label+' · 火力间歇';pause.sub='观察下一次举枪';return pause
  }
 }
 if(hot){
  const report=r===weapon41.watch&&e.signal41>0;
  return cue('confirm',report?76:72,report?'观察哨传信':'已被发现',
   report?'离开观察哨视野':'找掩体，切断视线')
 }
 if(e.sees&&e.mode==='suspect')return cue('recognize',60,'正在辨认','蹲下，退到掩体后',e.alert,'amber');
 if(!visible)return null;
 if(e.mode==='search'||e.mode==='suspect')return cue('search',30,'正在搜索','保持安静，离开原地',0,'amber');
 if(e.mode==='patrol')return cue('patrol',10,code.label+' · '+Math.round(d)+' m','观察路线或绕行',0,'calm');
 return null
}
function renderWarning41(f,selected,count,other){
 const w=ridge41.warning,t=ridge41.elapsed,box=$('#alert31');
 let a=selected;
 const passive=!a||a.stage==='patrol';
 if(f.close>0)a={stage:'capture',title:'即将被俘',sub:'拉开距离',amount:f.close/1.8,tone:'red'};
 else if(passive){
  if(f.bootTime41>0&&f.bootAngle41!=null){
   const label=innerHeight<=550?f.bootCue41:'涵洞外的脚步';
   a={stage:'steps',title:sector41(f.bootAngle41)+'  '+label,sub:f.bootCue41,tone:'amber'}
  }
  else if(f.banner>0&&!fieldDanger31()&&!f.ai.units.some(e=>e.hp>0&&e.sees))a={stage:'clear',title:'已脱离交火',sub:'留意周围动静'};
  else if(!count)a={stage:'clear',title:'北坡守军已清除',sub:'按旗标前往接应点'};
  else if(life.field31.cache)a={stage:'cache',title:bearing31(life.field31.cache)+' 遗失装备',sub:'沿金色箱子标记找回物资'}
 }
 const second=other&&other.score>90&&a===selected&&a.score>90?other:null;
 box.dataset.other=second?String(second.id):'';
 box.hidden=!a;
 box.dataset.actor=a?.id==null?'':String(a.id);
 box.dataset.stage=a?.stage||'quiet';
 box.dataset.tone=a?.tone||'calm';
 // Derive rescue advice only from the warning already shown to the player.
 // A second incoming direction takes precedence over a contextual hint.
 const offer=$('#assist41');
 const risk=offer.dataset.offer==='rescue'&&!offer.hidden&&a?.stage==='aim';
 offer.dataset.risk=risk?'aim':'';
 put('#state31',a?.title||'');
 put('#tip31',second?'另有 '+second.title:risk?'先换位 · 中枪会中断救助':(a?.sub||''));
 const amount=clamp(a?.amount||0,0,1);
 $('#gauge31').hidden=amount<=0;$('#level31').style.width=(100*amount).toFixed(1)+'%';
 const hit=$('#impact31'),hurt=$('#wound31');
 hit.hidden=f.hit<=0;
 if(!hit.hidden)put('#impact31',f.flashText);
 const h=w?.lastHurt,r=w?.lastRound;
 const hurtNow=h&&t-h.t<1.5,shotNow=r&&t-r.t<1.1;
 hurt.hidden=!hurtNow&&!shotNow;
 hurt.dataset.shot=hurtNow?'hit':shotNow?'near':'quiet';
 put('#wound31',hurtNow?sector41(h.angle)+' 来火  −'+h.loss:shotNow?sector41(r.angle)+' 来火':'')
}
