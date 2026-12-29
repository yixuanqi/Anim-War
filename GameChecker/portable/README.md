# Game Checker 1.1.0 离线接入

新录制和回放均使用无头 Chromium、临时上下文和页面级虚拟键鼠。指针锁在文档中模拟，所有测试均不接管系统光标。该结果无法验证系统原生指针锁行为。适配器使用检查器传入的页面。禁止连接正在使用的浏览器或切换为桌面输入。旧版录制请使用原有清单核验，在新版下重新录制后再配对回放。

在解压后的顶层目录运行命令。该目录包含 GameChecker。运行需要 Node.js 和 Chrome，已验证 Node 24.15.0、Chrome 159、Windows x64。随包附带 playwright-core 1.62.1 及许可文件，不需要安装 npm 依赖。使用系统 Chrome 或通过 CHROME_PATH 指定可执行文件。检查器会检测 FFmpeg，缺少时 HTML 仍可逐帧播放。使用可信的本地单页和适配器，预留项目盘 5 GiB 与临时盘 3 GiB。

## 在全新目录运行 ASTRA

工具包不含游戏和个人数据。将授权的 v0.30.2 离线版复制到 game/index.html，不能使用依赖外部资源的网页入口。核对 SHA-256 为 901cc0abdce60f93208f81c1729f762baa6db724a0f065d4c11caa0e5805d056。PowerShell 示例中的源文件路径按实际位置替换。

~~~powershell
New-Item -ItemType Directory -Path game -ErrorAction Stop
Copy-Item -LiteralPath 'D:\Games\ASTRA.html' -Destination game/index.html
node GameChecker/portable/check.cjs astra
node GameChecker/cli.cjs run astra --label flight
node GameChecker/cli.cjs replay astra --from flight --label again
node GameChecker/cli.cjs verify --from flight
node GameChecker/cli.cjs verify --from again
node GameChecker/portable/pair.cjs astra flight again
node GameChecker/tests/review.cjs flight
node --test GameChecker/tests/m8-contract.test.cjs
~~~

每条命令需退出 0。环境检查应显示 local、webgl2 为 true。如果环境中曾手动设置 PLAYWRIGHT_PATH，请在本次进程清除该变量以使用随包依赖。复测需换两个新标签。打开 GameChecker/reports/flight/report.html，在「安全航迹与续航」和「推进与松键」切换，点击历史异常跳至断点。「历史」栏表示人工故障。正常组与对照组加载同一文件。CLI 退出码 1 表示当前断言失败，2 表示执行无效，storage 空间不足时为 3。

## 无游戏时试跑模板

~~~powershell
node GameChecker/portable/pack.cjs stars ../stars-demo
Set-Location ../stars-demo
node GameChecker/portable/check.cjs stars
node GameChecker/cli.cjs run stars --label stars1
node GameChecker/cli.cjs replay stars --from stars1 --label stars2
node GameChecker/portable/pair.cjs stars stars1 stars2
~~~

打包的目标必须为尚不存在的新目录，父目录需已存在。模板正常组收集两次，故障组吞掉 Enter。第三个游戏可复制 portable/template/index.cjs 到 adapters/自选英文标识/index.cjs，按该游戏定义可观察量、页面级虚拟键鼠、固定步长与正常/故障对照。通过 pack.cjs 自选英文标识 新目录 已授权单页 创建独立副本。该脚本面向本包这样的单页场景适配器，复制该适配器目录中的所有文件，请只放需要的文件。额外影响回放的文件路径登记在 drivers 中，写入 fixture 的前提必须可序列化。更换版本时重新校准规则和样本，不沿用已有录制。

每个场景有独立上下文，唯一导航地址为 http://replay.invalid/index.html，字节在本地回送，其他请求拦截并报错。每步依次发送输入、核验可信浏览器事件、推进时钟、读取状态、抓图。setup 和 advance 可布置环境，assess 仅根据采样判断。对照使用 kind=history，expected 是按顺序命中的异常 ID。配对验收要求同组使用相同输入。固定时钟采样无法衡量真实性能。依赖多资源、服务端或多人同步的游戏需要另行设计接入方式。

## 证据兼容

- manifest.json 的 format、summary.json 和 tapes/*.json 的 schema 均为 1。清单以相对路径登记 SHA-256。报告内嵌画面，轨迹包含单页与驱动摘要、输入、步长、视口、前提、各步状态和异常。保留整份标签目录。
- verify 离线核对清单、汇总和轨迹关联，无需加载游戏。回放还校验项目、场景集合、构建、驱动和采样前提，按原输入逐步比较。pair 进一步按现有适配器检查必需场景、对照输入与异常签名，重算断言并核对两份轨迹字节。只用于本包的确定性录制场景。
- 摘要用于检出证据变动，不能认证作者或抵抗整套文件和清单被替换。未做逐像素或听感等价判断。两份报告的时间戳、耗时和截图允许不同。
