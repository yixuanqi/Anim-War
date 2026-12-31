'use strict';
const {probe}=require('../../v2/spatial/index.cjs');
const {classify}=require('./index.cjs');
// Uses a fresh page at the same tick as the spatial scan. No collision surfaces
// enter mass or slope estimation. Support point heights were recorded by v2.
function measure(bases){
 const api=window.gcSpatial;
 if(api.unavailable)return {rows:[],unsupported:api.unavailable};
 const parts=[],rows=[];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),sum=(a,b)=>a.map((x,i)=>x+b[i]);
 const dot=(a,b)=>a.reduce((p,x,i)=>p+x*b[i],0);
 const scaled=(a,s)=>a.map(x=>x*s);
 const norm=a=>scaled(a,1/Math.hypot(...a));
 function centroid(p,o){
  let volume=0,moment=[0,0,0],flux=[0,0,0],area=0;
  for(let i=0;i<p.length;i+=3){
   const a=sub(p[i],o),b=sub(p[i+1],o),c=sub(p[i+2],o),n=cross(sub(b,a),sub(c,a));
   const v=dot(a,n)/6;
   volume+=v;area+=Math.hypot(...n);flux=sum(flux,n);
   moment=sum(moment,scaled(sum(a,sum(b,c)),v/4))
  }
  if(Math.abs(volume)<1e-7||Math.hypot(...flux)>area*.001)return null;
  return sum(o,scaled(moment,1/volume))
 }
 function surface(i,x,y,z){
  if(i==null){
   const e=.02,xx=api.ground(x-e,z),X=api.ground(x+e,z),zz=api.ground(x,z-e),Z=api.ground(x,z+e);
   if([xx,X,zz,Z].some(a=>a==null))return null;
   return norm([xx-X,2*e,zz-Z])
  }
  const p=parts[i];if(!p)return null;
  for(let j=0;j<p.length;j+=3){
   const a=p[j],b=sub(p[j+1],a),c=sub(p[j+2],a),n=cross(b,c);
   if(n[1]<1e-8)continue;
   const d=sub([x,y,z],a);
   const v=(b[2]*d[0]-b[0]*d[2])/n[1],u=(d[2]*c[0]-d[0]*c[2])/n[1];
   if(u>=-.005&&v>=-.005&&u+v<=1.005&&Math.abs(dot(d,n)/n[1])<.003)return norm(n)
  }
  return null
 }
 api.begin();
 try{
  api.geometry(p=>{if(p.points.length)parts.push(p.points)});
  for(const s of bases){
   const p=parts[s.piece],skip=why=>rows.push({id:s.id,excluded:why});
   if(s.sideMount!=null||s.coveredBy!=null){skip('assembly');continue}
   if(!p||Math.abs(Math.min(...p.map(v=>v[1]))-s.base)>.001){skip('mismatch');continue}
   const com=centroid(p,[s.from.x,s.base,s.from.z]);if(!com){skip('mass-model');continue}
   const contacts=s.checks.map(([x,z],i)=>{
    const y=s.base-s.gaps[i],normal=surface(s.supports[i],x,y,z);
    return {point:[x,y,z],normal,radius:0,mu:null}
   });
   if(contacts.some(c=>!c.normal)){skip('normal');continue}
   const gaps=s.gaps.map((g,i)=>g*contacts[i].normal[1]);
   rows.push({id:s.id,kind:'support',com,contacts,gaps,height:s.height,suspended:s.suspended,from:s.from})
  }
  return {rows}
 }finally{api.end()}
}
async function collect(page,data){
 const bases=data.samples.filter(s=>s.kind==='support');
 const {rows,unsupported}=await page.evaluate(measure,bases);
 // A free-body model cannot decide whether an entire buried base is a
 // footing, a root or accidental burial. Preserve those cases as unresolved.
 const unresolved=rows.filter(r=>!r.excluded&&r.gaps.every(g=>g<-.04));
 const unresolvedSet=new Set(unresolved);
 const excluded=rows.filter(r=>r.excluded),samples=rows.filter(r=>!r.excluded&&!unresolvedSet.has(r));
 const coverage={bases:bases.length,assessed:samples.length,unknownMount:unresolved.length,unsupported:unsupported||null,excluded:{},slopes:0,conditionalSlide:{}};
 for(const r of excluded)coverage.excluded[r.excluded]=(coverage.excluded[r.excluded]||0)+1;
 for(const r of samples)if(r.contacts.some(c=>c.normal[1]<.99985))coverage.slopes++;
 // Friction is not supplied by this game's static meshes. Stress cases only.
 for(const mu of [.35,.70])coverage.conditionalSlide[mu]=samples.filter(s=>classify({...s,contacts:s.contacts.map(c=>({...c,mu}))}).rules.some(r=>r.rule==='support.sliding')).length;
 return {samples,coverage,excluded,unresolved:unresolved.map(s=>({sample:s,ifFree:classify(s)})),assumption:'几何体均匀密度、无其他连接、点接触。摩擦系数未知，情景试算与实测分开。'}
}
module.exports={probe,collect};
