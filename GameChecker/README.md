# Game Checker · 1.1.0

## 后台检测和独立试玩

所有新检测使用无头 Chromium。输入由 Playwright 的页面鼠标、键盘与触摸设备发送，独立试玩只传递截图和操作指令。每局使用独立上下文，不连接日常浏览器。检测环境的指针锁只改变当前文档内的状态，并发送锁定或释放事件。游戏单页、存档格式和玩家实际使用的鼠标逻辑不变。

使用 `core/run.cjs` 的 `environment()` 返回的 `chromium`。子进程完整继承返回的 `env`，其中 `PLAYWRIGHT_PATH` 指向受控入口，`GC_PLAYWRIGHT_MODULE` 仅用于底层依赖定位和打包。指定本地依赖时仍可在外部按原方式设置 `PLAYWRIGHT_PATH`。不允许有头、调试或远程接管模式。若有冲突，检查会直接报错。

~~~powershell
node --test GameChecker/tests/browser.test.cjs GameChecker/tests/guest-input.test.cjs
node GameChecker/tests/pointer-lock.cjs D24TPS
node GameChecker/tests/pointer-lock.cjs D24R
~~~

两条专项命令分别在临时副本运行原始 32 项输入检查。历史用例名 `native` 在新报告里表示虚拟授权成功，其他分支为接口缺失、拒绝、延迟授权和触屏。可验证游戏对输入事件的响应，无法据此判断 Windows 光标是否被限制、真实设备灵敏度和浏览器原生权限行为。不在用户桌面执行原生捕获。

1.0.0 的归档和清单原样保留。1.1.0 校验原清单及增量清单，录制文件绑定虚拟输入驱动散列。旧报告可用 `verify` 复核。如需在 1.1.0 配对回放，请使用新标签重新录制。下方 M8 历史下载包不包含这次隔离改动，新的独立副本用 `portable/pack.cjs` 生成。

## M8 · 跨项目验证

[跨项目对照总览](reports/M8-transfer/GameChecker-M8.html) · [独立工具包](reports/M8-transfer/GameChecker-M8-ASTRA.zip) · [接入说明](portable/README.md) · [验收与边界](docs/M8.md)

ASTRA v0.30.2 飞行与续航、归途 W 正常章移动与续档已在独立目录完成运行和回放。正常检查 29/29，三种人工故障触发五条预设规则。更换项目时保留 28 个通用文件，分别提供单页、状态采样和断言。正式报告可查看 [ASTRA](reports/M8-ASTRA/report.html) 和 [W 正常章](reports/M8-W/report.html) 的完整轨迹。单页不随工具包分发。

## M7 · 独立试玩与设计评估

[M7 离线报告](reports/M7-final/report.html) · [独立试玩与复验](docs/M7.md) · [分阶段计划](docs/M2-M8.md)

三名独立 Agent 从 W 正常新档出发，分别经木桥和浅滩过河。「自由试玩」可逐张看 150 张原图和每次选择的理由。「预判与结果」对照晚到、湿冷、折返的九次预判。「同场对照」可同步播放短片，查看急救箱旧提示与教堂外版本名不一致。三项检查失败归并为两处界面问题。长序列机械复放偏离原路线，第一轮以现场记录为准。

## M6 · 未知组合探索与故障注入

[M6 离线报告](reports/M6-final/report.html) · [输入、故障与复测](docs/M6.md) · [分阶段计划](docs/M2-M8.md)

先看「持续受阻」和「短暂重叠」。同一块渡口告示牌，改变起身时刻就能让后退结果从 1.507 米变为 0 米。「探索覆盖」可对比等时长的固定路线与自动探索。两版共 94/98，四项失败归并为一处 M3 已知问题，本轮未发现新的独立缺陷。游戏修复等 Game Checker M8 全部完成后统一执行。

## M5 · 真实画面、UI、音频与性能

[M5 离线报告](reports/M5-final/report.html) · [验收与复测](docs/M5.md) · [原始帧时](reports/M5-soak-W/soak.json)

