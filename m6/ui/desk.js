'use strict';
const el=id=>document.getElementById(id),frames=[],names=['过秤房','晒谷院','修车棚','柴房','箱与路单','水塔与粮车'];
const ready=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
let index=1,lens=0,mode='menu',busy=false,timer,cancel=false;
function game(n=index){return frames[n].contentWindow.deck}
window.YardNotice=function(msg){clearTimeout(timer);el('toast').hidden=false;el('toast').textContent=msg;timer=setTimeout(()=>el('toast').hidden=true,2350)};
function aim(){if(!el('screen').hidden)return;frames[index].contentWindow.focus()}
function draw(){
 document.body.classList.toggle('playing',mode!=='menu');el('walk').hidden=mode!=='tour';el('home').hidden=mode==='menu';
 el('num').textContent='0'+(lens+1);
 for(const b of document.querySelectorAll('[data-lens]'))b.setAttribute('aria-pressed',String(+b.dataset.lens===lens));
 for(const i of [0,1]){
  const active=i===index;
  el(i?'b':'a').setAttribute('aria-pressed',String(active));
  if(frames[i]){frames[i].id=active?'game':'idle';frames[i].setAttribute('aria-hidden',String(!active))}
 }
 el('resume').hidden=!game().canLoad();aim()
}
function openFrame(n){
 if(frames[n])return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const f=document.createElement('iframe');f.title=n?'B · 晒谷院 M6':'A · 晒谷院 01b';frames[n]=f;
  f.setAttribute('aria-hidden','true');f.id='idle';
  f.onload=()=>{if(!f.contentWindow.deck){reject(Error('WebGL 场景未能加载，请在独立浏览器中打开文件并启用硬件加速。'));return}resolve()};
  f.srcdoc=editions[n];document.body.prepend(f)
 })
}
function view(n){
 if(busy||mode!=='menu')return;
 lens=(n+6)%6;game().lens(lens);draw()
}
function jump(n){if(!game().jump(n))YardNotice('先完成动作或合上家书');aim()}
async function swap(to=1-index){
 if(busy||!el('screen').hidden||index===to){aim();return}
 const from=game(),o=from.send();if(o.reason){YardNotice(o.reason);aim();return}
 busy=true;from.pause();
 try{
  await openFrame(to);
  const next=game(to);
  if(mode==='menu')next.lens(lens);
  else{
   const why=next.accept(o);if(why){from.resume();YardNotice(why);aim();return}
  }
  index=to;draw();next.resume()
 }catch(e){from.resume();YardNotice(e.message)}finally{busy=false}
}
function play(m,resume=false){
 if(busy||mode!=='menu'||!el('screen').hidden)return;
 mode=m;game().play(m,resume);draw()
}
function home(){
 if(busy||mode==='menu')return;
 if(game().blocked()&&!game().state()[1]&&game().state()[9]){YardNotice('等动作结束再返回，或按 M 暂停后离开');aim();return}
 mode='menu';game().home();view(lens)
}
function sheet(title,content,button='返回'){
 el('screen').hidden=false;el('head').textContent=title;el('desc').innerHTML=content;el('close').textContent=button;el('close').focus()
}
function help(){sheet('同一座院子，两种面貌',
 '<p><b>A · 晒谷院 01b</b>　迁移前的关卡，双溪河的第一夜。<br><b>B · M6</b>　重制建筑与器物，加入移门、掀盖和翻找动作。</p>'+
 '<p><b>潜入</b>　从断渠醒来，设法抵达院北横路。按 E 细看，T 等候，M 打开家书。两版分开记录。</p>'+
 '<p><b>走访</b>　不交战、不保存。用 1–6 到达现场。B 版按 F 推门，靠近箱扣再按 F 掀盖和搜索。门框拉绳可以关门。院内外的净纱和水壶共享各自一份额度。</p>'+
 '<p>WASD 移动，拖动鼠标或用方向键转头。Z 卧倒或起身，C 蹲行，Q 急卧，B 包扎。J 在安全时原地切换，L 返回对照。切换时保留当前物资和敌人进度。</p>')}
