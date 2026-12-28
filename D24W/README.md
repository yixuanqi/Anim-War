# 《归途》D2.4-W 狼兵与坡地

2026-12-28 本地候选，D2 仍暂停。双击 [compare.html](dist/compare.html)，用近期桌面 Chrome 打开即可离线运行。默认进入新版选择页。旧版为 [D2.4-TPS](../D24TPS/README.md)，D1 另存于 D24D。

## 怎么看

- **巡逻与转身** 可切到半速看头盔和靴子。**察觉与举枪** 在第 38 帧后把玩家放进视野，狼兵自行判断。注意耳朵、视线、肩膀、枪托和第 119 帧的弹迹。第 80 帧附近看 **搬运兵错身**，另可查看 **穿过秤房门**、**柴房外的伤员** 和静态的 **风车坡石墙**。
- 观察片段按 60 Hz 采样。可暂停、逐帧、切换 1×、0.5×、0.25×，右上角能在同一帧切换版本。观察机位隐藏主角和 HUD，不接管鼠标。
- **试玩 · 晒谷院** 从柴房外开始。**试玩 · 完整剧情** 从正常菜单进入。点击画面转镜，WASD 移动，Shift 跑，V 拔枪，右键瞄准，左键开火，F 互动，M 暂停。切换版本会重载，先按 M 释放鼠标。两种试玩分别使用 animwar.shuangxi.d24.wolf.{new|old}.{yard|story} 前缀，不迁移原 TPS 存档。file 协议下能否持久保存还取决于浏览器和路径。

## 修改与边界

本目录只保存相对 D24TPS 变化的整份源文件、构建脚本、对照页和证据。先读仓根 AGENTS.md、PROGRESS.md 和本文件。在这里修改 game、motion、review 或 qa，勿改原 TPS、历史版或生成的 HTML。原始剧情脚本、AI 感知和寻路、伤害及断桥状态机沿用 TPS。没有修改 GameChecker 或 M8。

- game/tps-camera.js 在模拟步前保存样本。motion/workers.js、game/sx-duty.js 与 game/sentry31.js 在渲染帧间插值，限制单帧转角，按移动距离调整步态，站立时保留轻微呼吸。警戒按感知记录先看、再转身、压肩和抵枪。搬运错身、门框侧让和伤员尾巴收起作用在显示模型上。
- game/sx-senses.js 将开枪单位传给 game/sx-view.js 的弹迹效果。弹迹起点跟随画面枪口。原来的弹道判定和伤害计算保持独立。错身和贴墙时模型与逻辑坐标可能偏移，尚未覆盖任意角度向错身中的目标射击。
- game/banks24.js 按坡地采样补足墙、箱、棚、井和风车台阶下方的支撑。悬空处同步下延碰撞体底面，保留原平面范围和顶面，未下延桥面物件。地面附近原本穿过空隙的射线会被挡住。

## 实测记录

|项目|原版 TPS|本地 W|
|---|---|---|
|狼兵动作，30 / 60 / 120 Hz|27 项中 17 项失败|27 项通过|
|警卫站岗时头部高度极差|24 mm|10 mm|
|60 Hz 巡逻段画面水平速度|0 与 2.96 m/s 交替|1.48 m/s|
|60 Hz 巡逻头部高度二阶差分均方根|60.28 mm|1.04 mm|
|60 Hz 警卫与搬运兵最大单帧转角|171.97°|5.97°|
|警卫察觉、确认、开枪的模拟步|2、13、39|2、13、39|
|首分钟进入墙体或窗台的单位|3 个，最深 31.24 cm|0 个|
|49 个物件中底部悬空超过 1 cm|30 个，最大 1.225 m|0 个，最大间隙 7.34 mm|
|物件底部漏过的低位射线|240 条，19 处|0 条|

