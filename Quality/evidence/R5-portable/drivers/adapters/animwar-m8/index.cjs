'use strict';
const path = require('node:path');
const {fileSha} = require('../../core/model.cjs');

const W = '9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const key = 'animwar.shuangxi.d24.tps.banks.chapter.D';
const press = (step,code,up=step) => [{step,action:'down',code},{step:up,action:'up',code}];
const inputs = [...press(2,'Enter'),...press(3,'KeyM'),...press(4,'KeyM'),...press(4,'KeyW',7),
  ...press(7,'KeyM'),...press(9,'Enter'),...press(10,'KeyM')];
const labels = ['空白新档','从断渠醒来','M · 记录起点','M · 返回并按 W','按住 W','按住 W',
  '松开 W，按 M 保存','刷新页面','Enter · 继续','M · 核对续档'];

function sample(page) {
  return page.evaluate(key => {
    const head = localStorage.getItem(key);
    const slots = [0,1].map(n => JSON.parse(localStorage.getItem(key+'.'+n)));
    const live = slots[head];
    return {
      screen:document.querySelector('#sxHud').hidden ? document.querySelector('#sxPage button')?.dataset.page : 'play',
      head, ticks:slots.map(s=>s?.tick??null), tick:live?.tick??null,
      x:live?.player.x??null, z:live?.player.z??null,
      sameRun:!!live?.run24 && slots.every(s=>!s || s.run24===live.run24),
      localKeys:Object.keys(localStorage).sort(), sessionCount:sessionStorage.length
    };
  },key);
}

function assess(samples) {
  const [menu,play,start,,,,save,reload,continued,end] = samples.map(s=>s.state);
  const foreign = samples.find(({state:s})=>s.sessionCount ||
    s.localKeys.some(k=>![key,key+'.0',key+'.1'].includes(k)));
  const distance = Math.hypot(save.x-start.x,save.z-start.z);
  const lost = samples.slice(7).find(({state:s})=>s.tick!==save.tick || s.x!==save.x || s.z!==save.z);
  return [
    {id:'isolated',step:foreign?.step??1,ok:!foreign && !menu.localKeys.length,
      message:'发现旧档或本章以外的存储键',detail:foreign?.state??menu},
    {id:'start',step:3,ok:menu.screen==='new' && play.screen==='play' && start.screen==='back' &&
      start.tick===0 && start.sameRun,message:'正常章新档未记录起点',detail:start},
    {id:'move',step:7,ok:save.screen==='back' && save.sameRun && save.ticks.includes(start.tick) &&
      save.tick>start.tick && distance>0.25,message:'按住 W 后未保存实际位移',detail:{distance,save}},
    {id:'resume',step:10,ok:reload.screen==='load' && continued.screen==='play' && end.screen==='back' &&
      end.sameRun && end.tick===Math.max(...reload.ticks.filter(Number.isInteger)),
      message:'未能继续刷新后仍可用的最新存档',detail:end},
    {id:'progress',step:lost?.step??10,ok:!lost,message:'刷新后最新进度丢失，保存步 '+save.tick+'，续档步 '+end.tick,
      detail:{before:save.tick,after:reload.ticks,resumed:end.tick}}
  ];
}

module.exports = {
  name:'归途 · D24R 正常章存档（W 为适配器兼容名）',
  caption:'同一单页、同一组键盘输入。历史栏为隔离浏览器中的存档丢失对照。',
  limitations:['仅检查正常章起步和刷新续档。存档丢失由测试注入，不能据此判定游戏存在缺陷。'],
  scenes(root) {
    const file = path.join(root,'game','index.html');
    if (fileSha(file)!==W) throw Error('请提供归途 W 原版正常章单页');
    return [false,true].map(loss=>({
      file, group:'chapter', title:'断渠移动与刷新续档', version:loss?'W-loss':'W',
      kind:loss?'history':'current', expected:loss?['progress']:[],
      viewport:{width:960,height:600}, fps:5, steps:labels.length, seed:null,
      fixture:{reload:8,removeLatest:loss}, inputs, label:i=>labels[i-1], sample, assess,
      notes:loss?'第 8 步刷新前移除最新存档槽，保留主键与旧槽。':'第 8 步原样刷新，继续后再次暂停核对位置。',
      async setup(page,{sha256}) {
        if (sha256!==W || page.url()!=='http://replay.invalid/index.html' ||
            await page.evaluate(()=>localStorage.length || sessionStorage.length)) throw Error('需要隔离空白的 W 正常章');
      },
      async advance(page,step) {
        if (step===8) {
          if (loss) await page.evaluate(key=>{
            const head = localStorage.getItem(key);
            if (!['0','1'].includes(head)) throw Error('未找到正常章存档');
            localStorage.removeItem(key+'.'+head);
          },key);
          await page.reload();
        }
        await page.clock.fastForward(200);
      }
    }));
  }
};
