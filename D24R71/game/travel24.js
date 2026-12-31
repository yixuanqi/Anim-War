// All entrances share terrain, AI, inventory and fixed-step rules. Reloads never transplant a save.
const bankLabels24={chapter:'断渠出发',forest:'南坡林道',shore:'仅走两岸',ford:'断桥试走'};
const banksBy24={timber:'西木桥',stone:'双溪大桥',ford:'桥下浅滩'};
function riverPanel24(which){
 const find=q=>sxPanel.querySelector(q),study=study24!=='chapter';
 if(study24==='forest'){
  const b=find('[data-page=new]');if(b)b.textContent=which==='start'?'从松林出发　→':'回到松林重来';
  if(which==='start'){
   find('h2').textContent='南坡的岔路';
   find('p').innerHTML='踩着松针往西走，能绕过晒谷院。<br>风车那边有一队狼兵，留神他们换防。<br><span class="shoreInk">沿路向北，寻找过河的路。</span>'
  }
 }else if(study){
  const b=find('[data-page=new]');if(b)b.textContent=which==='start'?'从旧渡口出发　→':'回到旧渡口重来';
  if(which==='start'){
   find('h2').textContent='双溪河两岸';
   find('p').innerHTML='船没了。缆绳还湿着，河对岸露出一截白尖顶。<br>「过河，到白石教堂。」<br><span class="shoreInk">'+(study24==='ford'?'试走时西桥已经受损。':'你只剩四发子弹。')+'</span>'
  }
 }
 if(which==='dead'&&sx.river.side==='south'&&(sx.player.z< -12||Math.abs(sx.player.x)>38)){
  const last=sxLog.slice().reverse().find(ev=>ev.type==='hurt')?.detail?.from;
  const from=last==='west24'?'木桥北岗':['east24','check24'].includes(last)?'东桥的查验兵':reserve71.some(row=>row[0]===last)?'机动班':last==='guard'||last==='relief7'?'警卫班':last?'晒谷院方向':'河岸';
  find('h2').textContent='枪声停在了双溪河';
  find('p').textContent=from+'的枪声追到了这里。留意回头路，河边的矮墙可以挡住视线。'
 }
 if(which==='dead'&&sx.player.layer==='ford'){
  const last=sxLog.slice().reverse().find(ev=>ev.type==='hurt')?.detail?.from;
  if(last==='west24')find('p').textContent='木桥北岗能从桥侧看见浅滩，沿桥下直走也可能暴露。'
 }
 if(which==='dead'&&sx.river.side==='north'){
  find('p').textContent=sx.river.finish?'那座教堂还在身后。沿坡背绕开岗亭，受伤后先切断视线。':'已经过了河。离开桥头，借北岸的石墙和坡背躲开追兵。'
 }
 if(which==='start'||which==='pause'||which==='dead'){
  const nav=document.createElement('nav');nav.className='shoreMenu';
  for(const [id,name] of Object.entries(bankLabels24)){
   const a=document.createElement('a');a.textContent=name;
   if(id===study24)a.className='chosen';
   else{
    a.href='#'+id;
    a.onclick=e=>{e.preventDefault();location.replace(location.href.split('#')[0]+'#'+id);location.reload()}
   }
   nav.append(a)
  }
  find('footer').after(nav)
 }
}
function riverAction24(p){
 const near=(x,z,r)=>Math.hypot(x-p.x,z-p.z)<r;
 if(near(2,-74,6))return ['finish24','辨认教堂外岔路 · 本段可折返'];
 if(near(18,-31,5.6))return ['ferry24','检查系缆桩'];
 if(near(76,-64,4.7))return ['well24','查看井旁的车辙'];
 if(near(-62,-4,7))return ['mill24','辨认山脊'];
 if(near(-47,-30,4.1)||near(-47,-61.4,3.6))return ['ties24','查看桩上的布条'];
 return null
}
function riverUse24(a){
 const w=sx.river;
 if(a==='finish24'){
  if(pursuedSX()){noteSX('有人跟着。先让他们看不见我。');return true}
  if(!w.journey.length)return false;
  const p=sx.player;
  if(!w.finish){w.finish=sx.tick;eventSX('fork24',w.journey.at(-1).by)}
  rememberSX('白石教堂就在坡上，岔路还能回到两座桥。');
  panelSX('pause');
  sxPanel.querySelector('h2').textContent='白石教堂外';
  sxPanel.querySelector('.sxOver').textContent='双 溪 河　 /　'+timeSX();
  const route=w.journey.slice(-6).map(r=>banksBy24[r.by]+(r.to==='north'?'进':'返')).join('　·　');
  sxPanel.querySelector('p').textContent='林墨在家书背面画的，就是这座尖顶。门还关着。'+route+'。左臂'+(p.bleed?'又在渗血':p.bound?'已经包好了':'还在隐隐作痛')+'，'+(w.wet?'衣服还没干。':'')+'枪里还剩 '+p.ammo+' 发。';
  sxPanel.querySelector('[data-page=back]').textContent='留在河谷，继续走';
  sxPanel.querySelector('aside').textContent=sxVersion+'　可回到河谷　/　教堂内部尚未开放';
  return true
 }
 const lines={shed24:'地上只剩压扁的草。蓝门不在了，车辙拐向南边。',ferry24:'船被拖走了。朝教堂看，左手是木桥，右手是运粮的大桥。',well24:sx.haul.delivered===12?'散落的谷粒压在车辙里。满载的轮印往东，另一道折向大桥。':'井口钉着木板。两道车辙在这里交错，一道通往大桥。',mill24:'顺着缺叶风车往下看，蓝旗在木桥，红旗在大桥。',ties24:w.phase==='warning'?'布结底下落了木屑。桥板还在响，先退到岸上。':w.phase==='broken'?(sx.player.z<=-60?'这里是北岸。若要折回南岸，可沿布桩下水，或绕东桥。':'木桥中间断了。顺着浅色布结能涉水，想保干就绕东桥。'):'桥面有木板遮身，离开北口还有一截矮墙。布桩标的是水路外沿，桥底两侧漏光。'};
 if(!lines[a])return false;
 noteSX(lines[a],5);rememberSX(lines[a]);eventSX('landmark24',a);return true
}
function trail24(p,w){
 const once=(key,msg)=>{
  if(w.tracks[key]||sxTipTime>0||pursuedSX()||sxWait)return;
  w.tracks[key]=sx.tick;noteSX(msg,4.4)
 };
 if(w.arrived&&w.side==='north'&&sx.tick-w.arrived>146&&sx.seenWork?.drink&&sx.tick-w.arrived<680){
  once('cup',sx.bag.spared?'那卷纱布，应该够他撑到车回来。':'水壶碰在腰上。我又想起那个喂水的狼兵。')
 }
 if(sx.truck.phase==='gone'&&sx.haul.bed==='aboard'&&gapSX(p,{x:2.6,z:11.6})<8&&witnessYardSX({x:2.6,z:11.6},.45))
  once('shed','棚里只剩下道浅印，蓝门和毯子都不见了。');
 if(w.wet&&!riverWet24(p)&&p.layer==='ford'&&w.lastWet>0&&sx.tick-w.lastWet<95)once('dry','水退到脚踝了。上岸停下来，能喘口气。');
 if(w.phase==='open'&&p.layer==='timber'&&w.side==='south'&&p.z< -49)once('willow','桥头的木板快到头了。柳树下还有一截矮墙。');
 if(p.z< -16&&p.z> -30&&Math.abs(p.x)<8)once('shore','先听见了流水声。顺着河岸，两边都留着脚印。');
 if(p.z< -22&&p.z> -32&&Math.abs(p.x-16)<6)once('mooring','渡口剩下根缆绳。红旗下有两道深车辙，蓝旗下搭着木桥。');
 if(w.phase==='broken'&&p.layer==='land'&&nearBreach24(p)&&Math.abs(p.x+44)<6)
  once('gap'+w.side,w.side==='north'?'西桥断了。回南岸得涉水或绕东桥。':'中间断了。沿布桩过浅滩会湿透，东桥还有查验。');
 if(w.phase==='open'&&p.z< -23&&p.z> -32&&Math.abs(p.x+45)<7)once('west','桥面两侧有挡板。走布桩里的浅水，会从桥侧露出来。');
 if(p.z< -19&&p.z> -31&&Math.abs(p.x-67)<9)once('east','车辙从红旗下穿过去，路边堆着木箱。');
 if(p.z< -64&&Math.abs(p.x)<14)once('spire','尖顶就在坡上。先到教堂外的路牌看看。');
 if(p.z>45&&p.z<56&&Math.abs(p.x)<35)once('wood71','林间有条小径。往西绕到风车岭，往东通向果园。');
 if(p.z< -93)once('ridge71','绕到了村后。顺着山脊走，两座桥都看得见。')
}
function fordHint24(p,w){
 const toNorth=w.side==='south',along=toNorth?-p.z-32:60+p.z;
 if(along<7.3)return '浅滩 · 沿布桩内侧走，到浅水拐角再转';
 if(along<12&&p.x< -45.3)return '沿浅绿色水面，拐进桥底';
 if(along>18.6&&p.x> -47.38)return '沿浅色水面横走，朝布桩离开桥底';
 if(along>18.6)return '沿木桩上岸';
 return '桥侧漏光 · 顺浅色水面找下一个弯'
}
let bankLensBlocked24=false;
function bankCamera24(p,anchor,dir,side){
 bankLensBlocked24=false;
 if(p.aim>.02||p.armed||p.vault||p.z> -14&&p.x> -37&&p.x<38)return;
 if(sxFocus||focusLensSX>.32){
  if(focusLensSX>.5)hero.visible=false;
  const q=traceSX(camera.position,camera.position.clone().addScaledVector(dir,2.32),.04);
  bankLensBlocked24=!!q.id;return
 }
 if(p.layer!=='ford')return;
 // The normal shoulder height would run into the timber soffit on a downward look.
 // Keep the shoulder low and widen the field only in the shallows, never during aiming.
 // Hold the low arm through both doglegs. Pulling up at the wet/dry
 // threshold clips it against the slab just when the path turns sideways.
 const turn=sm(3,5.9,Math.abs(p.z+46));
 const near=sm(6.5,4.2,Math.abs(p.x+44))*sm(37,39.3,-p.z)*sm(55,52.7,-p.z);
 if(near<=0)return;
 const back=anchor.clone().addScaledVector(dir,-3.62).addScaledVector(side,.38-.97*turn);
 back.y=clamp(back.y,-1.51,-.844);
 const h=traceSX(anchor,back,.176),c=anchor.clone().lerp(back,Math.max(.02,h.f-.022));
 const blended=camera.position.clone().lerp(c,near);
 const final=traceSX(anchor,blended,.152);
 camera.position.copy(anchor).lerp(blended,Math.max(.01,final.f-.014));
 hero.visible=camera.position.distanceTo(anchor)>1.81;
 const aim=anchor.clone().addScaledVector(dir,3.38);
 aim.y=Math.max(aim.y,-2.83);
 camera.fov+=near*(12+12*turn);camera.updateProjectionMatrix();
 const normal=camera.position.clone().addScaledVector(dir,6);
 camera.lookAt(normal.lerp(aim,near*.8))
}
function riverHud24(p){
 const w=sx.river;
 if(!w)return;
 if(seenBreak24!==w.phase){for(const g of breakMeshes24)g.visible=w.phase!=='broken';seenBreak24=w.phase}
 if(waterLines24)waterLines24.position.x=.93*sin(sx.sec*1.28);
 const bank=p.z< -12||p.x< -36.3||p.x>37.3||p.z>43;
 if(bank){
  const name=banksBy24[p.layer]||(p.z>43?Math.abs(p.x+9.1)<4.1?'南线车库':'南坡松林':
   p.z< -91?'村后山脊':p.z<=-60?(p.x>86&&Math.abs(p.z+79)<5?'雁口车库':p.x>69?'北岸井台':p.x< -19?'柳滩':Math.abs(p.x)<11?'教堂外':'北岸岔路'):
   p.x< -80?'西麓林道':p.x>79?'东麓林道':p.z>20?'南坡林道':
   p.x< -48&&p.z> -18?'风车岭':p.x< -36?'西桥南口':p.x>58?'东岸查验处':Math.abs(p.x-18)<9&&p.z< -20?'旧渡口':'南岸');
  $('#sxTime').innerHTML='<b>'+timeSX()+'</b>'+name;
  const cmd=$('#sxCmd');
  if(!nearActionSX())cmd.textContent=p.layer==='ford'?fordHint24(p,w):w.edgeUntil>sx.tick?w.edge:
   p.z< -78&&p.z>=-93&&Math.abs(p.x)<9?'岔路在教堂前的坡下':'';
  if(p.layer==='land'&&p.z<=-60&&p.z> -62&&p.x> -42.7&&p.x< -41.5&&p.move<.08&&sxKeys.has('KeyW'))cmd.textContent='贴到矮墙了 · 横移或沿原路退回';
  if(p.move<.06&&p.run>.41&&!p.bleed&&!p.wrap&&!p.press&&sxKeys.has('KeyW')&&!cmd.textContent)cmd.textContent='前面被挡住了 · 横移绕开';
  if(w.phase==='broken'&&p.layer==='timber'&&Math.abs(p.z+46)<5.3)
   cmd.textContent='桥面断了 · 退回岸边，沿布桩涉水或绕东桥';
  if(w.phase==='warning'&&nearBreach24(p)&&!nearActionSX()){
   const urgent=warningLine24(p),shown=$('#sxTip').textContent===urgent;
   cmd.textContent=p.layer==='ford'&&underFall24(p.x,p.z)?fordHint24(p,w):shown?'':urgent
  }
  if(sxFocus&&!sxWait&&!dangerSX()&&bankLensBlocked24)$('#sxListen').textContent='近处挡住视线 · 后退或横移';
  if(!p.bleed&&riverWet24(p)&&p.energy<18)$('#sxState small').textContent='水中脱力 · 上岸再歇';
  if(!p.bleed&&p.energy>=18&&w.wet)$('#sxState small').textContent=riverWet24(p)?'湿冷 · 精力 '+Math.ceil(p.energy):sx.bag.coat?'湿冷 · 外套挡风':'湿冷 · 走动费力'
 }
}
