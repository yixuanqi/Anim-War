// A clue is remembered by the soldier. Locations and field sketches stay on
// the sheet he was carrying. Neither one is required to cross the line.
const reports35={
 letter:['窗台上的来信','父亲说，西边风车下还有一座木桥。大桥上有兵，过河前先看一眼。','westBridge'],
 order:['检查站值勤单','北面公路每到整点换岗，交接约二十分钟。别的巡逻兵仍在走动。','road'],
 barn:['木板上的刻字','过了河，往东找石拱下的水沟。蹲低过去，留一件干衣裳。','drain'],
 chapel:['救护站的留言','三连已撤到封锁线北面的山坡。西边松林里有条小径，过了岗，找蓝白旗。','west'],
 west:['林间小径','防线西段，松林间留了条窄路。留神巡逻兵，夜里先备一件暖衣。'],
 road:['公路检查站','路障间留有空隙。观察哨兵走位，夜里避开灯光。'],
 drain:['石拱排水沟','东边的水沟能穿过防线。按 C 蹲伏，淌水后记得换干衣。'],
 flag:['蓝白三角旗','认出来了，是三连的旗子。去营门找哨兵。'],
 westBridge:['西侧小桥','风车岭以北有座小桥。过桥后可以沿岸向东找白石教堂。'],
 mainBridge:['双溪大桥','大桥正对村道，北岸有口井。上桥前先观察两端。'],
 mill:['风车岭','站在风车旁朝北看，可以侦察河岸，找一座能过的桥。']
};
function known35(id){return Number.isFinite(life.intel35?.[id])}
function intelCount35(){return Object.keys(life.intel35||{}).length}
function intelText35(id){return reports35[id]?.[1]||''}
function learn35(id){
 if(!Object.prototype.hasOwnProperty.call(reports35,id)||combat.range||isDead32()||known35(id))return false;
 (life.intel35??={})[id]=life.time;
 // Fold the duty roster into the map case. A recovered original may be
 // merged with a replacement sheet, while the timetable stays in memory.
 const map=skills33().map;
 if(id==='order'&&map)map.roster35=true;
 refineGoal35(map);
 return true
}
function refineGoal35(map){
 const g=map?.goal;
 if(!g?.rumour35||!known35(g.rumour35))return;
 const p=reportedSites35().find(q=>q.report===g.rumour35);
 if(!p)return;
 g.x=p.x;g.z=p.z;delete g.rumour35
}
function nextIntel35(){
 const at=indoors()?life.home:player,z=at?.z??16;
 if(life.field31?.captive)return inBarn32()?'在谷仓里找出口':'先摆脱追兵';
 if(z< -181)return Math.abs(at.x)>12?(at.x<0?'向东找蓝白旗':'向西找蓝白旗'):z< -195?'回南侧营门向哨兵报到':'去营门向哨兵报到';
 if(z< -155)return Math.abs(at.x)>12?(at.x<0?'向东北找蓝白旗':'向西北找蓝白旗'):'去蓝白旗下找哨兵';
 if(z< -104||known35('chapel')&&z< -55){
  if(z< -125&&at.x>24&&known35('barn'))return '在东沟蹲下穿过石拱';
  if(z< -125&&at.x< -22&&known35('west'))return '沿松林小径穿过防线';
  return '侦察北坡，寻找通路'
 }
 if(z<river(at?.x??0)-4)return '查看白石教堂外的留言';
 if(known35('letter')||known35('westBridge'))return at.x< -10?'沿风车岭找西桥过河':'向北过河，西桥也能走';
 return '往北寻找白石教堂'
}
function openIntel35(){notebook33('return')}

