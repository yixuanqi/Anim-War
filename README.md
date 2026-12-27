# Anim-War · 归途

P3.1.2「敌后乡村」是一款 Three.js 第三人称游戏。你扮演一名与部队失散的兔子士兵，从风车麦田出发，越过巡逻线，到双溪桥北岸寻找水井和落脚的农舍。沿途可以搜寻物资、生火做饭、换装和休息。

[在线试玩 P3.1.2](https://yixuanqi.github.io/PhotoGallery/anim-war-p3/?v=3.1.2) · [下载原始 P3.0 单文件](Homebound-Rabbit-P3.0.html)

保留 P3.0.1 的居中第三人称跟随镜头，拖动画面转向，瞄准沿画面中心放大。新旅程从乡村开始，兔兵已持步枪。读入旧存档后如果枪还背在身上，按 V 或点步枪图标拔枪。

P3.1.2 沿用 P3.1 存档。兔兵走跑时会交替摆臂，包扎时会托住受伤的前臂。村里的农舍加高了门框和楼层。靠近壁炉两侧的窗户可以观察这座农舍后方的实景和经过的巡逻兵。

双溪桥两侧的坡道、木板与护栏按各自河岸的高度衔接。乡村举枪时只显示旅程信息，练习靶距离仅在靶场出现。

## 穿过巡逻线

- 四名灰狼士兵在村道、农舍、风车岭和双溪桥一带巡逻。看到警觉条时，可以蹲进麦田或绕到农舍背面。夜色会缩短敌人的视距，奔跑、枪声和营火会引起注意。
- 白天在开阔地站立时，普通巡逻兵正面约 15 米、正侧面约 10.5 米能看到你。侧面发现更慢。背后靠得太近、走动、跑步或开枪会引来查探。听见动静时，巡逻兵会转向声源。躲在农舍后面可以避免直接暴露。
- 敌人确认目标后会追击、举枪瞄准并开火。可在瞄准条蓄满前横移，或借墙角切断视线。追兵会搜查最后看到你或听见声音的地点，扑空后继续巡逻。
- 射击按扣扳机时准星所见的动作判定。灰狼的头部和头盔算要害，手脚、制服和背包按普通命中处理，击中单独伸出的枪管不扣血。第三人称镜头可以高过掩体，枪口却可能被挡住。出现「子弹被挡住了」时，试试站起来或向侧面移动。
- 受伤会损失生命、健康和精力。健康影响生命上限和射击稳定性。绷带能止损，热食和休息可以帮助恢复。摸到被击倒的哨兵身边可以拾取补给。
- 交火倒地或重伤时被近身制服会遭到俘虏。生命不超过 28 时，遇敌也可主动放下武器。趁换岗翻窗需要 1 小时和额外精力，等押送队离开要 6 小时，消耗更多食水，能恢复更多生命。脱身后按 M 查看金色箱子，回到现场取回被扣的弹药和物资。背包装不下的物品会留在原处。

## 从源码构建

在仓库根目录执行以下命令。构建只用 Python 3 标准库，不需要安装 npm 包、下载资源或启动后端。

```sh
python3 build3.py
```

Windows 可运行 `py -3 build3.py`。用浏览器打开生成的 `dist/index.html`。如果要使用固定的本地地址，可以运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`，再访问 [本地游戏](http://127.0.0.1:8000/)。

构建会生成 `dist/index.html` 和供测试使用的 `testp3.cjs`。只需要分发前者。根目录的 P3.0 单文件用来对照原版，构建过程不会读取或修改它。开发时编辑源文件，重新构建后刷新浏览器。

浏览器在本地保存旅程。首次打开 P3.1 时会依次尝试读取同站点的 P3.0 和 P2 存档，新进度单独写入 `homebound.p3.1`，保留旧记录。切换浏览器、站点或本地文件路径，可能会看到不同的存档。

## 试玩操作

按 G 进入独立的麦田靶场。点击「十发挑战」后，按金色标记依次射击，打错目标计 0 环。点击「返回旅程」回到乡村。靶场练习不消耗旅程的时间和弹药。

| 按键 | 操作 |
| --- | --- |
| WASD / 鼠标拖动 | 移动 / 旋转镜头 |
| 1 / 2 / 3 | 手枪 / 步枪 / 狙击步枪 |
| 鼠标右键或 X / 左键或空格 | 瞄准 / 射击 |
| R / C | 换弹 / 蹲伏 |
| Shift | 跑步，瞄准时按住可屏息 |
| F / G | 靶场归位 / 切换靶场与旅程 |
| V / E / I | 旅程中收放武器 / 互动 / 背包 |
| M / T | 乡间地图 / 时间与旅程 |

持枪时在画面上按住鼠标右键瞄准，移动鼠标转向，点左键射击。松开右键或按 Esc 退出瞄准。浏览器不允许锁定指针时会切换为窗口内拖动，遇到屏幕边缘可松开再按。也可以按 X 切换瞄准。

触屏上用左侧摇杆移动，拖动画面转动视角，点右侧按钮瞄准、射击或换弹。

## 校验与回归

测试使用 Node.js 内置模块。完成构建后可依次运行以下命令。

```sh
node p3-release.cjs dist/index.html
node posetest.cjs --source
node mouse-test.cjs --source
node window-test.cjs --source
node bridge-test.cjs --source
node impact-test.cjs --source
node perception-test.cjs --source
node p3test.cjs --fps=30
node p3test.cjs --mobile --legacy --fps=8
node field31test.cjs --fps=15
node field31test.cjs --mobile --fps=8 --surrender
node field31test.cjs --release --file=dist/index.html --fps=15
```

第一条命令检查构建产物与已记录的发布版本是否一致。当前应显示 `P3.1.2 OK`。省略文件参数时，校验根目录中保留的 P3.0 原版。

`posetest.cjs` 检查手脚相位、关节连接和包扎动作。`mouse-test.cjs` 模拟浏览器的按键顺序、锁定与失焦，检查瞄准、开火和界面状态。`window-test.cjs` 检查 13 座农舍的门窗、室内外切换和窗外巡逻。

`bridge-test.cjs` 对照两座桥的可见网格和碰撞面，并检查双向通行与栏杆。`impact-test.cjs` 检查靶场标记、移动模型、近距射击、挡弹和交火反馈。`perception-test.cjs` 检查侧视、背后声响、受击转身、夜色和掩体。将 `--source` 换成 `--release --file=dist/index.html` 可以复测打包后的游戏。

`p3test.cjs` 隔离巡逻兵后检查镜头居中、准星与命中点、三种武器、靶场计分、农舍搜寻、烹饪、睡眠和冷启动。可用 `node p3test.cjs --source` 直接测试源码，或用 `node p3test.cjs --release` 测试原始单文件。

`field31test.cjs` 启用巡逻兵，检查昼夜和火光、听觉、追击与搜索、建筑遮挡、双向射击、被俘后读档、脱逃、背包已满时回收装备和 P3.0 存档迁移。加上 `--surrender` 测试主动投降与等待押送队离开。最后一条命令直接运行发布页内嵌的脚本。

`--legacy` 载入 P2 存档样本。`--mobile` 模拟 390 × 844 视口和触控输入。`--fps` 指定逻辑模拟帧率。画面、音频和实际设备性能应在浏览器中另行验证。

## 工程入口

[build3.py](build3.py) 按 [sources.json](sources.json) 的依赖顺序拼接游戏脚本，并把代码、样式和面板嵌入 [play.html](play.html)。脚本共享作用域。新增脚本时应在清单里把它放在依赖之后。

| 模块 | 主要文件 |
| --- | --- |
| 游戏启动与帧循环 | `travel3.js`、`controls3.js` |
| 兔兵、换装与动作 | `rabbit.js`、`closet3.js`、`pose3.js`、`gestures.js` |
| 乡村、农舍与昼夜 | `world.js`、`village.js`、`houses.js`、`room.js`、`windows.js`、`daylight.js` |
| 生存、物资与交互 | `survival3.js`、`camps3.js`、`journey3.js`、`menus3.js` |
| 武器、靶场与音效 | `armory.js`、`marksman.js`、`rangeprops.js`、`shotfx.js`、`combat3.js` |
| 灰狼、巡逻、交战与俘虏 | `sentry31.js`、`patrol31.js`、`field31.js`、`field31.html`、`field31.css` |
| 界面与样式 | `ui.html`、`panels.html`、`rangehud.html`、`closet.css`、`p2.css`、`rangehud.css` |

[three.js](three.js) 是随项目分发的 Three.js r128，采用 [MIT 许可](THREE-LICENSE.txt)。构建产物保留其许可声明。
