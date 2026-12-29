# 《归途》本地接续记录

## 2026-12-29 · R6.6–R6.8 本地候选，等待真人舒适度验收

[独立页](D24R68/dist/river.html) · [R6.5 同局对照](D24R68/dist/compare.html) · [D24R 同局对照](D24R68/dist/classic.html) · [变化与时序](Quality/R6.8-focus.html) · [逐帧与录像](Quality/R6.8-report.html) · [验收与恢复](Quality/docs/R6.8-acceptance.md) · [缺陷表](Quality/DEFECTS.csv)

- 当前工作副本 D24R68，HEAD 6b24650，普通页 12deae50d0765e02，最近版对照 036ed5e65dcd2a71，原版对照 74963a310f90ac87。D24R 9a92351729e596f2、D24R6 1d203ee1c013127a 和 Game Checker 1.1.0 c7da5c495d3b846b 保留。归档重建一致。无提交、推送、部署或美术仓改动。
- 第一个长帧构图反例是 83.2 ms 间隔的举枪。限制非碰撞构图步长，保留输入直达。树前 C08-turn 残差峰 0.849 → 0.150 m，炉管加入镜头净空。首轮新档 A 第 8–9 组树下暂隐后补低枝处理，B 第 5 组细看头盔遮挡后补取景框局部淡化。提示和字幕复测 28/28。
- 第三轮仅更换细看框的构造和绘制。对照 42dc4336 与终版，横竖切换时有 4 帧时序差异，原始差异仍保留。旧 M71 节点没有 insertAdjacentHTML，保留首次失败后只在隔离适配副本补齐，未改动历史版本或保护阈值。
- 15 组、7 类，257 段、92,182 帧，专项硬门槛越界 0。诊断告警 111 → 124。保留开箱差异和无效起点。旧断言 1,633/1,696，18 失败、45 未决，旧保护器与完整兼容检查未通过。新语义诊断 43 项单列。九名独立试玩者分三轮，前两轮四局延长。第二轮与终版各三对同任务对照。真人舒适度仍待确认。
- D24R、R6.5、R6.8 第二轮各跑六场景 20 分钟，第二轮与终版各跑普通章 20 分钟。角标改为实线后，三次冷启动首次 E 附近的最大间隔均为 16.8 ms。终版 72,020 帧仅西木桥预警后一次 83.4 ms，近景网点与低枝暂隐仍存在。下一步先真人确认舒适度，AW15、16、22、23、29 保留。普通页使用独立 d24.r68，切回旧页即可恢复，不需动旧存档。

## 2026-12-29 · R6 相机与防晕专项已规划，待开发

[R6.0–R6.5 开发与自验任务书](Quality/docs/R6.md) 以 D24R 为冻结对照，列出三姿态自由观察、举枪、连续避障、动作镜头和舒适度验收步骤。当前 HEAD 为 `6b24650`，普通页 `9a92351729e596f2`，W/R 对照页 `58a3e6d9905c9c03`，Game Checker 1.1.0 冻结树 `c7da5c495d3b846b`。

本次仅写任务书和接续入口。旧壳 B=R 的向右 8 px × 88 次探查只作复现线索，首个正式失败输入待 R6.0 采集。未修改游戏或 Checker，未跑 R6 验收，未作真人防晕结论。可直接沿用下方 R5 候选。R5 清单中的两份根文档对应当时快照，核对旧内容可读 `6b24650`，不回填历史清单。获开发授权后先执行 R6.0。

## 2026-12-29 · R5 已验收，D24R 为当前本地候选

[可视化复核](Quality/report.html) · [R5 验收](Quality/docs/R5.md) · [全项目缺陷](Quality/REPORT.md) · [独立试玩](Quality/PLAYTEST.md) · [当前计数](Quality/R5.json)

- 仓根 AnimWar，main 基于 e34da5c，保留开始前的全部未提交内容。当前是 D24R/dist/river.html，SHA256 为 9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe。Game Checker 1.1.0 冻结树 c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8。W、TPS、D1 只作对照。以下旧记录按当时阶段保留。
- 本轮只更新 Quality 验收调度、报告与证据、GameChecker/reports 下独立批次和根目录进度、路线图。未改游戏源码、交付单页、冻结核心、玩家存档和美术仓。未暂存、提交、推送、部署。全程使用受控无头 Chromium 和页面虚拟输入，未占用真实键鼠。
- 工具 128/128，虚拟指针锁 TPS 和 R 各 32/32。完整复扫 D24R 通过 1,704/1,707，AW01–13 均回归通过。追加 AW14 P3 加载第 0 步标题仍为 TPS，AW15 P2 新档 B 后 T 等候 17 次到 00:16 仍见太阳，AW16 P3 井台 18:43 两车八个轮组与底盘分离，证据在 Quality/evidence/R5-axle。没有确认的在途 P0、P1。
- 初次 R5-m6 和 R5-sweep 因上一用例虚拟锁残留触发初态守卫，保留无效记录。仅在临时适配器完整序列间释放虚拟锁，R5-v2-m6 与 R5-v2-sweep 从零重跑。2,756 条原输入中 156 条原异常均未命中，三条弹药差异以授权和拒绝对照定位。直接机械重放 A/B 在第 1 条点击、C 在第 2 条 M 开始偏离，后续按原始试玩截图判断。
- R5-view 连续 1,201.705 秒，72,102 个间隔，60 FPS，P95/P99 均 16.8 ms，无 ≥80 ms 长帧、页面错误或崩溃。独立短测 92 秒。A、B、C、F、G 五人新档共 344 张图，三人木桥两人浅滩，均在桥损前过河且未主动开枪。未验证真人感受、原生锁鼠、手机实机、自然晚到后改道、独立雨雪与小时级显存。
- 恢复时先读 Quality/docs/R5.md，保留 Quality/evidence/R5-*、Quality/logs/R5-* 和 GameChecker/reports/R5-* 的相对路径。仓根只读运行 node Quality/qa/r5-extra.cjs verify 及 node Quality/qa/verify.cjs R5 --read-only。后者应打印 1704/1707 并返回 1，对应三项开放问题。不要重写旧批次。可继续本地缺陷修复和体验验证，发布及 D2 仍暂停。

## 2026-12-29 · Game Checker M8 跨项目验证与交付

- 本地 main `e34da5c`。冻结 28 个通用文件，摘要 `2212567cb92858cc014d4accd245b6af6632901e3384ce6e887b01beca51a646`。只改 GameChecker 与仓根进度、路线图。ASTRA 开发仓当前不可读，采用本地发布工作区 v0.30.2 离线单页 `901cc0ab`。W 正常章 `ce75d205` 在隔离目录由原版材料重建。D1 与 TPS 只读快照核验通过。未改游戏、真实存档和美术仓，未暂存、提交、推送或部署，D2 暂停。
- [双项目对照](GameChecker/reports/M8-transfer/GameChecker-M8.html) · [交付包](GameChecker/reports/M8-transfer/GameChecker-M8-ASTRA.zip) · [完整接入与复测记录](GameChecker/docs/M8.md)。解压在仓库外，Node 读取原仓、源单页及本机参考 Playwright 均被限制。实际运行、回放、只带证据与通用层的独立复核通过。ASTRA 正常 24/24，两种注入命中 4/4。W 正常 5/5，注入命中 1/1。两方向交叉回放均按预期拒绝。模板另验正常 3/3、故障 1/1。
- 首次漏报来自 ASTRA 拦截 W 后仍有惯性。第 10 步推力为 0，第 11 步已前进 0.115，旧距离阈值仍通过。改为同时核验相邻等时段位移增长后复测命中。航迹偏移首次出现在第 21 步，W 最新槽丢失首次出现在第 8 步。均为隔离注入。原始及回放轨迹字节一致，截图有小幅差异。自动化 123/123。未验异机、外部资源、长期实时回放、完整剧情或全部专项迁移。
- 恢复执行 `node GameChecker/tests/m8-audit.cjs M8`，完整重跑使用 [M8.md](GameChecker/docs/M8.md) 的新标签命令。M8 检测阶段结束，既有游戏问题均未修复。下一步为《归途》统一复扫、合并重复问题和制定修复顺序，保留原始失败证据。

