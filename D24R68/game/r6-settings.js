// R6 camera preferences are private to this viewer. Never put them into a
// character, a replay transfer or a chapter slot.
const r6CameraKey='animwar.shuangxi.d24.r6.camera.v1';
const r6Comfort=Object.freeze({
 fov:54,arm:5.2,aimArm:4.4,shoulder:.15,aimShoulder:1.4,zoom:0,focusZoom:0,
 aimIn:220,aimOut:240,focusTime:220,release:100,fixed:false,
 look:1,aim:1,focus:1,x:1,y:1,invert:false,dot:false
});
const r6Controls={
 fov:['横屏视野',44,70,1,'°'],arm:['观察距离',4.2,6.6,.1,' m'],
 fixed:['瞄准保持距离'],aimArm:['瞄准距离',3,5.2,.1,' m'],
 zoom:['瞄准缩窄',0,10,1,'°'],focusZoom:['细看缩窄',0,16,1,'°'],
 dot:['固定中心点'],
 look:['观察',.25,2,.05,'×'],aim:['瞄准',.25,2,.05,'×'],focus:['细看',.25,2,.05,'×'],
 x:['水平',.25,2,.05,'×'],y:['垂直',.25,2,.05,'×'],invert:['反转垂直方向'],
 aimIn:['举枪',100,500,10,' ms'],aimOut:['放枪',100,500,10,' ms'],
 focusTime:['细看',100,500,10,' ms'],release:['避障恢复',60,180,10,' ms'],
 shoulder:['观察右偏',0,.5,.05,' m'],aimShoulder:['瞄准右偏',.5,1.5,.05,' m']
};
function r6ReadPrefs(){
 const result={...r6Comfort};
 try{
  const saved=JSON.parse(window.localStorage.getItem(r6CameraKey));
  if(!saved||typeof saved!=='object'||Array.isArray(saved))return result;
  for(const [key,[,min,max,step]] of Object.entries(r6Controls)){
   const v=saved[key];
   if(min===undefined?typeof v==='boolean':Number.isFinite(v)&&v>=min&&v<=max&&
       Math.abs((v-min)/step-Math.round((v-min)/step))<1e-6)result[key]=v
  }
 }catch{/* file: browsing or denied storage. No writes on startup. */}
 return result
}
const r6Prefs=r6ReadPrefs();
let r6Dialog=null,r6SessionOnly=false;
function r6Menu(which){
 if((which!=='start'&&which!=='pause')||motionReviewSX||
    typeof HTMLElement==='undefined'||!(sxPanel instanceof HTMLElement))return;
 const footer=sxPanel.querySelector('footer');
 if(!footer||footer.querySelector('#r6Open'))return;
 const button=document.createElement('button'),notice=document.createElement('div');
 button.id='r6Open';button.type='button';button.textContent='镜头设置';
 button.setAttribute('aria-haspopup','dialog');
 notice.id='r6Notice';notice.setAttribute('role','status');notice.className='sxInk';
 footer.append(button);footer.after(notice);
 const status=()=>{
  notice.textContent=r6SessionOnly?'浏览器未能保存镜头设置，调整仅在本页有效。':'';
  notice.hidden=!r6SessionOnly
 };
 status();
 if(!r6Dialog)r6PrepareSettings();
 button.onclick=()=>r6Dialog.startDraft(status)
}
function r6PrepareSettings(){
 const style=document.createElement('style');
 style.textContent=`
#sx #r6Dot{position:absolute;pointer-events:none;top:50%;left:50%;width:6px;height:6px;transform:translate(-50%,-50%);border:1.5px solid #fff9e7;border-radius:50%;box-shadow:0 0 2px 1px #302c21a8}
#sx #sxRet:not([hidden])+#r6Dot{display:none}
#r6Notice{font-size:13px}
#sx #r6Dialog{width:min(818px,96vw);height:min(600px,94dvh);padding:0;max-width:100%;max-height:100%;overflow:hidden;pointer-events:auto;background:#162e29;color:#f6efd8;border:1px solid #fff0b54d;border-radius:15px;box-shadow:0 18px 70px #0719148c;font:500 14px/1.5 "Microsoft YaHei",system-ui,sans-serif;text-shadow:none}
#r6Dialog::backdrop{background:#081b18b5}
#r6Dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
#r6Dialog :focus-visible{outline:2px solid #ffd888;outline-offset:2px}
#r6Dialog>header,#r6Dialog>footer{display:flex;gap:9px;align-items:center;padding:14px 22px;border-bottom:1px solid #ffffff1a}
#r6Dialog>footer{border-top:1px solid #ffffff1a;border-bottom:0}
#r6Dialog>header b{font:bold 23px "SimSun",serif;letter-spacing:.08em}
#r6Dialog>header span{margin-left:auto;font-size:13px;letter-spacing:.12em;color:#ffd98b}
#sx #r6Dialog button{font-size:14px;font-weight:600;padding:8px 17px;white-space:nowrap;touch-action:manipulation;transition:none}
#r6Dialog [data-r6=reset]{margin-right:auto}
#sx #r6Dialog [data-r6=save]{background:#ffda8d;color:#31271b}
#r6Dialog main{display:grid;grid-template-columns:42% 58%;min-height:0}
#r6Dialog .r6Sample{display:flex;flex-direction:column;gap:14px;background:#203d36;min-width:0;padding:22px}
#r6Dialog .r6Scene{min-height:0;flex:1;display:flex;align-items:center;justify-content:center}
#r6Dialog canvas{display:block;max-width:100%;max-height:100%;border-radius:7px}
#r6Dialog .r6PreviewBar{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
#sx #r6Dialog .r6PreviewBar button{padding:7px 4px;border:1px solid #fff4d82e;font-size:13px}
#sx #r6Dialog button[aria-pressed=true]{background:#f9eacb;color:#25453b}
#r6Dialog .r6Caption{color:#fce1a4;font-size:13px;letter-spacing:.03em;text-align:center;font-variant-numeric:tabular-nums}
#r6Dialog p{font:normal 13px/1.75 "Microsoft YaHei",sans-serif;color:#d6dfd3;margin:0}
#r6Dialog .r6List{min-width:0;overflow:auto;overscroll-behavior:contain;padding:8px 23px 24px;scrollbar-color:#849985 #172e28;scrollbar-width:thin}
#sx #r6Dialog .r6List,#sx #r6Dialog .r6List *{touch-action:pan-y}
#r6Dialog h3{font-size:13px;letter-spacing:.15em;color:#ffdb8c;margin:15px 0 6px;border-bottom:1px solid #e7f1e431;padding-bottom:7px}
#r6Dialog label{display:grid;grid-template-columns:6.8em minmax(0,1fr) 4.8em;gap:7px;align-items:center;min-height:38px}
#r6Dialog label:has(input:disabled){opacity:.55}
#r6Dialog label.r6Toggle{display:flex;justify-content:space-between;cursor:pointer}
#r6Dialog input{margin:0;min-width:0;width:100%;accent-color:#ffda8d;cursor:pointer}
#r6Dialog input[type=checkbox]{width:19px;height:19px}
#r6Dialog input[type=range]{height:30px}
#r6Dialog output{text-align:right;color:#ffe7b4;font-variant-numeric:tabular-nums}
@media(max-width:610px){
 #r6Dialog main{grid-template-columns:100%;grid-template-rows:min(31dvh,214px) minmax(0,1fr)}
 #r6Dialog .r6Sample{padding:8px 12px;gap:5px}
 #r6Dialog .r6Sample p{display:none}
 #r6Dialog .r6List{padding:0 12px 18px}
 #r6Dialog label{grid-template-columns:5em minmax(0,1fr) 4.4em;gap:4px;font-size:13px}
 #r6Dialog>header,#r6Dialog>footer{padding:10px 12px}
 #sx #r6Dialog button{font-size:13px;padding:8px 10px}
 #r6Dialog>header b{font-size:19px}
}
@media(max-height:500px){
 #r6Dialog>header,#r6Dialog>footer{padding:6px 12px}
 #r6Dialog>header b{font-size:18px}
 #r6Dialog main{grid-template-columns:39% 61%;grid-template-rows:minmax(0,1fr)}
 #r6Dialog .r6Sample{padding:7px;gap:4px}
 #r6Dialog .r6Sample p{display:none}
 #r6Dialog .r6List{padding:0 12px 16px}
 #r6Dialog label{grid-template-columns:5em minmax(0,1fr) 4.5em;font-size:13px;gap:5px}
 #sx #r6Dialog button{padding:6px 10px}
}
`;
 document.head.append(style);
 const dot=document.createElement('i');dot.id='r6Dot';dot.hidden=!r6Prefs.dot;
 dot.setAttribute('aria-hidden','true');$('#sxRet').after(dot);
 const el=r6Dialog=document.createElement('dialog');
 el.id='r6Dialog';el.setAttribute('aria-labelledby','r6Title');
 const sections={fov:'视野与距离',look:'鼠标与触控灵敏度',aimIn:'过渡时间',shoulder:'肩位'};
 const rows=Object.entries(r6Controls).map(([name,[label,min,max,step]])=>
  (sections[name]?'<h3>'+sections[name]+'</h3>':'')+
  (min===undefined?'<label class="r6Toggle">'+label+'<input type="checkbox" name="'+name+'"></label>':
   '<label><span>'+label+'</span><input type="range" name="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'"><output></output></label>')).join('');
 el.innerHTML=`<header><b tabindex="-1" autofocus id="r6Title">镜头设置</b><span></span></header>
 <main><section class="r6Sample">
 <div class="r6PreviewBar"><button data-r6="look">观察</button><button data-r6="aim">瞄准</button><button data-r6="focus">细看</button></div>
 <div class="r6Scene"><canvas id="r6Preview" aria-label="开阔处静态构图示意"></canvas></div>
 <div class="r6Caption"></div>
 <p>上图为开阔地构图示意。竖屏视野增加 15°。将缩窄设为 0° 可以保持视野大小，勾选保持距离可以减少推拉。</p>
 <p>中心点仅供定位。举枪后请以准星和枪口提示为准。</p>
 </section><section tabindex="0" class="r6List">`+rows+`<p>垂直反转也适用于方向键。过渡时间指达到目标位置 95% 的时间，避障恢复指剩余距离减半的时间。遇到实体时镜头优先避让。</p></section></main>
 <footer><button data-r6="reset">恢复舒适档</button><button data-r6="cancel">取消</button><button data-r6="save">保存</button></footer>`;
 $('#sx').append(el);
 const inputs=[...el.querySelectorAll('input')];
 let draft,mode,notify;
 function redraw(){
  const defaults=Object.keys(r6Comfort).every(k=>draft[k]===r6Comfort[k]);
  el.querySelector('header span').textContent=defaults?'舒适':'自定义';
  for(const e of inputs){
   if(e.type==='checkbox')e.checked=draft[e.name];
   else{
    e.value=draft[e.name];
    e.disabled=e.name==='aimArm'&&draft.fixed;
    e.nextElementSibling.textContent=(e.disabled?draft.arm:draft[e.name])+r6Controls[e.name][4]
   }
  }
  for(const b of el.querySelectorAll('.r6PreviewBar button'))b.setAttribute('aria-pressed',b.dataset.r6===mode);
  r6Sample(el,draft,mode)
 }
 el.oninput=e=>{const t=e.target;if(!inputs.includes(t))return;
  draft[t.name]=t.type==='checkbox'?t.checked:t.valueAsNumber;redraw()
 };
 el.onclick=e=>{
  const action=e.target.closest('button')?.dataset.r6;
  if(!action)return;
  if(action==='cancel'){el.close();return}
  if(action==='save'){
   Object.assign(r6Prefs,draft);dot.hidden=!r6Prefs.dot;
   try{
    const raw=JSON.stringify(r6Prefs);
    window.localStorage.setItem(r6CameraKey,raw);
    r6SessionOnly=window.localStorage.getItem(r6CameraKey)!==raw
   }catch{r6SessionOnly=true}
   el.close();notify();return
  }
  if(action==='reset')draft={...r6Comfort};
  else mode=action;
  redraw()
 };
 el.startDraft=status=>{
  draft={...r6Prefs};notify=status;mode='look';
  el.showModal();el.querySelector('.r6List').scrollTop=0;redraw()
 };
 window.addEventListener('resize',()=>{if(el.open)redraw()})
}
// A static, local scale drawing. No gameplay camera, world, visibility or clock
// is modified to preview a setting, even when paused beside a solid obstacle.
function r6Sample(el,p,mode){
 const aim=mode==='aim',arm=aim&&!p.fixed?p.aimArm:p.arm,side=aim?p.aimShoulder:p.shoulder;
 const ratio=innerWidth/innerHeight;
 const fov=p.fov+(ratio<.91?15:0)-(aim?p.zoom:mode==='focus'?p.focusZoom:0);
 const c=el.querySelector('canvas'),g=c.getContext('2d');
 c.width=Math.round(540*Math.min(2.8,ratio));c.height=540;
 const w=c.width,h=c.height,scale=h/(2*Math.tan(fov*Math.PI/360)),horizon=h*.43;
 const sky=g.createLinearGradient(0,0,0,horizon);
 sky.addColorStop(0,'#74bfd3');sky.addColorStop(1,'#f7edcc');
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 function oval(color,x,y,a,b){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()
 }
 function rect(color,x,y,a,b){g.fillStyle=color;g.fillRect(x,y,a,b)}
 function poly(color,...points){
  g.fillStyle=color;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill()
 }
 oval('#fff3c5',w*.73,95,32,32);
 oval('#92b8a3',w*.22,horizon+55,w*.46,140);
 oval('#739885',w*.88,horizon+35,w*.6,95);
 rect('#bdc172',0,horizon,w,h);
 const mid=w/2;
 poly('#e6cf94',[mid-13,horizon],[mid+13,horizon],[mid+280,h],[mid-260,h]);
 for(const x of [-1,1])for(const offset of [35,18,11,6,2]){
  const s=scale/(arm+offset),cx=mid+(x*3.2-side)*s,base=horizon+1.89*s;
  rect('#674833',cx-s*.12,base-2*s,.24*s,2*s);
  oval(offset===18?'#9ba147':'#648445',cx,base-2.3*s,1.02*s,1.51*s);
  oval('#b1bb5a',cx-.2*s,base-2.74*s,.67*s,.85*s)
 }
 const s=scale/arm,cx=mid-side*s;
 g.save();g.translate(cx,horizon+1.89*s);g.scale(s,s);
 oval('#75864c',.13,0,.78,.1);
 for(const x of [-.18,.18]){
  rect('#69503a',x-.11,-.64,.22,.61);oval('#583c2d',x,-.08,.14,.09);
  oval('#ffefce',x,-2.34,.13,.52)
 }
 oval('#798236',0,-.98,.45,.63);
 oval('#fce6c4',0,-1.77,.46,.37);
 oval('#4b623b',0,-1.99,.49,.29);
 rect('#374a2f',-.51,-1.99,1.02,.105);
 rect('#cf532b',-.33,-1.49,.66,.11);
 rect('#715431',-.32,-1.29,.64,.71);
 rect('#a6814a',-.28,-1.25,.56,.31);
 rect('#d9bd7b',-.05,-1.01,.1,.14);
 g.restore();
 if(aim||p.dot){oval('#24322d',mid,h/2,6,6);oval('#fffbea',mid,h/2,4,4)}
 el.querySelector('.r6Caption').textContent='静态示意　'+fov+'°　·　'+arm+' m'
}
