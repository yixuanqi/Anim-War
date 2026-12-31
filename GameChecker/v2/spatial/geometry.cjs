'use strict';

// Serialized in full for a single page evaluation. Everything after the adapter
// boundary operates on metres, world-space triangles and directed move queries.
// scan can also be called directly on a synthetic scene without a browser.
function scan(api) {
  api ??= window.gcSpatial;
  const samples = [], terrain = [], buckets = new Map(), parts = [];
  const stats = {triangles:0,parts:0,groundedParts:0,gridSites:0,gridEdges:0,
    blockedEdges:0,testedMoves:0,visualSweeps:0,terrainChecks:0,changesOfLevel:0,
    skippedWater:0,missingGround:0,levels:{},unsupported:[...(api.unsupported||[])],
    canReplay:!!api.canReplay};
  if (api.unavailable) {
    stats.unsupported.push(api.unavailable);
    return {samples,terrain,stats};
  }
  const digits = x => Math.round(x*1e4)/1e4;
  const id = () => 's'+(samples.length+1);
  const cell = x => Math.floor(x/2);
  function cells(l,r,f,k,visit) {
    for (let ix=cell(l);ix<=cell(r);ix++) for (let iz=cell(f);iz<=cell(k);iz++) visit(ix+','+iz);
  }
  function lookup(l,r,f,k) {
    const nearby = new Set();
    cells(l,r,f,k,key => {
      for (const part of buckets.get(key)||[]) if (part.r>=l && part.l<=r && part.k>=f && part.f<=k) nearby.add(part);
    });
    return nearby;
  }
  function add(part) {
    // A batched primitive carries its own index span. Unpartitioned meshes still
    // participate in movement rays but cannot assert an independent contact base.
    const {points,baseCandidate} = part;
    if (!points.length) return;
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,f=Infinity,k=-Infinity;
    for (const [x,y,z] of points) {
      l=Math.min(l,x); r=Math.max(r,x); b=Math.min(b,y);
      t=Math.max(t,y); f=Math.min(f,z); k=Math.max(k,z);
    }
    if (![l,r,b,t,f,k].every(Number.isFinite) || points.length%3) throw Error('场景三角面损坏');
    const obj={l,r,b,t,f,k,points,baseCandidate,ordinal:parts.length};
    parts.push(obj); stats.triangles+=points.length/3;
    cells(l,r,f,k,key => {
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key).push(obj);
    });
  }
  // Sutherland-Hodgman clip in (forward, above foot plane, lateral) coordinates.
  function clip(poly,i,bound,side) {
    const out=[];
    let a=poly.at(-1);
    for (const b of poly) {
      const ai=(a[i]-bound)*side>=0, bi=(b[i]-bound)*side>=0;
      if (ai!==bi) {
        const u=(bound-a[i])/(b[i]-a[i]);
        out.push([a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])]);
      }
      if (bi) out.push(b);
      a=b;
    }
    return out;
  }
  const {radius,body,stepHeight} = api.actor;
  function sweep(p,dx,dz,distance) {
    stats.visualSweeps++;
    const start=api.floor(p), end=api.floor({...p,x:p.x+dx*distance,z:p.z+dz*distance});
    const left=radius+1, length=distance+radius+.35;
    const bx=p.x+dx*length, bz=p.z+dz*length;
    const found = lookup(Math.min(p.x,bx)-Math.abs(dz)*left,Math.max(p.x,bx)+Math.abs(dz)*left,
      Math.min(p.z,bz)-Math.abs(dx)*left,Math.max(p.z,bz)+Math.abs(dx)*left);
    let nearest=Infinity, piece=null, overlap=false;
    const widths=new Map();
    let core=Infinity, corePiece=null, coreFace=null, nearestFace=null;
    const slices=[.65,1.05,1.45], elevations=[start];
    const level=t=>{
      if (t<=0) return start;
      if (t>=distance) return end;
      const j=Math.floor(t*5);
      const at=i=>elevations[i]??=api.floor({...p,x:p.x+dx*i/5,z:p.z+dz*i/5});
      return at(j)+(at(j+1)-at(j))*(5*t-j);
    };
    const ribs=new Map();
    const face=(points,i)=>points.slice(i,i+3).map(a=>a.map(digits));
    const local=([x,y,z])=>{
      const forward=(x-p.x)*dx+(z-p.z)*dz;
      return [forward,y-level(forward-radius),(z-p.z)*dx-(x-p.x)*dz];
    };
    for (const obj of found) {
      if (obj.t<Math.min(start,end)+stepHeight || obj.b>Math.max(start,end)+body) continue;
      const points=obj.points;
      for (let i=0;i<points.length;i+=3) {
        const a=local(points[i]), b=local(points[i+1]), c=local(points[i+2]);
        if (Math.max(a[0],b[0],c[0])<0 || Math.min(a[0],b[0],c[0])>length ||
            Math.max(a[1],b[1],c[1])<stepHeight || Math.min(a[1],b[1],c[1])>body ||
            Math.min(a[2],b[2],c[2])>left || Math.max(a[2],b[2],c[2]) < -left) continue;
        let poly=clip(clip([a,b,c],1,stepHeight,1),1,body,-1);
        poly=clip(clip(poly,0,0,1),0,length,-1);
        if (!poly.length) continue;
        const low=Math.min(...poly.map(v=>v[2])), high=Math.max(...poly.map(v=>v[2]));
        // Pair opposing surfaces only in the same longitudinal strip.
        // Separate narrowings several metres apart are not one doorway.
        if (low>0 || high<0) {
          const first=Math.floor(Math.min(...poly.map(v=>v[0]))*5);
          const last=Math.floor(Math.max(...poly.map(v=>v[0]))*5);
          const side=low>0?0:1;
          for (let j=first;j<=last;j++) {
            const bin=widths.get(j)||[Infinity,Infinity];
            bin[side]=Math.min(bin[side],low>0?low:-high);
            widths.set(j,bin);
          }
        }
        if (low>radius || high < -radius) continue;
        poly=clip(clip(poly,2,-radius,1),2,radius,-1);
        if (!poly.length) continue;
        const reach=Math.min(...poly.map(v=>v[0]))-radius;
        if (reach<-.05) overlap=true;
        if (reach<nearest) {nearest=reach;piece=obj.ordinal;nearestFace=face(points,i);}
        // Torso corridor is a second, independent measure. Side brushes and
        // overhead decorations stay in the raw sweep but cannot confirm a pass-through.
        if (low>.12 || high<-.12 || obj.t-obj.b<.25) continue;
        const chest=clip(clip(clip(clip(poly,2,-.12,1),2,.12,-1),1,.54,1),1,1.66,-1);
        if (!chest.length) continue;
        const crossing=Math.min(...chest.map(v=>v[0]));
        if (crossing<core) {core=crossing;corePiece=obj.ordinal;coreFace=face(points,i);}
        if (!ribs.has(obj.ordinal)) ribs.set(obj.ordinal,slices.map(()=>Infinity));
        const spans=ribs.get(obj.ordinal);
        for (let j=0;j<slices.length;j++) {
          const band=clip(clip(chest,1,slices[j]-.025,1),1,slices[j]+.025,-1);
          if (band.length) spans[j]=Math.min(spans[j],...band.map(v=>v[0]));
        }
      }
    }
    let clearance=Infinity;
    for (const [j,[lo,hi]] of widths) if (j/5<core) clearance=Math.min(clearance,lo+hi);
    return {visible:Number.isFinite(nearest)?digits(Math.max(0,nearest)):null,
      clearance:Number.isFinite(clearance)?digits(clearance):null, piece, overlap,
      core:Number.isFinite(core)?digits(core):null,corePiece,nearestFace,coreFace,
      crossSections:(ribs.get(corePiece)||[]).map(d=>Number.isFinite(d)?digits(d):null)};
  }

  // Ray in -Y. Top faces only. The collision data are never used to find support.
  function topAt(x,z,obj,cap) {
    const v=obj.points;
    let y=-Infinity;
    for (let i=0;i<v.length;i+=3) {
      const a=v[i], b=v[i+1], c=v[i+2];
      const ux=b[0]-a[0], uz=b[2]-a[2], vx=c[0]-a[0], vz=c[2]-a[2];
      const d=ux*vz-uz*vx;
      if (d >= -1e-8) continue;
      const u=((x-a[0])*vz-(z-a[2])*vx)/d, w=((z-a[2])*ux-(x-a[0])*uz)/d;
      if (u<0 || w<0 || u+w>1) continue;
      const level=a[1]+u*(b[1]-a[1])+w*(c[1]-a[1]);
      if (level<=cap) y=Math.max(y,level);
    }
    return y;
  }
  function base(obj) {
    if (!obj.baseCandidate) return;
    const {l,r,b,t,f,k,points}=obj;
    const height=t-b, x=(l+r)/2, z=(f+k)/2, ground=api.ground(x,z);
    if (ground==null || height<.32 || Math.min(r-l,k-f)<.13 || Math.max(r-l,k-f)>13 ||
        b-ground>1.8 || t<ground-.1 || api.water(x,z)) return;
    // Require a broad, nearly planar underside. This deliberately skips fruit,
    // thin trim, hanging branches and surfaces with no knowable footprint.
    const anchors=new Map();
    for (const [u,y,v] of points) if (y-b<.012) anchors.set(digits(u)+','+digits(v),[u,v]);
    if (anchors.size<4) return;
    const sites=[...anchors.values()];
    if (Math.max(...sites.map(([u])=>u))-Math.min(...sites.map(([u])=>u)) < (r-l)*.53 ||
        Math.max(...sites.map(([,v])=>v))-Math.min(...sites.map(([,v])=>v)) < (k-f)*.53) return;
    const checks=[[x,z]];
    for (let i=0;i<sites.length;i+=Math.ceil(sites.length/8))
      checks.push([sites[i][0]*.92+x*.08,sites[i][1]*.92+z*.08]);
    const gaps=[],supports=[];
    for (const [u,v] of checks) {
      let y=api.ground(u,v), source=null;
      if (y==null) return;
      for (const q of lookup(u,u,v,v)) {
        if (q===obj || q.t<y || q.b>b+.06) continue;
        const top=topAt(u,v,q,b+.06);
        if (top>y) {y=top; source=q.ordinal;}
      }
      gaps.push(digits(b-y)); supports.push(source);
    }
    // A tall side contact can carry a window or a column. A lower course can
    // also be intentionally buried under a wall. Retain both as observed facts.
    let sideMount=null, coveredBy=null;
    for (const q of lookup(l-.06,r+.06,f-.06,k+.06)) {
      if (q===obj || !q.baseCandidate) continue;
      const u=Math.min(r,q.r)-Math.max(l,q.l),v=Math.min(k,q.k)-Math.max(f,q.f);
      if (Math.min(t,q.t)-Math.max(b,q.b) > .45*height && q.b<b &&
          (u>.6*(r-l) && v>-.06 || v>.6*(k-f) && u>-.06)) sideMount=q.ordinal;
      if (u>.25*(r-l) && v>.25*(k-f) && Math.abs(q.b-t)<.07) coveredBy=q.ordinal;
    }
    stats.groundedParts++;
    samples.push({id:id(),kind:'support',from:{x:digits(x),z:digits(z)},height:digits(height),
      gaps,suspended:false,base:digits(b),piece:obj.ordinal,supports,sideMount,coveredBy,
      checks:checks.map(([u,v])=>[digits(u),digits(v)])});
  }

  const directions=[[1,0],[0,1],[-1,0],[0,-1]], queue=[], visited=new Set();
  const key=(x,z,layer)=>x+','+z+','+layer;
  function visit(p) {
    const name=key(p.x,p.z,p.layer);
    if (visited.has(name)) return;
    visited.add(name); queue.push(p);
    if (queue.length>100000) throw Error('探索达到十万格，未取得封闭边界');
  }
  function track(p,next) {
    if (api.onDeck(p.layer)) return;
    const y=api.ground(p.x,p.z);
    if (y==null) {stats.missingGround++;return;}
    const level=api.floor(p);
    let physicalSurface=y, platform=null;
    if (Math.abs(level-y)>.04) {
      for (const obj of lookup(p.x,p.x,p.z,p.z)) {
        const top=topAt(p.x,p.z,obj,level+stepHeight);
        if (Math.abs(top-level)<Math.abs(physicalSurface-level)) {
          physicalSurface=top;platform=obj.ordinal;
        }
      }
    }
    const delta=level-physicalSurface;
    let angle=0, run=0, to=null;
    for (const q of next) if (q && q.layer===p.layer) {
      const h=api.ground(q.x,q.z);
      if (h==null) continue;
      const a=Math.atan(Math.abs(h-y));
      if (a>angle) {angle=a;run=1;to=[q.x,q.z];}
    }
    stats.terrainChecks++;
    if (Math.abs(level-y)>.04 || angle>Math.PI/4 || stats.terrainChecks%197===1)
      terrain.push({...p,id:'g'+(terrain.length+1),y:digits(y),platform,render:digits(physicalSurface),
        level:digits(level),delta:digits(delta),angle:digits(angle),run,to});
  }
  function trial(p,dx,dz,blocked) {
    // Back up a grid cell for a visible approach to a stop. Never use an
    // invalid initial pose or traverse a layer change as a straight control.
    let from=p, intent=1;
    if (blocked) {
      const behind=api.legal(p.x-dx,p.z-dz,p.layer);
      if (behind && behind.layer===p.layer && api.legal(p.x-dx/2,p.z-dz/2,p.layer)) {
        from=behind; intent++;
      }
    }
    if (api.wet(from)) {stats.skippedWater++;return;}
    let sight=sweep(from,dx,dz,intent);
    const control=stats.gridEdges%83===1;
    if (!blocked && !control && (sight.visible===null || sight.visible>=intent || sight.overlap)) return;
    // Carry the centre past obstacles next to the far grid line. Starting the
    // next cell inside that obstacle would otherwise discard the evidence.
    if (!blocked && !sight.overlap && sight.visible!==null && sight.visible<intent &&
        [1.5,2].every(d=>api.legal(from.x+dx*d,from.z+dz*d,from.layer)?.layer===from.layer)) {
      intent=2;
      sight=sweep(from,dx,dz,intent);
    }
    const result=api.travel(from,dx,dz,intent);
    if (!result) {stats.changesOfLevel++;return;}
    let h=api.floor(from),slope=0;
    const path=[];
    for (let step=0;step<=intent*5;step++) {
      const x=from.x+dx*step/5,z=from.z+dz*step/5;
      const y=(api.onDeck(from.layer)?null:api.ground(x,z))??api.floor({...from,x,z});
      if (step) slope=Math.max(slope,Math.abs(Math.atan((y-h)*5)));
      path.push(digits(y)); h=y;
    }
    stats.testedMoves++;
    samples.push({id:id(),kind:'route',from,direction:[dx,dz],intent,progress:digits(result.progress),
      radius,restricted:result.restricted,slope:digits(slope),...sight,path,feedback:result.feedback});
  }
  api.begin();
  try {
    api.geometry(add);
    if (!parts.length) throw Error('没有可用于对照的渲染几何');
    stats.parts=parts.length;
    const start=api.start();
    const root=api.legal(Math.round(start.x),Math.round(start.z),start.layer);
    if (!root) throw Error('初始站姿网格无效');
    visit(root);
    for (let i=0;i<queue.length;i++) {
      const p=queue[i], next=[];
      stats.levels[p.layer]=(stats.levels[p.layer]||0)+1;
      for (const [dx,dz] of directions) {
        stats.gridEdges++;
        const mid=api.legal(p.x+dx/2,p.z+dz/2,p.layer);
        const q=mid && api.legal(p.x+dx,p.z+dz,mid.layer);
        next.push(q);
        if (q) visit(q);
        if (q && q.layer!==p.layer) continue;
        if (!q) stats.blockedEdges++;
        trial(p,dx,dz,!q);
      }
      track(p,next);
    }
    stats.gridSites=queue.length;
    for (const part of parts) base(part);
    if (!stats.groundedParts) stats.unsupported.push('无可分割的静态平底部件，支撑未测');
    return {samples,terrain,stats};
  } finally {api.end();}
}
module.exports = {scan};