## 2026-12-29 · Game Checker M7 独立试玩与设计评估

- 工作副本 main `e34da5c`。只改 GameChecker 与仓根进度、路线图。登记隔离副本重建 W 正常章 ce75d205，未叠加 M3 修复。没有改动游戏代码、单页、玩家档、冻结版本或美术仓。未暂存、提交、推送或部署。**游戏问题等检测工具 M8 全部完成后再统一修复。D2 保持暂停。**
- [M7 报告](GameChecker/reports/M7-final/report.html) SHA-256 为 `a10bf29f0b8553cb593b2f571d488da84247ccba50d48af2f498f635090fa10c`。三位独立 Agent 各自从隔离空白新档出发，保留 150 张画面、按键与选择理由。A 等到 19:08 桥裂后冲过木桥，到北岸因上限截断。B、C 从浅滩过河，自然停在教堂外。第二轮九次预判已锁定。三人都没有预判到水中站立仍耗精力，打开家书对照实测水中 72 → 59、岸上 74 → 81。设计假设和反例见 [M7.md](GameChecker/docs/M7.md)。
- 16/19 项证据与规则检查通过，执行错误 0，三项失败归为两处界面问题。首个现场为 A 图 14–17。伏姿按 F、按 C 后提前操作，再次按 F 开箱时旧提示仍在。原输入三轮第 1280～1283 步重叠，立即重按三轮第 1232～1251 步重叠，改等时等待后 0/3。原版 41,216 毫秒开盖 9% 正反例另验。B、C 发现教堂外版本与标题页不一致，原版读档按 F 复核 3/3，TPS → D1。
- 真实键鼠长序列的机械复放发生路线分歧。B 仅用前 10 图校准后，其余 33 图仅两张字节吻合，结尾仍偏离。采用首轮原始记录，不以复放覆盖。未测真人、听觉、连续实时输入或回访。自动化 117/117，离线复算六组，176 次图像检查、四段短片和四种页面宽度通过。M5、M6 归档及 D1、TPS 快照复核通过。
- 恢复先运行 `node GameChecker/tests/m7-evidence.cjs M7-final` 和 `node GameChecker/adapters/animwar-m7/box.test.cjs M7-box M7-box-release`。归档命令 `node GameChecker/cli.cjs verify --from M7-final` 预期退出 1，保留原始失败。下一步为 M8 跨项目验证与交付，本轮未启动。

## 2026-12-29 · Game Checker M6 未知组合探索与故障注入

- 工作副本为本地 main `e34da5c`。W 正常章 ce75d205 在登记目录用 TPS 加 W 覆层重建，未叠加 M3 补丁，TPS 正常章 35ec6dc4 为对照。仅更新 GameChecker 和仓根进度、路线图。未改游戏、玩家档、冻结版本或美术仓，未暂存、提交、推送或部署。**游戏问题等检测工具 M8 全部完成后统一修复，D2 继续暂停。**
- [M6 最终报告](GameChecker/reports/M6-final/report.html) SHA-256 为 `b8054cca911b469450b2e3c8b22a897348b52f69e229cbe13ed799fdfd61bda6`。两版各 47/49，共 94/98，执行错误 0。四项失败为两版探索与真实键盘重复检出 M3 旧渡口告示牌重叠。本轮未发现新的独立缺陷。
- 首个失败是两版固定第 5 条的第 58 步。自动探索第 58 条的第 40 步首次命中。第 1518 条由 64 步缩为 22 步，各版在三个新上下文逐步复现。定向站在 (16, −30.95) 面向 π，点 Z 等 19 步，再点 Z 同时按住 W 3 步，短暂重叠后能直接后退。改为 21 步与 4 步，松 W 按 S 后第 26 步重叠，连续后退 30 步位移 0 米。重新趴下能退出。每条路线每版均有三次可信键盘复核。
- 每组 10 秒，固定与自动探索配对覆盖分别为 62/114 和 114/114，W 状态数 18 → 81、TPS 18 → 78。跨轮比对发现自动化临时激活导致鼠标锁定起点不一致，已改检测器并排除旧探索。采用 M6-free-A 与 M6-free-B 新采集，两轮范围重合的 9,304 条输入及归档观测全部一致。时序 126/126，失焦 24/24，受控故障按时检出 36/36，原样及无害变化放行 72/72。未穷举高阶组合，未覆盖所有已锁鼠标输入或手机后台。见 [M6 复核记录](GameChecker/docs/M6.md)。
- 自动化 111/111。已独立回放原始和缩减输入、真实键盘、六类故障、两处曾分歧的点击。离线复算 10 组，核验 12 张图、8 组曲线、6 个页签与四种宽度。恢复先运行 `node GameChecker/tests/m6-evidence.cjs M6-final`、`node GameChecker/tests/m6-repeat.cjs M6-final M6-free-B`，需要实跑时执行 `node GameChecker/adapters/animwar-m6/replay.cjs M6-final both check`。归档核验 `node GameChecker/cli.cjs verify --from M6-final` 保留已知游戏失败，预期退出 1。下一步为 M7 独立试玩与设计评估，本轮未启动。

## 2026-12-29 · Game Checker M5 视听与性能，游戏修复暂缓

- 工作副本为本地 main e34da5c。仅改 [GameChecker](GameChecker/README.md) 及仓根进度、路线图。W ce75d205 在登记目录以 TPS 加 W 覆层重建，未加 M3 修复，TPS 35ec6dc4 为对照。未改游戏代码、玩家档、冻结版本或美术仓，未暂存、提交、推送或部署。**按用户要求，游戏问题等检测工具 M8 全部完成后统一修复。D2 继续暂停。**
- [M5-final 报告](GameChecker/reports/M5-final/report.html) SHA-256 为 `00a15cbc545b6bbe9b6857f53038c862768bb770a51b7f0a730704a708e21212`。114/122，执行错误 0。首个失败为 320×640 模拟触屏进入落果范围后第 1 步，“蹲”遮住“好”。第 14 步窗洞提示、第 18720 步桥头预警也被遮字。同一步在桥面预警发出 240 ms 后经菜单静音，后续四段仍输出。两版均复现。预先静音实射仍触发警卫搜索。
- [W 长测](GameChecker/reports/M5-soak-W/soak.json) 强制渲染 1920×1080，连续 1202.06 秒，72,123 帧，P95 17.0 ms，最大 20.7 ms，暖机后同位置几何 475、纹理 28。两版默认画质实际渲染 1302×732，10 次重开资源计数均稳定。首次联跑 M5 有一组 CPU 采样无效，已保留错误，修正检查器采样排序后重新跑完双版本短测。实测与反序复核见 [M5.md](GameChecker/docs/M5.md)。
- 校准 12/12，自动化 88/88。已复算全部 7 组，验证离线页四种宽度、48 张图、14 段 WAV 和 235 段帧时。切页已观察到失焦及返回，未确认页面真正隐藏。未测真机、系统混音或物理扬声器，TPS 未另跑 20 分钟。
- 恢复时先执行 `node GameChecker/tests/m5-evidence.cjs M5-final`。复核 `node GameChecker/cli.cjs verify --from M5-final` 预期退出 1，保留游戏异常。下一阶段为 M6 未知组合探索与故障注入，本轮未启动。

