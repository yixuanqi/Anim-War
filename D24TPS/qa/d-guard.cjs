// Targeted safety injections. Never label these as naturally spawned traffic.
const probe=require('./probe.cjs'),fs=require('fs'),crypto=require('crypto');
const data=require('../evidence/bridge/steps.json');
if(crypto.createHash('sha256').update(fs.readFileSync('dist/river.html')).digest('hex')!==data.sha256)throw Error('Recapture steps');
function run(){
 const tests=[],failures=[],check=(name,pass,detail)=>{tests.push({name,pass:!!pass,detail});if(!pass)failures.push(name)};
 const copy=v=>JSON.parse(JSON.stringify(v));
 function start(slot,adjust=()=>{}){
  const d=copy(slots[slot]);adjust(d);beginSX(d);return d
 }
 function geom(n=1){
  while(n-->0){sx.tick++;sx.time=940+sx.tick/90;sx.sec=sx.tick/30;westClock24(sx);releaseSpan24(sx,false);riverStep24()}
 }
 const slab=(x=-44,z=-46)=>traceSX(V(x,2,z),V(x,-2,z)).id==='slab';
 const eventCount=type=>sxLog.filter(a=>a.type===type).length;
 sxMute=true;
 for(const slot of Object.keys(slots))check('slot '+slot,validSX(slots[slot]));
 const target=['chapter','shore','ford'].flatMap(e=>['','c.','d.'].map(v=>'animwar.shuangxi.d24.'+v+'banks.'+e+'.D'));
 target.push('animwar.shuangxi.d24.yard.D');
 const keys=target.flatMap(k=>['','.0','.1','.history'].map(v=>k+v));
 keys.forEach(k=>localStorage.setItem(k,'old:'+k));
 for(const [key,slot,over] of [
  ['future warning','warn',{warnAt:18901}],['retroactive warning','warn',{warnAt:18100}],
  ['unmarked hit','hold',{hitAt:-1}],['shot before battle','bank',{hitAt:15200}],
  ['early fall','gap',{closedAt:18899}],['future fall','gap',{closedAt:19000}],
  ['lost closure','gap',{phase:'open'}],['replayed fight','gap',{fightAt:18900}],
  ['wrong shutter','gap',{shutAt:15200}],['old state','bank',{v:1}]
 ]){
  const d=copy(slots[slot]);Object.assign(d.river,over);check('reject '+key,!validSX(d))
 }
 for(const s of [-1,1]){
  const d=start('on',d=>Object.assign(d.player,{x:-44,z:-46,layer:'ford',yaw:s===1?0:PI}));
  const p=d.player;
  actionSX('KeyT');
  while(sx.tick<18720&&!sxHold&&!sxPage)stepSX();
  check('under span wakes '+s,!sxWait&&sxTip.includes('木屑')&&eventCount('wakeBridge')===1,sxTip);
  geom(400);
  check('hold while wet '+s,d.river.hitAt===18900&&d.river.phase==='warning'&&slab()&&d.river.wet);
  const hp=p.hp;
  for(let i=0;i<120;i++){moveSX(p,0,s*.07);geom()}
  check('ford escape '+s,Math.abs(p.z+46)>4.5&&p.hp===hp&&d.river.phase==='broken'&&!slab()&&slab(-44,-41)&&slab(67),{z:p.z,hp:p.hp});
  const a=start('on',d=>Object.assign(d.player,{x:-44,z:-46-5.3*s,layer:'ford'}));
  geom(70);
  for(let i=0;i<40;i++){moveSX(a.player,0,s*.09);geom()}
  check('no ford entry until safe '+s,!underFall24(a.player.x,a.player.z)&&a.river.phase==='warning',a.player.z);
  geom(141);for(let i=0;i<40;i++){moveSX(a.player,0,s*.09);geom()}
  check('accessible after '+s,underFall24(a.player.x,a.player.z)&&a.river.phase==='broken',a.player.z)
 }
 for(const [name,which,position] of [
  ['watcher','unit',{x:-44,z:-35,layer:'timber'}],
  ['ford','unit',{x:-44,z:-46,layer:'ford'}],
  ['head','unit',{x:-44,z:-49.8,layer:'ford'}],
  ['bearer-1','door',{x:-44,z:-41.35,phase:'bed'}],
  ['bearer-2','door',{x:-44,z:-50.65,phase:'bed'}]
 ]){
  const d=start('bank'),a=which==='unit'?d.units[6]:d.door,old=copy(a);
  Object.assign(a,position);geom(2000);
  check('occupant '+name,d.river.phase==='warning'&&slab()&&eventCount('bridgeHit')===1&&eventCount('bridgeClosed')===0);
  Object.assign(a,old);geom(2);
  check('clear '+name,!slab()&&eventCount('bridgeClosed')===1&&d.river.closedAt===20541)
 }
 for(const [id,x,z] of [['house',-15,2],['north',1,-73],['south',6,34]]){
  const d=start('fight',d=>{Object.assign(d.player,{x,z});d.units[6].gone=true});
  const book=JSON.stringify(d.story);
  sxWait=99999;geom(4000);
  check(id+' missing sentry',d.river.fightAt===15300&&d.river.shutAt===-1&&d.river.closedAt===18900);
  check(id+' remote',!!sxWait&&JSON.stringify(d.story)===book&&eventCount('wakeBridge')===0);
  sxWait=0;geom(130000);
  check(id+' no repeat',eventCount('bridgeHit')===1&&eventCount('bridgeClosed')===1&&eventCount('westFight')===1)
 }
 const q=start('bank');actionSX('KeyT');
 for(let n=0;n<360;n++)stepSX();
 check('nearby wake not accelerated',eventCount('wakeBridge')===1&&q.river.warnAt===18720&&q.river.hitAt===18900&&q.river.closedAt===18900);
 check('hit and transfer',q.haul.north==='help'&&q.haul.delivered===12&&q.river.shutAt>=15300&&q.river.shutAt<18900,{shut:q.river.shutAt,north:q.haul.north});
 check('old sentinels',saveSX()&&keys.every(k=>localStorage.getItem(k)==='old:'+k),keys.length);
 return {tests,failures,summary:{tests:tests.length,failures:failures.length}}
}
probe('dist/river.html',run,'evidence/bridge/guard.json','const slots='+JSON.stringify(data.slots)+';')
