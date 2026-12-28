// One state dictionary for the QA matrix and the in-browser viewer.
const playerStates={
 idle:{},walk:{move:1,forward:1},run:{move:1,forward:1,run:1},back:{move:1,forward:-1},
 left:{move:1,strafe:-1},right:{move:1,strafe:1},turn:{},listen:{listen:1},
 crouch:{crouch:1},sneak:{crouch:1,move:1,forward:1},prone:{prone:1},crawl:{prone:1,move:1,forward:1},
 reverse:{prone:1,move:1,forward:-1},side:{prone:1,move:1,strafe:1},dive:{prone:1,dive:.68},
 carry:{armed:true},aim:{armed:true,aim:1},fire:{armed:true,aim:1,recoil:1},
 lowAim:{crouch:1,aim:1,armed:true},lowFire:{crouch:1,aim:1,armed:true,recoil:1},
 floorAim:{prone:1,aim:1,armed:true},floorFire:{prone:1,aim:1,armed:true,recoil:1},
 hurt:{pain:1,bleed:1},press:{press:1,bleed:1},wrap:{wrap:.5},bound:{bound:true},
 cold:{cold:1},exhaust:{energy:1},coat:{coat:true},vault:{crouch:1,vault:.5}
};
const dutyStates={
 guard:['watch','tie','hammer','bear','fire'],driver:['tie','hammer','ride'],
 man:['stoop','sack','stack','hammer','tie','bear','tend'],oak:['stoop','sack','stack','hammer','tie','bear','ride'],
 clerk:['ledger','stamp'],patient:['rest','lift','board','hurt','down','gone']
};
if(typeof D24BANK!=='undefined'&&D24BANK){
 dutyStates.west24=['watch','fire'];dutyStates.east24=['watch','fire']
}
for(const id in dutyStates)if(id!=='patient')dutyStates[id]=['idle','walk','run','turn',...dutyStates[id],'notice','contact','search','hurt','down','gone'];
const qaDt=1/30;
function heroFrame(p,dt=qaDt,j=null){
 sx.bag.coat=!!p.coat;hero.position.set(p.x,heightSX(p.x,p.z)+p.lift,p.z);hero.rotation.y=p.yaw;
 poseSX(dt,{...p,urgency:p.dive/.68,pitch:-p.pitch,carry:p.armed||p.aim>.05,fatigue:1-sm(2,46,p.energy),floor:heightSX});
 if(j||m6Job){m6ArtView(sx,j);m6Pose(p,j)}
 if(typeof finishHeroSX==='function'&&useMotionFix)finishHeroSX(p,j,dt);
}
function resetQA(){
 startPoseQA();
 if(typeof resetMotionSX==='function')resetMotionSX()
}
function heroEdge(from,to,n=32){
 const base={...sx.player,x:-21.95,z:22,prone:0,crouch:0,pain:0,cold:0,pitch:0,yaw:PI,stance:0};
 const a={...base,...playerStates[from]},b={...base,...playerStates[to]};
 return Array.from({length:n},(_,i)=>{
  const t=i/(n-1),u=sm(.12,.84,t),p={...base};
  for(const k in {...a,...b})p[k]=typeof (b[k]??a[k])==='number'?mix(a[k]||0,b[k]||0,u):u<.5?a[k]:b[k];
  if(to==='dive'){p.prone=mix(a.prone,1,clamp((t-.12)*3.9,0,1));p.dive=t<.12?0:Math.max(0,.68-t+.12)}
  if(to==='turn'||from==='turn')p.yaw+=t*2.7;
  if(to==='vault'){p.vault=clamp((t-.12)/.88,0,1);p.lift=sin(PI*p.vault)*.94}
  if(to==='wrap')p.wrap=clamp((t-.12)/.88,0,1);
  p.stance=p.prone>.6?2:p.crouch>.5?1:0;
  return p
 })
}
function workerFrame(e,key,i,n,dt=qaDt){
 const u=i/(n-1),speed=key==='run'?3.2:['walk','search','sack'].includes(key)?1.2:0;
 Object.assign(e,{mode:['notice','contact','search'].includes(key)?key:key==='fire'?'contact':'duty',
  pose:['watch','stoop','tend','hammer','ledger','stamp','tie','stack','sack','bear'].includes(key)?key:'idle',
  hp:key==='down'?0:key==='hurt'?12:e.id==='patient'?25:80,hurt:key==='hurt'?1-u:0,
  flash:key==='fire'?.16*(1-u):0,wait:2.68*u,sack:key==='sack'||key==='stack',
  riding:key==='ride',gone:key==='gone',speed});
 if(key==='turn')e.yaw+=dt*2;
 e.x+=speed*sin(e.yaw)*dt;e.z+=speed*cos(e.yaw)*dt;sx.sec+=dt;
 sx.door.onBoard=['lift','board'].includes(key);sx.door.lift=key==='board'?1:u;
 sx.door.y=heightSX(e.x,e.z)+.15+.6*sx.door.lift;
 const all=sx.units;sx.units=[e];drawDutySX(sx,dt);sx.units=all;
 return dutyActorsSX.get(e.id)
}
