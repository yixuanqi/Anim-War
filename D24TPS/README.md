# 归途 · D2.4-TPS

用 Chrome 或 Edge 直接打开 [compare.html](dist/compare.html)。单页包含 D1、TPS 和四个入口，无需服务器。选「晒谷院」试跑动与瞄准，选「柴房」从窗台外起步按 F。M 暂停后可切换版本或重载。切换会重新进入场景，两版不共享游戏进度。练习只指定开局位置、姿态与视角，并使用独立存档键。

- [river.html](dist/river.html) 从断渠醒来，按 Z 起身。需要持续游玩时建议固定使用此文件。
- [bridge.html](dist/bridge.html) 从正常剧情的三个存档切入。岸边观望约 10 秒可看到断桥，桥上进退可 W 或 S，M 重选。
- [checker.html](dist/checker.html) 并排看两版的真实场景采样，方向键或下方滑杆换帧。
- [D1 正常章](../D24D/dist/river.html) 和 [D1 断桥](../D24D/dist/bridge.html) 保留原件。

点击画面接管鼠标。WASD 按镜头方向移动，Shift 跑，V 拔枪或收枪，右键按住或 X 切换瞄准，左键或空格射击。橙色斜线表示枪口被挡，强行射击会消耗子弹。浏览器拒绝接管时可拖动或按方向键转镜。C 蹲下，Q 急卧，E 细看，F 互动，T 等候，M 或 Esc 暂停。练习键为 animwar.shuangxi.d24.trial.{yard|sill}.{d|tps}.banks.chapter.D。TPS 正常章键为 animwar.shuangxi.d24.tps.banks.{chapter|shore|ford}.D，片段使用 tps.preview。file 协议存储依赖浏览器和打开路径，练习不读取正常章进度。

## 核验与复测

在本目录只读执行 `py -3 -I -B -X utf8 qa/verify_tps.py`。它会核对 D1 快照、两份源码内存重建、四个交付单页、内嵌页面、固定路线、报告和清单。只核验已保存证据，不重跑浏览器。

要重跑，先在游戏仓根新建 .m9-work 下的空目录，按原相对层级复制 D24TPS、D24D 和 D24C。D24TPS 只复制 game、motion、review、tests、M71、design、qa、make.py、baseline.json。然后在新 D24TPS 中执行以下命令。需要 Python 3、Node、Chrome、playwright-core 和保护套件所需的 FFmpeg。可通过当前进程的 PLAYWRIGHT_PATH、CHROME_PATH、FFMPEG_PATH 指定已有安装。每条检查退出码与报告中的错误数组，D1-red 是必须能发现旧缺陷的负例。复测副本不复用旧证据或标签。

~~~powershell
node qa/tps-check.cjs ../D24D/dist/river.html D1-red
# 上条预期退出 1，核对 36 项失败，浏览器 errors 应为空
node qa/tps-shots.cjs ../D24D/dist/river.html shots-d1
py -3 -B -X utf8 make.py
node qa/tps-check.cjs dist/river.html TPS-05
node qa/tps-input.cjs
node qa/tps-feedback.cjs feedback-final
node qa/tps-shots.cjs dist/river.html shots-release
node qa/d-steps.cjs
py -3 -B -X utf8 qa/preview.py
node qa/d-preview.cjs
node qa/d-guard.cjs
node qa/d-red.cjs
node qa/d-routes.cjs release05 D
node qa/launch.cjs
node qa/layers.cjs
node qa/continuity.cjs
node qa/transport24.cjs
node qa/posts.cjs dist/river.html post05
node qa/tuck24.cjs dist/river.html TPS05
node qa/retreat24.cjs dist/river.html TPS05
py -3 -B -X utf8 qa/protect.py river --label tps05
py -3 -B -X utf8 qa/protect_check.py tps05-river
py -3 -I -B -X utf8 qa/tps-compare.py
py -3 -I -B -X utf8 qa/tps-review.py
node qa/tps-ab.cjs
node qa/tps-frames.cjs
~~~

源码与证据范围见 [PROGRESS.md](PROGRESS.md)、[QA.md](QA.md) 和 [PLAYTEST.md](PLAYTEST.md)。历史工具不代表本轮已运行。
