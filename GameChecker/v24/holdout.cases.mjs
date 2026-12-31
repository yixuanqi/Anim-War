// The examiner owns this file. No imports of either checker, game, or source project.
// External inputs are measurements from two unrelated 2D/2.5D games. Third
// dimension for the hill, cameras, targets, and adversarial edits are ours.
import assert from 'node:assert/strict';

export const sources = {
  hillside: {
    project: 'microclimate-valley-trae-app',
    files: [{
      path: 'ui/src/valleySim.js', lineRanges: [[159,212]],
      sha256: 'c48c918c1d475337518dbf008e8ee3096bf1ad16438640a6f7fbe83d918bb9d8'
    }],
    // Screen-down height at x = 1920 + 55*i. Calculated from the segment's
    // rise and undulation parameters, rounded to 1/10,000 of a source pixel.
    x0: 1920, step: 55, y: [
      640, 640.7919, 638.5435, 633.0339, 623.9478, 611.5154,
      596.5547, 580.3314, 564.3033, 549.8156, 537.8164, 528.6572,
      522.0208, 516.9952, 512.2753, 506.4506, 498.3148
    ]
  },
  arch: {
    project: 'ink-lab',
    files: [{
      path: 'src/terrain/continentSpec.js', lineRanges: [[8,8],[378,389]],
      sha256: '0e4cdf7761195eb2250f19600d5dfc55782bfb7ee97178df38ca0bf66d8573ad'
    }, {
      path: 'src/terrain/heightfieldMath.js', lineRanges: [[766,779]],
      sha256: 'd7acf8d6fe7bd71412ffa335c7a3c70b08f301235399cee2f12ec6c5a169f068'
    }],
    // Arch chord endpoints, elevation in layers, half-width, sinusoidal lift.
    a: [12180, 14050, .14], b: [12460, 14820, .14],
    halfWidth: 62, rise: .18, layerPixels: 152
  }
};

const add = (a,b) => a.map((v,i) => v+b[i]);
const sub = (a,b) => a.map((v,i) => v-b[i]);
const mul = (a,s) => a.map(v => v*s);
const dot = (a,b) => a.reduce((r,v,i) => r+v*b[i],0);
const unit = a => mul(a,1/Math.hypot(...a));
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const yaw = theta => {
  const s = Math.sin(theta), c = Math.cos(theta);
  return ([x,y,z]) => [c*x+s*z, y, c*z-s*x];
};

// Triangulate an (nx+1) by (nz+1) lattice with alternating diagonals.
function patch(nx,nz,at) {
  const points = [], indices = [];
  for (let j=0; j<=nz; ++j) for (let i=0; i<=nx; ++i) {
    const k = points.push(at(i/nx,j/nz))-1;
    if (!i || !j) continue;
    const a = k-nx-2, b = a+1, c = k-1;
    if ((i+j)%2) indices.push(a,c,k, k,b,a);
    else indices.push(a,c,b, b,c,k);
  }
  return {points,indices};
}

function terrain(name,density) {
  const src = sources[name];
  let at;
  if (name==='arch') {
    const [dx,dy,dz] = sub(src.b,src.a), span = Math.hypot(dx,dy);
    const align = yaw(-Math.atan2(dy,dx));
    at = (u,v) => align([u-.5, ((u-.5)*dz+src.rise*(Math.sin(Math.PI*u)-1)) *
      src.layerPixels/span, (2*v-1)*src.halfWidth/span]);
  } else {
    const n = src.y.length-1;
    at = (u,v) => {
      const i = Math.min(Math.floor(n*u),n-1);
      const y = src.y[i]+(n*u-i)*(src.y[i+1]-src.y[i]);
      return [u-.5,(src.y[n/2]-y)/(n*src.step),.20*(v-.5)];
    };
  }
  const {points,indices} = patch(16*density,2*density,at);
  const mesh = [];
  for (let k=0; k<indices.length; k+=3) mesh.push(indices.slice(k,k+3).map(i => points[i]));
  return mesh;
}

