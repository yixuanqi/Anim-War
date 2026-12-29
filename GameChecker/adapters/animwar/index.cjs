'use strict';
const path = require('node:path');

// Everything referring to the game, including its injection seam, lives here.
// The source page is never edited. Advance simulation only when the recorder asks.
function install() {
  let previous;
  const degrees = x => +(Math.abs(x) * 180 / PI).toFixed(4);
  window.gcSession = {
    init({seed,fixture}) {
      sxMute = true;
      const d = freshSX();
      d.seed = seed;
      Object.assign(d.player,fixture,{view:fixture.yaw,pitch:.1,stance:0,prone:0,crouch:0});
      beginSX(d);
      for (let i=0;i<12;i++) {stepSX(); sxRender(SX_STEP);}
      previous = camera.quaternion.clone();
    },
    step() {
      stepSX();
      sxRender(SX_STEP);
    },
    read() {
      const p = sx.player;
      const delta = degrees(previous.angleTo(camera.quaternion));
      previous.copy(camera.quaternion);
      return {
        '模拟步':sx.tick, '横坐标':+p.x.toFixed(4), '纵坐标':+p.z.toFixed(4),
        '越窗进度':+p.vault.toFixed(4), '镜头转角 °':delta,
        '身体朝向 °':+(vAngle(hero.rotation.y)*180/PI).toFixed(3),
        '视角 °':+(vAngle(p.view)*180/PI).toFixed(3),
        '精力':+p.energy.toFixed(3), '生命':+p.hp.toFixed(2), '弹药':p.ammo
      };
    }
  };
}
function prepare(html) {
  const seam = '/* SX QA SEAM */';
  if (html.split(seam).length !== 2) throw Error('找不到唯一的临时 QA 接口');
  return html.replace(seam,() => ';(' + install.toString() + ')();');
}
function assessVault(samples) {
  const checks = [];
  for (const [name,offset,side] of [['in',0,1],['out',36,-1]]) {
    const section = samples.slice(offset,offset+36);
    const peak = section.reduce((a,b) => a.state['镜头转角 °'] >= b.state['镜头转角 °'] ? a : b);
    const last = section.at(-1);
    const n = section.filter(f => f.state['越窗进度'] > 0).length;
    const x = last.state['横坐标'];
    const turn = peak.state['镜头转角 °'];
    const first = section.find(f => f.state['镜头转角 °'] >= 16);
    checks.push({id:'landing/'+name,ok:n>=26 && n<=30 && last.state['越窗进度']===0 && (x+22)*side>0,
      step:last.step,message:'落点或越窗持续时间异常', detail:{越窗帧数:n,落点:x}});
    checks.push({id:'turn/'+name,ok:!first,step:(first||peak).step,message:'镜头突转 ' + turn + '°',
      detail:{最大转角:turn,上限不含:16,峰值帧:peak.step}});
  }
  return checks;
}
function assessBack(samples) {
  const state = samples[29].state;
  const x = state['横坐标']+8, z = state['纵坐标']-12;
  const delta = state['身体朝向 °'] * Math.PI/180 - Math.atan2(x,z);
  const angle = +(Math.acos(Math.cos(delta))*180/Math.PI).toFixed(3);
  return [
    {id:'distance',ok:Math.hypot(x,z)>4.8,detail:Math.hypot(x,z),step:30,message:'冲刺距离不足'},
    {id:'direction',ok:angle<8,step:30,message:'身体朝向偏离位移 ' + angle + '°',detail:{朝向误差:angle,上限不含:8}}
  ];
}
function scenes(root) {
  const keyboard = (step,code,action) => ({step,code,action});
  const tap = step => [keyboard(step,'KeyF','down'),keyboard(step,'KeyF','up')];
  const common = {
    prepare, fps:30,seed:38293,viewport:{width:896,height:504},
    setup:(page,header) => page.evaluate(v => window.gcSession.init(v), header),
    advance:page => page.evaluate(() => window.gcSession.step()),
    sample:page => page.evaluate(() => window.gcSession.read()),
    notes:'指定起点，预热 12 步。键盘实输，30 Hz 固定步进，保留界面，静音。'
  };
  const vault = {...common,group:'vault',title:'柴房往返翻窗',fixture:{x:-23.35,z:0,yaw:Math.PI/2},
    steps:72, inputs:[...tap(1),...tap(37)],expected:['turn/out'],assess:assessVault,
    label:i=>i===1?'按 F 翻入':i===37?'按 F 翻出':i<37?(i<30?'翻入':'室内落地'):(i<66?'翻出':'院内落地')};
  const backward = {...common,group:'back',title:'朝镜头冲刺',fixture:{x:-8,z:12,yaw:Math.PI},
    steps:35,inputs:[keyboard(1,'ShiftLeft','down'),keyboard(1,'KeyS','down'),
      keyboard(31,'KeyS','up'),keyboard(31,'ShiftLeft','up')],expected:['direction'],assess:assessBack,
    label:i=>i<31?'按住 Shift + S':'松开方向与冲刺键'};
  return [vault,backward].flatMap(s => [['D1','D24D','history'],['TPS','D24TPS','current']].map(
    ([version,dir,kind]) => ({...s,kind,version,file:path.join(root,dir,'dist','river.html')})));
}

module.exports = {
  name:'归途 · 双溪河的第一夜',
  workParent:root => path.join(root,'.m9-work'),
  caption:'同一问题可触发多项断言。另列的翻窗与冲刺录像用于重复验证。',
  highlights(results) {
    const examples = [
      ['animation','idle/ear-high-frequency','静止时耳部抖动','静止 240 步，旋转二阶差分均方根应小于 0.6°。',v=>v+'°'],
      ['animation','camera/orbit','环视带动身体','原地转镜约 77°，身体转角应小于 10°。',v=>v[0]+'°'],
      ['animation','direction/60/S','向后冲刺','60 Hz 下按 Shift + S，朝向与位移夹角应小于 8°。',v=>v[0]+'°'],
      ['animation','vault/camera/out','翻出时镜头反转','相隔 36 步按两次 F，镜头单步转角应小于 16°。',v=>v[1]+'°'],
      ['animation','mouse/fire/left','组合键漏枪','按住右键后按左键，先松左键。4 发应剩 3 发。',v=>v.ammo+' 发'],
      ['bridge','chapter still open','正常章西桥受损','推进至第 19,020 步，无人占用的桥面应已受损。',v=>({broken:'已断',warning:'预警中',open:'仍通行'})[v.phase]],
      ['bridge','fall over occupied ford','桥下占用保护','桥下有人应保留桥板。两版使用各自的触发时序。',v=>v.solid?'桥板保留':'桥板消失']
    ];
    return examples.map(([suite,id,title,rule,format])=>{
      const measure = kind => {
        const row=results.find(r=>r.suite===suite && r.kind===kind);
        const c=row.checks.find(c=>c.id===id);
        return {version:row.version,ok:c.ok,value:format(c.detail)};
      };
      return {id,title,rule,old:measure('history'),current:measure('current')};
    });
  },
  scenes,
  runSuites:options => require('./suites.cjs')(options),
  limitations:[
    '两段键盘录像均为指定起点。录制检查与动作矩阵有重叠，不能相加当作独立缺陷数。',
    'C 的桥下占位使用旧版 90 步触发器，候选使用战事时钟。比较安全条件，未作帧时序等价推断。',
    '本轮未运行全套保护、地图遍历、独立试玩、实机音频、移动端或长时性能测试。'
  ]
};