点击「音画事件」试听断桥预警中途静音，点击「画面与操作」对照各尺寸的提示与按键位置。「20 分钟帧时」保留 W 完整时序，桌面默认画质与强制全分辨率的结果分开列出。全部游戏问题暂存，等检测工具 M8 完成后统一修复。

## M4 · 世界、剧情、数值与存档

[M4 双版本补测](reports/M4-restore/report.html) · [复现步骤与优先级](docs/M4-restore.md) · [W 全套复测](reports/M4-repeat-W/report.html) · [TPS 全套复测](reports/M4-repeat-TPS/report.html)

12 月 29 日补测每版 36/51。优先看「双页保存」，同局旧页面两次暂停可覆盖较新进度。这个问题在未经改写的 W 与 TPS 正常章各复现 3/3。拒写、单字段损坏、剧情见闻与离场另列。以下 354/355 为原范围。

[W 一致性报告](reports/M4-W/report.html) · [TPS 对照](reports/M4/report.html) · [M4 验收、复现与边界](docs/M4.md)

M4 各版均为 354/355。打开「存档恢复」看第 270 步首次提交主键被拒，切换到「世界事件」按位置查看冲击、净空和落板，或用「物资与人员」追踪交接。首次写入顺序的验证只在临时浏览器上下文执行，原版保留失败。D2 继续暂停。

[W 原版诊断](reports/M3-W/report.html) · [W 修复候选与原版轨迹](reports/M3-W-fix/report.html) · [TPS 原版](reports/M3/report.html) · [TPS 修复候选](reports/M3-fix/report.html) · [M3 验收与复测](docs/M3.md)

M3 在本地离线显示地图、通路和感知事件。选择「卡墙复现」查看第 32 步嵌入与第 82 步退距，选择「AI 感知」查看另一名警卫怎样把消息传给已被挡住视线的观察者。图中是模拟状态重绘。修复只用于隔离构建。原版检测应保留失败结果。

[角色与操作逐帧对照](reports/M2/report.html) · [M2 验收与复现](docs/M2.md) · [完整保护](reports/M2-protection/report.html) · [后续计划](docs/M2-M8.md)

[测试资产和缺口](docs/M0.md) · [M1 验收](docs/M1.md) · [M1 历史对照](reports/M1/report.html) · [独立 Canvas 样本](reports/M1-canvas/report.html)

独立的 Node 工具。打开报告时可从第一个异常前后逐帧查看，两侧同步播放。页内包含采样图、检查明细和对照数值，可离线打开。查看原始 JSON 或 MP4 时需保留报告旁边的目录。双击报告不会执行游戏或修改存档。

## 仓根命令

本轮环境为 Node 24.15.0、playwright-core、Chrome 159、Python 3 和 FFmpeg。《归途》的隔离重建和 M8 整套生产脚本的压缩验证需要 Python。独立包不需要 Python。优先读取当前进程的 `PLAYWRIGHT_PATH`、`CHROME_PATH` 和 `FFMPEG_PATH`，也会尝试本地模块、已有的运行时缓存、系统 Chrome 与 PATH。FFmpeg 缺失时保留图像序列，跳过 MP4 并注明原因。若显式配置的编码器执行失败，按执行错误报告。无需修改全局配置。

~~~powershell
# M8。核对正式证据、驱动、输入轨迹及截图差异。接入和重跑见 docs/M8.md
node GameChecker/tests/m8-audit.cjs M8
node GameChecker/cli.cjs verify --from M8-ASTRA
node GameChecker/cli.cjs verify --from M8-W

# M7。复算离线报告、复核急救箱正反例、从原始记录重新汇总。最后一条不会产生新试玩者
node GameChecker/tests/m7-evidence.cjs M7-final
node GameChecker/adapters/animwar-m7/box.test.cjs M7-box M7-box-release
node GameChecker/cli.cjs run animwar-m7

