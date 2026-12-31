import {makeStage} from './stage.mjs';
import {opening} from './intro.mjs';
import {actor} from './actors.mjs';
import {sound,mute} from './sound.mjs';
import {act,getChapter} from '../core/campaign.mjs';
import {makeStep,clock,HZ,advanceWorld} from '../core/simulation.mjs';
import {recordStep,applyStride,follow} from '../core/march.mjs';
import {wrapField} from '../core/field.mjs';
import {buildC1} from '../chapters/c1-map.mjs';
import {buildC2} from '../chapters/c2-map.mjs';
const el=id=>document.getElementById(id);
const {sin,cos,atan2,hypot,PI,abs,min,max}=Math;
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>max(a,min(b,v));
const value=x=>typeof x==='function'?x():x;
const put=(id,t)=>{if(el(id).textContent!==t)el(id).textContent=t};
let stop=null;
export function closeField(){stop?.();stop=null;el('field').hidden=true;window.fieldRead=()=>null}
export function visit({s,local,write,leave,next,ask,restore,started,preferences}){
  closeField();
  const host=el('field'),canvas=el('world'),interact=el('interact');
  host.hidden=false;host.classList.remove('cinema');
  for(const id of ['notes','shotPane','interact'])el(id).hidden=true;
  for(const id of ['notice','mark','subtitle'])put(id,'');
  const stage=makeStage(canvas,s?.world.tick||1),{root,T,camera,walls}=stage;
  const events=new AbortController(),listen=(item,name,cb)=>item.addEventListener(name,cb,{signal:events.signal});
  const held=new Set(),stick={x:0,z:0};
  let dragging=null,anchored=null;
  function release(){
    held.clear();stick.x=stick.z=0;dragging=anchored=null;
    el('stick').firstElementChild.style.transform='';
  }
  let disposed=false,loop,cut=null,active=false,reading=false,timer=0,err=false;
  let last=performance.now(),bucket=0;
  function resetClock(){last=performance.now();bucket=0}
  function finish(){
    if(!cut)return;
    const f=cut;cut=null;
    host.classList.remove('cinema');el('shotPane').hidden=true;
    try{f.finish?.();resetClock();f.resolve()}catch(e){f.reject(e)}
  }
  stop=()=>{
    disposed=true;cancelAnimationFrame(loop);events.abort();stage.dispose();
    release();host.classList.remove('cinema');
  };
  function say(text){put('subtitle',text)}
  function film(config){
    release();host.classList.add('cinema');el('shotPane').hidden=false;
    return new Promise((resolve,reject)=>{
      cut={...config,t:0,resolve,reject};
      resetClock();cut.frame(0);
    });
  }
  function tell(text,seconds=4){timer=seconds;put('notice',text)}
  function frame(now){
    if(disposed)return;
    const dt=clamp((now-last)*.001,0,.24);last=now;
    if(cut){
      cut.t+=dt;
      cut.frame(min(cut.t,cut.duration));
      if(cut.t>=cut.duration)finish();
    }else if(s&&!active&&!reading&&!err){
      bucket+=dt;
      while(bucket+1e-9>=1/HZ){advance(sim);bucket-=1/HZ}
      hud(dt);orbit(dt);
    }
    stage.draw();loop=requestAnimationFrame(frame);
  }
  listen(el('cutSkip'),'click',finish);
  listen(window,'resize',stage.resize);
  listen(window,'blur',release);
  listen(window,'keydown',e=>{
    if(cut&&['Escape','Space','Enter'].includes(e.code)){e.preventDefault();finish()}
    else if(!s&&cut&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))finish();
  });
  stage.say=say;
  if(!s){
    film(opening(stage)).then(()=>{if(!disposed)started()});
    loop=requestAnimationFrame(frame);return;
  }
  const hero=actor(root,s.bag.coat?0x576659:0x939439,true),p={x:0,z:0,yaw:0};
  const body={...s.hero},bag={...s.bag},points=[],d=local?.d??{};
  let walk=local?.walk??[],step=local?.step??0,heading=local?.heading??PI,pitch=local?.pitch??.215;
  let stride=0,low=local?.low??preferences?.low??false,marker=null,arm=3.92,gesture=0;
  let silenced=local?.muted??preferences?.muted??false;
  const sim={tick:s.world.tick+follow(body,bag,walk),player:body};
  function forMap(story){
    const world={...story.world};
    advanceWorld(world,sim.tick-world.tick);
    return {...story,world};
  }
  const api={...stage,s:forMap(s),d,p,hero,tell,sound,say,film,commit,bag,body,point:a=>points.push(a),
    pad(){applyStride(body,bag,'pad',0);walk.push(['pad',0])},
    mark:(x,z,label)=>{marker=x==null?null:{x,z,label}}};
  const map=(s.chapter==='c1'?buildC1:buildC2)(api);
  const [xmin,xmax,zmin,zmax]=map.bounds;
  const [sx,sz,sy]=map.spawn;
  Object.assign(p,local?{x:local.x,z:local.z,yaw:local.yaw}:{x:sx,z:sz,yaw:sy});
  if(p.x<xmin||p.x>xmax||p.z<zmin||p.z>zmax||map.validate?.()===false)throw Error('地图记录不匹配');
  stage.horizon(map.bounds);
  const carrying=()=>!!map.carrying?.();
  const nearby=()=>points.filter(a=>!a.when||a.when());
  function nearest(){
    let nearest=null,dist=Infinity;
    for(const a of nearby()){
      const h=hypot(p.x-a.x,p.z-a.z);
      if(h<a.r&&h<dist){nearest=a;dist=h}
    }
    return nearest;
  }
  const settings=()=>({low:low&&!carrying(),muted:silenced});
  const snapshot=()=>({x:p.x,z:p.z,yaw:p.yaw,heading,pitch,step,walk,d,...settings()});
  let chain=Promise.resolve(),saved=step;
  function persist(record){
    const item=structuredClone(record);
    chain=chain.then(()=>write(item));return chain;
  }
  function checkpoint(){
    if(map.validate?.()===false)throw Error('拒绝损坏的地图状态');
    saved=step;return persist(wrapField(s,snapshot()));
  }
  async function commit(id){
    const after=act(s,id,{walk});
    const leaving=after.chapter!==s.chapter;
    await persist(leaving?after:wrapField(after,{...snapshot(),walk:[]}));
    saved=step;walk=[];api.s=forMap(after);
    if(!leaving){s=after;Object.assign(body,s.hero)}
  }
  function failed(error){
    if(disposed||err)return;
    err=true;release();
    const msg=error.code==='STALE'?'另一页已保存进度。':'这次未能保存。'+(error.code||error.message);
    put('notice',msg+' 正在恢复最近记录。');
    setTimeout(()=>{if(!disposed)restore(msg)},1400);
  }
  async function use(){
    const a=nearest();
    if(!a||cut||active||reading||err)return;
    active=true;release();
    try{
      if(a.confirm&&!await ask(value(a.confirm)))return;
      await a.run();
      if(api.s.chapter!==s.chapter){next(api.s,settings());return}
      if(carrying())low=false;
      animate(0);orbit(0);hud(0);
      await checkpoint();
    }catch(e){failed(e)}
    finally{active=false;resetClock()}
  }
  async function dress(){
    if(active||cut||err)return;
    if(reading)toggleBook();
    if(carrying())return tell('先在干台放下担架。');
    if(body.bound||body.hp>=body.max)return tell('伤口已处理，省下下一卷吧。');
    if(!bag.roll)return tell(bag.spared?'口袋空了。绒生身边留着那卷纱布。':'没有绷带了，旧布只能用来垫手。');
    active=true;release();
    try{
      if(!await ask('用一卷绷带包扎左臂？剩余 '+bag.roll+' 卷。'))return;
      applyStride(body,bag,'dress',0);walk.push(['dress',0]);
      await checkpoint();
      sound('paper');const yaw=hero.rotation.y;
      // The normal follow camera may have hidden the avatar against a wall.
      // Choose a clear side once so the shot holds steady through the wrap.
      let angle=-p.yaw,radius=0;
      for(const offset of [0,4,3,-3,1,-1,2,-2]){
        const a=-p.yaw+offset*PI/4;
        const room=clearArm(sin(a),cos(a),.9,.24,2.25);
        if(room>radius){angle=a;radius=room}
        if(radius>=2.25)break;
      }
      hero.visible=true;
      stage.shot([p.x+sin(angle)*radius,.9+radius*.24,p.z+cos(angle)*radius],[p.x,.9,p.z],48);
      await film({duration:3.46,frame(t){
        hero.rotation.y=angle-.46;
        hero.userData.walk(0,0,.48,t);
        hero.userData.reach(1,.21,.61,.25);
        hero.userData.reach(-1,.18+.06*sin(t*6),.70+.06*cos(t*6),.28);
        say('左臂扎紧了，接下来得省着用力。');
      },finish(){hero.rotation.y=yaw;orbit(0)}});
    }catch(e){failed(e)}finally{active=false;resetClock()}
  }
  function toggleBook(){
    if(active||cut||err)return;
    reading=!reading;el('notes').hidden=!reading;release();resetClock();
    if(!reading)return;
    const facts=[map.objective(),...s.origin.notes.slice(-2)];
    for(const [id,text] of Object.entries({roster:'接收联上三人都没有签字。',fold:'家书折起后，背面透出“请回话”。',
      receipt:'邮亭已经抄下三行名字。',echo:'轮子停下了，第三声还在。'}))if(s.known.includes(id))facts.push(text);
    if(d.ticket)facts.push('半张车票上留着老柏的话。');
    if(d.rest)facts.push('小槐在干台等我。');
    if(bag.padding)facts.push('横杆上垫一层旧布，肩膀能撑得久些。');
    if(body.bound)facts.push('左臂已包扎。');
    el('dress').hidden=!!(carrying()||body.bound||!bag.roll||body.hp>=body.max);
    el('notes').querySelector('p').textContent=facts.join('\n')+'\n\n生命 '+Math.ceil(body.hp)+' / '+body.max+'　手枪 '+body.ammo+' 发　绷带 '+bag.roll+'　水 '+bag.water+
      '\n\nWASD 行走，拖动或方向键环顾，C 蹲起。靠近物件或同伴按 F。按 Esc 返回。';
  }
  listen(el('dress'),'click',dress);
  listen(el('interact'),'click',use);listen(el('backField'),'click',toggleBook);listen(el('notesButton'),'click',toggleBook);
  listen(el('fieldMenu'),'click',async()=>{
    if(cut||active||err)return;active=true;release();
    try{await checkpoint();leave()}catch(e){failed(e)}
  });
  mute(silenced);put('mute',silenced?'声音 关':'声音 开');
  listen(el('mute'),'click',()=>{
    if(active||cut||err)return;
    silenced=!silenced;mute(silenced);put('mute',silenced?'声音 关':'声音 开');checkpoint().catch(failed);
  });
  listen(window,'keydown',e=>{
    if(active||cut||err||e.ctrlKey||e.metaKey||e.altKey)return;
    if(!e.repeat&&['KeyM','Escape'].includes(e.code)){toggleBook();return}
    if(!e.repeat&&e.code==='KeyB'){dress();return}
    if(reading)return;
    if(!e.repeat&&e.code==='KeyF'){use();return}
    if(!e.repeat&&e.code==='KeyC'&&!carrying()){low=!low;checkpoint().catch(failed)}
    if(e.code.startsWith('Arrow'))e.preventDefault();held.add(e.code);
  });
  listen(window,'keyup',e=>held.delete(e.code));
  listen(canvas,'pointerdown',e=>{
    if(active||cut||reading)return;
    canvas.setPointerCapture(e.pointerId);dragging={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  listen(canvas,'pointermove',e=>{
    if(e.pointerId!==dragging?.id)return;
    p.yaw=wrap(p.yaw+(e.clientX-dragging.x)*.0044);
    pitch=clamp(pitch+(e.clientY-dragging.y)*.0033,-.14,.66);
    dragging.x=e.clientX;dragging.y=e.clientY;
  });
  listen(canvas,'lostpointercapture',()=>{dragging=null});
  const pad=el('stick');
  function touch(e){
    if(anchored!==e.pointerId)return;
    const rect=pad.getBoundingClientRect();
    let x=e.clientX-rect.left-rect.width/2,z=e.clientY-rect.top-rect.height/2;
    const k=max(30,hypot(x,z));stick.x=x/k;stick.z=z/k;
    pad.firstElementChild.style.transform='translate('+stick.x*30+'px,'+stick.z*30+'px)';
  }
  listen(pad,'pointerdown',e=>{anchored=e.pointerId;pad.setPointerCapture(anchored);touch(e)});
  listen(pad,'pointermove',touch);listen(pad,'lostpointercapture',release);
  function clear(x,z){
    if(x<xmin||x>xmax||z<zmin||z>zmax)return false;
    if(walls.some(a=>a.enabled&&abs(x-a.x)<a.w*.5+.29&&abs(z-a.z)<a.depth*.5+.29))return false;
    return !map.canMove||map.canMove(x,z);
  }
  const key=name=>held.has(name)?1:0;
  function motion(_,b,dt){
    step++;
    p.yaw=wrap(p.yaw+dt*1.65*(key('ArrowRight')-key('ArrowLeft')));
    pitch=clamp(pitch+dt*(key('ArrowDown')-key('ArrowUp'))*.82,-.14,.66);
    const x=key('KeyD')-key('KeyA')+stick.x,z=key('KeyS')-key('KeyW')+stick.z;
    const carry=carrying();if(carry)low=false;
    const run=!carry&&!low&&(key('ShiftLeft')||key('ShiftRight'))&&b.energy>.35;
    const v=carry?1.6:low?1.48:run?5.2:3;
    const k=v*dt/max(1,hypot(x,z)),dx=(cos(p.yaw)*x-sin(p.yaw)*z)*k,dz=(sin(p.yaw)*x+cos(p.yaw)*z)*k;
    const ax=p.x,az=p.z;
    if(dx&&clear(ax+dx,az))p.x+=dx;
    if(dz&&clear(p.x,az+dz))p.z+=dz;
    const dist=hypot(p.x-ax,p.z-az);
    if(carry)heading=PI;
    else if(dist>0)heading=wrap(heading+wrap(atan2(p.x-ax,p.z-az)-heading)*.42);
    const mode=carry?'carry':dist===0?'rest':low?'low':run?'run':'walk';
    const lastStep=Math.floor(stride/PI);
    stride+=dist*PI/(run?.82:low?.33:carry?.364:.51);
    if(Math.floor(stride/PI)!==lastStep&&!low)sound('step');
    gesture+=((dist>0?(carry?.69:1):0)-gesture)*.42;
    return mode;
  }
  function animate(dt){
    hero.position.set(p.x,0,p.z);hero.rotation.y=carrying()?PI:heading;
    hero.userData.walk(stride,gesture,low?1:0,step/HZ);
    map.update(dt,step/HZ);stage.light(sim.tick);
  }
  const advance=makeStep({
    blocked:()=>false,before(){},move:motion,
    survival(frame,b,dt,kind){recordStep(walk,kind);applyStride(b,bag,kind)},
    map(){advanceWorld(api.s.world,1)},ai(){},events(frame,b,dt){animate(dt)},
    finish(){
      if(step-saved>=HZ*8)checkpoint().catch(failed);
    }
  });
  function clearArm(dirX,dirZ,targetY,slope,free){
    // Sweep a padded camera ray through the same boxes the body collides with.
    for(let t=.15;t<free;t+=.10){
      const x=p.x+dirX*t,z=p.z+dirZ*t;
      if(walls.some(a=>a.enabled&&a.height>targetY+t*slope-.17&&
          abs(x-a.x)<a.w*.5+.17&&abs(z-a.z)<a.depth*.5+.17)){free=max(.15,t-.11);break}
    }
    return free;
  }
  function orbit(dt){
    const dirX=-sin(p.yaw),dirZ=cos(p.yaw);
    const targetY=low?.95:1.32;
    const free=clearArm(dirX,dirZ,targetY,Math.tan(pitch),3.92);
    arm=min(free,arm+(free-arm)*(1-Math.exp(-dt*5.5)));
    const shoulder=.38*min(arm/3.9,1);
    const ox=dirZ*shoulder,oz=-dirX*shoulder;
    hero.visible=arm>.94;
    stage.shot([p.x+dirX*arm+ox,targetY+arm*Math.tan(pitch),p.z+dirZ*arm+oz],
      [p.x+ox,targetY,p.z+oz],camera.aspect<1?71:56);
  }
  function hud(dt){
    const a=nearest();
    timer-=dt;if(timer<=0&&!err)put('notice','');
    put('objective',map.objective());
    put('place',(s.chapter==='c1'?'第一章　白石教堂':'第二章　北村')+' · '+clock(sim.tick).slice(-5));
    put('compass',['北','东北','东','东南','南','西南','西','西北'][(Math.round(p.yaw*4/PI)+8)%8]+'　◇');
    put('stats','生命 '+Math.ceil(body.hp)+' / '+body.max+'　精力 '+Math.ceil(body.energy));
    el('energy').style.width=body.energy+'%';
    interact.hidden=!a;
    if(a)put('interact','F　'+value(a.label));
    const target=marker||nearby().filter(a=>hypot(p.x-a.x,p.z-a.z)<6.6)
      .sort((a,b)=>hypot(p.x-a.x,p.z-a.z)-hypot(p.x-b.x,p.z-b.z))[0];
    const m=el('mark');m.hidden=true;
    if(target&&!a){
      const t=new T.Vector3(target.x,1.66,target.z).project(camera);
      if(t.z<1&&t.z>0&&abs(t.x)<.78&&abs(t.y)<.76){
        m.hidden=false;m.style.left=((1+t.x)*50)+'%';m.style.top=((1-t.y)*50)+'%';
        put('mark',value(target.label));
      }
    }
  }
  window.fieldRead=()=>structuredClone({chapter:s.chapter,entry:s.entry,...p,...settings(),point:nearest()?.id??null,
    points:nearby().map(({x,z,r,id,label})=>({x,z,r,id,label:value(label)})),film:!!cut,
    paused:active||reading||err,tick:sim.tick,carrying:carrying(),objective:map.objective(),d,s});
  animate(0);orbit(0);camera.updateMatrixWorld();hud(0);
  if(!local)checkpoint().catch(failed);
  canvas.focus({preventScroll:true});resetClock();loop=requestAnimationFrame(frame);
}
