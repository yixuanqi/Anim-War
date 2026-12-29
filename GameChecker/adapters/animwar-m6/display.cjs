'use strict';
const {sum,names}=require('./study.cjs');
const {matrix}=require('./policy.cjs');
const labels={states:'实测状态',edges:'状态转换',paths:'移动通路',orders:'事件顺序'};
const text={idle:'等待',pistol:'拔枪',rise:'Z',low:'C',riseAdvance:'Z + W',advance:'W',reverse:'S',
  left:'A',right:'D',shoot:'射击',aim:'瞄准',dive:'扑倒',blur:'失焦',pause:'暂停',use:'互动',focus:'细看',wrap:'包扎',wait:'等候'};
const describe=a=>a.map(item=>(text[item.op]||item.op)+' × '+item.frames).join(' → ');
const row=(cells,group,ok=true)=>({cells,group,ok});
const table=(title,note,columns,rows)=>({title,note,columns,rows});
const tab=(label,...tables)=>({label,tables});
function interactive(data){
  const {study,confirm}=data;
  const trial=confirm.trials[0],routes={};
  for(const o of trial.observations){
    const media=trial.media.filter(m=>m.scenario===o.id);
    const frames=trial.frames.filter(f=>f.scenario===o.id);
    routes[o.id]={media,frames:frames.map(f=>[f.step,+f.z.toFixed(5),f.blocked||'']),
      first:o.first?.step,worst:o.worst?.severity,immobile:o.immobile,escaped:o.escaped,
      retreat:+o.retreat.toFixed(4),retry:+o.retry.toFixed(4),clear:o.clear,
      count:confirm.trials.filter(t=>t.observations.find(x=>x.id===o.id).immobile).length,
      wait:trial.routes.find(r=>r.id===o.id).inputs[1][0],enter:trial.routes.find(r=>r.id===o.id).inputs[3][0]};
  }
  const lines=study.arms.slice(0,2).map(({stats,budgetMs,kind})=>{
    const total={states:0,edges:0,paths:0,orders:0};
    const series=stats.series.map(({atMs,gain})=>{
      for(const k in total)total[k]+=gain[k];
      return {t:atMs,...total};
    });
    return {label:names[kind],series,counts:stats.counts,budgetMs};
  });
  const comparison=Object.fromEntries(Object.entries(study.comparison).map(([k,v])=>
    [k,{common:v.common,extra:v.extra.length,lost:v.lost.length}]));
  return {routes,lines,comparison};
}
function display(data){
  const versions=Object.keys(data),all=fn=>versions.flatMap(v=>fn(v,data[v]));
  const metric=key=>table(key==='hazards'?'高风险事件窗口':'浏览器真实输入',
    key==='hazards'?'三次独立上下文。桥面从正常章走到同一快照再分支，箱子仅指定玩家初始机位，受击来自警卫。':'真实键鼠与触控。切换标签导致窗口失焦，单列实际页面隐藏次数。',
    ['版本','输入','步号','判据','实测'],all((v,d)=>d[key].cases.map(c=>row([v,c.title,c.step,c.expected,c.actual],v,c.ok))));
  const totals=all((v,d)=>d.study.arms.map(a=>{
    const s=a.stats;
    return row([v,names[a.kind],a.budgetMs? a.budgetMs/1000+' s':'独立留出',s.episodes,s.uniqueInputs,s.steps,
      a.kind==='holdout'?'—':s.pairs+'/'+matrix.total,...Object.values(s.counts),s.groups.length],v);
  }));
  const recorded=all((v,d)=>d.study.arms.flatMap(a=>a.stats.groups.map(g=>
    row([v,names[a.kind],g.known?'已登记':'待核实',g.rule+' / '+g.entity+' / '+g.cause,g.episodes,g.count,
      (g.first.index+1)+' / '+g.first.step,(g.worst.index+1)+' / '+g.worst.step,g.worst.severity],v,false))));
  const examples=all((v,d)=>d.study.replays.map(r=>row([v,r.target.entity,r.source+' #'+(r.target.index+1),
    describe(r.spec.actions),describe(r.minimal.actions),sum(r.spec.actions)+' → '+sum(r.minimal.actions),
    r.reduction.attempts,r.reduction.limited?'达到上限':'局部收敛',r.reproduced+'/3',r.stable?'逐步一致':'有波动'],v)));
  const tables=[
    tab('同预算对照',
      table('固定路线与自动探索','同一版本每组 10 秒，计入输入生成和状态反馈。超出截止时间的末条另存。独立留出不参与时间对照。通路按同一层或跨层的有向米格移动计数。',
        ['版本','组别','预算','执行条数','不同输入','逻辑步','合法值对','状态','转换','通路','事件对','异常签名'],totals),
      table('覆盖差异','两列新增与遗漏分别统计自动探索独有和固定路线独有的观测。相邻事件按实际发生顺序统计。',
        ['版本','项目','固定','自动','共有','仅自动','仅固定'],
        all((v,d)=>Object.entries(d.study.comparison).map(([k,m])=>row([v,labels[k],m.fixed,m.search,m.common,m.extra.length,m.lost.length],v)))),
      table('射击输入的实际前提','区分右键未接管、包扎、扑倒、翻窗、冷却等条件。允许开火时需有一条事件并扣一发。',
        ['版本','组别','条件','尝试','开枪事件','耗弹'],all((v,d)=>d.study.arms.flatMap(a=>Object.entries(a.stats.shots).map(([id,s])=>
          row([v,names[a.kind],({eligible:'可开火',recapture:'重新接管鼠标',aid:'救护中',dive:'扑倒中',vault:'翻窗中',cool:'冷却中',empty:'空弹'})[id],s.tries,s.events,s.spent],v)))))),
    tab('异常与缩减',
      table('归并后的原版异常','同规则、实体与原因合并。首次和最严重位置均为「序列号 / 模拟步」，从 1 开始。重复命中次数不等于缺陷数。',
        ['版本','组别','归属','异常签名','受影响序列','原始命中','首次','最严重','最长连续步数'],recorded),
      table('最短已知重叠输入','从可复现的短样本开始，保留起点、输入方式和触发前提。先删动作，再缩短持续步数。Z 表示切换伏姿。此处仅要求进入重叠。',
        ['版本','实体','来源','缩减前','缩减后','模拟步','尝试','搜索状态','新上下文','轨迹'],examples),
      table('重叠后立即后退','真实键盘与渲染。直接后退 30 步，接着切换伏姿并等 26 步，再后退 30 步。每次均在全新浏览器上下文中执行。',
        ['版本','轮次','输入和结果','持续受阻','伏姿脱离'],
        all((v,d)=>d.confirm.trials.flatMap((t,i)=>t.observations.map(o=>row([v,i+1,o.actual,o.immobile?'是':'否',
          o.clear?'此前已退出':o.escaped?'是':'否'],v,o.ok)))))),
    tab('预警与受击',metric('hazards')),
    tab('切页与失焦',metric('focus')),
    tab('故障校准',
      table('隔离注入与对照','每个版本的六种故障分别独立注入，另测原样和无害变化。每种条件运行三次。人工故障不算游戏缺陷。',
        ['版本','挑战总数','检出','正确放行','漏报','误报','迟报'],
        all((v,d)=>{const s=d.faults.stats;return [row([v,s.total,s.tp,s.tn,s.fn,s.fp,s.late],v,!s.fn&&!s.fp&&!s.late)]})),
      table('冻结清单与首个报警','规则从可观察事实计算，预期标签单独比对。具体输入、时间和每帧测量保存在原始文件。',
        ['版本','项目','触发步','预期','结果'],all((v,d)=>d.faults.cases.map(c=>row([v,c.title,c.step,c.expected,c.actual],v,c.ok)))),
      table('漏报与误报明细','空表表示此批冻结挑战中未出现该类异常。不能据此推断其他故障的漏报率。',
        ['版本','类别','夹具','条件','轮次','规则'],all((v,d)=>['misses','falseAlarms'].flatMap(k=>
          d.faults[k].map(f=>row([v,k==='misses'?'漏报':'误报',f.fixture,f.variant,f.repeat,f.rules.join(' / ')],v,false)))))),
    tab('输入与留出',
      table('五维配对','机位为定向起点或正常章断渠。准备完成后核对实际姿态目标、装备和瞄准开关。延时单位为模拟步。触控只经界面按钮分发，摇杆另由真实输入专项覆盖。',
        ['版本','序号','机位','姿态目标','装备','间隔','输入','操作序列'],
        all((v,d)=>d.study.arms[1].rows.slice(0,matrix.rows.length).map(({spec:s},i)=>
          row([v,i+1,s.location,s.pose,s.gear,s.delay,s.device,describe(s.actions)],v)))),
      table('独立种子和机位','未用于反馈选样。三种额外机位、三条路线和额外触发时刻。保留集单独统计。',
        ['版本','序号','种子','起点','输入','延时','动作','异常命中'],
        all((v,d)=>d.study.arms[2].rows.map(({spec:s,result:r},i)=>
          row([v,i+1,s.seed,s.location,s.device,s.delay,describe(s.actions),r.hitCount],v,!r.hitCount)))))
  ];
  return {browser:data.W.study.browser,problems:[],tabs:tables,
    exploration:{versions,labels,byVersion:Object.fromEntries(versions.map(v=>[v,interactive(data[v])]))}};
}
module.exports={display};
