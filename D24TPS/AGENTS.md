# 《归途》D2.4-TPS 接续约定

1. 先读仓根 AGENTS、PROGRESS、ROADMAP 和本目录 PROGRESS、QA、PLAYTEST、README，确认 Git 工作区。D2 暂停。D24D 是 D1 对照，D24C、D24、M71、game/yard24 均保留。不得访问美术仓或依赖它构建。
2. 当前候选只构建两岸版。修改 game 和 motion 源码，保留 dist 原单页作为复验基准，不用 compose.py、前版 package.py、run_c.py 或 verify_d1.py 在这里重置或更新。D1 的核验脚本只在 ../D24D 中执行。
3. 当前目录只读核验用 py -3 -I -B -X utf8 qa/verify_tps.py。复测按 README 在独立副本运行。不要覆盖已有证据或直接回填旧 SHA256SUMS。浏览器检查只允许隔离上下文，不读取真实存档。
4. 角色的显示朝向与碰撞朝向分离。改动作先跑同一输入的旧版失败，再看当前整套保护和无注入试玩，不能放宽旧动画阈值。改动附首个失败输入、复测、未测、版本散列和恢复方式。未获明确指令不得暂存、提交、推送、部署。
5. 未来获得提交授权时留意新增副本中的 5 个忽略项。game/testp3.cjs、M71/A/testp3.cjs、M71/game/testp3.cjs、M71/A/dist/shuangxi.html、M71/game/dist/shuangxi.html 均属于清单。它们由内层 .gitignore 忽略，不能只做普通目录添加。先核对 M9/GIT.md 和实际索引字节，不改冻结版本或本地 Git 配置。
