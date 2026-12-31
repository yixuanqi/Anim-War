// D2.4-D1. The old 01–06 yard stays in the same world coordinates.
// A bank exercise is opened from the title and never shares the campaign slot.
const study24=['#shore','#ford','#forest'].includes(location.hash)?location.hash.slice(1):'chapter';
const water24=-3.03,band24=z=>z< -32&&z> -60;
const watchNames24=['west24','east24'];
let breakMeshes24=[],seenBreak24=null,waterLines24,flag24,braces24=[];
// The safety envelope is *behind* the rock faces and freight sheds.
// Use the same envelope for movement, changes of posture and save validation.
const onSheet71=(x,z)=>x>=-101&&x<=101&&z>=-115&&z<=72;
const shutters71=[];
function riverInit24(d){
 const p=d.player;
 p.layer='land';
 if(study24==='forest')Object.assign(p,{x:-28,z:50.45,yaw:-1.56,view:-1.56,pitch:.09,prone:0,stance:0,crouch:0});
 else if(study24!=='chapter')Object.assign(p,{x:12.4,z:-26,yaw:PI,view:PI,pitch:.025,prone:0,stance:1,crouch:1,cold:.29});
 d.river={v:2,phase:study24==='ford'?'broken':'open',fightAt:-1,shutAt:-1,warnAt:-1,hitAt:-1,closedAt:-1,journey:[],side:'south',tracks:{},wet:false,stamp:0};
 initPosts24(d);
}
function riverValid24(d){
 const w=d.river,p=d.player;
 return w?.v===2&&validBreach24(d)&&['open','warning','broken'].includes(w.phase)&&['land','timber','stone','ford'].includes(p.layer)&&
 Array.isArray(w.journey)&&w.tracks&&validPosts24(d)&&
 onSheet71(p.x,p.z)&&(band24(p.z)?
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
 if(!onSheet71(x,z))return '';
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
   if(!onSheet71(x,z))w.edge='前面是陡崖 · 沿山脚折回';
   else if(w.phase!=='open'&&Math.abs(x+44)<2)w.edge=w.phase==='broken'?'桥面断了 · 沿布桩涉水或绕东桥':'桥板在晃 · 先离开桥头';
   else w.edge='急流 · 沿岸寻找浅处';
   w.edgeUntil=sx.tick+35;return
  }
  if(layer==='ford'&&w.phase==='warning'&&underFall24(x,z)&&!underFall24(p.x,p.z)){
   w.edge='桥板在掉，先别往桥底走';w.edgeUntil=sx.tick+36;return
  }
  if(bodyBlockedSX(p,x,z,p.prone,p.crouch,p.yaw,layer))return;
  // Both axis steps must leave room to finish the requested ascent.
  const rising=p.stance===0&&(p.prone>0||p.crouch>0)||p.stance===1&&p.prone>0;
  if(rising&&bodyBlockedSX(p,x,z,0,Number(p.stance===1),p.yaw,layer))return;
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
function riverStep24(){
 const w=sx.river,p=sx.player;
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
 tickPosts24(d,dt);
}
function watchStep24(e,x,z,dt,speed,tol){
 return walkPost24(e,x,z,dt,speed,tol)
}
function bridgeSolids24(d){
 if(!d.river)return;
 if(d.river.phase!=='broken')transientSX.push(...braces24)
 for(const {east,x,z,y,h,mesh} of shutters71){
  const t=east?d.haul?.relay:d.truck;
  // Drive both mesh and blocker from the actual truck axle. Hold the door
  // open if somebody entered ahead of it, including on a resumed save.
  const u=t&&(east?t.phase==='depart':t.phase==='south')?(east?t.x-x:t.z-z):-20;
  const inside=p=>east?p.x>x-1.35&&Math.abs(p.z-z)<2.9:p.z>z-1.35&&p.z<58.7&&Math.abs(p.x-x)<2.9;
  const clear=(u>=0||t?.phase==='gone')&&(inside(d.player)||d.units.some(e=>!e.riding&&!e.gone&&e.hp>0&&inside(e)));
  const lift=clear?1:sm(-7.9,-4.1,u)*(1-sm(3.72,5.98,u));
  mesh.position.y=y+lift*h;
  mesh.visible=lift<.999;
  if(mesh.visible){
   mesh.scale.y=1-lift;
   const size=mesh.scale.y*h;
   transientSX.push(solidSX(x,mesh.position.y+size/2,z,east?.19:4.76,size,east?4.76:.19,'freightDoor'))
  }
 }
}