// Oracle: segment/triangle intersections in world space from the known
// optical centre. Never use the projection or a screen raster to assign truth.
function inFront(eye,dir,[a,b,c]) {
  const e = sub(b,a), f = sub(c,a), p = cross(dir,f), det = dot(e,p);
  if (Math.abs(det)<1e-12*Math.hypot(...e)*Math.hypot(...p)) return false;
  const t = sub(eye,a), u = dot(t,p)/det;
  if (u < -1e-9 || u > 1+1e-9) return false;
  const q = cross(t,e), v = dot(dir,q)/det;
  if (v < -1e-9 || u+v > 1+1e-9) return false;
  const d = dot(f,q)/det;
  return d>0 && d<1;
}

function truth(id,eye,{target,occluders,matrix},blocked) {
  let hits = 0, rays = 0;
  for (const [a,b,c] of target) {
    for (const point of [a,b,c]) {
      const clip = [0,1,2,3].map(i => dot([...point,1], [matrix[i],matrix[i+4],matrix[i+8],matrix[i+12]]));
      assert(clip.slice(0,3).every(v => Math.abs(v)<clip[3]), id+' target outside frustum');
    }
    for (let i=0; i<=10; ++i) for (let j=0; j<=10-i; ++j) {
      const point = add(a,add(mul(sub(b,a),i/10),mul(sub(c,a),j/10)));
      const dir = sub(point,eye);
      if (occluders.some(tri => inFront(eye,dir,tri))) ++hits;
      ++rays;
    }
  }
  assert.equal(hits, blocked ? rays : 0, id+' ambiguous construction');
  return {hits,rays};
}

function* visibilityCases() {
  const views = [
    [.17, .81, -.36, .57, 1024, 768],
    [1.4, -1.55, .27, .92, 1536, 864],
    [83, 2.85, -.61, .79, 720, 960]
  ];
  for (const [k,[scale,angle,side,lift,width,height]] of views.entries()) {
    const rotate = yaw(angle), focus = [33-6*k,4*k-1,-17*k];
    const place = p => add(focus,mul(rotate(p),scale));
    const eye = place([side,lift,1.16]);
    const back = unit(sub(eye,focus)), right = unit(cross([0,1,0],back)), up = cross(back,right);
    const near = .03*scale, far = 20*scale, f = 1/Math.tan(.41+.03*k);
    const row = (axis,s,t=0) => [...mul(axis,s), t-dot(axis,eye)*s];
    const rows = [
      row(right,f*height/width), row(up,f),
      row(back,(near+far)/(near-far),2*near*far/(near-far)), row(back,-1)
    ];
    const matrix = [0,1,2,3].flatMap(i => rows.map(r => r[i]));
    // Relative range 1 is the profile midpoint. Hold the target footprint
    // constant while crossing the deck. The second triangle tapers at the tip.
    const at = (u,v,d) => add(eye,mul(add(sub(focus,eye),mul(add(mul(right,u),mul(up,v)),scale)),d));
    const marker = d => {
      const a = at(-.024,-.013,d), b = at(.019,-.011,d);
      const c = at(.026,.009,d), e = at(-.016,.016,d);
      return [[a,b,c],[a,c,e]];
    };
    function sample(source,variant,d,occluders,blocked) {
      const id = [source,k,variant].join('-');
      const input = {target:marker(d),occluders,matrix:[...matrix],width,height};
      return {group:'visibility',id,source,expected:blocked?'risk':'pass',input,
        oracle:truth(id,eye,input,blocked)};
    }
    for (const name of ['hillside','arch']) for (const density of [1,3]) {
      const mesh = terrain(name,density).map(tri => tri.map(place));
      yield sample(name,'behind'+density,1.42,mesh,true);
      yield sample(name,'before'+density,.69,mesh,false);
    }
    function panel(l,r,a,b) {
      const p = at(l,-.26,a), q = at(r,-.26,b), t = at(l,.26,a), u = at(r,.26,b);
      return [[p,q,t],[t,q,u]];
    }
    // Both slanted panels straddle target range; mean depth is misleading.
    // The slit also has a rear surface with exactly overlapping projection.
    const rear = panel(-.4,.4,.66,4.2);
    const gap = [...panel(-.36,-.033,.37,.59),...panel(.037,.36,.63,.49),...rear];
    yield sample('synthetic','slope-far',1,rear,false);
    yield sample('synthetic','slope-near',1,panel(-.4,.4,.35,4.2),true);
    yield sample('synthetic','open',1,gap,false);
    yield sample('synthetic','closed',1,[...gap,...panel(-.04,.04,.74,.79)],true);
  }
}

