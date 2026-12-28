# 归途 · 双溪河的第一夜　D2.4-A / B

2026-12-28　离线评审候选，未提交、未部署。建议先试玩，再打开 QA.html 查看路线与剧透。

## 试玩

- 用 Chrome 或 Edge 打开 dist/river.html。首次选「从断渠醒来」可走完整的院落至北岸段。「仅走两岸」直达旧渡口，看地形选路。「断桥试走」只用于核对西桥上层损坏后的可走区域。M 可暂停并换入口。三个入口各自保存。文件位置和浏览器会影响本地存档可用性。
- dist/yard.html 只看 D2.4-A，沿用横路结束。M71/dist/Anim-War-Motion-AB.html 是冻结的 M7.1，选 B 看之前的修复版。D2.4 的 A、B 是开发阶段，和旧版动画对照的 A、B 含义不同。新旧候选不互相读写存档。
- WASD 走，鼠标拖动或方向键转头，Shift 跑，Z 趴下或起身，C 蹲，Q 急卧，E 细看，F 互动，T 等候或中止，M 手记，B 包扎，R 压住伤口，右键或 X 瞄准，空格开火。不开枪、不拿东西也能到北岸。接近教堂外岔口按 F 可回顾，允许折返。

## 来源与边界

[Anim-War / m7.1](https://github.com/yixuanqi/Anim-War/tree/7eea0b8d1696fe922c11d67ccc2b891f61566f1a/m7.1) 为唯一基线。M71 目录保留原始文件树和清单。根目录的 baseline.json、compose.py 是 M7.1 继承的历史 M6 来源记录和旧构建工具，不能用它们重置 D2.4。仅使用 make.py 生成候选。design 内为剧本、手册 v0.3、地图册及 M7.1 评审。游戏脚本在 game，骨骼与动作检查在 motion，tests 和 review 保留基线工具接口。

本次止于 D2.4-B。两个桥头岗用于测观察、遮挡、通行和退路。护送、班次交接、真实车队过桥与返程、自然时刻桥损、屋内过夜与烟火、教堂室内和救人后续均未作为本版内容交付。没有用时间跳转、隐形钥匙或发车结果替代它们。纱布留给伤员只扣一次真实库存，不判善恶，不预告后续报偿。

## 重建与验证

在解压的 D24 目录内运行。建议解压到短路径。仅重建单页需要 Python 3。复测环境是 Python 3.13、Node 24、Chrome 159、playwright-core 1.62.1、FFmpeg 9。需能解析 playwright-core，或将 PLAYWRIGHT_PATH 指向模块根目录。CHROME_PATH 指向 Chrome 可执行文件，FFMPEG_PATH 供旧工具使用。旧测例的默认路径为 Windows，使用其他平台前需核对。测试产出会覆盖同名专项记录，请留存原始压缩包并在副本中复跑。

~~~powershell
py -3 -B make.py
py -3 -B qa/protect.py yard --label repeat1
py -3 -B qa/protect_check.py repeat1-yard
py -3 -B qa/protect.py river --label repeat1
py -3 -B qa/protect_check.py repeat1-river
node qa/yard24.cjs --red
node qa/yard24.cjs dist/yard.html yard
node qa/yard24.cjs dist/river.html banks
node qa/role.cjs dist/river.html
node qa/layers.cjs
node qa/continuity.cjs
node qa/walk.cjs
node qa/compare.cjs
node qa/compare.cjs goal
node qa/compare.cjs cold
node qa/compare.cjs dry
node qa/issues.cjs
node qa/launch.cjs
node qa/views.cjs
node qa/frames.cjs
node qa/frames.cjs --full
~~~

每个 protect 标签只能用一次，详见 qa/protect.md。回归临时目录是同级 D24-track。旧断言原样诊断与适配后结果分别保存。M71 的 sha 清单应有 1,009 项。候选应与 SHA256SUMS 中的两份 dist 摘要一致。历史对照的命令与计数见 evidence/legacy。P3.5.3 和 L10 是独立的旧工程，此包只含它们的复测记录。

## 恢复进度

- 本次验收以 evidence/protection/release-yard 及 ferry-river 下的 verified.json、fixtures.diff 和各项日志为准。evidence/M71 是旧问题反例。evidence/yard、banks、candidate 为本次结果，含原始成功与失败输入。w1–w5、c1 和 replay-check 是调试期的失败或中间对照，不参与通过数。
- evidence/pilot 是首次盲测的早期快照。evidence/blind/R* 每组含入口、散列、逐次输入和画面，endR* 是修改后的机械复放。新会话可运行 node qa/play.cjs trial01 chapter 或将 chapter 换为 shore。输入 start，然后用 w:2400、z、1100、ArrowLeft:500 等操作，quit 离开。每次使用新的编号。node qa/replay.cjs R1 R2 可在新候选复放，使用未占用的 REPLAY_LABEL 前缀。输入间暂停读图，不能等同真人操作、听辨或重复盲测。
- 先保留本候选，再决定是否扩区。优先复看玩家何时看清递水、何时相信木桥上层能保护自己。保持绕行、过桥后撤回、路单非通行证和同一局的安全点。未确认前不要替换任何线上版本。
