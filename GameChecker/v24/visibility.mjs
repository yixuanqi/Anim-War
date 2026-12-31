// Two sets of world-space triangles, WebGL projection * view (column-major).
// The caller supplies the target and the opaque, non-target geometry separately.
// Project both at pixel centres. Only the closest target surface can be blocked.
const unknown=(reason,metrics={})=>({status:'unknown',reason,metrics});
const vector=(v,n)=>v?.length===n&&(Array.isArray(v)||ArrayBuffer.isView(v))&&
  (n===3?Number.isFinite(v[0])&&Number.isFinite(v[1])&&Number.isFinite(v[2]):
    Array.from(v).every(Number.isFinite));
const mesh=triangles=>{
  if(!Array.isArray(triangles))return false;
  for(const t of triangles)if(!Array.isArray(t)||t.length!==3||
    !vector(t[0],3)||!vector(t[1],3)||!vector(t[2],3))return false;
  return true;
};

// Sutherland–Hodgman in homogeneous coordinates. Clip the near plane before
// dividing by w so a vertex behind the eye cannot mirror a triangle on screen.
function clip(p,axis,sign){
  let a=p[p.length-1],da=a[3]+sign*a[axis];
  const out=[];
  for(const b of p){
    const db=b[3]+sign*b[axis];
    if((da<0)!==(db<0)){
      const t=da/(da-db);
      out.push(a.map((v,i)=>v+t*(b[i]-v)));
    }
    if(db>=0)out.push(b);
    a=b;da=db;
  }
  return out;
}

export function visibility(frame){
  const {target,occluders,matrix:m,width:w,height:h}=frame??{};
  if(!mesh(target)||!target.length||!mesh(occluders))return unknown('missing-geometry');
  if(!vector(m,16)||![w,h].every(v=>Number.isInteger(v)&&v>0)||w*h>16777216)
    return unknown('invalid-camera');
  const depth=new Float32Array(w*h).fill(Infinity),pixels=[];
  const front=new Uint8Array(w*h);
  let left=w,top=h,right=0,bottom=0,clipped=false;
  function render(tris,subject){
    // Reuse shared vertices in indexed meshes without changing caller data.
    const cache=new Map();
    function project(v){
      if(cache.has(v))return cache.get(v);
      const [x,y,z]=v;
      const p=[0,1,2,3].map(i=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i]);
      cache.set(v,p);
      return p;
    }
    const bounds=subject?[0,0,w,h]:[left,top,right,bottom];
    function fill([x,y,z],[u,v,q],[s,t,r]){
      const det=(v-t)*(x-s)+(s-u)*(y-t);
      if(Math.abs(det)<1e-10)return;
      const x0=Math.max(bounds[0],Math.floor(Math.min(x,u,s)));
      const x1=Math.min(bounds[2],Math.ceil(Math.max(x,u,s)));
      const y0=Math.max(bounds[1],Math.floor(Math.min(y,v,t)));
      const y1=Math.min(bounds[3],Math.ceil(Math.max(y,v,t)));
      for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
        const a=((v-t)*(i+.5-s)+(s-u)*(j+.5-t))/det;
        const b=((t-y)*(i+.5-s)+(x-s)*(j+.5-t))/det;
        if(a< -1e-8||b< -1e-8||a+b>1.00000001)continue;
        const k=j*w+i,d=a*z+b*q+(1-a-b)*r;
        if(subject){
          if(depth[k]===Infinity){
            pixels.push(k);
            left=Math.min(left,i);right=Math.max(right,i+1);
            top=Math.min(top,j);bottom=Math.max(bottom,j+1);
          }
          if(d<depth[k])depth[k]=d;
        }else if(depth[k]!==Infinity&&d<depth[k]-2e-7)front[k]=1;
      }
    }
    for(const tri of tris){
      let p=tri.map(project);
      for(let axis=2;axis>=0&&p.length;axis--)for(let sign=1;sign>=-1;sign-=2){
        if(p.some(a=>a[3]+sign*a[axis]<0)){
          if(subject)clipped=true;
          p=clip(p,axis,sign);
          if(!p.length)break;
        }
      }
      if(p.length<3||p.some(a=>a[3]<=0))continue;
      p=p.map(([x,y,z,d])=>[(1+x/d)*w/2,(1-y/d)*h/2,z/d]);
      for(let i=2;i<p.length;i++)fill(p[0],p[i-1],p[i]);
    }
  }
  render(target,true);
  const targetPixels=pixels.length;
  if(targetPixels<16)return unknown(clipped&&!targetPixels?'outside-view':'insufficient-view',{targetPixels,clipped});
  render(occluders,false);
  let blockedPixels=0;
  for(const k of pixels)blockedPixels+=front[k];
  const occlusion=blockedPixels/targetPixels;
  const metrics={targetPixels,blockedPixels,occlusion,clipped,
    bounds:[left,top,right,bottom],coverage:targetPixels/(w*h)};
  return occlusion>=.15?{status:'risk',reason:'occluded',metrics}:{status:'pass',reason:'clear',metrics};
}

// Relative eye-to-pivot vector cancels locomotion. Scale displacement by the
// intended boom length and elapsed time. Run separately across deliberate cuts.
export function cameraMotion(current,previous=null){
  const valid=f=>f&&vector(f.eye,3)&&vector(f.anchor,3)&&Number.isFinite(f.time)&&
    Number.isFinite(f.arm)&&f.arm>0&&Number.isFinite(f.opacity)&&f.opacity>=0&&f.opacity<=1;
  if(!valid(current)||previous!==null&&!valid(previous))return unknown('missing-camera');
  const delta=f=>f.eye.map((x,i)=>x-f.anchor[i]);
  const offset=delta(current),distance=Math.hypot(...offset),ratio=distance/current.arm;
  let jump=null;
  if(previous){
    const dt=current.time-previous.time;
    if(!(dt>0&&dt<=100))return unknown('missing-interval');
    jump=Math.hypot(...delta(previous).map((x,i)=>offset[i]-x))*60/(dt*Math.max(current.arm,previous.arm));
  }
  const flags=[];
  // A close shoulder shot can intentionally hide the subject. Keep recording
  // all measurements and checking continuity during aim and its transitions.
  if(!current.aim){
    if(ratio<=.4)flags.push('compressed');
    if(current.opacity<=.5)flags.push('faded');
  }
  if(jump>=.2)flags.push('jump');
  const metrics={distance,ratio,jump,opacity:current.opacity,flags};
  return {status:flags.length?'risk':'pass',reason:flags[0]??'clear',metrics};
}
