// Adapter supplies a Y-up cover mesh in one coordinate system. Measure actual
// material between vertical crossings, independent of UV seams and winding.
// Folded sheets can yield multiple hits too, so require broad, deep filling.
export function drape({points,indices}={}){
  if(!Array.isArray(points)||points.length<3||!points.every(p=>p?.length===3&&p.every(Number.isFinite)))
    throw TypeError('expected finite 3D vertices');
  if(indices==null)indices=points.map((_,k)=>k);
  if(!indices.length||indices.length%3||!indices.every(i=>Number.isInteger(i)&&points[i]))
    throw TypeError('invalid triangles');
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  for(const i of indices)for(let k=0;k<3;k++){
    lo[k]=Math.min(lo[k],points[i][k]);hi[k]=Math.max(hi[k],points[i][k]);
  }
  const [w,h,d]=hi.map((x,k)=>x-lo[k]),scale=Math.sqrt(w*d);
  if(!Number.isFinite(scale+h)||scale<=0)throw RangeError('invalid footprint');
  const n=41,columns=Array.from({length:n*n},()=>[]);
  const v=points.map(([x,y,z])=>[(x-lo[0])/w*n,(y-lo[1])/scale,(z-lo[2])/d*n]);
  for(let i=0;i<indices.length;i+=3){
    const [x,y,z]=v[indices[i]],[a,b,c]=v[indices[i+1]],[u,s,t]=v[indices[i+2]];
    const det=(a-x)*(t-z)-(u-x)*(c-z);
    if(Math.abs(det)<1e-10)continue;
    for(let j=Math.floor(Math.min(x,a,u));j<Math.max(x,a,u);j++)
      for(let k=Math.floor(Math.min(z,c,t));k<Math.max(z,c,t);k++){
        const dx=j+.5-x,dz=k+.5-z;
        const r=(dx*(t-z)-dz*(u-x))/det,q=((a-x)*dz-(c-z)*dx)/det;
        if(r>=-1e-8&&q>=-1e-8&&r+q<=1+1e-8)columns[j*n+k].push(y+r*(b-y)+q*(s-y));
      }
  }
  let area=0,deep=0,double=0,volume=0;
  for(const hits of columns){
    if(!hits.length)continue;
    area++;
    hits.sort((a,b)=>a-b);
    const ys=hits.filter((y,i)=>!i||y-hits[i-1]>1e-6);
    if(ys.length<2)continue;
    double++;
    let thickness=0;
    for(let i=1;i<ys.length;i+=2)thickness+=ys[i]-ys[i-1];
    volume+=thickness;
    if(thickness>.1)deep++;
  }
  if(area<4)throw RangeError('insufficient projected coverage');
  const metrics={coverage:area/n/n,layers:double/area,deep:deep/area,meanThickness:volume/area,height:h/scale};
  const risk=metrics.deep>=.55&&metrics.meanThickness>.1;
  return {risk,metrics,reason:risk?'大面积上下表面间距过大，需检查厚实体与薄布的区别':'未发现大面积厚实填充'};
}
