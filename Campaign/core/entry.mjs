// Compact transfer snapshot. Local transforms and patrol positions belong to the source map.
export function requireState(value,why){
  if(!value)throw new Error('Campaign: '+why);
}
export const natural=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const range=(v,max)=>Number.isFinite(v)&&v>=0&&v<=max;
const flags=(record,keys)=>keys.every(k=>typeof record[k]==='boolean');
export const bagFlags=['coat','letter','road','food','ate','flask','gauze','clean','apples','spared'];
export const fixture=runId=>({
  runId,mode:'fixture',source:'desk',tick:4228,bridge:'open',wet:false,dryAt:0,
  hero:{hp:52,max:76,energy:54,ammo:4,health:60,cold:.22,pain:.27,bleed:0,bound:false,stance:0},
  bag:{water:1,roll:1,...Object.fromEntries(bagFlags.map(k=>[k,k==='letter']))},
  journey:[{by:'timber',to:'north',tick:3548}],notes:[],valley:null
});

export function checkOrigin(o) {
  const {mode,runId,hero:p,bag:b,tick,bridge,journey,valley:v}=o;
  requireState(typeof runId==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(runId),'runId');
  requireState((mode==='fixture'&&o.source==='desk'&&v===null)||
    (mode==='play'&&o.source==='river'&&v&&typeof v==='object'&&!Array.isArray(v)),'mode/source');
  requireState(natural(tick,1e12)&&tick>0&&typeof o.wet==='boolean','time');
  requireState(o.wet?natural(o.dryAt,tick+(b.coat?450:1540))&&o.dryAt>tick:o.dryAt===0,'dryAt');
  requireState(tick<18720?bridge==='open':tick<18900?bridge==='warning':
    ['warning','broken'].includes(bridge),'bridge');
  requireState(p.max===76&&range(p.hp,76)&&p.hp>0&&range(p.energy,100)&&natural(p.ammo,4)&&
    range(p.health,100)&&range(p.cold,1)&&range(p.pain,1)&&p.bleed===0&&
    typeof p.bound==='boolean'&&natural(p.stance,2),'body');
  requireState(flags(b,bagFlags)&&b.letter&&natural(b.water,1+Number(b.flask))&&
    natural(b.roll,1+Number(b.gauze))&&(!b.clean||b.gauze)&&(!b.ate||b.food),'bag');
  requireState(Array.isArray(journey)&&journey.length%2===1&&journey.every((j,i)=>
    ['timber','stone','ford'].includes(j.by)&&j.to===(i%2?'south':'north')&&
    natural(j.tick,tick)&&j.tick>(journey[i-1]?.tick??0)&&
    !(j.by==='timber'&&bridge==='broken'&&j.tick>v?.closedAt)),'journey');
  requireState(Array.isArray(o.notes)&&o.notes.every(note=>typeof note==='string'),'notes');
  if(v){
    requireState(natural(v.delivered,12)&&typeof v.truck==='string'&&typeof v.door==='string'&&
      typeof v.bed==='string'&&typeof v.column==='string'&&natural(v.shifts)&&
      (bridge==='broken'?natural(v.closedAt,tick)&&v.closedAt>=18900:v.closedAt===-1),'valley');
    requireState(Array.isArray(v.units)&&v.units.length===18&&new Set(v.units.map(a=>a.id)).size===18&&
      v.units.every(u=>typeof u.id==='string'&&u.id&&range(u.hp,100)&&flags(u,['gone','riding'])),'roster');
  }
}
