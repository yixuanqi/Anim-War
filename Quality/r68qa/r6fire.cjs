'use strict';
// C07/C08. All inputs after fixture creation are page inputs. Capture real
// renders including the interval between a trigger event and the next draw.
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{create,bind,folder}=require('./r6.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs'),{deg}=require('../../GameChecker/adapters/animwar-r68/check.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const [target,hash,id,snapshot,repeat='1']=process.argv.slice(2);
assert.ok(['D24R','D24R6'].includes(target));
const view=path.resolve(snapshot||path.join(d.root,target==='D24R6'?'D24R68':target,'dist/river.html'));
if(!snapshot||target==='D24R')bind(target,hash);
assert.equal(fileSha(view),hash);
assert.equal(require('../../GameChecker/portable/check.cjs').frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const folderTmp=fs.mkdtempSync(path.join(d.root,'.m9-work','r6-fire-')),file=path.join(folderTmp,'diagnostic.html');
const b=create(folder(id),target,hash,{repeat:+repeat,source:'C07 C08, virtual inputs after fixed chapter setup',viewport:[1280,720]});
function install(){
 rx.attempts=[];
 window.setFireScene=({x=-32,z=34,view=Math.PI,pitch=.1,stance=0})=>{
  const w=freshSX(),p=w.player;
  Object.assign(p,{x,z,yaw:view,view,pitch,stance,crouch:+(stance===1),prone:+(stance===2)});
  if(bodyBlockedSX(p,x,z))throw Error('invalid fixture '+[x,z]);
  beginSX(w)
 };
 // Independently intersect the bullet segment with the game's box data
 // using Three.Ray. Do not call the gameplay trace or slab implementation.
 function independently(m,q,targets){
  const L=m.distanceTo(q);
  const ray=(a,z,b)=>{
   const dir=z.clone().sub(a).normalize();
   const box=new T.Box3(V(b.l,b.b,b.f),V(b.r,b.t,b.k));
   if(box.containsPoint(a))return 0;
   const contact=new T.Ray(a,dir).intersectBox(box,V());
   return contact?contact.distanceTo(a):Infinity
  };
  let solid='',object=L,actor='',range=L;
  for(const b of [...transientSX,...solidsSX]){
   const local=v=>{
    if(!b.local)return v;
    const diff=v.clone().sub(V(b.x,b.y,b.z));
    const d=p=>diff.dot(p);
    return b.axes24?V(d(b.axes24.i),d(b.axes24.j),d(b.axes24.k)):V(diff.x*b.cs-diff.z*b.sn,v.y,diff.x*b.sn+diff.z*b.cs)
   };
   const dist=ray(local(m),local(q),b.local||b);
   if(dist<object-1e-7){solid=b.id;object=dist}
  }
  const n=Math.ceil(Math.hypot(m.x-q.x,m.z-q.z)/.44);
  for(let j=1;j<n&&j/n*L<object-1e-7;j++){
   const at=m.clone().lerp(q,j/n);
   if(at.y<heightSX(at.x,at.z)){object=L*j/n;solid='bank';break}
  }
  for(const t of targets){
   const r=ray(m,q,t.box);
   if(r<range-1e-7&&r<object-1e-7){actor=t.id;range=r}
  }
  return {solid,object,actor,range,L}
 }
 const fire=shotSX;
 shotSX=function(){
  const p=sx.player,before=rx.shots.length,ready=sx.units.filter(e=>!e.gone&&!e.riding&&e.hp>0);
  const row={t:performance.now(),id:rx.id,frame:rx.n,tick:sx.tick,before:p.ammo,cool:p.cool,body:p.yaw,view:p.view,
   targets:ready.map(e=>({id:e.id,hp:e.hp,box:bodyTarget24(e)}))};
  fire();
  Object.assign(row,{after:p.ammo,fired:rx.shots.length>before,yaw:p.yaw,hp:ready.map(e=>[e.id,e.hp]),tip:sxTip});
  if(row.fired){
   const shot=rx.shots.at(-1),m=V(...shot.m),q=V(...shot.q);
   row.proof=independently(m,q,row.targets);
   row.direction=sin(p.yaw)*(q.x-m.x)+cos(p.yaw)*(q.z-m.z);
   row.shot=shot
  }
  rx.attempts.push(row)
 };
 const sample=rxFrame;
 rxFrame=function(...args){
  sample(...args);
  if(sxPage)return;
  const f=rx.frames.at(-1),prev=rx.frames.at(-2);
  Object.assign(f,{warning:$('#sxListen').textContent,
    blocked:$('#sxRet').classList.contains('blocked'),mag:$('#sxAmmo').textContent,notice:$('#sxTip').textContent});
  if(!prev||!f.source)return;
  // Check whether the previous local correction would still fit the current
  // hard geometry. Advisory only, includes no speculative angular fan.
  const old=V(...prev.pos),pivot=V(...f.anchor),offset=V(...f.end).sub(pivot);
  const lastLoss=V(...prev.end).distanceTo(V(...prev.anchor))-prev.dist;
  const dist=Math.max(.001,offset.length()-lastLoss),alt=pivot.clone().addScaledVector(offset.normalize(),dist);
  const radius=Math.max(.105,camera.near*Math.hypot(1,Math.tan(camera.fov*Math.PI/360)*Math.hypot(1,camera.aspect))+.027);
  const look=V(...f.ray),aim=alt.clone().addScaledVector(look,pivot.clone().sub(alt).dot(look));
  f.alternative={dist,pos:alt.toArray(),radius,path:traceSX(old,alt,radius).id,
    radial:traceSX(pivot,alt,radius).id,axis:traceSX(alt,aim,radius).id,ground:alt.y-heightSX(alt.x,alt.z)}
 };
 const right=tpsRightMouse;
 tpsRightMouse=function(down){rxInput('right',{down});return right(down)}
}
const source=d.diagnostic(fs.readFileSync(view,'utf8')),seam='/* SX QA SEAM */';
assert.equal(source.split(seam).length,2);
fs.writeFileSync(file,source.replace(seam,()=> '('+install.toString()+')();'));
b.manifest.fixture=fileSha(file);b.manifest.fire=fileSha(__filename);
const cases=[];
async function run(browser,repetition){
 const s=await d.open(browser,{file,original:view},'story',[1280,720]);
 const frame=()=>s.inner.evaluate(()=>r6Read.n);
 const wait=s.wait,press=k=>s.key.press(k),button={button:'right'},ads=()=>s.mouse.down(button),off=()=>s.mouse.up(button);
 const click=async()=>{await s.mouse.down();await s.mouse.up()};
 async function turn(dx,dy=0){
  await s.inner.evaluate(([movementX,movementY])=>{
   if(!document.pointerLockElement)throw Error('virtual lock lost');
   document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY,bubbles:true}))
  },[dx,dy])
 }
 async function scene(name,position,fn,requirements={}){
  const label=name+(+repeat>1?'-'+repetition:'');
  await s.inner.evaluate(opts=>setFireScene(opts),position);await wait(304);
  const first=await frame();
  const marks={};
  const mark=async(tag,snap=false)=>{marks[tag]=await frame();if(snap&&repetition===1)await s.snap(b.f(label+'-'+tag+'.jpg'))};
  await fn(mark);
  await wait(1056);
  const raw=await s.inner.evaluate(first=>{
   const {frames,events,shots,ticks,attempts}=r6Read,rows=frames.filter(f=>f.i>=first);
   return {frames:rows,events:events.filter(e=>e.frame>first),ticks:ticks.filter(t=>t.t>=rows[0].t),shots:shots.filter(o=>o.frame>=first),attempts:attempts.filter(o=>o.frame>=first)}
  },first);
  const at=i=>raw.frames.find(f=>f.i===i),last=raw.frames.at(-1),failures=[];
  const need=(key,ok,row)=>{if(!ok)failures.push({key,row})};
  need('charge-total',raw.frames[0].ammo-last.ammo===raw.shots.length,last.i);
  need('trigger-count',raw.attempts.length===requirements.attempts,raw.attempts.length);
  need('shot-count',raw.shots.length===requirements.shots,raw.shots.length);
  for(const row of raw.attempts){
   const before=at(row.frame),after=at(row.frame+1);
   need('ammo-debit',row.before-row.after===+row.fired&&+after.mag.match(/\d+/)?.[0]===row.after,row.frame);
   if(!row.fired)continue;
   const {shot,proof}=row;
   need('displayed-axis',Math.abs(deg(row.yaw-before.yaw))<=.5,row.frame);
   need('first-solid',proof.solid===shot.hit,row.frame);
   need('first-actor',proof.actor===(shot.actor||''),row.frame);
   need('damage',row.targets.every(({id,hp})=>row.hp.find(x=>x[0]===id)[1]===Math.max(0,hp-(proof.actor===id?53:0))),row.frame);
   need('no-impact-behind-body',Math.sin(row.yaw)*(shot.q[0]-before.x)+Math.cos(row.yaw)*(shot.q[2]-before.z)>=0,row.frame);
   if(!proof.solid&&!shot.hit)need('forward',row.direction>0,row.frame);
  }
  if(requirements.target)need('guard-hit',raw.shots.some(o=>o.actor==='guard'&&o.damage===27),raw.shots.map(o=>o.actor));
  if(requirements.blocked){
   const before=at(marks.trigger);
   need('muzzle-warning',before.blocked&&before.warning.includes('枪口受阻'),before.i);
   need('wall-hit-without-damage',raw.attempts[0]?.proof?.solid==='wall'&&raw.shots.every(o=>!o.actor)&&raw.attempts[0]?.tip.includes('枪口受阻'),marks.trigger)
  }
  if(requirements.noTurn)need('blocked-turn-feedback',raw.attempts[0]?.tip.includes('受阻')&&last.ammo===4,marks.trigger);
  if(requirements.empty)need('empty-chamber',raw.attempts.at(-1)?.tip.includes('空膛')&&last.ammo===0,last.i);
  if(requirements.strafe){
   const a=at(marks.ready),m=at(marks.strafe),e=at(marks.retreat);
   need('ads-strafe',m.ads&&e.ads&&m.aim>.95&&Math.abs(deg(m.body-m.view))<=3&&
    (m.x-a.x)*-Math.cos(a.view)+(m.z-a.z)*Math.sin(a.view)>.2,m.i);
   need('ads-retreat',(e.x-m.x)*-Math.sin(m.view)+(e.z-m.z)*-Math.cos(m.view)>.2,e.i)
  }
  need('release',!last.ads&&last.aim<.01&&!last.ret,last.i);
  const result=b.save(label,raw,{open:!requirements.cover},{marks,position,requirements,failures});
  const alarms=result.warn.map(w=>{
   const f=at(w.i),prev=at(w.i-1);
   return {...w,prev:prev?.dist,now:f.dist,source:f.source,alternative:f.alternative,
    adsChanges:raw.events.filter(e=>e.t<=f.t&&e.t>f.t-300&&(e.type==='right'||e.code==='KeyX'&&e.down))}
  });
  const summary={label,length:raw.frames.length,failures,checks:result.fail,alarms,errorsPx:result.shotsPx,attempts:raw.attempts.map(({targets,hp,...rest})=>rest)};
  cases.push(summary);
  if(failures.length)console.log(label,failures);
  if(failures.length||Object.keys(result.fail).some(k=>!k.startsWith('G5')))process.exitCode=1
 }
 for(const [j,angle] of [0,349,698].entries()){
  const t=[55,110,165][j];
  await scene('C07-'+j*90,{},async mark=>{
   await turn(angle);await wait(48);await mark('turn',j===2);
   await ads();await wait(t);await mark('interrupt',true);await off();
   await wait(100);await mark('reverse',true);await press('x');await wait(16);await mark('again',true);await wait(400);await mark('ready',j===2);
   await s.key.down('d');await wait(240);await s.key.up('d');await mark('strafe');
   await s.key.down('s');await wait(224);await s.key.up('s');await mark('retreat');
   await press('x');await wait(416);await ads();await wait(t);
   await mark('trigger',j===2);await (j===1?press('Space'):click());await wait(48);await mark('impact',j===2);await off()
  },{attempts:1,shots:1,strafe:true})
 }
 await scene('C08-free',{},async mark=>{
  await turn(698);await wait(16);await mark('turn',true);
  await turn(-16,2);await click();await wait(32);await mark('first',true);
  await press('Space');await wait(544);
  for(let j=0;j<4;j++){await (j%2?click():press('Space'));await wait(544)}
  await mark('empty',true)
 },{attempts:6,shots:4,empty:true});
 await scene('C08-wall',{x:-25.3,z:2.38,view:Math.PI/2},async mark=>{
  await s.key.down('w');await s.key.down('Shift');
  for(let i=1;i<=25;i++){await wait(16);if([1,4,5,6,7,8,9,12,16,25].includes(i))await mark('approach'+i,true)}
  await s.key.up('Shift');await press('v');
  await wait(34);await ads();await wait(234);await s.key.up('w');await wait(32);
  await mark('trigger',true);await click();await wait(96);await mark('impact',true);await off()
 },{attempts:1,shots:1,blocked:true,cover:true});
 await scene('C08-edge',{x:-23.4,z:1.06,view:Math.PI/2},async mark=>{
  await ads();await wait(352);await mark('trigger',true);await press('Space');await wait(96);await mark('impact',true);await off()
 },{attempts:1,shots:1,cover:true});
 await scene('C08-guard',{x:7.9,z:8.7,view:Math.PI,pitch:.11},async mark=>{
  await ads();await wait(384);await mark('trigger',true);await click();await wait(80);await mark('impact',true);await off()
 },{attempts:1,shots:1,target:true,cover:true});
 await scene('C08-turn',{x:-22.96,z:2.6,view:Math.PI,stance:2},async mark=>{
  await mark('before',true);await turn(349);await wait(16);await mark('turned',true);await wait(48);await mark('trigger',true);await press('Space');await wait(80);await mark('impact',true)
 },{attempts:1,shots:0,noTurn:true,cover:true});
 assert.deepEqual(s.errors,[]);
 await s.ctx.close()
}
d.launch().then(async browser=>{
 try{for(let j=1;j<=+repeat;j++)await run(browser,j)}
 finally{await browser.close()}
 assert.equal(fileSha(view),hash);
 fs.writeFileSync(b.f('fire.json'),JSON.stringify(cases,null,1));
 b.finish()
}).catch(e=>{console.error(e);process.exitCode=1})
