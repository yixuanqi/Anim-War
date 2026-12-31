# 《归途》游戏仓协作约定

## 接续入口

1. 先读本文件、`PROGRESS.md` 和 `ROADMAP.md`，再看 `git --no-optional-locks status -sb`。若有更新的工作副本，按进度记录核对，保留未提交改动。
2. `Anim-War-Next.md` 是原交接资料。其第七节和 `NEW-CHAT.txt` 中的历史开工指令不代表本轮授权。以当前用户指令和本地进度为准。
3. 本仓根是 `AnimWar`。D2.4-TPS 是历史构建基线。复测该基线时先读 D24TPS/AGENTS.md、PROGRESS.md、QA.md、PLAYTEST.md 与 README.md。D2 暂停。D24TPS/dist/compare.html 直接试玩，checker.html 逐帧查看。D24D 为冻结对照 D1，线上仍是 D1。D24C 为旧 C，所有历史版本保留。`D24/dist/yard.html` 是 A 院落对照。`D24/M71/` 是冻结的 M7.1，旧动作 A/B 与本轮阶段名无关。
4. 美术仓在 `M8/`，有自己的 Git、AGENTS、进度与路线图。在该目录单独开启美术会话。游戏仓忽略整个目录，不能把它作为 gitlink、子模块或游戏运行依赖。只在明确进行美术交接或双仓复核时读取。两个仓各自保存、各自恢复，单独克隆游戏不会带回美术仓。

## Git 与复测约定（GIT0～GIT5，所有会话优先遵守）

- 当前游戏候选是 `D24R71`。先读其 README.md 与 build.json。当前冻结游戏开发，保留 D24TPS → D24W → D24R → D24R68 → D24R69 → D24R71 的重建链、所有历史版本与 D24R7 的 13 份未完成草稿。Checker 2.0 / 2.1 严格基线含该草稿。未经授权不得删版本、改游戏或更新旧验收散列。
- 开工和收尾都运行 `git --no-optional-locks status -sb`、`git --no-optional-locks diff --stat`、`git --no-optional-locks diff --cached --stat` 和 `git --no-optional-locks ls-files --others --exclude-standard`。区分已暂存、未暂存、未跟踪、被忽略，检查新增源码、测试、盲题、配置、文档、锁和验收输入。不要借清缓存移除未识别文件。保护已有暂存，禁止全仓添加、强制添加报告目录、全仓取消跟踪、reset 或 git clean。
- 新版本默认在同一源码树增量开发。经授权后用 `work/<主题>` 分支，游戏与 Checker 分别用 `game/r<版本>`、`checker/v<版本>` 标签，按游戏、Checker、测试和文档拆分审查。冻结版本禁止覆盖。临时对照、试验和整仓快照不得复制成新的受管版本目录。未经明确指示不提交、打标签、切分支、设远端、推送或部署。
- 除 Git 已跟踪的历史原件，`Quality/evidence`、`Quality/logs`、`GameChecker/reports` 和旧版本封存结果都是只读位置。禁止在这些目录里写源码、新测试、日常输出或直接运行会改写它们的旧命令。下文及历史 README 示例一律在隔离副本中执行。新脚本必须支持独立输出目录、唯一批次、拒绝覆盖，结束时记下退出码、散列、首败输入与必要证据。
- 常规复测从仓根用 `node tools/qa-run.cjs Quality/qa/r71play.cjs D24R71` 或 `node tools/qa-run.cjs GameChecker/v21/scan.cjs fresh D24R71 route support tempo`。默认写入 `.m9-work/runs/<唯一批次>/`。可用 `ANIMWAR_WORK_ROOT` 或 `.m9-work/storage.json` 指定可写的仓外绝对路径。成功只回收本次未变输入，保留新增和修改项，失败保留现场。需要完整副本时加 `--keep-work`。禁止跟随链接或覆盖同名批次。
- 新克隆先运行 `py -3 -I -B -X utf8 tools/git_delivery.py hydrate`，只按 `Quality/baselines/catalog.json` 恢复验收文件并查验 SHA-256，冲突即停。只提交经审查的复现输入、规则、摘要、失败样例和必要验收证据。完整录屏、逐帧日志、批量截图与中间副本保存在独立产物区。不得把所有结果都打包提交。历史兼容归档只做一次，详见 `M9/GIT-WORKFLOW.md`。
- 新增拟交付文件逐个复核后登记到 `tools/delivery.files`，每行一条仓根相对路径。提交后可移除清单中已纳入 HEAD 的条目，保留清单本身。交付前运行 `py -3 -I -B -X utf8 tools/git_delivery.py check` 与 `node tools/qa-run.cjs tools/clean-check.cjs`。前者还检查被忽略的目录，后者从 HEAD 和工作区变更构造独立 Git 树，实际重建并运行 Checker。清单不能替代审查或授权。验证后再按模块精确暂存已获授权的文件。
- `.artifacts-local/archives` 是本机可恢复归档，未进入 Git，不能当作缓存清理。仅回收已核对归属、范围、可再生性和备份的当前批次。禁止对 `.m9-work`、独立美术仓或证据根目录整树清空。遇到未知增量先保留并报告。

