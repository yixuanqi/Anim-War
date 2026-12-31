# 《归途》Git 与验收产物管理

适用于游戏仓。美术仓 M8 独立管理。历史导入过程见同目录 GIT.md。根 AGENTS.md 的当前约定优先于旧版示例。

## GIT0　记录基线与保全

本轮基线为 `59a3e553de8a290c6579c2b2600eb17fecb8b4c8`。原暂存区 0 项，已跟踪 18,074 项，工作区改动仅 PROGRESS.md，另有 38,522 个未跟踪文件，合计 15,202,821,060 字节。Git 界面折叠目录时应展开到文件统计。

```powershell
git --no-optional-locks status -sb
git --no-optional-locks diff --stat
git --no-optional-locks diff --cached --stat
git --no-optional-locks ls-files --others --exclude-standard
```

当前设备的 `.artifacts-local/archives/git0-59a3e55/` 含原清单 before.json、路径/散列/大小对照 index.json、按内容去重的 store.zip、全量回读后的 receipt.json。该本机存档不随 Git 传递，不能把删除项目、磁盘损坏或全仓清理视作可恢复操作。迁移磁盘时另存整个归档并先校验。临时恢复目录必须不存在，禁止覆盖原件。

```powershell
py -3 -I -B -X utf8 tools/git_cache.py verify
py -3 -I -B -X utf8 tools/git_cache.py restore --prefix D24R7 --dest .m9-work/recover-r7
```

另有四个已被历史 GameChecker/.gitignore 忽略的 run / replay 批次，共 38 个文件。单独保存在同级 git0-ignored，恢复时使用 --label git0-ignored。主归档的 retire-plan.json 记录两组待回收路径，retired.json 记录实际结果。归档是可恢复的历史材料，不是当前测试的运行依赖。

今后特殊清理如需快照，可先用 `snapshot --label <新名称>`，同名拒绝。只覆盖未暂存的可见变化和指定旧输出目录里的未跟踪文件，拒绝暂存变更和删除项。不要把快照当作全机或整个仓库备份。

## GIT1　确定交付范围

| 类别 | 位置和处理方式 |
| --- | --- |
| 源码、测试、构建脚本 | 直接版本管理。包括 D24R7 的 13 份草稿、两个 R7 测试和 v2/v21 的实现、规则、题目、锁、摘要与交付清单 |
| 现有受管文件 | 保留 Git 历史、构建叠层、原有离线单页和验收证据。禁止批量移出索引 |
| 必需历史输入 | Quality/baselines/catalog.json 将 6,900 个路径映射到 28 个已校验分卷。v2 为 364 项、v21 为 365 项、其余 6,171 项用于历史报告、回放、兼容验证和保留历史脚本 |
| 本机保全 | 原始完整归档、可选的完整旧账本和未选用实验留在本机。其他机器只能恢复交付清单中的证据 |
| 日常输出 | 独立批次目录内的报告、视频、截图、帧数据、缓存和临时副本。不得加入交付清单 |

历史分卷是已有验收契约的一次性迁移，共 1,026,138,911 字节。每卷以 SHA-256 作为条目名，目录表保留原相对路径。新验收默认保留可重跑的输入、最小复现、关键前后帧、散列、结果摘要与失败说明。按需单独归档原始素材，避免反复提交整批二进制。新证据如确有旧契约依赖，复核引用与授权后单独扩充目录表，不重打旧卷。

## GIT2　版本与提交

1. 单一日常源码树。变更使用短期分支，版本通过受控标签标记。冻结版在新批次验证，不以复制目录或覆盖文件方式替代版本管理。
2. 在 `tools/delivery.files` 登记拟新增文件并逐项检查。临时 Git 树使用 HEAD、已跟踪路径的当前改动和显式登记的新文件。未登记的新文件、隐藏的清单条目、冲突和部分暂存会阻止导出。已跟踪的改动仍需单独审查。已有版本的验收输入不可直接改写。
3. 只有获得明确授权才逐模块暂存和提交。核对 `git --no-optional-locks diff --cached --name-status`、`git --no-optional-locks diff --cached --check` 和对应未跟踪清单。没有明确授权不提交、推送或部署。未提交的改动在远端克隆中不存在。
4. 已跟踪文件不受新增 ignore 规则保护。禁止对全仓执行清理、强制添加、批量取消跟踪或修改全局换行配置。不要将本机归档、运行目录、M8 或其他工程加入 Git。

