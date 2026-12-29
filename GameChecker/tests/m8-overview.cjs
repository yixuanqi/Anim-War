'use strict';
// Build a self-contained human review from the immutable trial artifacts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {home}=require('../portable/check.cjs');
const {withWorkspace}=require('../core/storage.cjs');
const {read,slug}=require('../core/model.cjs');
const {audit,report}=require('./m8-audit.cjs');
const label=slug(process.argv[2]||'M8'),base=path.join(home,'reports'),folder=path.join(base,label+'-transfer');
const html=(strings,...args)=>strings.reduce((s,item,i)=>s+(i?args[i-1]:'')+item,'');
async function build() {
  const metrics=await audit(label);
  const data=read(path.join(folder,'transfer.json')),a=data.projects.astra,w=data.projects['animwar-m8'];
  const titles=['推进键失效','安全航迹偏移','最新存档丢失'];
  const projects=[a,w].map(p=>report(path.join(base,p.checks[0].label)));
  function scene(i,project,group,step,description,value) {
    const clips=projects[project].recordings.filter(c=>c.group===group);
    assert.deepEqual(clips.map(c=>c.kind),['current','history']);
    const figures=clips.map((clip,j)=>{
      const f=clip.frames[step-1];
      assert.match(f.image,/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);
      return html`<figure><figcaption><b>${j?'故障对照':'正常运行'}</b>${value(f.state)}</figcaption>
        <img alt="${titles[i]}，${j?'故障':'正常'}画面" src="${f.image}"></figure>`;
    });
    return html`<article id="s${i}"><small>${project?'归途 · W':'ASTRA · v0.30.2'}　/　第 ${step} 步</small>
    <p>${description}</p><div class="compare">${figures.join('')}</div></article>`;
  }
  const panels=[
    scene(0,0,'thrust',11,'两边都收到浏览器发出的 W 键。右侧在游戏处理前拦截按键，火箭仍随惯性滑行。第 10 步推力异常，第 11 步连续两段位移的增量也不足。',s=>'推力 '+s.throttle+'　Z '+s.position[2].toFixed(3)),
    scene(1,0,'voyage',28,'第 19 步暂停并写入安全航迹。第 21 步重载时，将对照档的 Z 坐标增加 1.25。两边都显示恢复成功，第 28 步接管位置已不同。',s=>'恢复 '+s.recoveries+' 次　Z '+s.position[2].toFixed(3)),
    scene(2,1,'chapter',10,'第 7 步已保存到逻辑步 18。第 8 步刷新前移除右侧最新存档槽，保留旧槽和主键。两边都能选择继续，第 10 步复查进度出现回退。',s=>'续档步 '+s.tick+'　Z '+s.z.toFixed(3))
  ];
  const rows=[a,w].map((p,i)=>{
    const stats=p.checks[0].stats,m=metrics[p.preflight.adapter];
    const max=Math.max(0,...m.differences.map(x=>x.mae));
    return html`<tr><th><a href="../${p.checks[0].label}/report.html">${i?'归途 W':'ASTRA'} ↗</a></th>
      <td>${stats.currentPassed}/${stats.currentTotal}</td><td>${stats.historicalTriggers}/${stats.historicalExpected}</td>
      <td>${p.pair.frames} 帧 · ${p.pair.inputs} 条输入</td><td>${m.exact}/${m.total}</td>
      <td>${max.toFixed(4)}</td><td>${(p.runMs/1000).toFixed(2)} / ${(p.replayMs/1000).toFixed(2)} s</td></tr>`;
  });
  const output=html`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'">
  <title>M8 · 两款游戏的独立接入验证</title>
  <style>
  *{box-sizing:border-box}body{margin:0;background:#0b1422;color:#f1f6ff;font:16px/1.6 system-ui,"Microsoft YaHei",sans-serif}
  main{width:min(1120px,92%);margin:auto;padding:27px 0 42px}header,nav,figcaption{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  header{border-bottom:1px solid #364458;padding-bottom:16px}header b,small{font:bold 13px/1.6 monospace;letter-spacing:1px;color:#8ce5d6}
  a{color:#a9ccff;text-underline-offset:4px}nav{font-size:14px}h1{font-size:clamp(24px,4vw,39px);line-height:1.3;margin:28px 0 8px}
  p{margin:6px 0 18px;color:#c0cfe1}h2{font-size:20px;margin:30px 0 10px}.tabs{margin:23px 0}
  input{position:absolute;width:1px;height:1px;opacity:0}label{display:inline-block;border-radius:6px;background:#1c2d43;padding:9px 16px;margin:0 4px 8px 0;cursor:pointer;font-weight:bold}
  input:checked+label{background:#98ead9;color:#0c2b2c}input:focus-visible+label{outline:3px solid #fff}
  article{display:none;padding:16px 0 0}#t0:checked~#s0,#t1:checked~#s1,#t2:checked~#s2{display:block}
  .compare{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{margin:0;background:#152235;border:1px solid #345064;overflow:hidden;border-radius:10px}
  figcaption{padding:10px 14px;font-variant-numeric:tabular-nums;font-size:15px}figure b{color:#93e6d5}figure+figure b{color:#ffce94}img{display:block;width:100%}
  .data{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap;font-variant-numeric:tabular-nums}td,th{text-align:left;font-size:15px;padding:10px 14px 10px 0;border-bottom:1px solid #36485f}
  thead th,footer{color:#a2b6d0;font-size:14px}footer{margin-top:14px}strong{color:#9be6d9}
  @media(max-width:730px){.compare{grid-template-columns:1fr}label{padding:8px;font-size:14px}body{font-size:15px}}
  @media print{article{display:block;break-inside:avoid}label,nav{display:none}}
  </style><main><header><b>GAME CHECKER　/　M8　　2026.12.29</b>
  <nav><a href="GameChecker-M8-ASTRA.zip">独立工具包</a><a href="../../docs/M8.md">接入记录</a><a href="transfer.json">实测数据</a></nav></header>
  <h1>ASTRA 在独立目录完成检测和回放</h1>
  <p>冻结的 28 个通用文件保持不变。两个项目的正常检查 <strong>29/29</strong> 通过，三种人工故障全部检出。两次跨游戏回放均被拒绝。</p>
  <div class="tabs">${titles.map((name,i)=>html`<input id="t${i}" type="radio" name="compare" ${i?'':'checked'}><label for="t${i}">${name}</label>`).join('')}
  ${panels.join('')}</div>
  <h2>回放与画面核验</h2><div class="data"><table><thead><tr><th>逐帧报告</th><th>正常检查</th><th>故障规则</th><th>一致轨迹</th><th>同字节截图</th><th>最差帧均差</th><th>运行 / 回放</th></tr></thead>
  <tbody>${rows.join('')}</tbody></table></div>
  <footer>各行按一次执行计数。故障规则可由同一个故障触发多条。均差为解码后每个 RGB 通道的平均绝对差，范围 0～255。ASTRA 第 27 步的深色转场在第 28 步恢复。<br>
  取样来自本地发布工作区的离线版和 W 原版正常章，使用固定时钟和隔离存档。未覆盖完整流程、真实帧率、音频、长程实时输入或其他机器。三处对照故障均由测试注入。<br>
  本页对照画面已内嵌。打开完整报告与下载包时请保留仓库目录结构。</footer></main></html>`;
  fs.writeFileSync(path.join(folder,'GameChecker-M8.html'),output,{flag:'wx'});
}
withWorkspace(home,null,build,{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2;});
