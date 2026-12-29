'use strict';
const modes={walk:'原速',wait:'整段等待',split:'分段等待',resume:'存读档'};
const areas={deck:'桥上',ford:'桥下',bank:'岸边',far:'远处'};
const plans={normal:'正常发车',delayed:'延迟发车',noDriver:'无司机'};
const owners={mill24:'蓝布车',pass24:'红栏车',oak:'押车人',ground:'地面',field:'场内',exit:'离场'};
const labels={gauze:'净纱',flask:'水壶',pressure:'止血',risk:'重伤',front:'正视',back:'背向',far:'远处'};
const faults={'cloned-bag':'原车复制粮袋','double-patient':'伤员重复占位','false-recall':'背向获得目击记忆',
  'double-debit':'包扎重复扣药','duplicate-bridge-close':'恢复后重复落板','old-key-pollution':'旧键被污染'};
const fmt=v=>Math.round(v*100)/100;
const yn=v=>v==null?'—':v?'是':'否';
const row=(cells,ok,group)=>({cells,ok,group});
const section=(title,note,columns,rows)=>({title,note,columns:columns.split(' '),rows});
module.exports=function display({world,ledger,saves,matrix,routes,results}){
  const t=ledger.transport,trial=saves.trial,tests=results.find(r=>r.suite==='routes').checks;
  const tabs=[];
  const add=(label,...tables)=>tabs.push({label,tables});
  const problems=results.filter(r=>r.kind==='current').flatMap(r=>r.checks.filter(c=>!c.ok)
    .map(c=>({suite:r.title,id:c.id,step:c.step,message:c.message||c.id})));
  const note=trial?'隔离实验只改变空白档的首次写入顺序。原版在拒写后仍展示第 '+trial.baseline.observed.tick+
    ' 步的孤立记录，实验版移除了该入口。其他 '+trial.unchanged.length+' 个场景的逐项观测一致。实验结果未计入原版。':'原始读写行为，按目标局与当前槽核对。';
  add('存档恢复',section('存档恢复表',note,
    '场景 预期恢复 实际入口 读取步 目标局 输入复位 旧键完好 实际提示 结论',
    [...saves.cases].sort((a,b)=>a.ok-b.ok).map(c=>row([c.title,c.expected,c.actual,c.tick,yn(c.sameRun),
      yn(c.inputReset),yn(c.legacyClean),c.tip,c.ok?'通过':'异常'],c.ok))),
    ...(trial?[section('首次拒写前后','只在新建的空白存储中注入。原版和实验都由暂停菜单触发写入。',
      '环境 提交步 是否拒写 打开菜单 重新进入时的提示 通过项',
      [trial.baseline,trial.experiment].map((r,i)=>row([i?'隔离实验':'原版',r.observed.step,yn(r.observed.denied>0),
        r.observed.label||'无继续入口',r.observed.reopenTip,(r.count-r.failed.length)+' / '+r.count],!r.failed.length)))]:[]));
  add('世界事件',section('事件差异表','步号均为模拟步。逐步对照同一位置的原速轨迹。预警可打断近处等待，远处保持等待。允许等待标记、读档提示和保存时间不同。',
    '位置 推进 等待步数 唤醒 预警 受击 净空 落板 落板次数 恢复次数 首个分歧',
    world.cases.map(c=>row([areas[c.place],modes[c.mode],c.waitSteps,c.wake,c.warn,c.hit,c.clear,c.closed,
      c.eventCounts.bridgeClosed,c.saves.length,c.first?c.first.tick+' · '+c.first.keys.join(' / '):'无'],c.ok,areas[c.place]))),
    section('相邻模拟步','按场景筛选。净空后的下一步允许落板，未占位时受击当步落板。数值显示保留两位小数。',
      '位置 推进 步号 桥面实体 占位 通行层 湿冷 寒冷 精力 生命 弹药 水 纱布 警报',
      world.cases.flatMap(c=>c.points.map(p=>row([areas[c.place],modes[c.mode],p.tick,yn(p.slab),yn(p.occupied),p.lane,
        yn(p.wet),fmt(p.cold),fmt(p.energy),fmt(p.hp),p.ammo,p.water,p.roll,yn(p.alert)],undefined,areas[c.place]+' · '+modes[c.mode])))));
  add('物资与人员',section('所有权流转','从车队交接开始采用游戏原生袋号。乘员变动取自实际位置状态，返程、南行和离场与事件名单逐一核对。',
    '步号 对象 先前归属 当前归属 来源',
    [...t.log.filter(e=>e.bag).map(e=>row([e.tick,'粮袋 #'+e.bag,owners[e.from],owners[e.to],e.what],undefined,'粮袋')),
     ...t.actors.flatMap(a=>a.moves.map(m=>row([a.step,m.id,owners[m.from],owners[m.to],'乘员状态'],undefined,'人员')))]
     .sort((a,b)=>a.cells[0]-b.cells[0])),
    section('全程数量','前段物资只有数量和搬运人。已签收计入红栏车，押车人背袋只算一次。下表保留所有变化和终点。',
      '步号 仓库 散落 搬运者 蓝布车 中转袋号 红栏车 合计',t.freight.map(f=>{
        const n=f.left+f.loose+f.holders.length+Object.values(f.counts).reduce((a,b)=>a+b,0);
        return row([f.step,f.left,f.loose,f.holders.join('、'),f.counts.mill24,f.pack,f.counts.pass24,n],n===18);
      })));
  add('资源收支',section('补给与消耗','按动作和模拟步列出背包实数。包扎完成才消耗，按压或中断不扣药。未止血导致死亡属于合法结果。',
    '场景 步号 动作 纱布 水 弹药 净纱 生命 精力 出血 已包扎 界面',
    ledger.cases.flatMap(c=>c.rows.map(r=>row([labels[c.id],r.step,r.source,r.values.roll,r.values.water,r.values.ammo,
      yn(r.clean),fmt(r.hp),fmt(r.energy),yn(r.bleed),yn(r.bound),r.page||'游戏中'],undefined,labels[c.id])))));
  add('剧情见闻',section('同一输入起点的六条路线','与已锁定的 TPS 原始事件、阶段、背包及终态逐字段比较。抵达步与记录结束步分开列出。',
    '路线 结束步 抵达步 河岸 湿身 寒冷 精力 生命 水 纱布 差异字段',
    Object.entries(routes).map(([id,r])=>{
      const e=r.end,check=tests.find(c=>c.id===id);
      return row([id,e.tick,e.finish,e.side,yn(e.wet),e.cold,e.energy,e.hp,r.bag.water,r.bag.roll,
        check.detail.changed.join('、')||'无'],check.ok);
    })),
    section('玩家获得的见闻','同一井台场景分别正视、背向和远观。远处世界仍在运行，听到引擎只提供听觉线索。',
      '场景 步号 来源 距离 可见 记入的内容',
      [...ledger.observations.map(o=>row([labels[o.name],o.step,'井台粮车',fmt(o.distance),yn(o.visible),o.story.join('、')||'无'])),
       ...t.memory.map(m=>row(['原地等待',m.step,'引擎声',fmt(m.distance),null,m.lines.join('、')]))]));
  add('运输对照',section('三种运输条件 × 四种推进方式','以相同条件下原速轨迹为基准。无司机时车辆应留在原地。',
    '条件 推进 结束步 对照点 等待步数 保存次数 交付袋数 终态 差异点 首次分歧',
    matrix.map(m=>row([plans[m.plan],modes[m.mode],m.tick,m.points,m.waitSteps,m.saves.length,m.delivered,
      m.phase,m.unequal,m.first?JSON.stringify(m.first):'无'],m.unequal===0,plans[m.plan]))));
  add('反例校准',section('独立注入','在隔离轨迹或临时存储里制造故障。只有命中规定规则才认可该次检测。此表不计入当前通过项，也不计入历史异常。',
    '注入项 模拟步 预期规则 命中规则',
    [world,ledger,saves].flatMap(raw=>raw.calibration.map(c=>row([faults[c.id],c.step,c.expected.join('、'),c.detected.join('、')],true)))));
  return {browser:world.browser,tabs,problems};
};
