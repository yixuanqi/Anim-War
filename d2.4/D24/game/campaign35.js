// The check point gates are physical. Knowing a report is never a prerequisite.
const frontTrial35=typeof location!=='undefined'&&!trial34&&!drill32&&new URLSearchParams(location.search).get('front')==='1';
const routeNames35={west:'西侧林道',road:'公路检查站',drain:'东侧排水沟'};
const isWarden35=e=>e.id===4||e.id===5;
function friendly35(){return !indoors()&&!combat.range&&player.z<=-178}
function march35(){
 return life.march35??={side:null,crossing:null,seenRain:false,showers:0,fires:0,bridge:'',tookRoad:false}
}
let signs35=[],lastSite35='',atHome35=false;
const messageFlag35='<path d="M11 42V6" stroke="#55331e" stroke-width="4"/><path d="M12 7C22 2 30 14 43 11L43 31C28 36 25 22 12 28Z" fill="#397a9a"/><path d="M14 15C23 11 32 23 42 19" stroke="#fff6d9" stroke-width="5" fill="none"/>';
fieldIllustrations.map='<path d="M3 11L17 5L30 11L44 5V37L30 43L17 37L3 43Z" fill="#ffe5ac"/><path d="M17 5V37M30 11V43" stroke="#ba8a4f"/><path d="M7 32Q14 17 24 26T41 13" stroke="#538270" stroke-dasharray="3 4" fill="none"/><path d="M34 11L41 18M34 18L41 11" stroke="#b54b36"/>';
fieldIllustrations.flag35=messageFlag35;
function addSites35(){
 const note=(id,x,z,fx,fz,y,label)=>({id,kind:'sign35',x,z,fx,fz,y,label,verb:'阅读',reach:1.85});
 const chapel=note('chapel',11,-78.12,11,-79.4,land(11,-79.4)+2.15,'救护站留言');
 const order=note('order',-1,-57.2,-1,-57.87,land(-1,-57.87)+1.56,'值勤单');
 const meet={id:'sentry35',kind:'salute35',x:0,z:-189.6,fx:1.6,fz:-191,y:7.45,label:'三连哨兵',verb:'向哨兵报到',reach:3.3};
 outsideStops.push(chapel,order,meet);
 signs35=[chapel,order,meet];
 // A hand-painted blue cross and a posted note in front of the former aid station.
 for(const s of [chapel,order]){
  const large=s===chapel,root=group(scene,s.fx,land(s.fx,s.fz),s.fz),y=large?1.45:1.1;
  box(root,0x84522e,0,y/2,0,.135,y,.13);
  box(root,0x916038,0,y,0,large?1.65:.95,large?1:.69,.12);
  box(root,0xffe9af,large?.28:0,y,.08,.54,.57,.03);
  for(let i=0;i<4;i++)box(root,0x836242,large?.28:0,y+.11-.082*i,.101,i%2?.23:.35,.017,.015,0);
  if(large){
   box(root,0xe7e3b8,-.4,y,.08,.59,.62,.04);
   box(root,0x397a99,-.4,y,.111,.14,.466,.024);
   box(root,0x397a99,-.4,y,.128,.46,.147,.024)
  }
  solid(s.fx,s.fz,.18,.16,0,y)
 }
}
// The same letter can be found on the sill in any unsearched cottage, once per run.
function letterSite35(){
 const letter=noteLetter35();
 insideStops.push(letter);
 const root=group(houseRoot,letter.fx,1.365,letter.fz);
 box(root,0xfce4b5,0,0,0,.53,.36,.039);
 for(const side of [-1,1])box(root,0xbb9253,side*.12,.07,.03,.30,.013,.01,0).rotation.z=side*.56;
 oval(root,0xc84331,0,0,.042,.059,.059,.02);
 letter.prop=root;signs35.push(letter)
}
function noteLetter35(){
 return {id:'letter',kind:'sign35',x:2.2,z:-3.15,fx:2.2,fz:-4.6,y:1.68,label:'窗台来信',verb:'阅读',reach:1.5}
}
function contact35(){
 if(combat.range||life.field31?.captive||isDead32())return null;
 return signs35.find(s=>indoors()===(s.id==='letter')&&!isEmpty(s)&&gapTo(s)<s.reach)||null
}
function read35(s){
 if(known35(s.id))return openIntel35();
 taskStart('read35',1.7,'展开纸条',s,null,()=>{
  learn35(s.id);remember();
  sheet('mail35',reports35[s.id][0],'map',region()+'　·　'+timeStr(life.time),
   '<p class="excerpt35">'+intelText35(s.id)+'</p><p class="tip">已记入战地手记。'+nextIntel35()+'。</p><footer><button id="trace35">查阅手记</button><button class="primary" id="pack35">收好</button></footer>',()=>{
    $('#trace35').onclick=()=>{panelClose();openIntel35()};
    $('#pack35').onclick=panelClose
   })
 })
}
function startFront35(){
 document.body.classList.add('frontTrial35');
 supplyTrial34();changeQty('wood',2);changeQty('bread',1);
 Object.assign(life,{time:15.86,energy:91,water:80,food:75});
 life.field31.bridged=true;learn35('chapel');learn35('order');
 params.carry=false;updateToggles();front31.grace=3;
 spawnFront35('road');frontMenu35()
}
function spawnFront35(path){
 const [x,z]={west:[-32,-117],road:[0,-117],drain:[37,-119]}[path];
 still();panelClose();params.carry=false;params.crouch=false;params.run=false;rate=1;
 Object.assign(player,{x,z,y:floorAt(x,z),heading:PI});
 hero.position.set(x,player.y,z);hero.rotation.y=PI;
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.16;rig.dist=7.4;rig.zoom=rig.wanted=1;
 life.trail32=[];march35().side='south';traceTravel32();updateToggles();
 front31.grace=3;last=0;
 say('北坡演练 · '+routeNames35[path]+'　越过封锁线，去蓝白旗下报到。',4)
}
function frontMenu35(){
 sheet('front35','北坡演练','flag35','独立体验 · 不影响正式存档',
  '<p class="tip">绕过或击退守军，找到北坡的蓝白旗。选择出发地，途中仍可改道。</p>'+
  ['west','road','drain'].map((id,i)=>'<button class="row" data-front="'+id+'">'+itemIcon(['wood','clock','water'][i])+'<div><strong>'+routeNames35[id]+'</strong><small>'+['顺林径绕行，猎人小屋旁有补给。','整点哨兵离岗，留意横向巡逻。','靠近石拱，蹲低穿过积水。'][i]+'</small></div><b>›</b></button>').join(''),()=>{
   for(const b of document.querySelectorAll('[data-front]'))b.onclick=()=>spawnFront35(b.dataset.front)
  })
}
function journeyFrame35(dt){
 const b=$('#story35'),s=contact35(),hint=$('#touch35');
 const inPlay=!combat.range&&!life.field31?.captive&&!locked()&&!survey33&&!trial34;
 b.hidden=!inPlay;
 hint.hidden=!(inPlay&&s);
 if(!hint.hidden){
  put('#touch35',(innerWidth>=850?'E　':'')+(s.kind==='salute35'?'向三连报到':s.verb+s.label));
  hint.onclick=()=>interact(s)
 }
 if(indoors())signs35[signs35.length-1].prop.visible=!known35('letter');
 if(!inPlay)return;
 const trip=march35(),z=player.z,x=player.x;
 if(!indoors()&&dt>0){
  if(z> -145)trip.side='south';
  if(trip.side==='south'&&z<=-150&&z> -156)trip.crossing=routeNorth35(x);
  if(z< -155&&trip.side==='south'&&trip.crossing){
   trip.side='north';trip.path=trip.crossing;learn35(trip.path);
   say('已穿过'+routeNames35[trip.path]+'，向北坡的蓝白旗靠拢。',3);
   remember()
  }
  if(z<river(x)-5.1&&!trip.bridge){
   trip.bridge=x< -11?'westBridge':'mainBridge';learn35(trip.bridge)
  }
  if(friendly35()){
   if(!atHome35){
    atHome35=true;learn35('flag');clearSight();if(routePlan?.stop?.kind!=='salute35')routePlan=null;
    params.carry=params.crouch=params.run=false;rate=1;updateToggles();
    say('蓝白旗，是自己人。靠近营门的哨兵报到。',4);
    playScore35();remember()
   }
  }else if(atHome35){atHome35=false;syncMusic35()}
 }
 const road=z< -114&&z> -153&&Math.abs(x)<18&&!indoors()&&known35('order');
 const label=road&&front31.ai.units[7]?.hp>0?(relief35()?'换防中 · 注意巡逻':'公路守哨 · 整点换防'):nextIntel35();
 if(label!==lastSite35){lastSite35=label;$('#story35 span').textContent=label}
}
