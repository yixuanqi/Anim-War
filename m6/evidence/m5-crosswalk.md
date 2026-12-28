# M5 浏览器断言到 M6 的追溯表

编号是各证据数组的 1 起始序号。C 对应 core.json 的 checks，U 对应 ui/results.json 的 checks，P 对应 parity.json 的 results。其余名称对应 A 与 B 原测试及 perf 子目录。资产 20 项独立对照见 B/art/README.md。M5 历史结果不计入 M6。

| 编号 | M5 检查 | M6 证据 | 处理 |
|---|---|---|---|
| 01 | GSAP loaded | C1 | 沿用，锁定 GSAP 3.15.1 |
| 02 | sandbox key | C4、U19–21 | 调整，独立版和对照页各有命名空间 |
| 03 | A tour and old scene | U1、U12、U20、P1–2 | 替代，菜单默认显示 B，A 保留旧场景 |
| 04 | A open doorway | P1 | 沿用，原门洞通视且可走 |
| 05 | A no new chests | P2 | 沿用，原两处无新增箱体 |
| 06 | cannot switch inside props | U13 | 沿用，玩家在新箱体内部拒切 |
| 07 | B swapped in place | U12、U16 | 沿用，交接位置、进度与库存 |
| 08 | B initial interaction | C5、U4 | 调整，走访初始关门，潜入初始敞开 |
| 09 | B occlusion closed | C6 | 沿用，过秤房门闭合遮挡 |
| 10 | cannot walk through closed door | C7、P8/10/12 | 扩展，站蹲卧三姿态 W 实走 |
| 11 | GSAP door interpolates | C8–9 | 沿用，模拟时钟推进门轨 |
| 12 | gates symmetric | C10 | 沿用，左右对称 |
| 13 | switch locked mid-motion | U5、U22 | 扩展，动作与警戒时拒绝切换 |
| 14 | pause freezes timeline | C11–13 | 沿用，暂停无时间推进 |
| 15 | open gate, line of sight | C13 | 沿用，恢复后打开且射线无阻 |
| 16 | cannot close on actor | C14、C17 | 扩展，玩家与勤务人员互斥 |
| 17 | W enters weigh house | U7 | 沿用，真实键入穿门 |
| 18 | chest starts lifting | C24 | 沿用，箱盖中间进度 |
| 19 | fixed world hinge | C24、资产07/11 | 沿用，世界转轴及导出节点 |
| 20 | fully open and ready | C25 | 沿用，第二次互动允许翻找 |
| 21 | move interrupts without loot | C27 | 沿用，动作被移动打断 |
| 22 | provision mesh animated | C26 | 沿用，拾取之前实物移动 |
| 23 | single bandage | C30–31、C34 | 调整，沿用净纱与门边共享限额 |
| 24 | close looted box | C32 | 沿用，可关空箱 |
| 25 | loot cannot duplicate | C33–34 | 扩展，换入口仍不可重复 |
| 26 | chest blocks walking | C21、P9/11/13 | 扩展，三姿态实走挡停 |
| 27 | walkable desk | P15、routes/window | 替代，寻路终点及无传送入屋 |
| 28 | desk in reach | C36 | 沿用，柜台附近提示 |
| 29 | waybill animated | C37、C38 | 调整，翻页和中断另测，卧姿原处抄记 |
| 30 | ledger | C39 | 沿用，写入路单与家书 |
| 31 | workshop at key 2 | U9 | 沿用，走访 2 号位置 |
| 32 | second lid | C40–41 | 沿用，蓝箱掀盖 |
| 33 | canteen | C42 | 沿用，沿用原水壶库存 |
| 34 | drink exactly one | C43、goods | 沿用，一次饮用扣一份 |
| 35 | blue door preserved | U10、C52 | 沿用，保留原蓝门 |
| 36 | blue door remains nailed | C52 | 沿用，不能抢开剧情门 |
| 37 | old window vault | C53、routes/coat | 沿用，西窗、取衣和返程 |
| 38 | tower shortcut | U11 | 沿用，走访 4 号位置 |
| 39 | round trip A / B | U12、U16、perf | 沿用，切回不丢失进度 |
| 40 | tour no autosave | U14、U25 | 沿用，走访不写记录 |
| 41 | extraction all items | P14–17、routes/window | 调整，隔离摆位验证三件携带撤离，另跑带 AI 的净纱路单撤离 |
| 42 | door recloses and occludes | C18–19 | 沿用，从内外关门，遮挡恢复 |
| 43 | rail reopens if player steps in | C16–17 | 扩展，玩家或 NPC 踩入时回开 |
| 44 | damage interrupts loot | C28 | 沿用，受伤取消 |
| 45 | clerk can exit | C56 | 沿用，记账员主动开门出勤 |
| 46 | twelve sacks | C57、duty | 沿用，正常十二袋 |
| 47 | stretcher mission | C58、duty | 沿用，核对实际安置状态和板上位置 |
| 48 | convoy left | C59、duty | 沿用，发车及驶离 |
| 49 | peaceful visit | U4–14、U25 | 替代，走访可开门翻找，无交火且不写档 |
| 50 | combat starts prone in ditch | U15、U26、start | 沿用，断渠伤兵伏地 |
| 51 | lab save serializable | C44–45、P3–7 | 扩展，真实旧存档副本升级和回写隔离 |
| 52 | combat sentry detects | U22、duty/senses | 沿用，正常潜入产生威胁，正面发现 |
| 53 | WebGL status | C61、U2、perf | 扩展，WebGL、两幅画布实际尺寸与三轮硬件采样 |
