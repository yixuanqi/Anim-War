const probe=require('./probe.cjs');
function run(){
 const failures=[],rows=[];
 sxMute=true;
 for(const [caseId,x,z,yaw,layer] of [
  ['R4',20.86,1.44,1.675,'land'],['rail',-42.44,-53,3.11,'timber'],['crate',63.95,-36.04,1.675,'stone']
 ])for(const offset of [0,-.057,.057,-.139,.139])for(const lag of [0,3,7]){
  const d=freshSX(),p=d.player;
  Object.assign(p,{x,z,layer,yaw:yaw+offset,view:yaw+offset,prone:0,crouch:1,stance:1});
  for(const e of d.units)e.gone=true;
  beginSX(d);
  const start=bodyBlockedSX(p,x,z)?.id;
  actionSX('KeyZ');
  for(let i=0;i<lag;i++)stepSX();
  const key='ArrowRight';
  inputSX(key);for(let i=0;i<18;i++)stepSX();inputSX(key,false);
  for(let i=0;i<12;i++)stepSX();
  const blocked=bodyBlockedSX(p,p.x,p.z)?.id||'',before=[p.x,p.z,p.yaw,p.prone,p.stance];
  // Back away from the face of the obstacle using movement only.
  p.view=caseId==='rail'?PI/2:caseId==='crate'?PI:0;
  inputSX('KeyS');for(let i=0;i<32;i++)stepSX();inputSX('KeyS',false);
  const dist=Math.hypot(p.x-before[0],p.z-before[1]);
  const ok=!start&&!blocked&&dist>.53&&!bodyBlockedSX(p,p.x,p.z);
  rows.push({caseId,offset,lag,start,blocked,before,after:[p.x,p.z,p.yaw,p.prone,p.stance],dist,ok});
  if(!ok)failures.push([caseId,offset,lag,start,blocked,+dist.toFixed(2)])
 }
 return {summary:{count:rows.length,failed:failures.length},rows,failures}
}
probe(process.argv[2]||'dist/river.html',run,'evidence/c0/tuck-'+(process.argv[3]||'C')+'.json').catch(e=>{console.error(e);process.exitCode=1})
