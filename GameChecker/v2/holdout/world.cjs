'use strict';

// A survey crew in three original environments. Distances are in the local
// tangent plane (x forward, z across). y is measured against each terrain.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sha = x => createHash('sha256').update(x).digest('hex');
const round = v => {
  assert(Number.isFinite(v));
  const scaled = Math.round(1e6 * v);
  return scaled === 0 ? 0 : scaled / 1e6;
};

function stream(seed) {
  let i = 0;
  const unit = () => parseInt(sha(seed + '/' + i++).slice(0, 12), 16) / 2 ** 48;
  const range = (a, b) => a + unit() * (b - a);
  function shuffle(a) {
    const out = [...a];
    for (let n = out.length - 1; n; --n) {
      const k = Math.floor(unit() * (n + 1));
      [out[n], out[k]] = [out[k], out[n]];
    }
    return out;
  }
  return {range, shuffle, pick: a => a[Math.floor(unit() * a.length)]};
}

const worlds = [
  {family: '环轨检修段', g: 6.9, rails: 2.3, pads: 8, exit: [1.3, 2.1],
    surface: (x, z) => .006 * x * x + .018 * Math.sin(2 * z)},
  {family: '晶矿露台', g: 10.1, rails: null, pads: 6, exit: [.4, 3.5],
    surface: (x, z) => .095 * Math.sin(1.9 * x + z) + .081 * Math.cos(2.2 * z - x)},
  {family: '潮汐泵站', g: 9.5, rails: 3.6, pads: 10, exit: [1.75, 1.45],
    surface: (x, z) => .06 * Math.sin(3 * x) * Math.cos(1.5 * z)}
];

function terrain(world, rng) {
  const gradient = rng.range(-.205, .225);
  const dx = rng.range(-4, 2), dz = rng.range(-4, 4);
  return (x, z) => gradient * x + world.surface(x + dx, z + dz);
}

// A ray or a body swept along +x. Slabs have finite thickness and rounded
// configuration-space corners for a cylindrical body. Height bands are
// measured above the local surface. No clipping at the observation horizon.
function firstContact(slabs, radius, height) {
  let first = Infinity;
  for (const s of slabs) {
    if (s.lower >= height || s.upper <= 0) continue;
    const side = Math.max(s.z0, -s.z1, 0);
    if (side > radius) continue;
    const reach = Math.sqrt(radius * radius - side * side);
    if (s.x1 + reach >= 0) first = Math.min(first, s.x0 - reach);
  }
  return first;
}

const routeCases = [
  ['闸梁', '通过抬起的横梁下方', '横梁抬起后物理世界仍有关闭时的挡板'],
  ['隔板', '面对实体隔板停住', '擦除隔板的碰撞层后人体穿过整块板'],
  ['狭缝', '孔宽小于体径，身体被边框挡住', '碰撞只沿中心射线检测，身体穿过过窄的框'],
  ['导轨', '两导轨之间净空足够，正常通过', '碰撞代理沿用了运输架宽度，步行仍受阻'],
  ['闭锁', '投影禁行带可见并生效', '停电后禁行投影和告示消失，空路仍被拦截'],
  ['墙基', '挡墙露出地面的部分可以阻挡身体', '把墙基误作穿行面，身体穿入整块可见挡墙']
];

function route(world, rng, type, fault) {
  const ground = terrain(world, rng);
  const height = rng.range(1.45, 2.05), radius = rng.range(.21, .43);
  const speed = rng.range(1.35, 4.8), dt = 1 / rng.pick([24, 35, 50, 60]);
  const count = Math.ceil(rng.range(4.1, 9.6) / (speed * dt));
  const intent = count * speed * dt, x = intent * rng.range(.28, .67);
  const width = 2 * radius * (type === 2 ? rng.range(.48, .97) : rng.range(1.04, 1.92));
  const depth = rng.range(.09, .46);
  const slab = {x0: x, x1: x + depth, z0: -3, z1: 3, lower: 0, upper: height * rng.range(.68, 1.75)};
  let mesh = [slab], restricted = false;
  if (type === 0) mesh = [{...slab, lower: height + .18, upper: height + .42}];
  if ([2, 3].includes(type)) mesh = [{...slab, z1: -width / 2}, {...slab, z0: width / 2}];
  if (type === 4) {
    mesh = [];
    restricted = !fault;
  }
  if (type === 5) mesh = [{...slab, lower: -.72, upper: rng.range(.59, .93)}];
  let solid = type === 4 ? [slab] : mesh;
  let body = radius;
  if (fault) {
    if (type === 0) solid = [slab];
    if (type === 1) solid = [];
    if (type === 2) body = 0;
    if (type === 3) body = width / 2 + .11;
    if (type === 5) solid = solid.filter(s => s.lower >= 0);
  }
  const corridor = world.rails && world.rails + rng.range(0, .55);
  if (corridor) {
    const rail = {...slab, x0: 0, x1: intent};
    const walls = [{...rail, z1: -corridor / 2}, {...rail, z0: corridor / 2}];
    mesh = [...mesh, ...walls];
    solid = [...solid, ...walls];
  }
  const stop = firstContact(solid, body, height);
  const ray = firstContact(mesh, 0, height);
  const path = [];
  let progress = 0, slope = 0;
  for (let i = 1; i <= count; ++i) {
    progress = Math.min(progress + speed * dt, stop);
    const ahead = i * speed * dt;
    const dh = ground(ahead, 0) - ground(ahead - speed * dt, 0);
    slope = Math.max(slope, Math.atan(Math.abs(dh) / (speed * dt)));
    path.push([round(i * dt), round(progress), round(ground(progress, 0))]);
  }
  // Witnesses from authored geometry, including the far face of the slab.
  const shouldCross = type === 0 || type === 3;
  const crossed = progress - radius > slab.x1;
  assert.equal(crossed, fault && type !== 4 ? !shouldCross : shouldCross);
  if (!crossed) assert(progress < x && progress > 0);
  return {
    data: {intent: round(intent), progress: round(progress), visible: Number.isFinite(ray) ? round(ray - radius) : null,
      radius: round(radius), restricted, clearance: [2, 3].includes(type) ? round(width) : corridor && round(corridor),
      slope: round(slope)},
    witness: {crossed, projectedRestriction: restricted, last: path.at(-1)},
    trace: {mesh, solid, body, height, speed, dt, path}
  };
}

