const abQuery=new URLSearchParams(location.search),which=abQuery.get('play');
if(!['A','B'].includes(which)){
 $('#sx').style.display='none';sxPage='review';sxMute=true;
 openReviewSX();return
}
setMotionVersionSX(which==='B');
const ab=document.createElement('div');ab.id='abPlay';
ab.innerHTML='<button id="swap" title="原地切换 A / B（J）" aria-keyshortcuts="J"></button>'+
 '<button id="homeLab" title="返回动作检验场">返回对照</button>';
document.body.append(ab);
const swap=ab.querySelector('#swap');
function caption(){
 const version=useMotionFix?'B 修复版':'A 原版';
 swap.innerHTML=version+'<span>⇄ J</span>';
 swap.setAttribute('aria-label',version+'，点击或按 J 同局切换');
 document.title='双溪河 · '+version
}
caption();
swap.onclick=e=>{
 setMotionVersionSX(!useMotionFix);caption();
 if(e.detail)swap.blur();
 // The normal loop will redraw once. A held or paused world has no such loop.
 if(sxPage||sxHold)sxRender(0)
};
ab.querySelector('#homeLab').onclick=()=>{
 const q=new URLSearchParams({lab:'1'});
 if(abQuery.has('clip'))q.set('clip',abQuery.get('clip'));
 location.search=q
};
const start=abQuery.get('spot'),shortcut=Object.hasOwn(abStartsSX,start);
const resume=!shortcut&&abQuery.get('resume')==='1';
const record=resume?readSX():null;
const next=record?.d||freshSX();
if(shortcut)abPlaceSX(next.player,abStartsSX[start]);
beginSX(next);
if(shortcut)noteSX(sxTouch?'轻点「查看」互动，移动可打断':'F 互动　·　移动可打断　·　J 切换版本',4);
else if(resume&&!record)noteSX(sxLoadError||'未找到有效存档，从断渠开始',5);
else if(!record)noteSX(sxTouch?'左侧摇杆移动，右侧滑动转向，点上方切换版本':'WASD 移动　·　拖动转向　·　F 互动　·　J 切换　·　M 暂停',5);