## GIT3　日常复测

需要 Python 3.10 以上、Git、Node.js、Chrome 和 playwright-core。通过 GameChecker/core/run.cjs 获取隔离环境。可以提供 GC_PLAYWRIGHT_MODULE 和 CHROME_PATH 的本机路径。浏览器全程无头、虚拟键鼠、独立上下文。隔离失败立即停止。

```powershell
node tools/qa-run.cjs GameChecker/cli.cjs run canvas --label smoke
node tools/qa-run.cjs Quality/qa/r71play.cjs D24R71
node tools/qa-run.cjs GameChecker/v21/scan.cjs check71 D24R71 route support tempo
```

输出根按进程变量 `ANIMWAR_WORK_ROOT`、本机 `.m9-work/storage.json` 的 root 字段、仓根下 `.m9-work` 的顺序选择。外部目录必须可写、独立且为本地绝对路径，例如 `{"root":"F:/AgentWork/AnimWar"}`。显式配置不可用就停止，不回退到源码区。每次创建 `runs/<批次>/work`，默认随机批次。通过 `--label` 指定外层批次时置于脚本名之前。脚本自己的标签放在脚本名之后。

完整导出会临时写入约 5 GiB。只需要重复扫描封存的 2.1 样本、使用默认工作根，且已执行过 hydrate 时，可从仓根直接使用原有的专用隔离入口。该命令自带受控无头环境，只在 .m9-work/gc21-scan-<标签> 新建结果，不回写历史报告。该快捷方式不能替代 GIT5 干净副本验收，也不适用于写入旧证据目录的脚本。

```powershell
$scan = [guid]::NewGuid().ToString('N')
node GameChecker/v21/scan.cjs $scan D24R71 route support tempo
```

通过 qa-run.cjs 启动时，外层 run.json 记录脚本、起止时间、退出码和输入回收情况。旧脚本的输出相对路径保持不变。成功后只回收本次副本中逐文件验证身份、版本、散列未变的输入。失败、路径冲突或使用 `--keep-work` 时保留现场。使用跨目录报告或需要再次启动副本时指定 `--keep-work`。批次验收前先提取需要长期留存的证据，避免积累整仓副本。

## GIT4　恢复与防回流

```powershell
py -3 -I -B -X utf8 tools/git_delivery.py hydrate
py -3 -I -B -X utf8 tools/git_delivery.py check
py -3 -I -B -X utf8 tools/git_delivery.py tree
```

新克隆首次使用先恢复。已存在且散列一致的文件跳过，冲突、链接、归档损坏均拒绝。check 同时扫描被忽略的旧输出目录，发现未登记文件须查明归属。不要靠扩大忽略规则消除报警。tree 仅创建临时 Git 对象和索引，退出时释放，真实 Git 暂存区保持原样。版本清单与压缩包一起管理，旧版验证器的规则与散列保持原值。

## GIT5　干净副本验收

```powershell
node tools/qa-run.cjs --keep-work tools/clean-check.cjs
node --test Quality/qa/acceptance-deps.test.cjs
node Quality/qa/acceptance-deps.cjs check --rev HEAD
```

第一条从临时 Git 树检出全新目录，只恢复已声明的证据。按退出码及 `work/.m9-work/git5/proof.json` 和步骤日志验收。重建 R7.1 两页并比对散列，核对 1.1.0、2.0、2.1 冻结内容，运行单测、R6 兼容、Canvas、普通章节以及通行、支撑和动作三组实景扫描。原 R6.8 缺失 R5-access3 原始凭证，严格检查预期在 `ledger/groups` 停止，不颁发旧证书。缺文件或其他失败均不能算作复现。

后两条在有 Git 历史的主仓执行。R6.8 的历史清单按 328b3c8 原样重建，同时核验当前 HEAD 的必需资源。它们不能单独验证待提交文件。验收结论只适用于实际导出的内容和已运行的用例。
