# 《归途》双溪河的第一夜 · 晒谷院 M6 本地候选

**[在线试玩 A/B](https://yixuanqi.github.io/PhotoGallery/anim-war-m6/?v=254b0467)**　[验收记录](Anim-War-M6-QA.md) · [模型源码](B/art/models/) · [三轮性能](evidence/perf/PERFORMANCE.md)

本目录收录 M6 的完整验收工程。2026-12-28 交付报告中的发布状态和回退说明保留验收时点的记录。发布时仅调整说明与元数据，并把 A、B 两份 qa/sx/perch.cjs 的本机绝对路径改为标准模块名。evidence/snapshot-01b.json 记录原始快照，evidence/snapshot.json 核对仓库副本。三份试玩 HTML 与交付页逐字节相同。工程内的脚本命令均在 m6 目录下执行。

解压到新目录，使用支持 WebGL 的桌面 Chrome 或 Edge 打开 `dist/Anim-War-M6-AB.html`。可断网运行，不需要服务器。需要单版时打开同目录带 A 或 B 后缀的文件。请以本页为入口。A、B 目录中沿用的旧 README、NEXT、D.html、历史 QA 和早期实验数据用于追溯，均不代表本轮生成物。不要用旧交接包替换 A/B。

## 两种体验

- **快速对比**　默认 B，选择机位或按左右键，按 J 切换。进入“自由走访”，按 F 开门，按 W 直行至绿色急救箱，停稳后按 F 掀盖，等盖子抬起再按 F 搜索。按 2 到修车棚，往蓝箱走一小步，试着在翻找时后退。按 6 看路单。L 返回对照页。走访保留院内勤务，免战，不存档。
- **正常潜入**　从断渠醒来。开局伏地、负伤，沿院北横路离开即可，不必拿物资。过秤房开局敞开，靠近门框拉绳可以关门。门口净纱、柜台路单、外围水壶均保留。新箱与原物资共享领取记录。门和箱子可用站姿或蹲姿，卧姿能伏低记路。没有把试验里的捷径带入战役。
- **观察勤务**　保持初始朝向向前匍匐约 5–6 秒，停在断栏附近，用 E 细看，略向左看蓝门。安全时 T 等待，遇见动静会停，再按 T 继续。约 16:41 拆门，16:47 抬人，16:53 安置，17:40 发车。受惊、缺员或故障可改变这些时间。
- **按键**　WASD 移动，拖动鼠标或方向键转头，Z 卧倒或起身，C 蹲行，Q 急卧，B 包扎，Y 饮水，M 家书，Esc 暂停。走访专用数字 1–6 为移门、车棚、柴房、水塔、急救箱、路单。J 切换会传递当前局的状态，行动中、遇敌或目标位置有实体时会拒绝。L 返回前请留意是否具备安全保存条件。
- 存档保留在浏览器本机。独立 A 沿用 01b 键，独立 B 和对照包内两版各有独立键。对照页只在安全时落盘，不主动导入旧档。若浏览器禁止 file 页面存储，请在新建的本地浏览器配置中使用，禁止写入时仍可玩当局。

## 源码与复验

- `A/` 包含晒谷院 01b 的源文件和已核对的原始页。`B/` 为同源增量副本。`B/art/README.md` 说明美术映射、Sculta 工具固定版本、GLB 导出和分区回退。`ui/` 仅为对照层与测试。`perf/` 为硬件基准脚本。`evidence/` 保存原始数据和负例。`MANIFEST.sha256` 覆盖除清单自身外的打包文件。
- 顶层 Python 构建使用标准库，直接内嵌已有烘焙数据和库。无须先下载模型或工具。不对 A 中的预生成文件作写入。保留文件原有换行。修改模型后须按美术说明先重烘焙，再回根目录构建。第三方许可见 A/B 的 THREE-LICENSE.txt、B/gsap.cjs 文件头及 B/art/README.md。
- 自动化需要 Node、playwright-core、Chrome。将 PLAYWRIGHT_PATH 设为模块的绝对目录，CHROME_PATH 设为浏览器完整路径。未指定模块路径时，perch 检查通过 Node 模块解析加载 playwright-core。录像另需 ffmpeg，可设 FFMPEG_PATH。复验在解压副本中执行，性能与动作脚本会重写同名证据。

```powershell
py -3 -B -X utf8 build.py
py -3 -B ui/verify-results.py
py -3 -B -X utf8 suite.py A rerun-A
py -3 -B -X utf8 suite.py B rerun-B
node B/qa/sx/m6-core.cjs B/dist/shuangxi.html evidence/retest-core.json
node ui/parity.cjs evidence/retest-parity.json
node ui/verify.cjs evidence/retest-ui
node B/qa/sx/m6-motion.cjs B/dist/shuangxi.html --video
node B/qa/sx/m6-motion.cjs B/dist/shuangxi.html --stance=1 --video
node B/qa/sx/m6-motion.cjs B/dist/shuangxi.html --stance=2 --video
node perf/stability.cjs
node perf/measure.cjs
node perf/check.cjs
node perf/summarize.cjs
```

原有角色动画另跑 `py -3 -B suite.py B rerun-body body`。历史版本冒烟需预先指定 BASE3 和 BASE4 指向外部的 P3.5.3 和北坡 HTML，再执行 `py -3 -B suite.py B rerun-history history`。这些外部历史页不参与当前游戏构建。

## 单独回退与后续合入

1. 只体验迁移前版本时直接用独立 A。只去掉对照界面时使用独立 B，全部游戏功能仍在。
2. 分区美术可用 `B/art/profiles.cjs` 在临时副本回退。交互节点与其阻挡受联动约束，不能只删可见模型。姿态层的入口及镜头附加量在 `B/sx-view.js`，按原版对照撤回时同时移除调用，并核验不影响常规姿态。
3. 整组撤销交互时，在另一个隔离目录由 A 全量重建，避免残留存档字段和隐形阻挡。源码差异见 `evidence/delta.json`。如需合入后续主线，应按修改前哈希做逐文件三方比较，尤其保留其间新增的 AI、存档和任务变更。此交付未做合入、提交、推送或部署。