## 键鼠隔离（所有会话及独立 Agent）

- 后续工作不得占用用户真实鼠标和键盘。常规检测、独立试玩、盲测、回放、截图和报告复查统一使用 Game Checker 受控的无头 Chromium、独立临时上下文与页面级虚拟键鼠或触摸事件。看画面用页面截图或录帧。不要使用桌面 CU、有头浏览器、用户浏览器配置、系统输入注入、移动系统光标或抢前台焦点。
- 新脚本从 `GameChecker/core/run.cjs` 的 `environment()` 获取 `chromium` 与 `env`。启动旧脚本、子进程和 Python → Node 链路时完整传递这个 `env`。不要直接加载原始 Playwright 或连接已有浏览器。隔离失败就停止相应用例并报告，禁止自动切换到桌面操作。下文以及旧目录 README 中的浏览器命令也遵循此约定。
- 指针锁只在测试上下文内模拟，禁止改游戏源码、交付单页、玩家设置和真实存档来配合检查。专项用 `node tools/qa-run.cjs GameChecker/tests/pointer-lock.cjs D24TPS` 或 `node tools/qa-run.cjs GameChecker/tests/pointer-lock.cjs D24R`，覆盖虚拟授权、缺失、拒绝、延迟和触摸。历史名称 `native` 在此仅指虚拟授权成功路径。保留原生专项脚本，本机禁止绕开隔离直跑或宣称已验证系统锁鼠。

## 基线与构建

- 保留完整 `D24` 作为对照。D24C 已建立并独立构建，不要用原 B 覆盖。后续先读进度并核对来源。改源码在 `game/`、`motion/`，测试在 `qa/`、`tests/` 和 `review/`。禁止用 `compose.py` 重置、编辑交付单页或从远端覆盖本地候选。
- 测试会改写同名截图和报告。以下旧版 PowerShell 在隔离副本的仓根运行，创建独立复测目录。只跑构建需 Python 3。浏览器测试需 Node、Chrome 和 playwright-core。已有环境可设置当前进程的 `PLAYWRIGHT_PATH`、`CHROME_PATH`、`FFMPEG_PATH`，无需全局安装。
- TPS 在 D24TPS 内先只读运行 py -3 -I -B -X utf8 qa/verify_tps.py。复测按 D24TPS/README.md 新建隔离副本。正常章使用 d24.tps.banks、断桥片段用 d24.tps.preview.banks、练习用 d24.trial。
- 脚本在对应游戏副本内运行。复测 D1 先在 D24D 内运行 py -3 -I -B -X utf8 qa/verify_d1.py，再按该目录 README.md 在隔离副本执行。复测 C 先核验 D24C 快照，再按 D24C/README.md 在隔离副本执行。下面的 D24 示例仅复测历史 A/B。保护套件、打包工具会使用它的同级目录，不能在游戏仓根直接摊开 D24 内容。

以下复测示例在专用 PowerShell 子进程内执行。先加载隔离入口，供后续全部旧版浏览器脚本继承，结束后退出该子进程。