# M6。复算离线证据、逐条比较两轮探索、独立回放指定样本。最后一条重新采集两版，保留游戏异常时退出 1
node GameChecker/tests/m6-evidence.cjs M6-final
node GameChecker/tests/m6-repeat.cjs M6-final M6-free-B
node GameChecker/adapters/animwar-m6/replay.cjs M6-final both check
node GameChecker/cli.cjs run animwar-m6

# M5。前两条只复算和核验已有报告，最后一条独立采集，默认另跑 20 分钟长测
node GameChecker/cli.cjs verify --from M5-final
node GameChecker/tests/m5-evidence.cjs M5-final
node GameChecker/cli.cjs run animwar-m5

# M4 补测。一次测试两个版本。首条核验已有结果，第二条另跑原版，预期退出 1
node GameChecker/tests/m4-restore-evidence.cjs M4-restore
node GameChecker/cli.cjs run animwar-m4-restore
# M4 原版实跑。W 与 TPS 均应检出首次存档主键拒写，退出码为 1
node GameChecker/cli.cjs run animwar-m4
node GameChecker/cli.cjs run animwar-m4-tps
# 从留存证据重算断言并检查离线报告，不运行游戏
node GameChecker/tests/m4-evidence.cjs M4-W M4
# 游戏仓根执行，W 原版与 TPS 原版因查出实际卡墙会返回 1
node GameChecker/cli.cjs run animwar-m3-w
node GameChecker/cli.cjs run animwar-m3-w-fix
node GameChecker/cli.cjs run animwar-m3
node GameChecker/cli.cjs run animwar-m3-fix
# 对照已保存的原版、修复版轨迹与页面交互
node GameChecker/tests/m3-evidence.cjs M3-W M3-W-fix
node GameChecker/tests/m3-evidence.cjs M3 M3-fix
# 在游戏仓根执行。M2 包含原有回归、完整保护、连续观测和四组配对录像
node GameChecker/cli.cjs run animwar-m2
# 只校验本轮归档，或只重放本轮的八段输入
node GameChecker/cli.cjs verify --from M2
node GameChecker/cli.cjs replay animwar-m2 --from M2
# 下面保留 M1 的独立入口
node GameChecker/cli.cjs verify --from M1
# 重放录制的输入，另存报告。不会重跑原有专项套件
node GameChecker/cli.cjs replay animwar --from M1
# 在独立副本重建并重新运行 M1 所有已接入的专项和录制
node GameChecker/cli.cjs run animwar
# 独立 2D 样本，不读取《归途》或任何 3D 资源
node GameChecker/cli.cjs run canvas
node GameChecker/cli.cjs replay canvas --from M1-canvas
# 校验工具自身和已有报告的浏览器交互
node --test "GameChecker/tests/*.test.cjs" "GameChecker/adapters/*/*.test.cjs"
node GameChecker/tests/m2-evidence.cjs M2 M2-replay
node GameChecker/tests/review.cjs M2
~~~

`run` 和 `replay` 默认创建带时间戳的新目录，最后一行给出报告路径。可用 `--label my-check-01` 保存一份具名结果，已存在的目录一律拒绝覆盖。默认生成的临时报告不纳入版本控制。退出码 0 表示本轮执行的检查满足预期，1 表示当前游戏断言失败，2 表示执行或证据异常。运行旧版时命中预期历史缺陷才算校准成功。不要从原游戏目录直接执行报告里的底层脚本。

## 磁盘空间与临时文件

在仓根运行以下命令。第一条只查看，第二条供每小时巡检使用。

~~~powershell
node GameChecker/cli.cjs storage animwar
node GameChecker/cli.cjs storage animwar --clean
~~~

输出为 JSON。项目盘最低 5 GiB，系统临时盘最低 3 GiB。按当前环境分别对应 E 盘和 C 盘。同盘时必须同时满足两项。空间通过返回 0，空间不足返回 3，命令执行异常返回 2。低于阈值时先保留进度，不新开大型作业。下一次巡检重新检查。门槛用于启动检查，不预留容量，也不强制终止其他进程。

