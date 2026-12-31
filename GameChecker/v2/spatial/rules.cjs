'use strict';

// Pure metric rules. Coordinates, identity, map bounds and object labels never enter these tests.
function classify(s) {
  const ok = reason => ({flag:false, reason});
  const hit = (rule, reason) => ({flag:true, rule, reason});
  const unusable = reason => ({flag:false, invalid:true, reason});
  if (s?.kind === 'route') {
    const {intent,progress,visible,radius,restricted,clearance,slope} = s;
    if (![intent,progress,radius,slope].every(Number.isFinite) || intent <= 0 || radius <= 0 ||
        visible !== null && !Number.isFinite(visible) || clearance !== null && !Number.isFinite(clearance) ||
        typeof restricted !== 'boolean') return unusable('缺直行或几何观测');
    // The 'visible' origin is the leading body edge. A centre passing the surface
    // is stronger evidence than a shoulder grazing a bevel.
    if (visible !== null && progress > Math.max(0,visible) + Math.max(.21,radius*.85))
      return hit('route.penetration','前缘深入可见障碍，接近或越过身体中心');
    if (restricted) return ok('有可辨识的通行限制');
    if (Math.abs(slope) >= 38*Math.PI/180) return ok('陡坡可能限制通行');
    if (clearance !== null && clearance <= 2*radius+.08) return ok('可见间隙不足');
    const remaining = Math.min(intent,visible ?? intent)-progress;
    if (remaining > Math.max(.22,.6*radius)) return hit('route.invisible','仍有可见净空，直行却提前受阻');
    return ok('余量在步长和碰撞容差内');
  }
  if (s?.kind === 'support') {
    const {height,gaps,suspended} = s;
    if (!Number.isFinite(height) || height <= 0 || !Array.isArray(gaps) || !gaps.length ||
        !gaps.every(Number.isFinite) || typeof suspended !== 'boolean') return unusable('支点记录不足');
    if (suspended) return ok('设计允许离地');
    const tolerance = Math.min(.14,Math.max(.045,.04*height));
    if (gaps.every(g => g > tolerance)) return hit('support.floating','全部已测底部支点与支撑面分离');
    // Multiple shallow negative samples commonly describe an intentional footing.
    const deep = Math.max(.10,.32*height);
    if (gaps.filter(g => g < -deep).length >= Math.ceil(gaps.length/2) ||
        Math.min(...gaps) < -Math.max(.20,.65*height))
      return hit('support.buried','底部支点大幅埋入支撑面');
    return ok('存在支撑或仅局部轻微穿插');
  }
  return unusable('非空间样本');
}

function analyse(data) {
  const rows = [];
  const xyz = p => '(' + p.x + ', ' + p.z + ') ' + (p.layer || '');
  const groups = new Map();
  const score = s => s.kind==='support' ? Math.max(...s.gaps.map(Math.abs)) :
    s.core!=null && s.progress>s.core ? s.progress-s.core : Math.min(s.visible??s.intent,s.intent)-s.progress;
  for (const s of data.samples) {
    const c = classify(s);
    if (!c.flag) continue;
    let key = c.rule+'|'+s.id, offset=0;
    if (s.kind==='route') {
      if (s.overlap) continue;
      const [dx,dz]=s.direction;
      if (c.rule==='route.penetration') {
        // Require two torso heights in the same rendered primitive, not merely
        // the leading edge touching near the feet, shoulder or top of the head.
        if (s.core==null || s.progress-s.core<=.10 ||
            s.crossSections.filter(t=>t!==null && t<s.progress).length<2) continue;
        key=[c.rule,s.corePiece,s.from.layer].join('|');
        offset=s.from.x*dx+s.from.z*dz;
      } else {
        const plane=dx*s.from.x+dz*s.from.z+s.progress;
        key=[c.rule,s.from.layer,dx,dz,!!s.feedback,Math.round(plane*2)].join('|');
        offset=dx*s.from.z-dz*s.from.x;
      }
    } else if (s.coveredBy!=null || s.sideMount!=null) {
      // A single course of masonry or a side-supported part is not an isolated object.
      continue;
    }
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push({s,c,offset});
  }
  function summarize(batch) {
    const {s,c}=batch.reduce((a,b)=>score(a.s)>=score(b.s)?a:b);
    const members=batch.map(i=>i.s.id);
    const trace = s.kind === 'route'
      ? '方向 ('+s.direction.join(', ')+')，计划 '+s.intent+' m，实走 '+s.progress+' m，前缘至障碍 '+(s.visible === null?'未命中':s.visible+' m')+'，坡角 '+Math.round(Math.abs(s.slope)*180/Math.PI)+'°'
      : '高 '+s.height+' m，支点间隙 '+s.gaps.join(' / ')+' m';
    rows.push({rule:c.rule,location:xyz(s.from),detail:c.reason+'。'+trace+
      (members.length>1?'，合并 '+members.length+' 个样本':''),id:s.id,members});
  }
  for (const group of groups.values()) {
    group.sort((a,b)=>a.offset-b.offset);
    let batch=[];
    for (const entry of group) {
      if (batch.length && entry.c.rule==='route.invisible' && entry.offset-batch.at(-1).offset>2) {
        summarize(batch); batch=[];
      }
      batch.push(entry);
    }
    if (batch.length) summarize(batch);
  }
  for (const t of data.terrain || []) {
    if (Math.abs(t.delta) > .12)
      rows.push({rule:'terrain.surface',location:xyz(t),detail:'行走面与渲染三角面的有符号高差 '+t.delta+' m',id:t.id});
    if (t.angle > Math.PI/3 && t.run >= .5)
      rows.push({rule:'terrain.steep',location:xyz(t),detail:'可达坡段 '+t.run+' m，倾角 '+Math.round(t.angle*180/Math.PI)+'°',id:t.id});
  }
  return rows;
}
module.exports = {classify,analyse};
