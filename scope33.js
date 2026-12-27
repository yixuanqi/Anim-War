// Scoped observations are per sighting. Only learned techniques, patrol
// districts and a pending withdrawal belong to the current journey.
const reticle33={
 run:null,watch:null,observed:false,seconds:0,probe:0,quiet:0,
 relax:0,exhale:0,distance:0
};
const scopePosts33=[['村道',0,-4],['农舍',14,-2],['风车岭',-23,-24],['双溪桥',7,-45],['西谷看守营',YARD32.x,YARD32.z],['松林',-38,-149],['公路检查站',0,-149],['东沟',37,-149]];
function scopeDistrict33(e){
 const d=([,x,z])=>Math.hypot(e.x-x,e.z-z);
 return scopePosts33.reduce((best,p,i)=>d(p)<d(scopePosts33[best])?i:best,0)
}
function scopeRank33(){
 return combat.weapon===2&&!combat.range&&!drill32&&!isDead32()?skills33().sniper:0
}
function scopeTip33(){
 const {sniper,aim}=skills33(),places=(aim.posts||[]).map(i=>scopePosts33[i][0]).join('、');
 if(!sniper)return '换上狙击步枪，停稳后开镜跟住 20 米外的狼兵 1.5 秒。无需开枪。';
 if(sniper===1)return aim.pending?'远射已命中。脱离追击和搜索，在野外保持安全 3 秒。':
   '开镜命中 20 米外的狼兵，再脱离危险 3 秒。蹲伏和屏息能稳住准星。';
 if(sniper===2){
  const next=aim.posts?.length>=2?'两处远射已完成。':'在另一巡区完成 20 米外的开镜射击。';
  return '已命中 '+places+'。'+next+(aim.relocated?'':'射后离开原地 6 米，脱险 3 秒。')
 }
 return '已掌握镜内估距和快速换气。下方读数是观察时的估计距离，随目标移动会改变。'
}
// Capture this alongside the two frozen shot rays, not after recoil or
// movement. Two guards drawn to one location count as a single district.
function scopeShot33(field){
 const c=combat,e=field?.result.enemy;
 if(!e||field.blocked||c.weapon!==2||!c.aim||!c.glass||c.zoom<.95||
    drill32||c.range||life.field31.captive||gapTo(e)<20)return null;
 return {id:e.id,district:scopeDistrict33(e),x:player.x,z:player.z,trek:life.trek,captures:life.field31.captures}
}
function scopeHit33(shot){
 const hit=combat.lastShot;
 if(!shot||hit.enemy!==shot.id||!hit.damage||isDead32()||combat.range||drill32)return;
 const s=skills33();
 if(s.sniper===3)return;
 const a=s.aim;
 a.posts??=[];a.targets??=[];
 if(!a.targets.includes(shot.id)&&!a.posts.includes(shot.district)){
  a.posts.push(shot.district);a.targets.push(shot.id)
 }
 if(!a.relocated||!a.disengaged){
  a.pending=shot;reticle33.quiet=0;
  note3('远射命中 · 离开原地 6 米，脱险 3 秒',2.6)
 }
}
// Observation allows a little framing room for a walking target. Verify a
// real line of sight through the same solid meshes as a shot. No aim assist.
function scopeTarget33(){
 const dir=camera.getWorldDirection(V()),eye=camera.position.clone().addScaledVector(dir,combat.eyeDistance);
 let best=null,end=null,nearest=Infinity;
 for(const e of front31.ai.units){
  if(e.hp<=0||!front31.actors[e.id].actor.root.visible)continue;
  const delta=V(e.x,e.y+1.55,e.z).sub(eye),depth=dir.dot(delta);
  if(depth<=0||depth>=nearest)continue;
  const miss=delta.clone().addScaledVector(dir,-depth);
  if(Math.hypot(miss.x,miss.z)>.83||Math.abs(miss.y)>1.38)continue;
  delta.y-=clamp(miss.y,-.52,.44);
  nearest=depth;best=e;end=delta
 }
 if(!best)return null;
 const d=end.length();
 return trace3(eye,end.normalize(),d+.5).enemy===best?best:null
}
function scopeBreath33(){
 if(!audioCtx||!noise||!bus||!params.sound||audioCtx.state!=='running')return;
 const n=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),v=audioCtx.createGain(),t=audioCtx.currentTime;
 n.buffer=noise;f.type='bandpass';f.Q.value=.82;
 f.frequency.setValueAtTime(1250,t);f.frequency.exponentialRampToValueAtTime(510,t+.61);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.16,t+.095);
 v.gain.exponentialRampToValueAtTime(.0001,t+.66);
 n.connect(f).connect(v).connect(bus);n.start(t,Math.random());n.stop(t+.68)
}
function resetWatch33(){
 Object.assign(reticle33,{watch:null,observed:false,seconds:0,distance:0,probe:0})
}
function tickScope33(dt){
 drawCover353(dt);
 const c=combat,r=reticle33;
 if(r.run!==run32){
  resetWatch33();Object.assign(r,{run:run32,quiet:0,relax:0,exhale:0})
 }
 const open=!c.range&&!drill32&&!isDead32()&&!life.field31?.captive;
 const shown=open&&c.weapon===2&&c.glass&&gunReady()&&!routePlan;
 const hud=$('#scopeData33');
 if(hud.hidden===shown){
  hud.hidden=!shown;
  $('#combatHUD').classList.toggle('sight33',shown)
 }
 if(!shown&&r.watch)resetWatch33();
 if(!open){r.quiet=0;return}
 const s=skills33(),a=s.aim;
 if(a.pending&&life.field31.captures!==a.pending.captures){delete a.pending;r.quiet=0}
 const awakeNow=dt>0&&!document.hidden&&!locked()&&active;
 if(awakeNow&&a.pending&&!indoors()){
  const p=a.pending;
  r.quiet=fieldDanger31()||front31.ai.units.some(e=>e.hp>0&&e.sees&&e.mode==='suspect')?0:r.quiet+dt;
  if(r.quiet>=3){
   const shifted=life.trek-p.trek>=6&&gapTo(p)>=6;
   if(!a.disengaged||shifted){
    a.disengaged=true;
    if(shifted){a.relocated=true;delete a.pending}
    remember()
   }
  }
 }
 if(shown&&awakeNow){
  const still=c.aim&&c.zoom>=.95&&motion.move<.24&&!c.winded&&!c.boltDelay&&c.boltU<0&&c.reloadU<0;
  // Throttle expensive world rays, but verify the final sample live.
  if((r.probe-=dt)<=0||!r.observed&&r.seconds+dt>=1.5-1e-6){
   const target=scopeTarget33();
   if(r.watch!==target){resetWatch33();r.watch=target}
   r.probe=.11;r.distance=target?gapTo(target):0
  }
  const tracked=r.watch?.hp>0&&r.distance>=20;
  if(still&&tracked&&!r.observed){
   r.seconds+=dt;
   if(r.seconds>=1.5-1e-6){
    r.observed=true;
    scout33(r.watch);
    if(!s.sniper)learn33('sniper',1)
   }
  }else if(r.observed)r.seconds+=dt;
  else r.seconds=0;
  if(!c.hold&&(life.energy<14||c.winded)&&clock>r.exhale){
   scopeBreath33();r.exhale=clock+1.65
  }
  r.relax=mix(r.relax,c.hold?1:0,1-Math.exp(-dt*8));
  paintScope33(hud,s.sniper,tracked,still)
 }else r.relax=0;
 if(!awakeNow)return;
 if(s.sniper===1&&a.disengaged)learn33('sniper',2);
 else if(s.sniper===2&&a.posts?.length>=2&&a.relocated)learn33('sniper',3)
}
function paintScope33(hud,rank,tracked,still){
 const r=reticle33,c=combat;
 const low=c.winded||life.energy<14||life.water<24||life.health<35;
 const hint=c.winded?'松开屏息，等待换气':c.boltDelay>0||c.boltU>=0?'正在拉栓':c.reloadU>=0?'正在换弹':
  motion.move>=.24?'停稳脚步':!still?'调整瞄准':
  tracked&&!r.observed?'侦察标记　'+Math.min(1.5,r.seconds).toFixed(1)+' / 1.5 秒':
  tracked&&r.observed&&r.seconds<2.65&&skills33().map?'已在地图记下位置':
  !rank?r.watch?'距离不足 20 米':'侦察条件 · 距离 ≥20 米':
  strain34().cold>.28?'手冷 · 靠近火源取暖':strain34().hot>.32?'过热 · 屏息缩短':life.water<24?'口渴 · 喝水有助稳定':life.energy<14?'疲惫 · 屏息缩短':
  life.health<35?'虚弱 · 热食有助恢复':c.hold?'屏息　'+(c.breath*holdSeconds34()).toFixed(1)+' 秒':
  c.fatigue>.18?'奔跑后 · 等呼吸平复':rank>=2&&motion.low>.72?'蹲伏 · 稳定':'呼吸';
 hud.dataset.tone=low?'low':tracked&&!r.observed?'track':c.hold?'calm':'normal';
 hud.dataset.rank=rank;
 const fraction=tracked&&!r.observed?r.seconds/1.5:c.breath;
 hud.style.setProperty('--full33',Math.round(100*fraction)+'%');
 const spread=(1-r.relax)*(4.6+2.2*cos(clock*2.72));
 hud.style.setProperty('--open33',spread.toFixed(1)+'px');
 put('#scopeHint33',hint);
 const estimate=$('#scopeEstimate33');
 estimate.hidden=rank<3||!r.watch||r.watch.hp<=0;
 if(!estimate.hidden)put('#scopeEstimate33','约 '+Math.max(1,Math.round(r.distance/2)*2)+' 米')
}
