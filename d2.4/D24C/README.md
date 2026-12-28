# 归途 · 双溪河的第一夜　D2.4-C

2026-12-28 的离线评审候选。游戏进度止于白石教堂外，允许折返。先试玩，再读带剧透的 QA.html、QA.md 和 BLIND.md。最新开发记录在 PROGRESS.md。

## 试玩与对照

- 新 C 直接在 Chrome 或 Edge 打开 dist/river.html，选「从断渠醒来」。M 键可暂停、看手记、选入口。「仅走两岸」和「断桥试走」只供练习或复现。文件位置和浏览器策略会影响本地存档。
- 原 B 在 ../D24/dist/river.html。独立解压本包时，evidence/c0/base/dist/river.html 也保留了相同的 B 单页。dist/yard.html 是 A 院落版。M71 下的 A/B 是更早的动作对照。
- WASD 走，鼠标拖动或方向键转头，Shift 跑，Z 趴下或起身，C 蹲，Q 急卧，E 细看，F 互动，T 等候或中止，M 手记，B 包扎，R 压伤，右键或 X 瞄准，空格开火。教堂外岔口按 F 辨认路牌。
- 新 C 只读写 animwar.shuangxi.d24.c.banks.{chapter|shore|ford}.D 与各键的 .0、.1、.history。各入口互相隔离。不要导入旧 B 的局内状态。所有 QA 都使用独立的浏览器上下文。

## 源码与恢复

在本目录下运行。构建不联网，不依赖美术项目。不要运行 compose.py，不直接编辑 dist，不要把 ../D24 的旧动作或运行模块整目录覆盖到本版。

~~~powershell
py -3 -I -B -X utf8 qa/package.py --verify
py -3 -B -X utf8 make.py
Get-FileHash -Algorithm SHA256 dist/river.html,dist/yard.html
~~~

先核验原样快照。若有新修改，逐项检查差异，原清单只约束本次 D2.4-C。构建和归档复核可用 Python 3.11 以上，浏览器测试另需 Node、Chrome、playwright-core 与 FFmpeg。使用本机已有程序，设置当前进程的 PLAYWRIGHT_PATH、CHROME_PATH、FFMPEG_PATH。未通过 npm 安装时 PLAYWRIGHT_PATH 指向 playwright-core 的目录。复测会改写截图和报告，先复制本目录到游戏仓下单独目录。

~~~powershell
$tag = 'again' + (Get-Date -Format 'yyyyMMddHHmmss')
py -3 -B -X utf8 qa/run_c.py $tag
node qa/walk-c.cjs
node qa/tuck24.cjs dist/river.html $tag
node qa/transport24.cjs
node qa/crew24.cjs
node qa/eyes24.cjs --capture
node qa/eyes24.cjs --capture --follow
node qa/soak.cjs 1200 $tag
py -3 -B -X utf8 qa/protect.py yard --label $tag
py -3 -B -X utf8 qa/protect_check.py "$tag-yard"
py -3 -B -X utf8 qa/protect.py river --label $tag
py -3 -B -X utf8 qa/protect_check.py "$tag-river"
~~~

run_c.py 记录所有命令的输出和退出码。原样 walk.cjs 里 coat 固定输入会遇险，故本版整组退出 1。保留这个信号，必须逐条查 evidence/runs/标签/results.json 和相应报告。本次仅该项非零。walk-c.cjs 只改变喝水后出发的时机，另存结果。保护套件的原始诊断、夹具适配和正式断言见 qa/protect.md。--verify 复核这份归档，不能替代新跑。

## 源码地图

| 内容 | 维护入口 |
| --- | --- |
| 装配和 A 基线 | make.py、game/buildsx.py、game/yard24。A 使用冻结的历史共享模块及 workers.js，C 加载当前游戏与动作模块 |
| 过河、方位、碰撞和镜头 | game/river24.js、banks24.js、travel24.js、sx-space.js、sx-look.js、sx-play.js、sx-view.js、sx-fieldnotes.js |
| 实车、轮胎、灯光和交通 | game/convoy24.js、sx-land.js、sx-space.js。路径使用分段曲线。遇阻等待，清空后恢复 |
| 查验、留守、传话和接车 | game/posts24.js、sx-senses.js。感知、传报和同伴挡枪与院内共用规则 |
| 转运、掉落、席位和手记 | game/haul24.js、sx-duty.js。工作只由模拟步推进，镜头与 HUD 读取当前状态 |
| 动作检查 | motion/workers.js、motion/check.js、qa/crew24.cjs。区分卧床绒生与能走的北坡伤兵 |
| 复盘 | evidence/haul/final.json 的 ledger、evidence/posts/release02、evidence/banks、evidence/blind/F01 至 F09。C01 至 C03 属于首版，R 系列为旧资料 |

本版保留原项目素材及开源组件说明。旧交接与设计文档仅描述当时的版本。游戏与美术仓没有运行依赖。自然断桥、隔夜轮班、教堂内场景和独立真机验证在本轮范围之外。
