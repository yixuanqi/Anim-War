# D2.4-C 开发记录

2026-12-28。在 AnimWar 根读 AGENTS.md、PROGRESS.md、ROADMAP.md，然后从 D24C 继续。禁止覆盖 ../D24，禁止执行 compose.py。现有证据和重跑分开存放。全部使用隔离的浏览器资料，未提交、推送、部署。

## 基线和失败

- 初始完整副本重建 A 3db5ea35c2ab4b8dfbe685fda21cb38dc368a112a73b0f1f0c6cfc2d35dbc5fc，B f73ac9ec3ea08632e023293fcf691300446699a95feaa67b6b8c0e82ba434f3d，与 ../D24 相同。A 用 game/yard24 内冻结的同名模块和旧 workers.js。原始 B 源和测试全部保留在 ../D24。
- C0 的未告知路线新档、历史输入复放、原 144+48 组、方位及退步红灯见 evidence/c0。B 里贴边后直接反向的 20 组原本就能退出，未把引导和视线误读诊断成必现的碰撞锁死。修改 banks24、travel24、sx-look、sx-fieldnotes、sx-view，区分侧后、桌边和出口、浅水内弯、等候中断，增加柳滩掩护。
- C1 在 B 的 tick 11136 复现原车 x=34.051 后消失。evidence/haul/redB.json 保存原结果。convoy24 以同一车身变换承担交通、接触、坡道、视线和枪线。路障持续时会等待清空。
- C2 在 posts24 拆开四人实际当班、呼叫、换岗与接车条件。保留西岗旧 coat 输入遇险记录，另测原地延后出发。无全图警报。
- C3 由 haul24 持有两辆车、两名伤员、12 次转手和回程记录。首轮 trial1 复现最后一袋交出后大栎挡住续运车。退到车道外再接人后 trial2 走完整链。工具箱留在院内。首轮工友检查发现北坡伤兵被当作卧姿患者，已在 motion/workers.js 区分。时间和位置由模拟步推进。
- C4 候选 8734621841e3fdc08db52433653ee1637e3c554aa93c43ca7e7c28c8b4bfe98d。C 存档 animwar.shuangxi.d24.c.banks.{chapter|shore|ford}.D。测试只读该散列，原输入与新样本分开。cfull01-river 的旧场景断言要求离院即消失，保留首轮记录并按新身份约束复核。

## C4 最终候选 · 2026-12-28

上文 87346218 为第一版，仅供复盘。最终可玩的单页为 dist/river.html，SHA-256 为 410576fd34a5d905e500fb0d0745c167547b35ee81c178ac0b61580141d8bcc4。文件、构建与重测见 README.md，证据对照见 QA.html，全部结果见 QA.md 和 BLIND.md。旧 A、B 单页与初始散列相同。

1. R4 画面 019 暴露新条件。靠桌趴下同时转向，肩部先转入桌沿。原 B、首版 C 的新组合输入各 37/45 失败。sx-play.js 保留最终低姿占位再允许转身，45/45 能退出。travel24.js 澄清桥面和桥下的掩护差异。首版 C01–03 的体验和临时页不计入最终样本。
2. A、B、C 各自实跑 28 项。证书目录为 evidence/protection/cfull01-yard、cbaseb-river、cfull03-river。最终 C 的浏览器套件为 release02。原 walk 的 coat 保留失败，时机对照及 walk-c 单列。正常、晚发、司机缺席 12 条模拟时序对齐。Q05、Q06、Q08、Q12 见 QA.md。
3. F01–06 首批 4 人到达，未有人走东桥过河。F07–09 再补三名新试玩者。F08 等到车后选东桥。共 7/9 抵达，6 走木桥上层，1 走东桥。独立样本无人明确报告目击完整交粮。定向程序从断渠出发可在同一局见到发车、抵达、转运与扶人，见 evidence/haul/follow.json。
4. 下次先复核归档、保留当前基线。后续优先验证首班车太晚、东桥通行机会、坡道轮胎与搀扶手部接触，再安排真人及移动设备验证。当前无自然桥损、次日来车和教堂室内。没有提交、部署或更改旧存档。

Q12 最终桌面连续 1,202.36 秒、71,975 帧间隔，1080p P95 17.0 ms，最长 225.1 ms。移动真机待验。完整源码归档在游戏仓 review-files/Anim-War-D24C-Source.zip，独立解压后用 D24C/QA.html 或 dist/river.html。
