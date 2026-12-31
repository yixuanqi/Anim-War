// Triangle probes for rigid meshes. Call updateMatrixWorld before taking a sample.
// Pair selection (including excluding adjacent bones) belongs to the adapter.
// Distances are world units. A zero-thickness sheet is opt-in via openA/openB.
const {min,max,abs,hypot,sqrt}=Math;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add=(a,d,t)=>[a[0]+t*d[0],a[1]+t*d[1],a[2]+t*d[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sq=a=>dot(a,a);
const distance=(a,b)=>sqrt(sq(sub(a,b)));
const clamp=t=>max(0,min(1,t));
const mid=({lo,hi})=>lo.map((x,i)=>(x+hi[i])/2);
const finite=(v,label)=>{if(!Number.isFinite(v)||v<0)throw RangeError(label);return v};
function point(p){
  const a=p?.isVector3?p.toArray():p;
  if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw TypeError('expected xyz');
  return a.slice();
}
function box(ps){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of ps)for(let i=0;i<3;i++){lo[i]=min(lo[i],p[i]);hi[i]=max(hi[i],p[i])}
  return {lo,hi};
}
function overlap(a,b){
  for(let i=0;i<3;i++)if(a.hi[i]<b.lo[i]||b.hi[i]<a.lo[i])return false;
  return true;
}
function inBounds(p,b,t){
  for(let i=0;i<3;i++)if(p[i]<=b.lo[i]+t||p[i]>=b.hi[i]-t)return false;
  return true;
}
function triangle(a,b,c){
  const u=sub(b,a),v=sub(c,a),n=cross(u,v),len=hypot(...n);
  if(!len)return null;
  const pts=[a,b,c],axis=n.map(x=>x/len);
  return {...box(pts),a,pts,axis,edges:[u,sub(c,b),sub(a,c)]};
}
const cache=new WeakMap();
function geometry(mesh){
  const g=mesh?.geometry,m=mesh?.matrixWorld?.elements,p=g?.attributes?.position,idx=g?.index;
  if(!p||!m||mesh.isSkinnedMesh||mesh.isInstancedMesh||mesh.morphTargetInfluences?.some(x=>x))
    throw TypeError('expected a rigid mesh with evaluated positions');
  const pv=p.version??p.data?.version,iv=idx?.version,last=cache.get(mesh);
  if(last&&p===last.p&&idx===last.idx&&last.pv===pv&&last.iv===iv&&m.every((v,i)=>v===last.m[i]))return last;
  const points=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    points.push([x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]]);
  }
  const {lo,hi}=box(points),size=distance(lo,hi);
  if(!Number.isFinite(size)||size<=0)throw RangeError('empty or invalid mesh');
  const triangles=[],count=idx?idx.count:p.count;
  const at=i=>points[idx?idx.getX(i):i];
  for(let i=0;i<count;i+=3){
    const face=triangle(at(i),at(i+1),at(i+2));
    if(face)triangles.push(face);
  }
  if(!triangles.length)throw RangeError('degenerate mesh');
  const data={lo,hi,size,points,triangles,p,idx,pv,iv,m:[...m]};
  cache.set(mesh,data);return data;
}

