# 《归途》D2.4-R 本地修复候选

用桌面 Chrome 或 Edge 打开 [compare.html](dist/compare.html)。A 为本轮修复前的 W，B 为 R。按 J 或点顶部按钮切换同局，按 M 暂停，Esc 放开鼠标。初次切换后点画面接管。移至物资前按 F，右键瞄准，左键射击。普通章节、渡口、秤房、晒谷院四个入口见 [试玩说明](review/README.md)。

在「渡口告示牌」点「演示起身」，等到第 55 步后按 J。两版分别执行同一组起身、前进和后退操作。自由试玩切换则交接当下状态，不会自动回到导致问题的输入。互动、翻窗和快进期间请先等动作结束。

## 构建和恢复

保留 D24TPS、D24W 和本目录的相对位置。在仓根运行以下命令。使用已有 Python、Node、Chrome 和 playwright-core。先检查所在盘至少 5 GiB、系统临时盘至少 3 GiB。旧版单页与原档保持原样。

~~~powershell
py -3 -I -B -X utf8 D24R/make.py
py -3 -I -B -X utf8 D24R/compare.py
node D24R/review/test.cjs ('ab' + (Get-Date -Format yyyyMMddHHmmss))
~~~

- 构建器在新目录按 D24TPS → D24W → D24R 的顺序叠加源码，使用 TPS 原构建器。独立的 W 跳过最后一层。只需在对照页选 A 就能回看原样本。恢复工作可从现有 W 工程重建，保留本目录和原有 Git 改动，无需重置整个仓。
- 游戏修复只在 game/ 八个源文件中。构建产物不可直接编辑。对照页从两版源码生成，内置必要资源，不依赖服务器或独立美术仓。仅在该页面用 animwar.shuangxi.d24.qr5 前缀，按版本、起点、章节分区。file 协议的持久化取决于浏览器。
- **dist/river.html 仅供隔离 QA**，沿用 TPS 键。新建独立浏览器上下文后再加载，不能用日常浏览器去试玩它。对照壳中的自动保存也不会复制原游戏存档。切换会清空持续按键，渲染、动作插值和声音重新初始化。原 W 内部保留旧版本文字，以顶栏为准。
- [正常章检验](../Quality/report.html) 和 [A/B 实操记录](review/ab07/result.json) 分开。正式章节的测试结果只绑定普通单页。报告初始样本、分级、复测和限制见 [统一报告](../Quality/REPORT.md)。

| 交付 | SHA-256 |
|---|---|
| W 正常章 | `ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf` |
| R 正常章 | `9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe` |
| R 同局 A/B | `58a3e6d9905c9c03108397f5d6e7bad682fca7f3e5c7f683c123fc5bbdf0cd0a` |

本地候选不替代 D1、TPS 或 W，不含 D2 后续剧情或新玩法。
