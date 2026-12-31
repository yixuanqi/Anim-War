// One shared fixed-step order. Rendering, presentation and saves do not own clocks.
export const HZ=30, TICKS_PER_MINUTE=90, START_MINUTE=940;
export function makeStep(hooks) {
  for (const name of ['blocked','before','move','survival','map','ai','events','finish'])
    if(typeof hooks[name]!=='function')throw new TypeError('Missing system '+name);
  return function advance(frame) {
    if(hooks.blocked())return;
    const p=frame.player, dt=1/HZ;
    hooks.sample?.(p);
    frame.tick++;frame.sec=frame.tick/HZ;frame.time=START_MINUTE+frame.tick/TICKS_PER_MINUTE;
    const prior=hooks.before(frame,p,dt);
    const motion=hooks.move(frame,p,dt);
    hooks.survival(frame,p,dt,motion);
    hooks.map(frame,prior);
    hooks.ai(frame,p,dt);
    hooks.events(frame,p,dt,motion,prior);
    hooks.finish(frame,p);
  };
}

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function stepBody(p,bag,dt,{run,moved,wet},notice=()=>{},goods=()=>{}){
  p.energy=clamp(p.energy+dt*(run?-10:moved?.34:2),0,100);
  p.cold=clamp(p.cold+dt*(wet?.014:bag.coat?-.032:-.004),0,1);
  p.pain=clamp(p.pain+dt*(p.bleed?.08:run?.019:-.017),p.bound?.035:.27,1);
  if(p.wrap&&(p.wrap+=dt/3.45)>=1){
    if(bag.roll<1)throw Error('缺少绷带');
    p.wrap=0;p.bound=true;p.bleed=0;p.pain=.08;bag.roll--;p.hp=Math.min(p.max,p.hp+13);
    notice('左臂扎紧了 · 还得省着用力');
  }
  if(p.press&&(p.press+=dt/4.1)>=1){p.press=0;p.bleed=0;p.pain=.32;notice('暂时压住了出血')}
  goods(p,dt,run,moved,wet);
  if(p.bleed&&!p.press&&!p.wrap)p.hp=Math.max(0,p.hp-dt*.53);
}

// Default rehearsal schedule. A live map supplies positions and actual handovers.
export const aidAt=tick=>tick>=(1440+330-START_MINUTE)*TICKS_PER_MINUTE?'relay':'laundry';

// Fast travel only after leaving the valley. During play the live map owns safe collapse.
export function advanceWorld(world,ticks){
  world.tick+=ticks;
  world.aid=aidAt(world.tick);
  if(world.wet&&world.tick>=world.dryAt)world.wet=false;
  if(world.tick>=15300)world.westFight=true;
  if(world.tick>=18900)world.bridge='broken';
  else if(world.tick>=18720)world.bridge='warning';
}
export function clock(tick){
  const minutes=Math.floor(START_MINUTE+tick/TICKS_PER_MINUTE);
  return '第 '+(Math.floor(minutes/1440)+1)+' 天　'+
    [Math.floor(minutes/60)%24,minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
}
