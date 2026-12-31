'use strict';

const assert = require('node:assert/strict');
const {round, terrain} = require('./world.cjs');

const encounterCases = [
  ['分派', '非战斗岗发现威胁后撤离或就地隐蔽', '无武器的非战斗岗收到突击命令，主动冲向敌人'],
  ['救护', '前方确实有待救队员，救援者可接近威胁', '担架已撤走，错误缓存使救护员向空位置冒进'],
  ['视线', '目标在视线内，携行武器按冷却射击', '实墙阻挡所有视线且无先验消息，射击仍锁定目标'],
  ['换械', '近战队员向可见敌人接近，没有射弹', '切换近战装备后仍保留旧射击回调，凭空产生射弹'],
  ['撤离', '从侧口绕到敌人反方向，初始距离允许缩短', '逃生方向坐标反号，终点落到了威胁身边'],
  ['感知', '无消息且有遮挡，在岗位继续工作或等待', '未发现敌情的无武器人员读取隐藏敌人的位置，离岗追索']
];

// No auditory or radio input, no target memory, no suppressive fire. The
// partition is opaque through the full height of the local room.
function encounter(world, rng, type, fault) {
  const floor = terrain(world, rng);
  const d = rng.range(7.8, 13.4), sign = rng.pick([1, -1]), speed = rng.range(2.05, 3.82);
  const dt = 1 / rng.pick([12, 16, 20, 30]), n = Math.ceil(rng.range(3.8, 5.8) / dt);
  const cooldown = rng.range(.36, .91);
  const job = [rng.pick(['support', 'civilian']), 'support', 'combat', 'combat',
    'civilian', rng.pick(['support', 'civilian'])][type];
  const weapon = ['none', 'none', 'ranged', 'melee', 'none', 'none'][type];
  const speedFactor = type === 5 ? .69 : 1;
  const screen = type === 5 || (type === 2 && fault) ? {x: .18 * d, z0: -3, z1: 3} : null;
  const casualty = type === 1 && !fault;
  const ally = [d * rng.range(.24, .55), sign * rng.range(.45, 1.2)];
  const action = [
    fault ? 'attack' : rng.pick(['flee', 'hold']), 'rescue', 'attack', 'attack', 'flee',
    fault ? 'search' : rng.pick(['work', 'hold'])
  ][type];
  let waypoints = [];
  if (action === 'attack' && weapon !== 'ranged') waypoints = [[.85, 0]];
  if (action === 'search') waypoints = [[screen.x + .7, 0]];
  if (action === 'rescue') waypoints = [ally];
  if (action === 'flee') {
    const [bend, offset] = world.exit;
    const exit = [d + rng.range(4.6, 8.2), sign * offset];
    waypoints = type !== 4 ? [exit] : fault ? [[.65, 0]] : [[d - bend, sign * offset], exit];
  }
  if (action === 'work') waypoints = [[d, sign * 1.2], [d, 0]];
  let x = d, z = 0, segment = 0, velocity = 0, nextShot = .29;
  let confirmed = false;
  const trajectory = [], distances = [], rounds = [];
  for (let i = 0; i < n; ++i) {
    const t = dt * i;
    const intercept = screen && z * screen.x / x;
    const sight = !screen || x < screen.x || intercept < screen.z0 || intercept > screen.z1;
    confirmed ||= sight;
    const trigger = action === 'attack' && (weapon === 'ranged' || (type === 3 && fault));
    if (trigger && t >= nextShot && (confirmed || (type === 2 && fault))) {
      rounds.push({step: i, x, z, sight});
      nextShot = t + cooldown;
    }
    distances.push(round(Math.hypot(x, z)));
    trajectory.push({x, y: floor(x, z), z, t, sight, segment});
    if (segment >= waypoints.length) continue;
    const [gx, gz] = waypoints[segment];
    const distance = Math.hypot(gx - x, gz - z);
    velocity = Math.min(speed * speedFactor, velocity + dt * world.g * .65);
    const step = Math.min(distance, velocity * dt);
    x += step * (gx - x) / distance;
    z += step * (gz - z) / distance;
    if (step === distance) ++segment;
    if (screen) assert(x > screen.x);
  }
  const witness = {
    acquired: trajectory.filter(p => p.sight).length,
    rounds: rounds.length, casualty, endpoint: distances.at(-1)
  };
  // Mechanism-specific certificates from the simulated event log.
  const violated = [
    action === 'attack' && weapon === 'none' && distances.at(-1) < d,
    !casualty && action === 'rescue',
    !confirmed && rounds.some(s => !s.sight),
    weapon !== 'ranged' && rounds.length > 0,
    action === 'flee' && distances.at(-1) < d,
    !confirmed && action === 'search' && distances.at(-1) < d
  ][type];
  assert.equal(violated, fault);
  return {
    data: {job, action, weapon, shots: rounds.length, confirmed, distances, dt: round(dt), escort: casualty},
    witness, trace: {waypoints, trajectory, screen, rounds, casualty: casualty ? ally : null, dt, speed}
  };
}

module.exports = {encounterCases, encounter};
