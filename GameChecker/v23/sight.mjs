// World triangles in xyz, column-major WebGL projection * view, CSS viewport.
// Silhouette overlap is symmetric in depth. Occlusion counts only the part
// where the weapon is closer. Geometry is tested before projection or clipping.
import {intersect} from '../v22/contact.mjs';
const identity=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const unknown=reason=>({status:'unknown',reason,intersects:null,overlap:null,occlusion:null});
const valid=triangles=>Array.isArray(triangles)&&triangles.length&&Array.from(triangles).every(
  t=>Array.isArray(t)&&t.length===3&&Array.from(t).every(v=>Array.isArray(v)&&v.length===3&&Array.from(v).every(Number.isFinite)));

function mesh(triangles){
  const vertices=triangles.flat();
  const position={count:vertices.length,getX:i=>vertices[i][0],getY:i=>vertices[i][1],getZ:i=>vertices[i][2]};
  return {geometry:{attributes:{position}},matrixWorld:{elements:identity}};
}

// Clip in homogeneous space before dividing by w, including triangles crossing
// the eye plane. Do not project missing or off-screen geometry onto the border.
function clip(poly,axis,sign){
  const out=[];
  let a=poly.at(-1),da=a[3]+sign*a[axis];
  for(const b of poly){
    const db=b[3]+sign*b[axis];
    if((da<0)!==(db<0))out.push(a.map((x,i)=>x+(b[i]-x)*da/(da-db)));
    if(db>=0)out.push(b);
    a=b;da=db;
  }
  return out;
}
function raster(triangles,m,w,h){
  const depth=new Float32Array(w*h).fill(Infinity),pixels=[];
  function draw([x,y,z],[u,v,q],[s,t,r]){
    const det=(v-t)*(x-s)+(s-u)*(y-t);
    if(Math.abs(det)<1e-9)return;
    const l=Math.max(0,Math.floor(Math.min(x,u,s))),right=Math.min(w,Math.ceil(Math.max(x,u,s)));
    const top=Math.max(0,Math.floor(Math.min(y,v,t))),bottom=Math.min(h,Math.ceil(Math.max(y,v,t)));
    for(let j=top;j<bottom;j++)for(let i=l;i<right;i++){
      const a=((v-t)*(i+.5-s)+(s-u)*(j+.5-t))/det;
      const b=((t-y)*(i+.5-s)+(x-s)*(j+.5-t))/det;
      if(a< -1e-8||b< -1e-8||a+b>1.00000001)continue;
      const k=j*w+i,d=a*z+b*q+(1-a-b)*r;
      if(depth[k]===Infinity)pixels.push(k);
      if(d<depth[k])depth[k]=d;
    }
  }
  for(const tri of triangles){
    let p=tri.map(([x,y,z])=>[0,1,2,3].map(i=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i]));
    for(let i=0;i<3&&p.length;i++)for(const sign of [-1,1]){
      if(p.some(v=>v[3]+sign*v[i]<0))p=clip(p,i,sign);
    }
    if(p.length<3||p.some(v=>v[3]<=0))continue;
    const pts=p.map(([x,y,z,d])=>[(1+x/d)*w/2,(1-y/d)*h/2,z/d]);
    for(let i=1;i+1<pts.length;i++)draw(pts[0],pts[i],pts[i+1]);
  }
  return {depth,pixels};
}

export function sight(frame){
  if(!frame)return unknown('missing-frame');
  const {face,weapon,muzzle,matrix=identity,width=1000,height=640}=frame;
  if(!valid(face)||!valid(weapon)||muzzle!==undefined&&!valid(muzzle))return unknown('missing-geometry');
  if(!matrix||matrix.length!==16||!Array.from(matrix).every(Number.isFinite)||
     ![width,height].every(v=>Number.isInteger(v)&&v>0)||width*height>16777216)return unknown('invalid-camera');
  const all=muzzle?weapon.concat(muzzle):weapon;
  let intersects;
  try{
    const f=mesh(face);
    intersects=intersect(f,mesh(weapon)).hit||!!muzzle&&intersect(f,mesh(muzzle),{openB:true}).hit;
  }catch(error){
    if(error instanceof RangeError)return unknown('degenerate-geometry');
    throw error;
  }
  const a=raster(face,matrix,width,height),b=raster(all,matrix,width,height);
  const tip=muzzle&&raster(muzzle,matrix,width,height);
  const facePixels=a.pixels.length,weaponPixels=b.pixels.length,muzzlePixels=tip?.pixels.length??0;
  let shared=0,front=0;
  for(const i of a.pixels)if(b.depth[i]!==Infinity){
    shared++;
    if(b.depth[i]<a.depth[i])front++;
  }
  const overlap=facePixels?shared/facePixels:null,occlusion=facePixels?front/facePixels:null;
  const muzzleOverlap=muzzlePixels?tip.pixels.filter(i=>a.depth[i]!==Infinity).length/muzzlePixels:null;
  const reason=intersects?'intersection':facePixels<16||weaponPixels<4?'insufficient-view':
    overlap>=.025?'silhouette':muzzlePixels>=4&&muzzleOverlap>=.25?'muzzle':'clear';
  const status=reason==='clear'?'pass':reason==='insufficient-view'?'unknown':'risk';
  return {status,reason,intersects,overlap,occlusion,muzzleOverlap,facePixels,weaponPixels,muzzlePixels,shared};
}

export function sightSequence(frames,expected){
  if(!Array.isArray(frames)||!frames.length||frames.length!==expected||Array.from(frames).some((f,i)=>f?.index!==i))
    return unknown('missing-frame');
  const samples=frames.map(sight);
  const problem=samples.findIndex(s=>s.status!=='pass');
  return {status:problem<0?'pass':samples[problem].status,first:problem,samples};
}
