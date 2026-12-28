'use strict';
const fs=require('node:fs'),path=require('node:path');
const {check}=require('./check.cjs'),root=path.resolve(__dirname,'..'),out=path.join(root,'evidence/perf');
const isA=process.argv.includes('--baseline');
const raw=JSON.parse(fs.readFileSync(path.join(out,isA?'calibration.json':'measurements.json')));
check(raw,root);
const sum=arr=>arr.reduce((s,x)=>s+x,0);
function stat(arr){
  const a=arr.slice().sort((n,m)=>n-m),n=a.length;
  return {n,median:(a[(n-1)>>1]+a[n>>1])/2,p95:a[Math.ceil(n*.95)-1],mean:sum(a)/n,max:a[n-1],min:a[0]};
}
function staticAll(a){
 return {time:stat(a.map(x=>x.ms)),calls:stat(a.map(x=>x.calls)),tris:stat(a.map(x=>x.tris))};
}
function dynamicAll(a){
 const intervals=a.flatMap(t=>t.frames.slice(1).map((f,i)=>f.t-t.frames[i].t));
 const wall=a.flatMap(t=>t.frames.slice(1).map((f,i)=>f.wall-t.frames[i].wall));
 const frames=a.flatMap(r=>r.frames.slice(1));
 return {time:stat(intervals),wall:stat(wall),duration:sum(intervals),fps:1000*intervals.length/sum(intervals),fpsWall:1000*wall.length/sum(wall),
   gapsOver25:intervals.filter(ms=>ms>25).length,gapsOver50:intervals.filter(ms=>ms>50).length,
   cpu:stat(frames.map(f=>f.cpu)),calls:stat(frames.map(f=>f.calls)),tris:stat(frames.map(f=>f.tris)),
   memory:stat(a.map(t=>t.memory.heapAfter)),geometries:stat(a.map(t=>t.memory.geometries)),textures:stat(a.map(t=>t.memory.textures)),
 };
}
const result={machine:raw.machine,gpu:raw.dynamic[0].renderer,software:raw.dynamic[0].software,seed:raw.dynamic[0].seed};
for(const k of Object.keys(raw.artifacts)){
 const runs=raw.dynamic.filter(x=>x.k===k),rows=raw.staticSamples.filter(x=>x.k===k),loads=raw.loads.filter(x=>x.k===k);
 const startup={...raw.artifacts[k],ready:stat(loads.map(x=>x.ready)),loader:stat(loads.map(x=>x.navigation.loadEventEnd)),first:stat(loads.map(x=>x.firstRaf)),heap:stat(loads.map(x=>x.heapAfterGC))};
 result[k]={startup};
 if(k!=='AB')Object.assign(result[k],{static:staticAll(rows),dynamic:dynamicAll(runs),perView:raw.views.map((v,i)=>({name:v[0],...staticAll(rows.filter(x=>x.view===i))})),rounds:runs.map(f=>({static:staticAll(rows.filter(x=>x.round===f.round)),dynamic:dynamicAll([f])}))});
}
if(!isA){
 const r=raw.dynamic;
 result.pathsame=r.every(x=>JSON.stringify(x.trace.map(f=>[f.x,f.z,f.at,f.stance,f.focus]))===JSON.stringify(r[0].trace.map(f=>[f.x,f.z,f.at,f.stance,f.focus])));
 result.npcSame=r.every(x=>JSON.stringify(x.trace.map(f=>f.units))===JSON.stringify(r[0].trace.map(f=>f.units)));
 result.eventsSame=r.every(x=>JSON.stringify(x.events)===JSON.stringify(r[0].events));
 const sw=raw.loads.filter(t=>t.k==='AB').map(t=>t.toggle);
 result.AB.toggle={first:stat(sw.map(t=>t.sw[0].latency)),later:stat(sw.flatMap(t=>t.sw.slice(1).map(f=>f.latency))),heap:stat(sw.map(t=>t.heapAfterGC))};
}
fs.writeFileSync(path.join(out,isA?'baseline-summary.json':'summary.json'),JSON.stringify(result,null,1));
if(!isA){
  for(const k of ['A','B']){
    const s=JSON.parse(fs.readFileSync(path.join(out,'stability-'+k+'.json')));
    if(!s.ok||s.cycles.length!==10||s.sha256!==raw.artifacts[k].sha256)throw Error('Rerun stability tests on the final '+k+' build');
    result[k].stability=s.summary;
  }
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(result,null,1));
}
const n=x=>x.toFixed(2),mi=x=>n(x/1048576),p=(x,y)=>Math.abs(y/x-1)<.00005?'0.00%':(y>=x?'+':'')+n((y/x-1)*100)+'%',sm=(x,y)=>[n(x),n(y),p(x,y)].join(' | ');
const a=result.A,b=result.B;
for(const k of Object.keys(raw.artifacts)){
 let o=result[k];
 console.log(k, o.startup.bytes, n(o.startup.ready.median),n(o.startup.first.median),mi(o.startup.heap.median));
 if(k!=='AB') console.log('static',o.static.time,'rAF fps',o.dynamic.fps,'rAF intervals',o.dynamic.time);
}
if(isA)process.exit(0);
const both=(x,y)=>[x,y].map(v=>n(v)).join(' → ');
const gpu=result.gpu,st=p(a.static.time.median,b.static.time.median);
const paired=a.rounds.map((x,i)=>b.rounds[i].static.time.median-x.static.time.median);
const trend=paired.every(x=>x>0)?'B 的三轮固定机位中位耗时均高于 A。':paired.every(x=>x<0)?'B 的三轮固定机位中位耗时均低于 A。':'三轮固定机位中位耗时变化方向不一致或持平，无法证明有稳定提速。';
const note=result.npcSame?'两版个体位置和模式的逐秒记录相同。':'两版逐秒 NPC 位置或行为有差异，详见原始 trace。';
const events=result.eventsSame?'事件类型与发生步数一致。':'两版发生的事件或时间点有差异，详见 events。';
const dev=raw.machine;
const s=[
'# 晒谷院 M6 · 性能实测',
'',
'独立 A 与 B 在同一设备上的动态路线分别为 **'+n(a.dynamic.fps)+' 和 '+n(b.dynamic.fps)+' FPS**。六个固定视点含回读的中位耗时变化 '+st+'。'+trend+'浏览器调度上限、三轮样本量和系统背景负荷均限制结论，不能由此推断其他设备表现。',
'',
'## 设备与方法',
'',
'- '+dev.platform+' '+dev.release+' '+dev.architecture+'，'+dev.cpu+'，内存 '+n(dev.ramBytes/1073741824)+' GiB。Chrome '+dev.browser+'，无头独立进程，未复用个人浏览器。WebGL 输出为 '+gpu+'。'+(result.software?'检测到软件渲染。':'检测到硬件渲染。'),
'- 960 × 540，DPR 1，阴影图 '+raw.dynamic[0].shadow.join(' × ')+'。种子 '+result.seed+'，游戏起始时间 15:40，30 Hz 模拟。脚本未修改光照、分辨率、寻路、伤害或敌方发现逻辑。每轮新建隔离页，交替顺序为 AB、BA、AB。',
'- 独立版通过已有 QA 接口在内存中接入相同的计时和输入回放。原 HTML 未改写。屏幕时钟按浏览器实际 requestAnimationFrame 推进，未使用虚拟时间。加载使用三种原始离线文件，独立打开，启动顺序轮换。合并包同时包含 A/B 与对照界面，不作为单版开销。',
'- 分布的 P95 使用向上取整的第 95 百分位。统计由本目录的 measurements.json 生成，原始帧和逐秒轨迹均保留。summary.json 汇总全部样本、每轮与每机位的指标。数值四舍五入。',
'',
'## 动态路线',
'',
'从断渠伤兵开局连续向前匍匐，E 细看，向左转头后转回，收回细看、起身、继续前进再蹲下。起点为游戏真实初始位置，没有传送。采集前 60 步用于预热，每轮测约 10 秒。完整 AI、场景、动画、阴影和 HUD 均运行。每轮所有按键与转头的模拟步相同，逐秒核对位置、姿态、细看状态与六名 NPC。'+note+events,
'',
'| 项目 | A | B | 相对变化 |',
'| --- | ---: | ---: | ---: |',
'| rAF 平均 FPS | '+sm(a.dynamic.fps,b.dynamic.fps)+' |',
'| rAF 帧间隔中位 ms | '+sm(a.dynamic.time.median,b.dynamic.time.median)+' |',
'| rAF 帧间隔 P95 ms | '+sm(a.dynamic.time.p95,b.dynamic.time.p95)+' |',
'| 游戏帧 CPU 提交中位 ms | '+sm(a.dynamic.cpu.median,b.dynamic.cpu.median)+' |',
'| 游戏帧 CPU 提交 P95 ms | '+sm(a.dynamic.cpu.p95,b.dynamic.cpu.p95)+' |',
'| 绘制调用均值 | '+sm(a.dynamic.calls.mean,b.dynamic.calls.mean)+' |',
'| 三角面均值 | '+sm(a.dynamic.tris.mean,b.dynamic.tris.mean)+' |',
'| 超过 25 ms 的帧间隔 / 全部间隔 | '+a.dynamic.gapsOver25+' / '+a.dynamic.time.n+' | '+b.dynamic.gapsOver25+' / '+b.dynamic.time.n+' | — |',
'| 三轮有效观测时长 s | '+n(a.dynamic.duration/1000)+' | '+n(b.dynamic.duration/1000)+' | — |',
'',
'动态 FPS 为有效帧间隔数除以 rAF 时间跨度，只统计实际提交了游戏帧的回调。CPU 提交时间包括模拟、HUD 与绘制命令提交，不单列 GPU 时间。显示器实际呈现帧和输入延迟未测。该路线未穷尽院内搜索和战斗高负荷情况。',
'',
'## 固定机位渲染',
'',
'每轮每版六个机位先预热一遍，再以 ABBA BAAB 或相反顺序交替渲染，每机位每版每轮留四次样本。计时为 renderer.render 开始到 gl.readPixels 同步回读中心一个像素结束，包含阴影、提交与同步开销，排除 AI 和界面。同步读回时间不能换算成实机 FPS。绘制调用与三角面均为 Three.js 主渲染通道计数。',
'',
'| 机位 | 每版样本 | A → B 中位 ms | A → B P95 ms | A → B 绘制调用 | A → B 三角面 |',
'| --- | ---: | ---: | ---: | ---: | ---: |',
...[...a.perView,a.static].map((v,i)=>{
 const w=b.perView[i]||b.static;
 return '| '+(v.name||'合计')+' | '+v.time.n+' | '+both(v.time.median,w.time.median)+' | '+both(v.time.p95,w.time.p95)+' | '+both(v.calls.mean,w.calls.mean)+' | '+Math.round(v.tris.mean)+' → '+Math.round(w.tris.mean)+' |';
}),
'',
'| 轮次 | A → B 固定中位 ms | A → B 固定 P95 ms | A → B 动态 FPS | A → B 动态 P95 ms |',
'| --- | ---: | ---: | ---: | ---: |',
...a.rounds.map((v,i)=>{let w=b.rounds[i]; return '| '+(i+1)+' | '+both(v.static.time.median,w.static.time.median)+' | '+both(v.static.time.p95,w.static.time.p95)+' | '+both(v.dynamic.fps,w.dynamic.fps)+' | '+both(v.dynamic.time.p95,w.dynamic.time.p95)+' |';}),
'',
'## 本地包体、载入与内存',
'',
'| 独立包 | 字节 | 首个 WebGL 绘制后 rAF ms | 页面就绪 ms | load 结束 ms | 强制回收后 JS 堆 MiB |',
'| --- | ---: | ---: | ---: | ---: | ---: |',
...Object.keys(raw.artifacts).map(k=>{let q=result[k].startup;return '| '+k+' | '+q.bytes+' | '+n(q.first.median)+' | '+n(q.ready.median)+' | '+n(q.loader.median)+' | '+mi(q.heap.median)+' |';}),
'',
'三次新页面导航的中位值，系统文件缓存和 Chrome GPU 程序缓存未清空。首帧代理值为首个 960 × 540 WebGL 绘制后第一个 rAF 回调，实际显示扫描时刻未测。单页就绪以加载提示隐藏为准，对照页以主页面 ready 信号为准。load 可早于异步绘制。内存仅为启动取样后经 CDP 回收的 JS 堆，包含同进程执行环境，未计显存、驱动缓冲及系统峰值。',
'',
'对照页每轮从 B 启动，随后连续点击切换 10 次。首次创建 A 的切换中位延迟 '+n(result.AB.toggle.first.median)+' ms，后续 27 次复用时中位 '+n(result.AB.toggle.later.median)+' ms。计时从点击开始至 rAF 回调观测到目标版本为止，未计显示器扫描。两版同时驻留后强制回收的 JS 堆中位 '+mi(result.AB.toggle.heap.median)+' MiB。已检查首个有效绘制及每组切换后两幅画布的实际像素尺寸。静态比较使用独立启动时的场景，B 入口初始敞开。对照菜单 B 展示闭门，当前可见面数可能不同。',
'',
'## 重开及稳定性',
'',
'两版各重开 10 次，每次从断渠新游戏推进至 11340 步，合计每版 113400 步，相当于每版 63 分钟的 30 Hz 模拟。采用加速模拟，只在关键时刻渲染。实际长时间游玩耐久性仍待验证。每轮均验证装车 12 袋、伤员安置和两名敌兵离院。B 每局前另设一次蓝箱交互，轮换覆盖掀盖中断、翻找中重开、搜索成功再重开。对每一局结束后的场景资源、监听器和回收后 JS 堆取样。第 3 局到第 10 局结果如下。',
'',
'| 版本 | 场景节点 | 几何 | 纹理 | 程序 | 监听器 | 存储键 | 强制回收后 JS 堆 MiB |',
'| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
...['A','B'].map(k=>{const t=result[k].stability,q=t.resources;return '| '+k+' | '+[q.nodes,q.geometries,q.textures,q.programs,t.listeners,q.saves,mi(t.heapFirst)+' → '+mi(t.heapLast)].join(' | ')+' |';}),
'',
'上述资源数量各自在第 3 至第 10 局保持稳定，B 回到暂停后 GSAP 全局时间线无残留子节点。堆的差额含运行时缓存，不据此排除缓慢泄漏。逐次记录见 stability-A.json 和 stability-B.json。',
'',
'## 复核',
'',
'在完整工程根目录设置 PLAYWRIGHT_PATH 和 CHROME_PATH 后运行。原始报告可能被新测量覆盖，请在副本上执行。',
'',
'~~~text',
'node perf/stability.cjs',
'node perf/measure.cjs',
'node perf/check.cjs',
'node perf/summarize.cjs',
'~~~',
''
].join('\n');
fs.writeFileSync(path.join(out,'PERFORMANCE.md'),s);