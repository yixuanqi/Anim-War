// D2.4-B. The old 01–06 yard stays in the same world coordinates.
// A bank exercise is opened from the title and never shares the campaign slot.
const study24=['#shore','#ford'].includes(location.hash)?location.hash.slice(1):'chapter';
const water24=-3.03,band24=z=>z< -32&&z> -60;
const watchNames24=['west24','east24'];
let breakMeshes24=[],seenBreak24=null,waterLines24,flag24,braces24=[];
function riverInit24(d){
 const p=d.player;
 p.layer='land';
 if(study24!=='chapter')Object.assign(p,{x:12.4,z:-26,yaw:PI,view:PI,pitch:.025,prone:0,stance:1,crouch:1,cold:.29});
 d.river={v:1,phase:study24==='ford'?'broken':'open',warnAt:-1,journey:[],side:'south',tracks:{},wet:false,stamp:0};
 // Temporary sentry tests, no convoy events or new campaign plot.
 for(const [id,name,x,z,yaw] of [['west24','桥房观察员',-39.12,-62.72,.6],['east24','查验兵',72.8,-30.6,1.8]]){
  d.units.push({id,name,x,z,yaw,role:'guard',mode:'duty',job:'看守',pose:'watch',hp:80,speed:0,wait:0,post:0,
   sack:false,riding:false,gone:false,watch24:true,homeX:x,homeZ:z,layer:'land'});
 }
}
function riverValid24(d){
 const w=d.river,p=d.player;
 return w?.v===1&&['open','warning','broken'].includes(w.phase)&&['land','timber','stone','ford'].includes(p.layer)&&
 Array.isArray(w.journey)&&w.tracks&&watchNames24.every(id=>d.units.some(e=>e.id===id&&e.role==='guard'&&e.watch24))&&
 p.x>=-84&&p.x<=88&&p.z>=-91&&p.z<=44&&(band24(p.z)?
 (p.layer==='timber'?Math.abs(p.x+44)<1.9&&!(w.phase==='broken'&&Math.abs(p.z+46)<3.55):
 p.layer==='stone'?Math.abs(p.x-67)<4.18:p.layer==='ford'&&fordPath24(p.x,p.z)):p.layer==='land')
}
function inDeck24(l){return l==='timber'||l==='stone'}
function deckY24(){return 0}
function riverFoot24(p){return inDeck24(p.layer)?0:heightSX(p.x,p.z)}
function riverFloor24(p){return inDeck24(p.layer)?deckY24:heightSX}
function riverWet24(p){return p.layer==='ford'&&heightSX(p.x,p.z)<water24+.04}
function banksY24(x,z,old){
 if(z> -18&&x>=-37&&x<=38)return old;
 // Smooth the approaches without flattening the old, verified ditch.
 const t=sm(18,32,-z);
 if(z> -32){
  const knoll=1.33*wave(x,z,-13,-25,9,5)+1.86*wave(x,z,41,-23,12,7)+1.53*wave(x,z,-66,-28,14,5);
  const lip=2.36*sm(1.37,5.24,Math.abs(x))*sm(18,20.65,-z)*sm(24.1,21.1,-z)*sm(21,12,Math.abs(x-4));
  return lip+old*(1-t)+knoll*sm(18,22,-z)*(1-sm(27,32,-z));
 }
 if(z>=-60){
  const bankSlope=1.91+7.09*sm(6.5,4.3,Math.abs(x+47));
  return -3.44*sm(32,32+bankSlope,-z)*sm(60,60-bankSlope,-z)
 }
 const b=sm(61,89,-z);
 return b*(8.4+1.1*cos(x*.09)) +sm(61,68,-z)*(3.52*wave(x,z,-25,-66.25,8,4.5)+1.67*wave(x,z,28,-69,11,7)) + sm(90,129,-z)*12;
}
// At the two landings, a path below the west abutment turns under the deck.
// Beyond the outer stakes the current is deep. No hidden ferry connection.
function fordPath24(x,z){
 let s=Math.abs(z+46);
 return x>=-51.4&&x<=(s>6.7?-47.38:-42.75)&&(s>4.58||x>=-45.34);
}
function riverLane24(x,z,from,w,load='walk'){
 if(x< -84||x>88||z< -91||z>44)return '';
 if(!band24(z))return 'land';
 const t=from==='land'||from==='timber',s=from==='land'||from==='stone';
 if(t&&Math.abs(x+44)<1.9&&load!=='vehicle'){
  if(w.phase==='warning'&&from!=='timber')return '';
  if(w.phase==='broken'&&Math.abs(z+46)<3.55)return '';
  return 'timber'
 }
 if(s&&Math.abs(x-67)<4.18)return 'stone';
 return load==='walk'&&(from==='land'||from==='ford')&&fordPath24(x,z)?'ford':''
}
function riverMove24(p,dx,dz){
 const w=sx.river;
 if(riverWet24(p)){dx*=.64;dz*=.64}
 function tryMove(x,z){
  const layer=riverLane24(x,z,p.layer,w);
  if(!layer){
   if(x< -84||x>88||z< -91||z>44)w.edge='山路到此为止 · 沿河谷折回';
   else if(w.phase!=='open'&&Math.abs(x+44)<2)w.edge='桥板松脱 · 退到桥头找木桩';
   else w.edge='急流 · 沿岸寻找浅处';
   w.edgeUntil=sx.tick+35;return
  }
  if(bodyBlockedSX(p,x,z,p.prone,p.crouch,p.yaw,layer))return;
  const last=p.layer;
  p.x=x;p.z=z;p.layer=layer;
  if(last!==layer){
   if(layer!=='land'){w.start=w.side;w.enter=sx.tick}
   else{
    const side=z<=-60?'north':'south';
    if(w.side!==side){
     w.journey.push({by:last,to:side,tick:sx.tick,hp:Math.ceil(p.hp),wet:w.wet});w.side=side;
     eventSX('cross24',side+' '+last);w.arrived=sx.tick;
     noteSX(side==='north'?'过河了。教堂的尖顶就在这边。':'又回到南岸。远处是那架缺叶风车。',4)
    }else eventSX('retreat24',last)
   }
  }
 }
 if(dx)tryMove(p.x+dx,p.z);
 if(dz)tryMove(p.x,p.z+dz)
}
// A single support surface is used by movement, character, sight and muzzle.
// The slab is still solid to camera, bullets and a person below it.
function support24(x,z,layer){
 // A crawling head can already be on the deck before the pelvis crosses the lip.
 if(inDeck24(layer)||layer==='land'&&band24(z)&&(Math.abs(x-67)<4.85||Math.abs(x+44)<2.52))return 0;
 return heightSX(x,z)
}
function bridgeStress24(w){
 if(w.phase!=='open')return;
 w.phase='warning';w.warnAt=sx.tick;eventSX('bridgeWarn',sx.tick)
}
function riverStep24(){
 const w=sx.river,p=sx.player;
 if(w.phase==='warning'&&p.layer!=='timber'&&sx.tick-w.warnAt>=90){
  w.phase='broken';eventSX('bridgeClosed',sx.tick);dynamicSX(sx)
 }
 if(riverWet24(p)){
  if(!w.wet){eventSX('wet24',p.layer);noteSX('水漫过了绑腿。贴着桥桩走，别进急流。',4)}
  w.wet=true;p.cold=Math.max(.79,p.cold);w.lastWet=sx.tick;
  p.energy=Math.max(0,p.energy-(sx.bag.coat?.054:.10));
  if(p.move>.15&&sx.tick%28===0)soundSX('rustle')
 }
 if(w.wet&&sx.tick-w.lastWet<(sx.bag.coat?450:1540)){
  p.cold=Math.max(p.cold,sx.bag.coat?.38:.68);
  if(p.move>.1&&!sx.bag.coat)p.energy=Math.max(0,p.energy-.017);
 }else if(w.wet)w.wet=false;
 if(sx.tick%6===0&&!sxPage)trail24(p,w);
}
function riverDuty24(d,dt){
 // Only visual watch beats. No scripted awareness or mandatory firing.
 for(const e of d.units){
  if(!e.watch24||!freeDutySX(e))continue;
  e.pose='watch';
  if(gapSX(e,{x:e.homeX,z:e.homeZ})>.16){
   goSX(e,e.homeX,e.homeZ,dt,1.9,.14);continue
  }
  const west=e.id==='west24',t=d.sec%(west?19:22);
  e.speed=0;
  const yaw=west?(t<5.5?-.32:t<8?1.38:t<10?-.97:2.48):(t<6?-1.19:t<10.5?.42:t<15?-2.05:1.37);
  e.yaw+=clamp(vAngle(yaw-e.yaw),-dt*1.52,dt*1.52)
 }
}
function watchStep24(e,x,z,dt,speed,tol){
 // Shore watchmen investigate locally; do not route an actor off a cliff.
 const r=gapSX(e,{x,z});if(r<=tol){e.speed=0;return true}
 const k=Math.min(r,speed*dt)/r;
 const nx=e.x+(x-e.x)*k,nz=e.z+(z-e.z)*k;
 e.yaw=Math.atan2(x-e.x,z-e.z);e.speed=0;
 for(const [u,v] of [[nx,nz],[nx,e.z],[e.x,nz]]){
  if(Math.hypot(u-e.homeX,v-e.homeZ)>5.5||band24(v)||blockSX(u,v,2,.35))continue;
  if(Math.hypot(u-e.x,v-e.z)<.001)continue;
  e.x=u;e.z=v;e.speed=speed;return false
 }
 return true
}
function bridgeSolids24(d){
 if(!d.river)return;
 if(d.river.phase!=='broken')transientSX.push(...braces24)
}
