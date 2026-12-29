'use strict';
// ASTRA v0.30.2 offline. Only read its published HUD, menu and browser storage.
const path = require('node:path');
const {fileSha} = require('../../core/model.cjs');
const build = '901cc0abdce60f93208f81c1729f762baa6db724a0f065d4c11caa0e5805d056';
const press = (step,code) => ['down','up'].map(action=>({step,action,code}));

function scene(file, route, fault) {
  const trip = route==='voyage', release = trip ? 18 : 12;
  const inputs = [...press(2,'Escape'),...press(3,'Enter'),
    {step:10,action:'down',code:'KeyW'},{step:release,action:'up',code:'KeyW'}];
  if (trip) inputs.push(...press(19,'Escape'),...press(22,'Escape'),...press(23,'Enter'));
  const expected = trip ? ['anchor-stable','resume-position'] : ['engine','displacement'];
  return {
    group:route, title:trip?'安全航迹与续航':'推进与松键', version:fault || 'v0302',
    file, kind:fault?'history':'current', expected, steps:trip?29:12, fps:5,
    viewport:{width:960,height:540},seed:null,fixture:{storage:'empty',fault,clockMs:[100,100]},
    inputs,notes:trip?'第 19 步暂停保存，第 21 步刷新。对照组仅在新文档加载时将安全航迹 Z 增加 1.25。':
      '第 10 步按 W。对照组在浏览器捕获阶段吞掉推进按键，输入录像仍须收到该事件。',
    async setup(page) {
      if (fault==='lost-key') await page.evaluate(()=>window.addEventListener('keydown',e=>{
        if (e.code==='KeyW') e.stopImmediatePropagation();
      },true));
      // addInitScript applies only on the following navigation, after pagehide has saved.
      if (fault==='shifted') await page.addInitScript(()=>{
        const key='astra:safe:1', data=JSON.parse(localStorage.getItem(key));
        const anchor=data?.find(a=>a.kind==='recent');
        if (!anchor) throw Error('缺少用于对照的已保存航迹');
        anchor.position[2]+=1.25;
        localStorage.setItem(key,JSON.stringify(data));
      });
    },
    async advance(page,step) {
      if (step===21) await page.reload();
      for (let n=0;n<2;n++) await page.clock.fastForward(100);
    },
    sample:page=>page.evaluate(()=>{
      const el=id=>document.getElementById(id), d=el('hud').dataset;
      const recent=JSON.parse(localStorage.getItem('astra:safe:1')??'[]').find(a=>a.kind==='recent');
      const gl=el('space').getContext('webgl2');
      return {
        stage:el('opening').dataset.stage, selected:el('titleNav').querySelector('[aria-current=true]')?.id??null,
        rendering:el('boot').hidden && !!gl && !gl.isContextLost() && gl.drawingBufferWidth>0,
        tick:d.tick==null?null:+d.tick, position:d.x==null?null:[+d.x,+d.y,+d.z],
        throttle:d.throttle==null?null:+d.throttle, recoveries:d.recoveries==null?null:+d.recoveries,
        paused:d.paused==='true' && el('panel').open,
        anchor:recent?.position??null, anchorTick:recent?.tick??null,
        keys:[...Object.keys(localStorage),...Object.keys(sessionStorage)].sort()
      };
    }),
    label:i=>({1:'片头',2:'跳过片头',3:'开始探索',8:'接管火箭',9:'自由飞行',10:'按住 W',
      [release]:'松开 W',19:'暂停并保存',20:'暂停中',21:'重载单页',22:'检查续航入口',
      23:'继续航行',28:'恢复位置',29:'恢复后滑行'}[i] || (i<8||i>23?'镜头交接':i<release?'持续推进':'滑行')),
    assess:samples=>assess(samples,trip,release)
  };
}

function assess(samples,trip,release) {
  const s=i=>samples[i-1].state, tests=[];
  function test(id,step,message,ok,detail=s(step)) { tests.push({id,step,message,ok:!!ok,detail}); }
  const near=(a,b)=>a?.length===3 && b?.length===3 && Math.hypot(...a.map((v,i)=>v-b[i]))<.01;
  function throughout(id,message,condition) {
    const bad=samples.find(row=>!condition(row.state));
    test(id,bad?.step??samples.length,message,!bad);
  }
  throughout('webgl','画面已初始化且 WebGL 2 上下文有效',v=>v.rendering);
  throughout('storage-scope','仅有本游戏的存储键',v=>v.keys.every(k=>k.startsWith('astra:')));
  test('new',1,'新档无历史航迹',s(1).stage==='intro' && !s(1).anchor && s(1).selected==='startFlight');
  test('menu',2,'跳过片头后可开始探索',s(2).stage==='menu' && s(2).selected==='startFlight');
  test('start',8,'新飞行从原点静推力接管',s(8).stage==='flight' && near(s(8).position,[0,0,0]) && s(8).throttle===0);
  test('engine',10,'收到推进键后主引擎产生推力',s(10).throttle>0 && s(10).tick>s(9).tick);
  // An unpowered ship already coasts. Compare equal intervals, not distance from spawn.
  const travel=i=>s(i-1).position?.[2]-s(i).position?.[2];
  test('displacement',11,'连续两个 200 ms 窗口的前进距离增加超过 0.05 u',
    travel(10)>0 && travel(11)-travel(10)>.05,{first:travel(10),second:travel(11)});
  test('release',release,'松开按键回到零推力',s(release).throttle===0);
  if (!trip) return tests;
  test('coast',18,'松开后仍按惯性前进',s(18).position?.[2]<s(17).position?.[2]);
  test('persist',19,'暂停写入偏离起点的安全航迹',s(19).paused && s(19).anchor?.[2]<-1 && s(19).anchorTick>0);
  test('pause',20,'暂停期间物理步与位置不变',s(20).paused && s(19).tick===s(20).tick && near(s(19).position,s(20).position));
  const saved=s(20).anchor;
  test('anchor-stable',21,'重载前后保存的安全位置一致',near(saved,s(21).anchor),{saved,loaded:s(21).anchor});
  test('continue',22,'刷新后默认选中继续航行',s(22).stage==='menu' && s(22).selected==='continueFlight');
  test('recovered',28,'正常恢复一次且引擎未误启动',s(28).stage==='flight' && s(28).recoveries===1 && s(28).throttle===0);
  test('resume-position',28,'接管瞬间与刷新前安全位置的距离小于 0.01',near(saved,s(28).position),{saved,restored:s(28).position});
  test('resumed-ticks',29,'恢复后飞行继续推进',s(29).tick>s(28).tick && s(29).throttle===0);
  return tests;
}

module.exports={
  name:'ASTRA · 星海漫游', caption:'v0.30.2 离线版 · 两组真实键盘对照。历史栏为隔离故障，未改写游戏文件。',
  limitations:['用 100 ms 的浏览器时钟步长采样，未测真实帧率、音质、触控或长期科研进度。未启用角色骨骼与步行碰撞规则。'],
  scenes(root) {
    const file=path.join(root,'game','index.html');
    if (fileSha(file)!==build) throw Error('ASTRA 单页与 v0.30.2 离线样本不一致，须先校准新版本');
    return [scene(file,'voyage',null),scene(file,'voyage','shifted'),
      scene(file,'thrust',null),scene(file,'thrust','lost-key')];
  }
};
