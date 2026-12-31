'use strict';

const assert = require('node:assert/strict');
const {terrain, round} = require('./world.cjs');

const motionCases = [
  ['侧移', '躯干只跟随骨盆的小幅重心转移', '躯干错误继承左右落脚目标间的整段位移'],
  ['横滚', '身体配合换脚和坡面进行小幅侧倾', '腿关节的前后摆角误写入脊柱横滚通道'],
  ['悬足', '支撑相由脚底约束着地，跑步可腾空', '脚底补偿重复加上踝高，所有支撑相离地'],
  ['陷足', '双脚分别按各自接触位置贴地', '单侧靴底局部坐标轴翻转，落脚时插进地面'],
  ['抵肩', '瞄准时枪托随肩窝移动', '把枪托前端连接点当作托底抵肩，枪身整体前移'],
  ['脱肩', '抬脚换重心时仍保持瞄准约束', '换重心期间误换成低持姿态，瞄准约束中断']
];

const tau = 2 * Math.PI;
const smooth = q => q * q * (3 - 2 * q);
const distance = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));

function motion(world, rng, type, fault) {
  const ground = terrain(world, rng);
  const height = rng.range(1.49, 1.98);
  const mode = type >= 4 ? 'aim' : rng.pick(type < 2 ? ['walk', 'walk', 'run'] : ['walk', 'run', 'idle', 'aim']);
  const dt = 1 / rng.pick([24, 30, 45, 50]);
  const initial = rng.range(0, 1);
  // Period is a complete left-right cycle. Running has genuine flight phases.
  const [period, stance, stride, lift] = {
    idle: [2.7, 1, 0, 0], aim: [1.25, .66, .52, .051],
    walk: [1, .59, .81, .067], run: [.68, .36, 1.34, .135]
  }[mode];
  const cycle = period * rng.range(.89, 1.15) * Math.sqrt(9.8 / world.g);
  const length = height * stride * rng.range(.86, 1.08), speed = length / cycle;
  const n = Math.ceil((mode === 'idle' ? 1.1 : rng.range(2.6, 4.15)) * cycle / dt);
  const halfTrack = height * rng.range(.048, .072);
  const ankle = height * rng.range(.045, .084);
  const sway = height * rng.range(.009, .022), rollAmp = rng.range(.021, .065);
  const armed = mode === 'aim' || rng.pick([true, false]);
  const carry = height * rng.range(.09, .19), socket = height * rng.range(.071, .138);
  const compression = rng.range(.0006, .003);
  const frames = [], joints = [];
  let badBindings = 0, supportSamples = 0, active = 0;
  for (let i = 0; i < n; ++i) {
    const t = i * dt, x = speed * t;
    const phase = (initial + t / cycle) % 1;
    const wave = Math.cos((phase - stance / 2) * tau);
    const transfer = mode === 'idle' ? .09 * wave : wave;
    const bank = Math.atan((ground(x, halfTrack) - ground(x, -halfTrack)) / (2 * halfTrack));
    const hip = sway * transfer;
    // Sagittal hip rotation comes from a stride and an effective leg length.
    const swing = Math.atan2(length * .26 * Math.sin(tau * phase), height * .49);
    const tilt = rollAmp * transfer * (mode === 'run' ? .63 : 1) + .10 * bank;
    const roll = tilt + (fault && type === 1 ? swing : 0);
    const inherited = fault && type === 0 ? 2 * halfTrack * transfer : 0;
    const lateral = hip + inherited + .22 * height * Math.sin(roll);
    if (inherited !== 0 || roll !== tilt) ++badBindings;

    const soles = [-1, 1].map((side, index) => {
      const p = (phase + .5 * index) % 1;
      const planted = p < stance;
      const s = planted ? 0 : (p - stance) / (1 - stance);
      // Absolute x remains constant throughout a stance, then advances by one stride.
      const footX = x + length * (.5 * stance - p + smooth(s));
      const z = side * halfTrack;
      const surface = ground(footX, z);
      const toe = Math.sin(s * Math.PI) ** 2 * lift * height;
      const joint = surface + ankle + toe - compression * Math.cos(p * 2 * Math.PI);
      let offset = -ankle;
      if (fault && type === 2) offset = 0;
      if (fault && type === 3 && side > 0) offset = -2 * ankle;
      if (planted) {
        ++supportSamples;
        if (offset !== -ankle) ++badBindings;
      }
      return {footX, z, surface, joint, planted, sole: joint + offset};
    });

    const shoulder = [x, ground(x, 0) + height * (.813 + .008 * Math.cos(tau * 2 * phase)), lateral + .094 * height];
    let stock = null, butt = null;
    if (armed) {
      const unloading = mode !== 'aim' || (fault && type === 5 && wave > .4);
      const gap = unloading ? carry : .005 + .003 * transfer;
      const wrongSocket = fault && type === 4 ? socket : 0;
      butt = [x + gap + wrongSocket, shoulder[1] - (unloading ? .55 * carry : .002), shoulder[2]];
      stock = round(distance(shoulder, butt));
      if (mode === 'aim') {
        ++active;
        if (unloading || wrongSocket) ++badBindings;
      }
    }
    frames.push({lateral: round(lateral), roll: round(roll), feet: soles.map(p => round(p.sole - p.surface)), stock});
    joints.push({t, x, phase, hip, inherited, swing, tilt, soles, shoulder, butt});
  }
  assert(supportSamples > 0);
  assert.equal(badBindings > 0, fault);
  return {
    data: {height: round(height), speed: round(speed), mode, dt: round(dt), frames},
    witness: {badBindings, supportSamples, aimedSamples: active},
    trace: {joints, ankle, halfTrack, cycle, stance, length, dt}
  };
}

module.exports = {motionCases, motion};
