'use strict';
const path = require('node:path');
const {scan} = require('./geometry.cjs');
const {classify,analyse} = require('./rules.cjs');

// Inject at the existing page observation seam, in an isolated browser context.
// No level bounds, landmark lookup, collision IDs or version-specific assertions.
function probe() {
  let original;
  const actor={radius:.5,body:2.45,stepHeight:.21};
  const standing={stance:0,crouch:0,prone:0,yaw:0};
  const unsupported=[];
  if (typeof sx==='undefined' || !sx?.player || !sx?.river ||
      typeof riverLane24!=='function' || typeof bodyBlockedSX!=='function' ||
      typeof floorAtSX!=='function' || typeof moveSX!=='function' ||
      typeof band24!=='function' || typeof inDeck24!=='function' || typeof riverWet24!=='function' ||
      typeof world==='undefined' || !world?.traverseVisible || typeof T==='undefined' || !T.Vector3) {
    window.gcSpatial={unavailable:'缺少分层移动或三角面接口，本页空间检测未测'};
    return;
  }
  const canReplay=typeof sxRender==='function' && typeof sxKeys!=='undefined' && typeof sxPage!=='undefined';
  if (!canReplay) unsupported.push('缺少渲染或键态接口，键盘复核未测');
  let surface=typeof terrainMeshSX!=='undefined' && terrainMeshSX?.b?.getY ? terrainMeshSX : null;
  // A regular indexed ground plane can be read even without an adapter cache.
  if (!surface && typeof scene!=='undefined') scene?.traverseVisible?.(o=>{
    const g=o.geometry, a=g?.attributes?.position;
    if (!o.isMesh || !a || g.type!=='PlaneGeometry' || !g.index || !o.matrixWorld?.equals(new T.Matrix4())) return;
    const n=g.parameters.widthSegments,m=g.parameters.heightSegments;
    if (n<8 || m<8 || n*m<=(surface?.n*surface?.m||0) || (n+1)*(m+1)!==a.count) return;
    const x=a.getX(0),z=a.getZ(0),ix=n/(a.getX(n)-x),iz=m/(a.getZ(m*(n+1))-z);
    if (!Number.isFinite(ix+iz) || Math.abs(a.getX(n+1)-x)>.001 || Math.abs(a.getZ(n)-z)>.001 ||
        g.index.getX(1)!==n+1 || g.index.getX(2)!==1) return;
    surface={n,m,x,z,ix,iz,b:a};
  });
  if (!surface) unsupported.push('地面三角网缺失，地表和静态支撑未测，通行坡度仅用物理高度');
  const roots=[world];
  if (typeof m6Surface!=='undefined' && m6Surface) roots.push(m6Surface);
  if (typeof breakMeshes24!=='undefined' && Array.isArray(breakMeshes24)) roots.push(...breakMeshes24);
  if (typeof truckSX!=='undefined') roots.push(truckSX);
  if (typeof doorSX!=='undefined') roots.push(doorSX);
  if (typeof dutyPropsSX!=='undefined') roots.push(dutyPropsSX);
  window.gcSpatial={
    actor,unsupported,canReplay,
    begin() {
      if (original || typeof sxPage!=='undefined' && sxPage) throw Error('需要已启动的游戏场景');
      const tmp=structuredClone(sx);
      original=sx; sx=tmp;
    },
    end() {if (original) {sx=original; original=null;}},
    start:()=>({x:sx.player.x,z:sx.player.z,layer:sx.player.layer}),
    onDeck:l=>inDeck24(l),
    floor:p=>floorAtSX(p),
    water:(x,z)=>band24(z),
    wet:p=>riverWet24(p),
    legal(x,z,previous) {
      const layer=riverLane24(x,z,previous,sx.river);
      if (!layer || bodyBlockedSX(standing,x,z,0,0,0,layer)) return null;
      return {x,z,layer};
    },
    travel(from,dx,dz,intent) {
      const p={...sx.player,...standing,...from,yaw:Math.atan2(dx,dz)};
      const steps=Math.ceil(intent/.096);
      const w=sx.river;
      w.edge=''; w.edgeUntil=0;
      let restricted=false;
      for (let i=0;i<steps;i++) {
        const x=p.x+dx*intent/steps,z=p.z+dz*intent/steps;
        const layer=riverLane24(x,z,p.layer,w);
        if (layer && layer!==p.layer) return null;
        if (!layer && (band24(z) || inDeck24(p.layer))) restricted=true;
        const beforeX=p.x,beforeZ=p.z;
        moveSX(p,dx*intent/steps,dz*intent/steps);
        if (p.x===beforeX && p.z===beforeZ) break;
      }
      return {progress:(p.x-from.x)*dx+(p.z-from.z)*dz,restricted,feedback:w.edge};
    },
    ground(x,z) {
      // Barycentric interpolation of the *rendered* two triangles per cell.
      // Never clamp to the terrain function used by the physics code.
      if (!surface) return null;
      const g=surface, u=(x-g.x)*g.ix, v=(z-g.z)*g.iz;
      const i=Math.floor(u), j=Math.floor(v);
      if (i<0 || j<0 || i>=g.n || j>=g.m) return null;
      const stride=g.n+1, a=u-i, c=v-j, q=j*stride+i;
      const h=n=>g.b.getY(q+n);
      return a+c<=1 ? (1-a-c)*h(0)+a*h(1)+c*h(stride)
        : (a+c-1)*h(stride+1)+(1-a)*h(stride)+(1-c)*h(1);
    },
    geometry(add) {
      for (const root of new Set(roots)) {
        if (!root?.visible || !root.traverseVisible) continue;
        root.updateWorldMatrix(true,true);
        root.traverseVisible(mesh=>{
          if (!mesh.isMesh || mesh.userData.ink || mesh.material.side===T.BackSide ||
              mesh.material.visible===false || mesh.material.transparent && mesh.material.opacity<.45) return;
          const g=mesh.geometry, p=g.attributes.position, idx=g.index;
          const parts=mesh.userData.parts353;
          const spans=parts || [{start:0,count:idx?.count??p.count}];
          const v=new T.Vector3();
          for (const span of spans) {
            if (span.leaves) continue;
            const points=[];
            for (let i=span.start;i<span.start+span.count;i++) {
              v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld);
              points.push([v.x,v.y,v.z]);
            }
            add({points,baseCandidate:!!parts});
          }
        });
      }
    },
    place({from,direction:[dx,dz]}) {
      if (sxPage || original) throw Error('场景尚未就绪');
      if (!this.legal(from.x,from.z,from.layer)) throw Error('重放起点失效');
      const view=Math.atan2(dx,dz);
      Object.assign(sx.player,standing,from,{view,yaw:view,pitch:.15,move:0,run:0,forward:0,strafe:0});
      sx.river.edge=''; sx.river.edgeUntil=0;
      sxRender(0);
    },
    read() {
      const {x,z,layer,view}=sx.player;
      return {tick:sx.tick,x,z,layer,view,hint:document.querySelector('#sxCmd')?.innerText??'',
        held:sxKeys.has('KeyW'),panel:sxPage};
    }
  };
}

