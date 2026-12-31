'use strict';
// Paired orthographic depth images (left and right) of the same movement.
// The image plane follows ground height in short horizontal columns. At each
// sampled height we rasterize triangle sections; no collision shape or object
// name contributes a visible pixel. Units are metres.
function depth(api,records,bodyRadius,bodyHeight){
 const grid=new Map(),parts=[];
 function visit(x,X,z,Z,fn){
  for(let i=Math.floor(x/3);i<=Math.floor(X/3);i++)
   for(let j=Math.floor(z/3);j<=Math.floor(Z/3);j++)fn(i+','+j)
 }
 api.geometry(({points})=>{
  if(!points.length)return;
  let x=Infinity,X=-Infinity,z=Infinity,Z=-Infinity,b=Infinity,t=-Infinity;
  for(const [u,y,w] of points){
   x=Math.min(x,u);X=Math.max(X,u);z=Math.min(z,w);Z=Math.max(Z,w);b=Math.min(b,y);t=Math.max(t,y)
  }
  const id=parts.length, part={x,X,z,Z,b,t,id,points};parts.push(part);
  visit(x,X,z,Z,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(part)})
 });
 if(!parts.length)throw Error('No visible obstacle surfaces');
 const fix=v=>Number.isFinite(v)?Math.round(v*1e4)/1e4:null;
 const r=bodyRadius,cameraDepth=3*r,dx=Math.min(.06,r/8);
 const rows=14,levels=Array.from({length:rows},(_,i)=>.21+(i+.5)*(bodyHeight-.21)/rows);
 function compute(s){
  const {from:p,direction:[a,b],intent,progress}=s,length=intent+r*2.4,cols=Math.ceil(length/dx),count=rows*cols;
  const maxX=p.x+a*length,maxZ=p.z+b*length;
  const found=new Set();
  visit(Math.min(p.x,maxX)-Math.abs(b)*cameraDepth,Math.max(p.x,maxX)+Math.abs(b)*cameraDepth,
   Math.min(p.z,maxZ)-Math.abs(a)*cameraDepth,Math.max(p.z,maxZ)+Math.abs(a)*cameraDepth,key=>{
    for(const o of grid.get(key)||[])found.add(o)
   });
  const sky=Infinity;
  // Distant camera-facing fragments may hide nearer-to-avatar obstacles.
  // Track nearest front surface per camera and the underlying core crossing.
  const left=new Float32Array(count).fill(sky),right=new Float32Array(count).fill(-sky);
  const li=new Int32Array(count).fill(-1),ri=new Int32Array(count).fill(-1);
  const core=new Int32Array(count).fill(-1),pos=new Float32Array(count).fill(sky),neg=new Float32Array(count).fill(-sky);
  const posId=new Int32Array(count),negId=new Int32Array(count);
  const path=s.path||[api.floor(p)],y0=Math.min(...path),y1=Math.max(...path);
  function transform([x,y,z]){
   const w=(x-p.x)*a+(z-p.z)*b,off=Math.min(path.length-1,Math.max(0,5*w)),k=Math.floor(off);
   return [w,y-(path[k]+((path[k+1]??path[k])-path[k])*(off-k)),(z-p.z)*a-(x-p.x)*b]
  }
  function edge(u,v,h){
   if((u[1]>h)===(v[1]>h))return null;
   const t=(h-u[1])/(v[1]-u[1]);
   return [u[0]+t*(v[0]-u[0]),u[2]+t*(v[2]-u[2])]
  }
  for(const obj of found){
   if(obj.t<y0+.21||obj.b>y1+bodyHeight)continue;
   const points=obj.points,id=obj.id;
   for(let i=0;i<points.length;i+=3){
    const u=transform(points[i]),v=transform(points[i+1]),w=transform(points[i+2]);
    if(Math.max(u[0],v[0],w[0])<=0||Math.min(u[0],v[0],w[0])>length||
       Math.min(u[2],v[2],w[2])>cameraDepth||Math.max(u[2],v[2],w[2])< -cameraDepth)continue;
    const lo=Math.min(u[1],v[1],w[1]),hi=Math.max(u[1],v[1],w[1]);
    for(let j=0;j<rows;j++){
     const h=levels[j];if(h<lo||h>=hi)continue;
     const e=edge(u,v,h),f=edge(v,w,h),g=e&&f?null:edge(w,u,h);
     let [x,z]=e||g,[X,Z]=f||g;
     if(x>X){[x,X]=[X,x];[z,Z]=[Z,z]}
     const first=Math.max(0,Math.floor(x/dx)),last=Math.min(cols-1,Math.floor(X/dx));
     for(let k=first;k<=last;k++){
      const q=k*rows+j;
      const depth=at=>z+(Z-z)*Math.max(0,Math.min(1,(at-x)/(X-x||1)));
      // An end-on wall can collapse to a single column. Preserve its full depth interval.
      const d=X-x<1e-8?z:depth(k*dx),D=X-x<1e-8?Z:depth((k+1)*dx);
      const near=Math.max(-cameraDepth,Math.min(d,D)),far=Math.min(cameraDepth,Math.max(d,D));
      if(near>far)continue;
      if(near<left[q]){left[q]=near;li[q]=id}
      if(far>right[q]){right[q]=far;ri[q]=id}
      if(near>0&&near<pos[q]){pos[q]=near;posId[q]=id}
      if(far<0&&far>neg[q]){neg[q]=far;negId[q]=id}
      if(near<r*.15&&far>-r*.15)core[q]=id
     }
    }
   }
  }
  const views=[];
  for(const [buffer,ids,sign] of [[left,li,-1],[right,ri,1]]){
   let observed=0,probes=0,overlap=0,gap=Infinity;
   for(let k=0;k<cols;k++){
    const x=(k+.5)*dx;
    let height=0,filled=0;
    for(let j=0;j<rows;j++){
     const q=k*rows+j,lat=sign*buffer[q],inBox=Math.abs(x-progress-r)<=r;
     if(inBox){probes++;if(lat<1.4*r)observed++}
     // A wide perpendicular panel can span the clipped depth range. Its
     // leading silhouette still crosses the centre of the walking path.
     if(Math.abs(lat)<r*1.25||(core[q]>=0&&ids[q]===core[q]))filled++;
     if(levels[j]>.42&&levels[j]<bodyHeight*.85&&core[q]>=0&&ids[q]===core[q])height++
    }
    if(filled>=2&&x>=progress-.25*r)gap=Math.min(gap,x-progress-r);
    if(!s.overlap&&x>=r-.5*dx&&height>=4)overlap=Math.max(overlap,progress-x)
   }
   views.push({coverage:fix(observed/Math.max(1,probes)),gap:fix(gap),overlap:fix(overlap)})
  }
  // Match two distinct opposing faces in the *same* slice at several
  // common heights. Old mesh widths may pair triangles of one tree.
  let width=Infinity,at=null;
  for(let k=0;k<cols&&(k+.5)*dx<=intent+r;k++){
   const widths=[];
   for(let j=0;j<rows;j++){
    const q=k*rows+j;
    if(core[q]<0&&posId[q]!==negId[q]&&Number.isFinite(pos[q]-neg[q])&&levels[j]>.42&&levels[j]<bodyHeight*.85)
     widths.push(pos[q]-neg[q])
   }
   if(widths.length>=3){
    const w=widths.sort((a,b)=>a-b)[2];
    if(w<width){width=w;at=(k+.5)*dx}
   }
  }
  return {views,clearance:fix(width),passageAt:fix(at),bodyRadius:r,step:fix(intent/Math.ceil(intent/.096))}
 }
 return records.map(compute)
}
module.exports={depth};