async function bench(){
 if(busy)return;
 busy=true;cancel=false;
 sheet('测量六个机位','<p>请保持本页可见、窗口大小不变。正在预热两版场景…</p>','停止');
 const raw=[[],[]];
 try{
  await openFrame(0);await openFrame(1);
  for(let n=0;n<2;n++)for(let i=0;i<6;i++)game(n).bench(i);
  for(let s=0;s<4;s++)for(let i=0;i<6;i++){
   if(cancel)return;
   el('desc').textContent='第 '+(s+1)+' / 4 轮　·　'+names[i];await ready();
   if(document.hidden||cancel){if(!cancel)sheet('本次中止','页面已隐藏。请返回后重新测量。');return}
   for(let j of [s%2,1-s%2])raw[j].push(game(j).bench(i))
  }
  if(raw.flat().some(r=>r.w<100||r.h<100||r.w!==raw[0][0].w||r.h!==raw[0][0].h))throw Error("窗口尺寸发生变化，请保持窗口大小重新测量。");
  const rows=raw.map((list,k)=>{
   const a=list.map(r=>r.delta).sort((x,y)=>x-y),mean=key=>Math.round(list.reduce((t,v)=>t+v[key],0)/list.length);
   return '<tr><td>'+(k?'B':'A')+'</td><td>'+((a[11]+a[12])*.5).toFixed(2)+'</td><td>'+a[22].toFixed(2)+'</td><td>'+mean('calls')+'</td><td>'+mean('triangles').toLocaleString()+'</td></tr>'
  });
  sheet('本机渲染用时','<p>每版 24 帧　·　'+raw[0][0].w+' × '+raw[0][0].h+'　·　毫秒</p><table><thead><tr><th>版</th><th>中位</th><th>P95</th><th>绘制</th><th>三角面</th></tr></thead><tbody>'+rows.join('')+'</tbody></table><p>预热后交替绘制，同步读回中心像素。数字包含等待 GPU 的时间，实际游戏帧率还会受 AI、操作和浏览器调度影响。</p>');
 }catch(e){sheet('测量中断',e.message)}finally{busy=false;game().lens(lens)}
}
function dismiss(){cancel=true;el('screen').hidden=true;aim()}
window.YardKey=k=>{
 if(!el('screen').hidden){if(k==='Escape')dismiss();return}
 if(busy)return;
 if(k==='KeyJ')swap();else if(k==='KeyL')home();else if(mode==='menu'){
  if(k==='ArrowRight'||k==='ArrowLeft')view(lens+(k==='ArrowRight'?1:-1));
  if(k==='Enter')play('normal')
 }
};
for(let [id,fn] of Object.entries({normal:()=>play('normal'),tour:()=>play('tour'),resume:()=>play('normal',true),prev:()=>view(lens-1),next:()=>view(lens+1),a:()=>swap(0),b:()=>swap(1),home,help,test:bench,close:dismiss})){
 el(id).onclick=fn
}
for(let i=0;i<6;i++){
 let button=document.createElement('button');button.textContent=names[i];button.dataset.lens=i;button.onclick=()=>view(i);el('views').append(button);
 button=document.createElement('button');button.textContent=(i+1)+' '+['移门','车棚','柴房','水塔','绿箱','路单'][i];button.onclick=()=>jump(i);el('walk').append(button)
}
document.addEventListener('keydown',e=>{if(e.repeat||e.target.tagName==='BUTTON'&&e.code==='Enter')return;YardKey(e.code)});
window.addEventListener('resize',()=>{if(frames[index]?.contentWindow.deck&&mode==='menu')view(lens)});
(async()=>{try{
 if(location.hash==='#A')index=0;
 await openFrame(index);draw();game().lens(lens);await ready();el('loading').hidden=true;document.body.dataset.ready='1';aim()
}catch(e){el('loading').textContent=e.message}})();