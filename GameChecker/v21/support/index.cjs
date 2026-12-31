'use strict';
const {classify:legacy}=require('../../v2/spatial/rules.cjs');
const finite=Number.isFinite, vec=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
const missing=reason=>({flag:null,reason,rules:[],metrics:{}});
// Signed clearance of the projected centre from the convex hull of circular
// footprints. Minimise the support function. Its extrema are extrema of one
// arc or intersections of two arcs. No coordinate-dependent grid threshold.
function margin(com,feet){
 const v=feet.map(c=>[c.point[0]-com[0],c.point[2]-com[2],c.radius]);
 let value=Infinity;
 function at(a){
  const x=Math.cos(a),z=Math.sin(a);
  let best=-Infinity;
  for(const [u,w,r] of v)best=Math.max(best,x*u+z*w+r);
  value=Math.min(value,best)
 }
 for(let i=0;i<v.length;i++){
  const [x,z,r]=v[i];at(Math.atan2(-z,-x));
  for(let j=0;j<i;j++){
   const [u,w,t]=v[j],d=Math.hypot(x-u,z-w);
   if(d<=1e-10||Math.abs(t-r)>d)continue;
   const phi=Math.atan2(z-w,x-u),a=Math.acos((t-r)/d);
   at(phi+a);at(phi-a)
  }
 }
 return value
}
// If all admissible reaction forces point downhill in some direction,
// gravitational equilibrium is impossible. Opposing slopes may brace a load.
// A non-negative result does not prove a complete six-axis equilibrium.
function friction(feet){
 let peak=-Infinity;
 if(feet.some(c=>!finite(c.mu)))return null;
 for(const {normal:n,mu} of feet){
  if(Math.hypot(n[0],n[2])<=mu*n[1])return 0;
 }
 for(let i=0;i<180;i++){
  const a=Math.PI*i/90,x=Math.cos(a),z=Math.sin(a);
  let least=Infinity;
  for(const {normal:n,mu} of feet){
   const p=n[0]*x+n[2]*z;
   least=Math.min(least,p-mu*Math.sqrt(Math.max(0,1-p*p)))
  }
  peak=Math.max(peak,least)
 }
 return peak
}
function classify(s){
 const basic=legacy(s);
 if(basic.invalid||s.kind!=='support'||s.height<=0)return missing('缺少有效支点或尺寸');
 const {com,contacts,gaps,height,embed=0}=s,metrics={},rules=[];
 const hit=(rule,reason)=>rules.push({rule,reason});
 const done=desc=>({flag:!!rules.length,reason:rules.map(r=>r.reason).join('、')||desc,rules,metrics});
 if(s.suspended||s.anchored===true)return done('悬挂或有固定约束，不作自由立放推断');
 if(!finite(embed)||embed<0||s.anchored!=null&&typeof s.anchored!=='boolean')return missing('安装参数无效');
 if(com==null&&contacts==null){
  metrics.limited=true;
  // Flat legacy scans have neither surface normals nor a mass model.
  if(basic.flag)hit(basic.rule,basic.reason);
  return done('仅能核对支点高度')
 }
 if(!vec(com)||!Array.isArray(contacts)||contacts.length!==gaps.length||
    !contacts.every(c=>c&&vec(c.point)&&vec(c.normal)&&Math.abs(Math.hypot(...c.normal)-1)<.03&&c.normal[1]>0&&finite(c.radius)&&c.radius>=0&&(c.mu==null||finite(c.mu)&&c.mu>=0)))return missing('支撑几何不完整或法线无效');
 const tol=Math.max(.025,Math.min(.05,.022*height)),depth=Math.max(.04,Math.min(.125,height*.07));
 const active=contacts.filter((c,i)=>gaps[i]<=tol);
 Object.assign(metrics,{active:active.length,contacts:contacts.length,minGap:Math.min(...gaps),tolerance:tol,embed});
 if(!active.length)hit('support.floating','所有支点离开承载面');
 if(gaps.some(g=>g<-(embed+depth)))hit('support.buried','刚性支脚超出允许的嵌入深度');
 if(active.length){
  metrics.margin=margin(com,active);
  metrics.frictionResidual=friction(active);
  metrics.maxSlope=Math.max(...active.map(c=>Math.atan2(Math.hypot(c.normal[0],c.normal[2]),c.normal[1])));
  if(metrics.margin < -tol)hit('support.tipping','重心垂线落在有效接触面凸包外');
  if(metrics.frictionResidual!=null&&metrics.frictionResidual>.018)hit('support.sliding','所有允许的接触力都无法抵消下坡分力')
 }
 return done(metrics.frictionResidual==null?'支撑未见异常，摩擦条件未知':'现有观测未见失稳')
}
module.exports={classify,margin,friction};
