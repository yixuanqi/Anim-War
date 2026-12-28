// Opt-in, ephemeral QA session. No listeners, overlay or scene queries in play.
const debugFrame353=typeof location!=='undefined'&&!studioMode351&&
 new URLSearchParams(location.search).get('debug353')==='1'?makeDiagnostics353():null;
function makeDiagnostics353(){
 const surface=document.createElement('canvas'),ctx=surface.getContext('2d');
 const box=document.createElement('section'),toggle=document.createElement('button');
 const body=document.createElement('div'),next=document.createElement('button');
 const stats=document.createElement('div'),shot=document.createElement('div');
 const badge=document.createElement('div'),legend=document.createElement('div');
 surface.id='rays353';surface.setAttribute('aria-hidden','true');
 surface.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:3;pointer-events:none';
 box.id='debug353';box.setAttribute('aria-label','感知与射界检查');
 box.style.cssText='position:fixed;right:var(--edge);top:clamp(94px,17vh,146px);max-width:calc(100vw - 2 * var(--edge));z-index:3;background:#20322eef;color:#fff8da;box-shadow:0 2px 10px #19180955;border:1px solid #e1d3a58f;border-radius:13px;font:600 12px/1.6 system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none';
 body.style.cssText='padding:0 12px 10px;white-space:pre-line;min-width:216px';
 for(const btn of [toggle,next]){
  btn.style.cssText='justify-content:space-between;width:100%;padding:7px 12px;pointer-events:auto';
  btn.type='button'
 }
 next.style.cssText+=';padding:4px 0;border-block:1px solid #f4e7bc3b;color:#c9eab4';
 stats.style.cssText='padding:5px 0';shot.style.color='#ffd586';
 badge.style.color='#b5e9ff';legend.style.cssText='font-size:11px;color:#e3e6d4;padding-top:3px';
 legend.textContent='眼线实线通、虚线挡  ·  紫圈为记忆点';
 box.append(toggle,body);body.append(next,stats,shot,badge,legend);
 document.body.append(surface,box);
 const sourceNames={visual:'目击',step:'脚步',gun:'枪声',ally:'友军枪声',report:'通报',lure:'投石',
  impact:'弹着',camp:'营火',hit:'受击',casualty:'倒地同伴',window:'窗栓落地'};
 const modes={patrol:'巡逻',suspect:'辨认',search:'搜索',chase:'追击',aim:'瞄准',down:'倒地'};
 const jobs={approach:'前往查探',flank:'侧翼',observe:'观察',scan:'扫视',hold:'守角',angle:'换位'};
 const reasonNames={muzzle:'枪口被挡',cover:'途中受阻',intercept:'角色截获',direct:'直达',miss:'打空'};
 const pos=p=>p.x.toFixed(1)+' / '+p.z.toFixed(1);
 const pct=f=>Math.round(f*100)+'%';
 let folded=innerWidth<680||innerHeight<530,selected=-1,elapsed=1,shown=false;
 box.hidden=true;
 function present(){
  body.hidden=folded;surface.hidden=folded||box.hidden;
  toggle.textContent=folded?'诊断  ＋  F8':'感知检查　·　临时档　−  F8';
  toggle.setAttribute('aria-expanded',String(!folded));elapsed=1
 }
 function cycle(){
  const ids=[-1,...front31.ai.units.filter(e=>e.hp>0).map(e=>e.id)];
  selected=ids[(ids.indexOf(selected)+1)%ids.length];
  folded=false;present()
 }
 toggle.onclick=()=>{folded=!folded;present()};
 next.onclick=cycle;
 window.addEventListener('keydown',ev=>{
  if(!readied||ev.repeat||box.hidden||!['F8','F9'].includes(ev.code))return;
  ev.preventDefault();ev.stopPropagation();
  if(ev.code==='F9')cycle();else toggle.onclick()
 },true);
 present();
 // Keep the coordinates in CSS pixels at all render quality levels.
 function project(p){
  const v=p.clone().project(camera);
  if(!(v.z>=-1&&v.z<=1))return null;
  return [innerWidth*(1+v.x)*.5,innerHeight*(1-v.y)*.5]
 }
 function ring(p,color,r=5){
  const point=project(p);if(!point)return;
  ctx.beginPath();ctx.arc(...point,r,0,TAU);ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()
 }
 function line(a,b,color,dashed=false){
  const start=project(a),end=project(b);if(!start||!end)return;
  ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(...end);
  ctx.setLineDash(dashed?[6,4]:[]);
  ctx.lineWidth=1.8;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([])
 }
 function plotGuard(){
  let e=front31.ai.units[selected];
  if(!e?.hp){
   selected=-1;
   for(const other of front31.ai.units)if(other.hp>0&&(!e?.hp||gapTo(other)<gapTo(e)))e=other
  }
  if(!e?.hp){next.textContent='无存活守卫';stats.textContent='';return}
  const eye=V(e.x,e.y+1.89,e.z),chest=playerPoint31();
  const head=V(player.x,player.y+1.94-.52*motion.low,player.z);
  const dx=player.x-e.x,dz=player.z-e.z,d=Math.hypot(dx,dz);
  const angle=Math.abs(vAngle(Math.atan2(dx,dz)-e.yaw-e.gaze))*180/PI;
  const trace=p=>{
   const open=vision353(eye,p);
   line(eye,p,open?'#97ffe3':'#ff9971',!open);
   return open
  };
  ring(eye,'#97ffe3');
  line(eye,eye.clone().add(V(2*sin(e.yaw+e.gaze),0,2*cos(e.yaw+e.gaze))),'#fff');
  const torso=trace(chest);
  const label=open=>open?'通':'挡';
  let rays='头 '+label(trace(head))+'　胸 '+label(torso);
  if(!torso&&d>.1){
   const side=k=>label(trace(V(player.x+k*dz,player.y+1.43-.39*motion.low,player.z-k*dx)));
   rays+='　肩 '+side(.22/d)+side(-.22/d)
  }
  const target=V(e.lastX,floorAt(e.lastX,e.lastZ)+.13,e.lastZ);
  if(e.memory>0){line(eye,target,'#e4baff',true);ring(target,'#e4baff',7)}
  next.textContent=(selected<0?'最近 ':'选定 ')+'#'+e.id+'　'+gapTo(e).toFixed(1)+' m　'+angle.toFixed(0)+'°　切换 F9';
  stats.textContent=[
   [modes[e.mode],sourceNames[e.source]||e.source||'无新线索',jobs[e.subtask],e.hot?'敌对':''].filter(Boolean).join(' · '),
   '视距 '+(e.reach??0).toFixed(1)+' m　暴露 '+pct(e.exposure),
   '警觉 '+pct(e.alert)+'　蓄力 '+pct(e.windup),
   rays+'　'+(e.sees?'已目视':'未目视'),
   '记忆 '+(e.memory>0?pos(target)+'　'+e.memory.toFixed(1)+' s':'—'),
   '兔兵 '+pos(player)
  ].join('\n')
 }
 function plotWeapon(){
  if(!gunReady()||routePlan){shot.textContent='';badge.textContent='';return}
  const dir=camera.getWorldDirection(V()),sight=sightTrace3(dir,115);
  const preview=fieldShot3(sight,dir),from=muzzleWorld(),p=preview.result.p;
  const shoulder=hero.position.clone();shoulder.y+=1.13-.26*motion.low;
  const color=preview.blocked?'#ff9850':'#ffdb78';
  if(preview.segment==='barrel')line(shoulder,from,color);
  line(preview.segment==='barrel'?from:shoulder,p,color);
  ring(sight.p,'#b5e9ff',8);ring(p,color,4);
  const range=a=>a.kind==='air'?'—':from.distanceTo(a.p).toFixed(2)+' m';
  shot.textContent='首碰 '+range(preview.result)+'　'+(reasonNames[preview.reason]||preview.reason);
  badge.textContent='准星 '+range(sight)+'　'+(sight.enemy?'#'+sight.enemy.id:sight.kind==='air'?'远空':'地物');
  if(combat.lastShot&&combat.shotTime>0){
   ring(combat.lastShot.pt,'#fff',11);
   badge.textContent+='\n上发 '+combat.lastShot.dist.toFixed(2)+' m　伤害 '+combat.lastShot.damage
  }
 }
 return dt=>{
  const visible=!(indoors()||inBarn32()||combat.range||pointerMenu351()||document.hidden);
  if(visible!==shown){shown=visible;box.hidden=!visible;present()}
  if(!visible||folded)return;
  elapsed+=dt;
  if(elapsed<1/30)return;
  elapsed=0;
  if(surface.width!==innerWidth||surface.height!==innerHeight){
   surface.width=innerWidth;surface.height=innerHeight
  }else ctx.clearRect(0,0,innerWidth,innerHeight);
  ctx.shadowColor='#1a1321';ctx.shadowBlur=3;
  plotGuard();plotWeapon()
 }
}
