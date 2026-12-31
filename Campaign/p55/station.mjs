// The first departure starts at verification. Dialogue, cutscenes and
// closed saves never spend time. The passenger list offers a free fallback.
const has=(a,id)=>a.s.history.includes(id);
const windowTicks=a=>30*Math.max(14,24+(a.s.world.contact?14:0)+(a.s.world.escort?8:0)-
  Math.min(a.hits(),3)*4);
const left=a=>a.local.start===undefined?null:Math.max(0,Math.ceil((windowTicks(a)-a.ticks()+a.local.start)/30));
const reserved=a=>has(a,'coolant')||has(a,'manifest');
export function routeNote(a){
  const credit=[a.s.world.contact?'前哨已报到，车多等 14 秒':'没有复诵',a.s.world.escort?'接送担架，多停 8 秒':'',a.hits()?'遇袭耽搁 '+Math.min(a.hits(),3)*4+' 秒':''].filter(Boolean).join('，');
  const backup=a.bag.water?'给车队留一份水，或替候车人查齐四张票':'水壶空了，替候车人查齐四张票也能上车';
  return credit+'。'+(reserved(a)?'车队已留座，去河堤上车或留下接班。':
    (left(a)===null?'核对后开始计时。':left(a)>0?'首班还剩 '+left(a)+' 秒。':'首班已收票。')+backup+'。也能留下接班。');
}
export function dispatch(api,map){
  const {local:q,points,commit,tell,sound,box,wall}=api;
  const point=id=>points.find(p=>p.id===id);
  const home=point('home'),verify=point('verify'),check=verify.run,meal=point('soup'),serve=meal.run;
  const give=point('return'),finish=give.run;
  const ready=()=>reserved(api)||left(api)>0;
  const gate=home.when;
  home.half=.86;
  for(const id of ['patient','ruler'])point(id).half=.55;
  for(const id of ['tickets','return'])point(id).r=1.96;
  home.when=()=>gate()&&ready();
  home.label=()=>has(api,'manifest')?'凭核齐的四张票上车':has(api,'coolant')?'跟补给车回家':'收好信，赶回家的车';
  home.confirm=()=>home.label()+'？上车后本次旅程结束。';
  verify.run=async()=>{
    await check();q.start=api.ticks();
  };
  meal.run=async()=>{await serve();api.effect('soup')};
  give.run=async()=>{
    await finish();
    await commit('manifest');
    tell('四张票都核过了，家属带你去坐下一班车。',5);
  };
  api.point({id:'coolant',x:-4,z:-6,r:1.48,half:.86,
    when:()=>gate()&&!ready()&&api.bag.water>0,
    label:'给车队留一份水，换乘补给车',confirm:'留下 1 份水？也可去左边的候车人那里核对车票。',
    async run(){await commit('coolant');sound('water');tell('水箱加满了。可以上车，也可以再回站里看看。',5)}});
  api.point({id:'missed',x:-4,z:-6,r:1.48,half:.86,when:()=>gate()&&!ready()&&!api.bag.water,
    label:'查看下一班发车条件',run(){tell('水壶空了。到车左边帮人核对四张票，或者去右边留下值班。',6)}});
  // Boarding signal is a real roadside semaphore, seen from the ledger.
  const pole=box(-2.12,.82,-6.82,.065,1.64,.065,0x754228);
  wall(-2.12,-6.82,.1,.1,1.64);
  const panel=box(-2.12,1.58,-6.82,.48,.33,.09,0x134431);
  const light=box(-2.12,1.58,-6.756,.29,.16,.05,0xc3e99b);
  light.material=light.material.clone();
  const update=map.update,objective=map.objective;
  map.objective=()=>{
    if(reserved(api))return '车队已留座。北边河堤左侧上车，右侧接班';
    if(api.d.patient)return '带画圈的票去西北河堤，交给车左边的家属';
    if(api.d.tickets)return '穿过报到棚，到东南角的校舍病房找第四位乘客';
    if(gate()&&!ready())return api.bag.water?'给车补水，或帮车左边的家属查票。也能接班':'到车左边找家属查票换乘，或在右边接班';
    return objective();
  };
  map.update=(dt,t)=>{
    update(dt,t);
    const remaining=left(api),held=reserved(api),go=ready();
    light.material.color.setHex(go?0x9eeeba:0xf57e4a);
    light.material.emissive.setHex(go?0x419455:0x712806);
    panel.rotation.z=light.rotation.z=go?0:-.3;
    if(remaining===null)api.warn('核对后发车倒计时 · '+windowTicks(api)/30+' 秒');
    else if(held)api.warn(has(api,'manifest')?'四票已核 · 车队留座':'补给车已留座');
    else api.warn(go?'首班收票还剩 '+remaining+' 秒'+(api.s.world.contact?' · 已约车':'')+(api.s.world.escort?' · 等担架':''):api.bag.water?'换乘 · 补水或查票':'换乘 · 帮家属查票');
  };
  map.validateExtras=()=>Object.keys(q).every(k=>k==='start')&&
    (api.d.checked?Number.isSafeInteger(q.start)&&q.start>=0&&q.start<=api.ticks():q.start===undefined);
  return map;
}

