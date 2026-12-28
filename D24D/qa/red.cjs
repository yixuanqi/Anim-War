const probe=require('./probe.cjs');
probe('M71/dist/Anim-War-Motion-B.html',function(){
 beginSX(freshSX());sxMute=true;
 const p=sx.player, failures=[],summary={};
 for(const [name,x] of [['west',-44],['east',67],['ferry',18]]){
  Object.assign(p,{x,z:-25,yaw:Math.PI,view:Math.PI,stance:0,prone:0});
  for(let i=0;i<650;i++)moveSX(p,0,-.08);
  summary[name]=[p.x,p.z,nearActionSX()?.[0]];
  if(name!=='ferry'&&p.z> -60)failures.push('no passage '+name);
 }
 summary.bridgeHeight=heightSX(-44,-46);if(summary.bridgeHeight< -1)failures.push('no walking deck');
 return {summary,failures}
},'evidence/M71/geometry.json');
