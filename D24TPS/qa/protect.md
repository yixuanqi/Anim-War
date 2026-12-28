# D2.4 保留机制回归

在 D24C 工程根目录打开 PowerShell。需 Python 3、Node.js、Chrome、FFmpeg 和 Playwright Core。若未通过 npm 安装 playwright-core，可把 PLAYWRIGHT_PATH 设为本机模块的绝对路径。CHROME_PATH、FFMPEG_PATH 可用于覆盖可执行文件位置。测试全程使用本地候选文件和独立浏览器上下文。

```powershell
py -3 -B qa/protect.py yard --label repeat1
py -3 -B qa/protect_check.py repeat1-yard
py -3 -B qa/protect.py river --label repeat1
py -3 -B qa/protect_check.py repeat1-river
```

每次重跑请更换 label。只做冒烟时使用 --fast 取代默认全套。单项示例为 `py -3 -B qa/protect.py yard --label inspect1 --only details routes`。验收以不带筛选参数的全套结果为准。

- protect.py 不打包工程。它从 M71 复制历史测试和静态资源，把 dist/yard.html 或 dist/river.html 的同一份字节写到临时副本中测试要求的三个旧入口。测试后复核这三份文件的 SHA-256。完整本地中间产物在 ../D24-track/<label>-yard 或 ../D24-track/<label>-river，包括 JSON、截图和测试用无声视频，不加入发布包。
- 可归档结果位于 evidence/protection/<label>-yard 或 evidence/protection/<label>-river。summary.json 记录执行顺序、退出码和用时。fixtures.diff 列出临时测试适配，原始脚本和游戏文件均未覆盖。protect_check.py 独立读取测试结果，还会把 Node 与 Chrome 的十条路线逐项比对、检查视频哈希和覆盖数量，在全部通过后生成 verified.json。若 atVerificationMatchesDist 为 false，应对新版本重跑。
- raw-world 和 raw-art 为旧断言的原样诊断，保留其原始失败。旧断言把 M6 存档前缀、旧路线事件作为必须条件，B 还要求走到旧关底就结束。适配后的美术检查要求 D2.4 私有存储，运行时检查完整键名，并向旧版和其他分支的键写入哨兵再验证其原值。B 的临时 Node 文档替身补 Element.after，Chrome 使用浏览器原生实现。
- 旧 ditch 路线的拆门、抬担架记录原为 5832、6090 tick。双重视线复核后，必须在 5910、6126 tick 记入。原 10800 tick 一响发动机就被记作看到转弯，改为 10824 tick 只记目击启动。11136 tick 粮车离院时距观察者太远，不再唤醒等待。固定输入结束点由 13930 tick 的 18:14 改为 13594 tick 的 18:11。B 在旧关底继续游戏。除此以外，保留逐项等值比较，覆盖十条轨迹的路径位置、时刻、姿态、受伤、背包、事件和受阻记录。
- A 运行原院落 13 组浏览器用例、核心交互、三姿态交互、资产和分区、Node 世界状态、角色绑定、故障注入、四帧率动作抽样、工友动作、完整 B 修复动作矩阵及 M7.1 原阈值。parity 使用同一候选的默认动作、固定 A、固定 B、反复切换和独立 B 五条执行路径，预置相同 run24。它验证动作开关不改变游戏状态，不把不同版本的剧情改动误算成动作缺陷。
- C 默认全套与 A 一样保留 28 个执行项，以无片段的连续关卡入口回归。通过扩充角色表及对应夹具，将历史矩阵从 A 的 6 名、B 的 8 名 NPC 扩展为 12 名，仍执行故障注入、动画矩阵与切换等值检查。--banks 仅用于快速筛选，跳过动作矩阵，不作为完整验收。河岸路线、守卫和独立入口另由关卡专项测试覆盖。M7.1 专属动作审阅页、旧作品和构建器的测试不计入本次候选运行数。
