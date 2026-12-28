# 归途 · 双溪河的第一夜　D2.4-D1

用 Chrome 或 Edge 打开 [试玩与对照](QA.html)。无需安装依赖或联网。目录内的游戏都是独立单页，可分别打开。

- [bridge.html](dist/bridge.html) 提供三个正常剧情存档。「岸边观望」停留约 10 秒可看到木桥受损。「桥上进退」开局已趴下，可按 W 继续、S 折返或 T 等候，走到岸边才落板。「远处交火」从 18:29 开始。M 可重选片段。
- [river.html](dist/river.html) 选「从断渠醒来」，从 15:40 正常开局。允许早过和错过战事。仅走两岸和断桥试走沿用原有练习设定，后者开局已经断桥。
- [前版 C](../D24C/dist/river.html) 保留木桥。不要把 M71 内的动作 A/B 当作游戏对照。

WASD 移动，拖动或方向键转头，Shift 跑，Z 伏下或起身，C 蹲，F 互动，E 细看，T 等候或中断，M 手记，R 压伤，B 包扎。教堂外靠近路牌按 F。触屏使用横屏布局。

本轮使用 animwar.shuangxi.d24.d.banks.{chapter|shore|ford}.D，片段页在 d. 后加 preview.，存储与旧版本分开。位置和浏览器策略会影响 file 协议存档。不要把不同候选的存档移植进来。

## 原样复核和构建

在游戏仓根运行。新建同级复测目录，保留 D24C 供旧输入读取，勿覆盖已有文件。先在当前候选内只读核验。旧 C 的包脚本不适用于 D1。

~~~powershell
Push-Location -LiteralPath .\D24D
try { py -3 -I -B -X utf8 qa/verify_d1.py } finally { Pop-Location }
if ($LASTEXITCODE) { throw 'Verify D1 first' }
$run = Join-Path $PWD ('.m9-work/' + [guid]::NewGuid().ToString('N'))
New-Item -Type Directory -Path $run -ErrorAction Stop | Out-Null
Copy-Item -LiteralPath .\D24D -Destination $run -Recurse -Force -ErrorAction Stop
Copy-Item -LiteralPath .\D24C -Destination $run -Recurse -Force -ErrorAction Stop
Set-Location -LiteralPath (Join-Path $run 'D24D')
$env:PLAYWRIGHT_PATH = "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright-core"
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
py -3 -B -X utf8 make.py
node qa/d-steps.cjs
py -3 -B -X utf8 qa/preview.py
Get-FileHash -Algorithm SHA256 dist/*.html
~~~

每项核对退出码。make.py 仅建正常章和院落。qa/preview.py 依赖与当前正常章散列一致的真实输入存档，并从源码另建快捷页。若正常章有改动，在复测副本内重跑 d-steps 后再构建快捷页。不要手改 dist。已有结果的目录应保持只读。

## 在复测目录运行

~~~powershell
node qa/d-red.cjs --c
node qa/d-red.cjs
node qa/d-guard.cjs
node qa/d-preview.cjs
node qa/d-gallery.cjs
node qa/d-observe.cjs verify01
node qa/d-routes.cjs localC C
node qa/d-routes.cjs localD D
node qa/d-baseline.cjs C localC
node qa/d-baseline.cjs D localD localC
node qa/d-baseline.cjs --verify localD localC
node qa/launch.cjs
node qa/layers.cjs
node qa/continuity.cjs
node qa/transport24.cjs
node qa/posts.cjs dist/river.html post01
node qa/walk-c.cjs
node qa/eyes24.cjs --capture --follow
node qa/eyes24.cjs --capture
node qa/tuck24.cjs dist/river.html D1
node qa/retreat24.cjs dist/river.html D1
node qa/compare.cjs goal
node qa/compare.cjs dry
node qa/compare.cjs cold
node evidence/visual/view.cjs
py -3 -B -X utf8 qa/protect.py river --label localD1
py -3 -B -X utf8 qa/protect_check.py localD1-river
~~~

报告名不能重用时更换标签。d-observe 默认复放 GuestA/B，结果只作回归。保护套件写入副本同级的 D24-track。先读 [实测范围](QA.md) 和 [玩家观察](PLAYTEST.md) 再判断能否进入下一阶段。
