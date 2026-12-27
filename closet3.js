// Data and attachment points are independent of playback and camera state.
const wardrobe={

  hat:{title:'头饰',labels:['橄榄钢盔','栗红贝雷帽','不戴帽子']},
  scarf:{title:'围巾',labels:['莓果红','湖水蓝','蜂蜜黄','不戴围巾']},
  coat:{title:'外套',labels:['野战夹克','海蓝呢大衣','金黄风衣']},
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
function applyLook(){
 const {shape,hat,scarf:neck,coat,bag}=wearing;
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
 winter.visible=coat===1;honey.visible=coat===2;
 const [sleeves,cuffs,pants]=[[green,0x85802f,olive],[0x477e8e,0xead5a6,0x345e74],[0xe6a036,0xb87824,0x704f30]][coat];
 for(const arm of arms){
  arm.upper.material=arm.fore.material=paints.get(sleeves);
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
  setLook32(saved);
 }catch{}
 const container=$('#wardrobe'), rows={};
 const fold=$('#fold');
 for(const [k,item] of Object.entries(wardrobe)){
  const row=rows[k]=document.createElement('div');row.className='piece';
  const label=document.createElement('div');label.className='pieceName';label.innerHTML='<span></span><div><small>'+item.title+'</small><strong></strong></div>';
  const prev=icon(row,'上一款'+item.title,'M15 5l-7 7 7 7',()=>cycle(k,-1));row.append(label);
  const next=icon(row,'下一款'+item.title,'M9 5l7 7-7 7',()=>cycle(k,1));
  label.onclick=()=>cycle(k,1);$('#slots').append(row);
 }
 function lockedLook(){return isDead32()||!!life.field31?.captive}
 function cycle(k,d){let n=wardrobe[k].labels.length;choose(k,(wearing[k]+d+n)%n)}
 function choose(k,i){
  if(lockedLook())return;
  if(k)wearing[k]=i;
  applyLook();sync();
  if(readied)remember();
 }
 function sync(){
  for(const [k,row] of Object.entries(rows)){
    const n=wearing[k];
    row.querySelector('strong').textContent=wardrobe[k].labels[n];
    row.querySelector('span').innerHTML=patchIcon(k,n);
  }

 }
 function open(v){
  if(v&&lockedLook())return;
  document.body.classList.toggle('dressing',v);
  fold.setAttribute('aria-expanded',v);
  $('#fold span').textContent=v?'收起':'换装';
  wardrobeCamera(v);
 }
 fold.onclick=()=>open(!document.body.classList.contains('dressing'));
 $('#close').onclick=()=>open(false);
 $('#reset').onclick=()=>{if(!lockedLook()){Object.assign(wearing,defaults);choose()}};
 window.addEventListener('keydown',e=>{if(e.code==='KeyB'&&readied&&!lockedLook()&&!task&&!panel&&!guideUp&&!e.repeat&&!e.ctrlKey&&!e.metaKey)fold.click()});
 syncLook32=sync;applyLook();sync();open(false);
}
function patchIcon(k,i){
 let fill='',drawing='';
 const empty='<circle cx="20" cy="20" r="13" fill="none" stroke="#b79a6a"/><path d="M11 29L29 11" stroke="#b79a6a"/>';
 if(k==='hat'){
 drawing=['<path fill="#9a9a42" d="M4 26q3-1 3-5 3-20 23-10 3 2 4 11l3 4q-1 6-33 2Z"/><path d="M5 26q17 2 30 0"/><path stroke="#ead774" d="M12 17l3-3"/>','<path fill="#784737" d="M6 20h28l-2 9H7Z"/><path fill="#bd3f30" d="M3 21Q6 8 24 8q14 1 12 18l-31-2Z"/><path fill="#ffca52" d="M13 13l2 3 4 1-3 2v4l-3-2-3 2v-4l-3-2 4-1Z"/>',empty][i]
 }else if(k==='coat'){
 fill=['#999b42','#4f8b9a','#efa633'][i];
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