## 2026-12-29 · Game Checker M4 复测与存档补测，D2 保持暂停

- 本地 main 为 e34da5c，保留原工作区改动。检测在 [GameChecker](GameChecker/README.md) 和登记的隔离目录执行。W 正常章 ce75d205、TPS 35ec6dc4、旧 C 410576fd。未叠加 M3 补丁，未修改任何游戏版本、玩家存储或美术仓，未暂存、提交、推送或部署。
- 全套重跑 [W](GameChecker/reports/M4-repeat-W/report.html) 和 [TPS](GameChecker/reports/M4-repeat-TPS/report.html) 各 354/355，报告 SHA-256 前缀 5b983c0f 和 b529c284。原首例为空白档第 270 步按 M 拒写主键，提示失败后仍可继续。C 两例与 6 个校准反例均命中。两版[补测报告](GameChecker/reports/M4-restore/report.html) SHA-256 为 8cca9ec0da40aaf4a352b70b4ae6ffaa3b496617ad9797611f094a1016135d52，各 36/51，执行错误 0。
- 新首例为未经改写的正常章双页同局。第 12 步按 M，另一页继续后暂停。第一页存到 66，第二页在 24、36 两次按 M 后，两槽只剩 36 和 24。每版三个独立上下文全部复现。另用指定步号刷新核实较新进度丢失。拒写恢复与跨局回顾共 6 例失败。9 种人为单字段损坏有 6 种可加载并覆盖健康备用槽。见闻与离场 22/22。
- 工具测试 73/73。两批原范围归档、补测原始观测和四个新分区核验通过。未测真正同时写入、进程崩溃、断电、真人、真机和所有剧情路径。查证运行 node GameChecker/tests/m4-restore-evidence.cjs M4-restore。复测、判据、[恢复入口与修复顺序](GameChecker/docs/M4-restore.md)均已记录。首轮 [W 报告](GameChecker/reports/M4-W/report.html)和 [TPS 报告](GameChecker/reports/M4/report.html)原样保留。后续游戏修复优先保护较新存档，检测下一阶段为 M5，本轮未启动。

## 2026-12-28 · Game Checker M4 世界、剧情、数值与存档，D2 保持暂停

- 工作副本为 [GameChecker](GameChecker/README.md)，实跑使用独立的 .m9-work 副本与无玩家数据的浏览器上下文。开始时为 `6a57b6e`，并行 W 会话推进至 `e34da5c`。复核 W `ce75d205`、TPS `35ec6dc4` 和 D1 快照通过。W 直接按覆盖层重建，未套用 M3 修复。[W 实测](GameChecker/reports/M4-W/report.html) SHA-256 为 `5e3cc784b1715445cea6973ba07ef46e405e8494e79e811192fdae81a11d8376`，[TPS 对照](GameChecker/reports/M4/report.html) 为 `a166ed190a421f7a7136231ba74340d9ccae56306908fe56e8e89831d55af514`。
- 两版各 354/355，执行错误 0。原有回归 126/126，西桥 16 组含 32 次合法恢复共 136/136，数量、人物与见闻 21/21，存档 71/72。C 版 `410576fd` 的 A06、A07 均命中。6 个注入反例另计。新增通用账目、归属、观察者证据和离线表格，适配器复用原运输、六路线、断桥、存档保护和连续性回归。
- 首个失败输入为从空白正常章推进至 270 步，只拒绝首次写入主键并打开暂停菜单。内容槽已写入，显示失败后重开开始菜单仍有「继续 · 15:43」。原版保留 `save:first-denied:commit`。仅在 QA 内存中调整首次写入顺序，存档实验 72/72，其他 15 例不变。未改正式游戏、发布页或真实存档。本轮未暂存、提交、推送或部署。
- 复测 66/66 单测，W 与 TPS 原始证据重算一致，7 个分区在 320、390、768、1366 宽度检查通过。独立 Canvas 录制与回放各 3/3。未测并发标签页、进程崩溃、断电、所有剧情记忆、真人和移动设备，未重跑此前各阶段全量保护。正式运行的登记目录已回收。早期未登记的 11 个 m4-probe 调试目录与 m4old-3BdGC9 共约 62.9 MiB，清理时工具运行中断，仍在 .m9-work 内。后续单探针也已使用登记回收机制。
- 恢复时先读 [M4 验收与复测](GameChecker/docs/M4.md)，执行 `node GameChecker/tests/m4-evidence.cjs M4-W M4` 查归档，或 `node GameChecker/cli.cjs run animwar-m4` 另起 W 实跑。固定原版应退出 1。下一步按 [计划](GameChecker/docs/M2-M8.md) 进入 M5 真实画面、UI、音频与性能，存档正式修复另行处理。

## 2026-12-28 · Game Checker 磁盘清理与巡检 P0～P2

