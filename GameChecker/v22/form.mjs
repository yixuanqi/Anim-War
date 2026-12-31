// Geometry triage for a declared design intent. Inputs are visible surface
// vertices in each part's local axes (+Y up, +Z forward). Exclude outlines.
// No model identity, material, polygon budget or world scale is consulted.
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const round=x=>Math.round(x*10000)/10000;

function normalized(vertices){
  if(!Array.isArray(vertices)||!vertices.length)throw new TypeError('missing surface');
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const v of vertices){
    if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw new TypeError('invalid vertex');
    for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[j]);hi[j]=Math.max(hi[j],v[j])}
  }
  const span=hi.map((x,j)=>x-lo[j]);
  if(span.some(v=>!Number.isFinite(v))||span.filter(v=>v>0).length<2)throw new RangeError('degenerate surface');
  const pts=new Map();
  for(const v of vertices){
    const p=v.map((x,j)=>span[j]?(x-lo[j])/span[j]*2-1:0);
    pts.set(p.map(round).join(','),p);
  }
  if(pts.size<3)throw new RangeError('not a surface');
  return [...pts.values()];
}

// Half-space support of two projected silhouettes. Each direction is
// normalized by the support of its bounding rectangle. At a 45 degree
// diagonal a rectangle scores 1, a circle scores sqrt(1/2).
function profile(vertices,axis){
  const fill=[],differences=[];
  for(let k=0;k<3;k++)if(k!==axis){
    for(const sign of [-1,1])for(const t of [.25,.5,.75]){
      let a=-Infinity,b=-Infinity;
      for(const p of vertices){
        const y=p[k]*(1-t)*sign,x=p[axis]*t;
        a=Math.max(a,y+x);b=Math.max(b,y-x);
      }
      fill.push(a,b);differences.push(Math.abs(a-b));
    }
  }
  return {fill:mean(fill),reflection:Math.max(...differences)};
}

function measure(vertices,axis){
  const v=normalized(vertices),{fill,reflection}=profile(v,axis);
  const radialError=Math.sqrt(mean(v.map(p=>(Math.hypot(...p)-1)**2)));
  return {fill:round(fill),reflection:round(reflection),radialError:round(radialError)};
}

/**
 * A risk requests a multi-view inspection, not a verdict on art direction.
 * shoe: sole and upper. sleeve: upper/lower sections along their own Y.
 * cover: the visible drape, excluding fasteners, mattress or support.
 */
export function inspectForm(kind,parts){
  if(!['shoe','sleeve','cover'].includes(kind))throw new TypeError('unknown surface intent');
  if(!Array.isArray(parts)||!parts.length)throw new TypeError('missing parts');
  const metrics={parts:Array.from(parts,part=>measure(part,kind==='shoe'?2:1))};
  let risk,reason;
  if(kind==='shoe'){
    // Bevels can soften the corners without separating heel, toe and instep.
    risk=metrics.parts.every(p=>p.fill>=.85&&p.reflection<.08);
    reason=risk?'鞋头和后跟轮廓近似镜像，鞋底与鞋面接近盒形':'鞋型未命中前后对称盒体规则';
  }else if(kind==='sleeve'){
    risk=metrics.parts.every(p=>p.radialError<.075&&p.reflection<.09);
    reason=risk?'袖段接近对称椭球，需复核肘部接缝和袖口渐缩':'袖段未命中对称椭球规则';
  }else{
    // Symmetric convex masses have no upper-surface/underside distinction.
    risk=metrics.parts.every(p=>p.reflection<.065&&(p.radialError<.13||p.fill>.88));
    reason=risk?'覆盖物上下轮廓近似对称实体，需复核垂坠、边缘与褶皱':'覆盖物未命中对称实体规则';
  }
  return {risk,metrics,reason};
}
