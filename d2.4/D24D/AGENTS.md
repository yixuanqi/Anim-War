# 《归途》D2.4-D1 接续说明

1. 在 AnimWar 内先读上层 AGENTS、PROGRESS、ROADMAP 和 Git 状态，保留所有未提交工作。再读本目录 PROGRESS.md、README.md、QA.md、PLAYTEST.md 与上层 D24D-PLAN.md。D0–D1 完成，未获授权不推进 D2。
2. 此目录由 D24C 复制构建输入、工具、设计和 M71 后独立演进，原 C 的历史证据仍在上层 D24C。不能从其他版本覆盖。不要运行 compose.py、改 dist 单页、修改 M71、game/yard24 或访问美术仓。
3. 原件核对用 py -3 -I -B -X utf8 qa/verify_d1.py。qa/package.py、qa/run_c.py 和 qa/report.py 等旧 C 脚本不用于本轮发版。改源码后保留旧散列与失败记录，按 README 重新建独立复测副本。禁止覆盖旧测试证据。
4. 仅隔离浏览器，真实存档不动。正常章、试玩存档、注入夹具和独立 Agent 分列。做完同步上层和本目录进度。未经用户要求不暂存、提交、推送、部署。
