// Real chapter controls and round-tripped saves. No time / character injection.
const probe=require('./probe.cjs'),fs=require('fs');
function run(){
 sxMute=true;
 const failures=[],events=[],slots={},exits={},check=(name,ok)=>{if(!ok)failures.push(name)};
 const press=k=>{inputSX(k);inputSX(k,false)};
 const state=()=>({tick:sx.tick,x:sx.player.x,z:sx.player.z,hp:sx.player.hp,layer:sx.player.layer,phase:sx.river.phase,wait:sxWait,hold:sxHold,tip:sxTip,job:sx.units[6].job,side:sx.river.side});
 const step=goal=>{
  while(sx.tick<goal&&!sxPage&&!sxHold)stepSX()
 };
 const go=(k,n)=>{inputSX(k);step(sx.tick+n);inputSX(k,false)};
 const snap=name=>{
  const ok=saveSX(),v=readSX(sx.run24)?.d;
  events.push([name,state(),ok]);
  if(!ok||!v||v.tick!==sx.tick){failures.push('save '+name);return}
  slots[name]=v
 };
 function restore(name){
  const v=JSON.parse(JSON.stringify(slots[name]));beginSX(v)
 }
 beginSX(freshSX());press('KeyZ');step(25);
 for(const [turn,n] of [[-662.946558,24],[346.790416,524],[349.086262,555],[8.603814,83],[-6.968302,66]]){
  lookSX(turn,0);go('KeyW',n)
 }
 press('KeyZ');step(1302);lookSX(-2.187669,0);
 events.push(['early',state()]);
 for(const n of [15240,18350,18540]){
  while(!sxPage&&!sxHold&&sx.tick<n){
   if(!sxWait)press('KeyT');
   step(Math.min(n,sx.tick+30))
  }
  if(sxWait)press('KeyT');
  if(sx.tick!==n)return {events,failures:['blocked '+n],summary:state()};
  snap(n===15240?'fight':n===18350?'approach':'bank')
 }
 if(!slots.bank)return {events,failures,summary:state()};
 step(18910);check('clear on time',sx.river.closedAt===18900);snap('gap');
 restore('approach');press('KeyZ');step(18380);
 // Move onto the bank beside the mooring, turn towards the span.
 go('KeyA',120);go('KeyS',29);lookSX(66,12);step(18600);snap('view');
 // On narrow screens include the arrow on the east edge of the shot.
 lookSX(23,0);step(18609);snap('wide');
 step(18976);check('side on shore',sx.player.layer==='land'&&sx.river.closedAt===18900);
 restore('approach');go('KeyW',300);snap('on');
 if(!slots.on)return {events,failures,summary:state()};
 press('KeyT');check('legitimate wait started',!!sxWait);
 step(18720);snap('warn');check('wake at first warning',!sxWait&&sx.tick===18720&&sx.player.layer==='timber');
 press('KeyT');check('cannot rewait',!sxWait);
 step(18915);snap('hold');check('protected after impact',sx.river.phase==='warning'&&sx.river.hitAt===18900);
 if(slots.hold)for(const key of ['KeyS','KeyW']){
  restore('hold');const before=sx.player.hp;go(key,480);step(sx.tick+3);
  exits[key]=state();
  check('exit '+key,sx.river.phase==='broken'&&sx.river.closedAt>18915&&sx.player.layer==='land'&&sx.river.side===(key==='KeyW'?'north':'south'))
 }
 return {summary:{events,exits},slots,failures}
}
probe('dist/river.html',run,'evidence/bridge/'+(process.argv[2]||'steps')+'.json')
