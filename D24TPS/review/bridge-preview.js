// Optional offline sampler only. Each restart uses a fresh copy of a real save.
let selectedBridge24='view';
function startBridge24(which=selectedBridge24){
 selectedBridge24=which;
 const d=JSON.parse(JSON.stringify(bridgeStarts24[which]));
 if(!validSX(d))throw Error('Invalid bridge snapshot');
 delete d.run24;
 beginSX(d)
}
function previewPanel24(which){
 if(which!=='start'&&which!=='pause'&&which!=='dead')return;
 const el=q=>sxPanel.querySelector(q),footer=el('footer'),start=which==='start';
 if(start){
  el('.sxOver').textContent='双 溪 河　 /　西 桥 暮 色';
  el('h2').textContent='西桥的最后几分钟';
  el('p').innerHTML='站在岸边，看一眼西木桥。<br>也可以回到桥面，自己决定往前走，还是退回去。';
  footer.replaceChildren()
 }else{
  const reset=el('[data-page=new]');
  if(reset)reset.textContent='重来这一段';
  el('[data-page=history]')?.remove();
  const nav=document.createElement('nav');nav.className='shoreMenu';footer.after(nav)
 }
 for(const [key,label] of [['view','岸边观望'],['on','桥上进退'],['fight','远处交火']]){
  const b=document.createElement('button');
  b.type='button';b.textContent=label;b.dataset.sample=key;
  b.addEventListener('click',e=>{e.stopPropagation();audioStartSX();startBridge24(key)});
  (start?footer:el('nav.shoreMenu')).append(b)
 }
 el('aside').textContent='D2.4-TPS　·　剧情存档试走　 /　与正常剧情分开保存';
 if(start)el('small').insertAdjacentHTML('beforebegin','<small class="shoreInk">约 10 秒后炮击。桥上有人时，等人上岸才会落板。</small>')
}
