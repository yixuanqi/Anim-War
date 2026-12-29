'use strict';
const {thresholdMs,distribution}=require('../../core/timing.cjs');
const {names}=require('./performance.cjs');
const {samples}=require('./audio.cjs');
const row=(cells,ok,group)=>({cells,ok,group});
const table=(title,note,columns,rows)=>({title,note,columns,rows});
const tab=(label,...tables)=>({label,tables});
const r2=n=>+n.toFixed(2);
const db=n=>n==null?'无信号':n+' dBFS';
const delay=n=>n==null?'未检出':n+' ms';
const pct=n=>r2(n*100)+'%';
const contexts={first:'首次入场',steady:'稳态',restart:'重开',plain:'仅计帧',monitor:'计时',encode:'计时与编码',
  native:'原速',throttle:'CPU ×4',profile:'采样复测'};
const issue=cases=>cases.filter(c=>!c.ok).map(c=>c.title+' · '+c.actual).join('。');
function waveform(pcm,n=280){
  const peaks=new Array(n).fill(0);
  for(let i=0;i<pcm.length;i++){
    const bin=Math.floor(n*i/pcm.length);
    peaks[bin]=Math.max(peaks[bin],Math.abs(pcm[i]));
  }
  return peaks.map(x=>+(x/32768).toFixed(5));
}
function events(raw){
  return raw.media.map((clip,i)=>{
    const m=raw.measures[i],r=raw.rows[i];
    const pcm=samples(clip.audio,raw.env.rate,r.end-r.first);
    const checks=raw.cases.filter(c=>c.id.startsWith('audio/'+clip.id+'/'));
    const facts=[['世界状态',checks.find(c=>c.id.endsWith('/world')).actual],
      ['起音 / 峰值',delay(m.signal.onset)+' / '+db(m.signal.peakDb)],
      ['同一步截图',m.capturedMs+' ms · '+raw.env.rate+' Hz']];
    if(m.tail)facts.push(['静音后峰值',db(m.tail.peakDb)]);
    return {...clip,facts,issue:issue(checks),peaks:waveform(pcm),ms:1000*pcm.length/raw.env.rate,
      mute:m.mutedAt===null?null:100+m.mutedAt};
  });
}
function pictures(raw){
  const match={fruit:'fruit',picked:'fruit',aim:'sight',release:'release',warning:'bridge'};
  return raw.media.map(clip=>{
    const [,,layout,phase]=clip.id.split('-');
    const get=key=>raw.cases.find(c=>c.id==='visual/'+layout+'/'+key);
    const state=get(match[phase]),text=get('text-'+phase),controls=get('controls');
    const facts=[['场景',state.actual],['操作区',controls.actual]];
    if(text)facts.push(['提示可见',text.actual]);
    const view=raw.views.find(v=>v.id===layout);
    const frame=view.frames.find(f=>f.phaseId===phase&&clip.caption.includes('第 '+f.step+' 步'));
    if(!frame)throw Error('画面索引与事件步不一致 '+clip.id);
    let crop;
    if(text&&!text.ok&&frame.ink){
      const {reference,actual}=frame.ink;
      const loss=frame.letters.map((c,i)=>reference.chars[i]>300?1-actual.chars[i]/reference.chars[i]:0);
      const worst=Math.max(...loss),{char,box}=frame.letters[loss.indexOf(worst)];
      const [l,t,r,b]=box;
      const buttons=frame.buttons.filter(({box:[x,y,u,v]})=>x<r&&l<u&&y<b&&t<v).map(c=>c.key);
      if(worst>.6){
        facts.push(['遮挡位置',buttons.join(' / ')+' · 「'+char+'」损失 '+pct(worst)]);
        crop={line:frame.box,box};
      }
    }
    return {...clip,facts,crop,issue:issue([state,text,controls].filter(Boolean))};
  });
}
// These bounded diagnostic sessions shared the workstation with the first
// long run. Keep every frame, and give a second view excluding whole segments
// intersecting the logged times. Other runs are never tagged by relative time.
const windows=[
  ['2026-12-29T06:31:38+08:00','2026-12-29T06:31:54+08:00','短测预检'],
  ['2026-12-29T06:34:58+08:00','2026-12-29T06:35:17+08:00','触屏预检'],
  ['2026-12-29T06:36:58+08:00','2026-12-29T06:39:58+08:00','音频预检窗口'],
  ['2026-12-29T06:43:47+08:00','2026-12-29T06:43:53+08:00','空白页切换检查'],
  ['2026-12-29T06:44:22+08:00','2026-12-29T06:45:57+08:00','空白页后台检查与清理']
];
function overlaps(started,r){
  const base=Date.parse(started);
  return windows.filter(([a,b])=>Date.parse(a)<base+r.end&&Date.parse(b)>base+r.start)
    .map(w=>'与'+w[2]+'重合').join('、');
}
const statsCols=['版本','采样','帧数','FPS','首帧','P50','P95','P99','最大','≥80 ms','分桶'];
const stats=(v,label,g)=>row([v,label,g.n,g.fps,g.firstFrame,g.p50,g.p95,g.p99,g.max,g.count,g.buckets.join(' / ')],true,v);
const unit='间隔单位 ms，分桶依次为 <20、20–<40、40–<80、≥80。保留切换首帧。';
function display(data,versions){
  const {soak,performance:perf,visual,audio}=data;
  const all=fn=>versions.flatMap(v=>fn(v,perf[v]));
  const failures=[...soak.cases.filter(c=>!c.ok).map(c=>({...c,v:'W'})),
    ...all(v=>[...perf[v].cases,...visual[v].cases,...audio[v].cases].filter(c=>!c.ok).map(c=>({...c,v})))];
  const total=soak.total;
  const trend={rows:soak.chart.map(r=>({...r,name:names[r.name],note:overlaps(soak.started,r)})),limit:thresholdMs,
    caption:'W · 1920×1080 渲染 · '+total.n+' 帧 · P95 '+total.p95+' ms · ≥80 ms 共 '+total.count+' 帧'};
  const isolate=soak.rows.filter((r,i)=>!trend.rows[i].note);
  const variants=fn=>Object.fromEntries(versions.map(v=>[v,fn(v)]));
  const av={versions,events:variants(v=>events(audio[v])),visual:variants(v=>pictures(visual[v])),trend};
  av.start=Math.max(0,av.events[versions[0]].findIndex(c=>c.issue));
  av.visualStart=Math.max(0,av.visual[versions[0]].findIndex(c=>c.issue));
  const issues=failures.map(c=>row([c.v,c.title,c.step,c.expected,c.actual],false,c.v));
  const checks=(s,title,note)=>table(title,note,['版本','检查','游戏步','判据','实测'],
    all(v=>data[s][v].cases.map(c=>row([v,c.title,c.step,c.expected,c.actual],c.ok,v))));
  const groups=(...keys)=>all((v,p)=>p.groups.filter(g=>keys.includes(g.name)).map(g=>stats(v,contexts[g.name],g)));
  const cold=all((v,p)=>{
    const e=p.environment;
    return [row([v,e.quality,e.dpr,e.viewport.join('×'),p.runs[0].end.canvas.join('×'),e.response,e.ready,e.load,e.raf,
      e.paint.find(t=>t[0]==='first-contentful-paint')?.[1],e.renderer],true,v)];
  });
  const selected=(...keys)=>all((v,p)=>p.detail.filter(d=>keys.includes(d.name)).map((d,i)=>
    stats(v,contexts[d.name]+' · '+(names[d.scene]??(i+1)),d)));
  const control=all((v,p)=>{
    const base=p.groups.find(g=>g.name==='plain');
    return p.groups.filter(g=>['plain','monitor','encode'].includes(g.name)).map(g=>{
      const runs=p.runs.filter(r=>r.name===g.name);
      return row([v,contexts[g.name],g.n,g.fps,g.p50,g.p95,g.p99,g.max,r2(g.p95-base.p95),r2(g.fps-base.fps),
        runs.reduce((n,r)=>n+r.bytes,0)],true,v);
    });
  });
  const nearby=all((v,p)=>p.detail.filter(d=>d.scene).map(d=>row([v,contexts[d.name],names[d.scene],
    d.max,d.peak+1,d.tick,d.actionMs,d.previousCost?.join(' / '),d.peakCost.join(' / '),d.maxCost,d.taskCount],true,v)));
  const longRows=[];
  for(const [i,segment] of soak.rows.entries()){
    const r=trend.rows[i];
    let t=r.start;
    for(const [j,ms] of segment.frames.entries()){
      if(ms>=thresholdMs)longRows.push(row([r2(t/1000),r.name,i+1,j+1,ms,r.from+' → '+r.to,r.note],true,r.name));
      t+=ms;
    }
  }
  const tabs=[
    tab('待修项',
      table('未通过的检查','同一现象在两个版本分别登记。此轮保留现场，游戏修复待 Game Checker M8 完成。',
        ['版本','检查','首处游戏步或序号','判据','实测'],issues),
      table('检测器校准','在隔离采样或音频副本上制造已知异常。校准不计入游戏通过率。',
        ['版本','注入项','预期','检出'],all((v,p)=>[
          ...visual[v].calibration.map(c=>row([v,c.id,'预警被裁切','损失 '+pct(c.lost)],true,v)),
          row([v,'实射音轨置零','丢失枪声',audio[v].calibration[0].detected.join()],true,v),
          row([v,'主线程阻塞 '+p.calibration.actionMs+' ms','≥80 ms','第 '+(p.calibration.detected.index+1)+' 帧 · '+p.calibration.detected.ms+' ms'],true,v)
        ]))),
    tab('画面与 UI',checks('visual','固定机位与可见性','桌面、触屏竖向、窄屏和横向。文字按实际合成结果与无遮挡参考的对比度评估，整体损失和单字损失分别检查。')),
    tab('音频',
      table('同一步的声音与画面','单位 ms。起音相对游戏事件，画面列为渲染和截图完成时的音频时钟偏移。静音残留自操作后 80 ms 起计，测量点为游戏总线。',
        ['版本','输入','游戏步','起音','峰值','均方根','画面 / 截图','静音时刻','残留峰值','削波样本'],
        all(v=>audio[v].measures.map((m,i)=>{
          const r=audio[v].rows[i],clip=av.events[v][i];
          return row([v,clip.title,r.tick,m.signal.onset,db(m.signal.peakDb),db(m.signal.rmsDb),
            m.renderedMs+' / '+m.capturedMs,m.mutedAt,m.tail?db(m.tail.peakDb):'',r.clipped],!clip.issue,v);
        }))),
      checks('audio','音频与世界状态','实射、静音、恢复、远近预警与中途静音。世界内的听觉和玩家听到的信号分开判定。')),
    tab('桌面基准',
      table('冷启动',soak.cpu+' · '+soak.ramGiB+' GiB · 每版独立启动 Chrome。时间从导航开始算起，单位 ms。本地路由加载，无公网下载。真机温度、内存、降频均未测。',
        ['版本','画质','DPR','视口','默认渲染','响应结束','菜单就绪','页面加载','首个采样 rAF','FCP','渲染器'],cold),
      table('首次入场',unit,statsCols,groups('first')),
      table('稳态','入场后无操作采样 6 秒。'+unit,statsCols,groups('steady')),
      table('十次重开','从暂停菜单重新开始，每次至少 700 ms。'+unit,statsCols,selected('restart')),
      table('监测和编码开销','同一空闲区域正序和逆序各一遍。差值相对仅计帧。另跑 30 fps VP8 编码，计时数据不与其他场景混合。',
        ['版本','模式','帧数','FPS','P50','P95','P99','最大','Δ P95','Δ FPS','编码字节'],control),
      checks('performance','场景与重开','记录时钟、渲染与资源计数，长帧仅触发取证。')),
    tab('20 分钟',
      table('W 连续采样','原始全量含预检重合窗口。敏感性对照整段移除这些窗口。'+unit,statsCols,
        [stats('W','全量',total),
          ...(isolate.length&&isolate.length<soak.rows.length?[stats('W','排除预检重合段',distribution(isolate.flatMap(r=>r.frames)))]:[]),
          ...soak.groups.map(g=>stats('W',names[g.name],g))]),
      table('同位置资源计数','固定桥头排队起点，预热三轮后比较三个时段的最小计数。计数不代表显存字节。',
        ['对象','前段','中段','末段','最小','最大'],['geometry','texture'].map((key,i)=>{
          const m=soak.memory[key];
          return row([i?'纹理':'几何',...m.floors,m.min,m.max],!m.growing);
        })),
      table('长帧位置','保留全部 ≥80 ms 的帧。时间相对采样起点，游戏步为所在分段的范围。',
        ['秒','场景','段号','段内帧号','间隔 ms','段内步数','并行预检'],longRows)),
    tab('降速和热点',
      table('1920×1080 渲染','在页面就绪后启用四倍 CPU 降速。'+unit,statsCols,groups('native','throttle')),
      table('逐场景',unit,statsCols,selected('native','throttle')),
      table('最长间隔相邻的主线程耗时','单位 ms。前后两列依次为更新、绘制、提交，其中提交包含在绘制中。rAF 与 GPU 异步，邻近耗时仅供排查。',
        ['版本','模式','场景','间隔','帧号','游戏步','切换','前一项','同一项','最大更新加绘制','长任务数'],nearby),
      table('独立追踪','重采降速时最长间隔所在场景。未观察到解码事件时，不能排除其他时段或线程上的解码工作。',
        ['版本','场景','采样数','时间倒序次数','活动时间 ms','追踪事件','解码事件','有时长的解码'],
        all((v,p)=>{const {hot,traceInfo:t}=p.profile;
          return [row([v,names[p.profileStats.scene],hot.samples,hot.outOfOrder,r2(hot.activeMs),t.events,t.decode,t.decodeTimed],true,v)]})),
      table('CPU 采样热点','按栈顶自身时间排序，排除空闲与根节点。行号对应注入观察器后的临时页面。占比以非空闲样本时间为分母。',
        ['版本','函数','行号','样本','自身 ms','占比'],all((v,p)=>p.profile.hot.top.map(h=>row([v,h.name,h.line,h.samples,h.ms,h.share+'%'],true,v)))))
  ];
  return {browser:soak.browser,av,tabs,problems:[]};
}
module.exports={display,events,pictures,waveform,overlaps};
