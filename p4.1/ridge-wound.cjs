// node ridge-wound.cjs --source [--fps=15]
// node ridge-wound.cjs --release --file=dist/index.html
// Run the production game loop with the existing in-memory DOM / RAF fixture.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const args=process.argv.slice(2),release=args.includes('--release');
if(!release&&!args.includes('--source'))process.argv.push('--source');
const file=args.find(x=>x.startsWith('--file='))?.slice(7)||path.join(__dirname,'dist/index.html');
if(release&&!args.some(x=>x.startsWith('--file=')))process.argv.push('--file='+file);
const digest=()=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const sha256=release&&digest();
const {context,code}=require('./p3test.cjs');

async function runWoundTest(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,$('#loading span').textContent);
 const key=(code,held)=>window[held?'onkeydown':'onkeyup']({code,preventDefault(){}});
 const tap=k=>{key(k,true);key(k,false)};
 const num=n=>+n.toFixed(4);
 const stats=()=>[life.hp,hpMax(),life.health,life.energy,life.bleeding,getQty('bandage')];
 const fresh=(hp,mode='C')=>{
  startRidge41(mode,0,hp);
  assert.deepEqual(stats(),hp===34?[34,73,55,65,false,1]:[72,88,80,91,false,1]);
  assert.equal(woundInfo41().warning,'');
  queue.shift()(1);
  return {start:stats(),hold:num(holdSeconds34()),sway:+combat.wobble.toFixed(8)}
 };
 for(const mode of ['A','B','C','C0'])for(const hp of [72,34])fresh(hp,mode);
 // Lateral shuttles near the spawn avoid gunfire while exercising real movement.
 let right=true;
 function advance(s,pace='idle',watch){
  const run=pace==='run',move=pace!=='idle',pad=pace==='stick';
  if(run)key('ShiftLeft',true);
  while(s>1e-8){
   if(move){
    if(player.x>6)right=false;
    if(player.x< -10)right=true;
    if(pad){
     const event={pointerId:3,clientX:right?110:10,clientY:60};
     if(padID===null)stick.onpointerdown(event);else stick.onpointermove(event)
    }else for(const k of ['KeyA','KeyD']){
     const held=(k==='KeyD')===right;
     if(down.has(k)!==held)key(k,held)
    }
   }
   const dt=Math.min(s,1/fps);
   queue.shift()(last+1000*dt);s-=dt;
   assert.equal(ridge41.status,'play');
   assert.equal(ridge41.firstContact,null,'combat contamination');
   watch?.()
  }
  if(run)key('ShiftLeft',false);
  if(pad)stick.onpointerup({pointerId:3});
  else if(move){key('KeyD',false);key('KeyA',false)}
 }
 function paused(expected){
  assert.equal(panel,expected);
  const state=()=>JSON.stringify([ridge41.elapsed,ridge41.wound,life.time,stats()]);
  const before=state();advance(2);assert.equal(state(),before,'paused wound or life changed')
 }
 function dress(bag,button=false){
  const [hp,cap,health]=stats();
  if(bag){
   tap('KeyI');paused('bag');
   assert($('#paper').innerHTML.includes(woundInfo41().hint),'bag should explain the injury');
   $('[data-key="bandage"]').click();$('#consume').click()
  }else if(button)$('#patch41').click();
  else tap('KeyB');
  assert.equal(task?.kind,'bandage');assert.equal(task.fromBag,bag);
  advance(2.1);
  assert.equal(getQty('bandage'),1);assert.equal(life.hp,hp);
  advance(.3);
  assert.equal(task,null);assert.equal(getQty('bandage'),0);
  assert.equal(life.hp,Math.min(cap,hp+22));assert.equal(life.health,health);
  assert.equal(life.bleeding,false);assert.equal(woundInfo41().label,'已包扎');
  return num(life.hp)
 }
 fresh(34);
 key('ShiftLeft',true);key('KeyS',true);advance(11);
 key('ShiftLeft',false);key('KeyS',false);
 assert.equal(player.z,-21,'south boundary');
 assert.equal(ridge41.wound.strain,0,'pushing a wall should not strain the wound');
 assert.equal(life.hp,34);
 const normal=fresh(72);
 advance(11,'run',()=>assert.equal(woundInfo41().warning,''));
 assert.equal(life.hp,72);assert.equal(life.bleeding,false);
 const metres=life.trek;
 right=true;
 const injured=fresh(34);
 assert(injured.hold<normal.hold&&injured.sway>normal.sway,'aim should use the original health and energy formulas');
 let warning,bleed;
 const watch=()=>{
  if(woundInfo41().warning)warning??=ridge41.elapsed;
  if(life.bleeding)bleed??=ridge41.elapsed
 };
 advance(5,'run',watch);
 assert.equal(warning,undefined);assert.equal(life.hp,34);
 advance(6,'run',watch);
 assert(Math.abs(life.trek-metres)<.001,'unexpected movement penalty');
 assert(warning>=5.99&&warning<=6.25&&bleed-warning>=3.8&&bleed<=10.25,'forewarning interval');
 assert.equal(woundInfo41().label,'流血');
 const t=life.time,h=life.hp;
 advance(2);assert(life.bleeding);
 assert(Math.abs(h-life.hp-(life.time-t)*5.5)<1e-8,'only tickLife may charge for bleeding');
 const lost=num(h-life.hp);
 const bagHP=dress(true);
 advance(11,'run');assert(!life.bleeding&&woundInfo41().warning==='');
 // A second supply is injected only here to check clamping and repeat use.
 changeQty('bandage',1);assert(eatOne('bandage'));assert.equal(life.health,55);
 assert.equal(life.hp,73);assert(!eatOne('bandage'));
 tap('KeyM');paused('review41');$('#retry41').click();
 assert.deepEqual(stats(),[34,73,55,65,false,1]);
 assert.equal(woundInfo41().label,'旧伤');assert.equal(ridge41.wound.strain,0);
 queue.shift()(1);
 advance(7,'run');assert(/走|停/.test(woundInfo41().warning));
 tap('KeyM');paused('review41');tap('KeyM');queue.shift()(1);
 advance(3.75,'walk');assert.equal(ridge41.wound.strain,0);assert(!woundInfo41().warning);
 advance(7,'run');assert(woundInfo41().warning);
 advance(2.5);assert.equal(ridge41.wound.strain,0);assert(!woundInfo41().warning);
 assert.equal(life.hp,34);
 advance(11,'stick');assert(life.bleeding);
 assert(woundInfo41().warning.includes(pointer351.desktop?'按 B':'点绷带'));
 const keyHP=dress(false);
 fresh(34);const earlyHP=dress(false,true);advance(11,'run');
 assert(!life.bleeding&&life.hp===56&&life.health===55);
 // Isolate the two shortage messages after a new combat wound.
 const aid=ridge41.aid;
 life.bleeding=true;ridge41.aid={taken:false};
 assert(woundInfo41().warning.includes('晒场')&&woundInfo41().hint.includes('急救包'));
 ridge41.aid.taken=true;
 assert(!woundInfo41().warning.includes('晒场')&&woundInfo41().hint.includes('蓝白旗'));
 ridge41.aid=aid;
 fresh(72);
 return {fps,normal,injured,runMetres:num(metres),warning:num(warning),bleed:num(bleed),hpLostIn2s:lost,bagHP,keyHP,earlyHP}
}
async function test(){
 const rates=args.some(x=>x.startsWith('--fps='))?[context().fps]:[8,15,30,60];
 const results=[];
 for(const fps of rates){
  const api={...context(),fps,location:{search:''}};
  const data=await Function(...Object.keys(api),code+'\nreturn ('+runWoundTest.toString()+')()')(...Object.values(api));
  console.log('PASS wound',JSON.stringify(data));results.push(data)
 }
 if(release&&rates.length===4&&!args.includes('--mobile')){
  const out=path.join(__dirname,'qa','411','wound.json');
  if(sha256!==digest())throw Error('Build changed during test, rerun on the final HTML');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,JSON.stringify({sha256,
   note:'Node RAF and DOM simulation at spawn, no GPU. Times in seconds. Start = HP, HP cap, health, energy, bleeding, bandages. All modes checked for both starts. C includes sprint with keyboard and stick, boundary collision, recovery, pauses, B, HUD and inventory dressings and retries. Fixtures inject one extra bandage for cap checks, then a fresh bleed and two supply states to check guidance.',results},null,2)+'\n')
 }
}
test().catch(e=>{console.error(e);process.exitCode=1})
