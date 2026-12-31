import {road} from './road.mjs';
import {scout} from './scout.mjs';
import {patrol} from './patrol.mjs';
import {pass} from './pass.mjs';
import {dispatch,routeNote} from './station.mjs';

export function equip(api,map){
  return ({c1:scout,c2:(a,m)=>road(a,scout(a,m)),c3:patrol,c4:pass,c5:dispatch})[api.s.chapter](api,map);
}
const tool=api=>api.s.history.includes('pickWire')?'剪钳':api.s.history.includes('pickCoat')?'雨披':api.bag.coat?'外套':'';
export function brief(api){
  const {s,body,bag}=api,out=[],has=k=>s.history.includes(k);
  if(s.chapter==='c1'&&!has('pickWire')&&!has('pickCoat'))out.push('教堂前的两架装备只能拿一件。剪钳开路，雨披挡湿冷、接雨水。');
  if(tool(api))out.push('随身 · '+tool(api)+(has('pickWire')?'，能剪开铁丝，也能延长断灯时间。':'，湿衣赶路不再额外耗力。'));
  if(s.chapter==='c2'&&!has('helpHatch')&&!has('cutHatch'))out.push('洗衣房东墙可以抄近道。带钳自行开门，有三人核收联也可请人开门。');
  if(s.chapter==='c2')out.push('过马路先看橙色照明区。'+(s.known.includes('receipt')?'邮亭给了换岗时刻。':'空手可以蹲着过。')+'抬担架时等哨兵转开再走。');
  if(s.chapter==='c3'&&api.p.z>-6&&!api.local.cut)out.push('绕两侧矮墙，蹲下收声。中间纸堆背后有一只灯闸。'+(has('trace')?'老柏的车印标出了备用线，断灯时间更长。':'抬过担架，沿两侧干地缓行能收住脚步。'));
  if(s.chapter==='c3'&&api.p.z<=-6)out.push(api.d.signal?'电台已报平安，沿西坡去北边驿棚。':api.d.guiding?'队伍跟着蓝布，到白石确认人数再往北走。':'西楼可以发报，东堤可以接人。离开前还能折返。');
  if(s.chapter==='c4')out.push('山腰有东西检修栈道，能在出口交接前换路。'+(has('dark')?'同行的人拉好遮网，过栈道时记得蹲下。':'电台能报出栈道灯光的间隔。'));
  if(s.chapter==='c5')out.push(routeNote(api));
  if(body.hits)out.push('沿途受袭 '+body.hits+' 次。'+(body.bound?'伤已包扎。':'伤口影响速度和体力，可在手记中包扎。'));
  out.push('走动消耗体力，停下喘息可以恢复。低于 16 时脚步变慢。'+(bag.water?'每份水能恢复 38 点体力。':'壶里没水了。'));
  return out;
}
export function connect(api,{listen,el,put,carrying,busy,reading,close,checkpoint}){
  const {bag,body,sound,tell}=api;
  function take(kind){
    if(busy())return;
    if(carrying()){close();tell('先放下担架，停下来歇口气。');return}
    const drink=kind==='drink';
    if(drink&&!bag.water||!drink&&(!bag.food||bag.ate)){close();tell(drink?'水喝完了。站定也能慢慢恢复。':'没带干粮。');return}
    if(body.energy>=99){close();tell('还有力气，先留着。');return}
    close();api.effect(kind);checkpoint();sound(drink?'water':'paper');
    tell((drink?'喝了一口水。':'吃完了干粮。')+'体力 '+Math.ceil(body.energy)+'，剩水 '+bag.water+' 份。',3);
  }
  listen(el('drink'),'click',()=>take('drink'));
  listen(el('meal'),'click',()=>take('meal'));
  listen(window,'keydown',e=>{
    if(e.code==='KeyH'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)take('drink');
  });
  function controls(){
    el('drink').hidden=!!(carrying()||!bag.water);
    el('meal').hidden=!!(carrying()||!bag.food||bag.ate);
  }
  listen(el('notesButton'),'click',controls);
  listen(window,'keyup',controls);
  controls();
  return warning=>{
    controls();
    const wet=api.s.world.wet&&!bag.coat;
    const hurt=body.hits&&!body.bound;
    put('supplies',[tool(api),(bag.water&&!carrying()?'H 水 ':'水 ')+bag.water,'绷带 '+bag.roll,wet?'湿冷':'',hurt?(body.hp<=20?'重伤 · 无法冲刺':'新伤'):'',body.energy<16?'乏力':''].filter(Boolean).join('  ·  '));
    const line=warning||(body.energy<16?'停步回气'+(bag.water&&!carrying()?'　H 或手记喝水':''):'');
    el('threat').hidden=!line;put('threat',line);
    el('meter').classList.toggle('hurt',!!hurt||body.energy<16);
  };
}