- 在游戏仓原基线 `6a57b6e` 上开始，本轮结束前并行 W 会话已推进到 `e34da5c`。本轮只改 GameChecker 和本进度条目，未暂存、提交、推送或部署。D2 保持暂停。见 [清理边界与命令](GameChecker/README.md#磁盘空间与临时文件) 和 [工作区实现](GameChecker/core/storage.cjs)，实现 SHA-256 前缀 `82100499307c`。
- C 盘仅移除当晚核对过的四份 Git 临时副本（clone、remote、verify-main、verify-tps），总文件量 5792.9 MiB。remote 的 README.new.md 与主分支 README.md 逐字节一致。E 盘从 .m9-work 移除已完成的 M2 保护副本、M3 TPS 起身副本、M1 试跑及三个旧适配器实验目录，总文件量约 1885.2 MiB。保留报告、正式游戏、D24-track 历史记录、狼兵和 M4 在用或用途未确认的目录。并行 W 验证新建的临时克隆未清理。
- 首次检查 C 盘仅余 6.24 GiB。首次清理遇到 .git/objects 目录时间较新而停止，复查四份仅 objects 和 refs 的目录时间相同，核实无独有提交、无其他工作树、无文件占用冲突后限定清单处理。系统无法枚举所有进程的打开文件。手工移除的临时目录无法直接撤销，需要时从对应版本重新克隆或按 M1～M3 文档隔离重建。
- 每小时原巡检先执行 `node GameChecker/cli.cjs storage animwar --clean`。空间不足或读取失败时仅查进度，下次重试。复测 49/49 单测、独立 Canvas 录制与回放各 3/3，M2 保护和 M3 两份保护归档通过，M3-W-fix 归档 416/416。未重跑全量游戏保护，未实际填满磁盘。恢复时先运行不带 --clean 的 storage animwar，只核验证据可用 verify。下一步保持 M4～M8 原顺序。

## 2026-12-28 · Game Checker M3 地图可达性与 AI 感知，D2 保持暂停

- 基于游戏仓 `6a57b6e` 和并行 W 候选。工作副本为 [GameChecker](GameChecker/README.md)，另在 .m9-work 的隔离目录构建。查看 [W 原版](GameChecker/reports/M3-W/report.html)、[W 修复对照](GameChecker/reports/M3-W-fix/report.html)、[独立保护](GameChecker/reports/M3-W-guard/report.html) 和 [M3 验收与复测](GameChecker/docs/M3.md)。TPS `35ec6dc4`、W `ce75d205` 对应的起身修复候选分别为 `8a445a87`、`35c9340c`。W 修复对照报告 SHA-256 为 `65573b0376b8c75a42febc004f9bde2e9e04d7b4ad907bd56da2b187a12b2d85`。
- 首例从 (16, −30.95) 站姿朝 π 开始，1 按 Z，27 同时 Z 与 W，32 第一次与 board 重叠，53 松 W 按 S，第 82 步仍未退动。重新趴下可恢复。侧移接近 36 组中 33 组重叠，22 组普通后退为零。两份原版 381/416，使用 [预留起身净空补丁](GameChecker/adapters/animwar-m3/rise-clearance.patch) 独立构建后均 416/416，主例后退 1.536 m，36 组均能退出。只在副本改动源码，未合入 W 或 TPS。
- 旧 B 复现 37/37 条预期异常。分层通路实走 17 组，感知对照 13 组，另有 6 个故障注入。未发现直接透墙目击或足时漏看，东岗第 137 步收到查验员的消息后搜索。完整保护两候选各 28/28、297 条断言，TPS 动画 69/69，W 狼兵 27/27、坡地物件 49/49。工具单测 44/44，四份诊断报告的图层、时间线和跳转已核验。西桥南端 2 个孤立格暂未证明可由正常路线进入，未覆盖所有姿态、天气、拥挤交战或真机。
- 仓根执行 `node GameChecker/cli.cjs run animwar-m3-w` 应返回 1，`node GameChecker/cli.cjs run animwar-m3-w-fix` 应返回 0。归档对照用 `node GameChecker/tests/m3-evidence.cjs M3-W M3-W-fix`。恢复直接打开 [W 原对照](D24W/dist/compare.html) 或 [TPS](D24TPS/dist/compare.html)。下一步可将补丁纳入后续游戏候选再实测。检测工具下一阶段为 M4。本轮未改原游戏、历史版、美术仓，未暂存、提交、推送或部署。

## 2026-12-28 · D2.4-W 狼兵与坡地，本地候选

- 从游戏仓 `6a57b6e` 的冻结 TPS 正常章 `35ec6dc4` 派生 [D24W](D24W/README.md)。先打开 [离线新旧对照](D24W/dist/compare.html)。W 正常章 `ce75d205`，断桥片段 `76d96761`，对照页 `4e1c47d80505c02b5547d858861faf42355bfa08838738a96c435603facabb39`。保留 D24TPS、D1 和历史版。独立于 GameChecker 的并行工作，未改 M8，未暂存、提交、推送或部署。D2 仍暂停。
- 首个失败为 TPS 新档无输入，警卫第 1 到 8 秒站岗头部高度极差 24 mm，超过 16 mm 门限。60 Hz 下第 10 到 13 秒巡逻速度在 0 与 2.96 m/s 间跳变。第 3 个采样帧查验兵已有顶点进入棚墙。风车外阶悬空 48.8 cm。改为显示插值、分步转身、脚掌着地、侧身错让、先看后抬枪，弹迹附着枪口并修正伤员卧姿。补齐坡面物件基座，局部下延碰撞底面。没有改变 AI 感知、伤害或断桥时序代码。
- 狼兵 27 项在旧版检出 17 项失败，新版全部通过。警戒输入为玩家位于 (13.5, 4.5) 举枪，察觉、确认和开火仍在第 2、13、39 步。49 个物件离地超过 1 cm 的从 30 降至 0，低位漏射从 240 降至 0。长回放 18,980 帧检查 11 个单位和 60 个墙体或窗台碰撞盒，未再检出穿入。全套保护 28 条命令、297 条 Node 断言通过，另验 TPS 输入、运输、岗哨、连续性、动态断桥和六条原路线。独立 Agent 复查第 119 帧与晒谷院键鼠。详见本目录记录和 evidence。
- 在 D24W 运行 `py -3 -I -B -X utf8 qa/verify.py` 重建并核对归档。重跑浏览器按 D24W/README.md 创建隔离副本。恢复时打开 [TPS 原版](D24TPS/dist/river.html)。尚未覆盖所有交火路线、移动真机、长时性能和真人手感。下一步优先验证近墙交战和人群错身时显示位置与可命中范围的偏差。

## 2026-12-28 · Game Checker M2 角色与操作综合检测，D2 继续暂停

- 工作副本为游戏仓 `6a57b6e` 下的 [GameChecker](GameChecker/README.md)，在隔离目录重建和复测。打开 [M2 逐帧对照](GameChecker/reports/M2/report.html)、[验收与复现](GameChecker/docs/M2.md) 和 [独立完整保护](GameChecker/reports/M2-protection/report.html)。TPS 正常章 `35ec6dc4`，D1 `195f25ad`，C `410576fd`。主报告 SHA-256 为 `92efa41c53bac1aaa88a04e8aed0c19ea159beabec9fb29b087baf4c4356613e`。本轮未改游戏、历史版本或美术仓，未暂存、提交、推送或部署。
- 新增通用逐步监测、接触与朝向计算、独立运行对照及多异常跳转。首组 D1 输入从柴房外 (−25.3, 2.38) 朝 π/2 出发，Shift + W 起跑，第 13 步松 Shift 并按 V，14 右键，18 首次出现受阻准星与窗洞提示冲突，22 左键后漏枪。改为先松右键的斜入样本延迟 5 步开火。往返翻窗第 49 步判定跨腿不足，57 折返时镜头突转 180°。TPS 对照均通过。
- 重跑 M1 专项 246/246，历史命中 38/38。完整保护独立实跑 28/28，含 297 条 Node 断言，主报告只复核同一份结果。M2 新增状态检查 80/80、录像检查 67/67，D1 分别命中预期的 16 和 16 条，按场景与规则计数。开关监测对照 19 条轨迹共 1,628 步一致，8 段输入重放共 534 帧一致。单测 28/28，报告离线交互、录像解码、清单和 TPS、D1 快照核验通过。早期手腕跳变缺少原中间构建，另在轨迹副本中注入 0.4533 验证可检出。
- 仓根用 `node GameChecker/cli.cjs run animwar-m2` 全量复测，`node GameChecker/cli.cjs replay animwar-m2 --from M2` 重放已录制输入，`node GameChecker/cli.cjs verify --from M2` 仅核对归档。恢复时直接打开原 [TPS 对照](D24TPS/dist/compare.html) 或 [D1](D24D/dist/river.html)。未测任意玩家输入、全部剧情组合、真机、音频、长期性能与真人手感。下一阶段计划为 [M3 地图可达性与 AI 诊断](GameChecker/docs/M2-M8.md)，尚未开始。

## 2026-12-28 · Game Checker M0～M1，D2 继续暂停

- 基于游戏仓 `6a57b6e`，工具独立位于 [GameChecker](GameChecker/README.md)。打开 [历史缺陷与当前回归对照](GameChecker/reports/M1/report.html)，另有 [M0 清单](GameChecker/docs/M0.md)、[本轮验收](GameChecker/docs/M1.md) 和 [M2～M8 开发方案](GameChecker/docs/M2-M8.md)。未改游戏、历史证据或美术仓，本轮未暂存、提交、推送或部署。
- 只读核验 TPS 与 D1 通过，独立重建 TPS 正常章仍为 `35ec6dc4`，冻结 D1 为 `195f25ad`，C 为 `410576fd`。本轮报告 SHA-256 为 `c0ddb2caa95af86dea317841b8dc56c026cde0fc17bb221ffe5b5d155bc96665`。首次失败为 D1 指定位置静止 240 步，耳部高频变化 1.3534°，TPS 为 0.2332°。D1 36 项和 C 2 项历史异常如期命中，TPS 246 项通过。重放翻窗与后跑的 4 份输入，214 帧采样状态相同。独立 Canvas 示例 3/3，18 帧可重放。框架单测 12/12。
- 仓根执行 `node GameChecker/cli.cjs verify --from M1` 只核验已有文件。实跑用 `node GameChecker/cli.cjs run animwar`，只重放用 `node GameChecker/cli.cjs replay animwar --from M1`，每次自动创建新标签。工具不参与游戏构建，恢复时直接打开 [TPS 对照](D24TPS/dist/compare.html) 或 [D1](D24D/dist/river.html)。
- 未复跑完整保护、全剧情路线、独立试玩、长时性能、音频或移动真机。下一阶段建议先做 Game Checker M2 的翻窗及贴墙射击检查，尚未开工。

## 2026-12-28 · TPS 分模块提交复核与 Pages 上线

- 当前线上入口以本节为准。打开 [D1 与 TPS 对照](https://yixuanqi.github.io/Anim-War/compare.html?v=18f52b6c) 或 [逐帧检查](https://yixuanqi.github.io/Anim-War/checker.html?v=101b165c)。Pages 首页也是对照页。正常章和动态断桥分别为 [TPS 正常章](https://yixuanqi.github.io/Anim-War/river.html?v=35ec6dc4)、[TPS 断桥](https://yixuanqi.github.io/Anim-War/bridge.html?v=52ac0b09)、[D1 正常章](https://yixuanqi.github.io/Anim-War/d1-river.html?v=195f25ad)、[D1 断桥](https://yixuanqi.github.io/Anim-War/d1-bridge.html?v=67648e55)。链接参数为单页 SHA-256 前八位。旧 C 仍在 previous.html。
- 本地 main 从 d249122 到 6a57b6e 共 10 笔，新增 D24TPS 2,080 个文件并更新根目录 3 份协作文档。首查 GitHub 提交 6a57b6e 返回 404，复查时 [d2.4-tps](https://github.com/yixuanqi/Anim-War/tree/d2.4-tps) 历史已逐笔一致，[main 的 d2.4/](https://github.com/yixuanqi/Anim-War/tree/900c18fa18bae7e06b17cf61c5643627d545f4d5/d2.4) 与本地根树同为 9ea5e372。未补推源码。构建脚本与清单在第 9 笔，清单内 5 份文档在第 10 笔，完整复现请检出 6a57b6e。保留 d2.4-d1 作为冻结对照。
- 记录本节前，12,363 个文件的工作区、索引与提交原始字节一致。命中忽略规则的 3 份 testp3.cjs 和 2 份 shuangxi.html 已入库，与 D1 对应文件相同。历史三版另 15 份也在。没有 M8、gitlink、GameChecker 或其他无关改动。在没有本地 .git/info/attributes 的隔离环境模拟再次添加，TPS 有 49 份会从 CRLF 转为 LF，首例为 D24TPS/M71/A/art/audit.cjs。新克隆先核对 M9/GIT.md 与本地属性。
- 严格原件校验、四版清单、Git 对象检查通过。隔离副本重建 11 个单页，均与提交逐字节一致。Chrome 复跑 tps-ab.cjs 的四个起点和两个版本共 37/37 通过，tps-frames.cjs 通过 21 组画面对照和 6 项指标。公网实测 TPS 在柴房按 F 翻入与翻出，切到 D1 翻入，再切回 TPS，未见控制台错误。本轮未重跑完整 28 项保护套件、移动真机或长时间性能测试。
- 本轮仅向 gh-pages 发布 [a0a2306](https://github.com/yixuanqi/Anim-War/commit/a0a2306444f626db2665a781e64b77ddffae9247)，[部署成功](https://github.com/yixuanqi/Anim-War/actions/runs/52309774681)。如需回退，在确认授权并检查分支后，用新提交恢复 d6e1928 的发布树。主分支 README 和此前交接资料中的“线上仍是 D1”已过时，后续源码维护时再同步。D2 继续暂停，下一步收集真机操作反馈。

## 2026-12-28 · D2.4-TPS T0–T7 交付候选，D2 暂停

- 工作副本 D24TPS 源自 D24D。原件与线上 D1 不变。先看 [本地新旧试玩](D24TPS/dist/compare.html)、[动作检查](D24TPS/dist/checker.html)、[当前进度](D24TPS/PROGRESS.md)、[测试](D24TPS/QA.md) 和 [三名独立 Agent 记录](D24TPS/PLAYTEST.md)。本次未暂存、提交、推送或部署。
- D1 首个失败为静止耳部高频变化。同一检查器 D1 失败 36/69，TPS 通过 69/69。自由转向、瞄准八向移动、足底支撑、持枪、组合键、过肩镜头和翻窗已接入。首轮保护发现零时间重绘偏移和往返翻窗手腕跳变，修复后完整保护通过 28 项和 297 条断言。六条路线记录与 D1 一致。
- 交付散列前缀为正常章 35ec6dc4、断桥 52ac0b09、对照 18f52b6c、逐帧 101b165c。完整值和恢复方法见 D24TPS/PROGRESS.md。在 D24TPS 内执行 py -3 -I -B -X utf8 qa/verify_tps.py。需要回看 D1 时直接打开 D24D/dist/river.html。真人手感、移动真机和持续性能待测。后续先体验镜头遮挡和转身。下方记录为历史节点。

## 2026-12-28 · 分模块提交复核与 GitHub 发布

- 当前试玩为 D24D 西桥暮色。打开 [动态断桥](https://yixuanqi.github.io/Anim-War/?v=67648e55)、[完整剧情](https://yixuanqi.github.io/Anim-War/river.html?v=195f25ad) 或 [旧版 C](https://yixuanqi.github.io/Anim-War/previous.html)。下文的未推送、未部署描述仅代表首次入库时的状态。
- 本地 main 的 10 笔提交截至 d249122，原样发布到 [d2.4-d1](https://github.com/yixuanqi/Anim-War/tree/d2.4-d1)。远端 main 由 [e4ea4f3](https://github.com/yixuanqi/Anim-War/commit/e4ea4f3cacb315e608cf1f08b5956e04a8f9f7fd) 保留旧主线并把同一棵树放入 d2.4/。Pages 使用 gh-pages 的 d6e1928。原工作目录未设置远端。恢复独立工程可检出 d2.4-d1，不能直接用远端 main 覆盖本地根目录。
- 本地与远端的 10,283 个文件逐项一致，含 D24 2,409、D24C 4,420、D24D 3,365 个文件及 89 个公共文件。15 个命中忽略规则的文件均已入库。根清单中的 95 条 M8 记录仅用于双仓复核，本轮未访问美术仓。隔离空索引去掉本地属性后，首次添加会将三版各 48、49、49 个文件的 CRLF 改成 LF，首例为 D24/M71/A/art/audit.cjs。当前提交无转换。新克隆须核对 M9/GIT.md 与本地属性，不要批量规范化。
- 严格原件校验、C/D1 清单、Git 对象检查和隔离重建均通过。三版 7 个单页与提交逐字节一致，D1 散列见下文。线上「岸边观望」在 19:08 预警、19:10 落板，出现涉水或绕东桥的提示。另两版剧情页均打开到起点。本轮未重跑全套玩法回归或真人体验。下一步仍按 D2 计划推进。

2026-12-28 · M9 双仓初始化和基线回归已完成。当前游戏为 D2.4-D1 西桥暮色。原件 D24 的 A/B 不变。**首次正式纳入 Git 前先读 `M9/GIT.md`，普通添加有换行风险。**

## 打开工程

| 项目 | 独立 Git 根 | 入口 |
| --- | --- | --- |
| 游戏 | `E:\0qyx\dev\0Idea\0Game\AnimWar` | 读 `AGENTS.md`、本文件、`ROADMAP.md`。打开 [QA.html](D24D/QA.html) 对照或 [bridge.html](D24D/dist/bridge.html) 直接试玩 |
| 造物工坊 | `E:\0qyx\dev\0Idea\0Game\AnimWar\M8` | 单独打开该目录。沿用原 `AGENTS.md`，进度和接入边界见该仓 `PROGRESS.md`、`ROADMAP.md`。工作台为 `out/M8-Studio.html` |

按用户最新指定，以原位 M8 为美术工程。两个仓物理上是父子目录，游戏仓按根路径忽略整个 M8。两者均为新建 main。游戏仓已于 2026-12-28 完成首次本地 Git 入库（main 分支，按版本与模块分笔提交，未设远端、未推送、未部署）；美术仓尚无提交、暂存、远端或部署。两仓独立，无子模块、共享 Git 历史或运行依赖。旧交接资料里另建美术目录的安排已失效。

## D2.4-D0 至 D1 · 2026-12-28 · 可试玩

- 工作副本 D24D。正常剧情 [river.html](D24D/dist/river.html) SHA-256 为 195f25ad2640696049e23cf2e940d991ab3c2b4a5c1d7e5e3c2395e1cd7bd73a，快捷页 [bridge.html](D24D/dist/bridge.html) 为 67648e55d118602cebfe736195bfafcbf14ef6c5199d5d4371997d22ca9e96e1。旧 C、D24 和美术仓未改。恢复旧版直接开 D24C/dist/river.html。
- 首个反例见 D24D/evidence/bridge/c-red.json。C 在 19:11 仍通行，旧测试在下层有人时仍拆板。D 从正常时钟触发交战、预警、冲击与净空落板。F04 第 036 条首次位置分歧。修正风车岭遮挡、浅滩弯道镜头、重复预警和抵岸提示。
- 完整保护 d1cert02-river 28 项及 297 条 Node 断言通过。12 条运输、120 项桥层、51 项专项、48+144 条固定输入、C/D 各 6 条正常章定向路线见 [QA.md](D24D/QA.md)。两版各两名独立存档试玩者，均非正常新档自由样本。修订版一名冲过桥到教堂，另一名绕了一圈后涉水到北岸。未经真人、移动真机或本版 20 分钟性能认证。
- 复测先看 D24D/README.md。C 清单不能用于 D。下一阶段 D2 可先处理桥头辨认和让路，再接收容队、误判传令和车流差异。未开发 D2 及以后阶段；D1 版本已随首次本地入库提交，未推送、未部署。

## D2.4-D 方案 · 2026-12-28 · 历史规划

- 新增 [D24D-PLAN.md](D24D-PLAN.md)，同步 [ROADMAP.md](ROADMAP.md)。本轮仅更新仓根文档。可玩候选仍为下方 D24C，未创建 D24D，恢复或试玩直接打开原 C。
- 只读复核原件 2,411 项与 C 快照 4,419 项通过。未重跑构建、浏览器回归、真人或真机测试。以下观察来自 C 的旧证据与源码，未产生 D 的首次失败输入或新测试结论。
- 7 名抵达者中有 6 名早于 18:30，只有 F04 在 19:10 后到达。下轮先保留 F04、F06、F08 与 coat 旧结果。首个安全反例取自 C 的 qa/layers.cjs，桥下中心有人时预警满 90 步仍要求桥面断裂。D 需区分战事时刻和安全落板时刻。
- 建议获开发指令后先做 D0–D1，验证早过折返、晚到涉水和湿冷绕行。后续按 D2–D4 检查队伍、交通、存档与体验。未提交、推送或部署。

## D2.4-C0 至 C4 · 2026-12-28

- 续开发工作区为 D24C，单页 SHA-256 为 410576fd34a5d905e500fb0d0745c167547b35ee81c178ac0b61580141d8bcc4。读 D24C/PROGRESS.md、QA.md、BLIND.md，再看 README.md 的重跑命令。可直接打开 D24C/QA.html 查对照。
- 修复趴下转身卡桌、栏杆和货箱。第一趟粮车驶过东桥，井台转给另一辆车，原车接北坡伤兵回院再送绒生。大栎留院。身份与时刻见 D24C/evidence/haul/final.json。存档与旧 B 分开。
- A、原 B、C 本轮分别实跑 28 项、297 条 Node 断言。运输 12 条时序等值，41 项检查通过。旧 coat 路线立即出发遇险仍留存，等待 3 秒的独立对照通过。不要将自动化、代理试玩与真人验收混算。盲玩存在西侧偏好，完整交粮的可见性仍待评估。未经授权不发布或推进 D。
- D24-track 是本轮生成的独立复测目录。最新保护套件分别为 cfull01-yard、b-verify 下的 cbaseb-river、cfull03-river。对应归档在 D24C/evidence/protection。无需访问 M8 或其他美术项目。

## M9 可恢复的基线

- 原始根清单的 2,506 项逐个复核成功，连同清单本身共 2,507 个原始文件。D24 清单 2,408 项，内含 M71 清单的 1,009 项。M8 清单 94 项。文件内容、初始证据和来源说明均保留原位。
- 原始根清单 SHA-256 为 `48b2a3456308936613a45a7c006ea2aaad452a471d1d07780ecc15311135f123`。不在旧清单追加后续版本。原始包指纹见 `Anim-War-Next.md` 第六节。
- `D24/` 为完整的原版对照，尚无 `D24C/`。在专用副本排除两份旧单页后只执行 `make.py`，两份产物都与交付版逐字节一致。无源码、玩法、动作、地图、存档规则或美术资产改动。
- 新增内容为两仓 Git 配置和协作文档、游戏仓 `tools/m9_verify.py`、`M9/GIT.md` 及两仓的 `M9/qa/`。原有 M8 的 `AGENTS.md` 属于冻结快照，未改写。

| 文件 | 原件 SHA-256 |
| --- | --- |
| `D24/dist/river.html` · B 正常入口 | `f73ac9ec3ea08632e023293fcf691300446699a95feaa67b6b8c0e82ba434f3d` |
| `D24/dist/yard.html` · A 院落 | `3db5ea35c2ab4b8dfbe685fda21cb38dc368a112a73b0f1f0c6cfc2d35dbc5fc` |
| `M8/out/M8-Studio.html` | `79bbbd2d3ef531584a74f584f8a57cf4f87571d8dac7a8b8a8c2715e8f2cc470` |

## M9 复测记录

Windows，Python 3.13.9、Node 24.15.0、Chrome 159.0.8154.113、playwright-core 1.62.1。本机模块位于 `$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright-core`。浏览器和 FFmpeg 使用本机已有程序。所有写报告的命令都在游戏仓内的临时副本进行，采用隔离浏览器上下文。测试完成后只保留新的验收证据，清理本轮临时副本和大体积中间产物。

| 实测范围 | 结果 | 本轮证据 |
| --- | --- | --- |
| 启动、触控模拟与离线 | 30/30，外部请求和页面错误均为 0。分别检查 chapter、shore、ford 及续档 | `M9/qa/banks/launch.json`、`touch.jpg` |
| 河岸、层间遮挡、枪线、读档和动画 | 120/120，动作 1,560 帧，0 失败 | `M9/qa/banks/layers.json` |
| 连续性 | 14/14，含 10 次重开、同局双槽恢复、双槽损坏保护和过午夜恢复 | `M9/qa/banks/continuity.json` |
| 院落与专项 | A、B 各 18/18。角色职责 4/4、已有问题 10/10、固定行走路线 12/12 | `M9/qa/yard/`、`banks/`、`candidate/` |
| 完整保护套件 | A、B 各 28/28。两次独立 `protect_check.py` 均通过。每版 615 条几何射线、13 类故障注入，动作矩阵分别为 159,807 与 196,153 帧 | `M9/qa/protection/m9local-yard/`、`m9local-river/` 的 `verified.json` |
| 美术独立重建 | 3+4+3 段动作验证通过。完整套件通过，含 39 个负例、87 个浏览器检查和 10 个独立制作检查。重建总页和三个预览差异仅涉及内嵌 ZIP 时间戳 | 美术仓 `M9/qa/`、`PROGRESS.md` |

历史原样诊断 `raw-world` 和 `raw-art` 在两版均按预期返回 1。旧断言对存档命名、路线时刻及 B 的旧终点有历史假设。独立复核确认差异符合预期。原样结果、夹具差异及 28 项正式结果分别保留。报告中的本机路径做了替换，游戏和美术本轮证据分别有 77 和 6 项清单。原 `D24/evidence` 及美术 `reports` 未被覆盖。

本轮未新增真人体验、独立盲玩、手机真机、长时性能或 144 条选路实验。`qa/package.py --verify` 包含对既有报告的读取，未把旧测试计作本轮执行。

## Git 与下一步

两仓临时索引最终逐项读回一致，游戏 2,409/2,409，工坊 95/95。游戏仓普通添加会改写 48 个文件的换行，另有 5 个文件默认被忽略。游戏仓首次本地入库时已写入本仓 `.git/info/attributes` 一行 `* -text`，严格核验 0 差异；该文件不随克隆传播，新克隆需按 `M9/GIT.md` 重查。游戏仓已完成首次本地入库，分 10 笔提交，明细见 `git log`；仍不可使用清理未跟踪文件的操作。工坊尚无提交历史。

下次会话在游戏仓执行 `py -3 -I -B -X utf8 tools/m9_verify.py`，核对工作区和进度。原件核验不检查 C，另在 D24C 运行 py -3 -I -B -X utf8 qa/package.py --verify。在 D24D 运行 py -3 -I -B -X utf8 qa/verify_d1.py 复核 D1。先保留用户新增文件与修改，再按当前任务继续。


<!-- AnimWar-20261229-Quality-R0 -->
## 2026-12-29 09:41 · [统一复扫 R0 · 复扫封存](Quality/docs/R0.md)

W 主检查 1570/1630，补测 1/9。首个起身异常为渡口牌下 Z 后前移。三人新档共 157 帧，长测 1202.54 秒，另测 92.13 秒。

本地 main e34da5c。Quality/evidence/Q0-wolf/river.html SHA-256 `ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf`。原样保存历史工程、原有未提交内容及证据。恢复见专项记录。未测真人与手机真机。未暂存、提交、推送或部署。

按失败机制合并登记，保留原始证据。 D2 继续暂停。


<!-- AnimWar-20261229-Quality-R1 -->
## 2026-12-29 09:41 · [统一复扫 R1 · 缺陷归并](Quality/docs/R1.md)

同局 66 步被旧页 24、36 步覆盖。按根因合并为 11 项，P0 至 P3 各 1、3、5、2 项。桥下感知、表演评价与工具限制分列。

本地 main e34da5c。Quality/evidence/Q0-wolf/river.html SHA-256 `ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf`。原样保存历史工程、原有未提交内容及证据。恢复见专项记录。未测真人与手机真机。未暂存、提交、推送或部署。

R2 优先验证拒写、旧页和异常恢复。 D2 继续暂停。


<!-- AnimWar-20261229-Quality-R2 -->
## 2026-12-29 09:43 · [统一复扫 R2 · 进度保护与异常恢复](Quality/docs/R2.md)

D24R 在第 12 步分叉的双页旧进度覆盖已阻止。123/123 与 3/3 通过，告示牌仍失败。

本地 main e34da5c。D24R/dist/river.html SHA-256 `5be3ce9f9c7e325b0cf7e792ea01829e4372c816515413103f00aacea2079d88`。原样保存历史工程、原有未提交内容及证据。恢复见专项记录。未测真人与手机真机。未暂存、提交、推送或部署。

R3 复测起身、伏姿视角及关联动作。 D2 继续暂停。


<!-- AnimWar-20261229-Quality-R3 -->
## 2026-12-29 09:45 · [统一复扫 R3 · 起身净空与伏姿镜头](Quality/docs/R3.md)

D24R 复现渡口起身第 26 步重叠后修复。碰撞 44/44、配对 4/4，伏姿 A21 与 B42 恢复，柳滩停留隐藏 45→0 步。

本地 main e34da5c。D24R/dist/river.html SHA-256 `2ae230a5b922613cfcc9729f540fde574a97de0c3bd5a57237f748858da3641f`。原样保存历史工程、原有未提交内容及证据。恢复见专项记录。未测真人与手机真机。未暂存、提交、推送或部署。

R4 处理提示、声音、窄屏和状态呈现。 D2 继续暂停。


<!-- AnimWar-20261229-Quality-R4 -->
## 2026-12-29 09:46 · [统一复扫 R4 · 可读性、静音与交互](Quality/docs/R4.md)

320×640 第 1 步遮字、预警期间静音残留已修复，画面 40/40、音频 16/16、北岗复核 5/5。

本地 main e34da5c。D24R/dist/river.html SHA-256 `3cbea1d50a3c18d39d1881d780cb77d693e4c1a829fc6e8a98b8e24aa1d504c7`。原样保存历史工程、原有未提交内容及证据。恢复见专项记录。未测真人与手机真机。未暂存、提交、推送或部署。

R5 重新执行完整保护、长测、探索与新档盲玩。 D2 继续暂停。

## 2026-12-29 11:30 · Game Checker 1.1.0 后台输入隔离

本地 main e34da5c，新工作在 `GameChecker/`、`Quality/qa/verify.cjs` 和根协作约定。接手时 D24R 单页已为 `9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe`，与上面 R4 记录不同。D24TPS 为 `35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a`。两页前后散列一致。未修改游戏、历史报告或真实存档，未提交、推送或部署。

- 原入口检查首先发现 `chromium.launchPersistentContext` 暴露为函数，未尝试打开个人配置或复现真实光标受限。旧版已使用无头浏览器，但游戏仍能请求原生锁定。此项不足以认定此前桌面回跳的根因。
- `core/browser.cjs` 统一无头启动和页面虚拟锁，供适配器、独立试玩、旧脚本子进程和离线包使用。拒绝有头、远程、调试与个人配置入口。回放与新试玩绑定输入驱动。保留旧清单，1.1.0 的增量清单与 29 个文件核对后的树摘要为 `c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8`。
- 工具和适配器测试 128/128。两个版本各通过 32/32 输入专项。TPS 四组失焦恢复各 3/3，未观察到页面进入隐藏态。[常规检测](GameChecker/reports/input-my8550i8/report.html) 246/246，录制 6/6，历史对照触发 38/38 和 2/2。[回放](GameChecker/reports/input-my8550i8-replay/report.html) 四段共 214 帧状态匹配，未做逐像素比较。独立包 stars 录制、回放、配对和 6 项契约测试通过。
- [独立 Agent 后台试玩](GameChecker/reports/input-my8550i8-guest/A/result.json) 用 W 新档和页面截图完成 6 组输入。点击入局、Z 起身、前移、右键瞄准、暂停、恢复再前移，共 7 张不同画面，0 错误。属于输入验收，不计为新一轮设计盲测。
- 旧 M7 复算 16/19，与原报告的版本提示、两条药品提示失败逐项相同。旧 M8 跨项目证据和 Q0、QY 存档可复核。旧 QZ-v2-view 只有启动记录，缺少报告清单，QZ 全套复核未完成，未拿其他版本填补。未测原生锁鼠、真人硬件手感或重跑长测。
- 恢复时保留所有游戏和证据目录。原始 M8 包内可找回 1.0.0 通用文件，核对 `portable/baseline.json` 后仅作离线历史对照。后续检测使用 1.1.0，按 [操作说明](GameChecker/README.md) 以新标签录制和回放，禁止绕过键鼠隔离。R5 进展单独记录，D2 继续暂停。

## 2026-12-29 · R6.0 连续性基线

HEAD 6b24650，未提交工作保留。D24R 9a92351729e596f2、旧壳 58a3e6d9905c9c03、Checker 1.1.0 c7da5c495d3b846b 与任务书一致，空叠加字节复现。TPS 只读快照、128 工具项、两版虚拟锁及 9 个轨迹校准通过。红测 [原始帧](Quality/evidence/R6-20261229-9a923517-red01/checks.json) 中 C01 静伏随转，C02 第 56 次移动跳 1.981 m，C03 第 74 次跳 5.401 m，C05 第 53 次轴偏差 11.24°。新适配器冻结 G1–G7，固定场景与普通页分开。后续仅叠加 D24R6，恢复即停用新层。未测真人或原生锁。

## 2026-12-29 · R6.1 朝向分离

独立朝向构建 53e33e16ac787089。首次并发构建在设置模块落盘前触发 r6Dialog 未定义，已隔离重建。C01–05 原输入下身体偏差归零，原避障与投影失败照录。C06 初次整圈移出虚拟画幅，改用虚拟锁内相对事件，三姿态 359.9° 与四方向共 72 次位移均符合 G1 与 3° 要求。见 [复测](Quality/evidence/R6-20261229-53e33e16-C06b/checks.json)。下一步统一构图，恢复及未测同 R6.0。

## 2026-12-29 · R6.2 光轴与设置

构建 c95315075419dcbd，统一最终相机出口、分离真实射线与构图、肩位时间响应、独立偏好和菜单。C01–C05 无额外角漂或 FOV 跳，C03 仍突缩 4.698 m，C05 画面被树冠遮挡。记录在 [r62](Quality/evidence/R6-20261229-c9531507-r62/checks.json)，壳六入口交接通过。枪口与设置补充项单独复核。下一步体积扫掠与遮挡恢复，未测真人。

## 2026-12-29 · R6.3 体积避障

e40a53b9448ae828，固定方向预探、球体扫掠、上一机位通道与延迟释放。C01–05 [五组复测](Quality/evidence/R6-20261229-e40a53b9-r63/checks.json) 无越界，C03 最大 0.238 m。15 项 [单变量试验](Quality/evidence/R6-20261229-e40a53b9-params/parameters.json) 中初始肩偏头盔压准星，恢复 60/100/150 ms 约需 224/448/736 ms。C12 坡地抬镜第159帧 1.13 m，C13 侧翻近景遮满，转入 R6.4 处理预判与局部淡化。仍待动作组合与全量保护。

## 2026-12-29 · R6.4 低姿、互动与翻窗

fad77f4dc536ebd1。[动作记录](Quality/evidence/R6-20261229-152103-fad77f4d-actionsB2/checks.json) 中翻窗不再改写相机，近镜只对英雄做网点渐隐。C12 抬镜残差 1.13→0.34 m，继续提前提供坡地余量。C13 侧向过窗 0.39→0.19 m。C07/08 10 发射击对齐，受阻围转即时提示，设置 41 项通过。一次 349 px 急转遇树干必须紧急收臂，G5 保留。普通章等候追加至第 18 次跨日。接续 R6.5，真人舒适度未确认。

## 2026-12-29 · R6.5 第三人称相机候选交付

[同局对照](D24R6/dist/compare.html) · [独立章](D24R6/dist/river.html) · [源码](D24R6/dist/AnimWar-R6-source.zip) · [可视化验收](Quality/R6-report.html) · [复测记录](Quality/docs/R6-acceptance.md) · [缺陷表](Quality/DEFECTS.csv)

- 以 HEAD 6b24650 和保留的本地工作区为起点，D24R 9a92351729e596f2 与 Game Checker 1.1.0 c7da5c495d3b846b 维持冻结。D24R6 最终普通页 1d203ee1c013127a，同局页 6e5aa844deec1be9，源码包 add330c5deadc9e2。已在独立临时目录解压重建，与三份 HTML 一致。检测适配在 GameChecker/adapters/animwar-r6 和 Quality/qa，证据位于 Quality/evidence/R6-* 和 GameChecker/reports/R6-*。
- 旧版静伏首个环视输入就带动角色，告示牌输入 74 单帧 5.401 m，候选最大 0.211 m。舒适档固定横屏垂直视野 54°，自由距离 5.2 m，举枪 4.4 m，真实枪口独立校验。补修风车岭、狼兵贴镜、果园低枝、栅栏和第一次渐显卡顿。G1–G7 共 257 段 92,182 帧，230 对同输入。适用硬判据无越界，G5 保留 111 段告警。C14 暴露位置 6 次未领取和 1 个重叠初态单列。
- 主批次 R6-20261229092027-1d203ee1-suiteB9、[账本](Quality/evidence/R6-20261229094014-1d203ee1-suiteLedger/ledger.json)和[复核](Quality/evidence/R6-20261229094015-1d203ee1-suiteAudit/audit.json)已落盘。1,696 条旧断言中 1,636 通过、18 失败、42 条缺有效旧结果。17 个转向冲突和 AW16 分开保留。旧 M2 仍拒签，另补 12 组姿态、20 组路径及注入、8 条录像与近镜、轮胎保护。AW15 夜空仍在。
- [连续长测](Quality/evidence/R6-20261229094029-1d203ee1-suiteSoakB9/checks.json) 1,202.322 秒，71,860 帧，59.77 FPS，P99 16.8 ms，10 帧 ≥80 ms，最大 399.9 ms。复跑 B 92.10 秒最大 49.9 ms，A 第二次短测也出现 366.6 ms。没有崩溃或页面错误，卡顿根因未定位。[新档三局](Quality/evidence/R6-20261229-1d203ee1-blind/manifest.json) 126 组输入，含两次延长，封存后[交错对照](Quality/evidence/R6-20261229-1d203ee1-cross/manifest.json)。三人均偏好新版原地观察，近景占屏与字幕仍影响观察。
- 仅技术候选，未签发完整通过结论。下一步复查 AW22、23、29 及人机体验，真实锁鼠、真实触屏、显示设备延迟和真人舒适度未测。恢复只需停用 D24R6，打开原 D24R，不迁移或清空玩家设置、存档。D2 继续暂停。未提交、推送或部署。
## 2026-12-29 · R6 提交完整性修复与验收资源检查工具

[工具说明](Quality/docs/R6.8-resource-integrity.md) · [完整资源清单](Quality/docs/R6.8-resource-manifest.json) · [补交白名单](Quality/docs/R6.8-supplement-whitelist.json)

- 在 54aa8fd 基线上复现 798 个遗漏：R6.5 报告 654、R6.8 报告 91、Checker 输入 53，合计 128,935,353 字节。保留原 R6.8-manifest.json 的 1,768 项，按三组证据与工具/文档分笔补交，未修改游戏源码、单页、相机参数、原始证据或 M8。
- 新增 Quality/qa/acceptance-deps.cjs 与 13 项回归测试：结构化解析 HTML/Markdown/JSON 与报告内嵌数据、参数图、轨迹 metrics、录像、冷启动、HUD 逐图散列、回放 actions.jsonl 与初始化夹具；支持任意 --rev、--staged 预检、清单生成、白名单与 A/B/C 分层。54aa8fd 检出 745+53 个遗漏；补交后 HEAD 2,693 项必需资源全部 committed，无缺失、散列不符或越界引用。可选历史归档 1,138 项单列，未纳入 Git。
- D24R、D24R6、D24R68 单页与源码归档、Game Checker 1.1.0 冻结树保持不变。旧保护器拒签、旧失败与真人舒适度待确认结论照录。本地未跟踪的其余 R6 中间证据与其他历史产物原样保留。
