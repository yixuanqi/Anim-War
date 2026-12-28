# 归途 · 双溪河的第一夜 | 动作校验与角色修复

2026-12-28　候选版 Motion 7.1。本地对照，未发布。游戏延续晒谷院剧情与地图。

## 先试玩

直接用桌面 Chrome 打开 [同局对照](dist/Anim-War-Motion-AB.html)。第一屏是迎坡第 63 帧。左右分别为原动作、修复动作。橙色时间段标出超限帧，菱形标出当前指标的峰值。空格慢放，左右键逐帧，K 返回峰值，1、2、3 看正面、侧面、背面。拖动可转向。方括号切片，Z 调整远近。

在右上选择断渠新局，点「试玩 A」或「试玩 B」。保持 W 出渠，在坡顶前反复按 J，或点顶部版本按钮。切换不重载关卡。M 暂停，Esc 返回。选择院门拉绳、急救箱或行军箱起点可直接用 F 互动，移动会中断。初始院门已开，先拉绳关门。急救箱快捷入口设在箱侧，仍可能被发现。切回检验场后可以读取上次完整关卡的进度。

[原版单页](dist/Anim-War-Motion-A.html) 使用原有存档键，推荐仅在独立浏览器配置中打开。日常对照请用 AB 单页。AB 的完整关卡共用一个隔离存档，三个互动起点分别隔离。[修复版单页](dist/Anim-War-Motion-B.html) 另用独立存档。浏览器可能按本地文件地址区分存储，移动文件后不保证自动识别旧记录。

## 工程与来源

- [版本指纹](baseline.json) 固定 GitHub yixuanqi/Anim-War 的 main 提交 5d2605b820f9eaa84a043560bbc298c1716e509f。本轮以当前主分支最新游戏工程为交付范围，其他历史战役与博客站点未包含在源码包内。A 是该提交 m6/B 的 251 个原文件。game 从同一快照复制后增量修改。未把实验 game 或旧 A/B 页面放入构建。
- game/buildsx.py 依赖同级 motion 和 review。保留原有 game/art、game/qa 和历史源文件。game 内旧 README 描述历史版本，以本页为本次入口。A 与 game 均保留原有许可证和第三方声明。
- motion/runtime.js 管理表现开关和生命周期，player.js、workers.js 处理玩家、运输队和警卫。face.js、catalog.js、check.js 是检验场和回归共享的量测与动作定义。matrix.js、extra.js、required.json 负责长序列、压力组合和覆盖约束。检查器和注入逻辑都不进入独立 B 的正常渲染循环。
- station 是交接包的独立 19 模型美术样板，只走其资产验证。游戏场景继续用 game/art 的 29 套模型。原站台和战役的历史文件只用于其各自的检查。
- [验收报告](Anim-War-M71-QA.md) 包含缺陷、实测结果、证据索引及边界。reports/summary.json 是本次统一构建的结果，reports/execution.json 记录每项运行状态和耗时。

## 统一美术生产入口

需要 Python 3.10 以上、Node.js 24、Chrome、playwright-core 和 FFmpeg，推荐在较短的英文目录解压。离线重跑使用随包 GLB、Three.js 和 GSAP。未安装 playwright-core 时，可在解压目录执行 npm install --no-save --no-package-lock playwright-core@1.64.0。已装在别处可以通过 PLAYWRIGHT_PATH 设置模块目录。Chrome、FFmpeg 可用 CHROME_PATH、FFMPEG_PATH 指定可执行文件。

```powershell
py -3 -B build.py --jobs 3
```

1. 新建暂存目录，复核 A 全部文件，再从源码重建。先用冻结样本复现缺陷。样本和目标 A 在本次恰好逐字节一致。若下一次基线升级，另存本次 A 作为校准样本，并让目标 A 单独记录实测值。
2. 验证 station 样板和游戏资产，重新烘焙游戏 GLB，校验源文件与 GLB 指纹、量化几何及接触。修改 .sculta 后先在 game/art 按 [美术手册](game/art/README.md) 执行 node model.mjs --edited，再回根目录跑全套。普通构建无需重新生成模型。--repeat 仅用于有本地工具的 station 双次导出。
3. 重建独立 B 和同局对照。执行节点绑定、故障注入、逐阶段消融、完整矩阵、敌军变频、真实输入、地形三角面、五路径同输入对照、旧动作库和浏览器测试。任何必测项缺失或失败均停止。失败记录保存在 last-failure.zip，检查通过后才更新正式产物。网页截图和录屏属新运行证据，生成顺序和编码可能不同。
4. 仅供调试的 py -3 -B compose.py 会在当前副本直接生成未验收页面，须在另一个副本运行。只执行 tests/gate.py 只会重读已有报告。回放检查另对 13 段地形、三个视角和两版本测量前景遮挡，角色可见面积须达到独立轮廓的 85%。独立脚本请从项目根目录执行，例外是旧动作库需要在 game 中运行 node animation-test.cjs --source。
5. 新角色或姿态必须同时更新 motion/catalog.js、motion/required.json、tests/inventory.cjs 和真实触发用例。命名、朝向、握距或模型变化要重标定。蒙皮模型必须改为测量变形后的骨点与顶点。不要用缩减样本或扩大阈值处理误报。

## 回退

对照时直接切回 A。仅回退单类表现时，在独立开发副本中关闭 motion/runtime.js 里的 terrain、hero 或 worker，再用相应的专项测试定位。测试入口会强制候选版达到完整合格标准。完整恢复时使用 A 原快照和 A/buildsx.py，勿把冻结目录覆盖到其他分支。未提交、未部署，线上无需回滚。
