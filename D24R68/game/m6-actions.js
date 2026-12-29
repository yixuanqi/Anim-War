// Physical progress lives in the save. The inventory, the campaign and the
// clock remain owned by the yard. No GSAP callback can issue a reward.
const m6Sites={meds:[18,-1.74,1,'急救箱','gauze'],parts:[2.62,14.689,-1,'行军箱','flask']};
const m6Static=M6_ART.extra.map(([x,y,z,w,h,d,id,angle=0])=>{
 const a=angle*PI/180,cs=cos(a),sn=sin(a);
 const box=solidSX(x,y,z,w*Math.abs(cs)+d*Math.abs(sn),h,w*Math.abs(sn)+d*Math.abs(cs),id);
 if(angle)Object.assign(box,{local:solidSX(0,y,0,w,h,d,id),cs,sn});
 return box
});
let m6Job=null;
function m6Rest(){return {gate:1,meds:0,parts:0}}
function m6Valid(d){return d.m6===undefined||!!d.m6&&['gate','meds','parts'].every(k=>d.m6[k]===0||d.m6[k]===1)}
function m6Boxes(d){
 const a=d.m6??=m6Rest();
 transientSX.push(...m6Static);
 for(const i of [-1,1])transientSX.push(solidSX(18+i*(.8+1.668*a.gate),1.525,4.61,1.6,3.05,.34,'sliding'));
 for(const k of ['meds','parts']){
  const [x,z,sign]=m6Sites[k],t=a[k]*PI*.51,c=cos(t),s=sin(t);
  // Five independent slices follow the hinge. Keep the space under an open lid clear.
  for(let q=0;q<5;q++){
   const l=(q+.5)*.236;
   transientSX.push(solidSX(x,.967+.115*c+l*s,z+sign*(-.591+l*c-.115*s),2.03,.24*(Math.abs(c)+s),.24*(Math.abs(c)+s),'lid'))
  }
 }
}
function m6Occupied(){
 const p=sx.player;
 const inSweep=(x,z,r)=>Math.abs(x-18)<3.29+r&&Math.abs(z-4.61)<.18+r;
 if(inSweep(p.x,p.z,.52)||p.prone>.4&&[.46,-.84].some((n,i)=>inSweep(p.x+n*sin(p.yaw),p.z+n*cos(p.yaw),i?.4:.7)))return true;
 return sx.units.some(u=>presentDutySX(u)&&inSweep(u.x,u.z,.38))
}
function m6LidBusy(k){
 const [x,z,h]=m6Sites[k];
 const b=solidSX(x,1.16,z-.72*h,2.05,2.31,.33,'hinge');
 return overlapSX(b,sx.player.x,sx.player.z,.5)||sx.units.some(u=>presentDutySX(u)&&overlapSX(b,u.x,u.z,.35))
}
function m6NeedsGate(){
 const c=sx.units[4];
 return presentDutySX(c)&&Math.abs(c.x-18)<2.88&&Math.abs(c.z-4.61)<2.75&&
 (c.returning||[2,14].includes(c.post%15)||c.mode!=='duty'||c.speed>0&&Math.abs(c.z-4.61)<1.36)
}
function m6Blocked(x,z){
 return sx.units.some(u=>idleAbleSX(u)&&Math.hypot(x-u.x,z-u.z)<.91)
}
function m6Access(id){
 const a=sx.m6,p=sx.player,x=p.x,z=p.z,k=id.replace('search','');
 let tx,tz,ty=1.39;
 if(k==='gate'){
  if(Math.abs(x-18)>2.13||Math.abs(z-4.61)>1.72)return '再靠近移门';
  const opening=m6Job?.k==='gate'?!!m6Job.to:a.gate<.5;tx=18+(x<18?-1:1)*(!opening?1.67:.16);tz=opening?4.61:(z>4.61?4.96:3.74);
  if(!opening&&Math.abs(x-18)<.70)return '靠近门框的拉绳再关门';
  if(m6Occupied())return '门轨上有人，退开半步';
  if(m6NeedsGate())return '有人正要过门';
 }else if(k==='ledger'){
  if(sx.bag.road||x<18.9||x>=23.9||z>=3.9||Math.hypot(x-22,z-2.8)>=2.72)return '靠近桌上的路单';
  tx=22;tz=2.8;ty=1.47;
  const clerk=sx.units[4];
  if(presentDutySX(clerk)&&Math.hypot(clerk.x-20.1,clerk.z-2.4)<.91)return '记账员正在查账';
 }else{
  const [cx,cz,h,,claim]=m6Sites[k];
  if((z-cz)*h<.45||Math.abs(x-cx)>1.58||Math.hypot(x-cx,z-cz)>2.34)return '走到箱扣前';
  if(m6LidBusy(k)||m6Blocked(cx,cz+h*.95))return '有人挡住了箱子';
  if(id!==k&&(a[k]!==1||sx.bag[claim]))return '箱里已经空了';
  tx=cx;tz=cz;ty=1.35
 }
 const dx=tx-x,dz=tz-z;
 if(dx*sin(p.view)+dz*cos(p.view)<.08*Math.hypot(dx,dz))return '转身朝向'+(k==='gate'?'门边':k==='ledger'?'桌面':'箱子');
 const b=traceSX(V(x,heightSX(x,z)+1.42,z),V(tx,ty,tz),0,m6Sites[k]?[solidsSX,transientSX.filter(q=>q.id!=='lid'||Math.abs(q.x-tx)>1)]:null,false);
 return !b.id||k==='gate'&&b.id==='sliding'?'':'中间有东西挡着'
}
function m6Near(){
 const p=sx.player,a=sx.m6;
 if(m6Job&&m6Job.owner===sx&&!m6Job.npc)return [m6Job.id,m6Job.text+'　'+Math.floor(m6Job.t/m6Job.dur*100)+'%'];
 for(const k of Object.keys(m6Sites)){
  const [x,z,h,name,claim]=m6Sites[k];
  if(Math.abs(p.x-x)>1.58||(p.z-z)*h<.45||gapSX(p,{x,z})>2.34)continue;
  if(!a[k])return [k,'掀开'+name];
  return sx.bag[claim]?[k,'合上空箱']:[k+'search','搜索'+name+' · 移动会中断']
 }
 if(Math.abs(p.x-18)<2.08&&Math.abs(p.z-4.61)<1.68){
  if(a.gate===1&&Math.abs(p.x-18)<.7&&Math.abs(p.z-4.61)>.79)return null;
  return ['gate',a.gate>.5?'拉绳关门':'推开移门']
 }
 return null
}
function m6Clear(rollback=true){
 const j=m6Job;if(!j)return;
 j.tl.kill();m6Job=null;
 if(rollback&&!j.search){
  if(j.k==='gate')j.owner.m6.gate=m6Occupied()||j.from===1?1:0;
  else j.owner.m6[j.k]=j.from
 }
 if(j.owner===sx)dynamicSX(sx)
}
function m6Cancel(reason){
 if(!m6Job||m6Job.npc)return;
 const id=m6Job.id;m6Clear();eventSX('interruptedObject',id);
 if(reason)noteSX(reason,2)
}
// The target stance changes on key-down. The hands still need to clear
// the ground, so the HUD and the action share the same posture gate.
function m6PostureBlocked(p){return p.stance===2||p.prone>.48}
function m6PostureTip(p){
 if(p.stance===2)return sxTouch?'伏得太低 · 先蹲起':'伏得太低 · 按 C 蹲起再操作';
 return m6PostureBlocked(p)?'伏得太低 · 正在起身':'刚才伏得太低 · 现在可重试'
}
function m6Start(id,npc=false){
 if(m6Job&&m6Job.owner!==sx)m6Clear();
 if(m6Job){if(m6Job.npc)noteSX('记账员正在推门');return}
 const p=sx.player,k=id.replace('search',''),gate=k==='gate',search=k==='ledger'||k!==id;
 if(!npc){
  if(p.hp<=0||p.vault||p.tuck||p.dive>.05||p.wrap||p.press||p.recoil>.05||sxWait||sxPage)return;
  if(k!=='ledger'&&m6PostureBlocked(p)){noteSX(m6PostureTip(p),3,true,id);return}
  const why=m6Access(id);if(why){noteSX(why,3,true);return}
  // Retire the failed attempt, never a newer injury or guard warning.
  if(sxAccessHint)noteSX('',0)
  sxFocus=sxAim=sxMouse=p.armed=false;
 }
 const from=sx.m6[k]||0,to=from>.5?0:1,curve={v:from,pick:0,roll:0};
 const tl=gsap.timeline({paused:true});
 if(search){
  tl.to(curve,{pick:.073,roll:-.056,duration:.39,ease:'sine.inOut'}).to(curve,{pick:.028,roll:.038,duration:.29})
    .to(curve,{pick:.145,roll:-.046,duration:.42}).to(curve,{pick:.065,roll:0,duration:.26})
    .to(curve,{pick:.49,duration:.37,ease:'power2.in'})
 }else tl.to(curve,{v:to,duration:gate?.91:.69,ease:gate?'power2.inOut':'sine.inOut'});
 gsap.ticker.sleep();
 m6Job={id,k,curve,tl,from,to,t:0,dur:tl.duration(),owner:sx,x:p.x,z:p.z,search,npc,
  text:k==='ledger'?(p.stance===2?'伏低记下路线':'翻抄路单'):search?'正在翻找':gate?(to?'推开移门':'拉绳关门'):(to?'掀开箱盖':'合上箱盖')};
 eventSX('objectStart',{id,npc});
 if(!npc){
  soundSX(search?'rustle':gate?'boot':'click');
  noiseSX(p,gate?9:search?6:4,gate?'gate':'rummage')
 }else if(gapSX(p,sx.units[4])<22)soundSX('boot')
}
function m6Tick(dt,moved){
 let j=m6Job;
 if(j&&j.owner!==sx){m6Clear();j=null}
 const p=sx.player,a=sx.m6;
 if(!j){
  if(a.gate===0&&m6NeedsGate())m6Start('gate',true);
  return
 }
 if(j.npc&&!presentDutySX(sx.units[4])){m6Clear();return}
 if(!j.npc){
  if(moved||p.hp<=0||p.dive||p.press||p.wrap||p.vault||p.recoil>.05||sxMouse||sxAim||gapSX(j,p)>.09){
   m6Cancel('动作中断 · 没拿走东西');return
  }
  const reason=m6Access(j.id);
  if(reason){m6Cancel(reason);return}
 }
 j.t=Math.min(j.dur,j.t+dt);j.tl.totalTime(j.t,true);
 if(!j.search)a[j.k]=j.curve.v;
 if(j.t<j.dur)return;
 if(!j.search)a[j.k]=j.to;
 m6Clear(false);
 if(j.search){
  const claim=j.k==='ledger'?'paper':m6Sites[j.k][4];
  if(useGoodsSX(claim)){eventSX('take',claim);soundSX('click')}
 }else if(!j.npc){
  soundSX('metal');
  if(j.to&&j.k!=='gate'&&!sx.bag[m6Sites[j.k][4]])noteSX('箱盖已打开 · 再按 F 翻找',1.8)
 }
 eventSX('objectEnd',{id:j.id,npc:j.npc})
}
function m6Cord(){
 // Two matching counterweight pulls, inside and outside the existing jambs.
 const grp=new T.Group(), rope=new T.MeshLambertMaterial({color:0xbd8647}), brass=new T.MeshLambertMaterial({color:0xecbe60});
 for(const x of [16.33,19.67])for(const z of [3.74,4.96]){
  const line=new T.Mesh(new T.CylinderGeometry(.022,.026,1.67,6),rope);
  line.position.set(x,2.215,z);
  const knob=new T.Mesh(new T.TorusGeometry(.076,.022,6,12),brass);knob.position.set(x,1.36,z);
  const hook=new T.Mesh(new T.BoxGeometry(.09,.09,.42),rope);hook.position.set(x,3.03,z<4?3.9:4.8);
  grp.add(line,knob,hook)
 }
 batch(grp,world);grp.clear()
}