async function collect(page,outDir) {
  return page.evaluate(scan);
}

async function replay(page,data,outDir) {
  if (data.stats.canReplay===false) return [];
  const ids=new Set(analyse(data).map(r=>r.id));
  const candidates=data.samples.filter(s=>s.kind==='route' && ids.has(s.id));
  const rank=s=>classify(s).rule==='route.invisible'
    ? (s.feedback?10:5)+Math.min(s.visible??s.intent,s.intent)-s.progress
    : s.progress-s.core;
  candidates.sort((a,b)=>rank(b)-rank(a));
  const chosen=[];
  for (const c of candidates) {
    const rule=classify(c).rule;
    if (chosen.some(d=>classify(d).rule===rule && !!c.feedback===!!d.feedback)) continue;
    chosen.push(c);
    if (chosen.length===3) break;
  }
  const out=[];
  for (const s of chosen) {
    const prefix='spatial-'+(out.length+1);
    const before=prefix+'-start.jpg',during=prefix+'-middle.jpg',after=prefix+'-stop.jpg';
    await page.evaluate(record=>window.gcSpatial.place(record),s);
    await page.clock.runFor(112);
    const read=()=>page.evaluate(()=>window.gcSpatial.read());
    const shot=file=>page.screenshot({path:path.join(outDir,file),type:'jpeg',quality:87});
    const start=await read();
    await shot(before);
    await page.keyboard.down('w');
    let middle,last;
    const duration=1000;
    const midpoint=classify(s).rule==='route.penetration'?Math.min(900,Math.ceil((s.core+.24)*1000/2.88)):620;
    try {
      await page.clock.runFor(midpoint);middle=await read();await shot(during);
      await page.clock.runFor(duration-midpoint);last=await read();await shot(after);
    }
    finally {await page.keyboard.up('w');}
    const [dx,dz]=s.direction;
    const progress=(last.x-start.x)*dx+(last.z-start.z)*dz;
    const valid=middle.held && last.held && last.tick-start.tick>=25 && !last.panel && last.layer===start.layer;
    const observed=valid?classify({...s,progress}):null;
    const matches=classify(s).rule==='route.penetration'
      ? s.crossSections.filter(t=>t!==null && t<progress).length>=2
      : Math.hypot(last.x-middle.x,last.z-middle.z)<.12 && Math.abs(s.progress-progress)<.16;
    out.push({id:s.id,rule:classify(s).rule,before,during,after,start,middle,last,input:'KeyW',duration,midpoint,
      progress,valid,reproduced:valid && matches && observed.rule===classify(s).rule,observed});
  }
  return out;
}

module.exports = {probe,collect,analyse,classify,replay};
