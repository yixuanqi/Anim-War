import {newCampaign,act,available,validate,getAction} from '../core/campaign.mjs';
import {makeStep,stepBody,clock} from '../core/simulation.mjs';
import {scene} from '../core/scene.mjs';
import {openStore} from '../core/store.mjs';
import {fromRiver} from '../adapters/river.mjs';
import {visit,closeField} from './field.mjs';
import {unpackField,validateField,inField} from '../core/field.mjs';

const el=id=>document.getElementById(id);
const content=el('content'), status=el('status'),view=el('view');
let state=null,slot=null,busy=false;
const svg=(parent,tag,attributes)=>{
  const item=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attributes))item.setAttribute(k,v);
  el(parent).append(item);
};
for(let i=0;i<124;i++){
  const x=(i*97)%769;
  if(Math.abs(x-378)<58)continue;
  const y=429+15*Math.cos(x*.014),k=(.13+.23*(.5+.5*Math.cos(i*13)));
  svg('woods','use',{href:'#fir',transform:'translate('+x+' '+(y-114*k)+') scale('+k+')',fill:i%4?'#486e5b':'#72916f'});
}
for(let i=0;i<125;i++){
  const x=(i*53)%760;
  if(Math.abs(x-288)<44)continue;
  const y=613+21*Math.sin(x*.022)+((i*31)%32);
  svg('stubble','path',{d:'M'+x+' '+y+'q-4 -17 4 -'+(18+(i*19)%58),opacity:.26+(i%6)*.09,'stroke-width':1+i%3});
}

function note(message,warn=false){status.textContent=message;status.className=warn?'warn':''}
function problem(e){
  const message=({STALE:'另一个页面已经更新记录，请刷新后再继续。',IO:'浏览器未能保存，尚未继续。',
    CORRUPT:'记录损坏，已停止写入。',FUTURE:'此存档需要更新的版本。',DIVERGED:'进度来自另一条分支，请重新读档。'})[e.code];
  note(message||'无法接续。'+e.message,true);
}
function add(parent,tag,text,className){
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(className)n.className=className;
  parent.append(n);
  return n;
}
function button(parent,name,text,fn,style=''){
  const b=add(parent,'button',text,style);
  if(name)b.id=name;
  b.onclick=()=>perform(fn);
  return b;
}
async function perform(fn){
  if(busy)return;
  busy=true;
  try{await fn()}catch(e){problem(e)}finally{busy=false}
}
function ask(text){
  const dlg=el('ask');el('question').textContent=text;
  dlg.returnValue='cancel';
  return new Promise(resolve=>{dlg.onclose=()=>resolve(dlg.returnValue==='yes');dlg.showModal()});
}
function save(store,s,prior){
  const write=()=>prior?store.replace(s,{confirmRunId:prior}):store.save(s);
  return navigator.locks?navigator.locks.request(store.keys.head,write):write();
}
function open(mode){return openStore(localStorage,{mode,validate})}
function reset(){
  closeField();
  el('game').hidden=true;el('river')?.remove();el('book').hidden=false;
  content.replaceChildren();el('menu').hidden=false;note('');
  window.scrollTo(0,0);
}
function title(){
  reset();state=null;slot=null;el('menu').hidden=true;
  view.dataset.time='day';view.dataset.ending='';view.dataset.chapter='c1';
  el('caption').textContent='“妈，麦子熟的时候，我想喝你做的胡萝卜汤……”';
  add(content,'div','双溪河　·　开战第七天','tag');
  add(content,'h1','半封家书');
  add(content,'p','翻车后，阿穗只记得最后一道口令。\n“过河，到白石教堂。”','story');
  const nav=add(content,'div','','actions');
  button(nav,'journey','从断渠出发',()=>{
    el('book').hidden=true;
    visit({started(){closeField();launch()}});
  },'primary');
  let real=false;
  for(const mode of ['play','fixture']){
    try{
      const store=fieldStore(mode),record=store.load();
      if(!record)continue;
      if(mode==='play')real=true;
      const text=(mode==='play'?'继续旅程':'继续练习')+'　'+scene(record).name;
      button(nav,mode==='play'?'resume-play':'resume-hike',text,()=>showField(store,record));
    }catch(e){problem(e)}
  }
  button(nav,'hike','从教堂起步　·　三维练习',()=>startField(newCampaign({mode:'fixture',runId:crypto.randomUUID()})));
  button(nav,'desk','从教堂外推演五章',()=>enter(newCampaign({mode:'fixture',runId:crypto.randomUUID()})));
  for(const mode of ['play','fixture']){
    try{
      const store=open(mode),s=store.load();
      if(!s)continue;
      const label=mode==='play'?'接续实玩':'接续推演';
      button(nav,real&&mode==='play'?'resume-script':'resume-'+mode,label+'　'+(s.ending?'回看终幕':scene(s).name)+(store.recovered?'（备用记录）':''),()=>{
        slot=store;state=s;render();
      });
    }catch(e){problem(e)}
  }
  add(content,'p','从断渠出发，过河后在白石教堂外按 F，选择走进后院。抵达旧窑后可推演余下三章。练习与正式旅程分别保存。','hint');
  if(!status.textContent)note('第一章　双溪河的第一夜　 /　第二章　消失的伤员');
}
function fieldStore(mode){return openStore(localStorage,{mode,slot:'field',validate:validateField})}
function showField(store,record,preferences){
  const {s,local}=unpackField(record);
  if(!inField(s)){slot=store;state=s;film();return}
  reset();el('book').hidden=true;
  try{
    visit({s,local,preferences,write:data=>save(store,data),leave:title,ask,
      next:(data,prefs)=>showField(store,data,prefs),
      restore:reason=>{title();note(reason+' 请从目录继续。',true)}});
  }catch(e){title();problem(e);throw e}
}
async function startField(s){
  const store=fieldStore(s.mode),old=store.load();
  if(old?.runId===s.runId){showField(store,old);return}
  if(old&&!await ask('已有'+(s.mode==='play'?'旅程':'练习')+'进度，确认从新的一局开始吗？'))return;
  await save(store,s,old?.runId);showField(store,s);
}
function launch(){
  el('book').hidden=true;el('game').hidden=false;
  const frame=document.createElement('iframe');frame.id='river';frame.title='归途 · 双溪河';
  frame.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(el('valley').textContent),c=>c.charCodeAt(0)));
  el('game').append(frame);
}
async function enter(s){
  const store=open(s.mode),old=store.load();
  if(old?.runId===s.runId){slot=store;state=old;render();return}
  if(old&&!await ask('已有'+(s.mode==='play'?'实玩':'推演')+'记录。确认用新的一局替换它吗？'))return;
  await save(store,s,old?.runId);slot=store;state=s;render();
}
window.WarSystems=Object.freeze({makeStep,stepBody,handoff(source,raw,entrance,field){
  if(source!==el('river')?.contentWindow)return;
  perform(async()=>{
    try{await (field?startField:enter)(fromRiver(JSON.parse(raw),entrance))}
    catch(e){const label=source.document?.querySelector('#sxPage aside');if(label)label.textContent='未写入战役。请保留本局，稍后再试。'+(e.code||e.message);else problem(e)}
  });
}});

