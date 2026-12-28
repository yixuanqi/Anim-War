let chosen='',missionStamp='',hintAge=0,scenePinStamp='',missionNow=null;
const labelOf=id=>supplies[id][0],roundStat=k=>k==='hp'?Math.ceil(life.hp):Math.round(life[k]);
const yields=id=>Object.entries(supplies[id][2]||{}).map(([k,n])=>statNames[k]+' +'+n).join('　');
const isEmpty=s=>s?.kind==='sign35'?known35(s.id):!!s?.loot&&loadOf(contents(s))===0;
function say(str,dur=3.3){
 $('#message').textContent=str;$('#message').hidden=false;toastTime=dur
}
let bagResize415;
function releaseBag415(){
 bagResize415?.disconnect();bagResize415=null
}
function bagScroll415(){
 const body=$('#paper article'),label=$('#bagScroll415');
 if(!body?.focus||!label)return;
 const update=()=>{
  const limit=body.scrollHeight-body.clientHeight;
  const hint=limit<2?'':body.scrollTop>=limit-1?'↑ 上方物品':'↓ 滚动看详情';
  if(label.textContent!==hint)label.textContent=hint
 };
 body.tabIndex=-1;
 body.setAttribute('aria-label','行军背包物品与身体状况');
 body.focus({preventScroll:true});
 body.onscroll=update;
 if(typeof ResizeObserver!=='undefined'){
  bagResize415=new ResizeObserver(update);bagResize415.observe(body)
 }
 update()
}
function panelClose(){
 if(isDead32())return;
 $('#album35').hidden=true;
 releaseBag415();
 panel=null;document.body.classList.remove('looking');$('#shade').hidden=$('#paper').hidden=true;
 $('#paper').innerHTML='';still()
}
function sheet(id,name,art,sub,body,setup){
 endSurvey33();
 if(isDead32()||life.field31?.captive&&!['how3','bag','yield31'].includes(id))return;
 clearSight();
 if(task)return;
 document.body.classList.remove('clean');
 awake();still();routePlan=null;
 releaseBag415();
 panel=id;document.body.classList.add('looking');
 $('#message').hidden=true;
 const p=$('#paper');p.hidden=$('#shade').hidden=false;p.dataset.id=id;
 p.setAttribute('aria-label',name);
 p.innerHTML='<header>'+itemIcon(art)+'<div><h2>'+name+'</h2><small>'+sub+'</small></div><button aria-label="关闭面板" id="backPaper"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M5 19L19 5"/></svg></button></header><article>'+body+'</article>';
 $('#backPaper').onclick=panelClose;$('#shade').onclick=panelClose;
 setup?.()
}
function bagMenu(pick){
 const keys=Object.keys(life.bag);
 chosen=keys.includes(pick)?pick:keys.includes(chosen)?chosen:keys[0];
 const id=chosen,v=supplies[id],ammoKind=boxIds.indexOf(id);
 const stats=['hp','health','food','water','energy'].map(k=>'<div><small>'+statNames[k]+'</small><strong>'+roundStat(k)+(k==='hp'?'<small> / '+hpMax()+'</small>':'')+'</strong><i><b style="width:'+(k==='hp'?100*life.hp/hpMax():life[k])+'%;background:'+({hp:'#d95840',health:'#73a351',water:'#4ba0c0',energy:'#d49336',food:'#c67b42'})[k]+'"></b></i></div>').join('');
 const list=keys.map(k=>'<button class="itemTile '+(k===id?'picked':'')+'" data-key="'+k+'" aria-label="'+labelOf(k)+'">'+itemIcon(k)+'<b>'+getQty(k)+'</b><span>'+labelOf(k)+'</span></button>').join('');
 const slot=v?'<div id="desc">'+itemIcon(id)+'<div><h3>'+labelOf(id)+(cookbook[id]?hotFood34(id)?' · 热食':' · 已凉':'')+'</h3><p>'+v[1]+'</p><b>'+(yields(id)||'每件占 '+units(id)+' 格')+'</b></div></div><footer><button id="drop">丢弃一件</button>'+(ammoKind>=0?'<button class="primary" id="unbox">装入弹袋</button>':v[2]?'<button class="primary" id="consume">'+({eat:'吃掉',drink:'喝下',bandage:'包扎'})[v[3]]+'</button>':'')+'</footer>':'<p class="empty">行囊空了。'+(ridge41.aid?.taken?'':'留意晒场的蓝色急救包。')+'</p>';
 sheet('bag','行军背包','bag','已用 '+loadOf()+' / '+capacity+' 格 · 时间暂停<span id="bagScroll415"></span>','<div id="stats">'+stats+'</div><div id="pockets">'+list+'</div>'+slot+'<p class="injury41">'+woundInfo41().hint+' 健康会影响生命上限和持枪稳定性。</p>'+comfortPanel34(),()=>{
  bagScroll415();
  document.querySelectorAll('.itemTile').forEach(b=>b.onclick=()=>bagMenu(b.dataset.key));
  if(!v)return;
  $('#drop').onclick=()=>{const b=$('#drop');b.textContent='确认丢弃';b.onclick=()=>{changeQty(id,-1);remember();bagMenu()}};
  if(ammoKind>=0)$('#unbox').onclick=()=>{
   changeQty(id,-1);combat.rounds[ammoKind][1]+=gunBook[ammoKind].cap;remember();bagMenu();say(gunBook[ammoKind].name+'备弹 +'+gunBook[ammoKind].cap)
  };
  if(v[2])$('#consume').onclick=()=>{
   if(!(id==='bandage'&&life.bleeding)&&!(hotFood34(id)&&body34().temp<36.9||id==='water'&&body34().temp>37.5)&&!Object.keys(v[2]).some(k=>life[k]<(k==='hp'?hpMax():100)-.05)){say('现在不需要用这件物品');return}
   taskStart(v[3],v[3]==='bandage'?2.25:2.65,({eat:'吃',drink:'喝',bandage:'使用'})[v[3]]+v[0],null,id,()=>{
    eatOne(id);say(v[0]+'  ·  '+yields(id))
   })
  }
 })
}
function lootMenu(s){
 const all=contents(s),items=Object.keys(all);
 if(!items.length){panelClose();return}
 const list=items.map(k=>'<button class="row" data-loot="'+k+'">'+itemIcon(k)+'<div><strong>'+labelOf(k)+' ×'+all[k]+'</strong><small>'+supplies[k][1]+'</small></div><b>收下</b></button>').join('');
 sheet('loot',s.label,'chest','背包还剩 '+(capacity-loadOf())+' 格',list+'<footer><button id="leave">留在这里</button><button id="takeAll" class="primary">全部收下</button></footer>',()=>{
  const take=k=>{
   const got=collect(s,k);remember();
   if(!got.length)return say('容量不足，先整理背包');
   if(!loadOf(all))panelClose();else lootMenu(s);
   say('获得 '+got.join('、')+(loadOf(all)&&!k?' · 放不下的留在了原处':''))
  };
  for(const b of document.querySelectorAll('[data-loot]'))b.onclick=()=>take(b.dataset.loot);
  $('#leave').onclick=panelClose;$('#takeAll').onclick=()=>take()
 })
}
function cookMenu(s){
 const left=burnLeft(s),wood=getQty('wood'),need=left?1:2;
 const status=left?'燃烧中，约剩 '+left.toFixed(1)+' 小时':'还没有点火';
 const recipes=Object.entries(cookbook).map(([id,[cost,h]])=>{
  const ingredient=Object.keys(cost).map(k=>'<span class="'+(getQty(k)?'have':'lack')+'">'+labelOf(k)+' '+getQty(k)+'/1</span>').join('　');
  return '<button class="row recipe" data-meal="'+id+'" '+(!possible(s,id)?'disabled':'')+'>'+itemIcon(id)+'<div><strong>'+labelOf(id)+' <small>'+Math.round(h*60)+' 分钟</small></strong><small>'+ingredient+'</small></div><b>'+(!left?'未点火':left<h?'火候不足':possible(s,id)?'烹饪':'缺料')+'</b></button>'
 }).join('');
 const info=wood<need?'在屋内的柴堆或路边收集干柴。':left>=12?'火已烧得很旺了。':left?'每捆增加 3 小时，最多能烧 12 小时。':'两捆柴可燃烧 6 小时。';
 sheet('fire',s.label,'fire',status,'<div id="fuel">'+itemIcon('wood')+'<div><strong>干柴 ×'+wood+'</strong><small>'+info+'</small></div><button class="primary" id="kindle" '+(wood<need||left>=12?'disabled':'')+'>'+(left?'添柴':'生火')+'</button></div>'+warmOptions34(s)+'<h3>锅边食谱</h3>'+recipes+(s.kind==='camp'?'<footer><button id="campSleep">铺开睡袋</button></footer>':''),()=>{
  bindWarm34(s);
  $('#kindle').onclick=()=>taskStart('light',2.65,left?'添入干柴':'点燃干柴',s,'wood',()=>{stoke(s);cookMenu(s)});
  for(const b of document.querySelectorAll('[data-meal]'))b.onclick=()=>{
   const id=b.dataset.meal;if(!possible(s,id))return;
   taskStart('cook',3.75,'烹饪'+labelOf(id),s,id,()=>{
    if(!prepareMeal(s,id))return;
    sheet('ready',labelOf(id),id,'已放入背包','<div class="served">'+itemIcon(id)+'<p>'+supplies[id][1]+'</p><b>'+yields(id)+'</b></div><footer><button id="later">稍后再吃</button><button class="primary" id="now">'+(id==='tea'?'趁热喝':'趁热吃')+'</button></footer>',()=>{
     $('#later').onclick=panelClose;
     $('#now').onclick=()=>taskStart(supplies[id][3],2.9,'享用'+labelOf(id),null,id,()=>{eatOne(id);say('热乎乎的'+labelOf(id)+'　·　健康 +'+supplies[id][2].health)})
    })
   })
  };
  if($('#campSleep'))$('#campSleep').onclick=()=>bedMenu(s)
 })
}
function bedMenu(s){
 const camp=s.kind==='camp',now=hourOfDay(),dawn=until(6.25);
 const choices=[[2,'打个盹'],[8,'睡一觉']];
 if(dawn<=16&&dawn>.25)choices.push([dawn,'睡到清晨']);
 const opts=choices.map(([h,label],i)=>'<button class="row" data-rest="'+i+'" '+(camp&&h>burnLeft(s)+.0001?'disabled':'')+'>'+itemIcon('bed')+'<div><strong>'+label+'</strong><small>'+h.toFixed(1)+' 小时 · 预计恢复 '+Math.round(Math.min(100-life.energy,h*12))+' 精力</small></div><b>'+(now+h>=24?'次日 ':'')+timeStr(life.time+h)+'</b></button>').join('');
 const tip=camp?'露宿时，营火须能烧到醒来。还剩 '+burnLeft(s).toFixed(1)+' 小时。':'睡眠会消耗饱腹和水分，充足时还能恢复生命与健康。';
 sheet('sleep',camp?'营地睡袋':'木床','bed','现在是 '+timeStr(life.time)+'　·　精力 '+roundStat('energy'),restInfo34(s)+'<p class="advice">'+tip+'</p>'+opts+(camp?'<footer><button id="toFire">回到营火</button></footer>':''),()=>{
  if(camp)$('#toFire').onclick=()=>cookMenu(s);
  for(const b of document.querySelectorAll('[data-rest]'))b.onclick=()=>{
   const h=choices[+b.dataset.rest][0];
   taskStart('sleep',4,'入睡',s,null,()=>{
     life.flags.rested=true;life.days++;rate=1;say('第 '+dayNumber()+' 天　'+timeStr(life.time)+'　·　醒来了')
   },{hours:h})
  }
 })
}
function clockMenu(){
 if(life.field31?.captive)return;
 const moments=[[6.25,'晨曦'],[12,'正午'],[18.25,'晚霞'],[21.5,'星夜']].map(([h,t])=>[until(h),h,t]).sort((a,b)=>a[0]-b[0]);
 const opts=moments.map(([d,h,t],i)=>'<button data-pass="'+i+'"><b>'+t+'</b><small>'+(h<=hourOfDay()?'明日 ':'')+timeStr(h)+'</small></button>').join('');
 sheet('clock','旅途手记','clock','第 '+dayNumber()+' 天　·　'+timeStr(life.time)+'　'+dayPart(hourOfDay()),
 forecast34()+archiveButton35()+'<button class="openNotes33" id="notesTime33">战地手记　·　辨向　绘图　狙击　›</button><p class="advice">走访了 '+Object.keys(life.visits).length+' 间农舍，享用过 '+life.meals+' 份熟食。'+(dayNumber()>=4?'你已经在这里度过三天。':'')+'</p><p>'+(trial34?'天气体验 · 暂停巡逻':'击倒 '+(front31.ai?.units.filter(e=>!e.hp).length||0)+' 名巡逻兵　·　被俘 '+(life.field31?.captures||0)+' 次　·　逃脱 '+(life.field31?.escapes||0)+' 次')+'　·　'+(life.field31?.bridged?'已抵达北岸':'沿村道向北穿过双溪桥')+'</p><h3>原地等到</h3><div class="periods">'+opts+'</div><p class="tip">等待会消耗饱腹、水分和精力。想恢复精力，可以去农舍睡觉。</p><h3>时间流速</h3><div class="periods speeds">'+[1,4,12].map(n=>'<button data-rate="'+n+'" class="'+(rate===n?'primary':'')+'">'+n+' 倍</button>').join('')+'</div><p class="tip">V 收放武器 · G 靶场 · WASD 移动 · Shift 跑 · 鼠标转向 · Alt 光标 · E 互动 · I 背包 · M 地图 · B 换装 · C 蹲伏 · H 隐藏界面</p><footer><button id="newgame">重新开始</button><span>'+(trial34||drill32||frontTrial35?'体验进度不保存':canSave?'本机自动保存':'浏览器未允许本机存档')+'</span></footer>',()=>{
  $('#notesTime33').onclick=()=>{panelClose();notebook33()};
  bindForecast34();bindArchive35();
  for(const b of document.querySelectorAll('[data-rate]'))b.onclick=()=>{rate=+b.dataset.rate;panelClose();say('时间流速 ×'+rate)};
  for(const b of document.querySelectorAll('[data-pass]'))b.onclick=()=>{
    const h=moments[+b.dataset.pass][0];
    taskStart('wait',3.95,'等候',null,null,()=>{rate=1;say('第 '+dayNumber()+' 天　·　'+dayPart(hourOfDay()))},{hours:h})
  };
  $('#newgame').onclick=()=>sheet('reset','重新出发','bag',trial34||drill32||frontTrial35?'只重置此次体验':'本机的旅程进度将重置','<p>当前物资、时间和探索记录会清空，装扮也会重置。</p><footer><button id="cancelReset">取消</button><button id="yesReset" class="primary">确认重开</button></footer>',()=>{
    $('#cancelReset').onclick=clockMenu;
    $('#yesReset').onclick=()=>newRun32()
  })
 })
}
const markFor={sign35:'map',salute35:'house',wood:'wood',well:'water',crate:'chest',apple:'apple',berry:'berry',pantry:'bread',door:'house',exit:'exit',rack:'wood',camp:'fire',hearth:'fire',bed:'bed',chest:'chest'};
function objective(){
 const flags=life.flags,zone=inZone();
 function near(kind,fn=()=>true){return zone.filter(s=>s.kind===kind&&fn(s)).sort((a,b)=>gapTo(a)-gapTo(b))[0]}
 function plan(title,s,art='house',open){return {title,s,art:s?markFor[s.kind]:art,open}}
 const enter=near('door'),exit=near('exit'),bed=near('bed'),fire=indoors()?roomFire:near('camp');
 if(life.water<20&&getQty('water'))return plan('喝点水',null,'water',()=>bagMenu('water'));
 if(life.food<20&&Object.keys(life.bag).some(k=>supplies[k][2]?.food))return plan('吃点东西',null,'bread',()=>bagMenu(Object.keys(life.bag).find(k=>supplies[k][2]?.food)));
 if(!indoors()&&life.field31?.cache&&player.z> -52)return plan('找回遗失装备',null,'chest',()=>$('#guide').click());
 if(!indoors()&&player.z< -48&&!trial34){
  const here=contact35();
  if(here)return plan(here.kind==='salute35'?'向三连报到':here.verb+here.label,here);
  return plan(nextIntel35(),null,'map',openIntel35)
 }
 if(!flags.inside&&enter)return plan('走进'+enter.label,enter);
 const meal=Object.keys(cookbook).find(getQty);
 if(!flags.meal&&meal)return plan('享用'+labelOf(meal),null,meal,()=>bagMenu(meal));
 if(!flags.meal){
  if(!getQty('potato')&&!(getQty('tin')&&getQty('carrot'))&&!(getQty('water')&&getQty('berry'))){
   const p=near('pantry',s=>!isEmpty(s));if(p)return plan('搜寻食物柜',p);
   return enter?plan('去农舍找食材',enter):plan('去别处找食材',exit)
  }
  if(!burnLeft(fire)&&getQty('wood')<2){
   const wood=indoors()?near('rack',s=>!isEmpty(s)):near('wood',s=>!isEmpty(s));
   return plan('收集两捆干柴',wood||exit||enter)
  }
  return plan(burnLeft(fire)?'做一顿热饭':'点燃'+fire.label,fire)
 }
 if(!flags.rested)return bed?plan('在木床上休息',bed):plan('找个住处睡一觉',enter);
 if(indoors())return plan('出门继续探索',exit);
 if(life.water<40&&getQty('water')<1)return plan('去井边打水',near('well'));
 if(!trial34)return plan(nextIntel35(),null,'map',openIntel35);
 const next=near('door',s=>!life.visits[s.index]);
 return next?plan('探访'+next.label,next):plan('查看旅途手记',null,'clock',clockMenu)
}
function bootUI(){
 $('#exitDoor').innerHTML=itemIcon('exit')+'<span>出门</span>';
 $('#exitDoor').onclick=()=>toSite(insideStops.find(s=>s.kind==='exit'));
 $('#bagButton').innerHTML=itemIcon('bag')+'<span>背包</span>';$('#bagButton').onclick=()=>bagMenu();
 $('#hpPic').innerHTML=itemIcon('heart');$('#healthPic').innerHTML=itemIcon('health');$('#dayPic').innerHTML=itemIcon('clock');
 $('#feeling34').onclick=()=>bagMenu();$('#timeButton').onclick=clockMenu;$('#vitals').onclick=()=>bagMenu();$('#use').onclick=handleAction;
 $('#mission').onclick=()=>{
   if(routePlan){routePlan=null;still();return}
   const o=objective();if(o.open)o.open();else if(o.s)toSite(o.s)
 };
 if(!canSave)say('本机存档不可用，请允许浏览器存储数据');
}
const hudCache={};
function put(id,str){if(hudCache[id]!==str){$(id).textContent=str;hudCache[id]=str}}
function paintPins(goal){
 const W=innerWidth,H=innerHeight,max=indoors()?14:26;
 const sites=inZone().filter(s=>gapTo(s)<max&&!isEmpty(s)&&(s.kind!=='salute35'||friendly35()));
 const ordered=sites.sort((a,b)=>(a===goal?-1:b===goal?1:gapTo(a)-gapTo(b)));
 let selected=[],limit=indoors()?6:5;
 for(const s of ordered){
   if(selected.length>=limit)break;
   const y=s.y+(s.kind==='hearth'||s.kind==='camp'?2.13:s.kind==='exit'?.18:.61);
   const p=V(s.fx,y,s.fz).project(camera);
   const x=(p.x+1)*W/2;
   let v=(1-p.y)*H/2;
   if(!indoors()&&Math.abs(x-W/2)<.147*H&&v>H*.39&&v<.98*H){
     if(v>H*.62&&s!==goal&&s!==nearSite)continue;
     v=H*.39
   }
   if(p.z>1||p.z<0||x<20||x>W-20||v<55||v>H-45)continue;
   if(v<133&&(x<210||x>W-260))continue;
   if(selected.some(o=>Math.hypot(o.x-x,o.v-v)<(W<720?39:49)))continue;
   const tagged=(s.kind==='sign35'||s.kind==='salute35'||s===goal)&&(!indoors()||gapTo(s)>2.8);
   selected.push({s,x,v,tagged})
 }
 const stamp=selected.map(o=>o.s.id+(o.tagged?'+':'')).join();
 const root=$('#tags');
 if(scenePinStamp!==stamp){
  scenePinStamp=stamp;root.replaceChildren();
  for(const {s,tagged} of selected){
   const b=document.createElement('button');
   b.title=s.verb+' · '+s.label;b.setAttribute('aria-label',b.title);
   b.className='pin'+(tagged?' tagged':'');
   b.innerHTML=itemIcon(markFor[s.kind])+(tagged?'<span>'+s.label+'</span>':'');
   b.onclick=()=>toSite(s);root.append(b)
  }
 }
 selected.forEach((o,i)=>{
  const b=root.children[i],important=o.s===goal||o.s===nearSite;
  b.style.left=o.x.toFixed(1)+'px';b.style.top=o.v.toFixed(1)+'px';
  b.classList.toggle('hot',important);
  b.classList.toggle('distant',!important&&!indoors()&&gapTo(o.s)>6)
 })
}
function survivalFrame(dt){
 if(toastTime>0&&(toastTime-=dt)<=0)$('#message').hidden=true;
 $('#actionBar').hidden=!task;
 if(locked()||combat.range)return;
 put('#date','第 '+dayNumber()+' 天　'+timeStr(life.time)+(rate!==1?' ×'+rate:''));
 weatherHUD34();
 put('#hpvalue','生命 '+roundStat('hp')+' / '+hpMax());put('#healthvalue','健康 '+roundStat('health'));
 $('#hpbar').style.width=Math.min(100,life.hp/hpMax()*100).toFixed(1)+'%';$('#healthbar').style.width=roundStat('health')+'%';
 if(life.field31?.captive){nearSite=null;return}
 const q=objective(),s=q.s;
 nearSite=inZone().filter(o=>gapTo(o)<(o.reach||1.6)&&!isEmpty(o)).sort((a,b)=>gapTo(a)-gapTo(b))[0];
 const use=$('#use'),b=$('#mission');
 const danger=life.water<17?'口渴':life.food<17?'饥饿':life.energy<14?'疲惫':'';
 const title=routePlan?'前往'+routePlan.stop.label:q.title;
 const dist=routePlan?Math.ceil(gapTo(routePlan.stop)):s?Math.ceil(gapTo(s)):null;
 const hint=(danger?danger+' · ':'')+(routePlan?'点击停止':s?'点击前往':q.open?'点击查看':'')+(dist?'　'+dist+' m':'');
 const stamp=title+hint;
 if(missionStamp!==stamp){
  missionStamp=stamp;b.innerHTML=itemIcon(routePlan?markFor[routePlan.stop.kind]:q.art)+'<span><small>'+hint+'</small><b>'+title+'</b></span>';
  b.classList.toggle('danger',!!danger)
 }
 use.hidden=!nearSite||!!routePlan;
 if(nearSite&&!routePlan){
  const text=nearSite.kind==='exit'?'走出农舍':nearSite.kind==='well'?'井边取水':nearSite.kind==='bed'?'上床休息':nearSite.kind==='door'?'进入'+nearSite.label:nearSite.kind==='camp'||nearSite.kind==='hearth'?'查看'+nearSite.label:nearSite.kind==='apple'?'摘苹果':nearSite.kind==='rack'?'取干柴':nearSite.verb+nearSite.label;
  if(use.dataset.what!==text){use.dataset.what=text;use.innerHTML='<kbd>E</kbd>'+text}
 }
 if(!params.carry&&!document.body.classList.contains('clean'))paintPins(s)
}