// Ray parity in a half-open projected triangle, independent of winding or
// negative scale. The sub-tolerance offset keeps the ray away from pole seams.
function inside(p,b,t){
  if(!inBounds(p,b,t))return false;
  const y=p[1]+b.size*1.734e-10,z=p[2]+b.size*3.851e-10;
  let parity=false;
  for(const f of b.triangles){
    if(f.hi[0]<=p[0]||y<f.lo[1]||y>f.hi[1]||z<f.lo[2]||z>f.hi[2])continue;
    const n=f.axis;
    if(abs(n[0])<1e-12)continue;
    const x=f.a[0]-((y-f.a[1])*n[1]+(z-f.a[2])*n[2])/n[0];
    if(x<=p[0])continue;
    let odd=false;
    for(let i=0;i<3;i++){
      const a=f.pts[i],b=f.pts[(i+1)%3];
      if((a[2]>z)!==(b[2]>z)&&y<a[1]+(z-a[2])*(b[1]-a[1])/(b[2]-a[2]))odd=!odd;
    }
    if(odd)parity=!parity;
  }
  return parity;
}
function nearest(p,b,best=Infinity){
  let d2=best*best;
  faces:for(const f of b.triangles){
    let bound=0;
    for(let i=0;i<3;i++){
      const d=max(0,f.lo[i]-p[i],p[i]-f.hi[i]);
      bound+=d*d;if(bound>=d2)continue faces;
    }
    const height=dot(sub(p,f.a),f.axis);
    if(height*height>=d2)continue;
    let within=true;
    for(let i=0;i<3;i++){
      const e=f.edges[i],v=sub(p,f.pts[i]);
      if(dot(cross(e,v),f.axis)<0)within=false;
      d2=min(d2,sq(add(v,e,-clamp(dot(v,e)/sq(e)))));
    }
    if(within)d2=min(d2,height*height);
  }
  return sqrt(d2);
}

// Intersection line clipped against two face interiors. Both triangles must
// straddle the opposite plane. Mere point/edge contacts do not qualify.
function section(a,b,dir,t){
  const d=a.pts.map(p=>dot(b.axis,sub(p,b.a)));
  const depth=min(max(...d),-min(...d));
  if(depth<=t)return;
  const cuts=[];
  for(let i=0;i<3;i++){
    const j=(i+1)%3;
    if((d[i]>0)!==(d[j]>0)){
      const p=add(a.pts[i],a.edges[i],d[i]/(d[i]-d[j]));
      cuts.push({p,u:dot(dir,p)});
    }
  }
  cuts.sort((x,y)=>x.u-y.u);
  return {lo:cuts[0],hi:cuts[1],depth};
}
function crossing(a,b,t){
  if(!overlap(a,b))return;
  const line=cross(a.axis,b.axis),length=hypot(...line);
  if(length<1e-9)return;
  const dir=line.map(v=>v/length),x=section(a,b,dir,t);
  if(!x)return;
  const y=section(b,a,dir,t);
  if(!y)return;
  const left=x.lo.u>y.lo.u?x.lo:y.lo,right=x.hi.u<y.hi.u?x.hi:y.hi;
  if(right.u-left.u<=t)return;
  return {hit:true,kind:'cross',point:add(left.p,dir,(right.u-left.u)/2),depth:min(x.depth,y.depth)};
}
function probe(a,b,{tolerance,openA=false,openB=false}){
  const t=finite(tolerance??min(a.size,b.size)*1e-5,'tolerance');
  const none={hit:false,kind:'none',point:null,depth:0};
  if(!overlap(a,b))return none;
  let best=none;
  function samples(from,to){
    for(const p of from.points){
      if(!inside(p,to,t))continue;
      const depth=nearest(p,to);
      if(depth>max(t,best.depth))best={hit:true,kind:'inside',point:p.slice(),depth};
    }
  }
  if(!openB)samples(a,b);
  if(!openA)samples(b,a);
  if(best.hit)return best;
  for(const f of a.triangles){
    if(!overlap(f,b))continue;
    for(const g of b.triangles){
      const r=crossing(f,g,t);
      if(r&&r.depth>best.depth)best=r;
    }
  }
  if(!best.hit&&!openA&&!openB){
    // Aligned boxes can overlap while every vertex lies on a common face.
    const p=a.lo.map((x,i)=>(max(x,b.lo[i])+min(a.hi[i],b.hi[i]))/2);
    if(inside(p,a,t)&&inside(p,b,t)){
      const depth=min(nearest(p,a),nearest(p,b));
      if(depth>t)return {hit:true,kind:'inside',point:p,depth};
    }
  }
  return best;
}
// depth is deepest sampled vertex distance, or local face-plane depth at a
// crossing, not a rigid-body minimum translation vector.
export function intersect(a,b,options={}){
  return probe(geometry(a),geometry(b),options);
}

