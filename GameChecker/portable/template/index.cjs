'use strict';
const path = require('node:path');

// 复制到 GameChecker/adapters/stars/index.cjs，同级项目根的 game/index.html 放示例单页。
// 换游戏时先改入口、视口和按键。每步先发送输入，推进时钟后再采样。
function scene(root, dropEnter) {
  return {
    file: path.join(root, 'game', 'index.html'),
    group: 'stars', title: '收集两颗星光',
    version: dropEnter ? 'drop-enter' : 'normal',
    kind: dropEnter ? 'history' : 'current',
    fixture: {dropEnter}, seed: null,
    fps: 4, steps: 5, viewport: {width: 640, height: 360},
    inputs: [
      {step: 2, action: 'down', code: 'Space'}, {step: 3, action: 'up', code: 'Space'},
      {step: 4, action: 'down', code: 'Enter'}, {step: 5, action: 'up', code: 'Enter'}
    ],
    label: step => ['初始', '按住空格', '松开空格', '按下回车', '松开回车'][step - 1],
    notes: dropEnter ? '人工故障对照，仅取消回车的默认操作。' : '空格和回车应各触发一次按钮。',

    // 只在对照页内注入故障，保留真实按键事件。先登记有序失败 ID，两组共用判据。
    expected: dropEnter ? ['enter'] : [],
    async setup(page) {
      await page.locator('#collect').focus();
      if (dropEnter) await page.evaluate(() => {
        document.addEventListener('keydown', event => {
          if (event.code === 'Enter') event.preventDefault();
        }, true);
      });
    },

    // 替换可见元素和本游戏的存储键。只返回可复放的 JSON 值。
    sample: page => page.evaluate(() => {
      const score = document.querySelector('#score');
      return {
        visible: score.checkVisibility({opacityProperty: true, visibilityProperty: true}),
        score: score.innerText.trim(),
        saved: localStorage.getItem('stars.score')
      };
    }),

    // 按操作指定期望，记录首个不符的步骤及实测值，便于在报告中定位。
    assess(samples) {
      function check(id, frames, score, saved, message) {
        const bad = frames.find(({state: s}) => !s.visible || s.score !== score || s.saved !== saved);
        const {step, state} = bad || frames[0];
        return {id, ok: !bad, step, message, detail: {expected: {score, saved}, actual: state}};
      }
      return [
        check('fresh', samples.slice(0, 2), '0', null, '空格松开前应为零分且无存档'),
        check('space', samples.slice(2, 3), '1', '1', '空格松开后应显示并保存 1 分'),
        check('enter', samples.slice(3), '2', '2', '回车应使显示值与存档同时变为 2 分')
      ];
    }
  };
}

module.exports = {
  name: '收集星光 · 接入示例',
  caption: '历史栏展示人工注入的回车故障。每组在独立的浏览器上下文执行。',
  scenes: root => [scene(root, false), scene(root, true)]
};