const supportCases = [
  ['停靠', '重力落座后各脚压实', '高处创建的底座误入休眠，重力未生效'],
  ['伸缩脚', '伸缩脚跟随不平整地表调平', '一侧调平总线断开，重心投影在接触点包围范围之外'],
  ['旧基面', '升降台收回后落到下层地坪', '升降台已收回，仍对着不存在的上层解算接触'],
  ['吊运', '缆索承载吊件，允许底部离地', '解钩后旧约束未释放，物体仍停在半空'],
  ['侧撑', '支撑多边形包围重心，备用脚不承重', '一侧液压回缩，所有受力点退到重心同侧'],
  ['基座', '混凝土地面阻止基座继续下落', '地坪碰撞壳下移，刚性脚穿进地坪']
];

// A level instrument whose extensible feet have a separate ground datum
// below each pad. The surveyed projected centre of mass is at the origin.
function support(world, rng, type, fault) {
  const ground = terrain(world, rng);
  const height = rng.range(.61, 3.74), count = world.pads;
  const arm = height * rng.range(.17, .48);
  const phase = rng.range(-.19, .19);
  const pads = Array.from({length: count}, (_, i) => {
    const angle = i * 2 * Math.PI / count + phase;
    const x = arm * Math.cos(angle), z = arm * .72 * Math.sin(angle);
    return {x, z, angle, floor: ground(x, z), preload: rng.range(.0002, .0065), retract: rng.range(.052, .105) * height};
  });
  const datum = Math.max(...pads.map(p => p.floor)) + height * .13;
  const travel = rng.range(.17, .49) * height;
  const suspended = type === 3 && !fault;
  const locked = type === 3 || (type === 0 && fault);
  const deck = !fault ? 0 : type === 2 ? travel : type === 5 ? -travel * .74 : 0;
  const dt = 1 / 48, drop = [];
  let y = datum + travel + .04, vy = 0;
  for (let i = 0; i < 96; ++i) {
    if (!locked) {
      vy -= world.g * dt;
      y = Math.max(y + vy * dt, datum + deck);
      if (y === datum + deck) vy = 0;
    }
    drop.push(round(y));
  }
  const gaps = pads.map((p, i) => {
    const side = type === 1 ? p.x : -p.z;
    const retracted = (type === 4 && i === 0) || (fault && [1, 4].includes(type) && side > 0);
    const stroke = datum - p.floor + p.preload - (retracted ? p.retract : 0);
    return round(y - stroke - p.floor);
  });
  // A set of radial pads spans the origin iff it lies in no open half-plane.
  const load = pads.filter((p, i) => gaps[i] <= 0).map(p => p.angle);
  const arcs = load.map((v, i) => (load[i + 1] ?? load[0] + 2 * Math.PI) - v);
  const spans = load.length >= 3 && Math.max(...arcs) < Math.PI;
  const through = pads.every((p, i) => gaps[i] < -p.preload - 1e-6);
  assert.equal((suspended || spans) && !through, !fault);
  return {
    data: {height: round(height), gaps, suspended},
    witness: {loadPads: load.length, spans, through, cable: suspended},
    trace: {pads, datum, drop, deck, dt, g: world.g, locked}
  };
}

module.exports = {worlds, terrain, route, support, routeCases, supportCases, round, stream, sha};