function surfaceGap(a,b){
  if(probe(a,b,{tolerance:0}).hit)return 0;
  let d=Infinity;
  for(const p of a.points)d=nearest(p,b,d);
  for(const p of b.points)d=nearest(p,a,d);
  // Vertex-face distances miss closest points interior to two skew edges.
  for(const f of a.triangles)for(const g of b.triangles){
    if(!d)return 0;
    if(f.lo.some((v,i)=>v>g.hi[i]+d||f.hi[i]<g.lo[i]-d))continue;
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const u=f.edges[i],v=g.edges[j],w=sub(f.pts[i],g.pts[j]);
      const A=sq(u),B=dot(u,v),C=sq(v),D=dot(u,w),E=dot(v,w),det=A*C-B*B;
      if(det<=1e-12*A*C)continue;
      const s=(B*E-C*D)/det,t=(A*E-B*D)/det;
      if(s>0&&s<1&&t>0&&t<1)d=min(d,sqrt(sq(add(add(w,u,s),v,-t))));
    }
  }
  return d;
}

// The grip anchor denotes the expected palm position, not the bar's axis.
export function grip(handMesh,rodMesh,options={}){
  const a=geometry(handMesh),b=geometry(rodMesh);
  const center=point(options.center??mid(a)),anchor=options.anchor==null?null:point(options.anchor);
  const size=a.size;
  const gapLimit=finite(options.allowGap??size*.05,'allowGap');
  const driftLimit=finite(options.maxDrift??size*.25,'maxDrift');
  const t=finite(options.tolerance??size*1e-5,'tolerance');
  const embedded=inside(center,b,t)&&nearest(center,b)>t;
  const gap=surfaceGap(a,b),drift=anchor?distance(center,anchor):0;
  return {hit:embedded||gap>gapLimit||drift>driftLimit,embedded,gap,drift,center,anchor,size,gapLimit,driftLimit};
}

// Use stable grip ordering for the duration of an intended hold. Gaps are
// reported on the actual frame, even if they disappear at the next sample.
export function sequence(frames,{maxSpanChange,maxJump}={}){
  if(!Array.isArray(frames)||!frames.length)throw RangeError('missing samples');
  const issues=[],initial=frames[0].grips;
  if(!Array.isArray(initial)||!initial.length)throw RangeError('missing grips');
  const span=(g,h)=>distance(g.center,h.center)-(g.anchor&&h.anchor?distance(g.anchor,h.anchor):0);
  for(let index=0;index<frames.length;index++){
    const {time,grips}=frames[index],last=frames[index-1];
    if(!Number.isFinite(time)||last&&time<=last.time)throw RangeError('samples out of order');
    if(grips.length!==initial.length)throw RangeError('grip count changed');
    for(let hand=0;hand<grips.length;hand++){
      const g=grips[hand],size=finite(g.size,'hand size');
      const emit=(kind,value,other)=>issues.push({index,time,kind,hand,value,other});
      if(g.embedded)emit('embedded',true);
      if(g.gap>g.gapLimit)emit('gap',g.gap);
      if(g.drift>g.driftLimit)emit('drift',g.drift);
      if(!last)continue;
      const prev=last.grips[hand];
      if(g.anchor&&prev.anchor){
        const jump=distance(sub(g.center,g.anchor),sub(prev.center,prev.anchor));
        if(jump>finite(maxJump??size*.4,'jump'))emit('jump',jump);
      }
      for(let j=0;j<hand;j++){
        const change=abs(span(g,grips[j])-span(initial[hand],initial[j]));
        if(change>finite(maxSpanChange??min(size,grips[j].size)*.35,'span'))emit('span',change,j);
      }
    }
  }
  return {hit:!!issues.length,issues};
}