// Radial triangulation: thin scalloped cover with deeper folds at the hem.
// No rectangular corners or duplicated seam.
function roundCover(rings,sectors) {
  const points = [[0,.57,0]], indices = [];
  for (let i=1; i<=rings; ++i) {
    const r = i/rings, start = points.length;
    for (let j=0; j<sectors; ++j) {
      const angle = j*2*Math.PI/sectors;
      const span = r*(1+.048*r*Math.cos(7*angle));
      const y = .57*(1-r**1.6) + .081*r*r*Math.sin(7*angle+.49*r);
      points.push([span*Math.cos(angle),y,.93*span*Math.sin(angle)]);
      const a = start+j, b = start+(j+1)%sectors;
      if (i===1) indices.push(0,b,a);
      else indices.push(a-sectors,b,a, a-sectors,b-sectors,b);
    }
  }
  return {points,indices};
}

function cloth(kind,n,m) {
  if (kind==='round') return roundCover(n,2*m);
  const mesh = patch(n,m,(s,t) => {
    const x = 2*s-1, z = 2*t-1;
    const radius = (x-.08)**2 + (z+.06)**2;
    const rolls = .045*Math.sin(12*x+3*z)*Math.sin(4*z)+.024*Math.cos(15*z-2*x);
    // Thin covers draped on either a rounded support or a long bolster.
    const mound = .61*Math.exp(-2.3*radius) + rolls;
    let y;
    switch (kind) {
      case 'mound': y = mound; break;
      case 'long': y = .56*Math.exp(-3*x*x-1.22*z*z)+rolls+.04*z; break;
      case 'inverted': y = -mound; break;
      case 'board': y = .07*x-.12*z; break;
      case 'solid': y = .24; break;
    }
    return [.82*x,y,1.14*z];
  });
  if (kind==='solid') {
    // Closed box with a bottom and all four walls. Reuse boundary vertices.
    const {points,indices} = mesh, count = points.length;
    points.push(...points.map(([x,y,z]) => [x,-y,z]));
    indices.push(...indices.map(i => i+count).reverse());
    const wall = (a,b) => indices.push(b,a,a+count,b,a+count,b+count);
    for (let i=0; i<n; ++i) {
      wall(i+1,i);
      wall(count-n-1+i,count-n+i);
    }
    for (let i=0; i<m; ++i) {
      const j = (n+1)*i;
      wall(j,j+n+1);
      wall(j+2*n+1,j+n);
    }
  }
  return mesh;
}

function* fabricCases() {
  const transforms = [[.08,-.49],[1,1.12],[38,2.56]];
  for (const [k,[scale,angle]] of transforms.entries()) {
    const rotate = yaw(angle);
    for (const [n,m] of [[8,10],[15,21],[32,34]]) {
      for (const kind of ['mound','long','round','inverted','board','solid']) {
        const {points,indices} = cloth(kind,n,m);
        const input = {intent:'draped',indices,
          points:points.map(p => add(mul(rotate(p),scale),[8*k-15,-4*k,6]))};
        yield {group:'fabric',source:'synthetic',id:[kind,k,n,m].join('-'),
          expected:['mound','long','round'].includes(kind)?'pass':'risk',input,
          oracle:{kind,scale,angle,n,m}};
      }
    }
  }
}

export function* cases() {
  yield* visibilityCases();
  yield* fabricCases();
}
