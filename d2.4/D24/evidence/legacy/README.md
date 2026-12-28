# D2.4 历史对照复测

2026-12-28　仅用于确认冻结版与既有回归可重建。D2.4 的新玩法另测。

| 对照 | 本轮执行 | 结果与边界 |
| --- | --- | --- |
| M7.1 | 从发布包复制，核对 1,009 个清单条目，再运行完整默认流水线 | 31/31 阶段通过，A、B、AB 单页均与原摘要相同。未重复可选的 19 个站台模型双次外部导出 |
| P3.5.3 | 复核原版，重建单页，执行源码与成品测试 | 34 套源码、34 套成品、4 条专项，共 72/72。单页摘要一致 |
| 北坡 L10 | 重建发布单页并核验历史记录 | 640 项包含旧版控制，192 条决策，96 条急救，12 条切枪。单页摘要一致。完整重跑情况见下段 |
| P3 与北坡浏览器冒烟 | 两个重建单页，隔离 Chrome 159，864×500 | 9/9，页面异常 0。原战役三次入口含动作检验场，北坡 A、B、C 各有 72 与 34 生命。只验证进入和显示 |

M7.1 每侧 159,807 个角色帧，A 的 94,206 个超限帧在修复版降为 0。五种执行方式各 55 场景，24,325 个状态采样点的指纹相同。74 次局内切换，13 类故障注入检查通过。浏览器实测 47 个动作片段，应用层错误、警告和 WebGL 错误均为 0。以上数据没有验证 D2.4 的新增桥面、多层通行、时钟、物资或存档逻辑。

## 复现

下列命令分别在对应原始工程的独立副本执行。先设置 PLAYWRIGHT_PATH、CHROME_PATH 和 FFMPEG_PATH。使用客户端 Chrome 159、Playwright Core 1.62.1、Node 24.15、Python 3.13.9、FFmpeg 9.0。测试没有访问生产站点、玩家存档或线上发布目录。

### M7.1

~~~powershell
py -3 -B build.py --jobs 3
~~~

### P3.5.3

~~~powershell
py -3 -B -X utf8 regression.py --jobs 2
~~~

### 北坡 P4.1-D1.5-L10 发布包

~~~powershell
py -3 -B -X utf8 build3.py
py -3 -B -X utf8 check-release.py
node qa/41d15/edgeWeb/edge.cjs --check
~~~

### 旧页浏览器冒烟

把 M7.1 中 game/qa/sx/history.cjs 复制到临时副本的 qa/sx/，以 BASE3、BASE4 两个变量指定上面重建的 P3.5.3 与北坡 L10 单页绝对路径。

~~~powershell
node qa/sx/history.cjs
~~~

## 证据范围

verified.json 记录发布指纹与工具版本，m71-execution.json 保留退出码与耗时，m71-summary.json 保留完整门槛摘要，m71-sample.json 保留 Chrome 渲染器、告警、状态指纹及存档点，history.json 记录 9 个浏览器入口。日志将机器上的个人目录换成相对标记。基准匹配不能替代 D2.4 候选验收，自动化运行结束也不代表全部路线生存。
## 北坡额外行为回归

另用一份干净北坡发布版副本执行下列命令。RIDGE_WORKERS 设为 3。本轮同时检查新生成的证据，与原始发布记录的只读核验分别保存在 l10-rerun.log 和 l10.log。

~~~powershell
py -3 -B -X utf8 verify411.py
py -3 -B -X utf8 choices15.py
node ridge-kit15.cjs --file=dist/index.html --workers=3
node qa/41d15/edgeWeb/edge.cjs --file=dist/index.html
py -3 -B -X utf8 check-release.py
node qa/41d15/edgeWeb/edge.cjs --check
~~~

640 项机械与路线记录含 72 条 C 版控制。主矩阵 216 条，184 次抵达、30 次阵亡、2 次被俘，跨帧率结局分歧为 0。另有 192 次决策，15 和 30 Hz 各 88 次抵达、4 次阵亡和 4 次救助中断。96 次急救中 90 次抵达、6 次阵亡，24 次救人、51 次拿包。切枪 12 条覆盖两种频率、切换前后和暂停。旧北坡 D1-5 仍未据此完成产品验收。

复核 l10-compare.json，重跑的 20 份 JSON 解析后均与原始发布版各字段相同，含 Chromium 切枪结果。
