// Replayed in the campaign ledger. Local gate state never mints gear or water.
const has=(s,id)=>s.history.includes(id);
const empty=s=>!has(s,'pickWire')&&!has(s,'pickCoat');
const closed=s=>!has(s,'cutHatch')&&!has(s,'helpHatch');
const refill=s=>{s.bag.water=Math.min(3,s.bag.water+1)};
const add=(id,label,when,effect)=>({id,label,minutes:1,when,effect});
const gear=[
  add('pickWire','带上剪钳',empty),
  add('pickCoat','披上雨披',empty,s=>{s.bag.coat=true})
];
const hatch=[
  add('cutHatch','剪开侧门',s=>closed(s)&&has(s,'pickWire')),
  add('helpHatch','请值守人打开侧门',s=>closed(s)&&s.known.includes('receipt'),s=>{
    if(!has(s,'catchRain'))refill(s);
  }),
  add('catchRain','雨披接水',s=>has(s,'pickCoat')&&!has(s,'helpHatch'),refill)
];
const station=[
  add('coolant','把一份水留给车队',s=>s.bag.water>0,s=>{s.bag.water--}),
  add('manifest','交回核对过的四张车票',()=>true)
];
export function expedition(c){
  const extra=({c1:gear,c2:hatch,c5:station})[c.id];
  return extra?{...c,actions:[...c.actions,...extra]}:c;
}
export function validArea(a){
  return a&&Object.getPrototypeOf(a)===Object.prototype&&Object.keys(a).length<=36&&
    Object.entries(a).every(([k,v])=>/^[a-zA-Z][a-zA-Z0-9_]{0,35}$/.test(k)&&
      (typeof v==='boolean'||Number.isFinite(v)&&Math.abs(v)<=1e10));
}
export const instant=['drink','dress','pad','hit','meal','soup'];
export const moves=['rest','walk','run','carry','low'];
export function supply(b,bag,kind){
  if(kind==='hit'){
    b.hits++;
    b.hp=Math.max(Math.min(1,b.hp),b.hp-12);
    b.energy=Math.max(0,b.energy-24);
    b.pain=.88;b.bound=false;
  }else if(kind==='drink'&&bag.water>0&&b.energy<99){
    bag.water--;b.energy=Math.min(100,b.energy+38);
  }else if(kind==='meal'&&bag.food&&!bag.ate){
    bag.ate=true;b.energy=Math.min(100,b.energy+48);b.cold=Math.max(0,b.cold-.2);
  }else if(kind==='soup'&&!bag.hadSoup){
    bag.hadSoup=true;b.energy=Math.min(100,b.energy+45);b.cold=0;
  }else throw Error('Unavailable supply '+kind);
}
// Rates are per second. Keeping each segment linear lets a reload replay it
// exactly, including a wet/dry transition in the middle of a walk.
export function pace(b,bag,mode,wet,dt,initial){
  const rate=mode==='rest'?2.45:mode==='run'?-10:mode==='carry'?(bag.padding?-.85:-1.46):mode==='low'?-.65:-.38;
  const soaked=wet&&!bag.coat;
  const cost=mode==='run'?0:(soaked?.48:0)+(b.hits&&!b.bound?.26:0);
  b.energy=Math.max(0,Math.min(100,initial+dt*(rate-cost)));
}
export function speedFactor(body){
  return (.65+.35*Math.min(1,body.energy/16))*(body.hits&&!body.bound?.88:1);
}