- `run`、`replay` 和独立 M2 保护入口先回收过期目录并检查可用空间。浏览器录制阶段在启动前和各段之间复查。CLI 仅为当前进程及其子进程隔离 TEMP、TMP 和 TMPDIR。独立 M3 候选构建只做空间检查，输出留给调用方。仅核验归档的 `verify` 不触发清理。
- 每次运行在适配器工作区和系统临时区登记独立目录。《归途》使用仓根 `.m9-work`，通用工作区为工具下的 `.work`。正常返回或抛错时只回收本次目录。中断后，只有本机、本工具路径、登记和目录一致，所属 PID 已退出，且创建时间和最后一次修改均已超过 24 小时的目录才可回收。文件被占用时保留登记供后续重试。
- 保留命名报告、录制、手工候选、未登记的调试目录和其他会话的 Git 副本。发现 `.keep`、`.git`、链接、目录联接或登记异常时跳过。不要通过通配符清扫 Temp、`.m9-work` 或 `reports`。另开项目时用相应适配器名替换 `animwar`，省略名称只检查默认工作区和系统临时区。
- 复测命令为 `node --test GameChecker/tests/storage.test.cjs`。测试只在独立目录中模拟低空间、并行使用、异常退出、文件占用和重定向。

## 适配其他游戏

复制本目录的 `cli.cjs`、`core/` 和 `adapters/canvas/` 即可在另一个目录独立运行 2D 样本。新增游戏用单独的 `adapters/<名称>/index.cjs`，再执行 `node GameChecker/cli.cjs run <名称>`。可读 [Canvas 适配器](adapters/canvas/index.cjs) 了解最小实现。只加载本地可信的适配器与单页，它们和既有测试脚本会在本机执行。

| 组件 | 责任 |
| --- | --- |
| [运行器](core/run.cjs) | 选择插件、建立独立目录与浏览器上下文、记录环境及执行错误、生成报告 |
| [录制器](core/record.cjs) | 发送键鼠输入，核对浏览器实际接收序列，逐步采集状态和截图，编码无声 MP4，重新执行输入并报告首个分歧 |
| [结果协议](core/model.cjs) | 区分历史与当前、执行无效与游戏失败，检查同版本构建一致性，生成与核验 SHA-256 清单 |
| [离线报告](core/report.cjs) | 同步播放、定位异常、状态差异、重点案例、筛选、查看证据和复测命令 |
| [连续监测](core/monitor.cjs) | 接收每步输入、间隔和状态副本，按规则汇总首次异常、末次异常、次数及峰值，核对有无监测的两次运行 |
| [角色运动](core/character.cjs) | 根据同一只脚的连续支撑、腾空、移动向量和瞄准方向计算速度与角度。单位和判定阈值由项目传入 |
| [M2 适配器](adapters/animwar-m2/index.cjs) | 接入原有专项与完整保护，提供射击、翻窗、后跑场景及 D1 与 TPS 的逐步对照 |
| [有向连通图](core/reachability.cjs) · [通路](core/traversal.cjs) · [感知](core/perception.cjs) | 独立于具体游戏，区分单向通行、动作停滞、受阻和满足持续曝光条件后的漏检 |
| [空间诊断](core/spatial.js) · [M3 适配器](adapters/animwar-m3/index.cjs) | 插件可用 spatial 返回分层网格、标注和同步轨迹。地图、角色、场景断言和历史校准留在适配器内 |
| [数量与归属](core/ledger.cjs) · [对照表](core/audit.js) · [M4 适配器](adapters/animwar-m4/index.cjs) | 通用层核对收支、归属、观察依据并显示可筛选表格。适配器提供事件、允许的差异、局身份和存储故障脚本 |
| [帧时和热点](core/timing.cjs) · [视听查看器](core/av.js) · [M5 适配器](adapters/animwar-m5/index.cjs) | 通用层统计真实帧间隔并展示原图、音轨和趋势。适配器负责机位、字形对比、音频采样、降速和长测 |
| [组合与覆盖](core/explore.cjs) · [输入缩减](core/reduce.cjs) · [M6 适配器](adapters/animwar-m6/index.cjs) | 通用层生成配对、统计覆盖、归并重复异常、缩短输入。适配器定义可用动作、重复条件、真实输入复核与独立故障对照 |
| [试玩手柄](core/play.cjs) · [画面对照](core/playtest.js) · [M7 适配器](adapters/animwar-m7/index.cjs) | 记录操作前的想法、屏幕、停点和预判，保留参与者观察、定向脚本与机械复放差异。当前汇总使用本轮固定的证据标签和对应的人工评估 |
| [《归途》](adapters/animwar/index.cjs) | 约定起点、坐标、游戏时钟、30 Hz 模拟、规则与版本映射。仅在隔离响应内启用观察接口 |
| [原套件适配器](adapters/animwar/suites.cjs) | 重新构建两岸版、比对产物、调用原脚本、解释各自的报告和退出码，独立验证断桥观测值与动作检查清单 |

