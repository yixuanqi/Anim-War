'use strict';
const path = require('node:path');
// A second, black-box adapter. Only DOM text and ordinary input are used.
// The page does not expose any checker-specific globals.
module.exports = {
  name:'轨道试验 · Canvas 2D',
  limitations:['用于验证接入契约的独立小场景。未验证第二款完整游戏。'],
  scenes:() => [{
    file:path.join(__dirname,'scene.html'),group:'track',title:'行驶与停车',version:'canvas',kind:'current',
    fps:20,steps:18,viewport:{width:640,height:360},fixture:{},seed:null,
    notes:'浏览器时钟每步推进 50 毫秒，直接读取可见状态文字。',
    inputs:[{step:2,action:'down',code:'ArrowRight'}, {step:6,action:'up',code:'ArrowRight'},
      {step:8,action:'move',x:112,y:182},{step:9,action:'down',button:'left'},{step:9,action:'up',button:'left'}],
    setup:page => page.locator('#status').waitFor({state:'attached'}),
    sample:page => page.evaluate(() => {
      const text = document.querySelector('#status').textContent;
      return {里程:Number(text.match(/\d+/)[0]),车灯:text.includes('亮'),行进:text.includes('行进中')};
    }),
    label:i => i===1?'起点':i<6?'按住 →':i<9?'松开方向键':'点击后查看车灯',
    assess:s => {
      const initial=s[0].state, moving=s[4].state, stopped=s[5].state, last=s.at(-1).state;
      return [
        {id:'move',step:5,ok:moving.行进 && moving.里程>initial.里程,detail:moving,message:'按键未启动车辆'},
        {id:'stop',step:6,ok:!stopped.行进 && s.slice(5).every(f=>f.state.里程===moving.里程),
          detail:stopped,message:'停车后出现位移'},
        {id:'lamp',step:9,ok:!initial.车灯 && s[8].state.车灯 && last.车灯,detail:last,message:'车灯未点亮'}
      ];
    }
  }]
};
