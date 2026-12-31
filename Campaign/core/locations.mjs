// Playable chapters share the ledger. Maps own transient state only.
export const locations = Object.freeze({
  c1:'第一章　双溪河 · 教堂后院', c2:'第二章　北村', c3:'第三章　封锁区',
  c4:'第四章　北坡', c5:'第五章　松湾接应站'
});
export const playable = s=>!!s && !s.ending && Object.hasOwn(locations,s.chapter);
export const exitField = (s,after)=>after.chapter!==s.chapter || !!after.ending;
export function registerMaps(builders) {
  if(Object.keys(builders).length!==Object.keys(locations).length ||
     !Object.keys(locations).every(id=>typeof builders[id]==='function')) throw Error('战役关卡未齐备');
  return api=>{
    if(!playable(api.s)) throw Error('当前已离开地图');
    const map = builders[api.s.chapter](api);
    const [l,r,n,f]=map.bounds, [x,z,yaw]=map.spawn;
    if(![l,r,n,f,x,z,yaw].every(Number.isFinite)||x<l||x>r||z<n||z>f||
      typeof map.update!=='function'||typeof map.objective!=='function')throw Error('关卡边界或事件无效');
    return map;
  };
}

