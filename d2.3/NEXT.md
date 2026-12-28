# D2.3　恢复与复测

本目录下的 game 是在 P3.5.3 之上增加候选入口的完整工程。D23-blind.html 是本轮最早交给三名独立试玩者的冻结文件。base3 和 base4 在包内只保留启动复查需要的原版单页。北坡完整源码保留在仓库根的 p4.1 目录，未并入新章。design 目录存放本轮采用的两份 v0.3 文档和地图。不要把压缩包直接覆盖到在线目录。

**先试玩**　打开 game/dist/shuangxi.html。对照为 game/dist/index.html 和 base4/dist/index.html。候选在第一个院区结束。推荐先自由体验，再看 D2.3-QA.md。

## 可恢复的改动

- buildsx.py 复用 build3.py 的原始资源表，保留原战役文件。新入口独立装配，不调用 runP1 或 bootRidge41，旧模块只获得内存存储。sx-input.js 按 30 步/秒推进，页面失焦时暂停，sx-play.js 保存战区时钟、身体、人物和动态物件。
- sx-land.js 构建地点 01、03、04、05、06。局部米制横纵坐标分别加 99、111 即图册坐标。sx-space.js 管理动态物体、地面、射线和移动，sx-senses.js 处理目击、声音、过期报告和第一命中物。
- sx-pose.js 复用原骨架和随身物件。sx-duty.js 保存运输队任务、伤员、门、粮和车辆进度。sx-view.js、sx.html 和 sx.css 管理相机、现场音效、家书和触控显示。
- qa/sx 下保留 JSON、原始操作、对照图和 review 目录短片。qa/shuangxi/pose-sweep.cjs 用真实网格检查姿态。打包时另附基线回归日志与 MANIFEST.sha256。
- 用户体验未过的重点是观察位置、伤员远景辨识度和不同路线吸引力。下一张卡建议只调院外的视野与遮蔽物，用相同首日、相同人员和时钟，先让新玩家在不读说明、不开枪时自行看出至少一项工作及其后果。保留旧输入中首次失联、蓝门拆卸前后与脚步打断三个反例。后续扩区与发布需按用户届时的指令处理。

## 复测

从解压后的 game 目录执行。Python 构建只需要标准库。浏览器检查需要 Node、playwright-core 与 Chrome。按本地安装位置设置 PLAYWRIGHT_PATH 和 CHROME_PATH。录像还需 FFmpeg。用新解压副本执行，避免覆盖已有证据。

```powershell
py -3 -B -X utf8 buildsx.py
Get-FileHash -Algorithm SHA256 -LiteralPath dist/shuangxi.html
node qa/sx/smoke.cjs
node qa/sx/start.cjs
node qa/sx/lines.cjs
node qa/sx/pose.cjs
node qa/shuangxi/pose-sweep.cjs
node qa/sx/duty.cjs
node qa/sx/scene.cjs
node qa/sx/history.cjs
node qa/sx/body.cjs --out=qa/sx/second-recording
py -3 -B -X utf8 regression.py --source --jobs 2
py -3 -B -X utf8 build3.py
```

原版整套回归可另取 game 副本执行 `py -3 -B -X utf8 regression.py --jobs 2`。旧版白名单仅验证旧入口。检查每一步退出码和失败明细。最终版摘要与盲测版分别见 D2.3-QA.md。旧版原件可从对照提交恢复，回退只需重新打开旧入口。

## 输入重放与观察

公开仓库保留原始按键序列。查阅某次试玩画面前，在对应会话目录内解压 frames.zip。自动重放无需先解压图片。

`node qa/sx/free.cjs nextPlayer` 开临时 Chrome。输入 start 进入，命令示例为 `w:2000`、`Shift+w:900`、`q 500`、`drag:-120:10`，最后 quit 退出。每次返回一幅实际画面，读图时停止浏览器时钟。独立试玩时不给测试者调试接口或路线。

`node qa/sx/revisit.cjs C C-check 46` 按 C 的前 46 段操作重跑。必须给新的输出名。浏览器级重放用于观察，不保证每一帧一致。精确模拟步断言由 start.cjs 单独完成。

- A/039 与 A2/039 可对照横路提示。A2/043 抵达试玩结束。
- B/034 与 B2/034 可对照指认动作。B2 提前失联，所以贴墙相机由 scene.cjs 单独复核。
- C/046 与 C2/046 可对照等候中断。OBS 为同一名试玩者追加的指定观察，不增加独立人数。
- review/Q04 的四段录像可供真实玩家背面辨读。先封存答案文件 key.json，分别收集主观描述和处理选择。真人测试尚未进行。