function base(){
  reset();
  const info=scene(state);
  const minutes=(940+Math.floor(state.world.tick/90))%1440;
  view.dataset.time=state.ending==='truth'?'day':state.ending==='home'?'evening':
    minutes>=1150||minutes<345?'night':minutes>=1040?'evening':'day';
  view.dataset.ending=state.ending||'';
  view.dataset.chapter=state.chapter;
  el('caption').textContent=info.place;
  const where=state.ending?'终幕':'第'+['','一','二','三','四','五'][Number(state.chapter[1])]+'章';
  add(content,'div',where+'　/　'+(state.ending?info.place:clock(state.world.tick)),'tag');
  add(content,'h2',info.name);
  note((state.mode==='play'?'断渠实玩接续':'独立推演')+'　·　'+(slot.recovered?'已恢复到上一份有效记录':'已自动保存'));
  return info;
}
function film(n=0){
  const info=base();
  add(content,'p',info.lines[n],'story').id='film';
  const row=add(content,'footer');
  button(row,'next',n+1===info.lines.length?'继续':'下一幕',()=>n+1===info.lines.length?render():film(n+1));
  button(row,'skip','跳过分镜',render);
  add(row,'span',(n+1)+' / '+info.lines.length,'hint');
}
async function choose(id) {
  if(getAction(id).end&&!await ask('继续后，本次旅程就结束了。确定这样做吗？'))return;
  const next=act(state,id);
  await save(slot,next);
  state=next;film();
}
function render(){
  const info=base();
  if(state.ending){
    const panel=add(content,'section');panel.id='ending';
    for(const line of info.lines)add(panel,'p',line,'story');
    button(content,'replay','重看分镜',()=>film(),'primary');
    return;
  }
  const last=state.history.at(-1);
  if(last&&!getAction(last).next)add(content,'p',info.lines[0],'hint');
  add(content,'p',info.prompt,'story');
  const list=add(content,'div','','actions');
  for(const id of available(state)){
    const a=getAction(id);
    button(list,'',typeof a.label==='function'?a.label(state):a.label,()=>choose(id),a.next||a.end?'':'study').dataset.action=id;
  }
  const details=add(content,'details');
  const {hero:h,bag:b,origin:o}=state;
  add(details,'summary','家书与行囊　·　生命 '+Math.ceil(h.hp)+' / '+h.max+'　余弹 '+h.ammo);
  add(details,'p','精力 '+Math.ceil(h.energy)+'　绷带 '+b.roll+'　水 '+b.water+
    (b.spared?'　留给绒生一卷纱布':'')+(b.coat?'　旧外套':'')+(b.road?'　路单':'')+(h.bleed?'　出血':'')+(h.bound?'　已包扎':'')+
    (state.proof.includes('roster')?'　接收联抄件':''));
  add(details,'p','上岸时走了'+({stone:'双溪大桥',timber:'西木桥',ford:'桥下浅滩'})[o.journey.at(-1).by]+(o.wet?'，衣服湿透了。':'。'));
  for(const line of o.notes)add(details,'p',line);
  if(last)button(details,'replay','重看上一段分镜',()=>film());
}
el('menu').onclick=()=>perform(title);
el('leave').onclick=()=>perform(async()=>{if(await ask('返回目录？从断渠接续时会使用最近的安全记录。'))title()});
title();
