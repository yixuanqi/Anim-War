// Windows of opportunity follow actual work. No player distance or camera
// triggers the staff, and no second clock has to be restored after a reload.
function yardOfficeSX(d=sx){
 const e=d.units[4];
 if(!freeDutySX(e))return '';
 if(e.returning||e.post%15<2)return 'desk';
 if(e.post%15>=9)return 'return';
 return e.x>0?'outbound':'away'
}
function yardClatterSX(d=sx){
 const e=d.units[1],t=d.truck;
 return freeDutySX(e)&&t.phase==='parked'&&t.tool&&!t.broken&&e.pose==='hammer'?e:null
}
function yardWheelSX(d,e){
 // Alternate inspections with short bursts at each wheel. Both the visual
 // and the acoustic mask end immediately on interruption or lost tools.
 const axle=e.post%4;
 if(d.truck.broken||!d.truck.tool||e.pose!=='tie'||d.time>=1000)return;
 if((axle===0&&e.wait>=5&&e.wait<12)||(axle===2&&e.wait>=1&&e.wait<8)){
  e.pose='hammer';e.job='敲紧轮轴'
 }
}
function yardSipSX(d,e,patient,dt){
 if(e.sack||e.gaveWater||d.time>=1000||d.truck.loaded<3||!presentDutySX(patient)||patient.transferred)return false;
 if(goDutySX(e,patient.x-1.42,patient.z+.58,dt,'给绒生喂水',1.63)){
  faceDutySX(e,Math.atan2(patient.x-e.x,patient.z-e.z),'tend');
  e.sip=(e.sip||0)+dt;
  if(e.sip>=6)e.gaveWater=true;
 }
 return true
}
function yardBusySX(e){
 if(!freeDutySX(e))return false;
 if(campPose7(e))return true;
 if(e.id==='guard')return false;
 return e.sack||['hammer','tie','bear','stack','stoop','tend'].includes(e.pose)||
   e.id==='clerk'&&e.pose==='stamp'&&Math.abs(e.x-15)>.3
}
function yardHearingSX(e,p,what){
 // Only ordinary movement and the rustle of scavenging can blend in.
 // Gunfire, impact, falls, alerts and nearby evidence remain conspicuous.
 if(what!=='step'&&what!=='rummage'&&what!=='window')return 1;
 let gain=yardBusySX(e)?.77:1;
 const source=yardClatterSX();
 const r=gapSX(e,p);
 if(source&&r>1.35&&gapSX(source,p)<22){
  const distance=gapSX(source,e);
  if(distance<20){
   const direct=source===e||!traceSX(eyeSX(source),eyeSX(e)).id;
   gain*=1-(direct?.69:.33)*(1-.55*distance/20);
  }
 }
 return gain
}
