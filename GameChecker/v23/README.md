# Game Checker 2.3　动态接触和视角

先在未修改的 R8 上复现滑移和卧姿遮挡。独立出题者先公布题集摘要，之后锁定检测器，再评分。冻结集合在 frozen.json。评测后出现的漏报保留原样。实际问题的修复放在 Campaign/r82 内。

## 重建和独立复测

在游戏仓根的 PowerShell 中执行。所有游戏和报告使用新批次，重复执行时修改标签。正常模式发现问题返回 1。控制模式仅接受原版 R8 的散列，要求能重现指定失败，成功返回 0 时报告仍写 pass=false。输入、探针或覆盖率异常返回 2。

~~~powershell
py -3 -I -B -X utf8 Campaign/build.py --r82 --label review82
$dir = '.m9-work/runs/campaign-review82'
node --test GameChecker/v23/*.test.mjs Campaign/tests/r82-legs.test.mjs
node GameChecker/v23/scan.cjs "$dir/R8.html" --control --report
node GameChecker/v23/scan.cjs "$dir/Homeward.html" --report
node GameChecker/v23/drape-scan.cjs "$dir/P4.html" --control --report
node Quality/qa/r82-motion.cjs "$dir/Homeward.html"
node Quality/qa/r82-slope.cjs "$dir/R8.html" --control --report
node Quality/qa/r82-slope.cjs "$dir/Homeward.html" --report
node Quality/qa/r82-load.cjs "$dir/Homeward.html" --report
node Quality/qa/r82-load.cjs "$dir/Homeward.html" --pain 1 --report
node Quality/qa/r8-compare.cjs "$dir/compare.html"
node Quality/qa/r82-review.cjs "$dir/R8.html" "$dir/Homeward.html"
~~~

最后一条命令生成随机编号的双版连续帧。评审者只看 A 和 B 的 JPG。等评语提交后再读取 record.json 揭盲。用下面的命令把匿名批次重新按版本排列，生成可离线查看的 MotionReview.html。批次名使用上一步实际输出目录的最后一段。

~~~powershell
$batch = Read-Host '输入 dynamic- 开头的批次名'
node tools/motion-review.cjs $batch
node tools/qa-run.cjs Quality/qa/r82-offline.cjs
~~~

独立副本测试重新构建两个版本，在同一浏览器上下文内写入不同进度，刷新后复核原始存档和旧版本命名空间。随后检查全部 19 组动作回放。游戏测试只允许使用仓内受控无头 Chromium 与临时上下文，错误即停。未验证系统指针锁或真实设备输入。

追加的 r82-slope.cjs 独立运行 114 帧坡面换姿与环视。它依赖冻结的三角形和投影检测器，单独返回 geometry 与 projection。退出码只衡量采样是否有效以及三维接触是否符合预期，projection=review 仍需查图。R8 在 drop-10 和 drop-11 真实相交，首轮 31 帧未包含这两帧。R8.2 的坡面环视仍有 31 帧投影告警。

## 规则、输入和观测边界

| 模块 | 输入和判定 | 不足 |
|---|---|---|
| gait.mjs | 每只脚跟和前掌使用固定材质点的世界坐标，Y 是相对接触面的净空。连续接触不超过 12 mm 时，水平累计偏离起点超过 36 mm 报滑步。下穿超过 8 mm 报穿地。双足同时离地超过 25 mm 持续至少 2/30 秒报失去支撑。 | 针对走和抬运。跑跳要单独标明腾空意图。洗衣房适配器按可见水平箱面采样鞋底顶点，不能证明任意曲面或三角形内部的接触。 |
| sight.mjs | 输入世界空间三角形、投影视图矩阵与视口。先测三维几何，再在齐次空间裁剪、逐像素测深度。脸部投影重叠达到 2.5% 或枪口投影至少 4 像素且重叠达到 25% 时复核。 | 单独报告枪在前方实际挡脸的比例。两物体的投影不包含整套场景遮挡、地形、镜头淡出和 HUD。画面缺失与有效无风险分开。 |
| drape.mjs | 输入 Y 向上的覆盖物三角网格，在 41 × 41 的水平网格按竖向交点估计材料厚度，相邻表面距离按占地包围盒面积平方根归一化。超过 55% 或恰为 55% 的采样柱厚度大于 0.1，且平均厚度大于 0.1 时复核。 | 仅测厚实体。开放单层、反向悬垂和部分尖锥体需要额外材料或支撑语义，不据此认定美术合格。 |
| stage.mjs、各 scan 入口 | 项目角色和零件名只用于提取几何及镜头。双人路线每秒 30 帧，连续执行起步、横移、斜退、驻足、前移、侧转、反向、过缝、收步。序章按键鼠实走，读取渲染后的世界矩阵。 | 双人路线使用实际游戏模块和给定位置序列。连续通关另用 campaign-field.cjs 从正常入口实走。 |
| v22、r82-load.cjs | 保留旧的握持、穿插及形体检测。双人专项增测握杆、掌心位置、臂长、手指与握柄、担架相对位移及收步余动。 | 角色臂长和握点等项目约束只在验收脚本中生效。 |

## 首轮盲测

~~~powershell
node GameChecker/v23/holdout.mjs --report --strict
node GameChecker/v23/holdout.mjs --tea ../LUYU_TeaLab_Work_Handoff/luyu-chajing/docs/tea-simulator/web/tea-scene.ts --report --strict
~~~

第一条包含 110 道。第二条只读指定外部项目中散列一致的轮廓数据，增加 12 道。两条严格模式均预期退出 1。常规构建检查验证能否复现已有结果，保留 blindMatched=false。

| 组别 | 相符 | 解释 |
|---|---:|---|
| 独立步态 | 11/11 | 包含 3 个证据不足样例 |
| 独立几何和投影 | 9/9 | 包含 3 个证据不足样例 |
| 布料 | 6/10 | d06 水平刚性平片、d07 斜平片、d08 反向垂坠、d09 七边双锥漏报 |
| 拾潮 · 贝灯港投影 | 32/32 | 按船体、礁石和两视角记录重建，检测投影关系 |
| 拾潮 · 贝灯港位移 | 48/48 | 24 条不同位移轨迹各派生一条正常与一条滑步轨迹，双足为合成输入 |
| 陆羽茶境 | 12/12 | 6 条旋转体轮廓派生两种相对位置，未运行茶境整局 |

共 118/122 相符。六项正确识别证据不足，余下有 47 个真阳性、65 个真阴性、4 个假阴性、0 个假阳性。同源轨迹之间存在关联，不外推到任意 3D 项目。首轮分数禁止用调参后的成绩替换。新判据需要另出独立保留题。

## 本地并行进度

~~~powershell
node tools/agent-board.cjs example-run init
node tools/agent-board.cjs example-run root run '核对原版'
node tools/agent-board.cjs example-run root check '复测原版'
node tools/agent-board.cjs example-run snapshot
~~~

打开生成目录中的 AgentBoard.html。每名参与者用自己的任务标识上报 run、check、fix、done 或 block。浏览器每 4 秒重读同目录的追加日志。页面记录实际事件和更新时间，不自动推测进度，也不会打开多个桌面窗口。收尾时执行一次 snapshot，生成带有时间条和任务筛选的单文件 AgentHistory.html。历史记录嵌入文件，可独立查看。