### 插件契约

- 导出 `name`、`scenes(root)` 和可选的 `limitations`、`caption`、`runSuites(options)`、`highlights(results)`。未录制时返回空的场景数组。不能交付没有当前版有效断言的报告。额外影响录制的模块在 `drivers` 中登记绝对路径，一并计算驱动指纹。
- 场景指定 `file, group, title, version, kind, fps, steps, viewport, fixture, seed, inputs`。同组的旧版和当前版保持相同步频、帧数和时间原点，`version` 唯一标识单页字节。历史场景 `kind='history'`，用 `expected` 预先列出按判定顺序应失败的 ID。当前场景为 `current`。
- `setup(page,header)` 用于初始准备。可选 `prepare(html)` 仅转换隔离响应，不写回游戏。每步先派发输入，再调用 `advance(page,step)` 或推进浏览器时钟，最后执行 `sample(page,step)` 并抓取整页视口。状态应为有限数值、字符串、布尔值等 JSON 数据，避免真实时间与随机的临时身份。用 `label(step)` 标注画面。
- `inputs` 的步号从 1 开始。同一步按数组次序发送，使用 `{step,action:'down'|'up',code:'KeyF'}` 或 `button:'left'`，移动用 `{step,action:'move',x,y}`。要求按下与释放配对。当前只录制工具驱动的键鼠操作，不监听真实用户输入。指针锁、触屏、多键时序等专项另由既有脚本测试。
- `assess(samples)` 返回 `[{id,ok,step,message,detail}]`。失败的 step 标注在时间轴上。额外的既有套件可用 `runSuites({root,scratch,out,env,log})`，只在新建的 scratch 内执行会写报告的脚本，把新证据复制到 out。返回数组的每项含 `id,title,version,kind,suite,sha256,checkerSha256,errors,checks,evidence,durationMs,command,exitCode`，检查项使用唯一 ID 和布尔结论。历史结果还要有 `expected.count` 和 `expected.idsSha256`，后者是预先登记的有序失败 ID 数组经 JSON.stringify 后的 SHA-256。
- 每轮 `summary.json` 中的 `breakdown.suite` 与 `breakdown.capture` 分开统计。底层 `stats` 统计全部断言，包含同一现象的重复验证。`raw/` 保存原始专项结果，`tapes/` 保存实际输入、种子、起点、状态及异常步，`movies/` 保存视频。主报告内嵌 JPEG 序列。清单用于发现意外修改，不能替代可信来源验证。

## 使用边界

《归途》各阶段使用已核对的版本，M3 增加旧 B、独立 W 和两个起身修复候选。新候选应新增版本映射和清单，保留旧的失败集合和对照，不可直接替换旧单页。若采样驱动、初始条件或构建发生改变，旧轨迹不会被当作同版复测。跨版本比较应运行同一场景的两份对照。

录制适合短时定位，图片保存在内存中。M2 观察指定操作链，长时压力、音频输出、自由试玩、动态探索、移动真机和设计评估另见后续计划。D2 保持暂停。
