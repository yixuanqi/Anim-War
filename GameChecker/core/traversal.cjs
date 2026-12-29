'use strict';
// Coordinates are in world metres. A route specifies explicit target bounds
// and forbidden crossings, independent of the engine's own collision result.
function inspectRoute(route){
 const {frames,turn,targets,limits=[],segments=[]}=route;
 if (!frames.length || frames[0].step!==0 || frames[0].blocked ||
     frames.some((f,i)=>f.step!==i || ![f.x,f.z,f.yaw].every(Number.isFinite) || !f.layer)) {
   throw Error('路径起点或轨迹无效 '+route.id);
 }
 const checks=[];
 const check=(id,step,ok,message,detail)=>{
   if (!frames[step] || checks.some(c=>c.id===id)) throw Error('检查点无效 '+route.id+' '+id);
   checks.push({id,step,ok:!!ok,message:ok?'':message,detail});
 };
 const clipped=frames.find(f=>!f.vault && f.blocked);
 check('body/overlap',clipped?.step??frames.length-1,!clipped,'身体嵌入碰撞体',clipped?.blocked||null);
 // Backtrack only from a failed motion requirement. Waiting against a known
 // barrier, slow progress and authorized transfers are all legal.
 function stall(end){
   let i=end;
   for(;i>0;i--){
     const a=frames[i-1],b=frames[i];
     if(!b.input||b.input!==frames[end].input||b.vault||a.x!==b.x||a.z!==b.z)break;
   }
   return end-i>=3?{first:i+1,steps:end-i,ahead:frames[end].ahead||''}:null;
 }
 for (const {id,step,x,z,layer,tol} of targets){
   const f=frames[step],distance=Math.hypot(f.x-x,f.z-z);
   const stopped=distance>tol?stall(step):null;
   check('reach/'+id,stopped?.first??step,distance<=tol && f.layer===layer,'应通行的目标未到达或所在层错误',
     {target:[x,z,layer],actual:[f.x,f.z,f.layer],distance,tol,deadline:step,stopped});
 }
 for (const {id,axis,min,max} of limits){
   const wrong=frames.find(f=>f[axis]<min || f[axis]>max);
   check('boundary/'+id,wrong?.step??frames.length-1,!wrong,'越过禁止通行边界',
     {axis,min,max,value:wrong?.[axis]??null});
 }
 for(const {id,start,end,dx,dz,min} of segments){
   const a=frames[start], b=frames[end];
   const projection=(b.x-a.x)*dx+(b.z-a.z)*dz;
   const stopped=projection<min?stall(end):null;
   check('motion/'+id,stopped?.first??end,projection>=min,'指定方向位移不足，检查退路或卡墙',
     {projection,min,start,end,direction:[dx,dz],stopped});
 }
 if(turn){
   const [start,mid,end]=turn,angle=j=>{
     const diff=frames[j].yaw-frames[start].yaw;
     return Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)));
   };
   check('motion/turn',angle(mid)<1.3?mid:end,angle(mid)>=1.3 && angle(end)<.05,
     '转身受阻或未转回',{out:angle(mid),back:angle(end)});
 }
 return checks;
}
module.exports={inspectRoute};
