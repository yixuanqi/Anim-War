# 《归途》D24R 全项目缺陷总表

原有 13 项通过，另有 3 项待修。建议继续本地开发，暂缓发布。当前未确认仍可复现的 P0 或 P1。优先修正午夜天色，再补两辆车的悬挂与普通章标题。

[可视化报告](report.html) · [验收记录](docs/R5.md) · [完整表格](DEFECTS.csv) · [独立试玩](PLAYTEST.md) · [原始统计](R5.json)

| 范围 | 通过 / 执行 | 失败 |
|---|---:|---:|
| 主检查 | 1,629/1,629 | 0 |
| 原有补测 | 9/9 | 0 |
| 专项与新增检查 | 66/69 | 3 |
| 合计 | 1,704/1,707 | 3 |

按 D24R 实际执行的检查项计数。M1、M2 等套件交叉覆盖同一输入，M7 含证据完整性检查。原输入重放、M2 内部断言、截图数、回放帧、工具自测、历史负例和其他项目都不再叠加。P0 为进度丢失，P1 为恢复失败或移动、画面阻断，P2 为明显反馈或操作障碍，P3 为局部显示和文案。

## 仍可复现与修复记录

| 编号 | 等级 | 范围 | 状态 | 结果与原始材料 |
|---|---|---|---|---|
| [AW15](report.html#AW15) | P2 | 夜间视觉 | 本轮新增登记，当前仍可复现 | 同机位午夜仍有白昼日轮。此前未登记，W 和 R 均复现　[W](evidence/R5-night/W-18.png) · [R](evidence/R5-night/R-18.png) |
| [AW16](report.html#AW16) | P3 | 坡地车辆装配 | 本轮新增登记，当前仍可复现 | 两车 8 个轮组均与车身分离，沿车身法向的间隙下界为 97.2–129.5 mm。AW12 仅检查轮胎与道路　[W](evidence/R5-axle/W.png) · [R](evidence/R5-axle/R.png) |
| [AW14](report.html#AW14) | P3 | 文档标题 | 本轮新增登记，当前仍可复现 | 3 次均有版本错误及名称重复，待修复后复测　[W](evidence/R5-title/W-1.png) · [R](evidence/R5-title/R-1.png) |
| [AW01](report.html#AW01) | P0 | 进度 | 已修复且回归通过 | 旧页落后、反超和跨局均保留有效记录　[W](evidence/R5-W-paired/earlier.jpg) · [R](evidence/R5-paired/checks.json) |
| [AW02](report.html#AW02) | P1 | 存储 | 已修复且回归通过 | 拒写后刷新、历史槽与续档通过　[W](evidence/R5-W-pages/R5-W-pages/report.html) · [R](evidence/R5-m4-restore/R5-m4-restore/report.html) |
| [AW03](report.html#AW03) | P1 | 资源与剧情 | 已修复且回归通过 | 6 种语义损坏回退，合法见闻保留　[W](evidence/R5-W-pages/R5-W-pages/report.html) · [R](evidence/R5-m4-restore/R5-m4-restore/report.html) |
| [AW04](report.html#AW04) | P1 | 起身卡墙 | 已修复且回归通过 | 第 26 步无重叠，后退 1.561 m　[W](evidence/R5-W-paired/board.mp4) · [R](evidence/R5-paired/board.mp4) |
| [AW05](report.html#AW05) | P2 | 第三人称可见性 | 已修复且回归通过 | 桌边、柳滩及草捆通过。极近观测仍会主动隐藏身体　[W](evidence/R5-W-camera/A-21-2.jpg) · [R](evidence/R5-camera/B-42-3.jpg) |
| [AW06](report.html#AW06) | P2 | 触屏 | 已修复且回归通过 | 4 尺寸 40 项通过，手机真机另验　[W](evidence/R5-media/W-fruit.jpg) · [R](evidence/R5-media/R-fruit.jpg) |
| [AW07](report.html#AW07) | P2 | 音频 | 已修复且回归通过 | 音频 16 项通过。游戏内听觉保留　[W](evidence/R5-media/W-toggle.wav) · [R](evidence/R5-media/R-toggle.wav) |
| [AW08](report.html#AW08) | P2 | 互动 | 已修复且回归通过 | 9 次固定相位和原页对照，另测距离重试　[W](evidence/R5-W-boxaligned/retry-41216.jpg) · [R](evidence/R5-boxaligned/retry-41216.jpg) |
| [AW09](report.html#AW09) | P3 | 版本 | 已修复且回归通过 | 3/3 游戏内版本相同，文档标题另列 AW14　[W](../GameChecker/reports/R5-W-proof/outcome.jpg) · [R](../GameChecker/reports/R5-proof/outcome.jpg) |
| [AW10](report.html#AW10) | P3 | 遇袭说明 | 已修复且回归通过 | 遇袭说明覆盖直走和桥侧，未改枪线　[W](evidence/R5-W-sight/C-33.jpg) · [R](evidence/R5-sight/C-33.jpg) |
| [AW11](report.html#AW11) | P2 | 精力反馈 | 已修复且回归通过 | 水中静止 6 秒，显示精力 72 → 59　[W](../GameChecker/reports/R5-W-proof/wet.mp4) · [R](../GameChecker/reports/R5-proof/wet.mp4) |
| [AW12](report.html#AW12) | P3 | 北坡续运车 | 已修复且回归通过 | 静止 12 项、离场 5 项通过，完整在图轮次 1,468　[W](evidence/R5-W-east/east.json) · [R](evidence/R5-east/tyre.json) |
| [AW13](report.html#AW13) | P1 | 过秤房视野 | 已修复且回归通过 | 插桩 6 项、普通章无插桩 2 项通过　[W](evidence/R5-W-film/bag.mp4) · [R](evidence/R5-film/bag.mp4) |

[浏览器文档标题原始值](evidence/R5-title/checks.json)由页面读取。无头截图只含页面，标签栏未入镜。AW02 和 AW03 是故障注入，证据为逐次写入、重载与回退的状态记录。AW16 见 [F 的原图](../GameChecker/reports/R5-long/F/0060.jpg) 与 [两车八轮测量](evidence/R5-axle/checks.json)，W/R 对照为附加诊断机位。AW09 的原定义为游戏内标题页和结算页脚一致。

## 历史与工具问题

- **历史版本**　D1 的待机抖动、翻窗和组合键射击，B、C 的贴边与断桥，以及 TPS 的感知、存档、接地和窄屏等问题按原版与原输入单列。详见 [M2](evidence/R5-W-motion/R5-W-motion/report.html)、[W 地图](evidence/R5-W-map/R5-W-map/report.html) 和 [对照汇总](evidence/R5-extra/audit.json)。
- **检测工具**　旧 QZ 长测及中断试玩没有完整凭据，未纳入。适配器内部的 W、TPS 为兼容名称，归属按摘要复核。长序列逐帧重放的偏差见 [独立试玩记录](PLAYTEST.md)。[虚拟锁鼠跨用例残留](evidence/R5-lock/diagnosis.json) 使初次采集无效，隔离修正后完整重跑。原始记录见 [R5 复核](docs/R5.md)。

## 本轮试玩与未验证项

5 名独立 Agent 均找到教堂，3 人走木桥，2 人走浅滩。没人主动开枪，也没人被断桥迫使改道。F 留在北岸等到午夜，发现运粮车断开的轮组和没有暗下来的天空。G 放弃取路单后才顺利过河。

- **路线与选择**　早晚到达的同输入对照能证明桥损会截断通道。自由试玩中 5 人都在桥损之前通过。要确认事件能否自然改变决策，还需观察更多晚到者。

- **镜头和警戒**　渡口牌、教堂墙面和树干曾挡住路线，后退或横移可以脱离。警戒喊话和当前敌情可能被混读，缺同帧视线证据。暂列观察项。

- **反馈和生存压力**　绷带、食物和饮水会改变探索意愿。井台、门边的棕包和栅栏容易被当作可以交互的物体，建议区分可用物品和布景。

- **录制与重放**　短录制与跨项目回放通过。三局长输入直接重放仅 13/151 张图逐字节相同，校准后 C 仍有明显偏差。自由试玩据原图和操作判断，机械重放单列。

- **检测环境**　首次 M6 探索受到上一条虚拟指针锁状态影响。修正临时调度后从头复跑，失败样本保留。所有浏览器使用独立无头上下文，未验证系统原生锁鼠。

- **性能与天气**　长测记录 1080p 无头浏览器的帧间隔，不能推算显卡最高帧率。循环采样包括雾、暮色、战斗和断桥。未验证独立雨雪切换、显存增长和整昼夜连续游戏。

- **真人验收**　真人仍需评价狼兵转身和追击的自然度、交火公平性、镜头手感、触控与实际听感。五人均未主动开枪，对射主要由自动化覆盖。

## 逐项复现、根因与处理

### AW15 · P2 · 夜间视觉

断渠新档，保持初始朝向。B 包扎后连续按 T 等候至次日，第一次跨日观察为 00:16。旗帜上方仍见太阳和蓝天，W 同样复现。

air.js 的 heavens 使用固定天空颜色和太阳方向。sx-view 只改变直射光、环境光和雾，sx-senses 已缩短夜间视距。玩家难以从天空判断潜行时机。建议用同一天色参数驱动天空、日轮、地面和感知，补午夜、黎明及读档回归。

涉及 air.js / sx-view / sx-senses。同机位午夜仍有白昼日轮。此前未登记，W 和 R 均复现。[对照与复现](report.html#AW15) · [旧版证据](evidence/R5-night/W-18.png) · [本轮证据](evidence/R5-night/R-18.png)

### AW16 · P3 · 坡地车辆装配

延长试玩 F 在北坡井旁，0057 按 E 150 ms 后等 700 ms 细看，0060 左转 95 ms 并等 4.4 秒。独立复现从断渠按 B 后连续按 T 六次到 18:43，看两车尾部。

sx-land 的 axle24 分组只有轮组，缺可见车轴或悬挂。坡上车身横倾，轮胎保持直立。建议补轮毂到纵梁的随动支撑，保持两车的胎缘贴地、碰撞和车底通行净空，复测坡道、桥端和平地。

涉及 sx-land / haul24 / convoy24。两车 8 个轮组均与车身分离，沿车身法向的间隙下界为 97.2–129.5 mm。AW12 仅检查轮胎与道路。[对照与复现](report.html#AW16) · [旧版证据](evidence/R5-axle/W.png) · [本轮证据](evidence/R5-axle/R.png)

### AW14 · P3 · 文档标题

用新上下文直接加载普通章，零操作。第 0 步菜单显示 D2.4-R，文档标题为「归途 · 归途 · 双溪河两岸 | D2.4-TPS」。3/3 复现。

D24R/make.py 复用 TPS 构建器，D24TPS/make.py 以含游戏名的字符串替换标题后段并写死 TPS。仅影响标签、书签与版本识别。建议在 R 构建时生成唯一标题，版本取自菜单同一来源，并断言加载后标题与菜单一致。

涉及 D24R/make.py。3 次均有版本错误及名称重复，待修复后复测。[对照与复现](report.html#AW14) · [旧版证据](evidence/R5-title/W-1.png) · [本轮证据](evidence/R5-title/R-1.png)

### AW01 · P0 · 进度

两页共享第 12 步，A 推进至 66，B 在 24、36 步按 M，两槽只剩 36 和 24。另有 90→270、旧页 180 与 181。

sx-play 保存时只读当前槽，未查本页基于哪个版本。比较开局或上次写入的有效记录，过期时保留存储并给出明确提示。复核同局、跨局、旧页反超、顺序接续。

涉及 sx-play / sx-input。旧页落后、反超和跨局均保留有效记录。[对照与复现](report.html#AW01) · [旧版证据](evidence/R5-W-paired/earlier.jpg) · [本轮证据](evidence/R5-paired/checks.json)

### AW02 · P1 · 存储

第 270 步首次写主键被拒，重载仍可继续。主键缺失、坏主槽、失败后再损坏和第三局改历史同源。

内容、历史先落盘，后续失败未撤销。只记本次写成功的键，拒写后反序恢复。保留原始坏档。验证 14 种真实刷新、A/B/C 历史、读档只读。

涉及 sx-play。拒写后刷新、历史槽与续档通过。[对照与复现](report.html#AW02) · [旧版证据](evidence/R5-W-pages/R5-W-pages/report.html) · [本轮证据](evidence/R5-m4-restore/R5-m4-restore/report.html)

### AW03 · P1 · 资源与剧情

第 180 步注入负水量、两卷绷带、101 精力、南岸写北岸、未闻先记。第 32760 步删去引擎声。暂停污染另一槽。

validSX 未核对物资来源、上限、过河履历和见闻。验证所有六个坏值回退及正常领取、跨岸、车队、合法见闻。故障来自注入。

涉及 sx-play。6 种语义损坏回退，合法见闻保留。[对照与复现](report.html#AW03) · [旧版证据](evidence/R5-W-pages/R5-W-pages/report.html) · [本轮证据](evidence/R5-m4-restore/R5-m4-restore/report.html)

### AW04 · P1 · 起身卡墙

渡口 (16, −30.95)，面朝 π，Z 后等 21 步，Z+W 四步再按 S。第 26 步重叠，30 步后退 0 m。另测 19+3 和 M3 第 32 步。

riverMove24 只验当前过渡高度。起身逐轴检查目标姿态净空。保留卧姿通行、拐角退出、桥面占位和上下层对照。可以重新趴下脱出，未认定永久卡死。

涉及 river24。第 26 步无重叠，后退 1.561 m。[对照与复现](report.html#AW04) · [旧版证据](evidence/R5-W-paired/board.mp4) · [本轮证据](evidence/R5-paired/board.mp4)

### AW05 · P2 · 第三人称可见性

A21 伏姿侧移至秤房桌边，第 1588 步隐藏。B42 柳滩石边抬镜，第 3173 步隐藏，静止 1.5 秒仍不可见。

肩距预判和抬镜后的第二道可见性判断未统一。只在自由伏姿有安全距离时保留身体，复核 A/B 两段与正常移出、贴墙瞄准及翻窗。原纸张仍在视野外，靠近后 A25 能取。

涉及 sx-view。桌边、柳滩及草捆通过。极近观测仍会主动隐藏身体。[对照与复现](report.html#AW05) · [旧版证据](evidence/R5-W-camera/A-21-2.jpg) · [本轮证据](evidence/R5-camera/B-42-3.jpg)

### AW06 · P2 · 触屏

320×640 第 1 步落果、第 14 步窗洞、第 18720 步预警。虚拟按键遮字。

sx.css 将操作区和提示区独立锚定到底边。安排互不重叠的提示位置，保留各按钮命中区，双版四尺寸实拍和字形检测。

涉及 sx.css。4 尺寸 40 项通过，手机真机另验。[对照与复现](report.html#AW06) · [旧版证据](evidence/R5-media/W-fruit.jpg) · [本轮证据](evidence/R5-media/R-fruit.jpg)

### AW07 · P2 · 音频

西桥预警第一声后约 240 ms 在暂停页静音，后续四段仍发声。

soundSX 只阻止新建声源。静音时终止现有与延迟声源，再开声只播新事件。检查音轨残留、未静音对照及敌军仍听枪声。

涉及 sx-view / sx-input。音频 16 项通过。游戏内听觉保留。[对照与复现](report.html#AW07) · [旧版证据](evidence/R5-media/W-toggle.wav) · [本轮证据](evidence/R5-media/R-toggle.wav)

### AW08 · P2 · 互动

伏姿 F、C、未起稳按 F、再 F 开箱。原序列第 1280～1283 步、立即重试第 1232～1251 步仍有旧提示。

m6Start 成功未撤掉低姿失败提示。只清除这一提示，不吞受伤或警告。复验 9 次、无注入 41,216 ms、开箱和拾取。

涉及 m6-actions / sx-play / sx-view。9 次固定相位和原页对照，另测距离重试。[对照与复现](report.html#AW08) · [旧版证据](evidence/R5-W-boxaligned/retry-41216.jpg) · [本轮证据](evidence/R5-boxaligned/retry-41216.jpg)

### AW09 · P3 · 版本

教堂外按 F 后，页脚从 D2.4-TPS 变 D2.4-D1，W 试玩壳也有标签差异。

sx-view 和 travel24 独立写死文案。共用新版本名，比较完整剧情标题与教堂页脚三次。未发现运行中实际切换版本。

涉及 sx-view / travel24。3/3 游戏内版本相同，文档标题另列 AW14。[对照与复现](report.html#AW09) · [旧版证据](../GameChecker/reports/R5-W-proof/outcome.jpg) · [本轮证据](../GameChecker/reports/R5-proof/outcome.jpg)

### AW10 · P3 · 遇袭说明

C31–33，直走沿桥下浅水被击倒，提示只提转弯。

travel24 的失联说明未覆盖直走。改述桥侧可视性。验证桥板挡镜头与实际三枪分别成立，不改发现或伤害判定。

涉及 travel24。遇袭说明覆盖直走和桥侧，未改枪线。[对照与复现](report.html#AW10) · [旧版证据](evidence/R5-W-sight/C-33.jpg) · [本轮证据](evidence/R5-sight/C-33.jpg)

### AW11 · P2 · 精力反馈

预判图二原地等 6 秒，三位都无法从画面判定精力变化。家书从 72 降到 59，岸边从 74 到 81。

入水状态只提示走动费力。显示当前精力，避免对不同衣况承诺固定升降。验证原地及上岸、失血与低精力提示优先级。不改消耗与补给。

涉及 travel24。水中静止 6 秒，显示精力 72 → 59。[对照与复现](report.html#AW11) · [旧版证据](../GameChecker/reports/R5-W-proof/wet.mp4) · [本轮证据](../GameChecker/reports/R5-proof/wet.mp4)

### AW12 · P3 · 北坡续运车

Q5 B52 从东桥看北坡，按原输入重建 B52–54。W 续运车四轮高侧胎缘嵌地 87.15～96.99 mm。

轮毂沿中心纵弧拟合高度，未计算胎缘。按胎宽求支撑，车厢和碰撞随车轮定位。

涉及 convoy24。静止 12 项、离场 5 项通过，完整在图轮次 1,468。[对照与复现](report.html#AW12) · [旧版证据](evidence/R5-W-east/east.json) · [本轮证据](evidence/R5-east/tyre.json)

### AW13 · P1 · 过秤房视野

QY B16 右移 750 ms、F、等待 800 ms，再等 1,300 ms。B17 完成抄单、B35 死亡读档后全屏棕色。

镜头到达急救袋挂扣内侧。近镜时该帧跳过遮镜小道具，保留道具状态和交互。

涉及 sx-view。插桩 6 项、普通章无插桩 2 项通过。[对照与复现](report.html#AW13) · [旧版证据](evidence/R5-W-film/bag.mp4) · [本轮证据](evidence/R5-film/bag.mp4)