// Physical sight lines terminate at the entrance on the near side. A
// soldier behind the stonework must see it, even with the camera raised.
const crossings35={
 west:[-38,-146,2.15,1.6,'forest'],
 road:[0,-146,2.55,1.25,'checkpoint'],
 drain:[37,-146.7,1.7,.9,'culvert'],
 flag:[-2.85,-191.5,9.6,.65,'pennant']
};
function scoutSites35(){
 return Object.entries(crossings35).map(([id,[x,z,h,size,kind]])=>
  ({id:'north-'+id,x,z,y:floorAt(x,z)+h,size,kind,label:reports35[id][0],report:id}))
}
function scoutKey35(p){
 return p?.report||({mill:'mill',west:'westBridge',main:'mainBridge','north-west':'west','north-road':'road','north-drain':'drain','north-flag':'flag'})[p?.id]
}
function scoutReport35(v,p){
 const key=scoutKey35(p);
 if(!key||v.noted===key||v.needle||v.quiz||motion.move>.15||
    v.elapsed<studyTime33()+.24||Math.abs(vAngle(rig.rot-rig.targetRot))>.04)return;
 v.noted=key;
 if(learn35(key)){
  remember();pencil33();say('确认 · '+reports35[key][0]+'　手记已更新',2.1)
 }
}
// Hearsay is deliberately off-centre. It remains an estimate until
// observation or a crossing. Pencil marks never grant surveying XP.
function reportedSites35(){
 const points=[];
 function mark(id,source,x,z,dx,dz,kind,key){
  const certain=known35(id),heard=known35(source);
  if(!certain&&!heard)return;
  const key35=certain?id:source;
  points.push({id:key,kind,x:x+(certain?0:dx),z:z+(certain?0:dz),
   label:reports35[id][0],time:life.intel35[key35],report:id,note35:key35,rumour:!certain})
 }
 mark('westBridge','letter',-29,river(-29),-4,1,'bridge','west');
 mark('west','chapel',-38,-146,3,7,'forest','north-west');
 mark('road','order',0,-146,2,8,'checkpoint','north-road');
 mark('drain','barn',37,-146.7,-3,6,'culvert','north-drain');
 mark('flag','chapel',0,-189.6,8,3,'pennant','north-flag');
 return points
}
function where35(id){
 if(id==='chapel')return 'flag';
 return reports35[id]?.[2]||id
}
function recorded35(){
 return Object.keys(life.intel35||{}).filter(id=>Object.prototype.hasOwnProperty.call(reports35,id))
  .sort((a,b)=>life.intel35[b]-life.intel35[a])
}
function intelPage35(page,s){
 const ids=recorded35(),noMap=!s.map,pos=indoors()&&life.home?life.home:player;
 const over=pos.z<river(pos.x)-4,wet=weather34().rain>.2;
 const day=t=>'第 '+(Math.floor(t/24)+1)+' 天 · '+timeStr(t);
 const left='<section class="letter35"><div class="post35">'+
 '<i>第三连 · 未寄</i><h3>给家里的信</h3>'+
 '<p>妈妈，</p><p>今天路过一片麦田，风一吹，和我们家门前的一样。</p>'+
 '<p>我跟队伍走散了。连长说过，过了河就能看见白石教堂。我想先去那里找找。</p>'+
 '<p>等我回来，想喝你做的胡萝卜汤。</p></div>'+
 '<h3>下一步</h3><p>'+nextIntel35()+'。'+
 (life.field31?.captive?'东西被扣下了，之前见过的路还记得。':
 noMap?'找间农舍领张纸，把记得的线索补上。':
 pos.z< -159?'留点力气，向山坡上的三角旗走。':
 wet?'雨声能掩护脚步，别忘了换干衣服。':
 over?'沿围栏侦察，三条路都能绕到北坡。':'在风车或桥附近按 Q，站稳看清地标。')+'</p>'+
 '<button id="chart35">查看'+(noMap?'记忆草图':pos.z< -104?'北坡地图':'河谷地图')+'　›</button></section>';
 const card=id=>{
  const [name,line,link]=reports35[id],t=life.intel35[id],date=day(t);
  const status=id==='order'?(s.map?.roster35?'原件在图袋':life.field31?.cache?.chart?.roster35?'原件被扣':'凭记忆'):id==='chapel'?'撤离告示':link&&!known35(link)?'听闻':link?'已核实':'亲眼所见';
  return '<button data-clue="'+id+'" class="story35" data-tone="'+(link&&!known35(link)?'hint':'seen')+'">'+
   '<span><b>'+name+'</b><i>'+status+'</i></span><small>'+date+(noMap?'　·　记忆草图 ›':'　·　展开地图 ›')+'</small><span>'+line+'</span></button>'
 };
 const sightings=(s.map?.points||[]).filter(p=>p.kind==='post').sort((a,b)=>b.time-a.time);
 const posts=sightings.map(p=>{
  const old=life.time-p.time>5;
  return '<button data-clue="'+p.id+'" class="story35" data-tone="'+(old?'old':'seen')+'">'+
   '<span><b>'+scopePosts33[scopeDistrict33(p)][0]+' · 狼兵</b><i>'+(old?'已过时':'目击')+'</i></span><small>'+day(p.time)+'　·　展开地图 ›</small></button>'
 }).join('');
 const right='<aside class="findings35"><h3>沿路的线索</h3>'+
 (ids.length?ids.map(card).join(''):'<p>在农舍里找信件，看看桥头和教堂的墙上有没有记号。</p><p>站稳观察可确认地点。地图上的虚线问号是听来的大致位置。</p>')+
 (posts?'<h3>最后目击</h3><p>狼兵会移动，五小时后的标记将褪色。</p>'+posts:'')+'</aside>';
 page.innerHTML=left+right;
 $('#chart35').onclick=openChart33;
 for(const el of page.querySelectorAll('[data-clue]'))el.onclick=()=>{
  openChart33();atlas33.locate(where35(el.dataset.clue))
 }
}
