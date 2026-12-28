// No placements or guard manipulation. Cross from the same neutral landing with
// a fixed set of departure offsets. Record the choices separately, including deaths.
const probe=require('./probe.cjs');
function compare(){
 const outcomes=[],failures=[],summary=[];
 for(const plan of ['early','low'])for(const route of ['timber','stone','ford']){
 for(let wait=0;wait<24;wait+=3){
  sxMute=true;beginSX(freshSX());const p=sx.player,w=sx.river;let blocked='',meters=0;
  if(dryEntry){sx.bag.coat=true;p.cold=.1}
  if(wetEntry){w.wet=true;w.lastWet=sx.tick;p.cold=.79}
  const startCold=p.cold;
  function key(a){if(!sxPage){inputSX(a);inputSX(a,false)}}
  function step(n=1){for(let i=0;i<n&&!sxPage;i++){const x=p.x,z=p.z;stepSX();meters+=Math.hypot(x-p.x,z-p.z)}}
  function pose(s){if(!sxPage&&p.stance!==s){key(s===2||p.stance===2?'KeyZ':'KeyC');step(25)}}
  function go(x,z,hurry=false){
   if(sxPage||blocked)return;
   const turn=()=>lookSX(vAngle(p.view-Math.atan2(x-p.x,z-p.z))/.0045,0);
   turn();inputSX('KeyW');if(hurry)inputSX('ShiftLeft');
   let last=1000,stall=0;
   for(let i=0;i<1900&&!sxPage;i++){
    const dist=Math.hypot(x-p.x,z-p.z);if(dist<.14)break;
    if(dist<last-.005){last=dist;stall=0}else if(++stall>40){blocked=[p.x,p.z,x,z];break}
    if(i%6===0)turn();step()
   }
   inputSX('KeyW',false);inputSX('ShiftLeft',false)
  }
  function via(...pts){for(const pair of pts)go(...pair)}
  const low=plan==='low';
  step(wait*30);pose(low?2:0);
  if(route==='stone'){
   via([25,-26],[40,-23],[49,-24.7],[55,-26.45],[60,-26.65],[65.4,-26.67],[66,-31.3]);
   go(66,-46,!low);pose(0);go(66,-61,!low)
  }else{
   via([0,-26],[-13,-24.1],[-27,-24],[-38,-24],[-43.7,-24]);
   if(route==='timber'){go(-43.7,-31.2);go(-43.45,-61.1,!low)}
   else{pose(0);via([-49,-29],[-49,-40.55],[-44,-40.55],[-44,-51.55],[-49,-51.55],[-49,-61])}
  }
  if(blocked)failures.push(blocked);
  const crossed=!!w.journey.length;
  if(fullRoute&&crossed){
   if(p.bleed&&sx.bag.roll&&!pursuedSX()){key('KeyB');step(105)}
   if(route==='stone')via([66,-68],[56,-68],[40,-68],[22,-68],[10,-68],[2,-74]);
   else {
    if(route==='ford')go(-49,-65.5);else go(-43.42,-64);
    pose(0);via([-43,-68],[-40,-72],[-30,-71.7],[-13,-69],[0,-71.6],[2,-74])
   }
   key('KeyF');
   if(blocked)failures.push(blocked);
  }
  const reached=fullRoute?!!w.finish:crossed;
  const row={plan,route,wait,startCold,endCold:+p.cold.toFixed(3),cues:Object.keys(w.tracks),timeOfDay:timeSX(),bandage:sx.bag.roll,loss:Math.max(0,52-Math.ceil(p.hp)),soakedAgain:sxLog.some(a=>a.type==="wet24")||w.lastWet>0,blocked,reached,alive:p.hp>0,hp:Math.ceil(p.hp),energy:Math.round(p.energy),wet:w.wet,
    meters:+meters.toFixed(2),seconds:+(sx.sec-wait).toFixed(2),confirm:sxLog.filter(t=>t.type==='confirm').map(t=>t.detail),by:w.journey[0]?.by};
  if(reached&&row.by!==route)failures.push(row);outcomes.push(row)
 }
 const a=outcomes.filter(x=>x.plan===plan&&x.route===route),wins=a.filter(x=>x.alive&&x.reached);
 const avg=k=>wins.length?+(wins.reduce((s,r)=>s+r[k],0)/wins.length).toFixed(1):null;
 summary.push({plan,route,count:a.length,reached:wins.length,confirmed:a.filter(x=>x.confirm.length).length,time:avg('seconds'),hp:avg('hp'),energy:avg('energy'),wet:wins.filter(x=>x.wet).length})
 }
 for(const r of summary)if(r.plan==='low'&&!r.reached)failures.push(r);
 return {summary,outcomes,failures}
}
probe('dist/river.html',compare,'evidence/banks/'+(process.argv[2]||'compare')+'.json','const fullRoute='+String(['goal','cold','dry'].includes(process.argv[2]))+',wetEntry='+String(process.argv[2]==='cold')+',dryEntry='+String(process.argv[2]==='dry')+';','shore')