[动作](evidence/wolf.json)、[场景](evidence/terrain.json) 和 [首分钟](evidence/clearance.json) 分别有同名的 -before.json。新档无输入的 [长回放](evidence/long.json) 含首分钟，共 9,490 步、18,980 个姿态帧。检查 11 个单位可见网格的顶点与附近的墙和窗台，目标共 60 个碰撞盒，含武器和随身物，排除外描边。伤员头尾另测。搬运兵间距只检查头部中心。未见同类穿入，不能由此推断所有三角面、道具、尸体、拥挤交战、玩家路线都不穿模。

[保护验收](evidence/verified.json) 通过 28 条命令、297 项 Node 断言。按原保护规则，raw-world、raw-art 的历史前提不兼容，保留其原始诊断，未计为通过。另实跑 TPS 69、输入 32、反馈 9、启动 30、断桥片段 18、断桥保护 51、运输 41、连续性 14、岗哨 33 项，搬运 15,150 帧，姿态分层、撤退、藏身及六条路线。六条路线和共同前缀与 TPS release05 一致。

[离线对照](evidence/compare.json) 通过 8 个入口 × 2 个版本，未发起外部请求。独立 Agent 用 Chrome 实际键鼠确认晒谷院移动、瞄准、4 发变 3 发、暂停，并对照 [原版开火](evidence/final-fireold.jpg) 和 [新版开火](evidence/final-fire.jpg)。尚无真人验收、移动真机或长时性能结论。

## 构建及复测

在 D24W 下运行。Python 3 用于离线构建。首条命令在独立临时目录重建正常章、从归档存档重建断桥片段、逐字节比对对照页并核验历史证据，不重跑浏览器。第二条命令会重写本目录的对照页。

~~~powershell
py -3 -I -B -X utf8 qa/verify.py
py -3 -I -B -X utf8 make.py
~~~

浏览器复测需 Node、Chrome 和 playwright-core。按本机环境设置当前 PowerShell 的 PLAYWRIGHT_PATH、CHROME_PATH，涉及视频时设置 FFMPEG_PATH。每次新建隔离目录。正常章原始测试页沿用 TPS 键名，仅使用隔离浏览器上下文。对外试玩使用上面的独立对照页。

~~~powershell
$w = $PWD.Path
$trial = (py -3 -I -B -X utf8 make.py --qa | Select-Object -Last 1)
if ($LASTEXITCODE -ne 0 -or !$trial) { throw 'build failed' }
Push-Location -LiteralPath $trial
try {
    node "$w/qa/wolf-check.cjs" dist/river.html wolf.json
    node "$w/qa/clearance.cjs" dist/river.html clearance.json 1800
    node "$w/qa/clearance.cjs" dist/river.html long.json 9490
    node "$w/qa/wall-check.cjs" dist/river.html terrain.json "$w/evidence/terrain-before.json"
    node "$w/qa/compare.cjs" "$w/dist/compare.html" viewer
    node qa/d-steps.cjs
    py -3 -B -X utf8 qa/preview.py
    node qa/d-preview.cjs
    node qa/d-guard.cjs
    node qa/d-routes.cjs wolf06 D
    node qa/crew24.cjs
    py -3 -B -X utf8 qa/protect.py river --label wolf06
    py -3 -B -X utf8 qa/protect_check.py wolf06-river
} finally { Pop-Location }
~~~

逐条检查退出码与 JSON 内的错误。复现旧版失败时，前三类专项改用 "$w/../D24TPS/dist/river.html" 和新的输出名，墙体测试省略最后一个参数。其余回归命令见 D24TPS/README.md 的正常章部分。保留 D24C 的 F04 回放资料。W 独立对照页由 compare.py 生成，原 TPS 的打包和对照命令不适用于 W。

## 构建标识

|产物|SHA-256|
|---|---|
|TPS 原版正常章|35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a|
|W 正常章|ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf|
|W 断桥片段|76d967619ee235668769a2b6581f829a7d329fe35ed274d9b5a7b7a93a1432b9|
|W 对照页|4e1c47d80505c02b5547d858861faf42355bfa08838738a96c435603facabb39|
