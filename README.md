# Anim-War · 归途

一款用 Three.js 制作的第三人称乡村生存游戏。玩家扮演一名与部队失散的兔子士兵，在欧洲乡间寻找补给，准备晚餐，寻找过夜的地方。P3.0「麦田靶场」加入了三种武器和射击练习。

## 同步状态

当前为 P3.0 的部分工程。已从开发记录恢复武器、瞄准、靶场和交互模块，以及构建脚本和集成测试。构建脚本使用相对路径，支持在不同电脑上运行。离线 HTML 和其余开发文件尚待同步，目前无法直接从仓库启动游戏或完成构建。

| 文件 | 作用 |
| --- | --- |
| [armory.js](armory.js) | 枪械模型、枪套、枪机及弹匣 |
| [marksman.js](marksman.js) | 肩后镜头、武器状态、命中检测和弹药 |
| [rangeprops.js](rangeprops.js) | 五个距离的标靶、旗帜和射击线 |
| [combat3.js](combat3.js) | 键盘与触摸控制、十发挑战、成绩记录 |
| [rangehud.html](rangehud.html) | 靶场与武器界面结构 |

## P3.0 离线版本

原版文件名为 `Homebound-Rabbit-P3.0.html`，大小为 912339 字节。使用支持 WebGL 的浏览器直接打开。进入靶场后可以用步枪试射正前方的 24 米靶，点击左上角的「十发挑战」进入计分模式。「返回旅程」回到乡村。靶场中的时间和弹药与旅程分开。

| 按键 | 操作 |
| --- | --- |
| WASD / 鼠标拖动 | 移动 / 旋转镜头 |
| 1 / 2 / 3 | 手枪 / 步枪 / 狙击步枪 |
| 鼠标右键或 X / 左键或空格 | 瞄准 / 射击 |
| R / C / Q | 换弹 / 蹲伏 / 换肩 |
| 瞄准时按住 Shift | 屏息 |
| F / G | 靶场归位 / 靶场与旅程切换 |
| V / E / I | 旅程中收放武器 / 互动 / 背包 |

## 校验与测试

将原始 HTML 放在仓库根目录后，用 Node.js 执行以下命令。校验器核对字节数和 SHA-256，仅在与原版一致时允许测试脚本载入内嵌代码。

```sh
node p3-release.cjs
node p3test.cjs --release --fps=30
node p3test.cjs --release --mobile --legacy --fps=8
```

原版 SHA-256 为 `dfda75f866ba7b53e8d668a32447a4213b693147c5d2aeacf733c2ae1528b1e7`。

测试覆盖移动边界、触控转向、站姿和蹲姿射击、换肩、换弹、计分、弹药隔离、农舍搜寻、烹饪、睡眠和存档重载。`--legacy` 载入 P2 存档样本。`--mobile` 使用 390 × 844 视口和触控输入。模拟帧率用于检查逻辑，画面、音效和真机性能需另行试玩。

## 分模块构建

完整开发工程包含按依赖顺序拼接的 29 个 JavaScript 文件、Three.js r128、页面模板、面板和样式。文件清单见 [build3.py](build3.py)。所有输入就绪后，从仓库根目录运行以下命令。

```sh
python build3.py
node p3test.cjs --fps=30
node p3test.cjs --mobile --legacy --fps=8
```

构建产物为 `dist/index.html` 和测试用的 `testp3.cjs`。前者带有 Three.js 的 MIT 许可声明。修改模块后也可用 `node p3test.cjs --source` 直接测试源码。