~~~powershell
$checkerEnv = node -e "const {env}=require('./GameChecker/core/run.cjs').environment(); console.log(JSON.stringify([env.PLAYWRIGHT_PATH,env.GC_PLAYWRIGHT_MODULE,env.CHROME_PATH]))"
if ($LASTEXITCODE -ne 0) { throw '无法加载 Game Checker 键鼠隔离入口' }
$env:PLAYWRIGHT_PATH, $env:GC_PLAYWRIGHT_MODULE, $env:CHROME_PATH = $checkerEnv | ConvertFrom-Json
py -3 -I -B -X utf8 tools/m9_verify.py
$run = Join-Path $PWD ('.m9-work/' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $run -ErrorAction Stop | Out-Null
Copy-Item -LiteralPath .\D24 -Destination $run -Recurse -Force -ErrorAction Stop
Push-Location -LiteralPath (Join-Path $run 'D24')
try {
    py -3 -B -X utf8 make.py
    Get-FileHash -Algorithm SHA256 -LiteralPath dist/river.html,dist/yard.html
    node qa/launch.cjs
    node qa/layers.cjs
    node qa/continuity.cjs
} finally { Pop-Location }
~~~

逐条核对退出码、报告中的单页散列及错误数组。完整保护套件在上述副本内依次运行，标签不重复，`--only` 与 `--fast` 都是筛选。用 `qa/package.py --verify` 复核归档证据时，不计为新跑测试。更多命令见 `D24/README.md` 和 `D24/qa/protect.md`。

~~~powershell
$tag = 'check' + (Get-Date -Format 'yyyyMMddHHmmss')
py -3 -B -X utf8 qa/protect.py yard --label $tag
py -3 -B -X utf8 qa/protect_check.py "$tag-yard"
py -3 -B -X utf8 qa/protect.py river --label $tag
py -3 -B -X utf8 qa/protect_check.py "$tag-river"
~~~

## 存档与验收

- 只使用隔离的浏览器上下文。B 的三个入口为 `animwar.shuangxi.d24.banks.{chapter|shore|ford}.D`，A 为 `animwar.shuangxi.d24.yard.D`。主键选同局 `.0` 与 `.1`，`.history` 用于主动回顾。测试续档、坏档和重开不得读取或清空玩家的真实存档。
- D1 使用 animwar.shuangxi.d24.d.banks.{chapter|shore|ford}.D，快捷片段使用 d.preview.banks。D0–D1 已完成，未经授权不推进 D2，旧输入回放与独立存档体验分开记录。
- C 使用 animwar.shuangxi.d24.c.banks.{chapter|shore|ford}.D，旧键写哨兵验证。快捷入口不能替代正常剧情，机械回放、自动化、独立盲测、真人反馈分别记录。
- 每轮更新 `PROGRESS.md`，写明工作副本、版本与散列、改动、首个失败输入、复测、未测、恢复方式和下一步。未经明确指示不提交、不设远端、不推送、不部署。

## Git 首次导入与新克隆

原始 SHA256SUMS 只描述交接快照，不覆盖新增的 D24C 和 D24D。D1 用 D24D/qa/verify_d1.py 独立核验。C 独立清单在其目录内，首次运行 py -3 -I -B -X utf8 qa/package.py --verify 复核。修改源码后应保留变更并比对差异，不要直接重写旧校验值。首轮或恢复后运行 `py -3 -I -B -X utf8 tools/m9_verify.py --index`。双仓本地复核加 `--with-m8`。只查原件可去掉 `--index`。用 `--strict` 可要求普通添加也逐字节相同。脚本创建临时索引和对象目录，不动真实暂存区。新增协作文件另列，不回填原清单。

两个仓仅使用本地 `core.autocrlf=false` 和根 `.gitattributes` 的 `* -text`。游戏内三份 `.gitattributes` 有更高优先级。首选在有权限时检查本仓 `.git/info/attributes`，仅当文件不存在时创建一行 `* -text`，已有规则先逐项复核。该文件和本地配置不会随克隆传播。不要修改 D24 内层规则。首次导入前详读 `M9/GIT.md`，避免直接全仓添加。
