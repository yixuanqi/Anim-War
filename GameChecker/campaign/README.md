# 战役检查 · P3 规则与 P4 两章实景

本模块与冻结的 1.1、2.0 和 2.1 并存，运行时只读仓内源码。需要 Node.js，验收环境使用 24。以下命令从仓根执行。

~~~powershell
node --test GameChecker/campaign/scan.test.mjs
node GameChecker/campaign/scan.mjs
node GameChecker/campaign/scan.mjs --chapter c2
node GameChecker/campaign/scan.mjs --chapter c2 --prefix readRoster.fold.post
node GameChecker/campaign/scan.mjs --chapter c5 --prefix fold.alley.echo.carry.watch.dark.culvert
node GameChecker/campaign/scan.mjs --report fresh
~~~

默认仅在标准输出写 JSON。用 `--report fresh` 在独立工作根下新建 `runs/campaign-<UUID>/scan.json`。工作根沿用 `ANIMWAR_WORK_ROOT`、`.m9-work/storage.json` 或仓内 `.m9-work`。指定标签时仅接受 1 至 48 位字母、数字、连字符或下划线，首字符须为字母或数字。拒绝重复标签与链接。

## 如何看结果

- 退出码 0 表示本次选择的检查通过。1 表示扫描失败，2 表示参数、环境或报告写入失败。失败时先看 `firstFailure.path` 和 `reason`。动作序列末项可能是本应拒绝的非法命令。存储故障专项及扫描之外的失败另查错误说明。
- `sourceSha256` 汇总本模块、战役核心与章节的 mjs 源码。沿用 Game Checker 的树散列实现。`coverage.traceSha256` 记录所选范围内每条完整前史、重开后的状态和运行时可选动作，有任一项变化就要重审。相同输入复测时比较上述两项。不要把输出路径或标签当成版本依据。
- `--chapter` 选 `c1` 至 `c5`。默认用合法的前章动作生成该章全部入口。可选 `--prefix` 以点分隔动作，必须恰好停在选定章的入口。不能手填跨章状态。单章会检查下一章落点的存档和选项，不操作后续章节。重开次数包含生成入口与读取下一章落点。
- 全程从白石教堂外的标准开发起点出发，逐步调用正式战役规则和双槽存储，用独立内存存放字符串，每步重新打开读取后再做选择。只有全程模式追加高消耗、坏档、旧页、写失败、练习与游玩隔离、时间与证据篡改等专项。任何路径死路、预算超限或状态不符都停止，不给部分扫描签发通过。

## 现有规则覆盖

| 章节 | 入口前史数 | 离章或结局数 |
|---|---:|---:|
| 双溪河的第一夜 | 1 | 10 |
| 消失的伤员 | 10 | 40 |
| 封锁区 | 40 | 160 |
| 北坡 | 160 | 320 |
| 归途 | 320 | 784 |

顺序不同的动作分别保留。第一章两项调查均可跳过，均执行时顺序可交换。五种调查历史乘两个出口得到十种入口。第二、三章各增一项可选观察与两个出口，第四章再分两路。第五章的 320 种入口中，48 种有全部观察，仍可放弃深究。每种入口至少有两种收尾，符合条件的 48 种还可以对齐后选择任一普通去向或翻面。共 784 条命令历史，不表示 784 个独立结局或任何玩家触发概率。

三项观察各缺一项时，检查选项和直接发命令两条通道。对齐后未明确翻面、遗漏任意观察、跨局冒用或篡改见闻，都不能激活特殊结果。每个被测状态两次读取过场，核对内容一致、状态未改、常规场景中未出现隐藏场景特有标识。该规则只能发现已知标识泄漏，剧情是否过于直白仍需盲评。扫描 JSON 含剧情标识，仅供研发查阅。

西桥交火、预警和受击分别取前一步、当步和后一步，专项只核对离开现场后的战役时钟。有人占用桥面时的延迟落板仍由实景测试负责。

## 扩展与边界

`engine.mjs` 接受独立的可选命令、章节与结局预测器。`animwar.mjs` 存放项目判据和故障专项。改章节时先根据已审查的设计补正反例，再实现规则并复核历史数变化。禁止从被测运行时自动生成通过标准。故障注入测试另用双章航行图验证通用遍历以及异常检测。

