// Data and attachment points are independent of playback and camera state.
const wardrobe={

  hat:{title:'头饰',labels:['橄榄钢盔','栗红贝雷帽','不戴帽子']},
  scarf:{title:'围巾',labels:['莓果红','湖水蓝','蜂蜜黄','不戴围巾']},
  coat:{title:'外套',labels:['野战夹克','海蓝呢大衣','金黄风衣','卷袖衬衫']},
  bag:{title:'背包',labels:['行军背包','胡萝卜小包','不背包']}
};
const defaults={shape:1,hat:0,scarf:0,coat:0,bag:0};
const wearing={...defaults};
const body={amount:1};
const storageKey='homebound.p3.wardrobe';
let syncLook32;
function setLook32(look){
 Object.assign(wearing,defaults);
 for(const [k,v] of Object.entries(wardrobe)){
  if(Number.isInteger(look?.[k])&&v.labels[look[k]])wearing[k]=look[k];
 }
 applyLook();syncLook32?.()
}
// Rolled sleeves follow the animated upper arm, leaving the forearm free.
const linen34=group(trunk),ivory34=0xffe7ae,hem34=0xe4b97b;
turned(linen34,ivory34,[[0,-.058],[.314,-.054],[.353,-.043],[.363,.012],[.334,.295],[.319,.51],[.297,.683],[.249,.766],[0,.79]],.81);
turned(linen34,olive,[[.29,-.069],[.351,-.056],[.356,.008],[.34,.019]],.816,.007);
cord(linen34,hem34,[[0,.023,.294],[0,.26,.275],[0,.48,.262],[0,.71,.228]],.009);
for(const side of [-1,1]){
 const lapel=box(linen34,0xfff1cb,.102*side,.665,.207,.121,.218,.041,.016,.006);
 lapel.rotation.order='YXZ';lapel.rotation.y=.29*side;lapel.rotation.x=-.39;lapel.rotation.z=-.56*side
}
for(let i=0;i<3;i++)oval(linen34,0xa66e34,0,.145+i*.156,.298-i*.014,.023,.021,.011,.004);
for(const arm of arms){
 arm.rolled34=turned(arm.upper,hem34,[[0,-.147],[.113,-.144],[.124,-.137],[.136,-.087],[.135,-.075],[.12,-.067]],.99,.007)
}
for(const c of [ivory34,hem34])paints.get(c).onBeforeCompile=jacket.material.onBeforeCompile;
function visibleCoat34(){
 return honey.visible?2:winter.visible?1:linen34.visible?3:0
}
function applyLook(look=wearing){
 capacity=capacity34();
 const {shape,hat,scarf:neck,coat,bag}=look;
 const q=body.amount=1, H=1-.183*q,W=1+.086*q;
 head.scale.set(1+.262*q,1+.196*q,1+.184*q);
 trunk.scale.set(W,H,1+.088*q);
 gear.tail.scale.set(1,1/H,1);
 for(const e of ears)e.scale.set(1+.074*q,1-.105*q,1);
 for(const e of eyes){
  e.scale.x=1+.181*q;e.position.y=-.095-.011*q;
 }
 for(const {upper,fore,paw,cuff} of arms){
  upper.scale.x=upper.scale.z=fore.scale.x=fore.scale.z=1+.099*q;
  paw.scale.set(1+.162*q,1+.106*q,1+.16*q);
  cuff.scale.setScalar(1+.105*q);
 }
 for(const l of legs){
   l.foot.scale.set(1+.095*q,1,1);
   l.thigh.scale.x=l.calf.scale.x=1+.068*q;
 }
 steelCap.visible=hat===0;beret.visible=hat===1;
 scarf.visible=neck!==3;collar.visible=!scarf.visible;
 scarf.scale.set(W,1,1+.11*q);
 const tones=[[red,0xd82920,0xff4534,0xe92b2c],[0x37879d,0x245874,0x37879d,0x245874],[0xffbc3e,0xc77823,0xffbc3e,0xc77823]][neck]||[];
 if(scarf.visible)[scarf.children[0],scarf.children[1],...ribbons.map(r=>r.children[0])].forEach((m,i)=>m.material=paints.get(tones[i]));
 tunic.visible=jacket.visible=seam.visible=coat===0;
 winter.visible=coat===1;honey.visible=coat===2;linen34.visible=coat===3;
 const [sleeves,cuffs,pants]=[[green,0x85802f,olive],[0x477e8e,0xead5a6,0x345e74],[0xe6a036,0xb87824,0x704f30],[ivory34,hem34,olive]][coat];
 for(const arm of arms){
  arm.upper.material=paints.get(sleeves);arm.fore.material=paints.get(coat===3?fur:sleeves);
  arm.rolled34.visible=coat===3;arm.cuff.visible=coat!==3;
  arm.cuff.material=paints.get(cuffs);
 }
 for(const leg of legs)leg.thigh.material=leg.calf.material=paints.get(pants);
 gear.straps.visible=gear.pack.visible=bag!==2;
 gear.straps.scale.setScalar(coat===0?1:1.045);
 fieldPack.forEach(m=>m.visible=bag===0);
 satchel.visible=bag===1;
}
function initWardrobe(){
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||localStorage.getItem('homebound.p2.wardrobe')||localStorage.getItem('homebound.p1.wardrobe')||localStorage.getItem('homebound.p01.wardrobe'));
  setLook32(saved)
 }catch{}
 const fold=$('#fold'),slots=$('#slots'),tabs=$('#kitTabs34'),keys=['coat','hat','scarf','bag'];
 let which='coat',pick=0,notice='';
 const advice={
  coat:['轻便透气，适合白天行军。','挡寒保暖，淋湿后不容易干。','挡雨防风，赶路时留意闷热。','卷起袖子散热，外套收进背包。'],
  hat:['挡雨，兼顾头部防护。','轻便保暖，适合凉爽的清晨。','散热更快，头部失去防护。'],
  scarf:['围巾保暖，三色可自由变换。','围巾保暖，三色可自由变换。','围巾保暖，三色可自由变换。','敞开领口，跑起来更凉快。'],
  bag:['长途行军用，能装下 26 格物资。','轻装行军，能装下 16 格物资。','只靠随身口袋，能装下 8 格物资。']
 };
 const tabButtons=keys.map(k=>{
  const b=document.createElement('button');
  b.textContent=wardrobe[k].title;
  b.onclick=()=>{which=k;pick=wearing[k];notice='';sync()};
  tabs.append(b);return b
 });
 const choices=Array.from({length:4},(_,i)=>{
  const b=document.createElement('button');
  b.onclick=()=>{pick=i;notice='';sync()};
  slots.append(b);return b
 });
 function lockedLook(){return isDead32()||!!life.field31?.captive||combat.range}
 function sync(){
  if(!dressing)return;
  const k=which,state=kit34(),id=item34(k,pick),loc=state.stock[id];
  const version={...wearing,[k]:pick};
  applyLook(version);
  const w=weather34(),b=body34(),now=rating34(),next=rating34(version);
  const wear=planKit34(k,pick);
  $('#kitWeather34').textContent='室外 '+Math.round(w.temp)+'°　体温 '+b.temp.toFixed(1)+'°';
  $('#kitMode34').textContent=wearing[k]===pick?'当前':'试穿';
  const used=wear.load??loadOf(),cap=wear.capacity??capacity34();
  $('#kitSpace34').textContent=used+' / '+cap+' 格';
  $('#kitSpace34').classList.toggle('tight34',used>cap);
  tabButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(keys[i]===k)));
  choices.forEach((button,i)=>{
   const label=wardrobe[k].labels[i];
   if(!label){button.hidden=true;return}
   const item=item34(k,i);
   const wet=k==='coat'&&(!item||state.stock[item]!==undefined)?Math.round(state.wet[i]):null;
   const where=i===wearing[k]?'穿着中':locationKit34(item);
   button.hidden=false;
   button.setAttribute('aria-label',label+'，'+where+(wet!==null?'，湿度 '+wet+'%':''));
   button.setAttribute('aria-pressed',String(i===pick));
   button.dataset.muted=String(!!item&&state.stock[item]===undefined);
   button.innerHTML=patchIcon(k,i)+'<span><strong>'+label+'</strong><small>'+where+(wet===null?'':wet?' <em>湿 '+wet+'%</em>':' · 干燥')+'</small></span>'
  });
  $('#kitGauges34').innerHTML=[['warm','保暖'],['rain','防雨'],['air','透气']].map(([name,label])=>{
   const level=clamp(next[name],0,5),diff=Math.round((level-now[name])*10)/10;
   return '<div>'+label+'<b>'+(diff>0?'↑':diff<0?'↓':'')+'</b><i style="--value:'+level*20+'%"></i></div>'
  }).join('');
  const search=$('#kitSearch34');
  search.hidden=!indoors();
  if(indoors()){
   const examined=state.searched[life.room];
   search.disabled=!!examined;
   search.textContent=examined?houseNames[life.room]+' · 衣柜已翻找':'翻找衣柜 · '+houseNames[life.room]
  }
  const here=indoors()&&loc===life.room;
  const transfer=$('#kitStore34');
  transfer.hidden=!indoors()||!id||!(here||loc==='pack');
  const plan=transfer.hidden?null:planKit34(k,pick,here?'take':'store');
  if(plan){
   transfer.disabled=!!plan.error;
   transfer.textContent=here?'放入背包':plan.changed?'脱下寄存':'寄存'
  }
  const confirm=$('#kitConfirm34');
  confirm.textContent=wearing[k]===pick?'穿着中':here?'直接穿上':pick===bare34[k]?'确认脱下':'确认换装';
  confirm.disabled=!!wear.error;
  const problem=wearing[k]!==pick?wear.error:plan?.error;
  $('#kitTip34').textContent=notice||problem||(wear.store?wear.store+'装不下，将留在本屋。':advice[k][pick]);
  $('#kitTip34').classList.toggle('tight34',!!(problem&&!notice));
  $('#reset').disabled=wearing[k]===pick
 }
 function open(v){
  if(v&&(lockedLook()||task||panel||guideUp))return;
  if(v){
   endSurvey33();kit34();which='coat';pick=wearing.coat;notice=''
  }
  document.body.classList.toggle('dressing',v);
  fold.setAttribute('aria-expanded',String(v));
  $('#fold span').textContent=v?'收起':'换装';
  wardrobeCamera(v);
  if(v)sync();else applyLook()
 }
 function submit(action){
  if(!dressing||lockedLook())return;
  const p=planKit34(which,pick,action);
  if(p.error){notice=p.error;sync();return}
  if(p.changed){open(false);commitKit34(p)}
  else{
   commitKit34(p);notice=action==='take'?'已放进背包，选中后可直接换装。':'已留在'+houseNames[life.room]+'，随时可取。';
   sync()
  }
 }
 $('#kitConfirm34').onclick=()=>submit('wear');
 $('#kitStore34').onclick=()=>submit(kit34().stock[item34(which,pick)]==='pack'?'store':'take');
 $('#kitSearch34').onclick=()=>{
  if(!dressing||!indoors()||lockedLook()||kit34().searched[life.room])return;
  const id=searchLocker34();
  if(id){
   which=id.slice(0,-1);pick=+id.slice(-1);
   notice='找到'+titleKit34(id)+'，可直接穿上或放入背包。'
  }else notice='衣柜里没有你缺少的衣物。';
  sync()
 };
 fold.onclick=()=>open(!dressing);
 $('#close').onclick=()=>open(false);
 $('#reset').onclick=()=>{notice='';pick=wearing[which];sync()};
 window.addEventListener('keydown',e=>{if(e.code==='KeyB'&&readied&&!lockedLook()&&!task&&!panel&&!guideUp&&!e.repeat&&!e.ctrlKey&&!e.metaKey)fold.click()});
 syncLook32=sync;open(false)
}
function patchIcon(k,i){
 let fill='',drawing='';
 const empty='<circle cx="20" cy="20" r="13" fill="none" stroke="#b79a6a"/><path d="M11 29L29 11" stroke="#b79a6a"/>';
 if(k==='hat'){
 drawing=['<path fill="#9a9a42" d="M4 26q3-1 3-5 3-20 23-10 3 2 4 11l3 4q-1 6-33 2Z"/><path d="M5 26q17 2 30 0"/><path stroke="#ead774" d="M12 17l3-3"/>','<path fill="#784737" d="M6 20h28l-2 9H7Z"/><path fill="#bd3f30" d="M3 21Q6 8 24 8q14 1 12 18l-31-2Z"/><path fill="#ffca52" d="M13 13l2 3 4 1-3 2v4l-3-2-3 2v-4l-3-2 4-1Z"/>',empty][i]
 }else if(k==='coat'){
 fill=['#999b42','#4f8b9a','#efa633','#ffe7ae'][i];
 drawing='<path d="M14 6c2 7 10 7 12 0l6 4 6 16-6 3-4-7 1 12H11l1-12-4 7-6-3 6-16Z"/><path d="M20 13v19" stroke-width="1.1"/>';
 for(let y=16;y<31;y+=6)drawing+=i===2?'<path d="M16 '+y+'h8"/>':'<circle cx="18" cy="'+y+'" r="1.5" fill="#ffca5b" stroke-width=".8"/>';
 }else if(k==='scarf'){
 fill=['#eb473b','#438caa','#f2b139'][i];
 drawing=i===3?empty:'<path d="M21 18L12 35l-7-5 12-15m2 0 10 17 7-6-12-13"/><rect x="5" y="7" width="30" height="12" rx="6"/><circle cx="20" cy="16" r="5"/>';
 }else{
 drawing=i===2?empty:i===0?'<rect x="7" y="11" width="26" height="23" rx="6" fill="#e8a13d"/><rect x="5" y="6" width="30" height="10" rx="4" fill="#ffdc96"/><path d="M13 6v15m14-15v15" stroke-width="3"/>':'<rect x="6" y="9" width="28" height="24" rx="6" fill="#ad6135"/><rect x="5" y="8" width="30" height="14" rx="5" fill="#e09449"/><circle cx="20" cy="22" r="3" fill="#ffca44"/><path d="M26 13l6 3-7 8Z" fill="#ff8128"/><path d="M29 14l4-4m-4 4v-5" stroke="#67762e"/>'
 }
 return '<svg viewBox="0 0 40 40" style="fill:'+(fill||'none')+';stroke-width:1.7">'+drawing+'</svg>'
}
