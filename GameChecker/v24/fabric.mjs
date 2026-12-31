// Y is up. 'draped' expects a sheet over a raised support, with free edges
// on at least one pair of sides. 'flat' allows a sheet on a plane. A cover
// mesh alone cannot certify contact with a separate object or its material.
const N=65;
export const fabricLimits=Object.freeze({
  rise:.015, supportedFraction:.6, deepGap:.08, deepFraction:.35, meanGap:.07
});
const vector=a=>Array.isArray(a)||ArrayBuffer.isView(a)&&!(a instanceof DataView);
const valid=p=>vector(p)&&p.length===3&&[p[0],p[1],p[2]].every(Number.isFinite);
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];

// Integrate the second moments of horizontal area using triangle edge
// midpoints. In contrast to vertex PCA, local tessellation and UV seams
// do not give one hem more weight. The axis direction is immaterial.
function footprint(v,idx){
  let area=0,x=0,z=0,xx=0,xz=0,zz=0;
  for(let i=0;i<idx.length;i+=3){
    const a=v[idx[i]],b=v[idx[i+1]],c=v[idx[i+2]];
    const weight=Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]));
    for(let j=0;j<3;j++){
      const p=v[idx[i+j]],q=v[idx[i+(j+1)%3]];
      const u=(p[0]+q[0])/2,w=(p[2]+q[2])/2;
      area+=weight;x+=weight*u;z+=weight*w;
      xx+=weight*u*u;xz+=weight*u*w;zz+=weight*w*w;
    }
  }
  if(!(area>0))return null;
  const angle=.5*Math.atan2(2*(area*xz-x*z),area*(xx-zz)-x*x+z*z);
  const co=Math.cos(angle),si=Math.sin(angle);
  let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
  for(const p of v){
    if(!p)continue;
    const [u,,w]=p;
    p[0]=u*co+w*si;p[2]=w*co-u*si;
    left=Math.min(left,p[0]);right=Math.max(right,p[0]);
    near=Math.min(near,p[2]);far=Math.max(far,p[2]);
  }
  const width=right-left,depth=far-near;
  if(!(Math.min(width,depth)>.01*Math.max(width,depth)))return null;
  for(const p of v)if(p){
    p[0]=N*(p[0]-left)/width;p[2]=N*(p[2]-near)/depth;
  }
  return {width,depth};
}

// Sample actual triangles at equal-area column centres, independent of
// winding. Each distinct vertical crossing counts once, even on a seam.
function columns(v,idx){
  const grid=Array.from({length:N*N},()=>[]);
  for(let i=0;i<idx.length;i+=3){
    const [x,y,z]=v[idx[i]],[a,b,c]=v[idx[i+1]],[u,h,t]=v[idx[i+2]];
    const det=(a-x)*(t-z)-(u-x)*(c-z);
    if(Math.abs(det)<1e-10)continue;
    const xmax=Math.min(N,Math.max(x,a,u)),zmax=Math.min(N,Math.max(z,c,t));
    for(let j=Math.floor(Math.min(x,a,u));j<xmax;j++)
      for(let k=Math.floor(Math.min(z,c,t));k<zmax;k++){
        const dx=j+.5-x,dz=k+.5-z;
        const r=(dx*(t-z)-dz*(u-x))/det,s=((a-x)*dz-(c-z)*dx)/det;
        if(r>=-1e-8&&s>=-1e-8&&r+s<=1+1e-8)grid[j*N+k].push(y+r*(b-y)+s*(h-y));
      }
  }
  return grid.map(hits=>hits.sort((a,b)=>a-b).filter((y,i)=>!i||y-hits[i-1]>1e-7));
}

