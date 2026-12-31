// The first lorry, the northbound relay and both casualties have distinct identities.
// Only stepHaul24 advances transfers. Rendering and observations never issue goods.
function initHaul24(d){
 const extra=(id,name,role,x,z,hp,riding)=>({id,name,role,x,z,hp,riding,layer:'land',mode:'duty',
  pose:'idle',speed:0,wait:0,yaw:PI/2,gone:false,post:0,sack:false,job:riding?'候粮':'等回程车'});
 d.units.push(extra('north24','北坡伤兵','patient',78.3,-75.95,32,false),
              extra('relay24','雁口司机','driver',74.4,-78.46,80,true));
 initCamp7(d);
 Object.assign(d.truck,{id:'mill24',layer:'land',meters24:0});
 d.haul={v:1,ledger:[],known:{},delivered:0,pack:null,work:0,north:'waiting',bed:'shelter',
  relay:{id:'pass24',x:72.5,z:-79,layer:'land',yaw:0,travel:0,loaded:0,meters24:0,phase:'waiting'}}
}
function validHaul24(d){
 const h=d.haul,t=d.truck,b=d.door,r=h?.relay;
 if(h?.v!==1||r?.id!=='pass24'||t.id!=='mill24'||!validCamp7(d)||
    d.units[10].id!=='north24'||d.units[11].id!=='relay24'||!Array.isArray(h.ledger)||!h.known||
    !['parked','depart','approach','queue','check','crossing','well','return','yard','south','gone'].includes(t.phase)||
    !['waiting','depart','gone'].includes(r.phase)||!['waiting','help','board','seated','away'].includes(h.north)||
    !['shelter','lift','load','aboard','missed'].includes(h.bed))return false;
 const receipts=h.ledger.filter(a=>a.what==='received');
 if(receipts.length!==h.delivered||receipts.some((a,i)=>a.bag!==12-i||a.to!==r.id)||
    h.ledger.some((a,i)=>!Number.isSafeInteger(a.tick)||a.tick<0||a.tick>d.tick||i>0&&a.tick<h.ledger[i-1].tick)||
    ['receipt','passExit','northSeat','loadedDoor','southExit'].some(k=>h.ledger.filter(a=>a.what===k).length>1)||
    !!d.units[3].relayBag!==(h.pack?.by==='oak')||h.pack&&h.pack.id!==12-h.delivered||
    !!t.route24!==!['parked','depart'].includes(t.phase)||
    t.route24&&(t.loaded+h.delivered+(h.pack?1:0)!==12||!Number.isFinite(t.meters24))||
    ![r.yaw,r.travel,r.meters24,h.slide??0,h.carry??0].every(Number.isFinite)||
    (r.phase!=='waiting')!==(h.delivered===12)||
    (h.north==='seated'||h.north==='away')!==!!d.units[10].riding)return false;
 const items=[t.loaded,d.freight.left,h.delivered];
 if(!items.every(n=>Number.isInteger(n)&&n>=0&&n<=18)||t.loaded>12||h.delivered>12||r.loaded!==h.delivered||
    !Array.isArray(d.freight.loose)||items.reduce((a,b)=>a+b,0)+d.freight.loose.length+
    d.units.filter(e=>e.sack).length+(h.pack?1:0)!==18)return false;
 if(h.pack&&(!['oak','ground'].includes(h.pack.by)||!Number.isFinite(h.pack.x)||!Number.isFinite(h.pack.z)))return false;
 if(![t.x,t.z,t.yaw,t.travel,r.x,r.z,b.x,b.y,b.z,h.work].every(Number.isFinite)||
    !['land','stone'].includes(t.layer)||band24(t.z)!==(t.layer==='stone')||
    (t.layer==='stone'&&Math.abs(t.x-67)>3.2))return false;
 return (h.bed==='aboard')===(b.phase==='aboard')&&
  (h.bed!=='aboard'||d.units[5].transferred&&d.units[5].riding)&&
  (h.north!=='seated'||d.units[10].riding)&&
  (t.phase!=='south'||h.bed==='aboard'||h.bed==='missed')
}
function recordHaul24(d,type,info){
 const key=type==='convoy24'?info.step:type;
 if(!['depart','yardExit','queue','check','clear','ontoBridge','tailClear','well','returnBridge','returnClear','yard','gone','toolDown','patientSafe'].includes(key))return;
 logHaul24(d,key,{},key==='toolDown'?{x:-.66,z:3.13}:key==='patientSafe'?d.door:d.truck)
}
function logHaul24(d,what,detail={},point=d.truck){
 const h=d.haul,t=d.truck;
 h.ledger.push({tick:d.tick,what,vehicle:t.id,layer:point.layer||'land',x:+point.x.toFixed(3),z:+point.z.toFixed(3),
  loaded:t.loaded,delivered:h.delivered,...detail});
}
function localHaul24(d,source,r,text,sound){
 if(gapSX(d.player,source)>r||dangerSX())return;
 if(sound)soundSX(sound);
 if(!d.player.bleed&&!d.player.wrap&&!d.player.press){noteSX(text,4.3);sxWait=0}
}
// Visual observations use both the player's eyes and the current (settled) lens.
function watchHaul24(d){
 const h=d.haul,t=d.truck,p=d.player;
 if(!t.route24||dangerSX()||p.bleed||p.press||p.wrap||p.hp<=0)return;
 const seen=(key,source,txt,part='',height=1.6)=>{
  if(h.known[key]||!witnessYardSX(source,height,part))return false;
  h.known[key]=d.tick;rememberSX(txt);eventSX('witness',key);
  noteSX(txt,4.4);sxWait=0;d.nextLine=d.tick+168;return true
 };
 const car=(key,text)=>seen(key,t,text,'truck',2.65);
 if(t.phase==='gone'){
  if(h.bed==='aboard'&&freeDutySX(d.units[3])&&d.units[3].job==='替班看守')
   seen('relief',d.units[3],'押车的狼兵留在院里，换他守门了。');
  return
 }
 if(d.tick%90===0&&t.speed24>.1&&gapSX(t,p)<26){
  soundSX('motor');
  if(!h.known.engine){h.known.engine=d.tick;rememberSX('隔着河风，听到了引擎声。');sxWait=0}
 }
 if(d.tick<(d.nextLine||0)||sxTipTime>0&&!sxWait)return;
 const same=d.observedTruck||d.observedDeparture;
 if(t.phase==='approach'&&t.z<2)car('turn','粮车拐向红旗那边，往石桥去了。');
 else if(t.phase==='check'){
  const [officer,other]=d.river.posts.officer==='check24'?[d.units[8],d.units[7]]:[d.units[7],d.units[8]];
  if(freeDutySX(officer)&&gapSX(officer,t)<6&&witnessYardSX(officer,1.55,'')){
   const watching=freeDutySX(other)&&other.job==='留守来路与队尾'&&witnessYardSX(other,1.55,'');
   car('inspect',officer.name+'在车边核验。'+(watching?'另一人还看着来路。':''))
  }
 }
 else if(t.phase==='crossing'&&t.layer==='stone')car('bridge',same?'院里那辆缠蓝布的粮车，正往北岸开。':'一辆缠蓝布的粮车正过石桥。');
 else if(t.phase==='well'){
  if(!h.known.well&&car('well',same?'井旁那截蓝布我认得，院里的车到了。':'井旁停着一辆缠蓝布的车。'))return;
  const oak=d.units[3];
  if(h.delivered===12&&d.tick-h.done<120&&h.known.hand&&witnessYardSX(h.relay,2.65,'relay-'))
   car('receipt','麻袋都换到了红栏车上，蓝布车的车斗空了。');
  else if(h.north==='help'&&freeDutySX(oak)&&gapSX(oak,d.units[10])<1.12)seen('help',oak,'押车的狼兵扶起了另一个伤员，往车头挪。');
  else if(oak.relayBag)seen('hand',oak,'搬粮的狼兵正把麻袋转到另一辆车上。')
 }else if(t.phase==='return')car('back','那辆带蓝布的车掉头回南岸了。');
 else if(t.phase==='yard'&&h.bed==='load')seen('liftBack',d.units[2],'那扇蓝门又被抬起来了，这次往车上走。');
 else if(t.phase==='south'&&h.bed==='aboard')car('away','蓝门躺在车斗里，裹毯子的伤员也上了车。')
}
function setupHaul24(p){
 p.relay=truckSX.clone(true);p.relay.name='雁口续运车';p.add(p.relay);
 p.relayBags=Array.from({length:12},()=>pieceDutySX(p.relay,'麻袋',bagDutySX));
 p.fallen=pieceDutySX(p,'麻袋',bagDutySX);
 // A short blue cloth on the same rear stake is visible at either end of the trip.
 for(const s of [-1,1]){
  const cloth=pieceDutySX(p.cargo,'押车蓝布',g=>{
   box(g,0x246b8a,0,.03,0,.32,.82,.079,.018);
   box(g,0xe4d49c,0,-.21,0,.33,.098,.087,.008);
   box(g,0x4d9fbd,0,.31,0,.44,.17,.14,.025);
  });
  cloth.position.set(-2.71,2.41,s*1.34);
  const band=pieceDutySX(p.relay,'雁口红栏',g=>{
   box(g,0xab462d,0,0,0,3.89,.46,.074,.018);
   box(g,0xffca72,0,.07,0,3.89,.08,.081,.005)
  });
  band.position.set(-1.39,2.47,s*1.347);
 }
 p.tracks=pieceDutySX(p,'回车辙',g=>{
  for(const s of [-1,1])for(let i=0;i<14;i++)
   box(g,0xa3774d,3.9+i*.47,.018,6.25+s*1.13,.34,.033,.18,.003)
 });
 p.tracks.visible=false
}
function drawHaul24(d,p){
 const h=d.haul,r=h.relay;
 p.relay.visible=r.phase!=='gone';
 p.tracks.visible=['yard','south','gone'].includes(d.truck.phase);
 if(p.relay.visible){
  convoyPose24(p.relay,r);
  p.relayBags.forEach((bag,i)=>{
   bag.visible=i<r.loaded;
   if(bag.visible)bag.position.set(-1.93+i%2*1.07,2.095+Math.floor(i/6)*.478,((i>>1)%3-1)*.72)
  })
 }
 p.fallen.visible=h.pack?.by==='ground';
 if(p.fallen.visible)p.fallen.position.set(h.pack.x,heightSX(h.pack.x,h.pack.z)+.24,h.pack.z)
}
// The 10 well has a short, open walking corridor. A returning searcher can
// rejoin at the actual drop, even when that is not one of the two lorry tails.
function northWalk24(e,x,z,dt,job,speed=1.55){
 const r=Math.hypot(x-e.x,z-e.z);
 e.job=job;e.pose='idle';e.speed=0;
 if(r<.08)return true;
 const yaw=Math.atan2(x-e.x,z-e.z),v=Math.min(speed*dt,r);
 for(const a of [0,.54,-.54,1.12,-1.12,1.57,-1.57]){
  const u=e.x+sin(yaw+a)*v,w=e.z+cos(yaw+a)*v;
  if(w>-60||blockSX(u,w,1.95,.33))continue;
  e.x=u;e.z=w;e.yaw=yaw+a;e.speed=speed;break
 }
 return false
}
function offBoard24(e,x,z,dt){
 if(!e.riding)return true;
 if(e.hp<=0||e.gone)return false;
 const k=e.disembark24??={x:e.x,z:e.z,y:e.seatHeight24??floorAtSX(e)+1.85,t:0};
 k.t=Math.min(1,k.t+dt/1.45);const a=sm(0,1,k.t);
 e.x=mix(k.x,x,a);e.z=mix(k.z,z,a);e.seatHeight24=mix(k.y,heightSX(x,z),sm(.33,1,k.t))+.18*sin(PI*a);
 if(k.t<1)return false;
 e.riding=false;e.speed=0;e.layer='land';e.nav=null;e.wait=0;
 delete e.seatHeight24;delete e.disembark24;return true
}
function board24(d,e,u,v,dt){
 if(e.riding)return true;
 if(!freeDutySX(e))return false;
 const p=convoyPoint24(d.truck,u,1.85,v);
 const k=e.board24??={x:e.x,z:e.z,y:floorAtSX(e),t:0};
 k.t=Math.min(1,k.t+dt/1.75);
 const a=sm(0,1,k.t);
 e.x=mix(k.x,p.x,a);e.z=mix(k.z,p.z,a);e.speed=0;e.pose='tie';
 e.climb24=mix(k.y,p.y,sm(0,.72,k.t))+.15*sin(PI*k.t)-floorAtSX(e);
 if(k.t<1)return false;
 e.riding=true;e.seatHeight24=p.y;e.wait=0;e.nav=null;
 delete e.board24;delete e.climb24;return true
}
function relayStep24(d,dt){
 const h=d.haul,r=h.relay,e=d.units[11];
 if(r.phase!=='depart'||!e.riding||e.gone||e.hp<=0||r.broken)return;
 const x=r.x+Math.min(2.6,r.travel+.18)*dt;
 if([d.player,...d.units].some(a=>!a.riding&&!a.gone&&a.hp>0&&Math.abs(a.x-x)<4.12&&Math.abs(a.z-r.z)<2.02))return;
 r.travel+=dt;r.meters24+=x-r.x;r.x=x;e.x=r.x+1.9;
 if(x>103){r.phase='gone';e.gone=true;logHaul24(d,'passExit',{vehicle:r.id,destination:'雁口',driver:e.id},r)}
}
function unload24(d,dt,oak){
 const h=d.haul,t=d.truck,r=h.relay;
 if(!freeDutySX(oak)||!receiverReady24(d)||r.broken||d.units[11].hp<=0||d.units[11].gone){
  if(h.pack?.by==='oak'){
   Object.assign(h.pack,{by:'ground',x:oak.x,z:oak.z});
   logHaul24(d,'drop',{bag:h.pack.id,from:'oak',to:'ground'},oak)
  }
  oak.relayBag=false;h.work=0;oak.wait=0;
  if(freeDutySX(oak))faceDutySX(oak,0,'idle');
  return
 }
 if(h.pack?.by==='oak'){
  const there=northWalk24(oak,r.x-4.18,r.z,dt,'转粮给雁口车',1.32);
  oak.pose='sack';h.pack.x=oak.x;h.pack.z=oak.z;
  if(!there)return;
  faceDutySX(oak,PI/2,'stack');oak.wait=h.work+=dt;
  if(h.work<1.82)return;
  oak.wait=h.work=0;r.loaded++;h.delivered++;
  logHaul24(d,'received',{bag:h.pack.id,from:'oak',to:r.id},r);
  h.pack=null;oak.relayBag=false;
  if(h.delivered===12){
   h.done=d.tick;r.phase='depart';
   logHaul24(d,'receipt',{from:t.id,to:r.id,who:'receive24'});
   localHaul24(d,oak,19,'「十二袋，收齐！雁口的车先走。」','metal')
  }
 }else{
  const p=h.pack||{x:t.x-4.18,z:t.z};
  if(!northWalk24(oak,p.x,p.z,dt,h.pack?'捡回落地的麻袋':'从车尾接粮'))return;
  faceDutySX(oak,PI/2,'stoop');
  if((h.work+=dt)<1.32)return;
  h.work=0;
  if(!h.pack){
   if(t.loaded<=0)return;
   h.pack={id:t.loaded--,by:t.id,x:oak.x,z:oak.z}
  }
  logHaul24(d,'take',{bag:h.pack.id,from:h.pack.by,to:'oak'},oak);
  h.pack.by='oak';oak.relayBag=true
 }
}
function northAid24(d,dt,oak,n){
 const h=d.haul,t=d.truck;
 if(n.hp<=0||n.gone||oak.hp<=0||oak.gone)return;
 if(h.north==='waiting'){
  if(h.relay.x<78){
   if(freeDutySX(oak))northWalk24(oak,68.02,-76.26,dt,'退开给续运车让路');
   return
  }
  if(!freeDutySX(oak))return;
  if(oak.z<-76.48){northWalk24(oak,68.02,-76.25,dt,'绕过车尾');return}
  if(!northWalk24(oak,n.x-.8,n.z,dt,'扶北坡伤兵'))return;
  faceDutySX(oak,PI/2,'tie');
  if(d.time<1150)return;
  h.north='help';logHaul24(d,'support',{who:oak.id,patient:n.id},n)
 }
 if(h.north==='help'){
  if(!freeDutySX(oak)){n.speed=0;return}
  if(gapSX(oak,n)>1.12){northWalk24(oak,n.x-.8,n.z,dt,'回去接伤兵');return}
  const near=northWalk24(oak,t.x+1.1,t.z-2.35,dt,'搀伤兵到副座',.48);
  oak.pose='tie';oak.yaw=PI/2;
  n.x=oak.x+.8;n.z=oak.z;n.yaw=-PI/2;n.speed=oak.speed;n.job='扶行';
  if(!near)return;
  h.north='board'
 }
 if(h.north==='board'){
  if(!freeDutySX(oak))return;
  faceDutySX(oak,PI/2,'bear');
  if(!board24(d,n,1.9,-.54,dt))return;
  h.north='seated';n.job='副座待送';logHaul24(d,'northSeat',{who:n.id,seat:'cab-right'})
 }
 if(h.north!=='seated')return;
 if(!oak.riding){
  if(!freeDutySX(oak))return;
  if(!oak.board24){
   if(d.time<1261){
    const left=Math.floor((d.time-1150)/18)%2===0;
    if(northWalk24(oak,t.x+(left?1.2:-2.34),t.z-2.48,dt,left?'照看副驾伤员':'检查空车斗')){
     faceDutySX(oak,0,left?'tie':'stoop')
    }return
   }
   if(!northWalk24(oak,t.x-3.96,t.z-2.03,dt,'绕回车尾'))return;
   faceDutySX(oak,PI/2,'tie');oak.job='绑紧担架带，等待回程';
   if(d.time<1261||h.relay.phase!=='gone')return
  }
  if(!board24(d,oak,-2.9,.35,dt))return
 }
 if(t.broken||!d.units[1].riding||d.units[1].hp<=0||d.units[1].gone)return;
 t.phase='return';oak.job='护送回院';convoyCrew24(d);
 logHaul24(d,'return',{who:['driver','north24','oak']});
 localHaul24(d,t,24,'车头调了个方向。车斗里已经没粮了。','motor')
}
// The blue door stays in the shelter unless both bearers reach its actual ends.
// A dropped door is picked up where it landed. A patient who already left is never respawned.
function southBed24(d,dt,oak,man,patient){
 const h=d.haul,t=d.truck,b=d.door,driver=d.units[1];
 if(!h.yardAt){h.yardAt=d.tick;localHaul24(d,t,24,'车轮声又近了。「小满，棚里的人呢？」','motor')}
 if(!offBoard24(oak,8.11,6.2,dt))return;
 if(h.bed==='shelter'&&(patient.transferred||patient.gone||patient.hp<=0||!b.onBoard)){
  h.bed='missed';logHaul24(d,'noPickup',{who:patient.id})
 }
 if(h.bed==='missed'||h.bed==='aboard'){
  if(h.bed==='aboard'&&!man.riding){
   if(!freeDutySX(man))return;
   if(!man.board24&&!goDutySX(man,7.98,6.84,dt,'从后踏板上车',1.44,.13))return;
   if(!board24(d,man,-2.9,.68,dt))return
  }
  if(freeDutySX(oak))goDutySX(oak,9.45,8.26,dt,'留院接岗');
  if(t.broken||driver.hp<=0||!driver.riding||driver.gone||gapSX(oak,t)<4.5)return;
  t.phase='south';logHaul24(d,'south',{who:d.units.filter(e=>e.riding&&!e.gone).map(e=>e.id)});
  localHaul24(d,t,22,h.bed==='missed'?'引擎又响了，车斗仍然空着。':'「小满，扶稳门板！」大栎留在了院里。','motor');return
 }
 if(!freeDutySX(man)||!freeDutySX(oak)||patient.hp<=0||patient.gone||patient.transferred||t.broken){
  if(b.phase==='returnCarry'){
   b.phase='returnDown';b.lift=0;
   if(h.slide>0&&h.slide<.32)h.slide=0;
   b.y=h.slide>=.32?Math.max(1.9,b.y):heightSX(b.x,b.z)+.095;
   logHaul24(d,'bedDown',{who:patient.id},b)
  }
  for(const c of [man,oak])if(freeDutySX(c))faceDutySX(c,c.yaw,'idle');
  return
 }
 // Turn the long axis towards the truck while the bearers go to the handles.
 const yaw=b.yaw||0,dir=sin(yaw),cross=cos(yaw);
 let ready=true;
 for(const [e,s] of [[man,-1],[oak,1]]){
  const x=b.x+s*1.83*dir,z=(h.carry>=1?t.z+2.95:b.z)+s*1.83*cross;
  if(!goDutySX(e,x,z,dt,'抬蓝门上车',1.74,.085))ready=false;
  else faceDutySX(e,s<0?yaw:yaw+PI,'bear')
 }
 if(!ready)return;
 if(h.bed==='shelter'){h.bed='lift';b.lift=0;h.baseX=b.x;h.baseZ=b.z;h.carry=0;h.slide=0}
 if(b.phase!=='returnCarry'){b.phase='returnCarry';logHaul24(d,'bedUp',{hands:['man','oak']},b)}
 b.lift=Math.min(1,b.lift+dt/1.45);
 if(b.lift>=1&&h.carry<1){
  h.bed='load';
  const next=Math.min(1,h.carry+dt/9);
  const x=mix(h.baseX,t.x+1.18,sm(.21,.66,next)),z=mix(h.baseZ,t.z+2.95,sm(.55,1,next));
  if(Math.hypot(x-d.player.x,z-d.player.z)>1.66){
   h.carry=next;b.x=x;b.z=z;b.yaw=PI*.5*sm(0,.41,next)
  }
 }
 b.y=heightSX(b.x,b.z)+.095+.835*b.lift;
 if(h.carry>=1){
  // Bearers stop alongside the bed. Raise above the boards, slide in, lower.
  h.slide=Math.min(1,h.slide+dt/4.2);
  b.z=t.z+2.95*(1-sm(.32,.78,h.slide));
  b.y=mix(.93,2.94,sm(0,.32,h.slide))-1.04*sm(.78,1,h.slide);
  if(h.slide>=1){
   h.bed='aboard';b.phase='aboard';patient.riding=true;patient.transferred=true;
   logHaul24(d,'loadedDoor',{who:patient.id,from:'shed',to:t.id});
   man.job='陪护绒生';oak.job='留院接岗'
  }
 }
 patient.x=b.x;patient.z=b.z;patient.job='蓝门转运'
}
function stepHaul24(d,dt){
 const t=d.truck,h=d.haul,[g,driver,man,oak,clerk,patient]=d.units;
 if(!t.route24)return;
 relayStep24(d,dt);
 if(t.phase==='well'&&(oak.board24||h.north==='seated'||offBoard24(oak,t.x-4.18,t.z,dt))){
  if(h.delivered<12)unload24(d,dt,oak);
  else northAid24(d,dt,oak,d.units[10])
 }
 if(t.phase==='yard')southBed24(d,dt,oak,man,patient);
 if(h.bed==='aboard'){
  const b=d.door,q=convoyPoint24(t,-1.18,1.90,0);
  b.x=patient.x=q.x;b.y=q.y;b.z=patient.z=q.z;b.yaw=t.yaw-PI*.5
 }
 if((t.phase==='south'||t.phase==='gone')&&freeDutySX(oak)){
  if(oak.role==='porter'){
   oak.role='guard';oak.rank7='上等兵';oak.post=0;oak.wait=0;oak.nav=null;
   eventSX('camp7',{who:oak.id,what:'rearm'})
  }
  shiftDutySX(oak,dt,[[9.45,8.26,2.5,26],[10.33,5.8,.3,24],[6.93,9.45,1.1,20]],'替班看守','watch')
 }
 if(t.phase==='gone'&&h.north!=='away'){
  for(const e of [driver,d.units[10],man,patient])if(e.riding)e.gone=true;
  h.north='away';logHaul24(d,'southExit',{destination:'南线',who:[driver,d.units[10],man,patient].filter(e=>e.riding).map(e=>e.id)})
 }
}