这里穷举的是当前有限动作图的零额外消耗路径。伤势、物资和时间的组合只做专项抽测。地图、镜头、独立体验与实际时长另行验收。

## P4 实景验收

从仓根运行以下命令。构建标签每次唯一，页面参数为仓内相对路径。浏览器使用 Game Checker 提供的无头 Chromium、隔离的新上下文与虚拟按键，不打开用户浏览器。输入脚本只读画面、场内状态和测试上下文的存档。不能向游戏写坐标、物资、故事标志或下一章落点。

~~~powershell
$tag = [guid]::NewGuid().ToString('N')
py -3 -I -B -X utf8 Campaign/build.py --label $tag --work-root (Join-Path $PWD '.m9-work')
$page = ".m9-work/runs/campaign-$tag/Homeward.html"
node Quality/qa/campaign.cjs $page
node Quality/qa/campaign-ui.cjs $page
node Quality/qa/campaign-field.cjs $page --report
node Quality/qa/campaign-field.cjs $page --east --report
node Quality/qa/campaign-field.cjs $page --late --report
node Quality/qa/campaign-field.cjs $page --state --report
~~~

前两条浏览器测试保留河谷与 R7.1 的逐字段对照以及独立文字推演，包括 390 × 844 界面检查。实景运行器 `campaign-field.cjs` 另开新档。在教堂外按 F 并选择进入教堂，走到第三章边界。无参数时执行后巷和邮亭各接担架与追踪的四条路线。每条独立存档，进第二章后保存回目录，刷新，再接续。抬运还要验证放在干台和抬到半路时的两次恢复。

| 选择参数 | 覆盖及边界 |
|---|---|
| `--route alley-carry` | 指定一条，另可选 `alley-trace`、`post-carry`、`post-trace`。西桥线碰正门、开晾布架、绕过展开后的支架，在水轮旁等待完整敲击 |
| `--east` | 东桥实走，邮亭接追踪。没有提前调查，不得凭空核收三人 |
| `--late` | 同一东桥路线，在北岸伏下后用游戏的 T 等候 27 次。次日断桥、空房、干台接替与旧窑交接分别验证 |
| `--state` | 在教堂按 C 蹲下、关闭声音，核验存档、续档、切章、接担架时站起及后续静音 |
| `--hike` | 用“从教堂起步”单独排查地图，可配合默认、`--route` 或 `--state`。报告标明 practice，不能用于声称断渠新档通过 |
| `--report` | 额外在配置的工作根创建 `runs/field-<UUID>/`，保留 field.json、关键画面及散列；失败留 firstFailure、当时状态和 failure.jpg。默认只向标准输出写 JSON |

独立判据 `field.mjs` 核对真实入口坐标、前史、抄件、见闻、交接结果、消耗与时间。测试先以错误落点、提前线索、人为增加的签收、重复计时和担架恢复偏差检验判据。实际过场在各个动作发生的时段取两个对应画面，排除字幕和按钮后比较中央区域，还检查暂停期间时钟不动。该比较只能说明画面发生变化，手掌是否贴合横杆、表演是否可信等需人工或独立评审。

报告中 `chapter1Seconds`、`chapter2Seconds` 和 `seconds` 来自实走模拟步数除以 30，含按键、调查与检测绕路，不含固定过场、菜单停留和过夜快进。固定过场另记 `films` 中的取样及跳过状态。开场按跳过，`wallMs` 是验证程序耗时。不能把这些值当作新玩家平均通关时间或留存率。

## 给初见试玩者的独立入口

只给试玩者下面这段操作说明和目标页面路径，不要发本页、分支表或测试路线。先从空档自由行动，允许绕路、重试和随时退出。

> 在仓根的交互终端执行 `node GameChecker/campaign/play.cjs 页面相对路径`。终端显示 DIR 目录与第一张 000.jpg，此后仅根据画面和普通控件操作。每行可输入 `click 600 350`、`w 2300`、`Shift+w 900`、`ArrowRight 200`、`f`、`wait 1000`、`shot` 或 `reload`。多个动作可用分号连接。每行结束额外推进 100 毫秒并在该目录生成下一张图片，思考期间世界不会自动前进。输入 `quit` 收尾，play.json 保留指令、图片散列、已推进的虚拟时间和墙钟时间。告诉我你在哪儿改变了计划，什么时候想继续或离开，哪些事情是你亲眼见到的。