// Compare the middle third to the outer eighths of each complete chord.
// The paired difference cancels any linear incline. Requiring agreement
// across sections rejects a single crease or a solitary high vertex.
function profile(grid,across,span){
  const rises=[];
  for(let i=Math.floor(N*.2);i<N*.8;i++){
    const top=Array.from({length:N},(_,j)=>grid[across?j*N+i:i*N+j].at(-1));
    const l=top.findIndex(Number.isFinite),r=top.findLastIndex(Number.isFinite),n=r-l+1;
    if(n<N/2||!top.slice(l,r+1).every(Number.isFinite))continue;
    const edge=Math.ceil(n/8),trim=Math.floor(n/3);
    let mid=0,rim=0;
    for(let j=l+trim;j<=r-trim;j++)mid+=top[j];
    for(let j=0;j<edge;j++)rim+=top[l+j]+top[r-j];
    rises.push((mid/(n-2*trim)-rim/(2*edge))/(span*n/N));
  }
  if(rises.length<N/3)return null;
  return {sections:rises.length,rise:median(rises),
    supportedFraction:rises.filter(v=>v>fabricLimits.rise).length/rises.length};
}

export function fabric(input){
  const {points,indices,intent='draped'}=input??{};
  const metrics={};
  const result=(status,reason)=>({status,reason,metrics});
  const unknown=why=>result('unknown',why);
  if(!['draped','flat'].includes(intent))return unknown('未声明可识别的覆盖方式');
  if(!Array.isArray(points)||!points.length)return unknown('缺少覆盖物顶点');
  const idx=indices??Array.from(points.keys());
  if(!vector(idx)||!idx.length||idx.length%3)return unknown('需要完整的三角形');
  const origin=points[idx[0]];
  if(!valid(origin))return unknown('顶点或索引无效');
  const v=new Array(points.length),unique=new Set();
  let scale=0;
  for(const i of idx){
    if(!Number.isInteger(i)||i<0||i>=points.length||!valid(points[i]))return unknown('顶点或索引无效');
    if(v[i])continue;
    const [x,y,z]=points[i];
    v[i]=[x-origin[0],y-origin[1],z-origin[2]];
    scale=Math.max(scale,Math.abs(v[i][0]),Math.abs(v[i][2]));
    unique.add([x,y,z].join(','));
  }
  metrics.vertices=unique.size;
  if(unique.size<6||!Number.isFinite(scale)||scale===0)return unknown('独立顶点不足或水平投影退化');
  for(const p of v)if(p){
    for(let i=0;i<3;i++)p[i]/=scale;
    if(!valid(p)||Math.abs(p[1])>100)return unknown('高度与水平尺度不相容');
  }
  const box=footprint(v,idx);
  if(!box)return unknown('水平投影退化或过窄');
  const {width,depth}=box,grid=columns(v,idx),filled=grid.filter(h=>h.length);
  const area=filled.length;
  metrics.coverage=area/(N*N);
  if(metrics.coverage<.4)return unknown('有效布面覆盖不足');
  const unit=Math.sqrt(width*depth*metrics.coverage);
  const gaps=filled.map(h=>h.length===2?(h[1]-h[0])/unit:0);
  const f=fabricLimits;
  metrics.overlap=filled.filter(h=>h.length>2).length/area;
  metrics.paired=filled.filter(h=>h.length===2).length/area;
  metrics.deepFraction=gaps.filter(g=>g>f.deepGap).length/area;
  metrics.meanGap=gaps.reduce((a,b)=>a+b,0)/area;
  if(metrics.overlap>.2)return unknown('多层重叠，无法辨认上下表面');
  if(metrics.deepFraction>=f.deepFraction&&metrics.meanGap>f.meanGap)
    return result('risk','大范围上下表面间距过大，疑似厚实体');
  const axes=[profile(grid,true,width),profile(grid,false,depth)];
  if(!axes.every(Boolean))return unknown('缺少连续截面，无法比较支撑区和两侧布边');
  metrics.axes=axes;
  if(intent==='flat')return result('pass','允许平铺，未见大面积厚实体');
  if(axes.some(a=>a.supportedFraction>=f.supportedFraction))
    return result('pass','连续截面呈现中部支撑和两侧下垂');
  return result('risk',axes.some(a=>a.rise< -f.rise)?
    '中部低于两侧，垂坠方向与隆起支撑不符':'中部与两侧高度接近，未见稳定的下垂轮廓');
}
